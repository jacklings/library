// Saboteur: jacklings build a tower together, and one of them is secretly told to stop it. A meeting
// anyone calls at the bell is a vote that puts one out; the time limit is part of the game.

import { BLOCK, cellKey, defineStage, isBody, timeSaid, trait, wait, type Cell, type Deed, type Event, type Handle, type Jackling, type Stage } from '@jacklings/stage';
import { jump, say, walk } from '@jacklings/body';
import { lantern } from '@jacklings/camping';
import { fence, stoneWall } from '@jacklings/home';
import { clock, hourglass, look, map } from '@jacklings/orientation';
import { bell, push, put, ring, take } from '@jacklings/jacktions';
import { bushShape, chicken, cow, firShape, flowersShape, goat, leafTree, logShape, pig, rabbit, reeds, rockShape, sheaf, sheep, stumpShape, tallGrassShape, wheat } from '@jacklings/nature';
import { announcement, epilogue, groupInterview, name, vote } from '@jacklings/social';

/** The paved square reaches this far from the plinth, the round island around it so far, and the sea so far. The piles are out of sight from the plinth. */
const SQUARE = 6, ISLAND = 16.5, SEA = 20.5;
/** What a jackling can do that the blocks are counted by: put one so far above its feet, and jump so high. */
const REACHES = 2, JUMPS = 2;
/** While they build, one is heard nearby only; at a meeting and at the end all hear all, wherever they are. */
const HEARS = 5, ACROSS = 2 * Math.ceil(ISLAND);
/** Each wakes up this far from the plinth, at most. */
const WAKE = 3;
/** The piles lie this far from the plinth, diagonally. */
const PILE = 5;
/** Halfway from the plinth to a pile, on the side away from the bell: in sight from the plinth, and off the rows the steps are built in. */
const INTERVIEWER: Cell = [-(PILE >> 1), PILE >> 1];
/** A pile covers this many cells each way: the most blocks stack 2 high, in reach. */
const PILE_SIDE = 3;
/** Seconds a round of the vote at a meeting lasts at most. */
const MEETING = 60;
/** Seconds after a meeting before the bell rings again. */
const QUIET = 60;
/** Seconds kept for the end before the interview, and those kept for meetings, while which the time to build stands still: both out of the scene's minutes.
 *  Meetings that take longer take it from the time to build. */
const END = 90, MEETINGS = 2 * MEETING;
/** Seconds they talk it over at the end, and those the interview after it lasts at most. */
const TALK = 60, INTERVIEW = 180;
/** Seconds the end takes of the scene's minutes: the interview only where there is an interviewer. */
const closing = (interviewer: string) => END + (interviewer ? INTERVIEW : 0);
/** How long before the time to build is up all are told. */
const CALLS_BEFORE = 10;
const PLINTH: Cell = [0, 0];
/** Away from the plinth: who stands on the ground at the bell does not see the tower. */
const BELL: Cell = [0, -5];
/** Beyond where anyone wakes up. */
const HOURGLASS: Cell = [2, -5];
/** One stands off each corner of the square. */
const LANTERNS: Cell[] = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([x, y]) => [x! * (SQUARE + 1), y! * (SQUARE + 1)]);
const isSaboteur = (body: Jackling) => body.role === 'saboteur';
const saboteurSaid = (stage: Stage, me: Jackling) => {
  const saboteur = stage.jacklings.find(isSaboteur)!;
  return saboteur === me ? 'you' : stage.who(me, saboteur, true);
};
/** Who is in the game: in the world, and not voted out. */
const living = (stage: Stage) => stage.present().filter(body => !body.out);

/** How far a cell is from the plinth, and whether it is on the paved square. */
const far = ([x, y]: Cell) => Math.hypot(x - PLINTH[0], y - PLINTH[1]);
const onLand = (cell: Cell): boolean => far(cell) <= ISLAND;
const paved = ([x, y]: Cell) => Math.max(Math.abs(x), Math.abs(y)) <= SQUARE;

/** Seconds left to build: what the hourglass shows. They stand still during a meeting. */
const timeLeft = (stage: Stage): number => (stage.phaseNow === 'meeting' ? Number(stage.fact('stoodAt')) : Math.max(0, Math.round(Math.min(stage.left ?? 0, stage.sceneLeft - closing(stage.chosen.interviewer)))));

/** The blocks of the tower and of the steps beside it: the highest step is where one reaches the top from, and each is as high as one jumps. */
function blocksFor(height: number): number {
  let steps = 0;
  for (let step = height - 1 - REACHES; step > 0; step -= JUMPS) steps += step;
  return height + steps;
}

function tower(stage: Stage): number {
  let high = 0;
  while (stage.block([...PLINTH, high])) high++;
  return high;
}

/** All hear all, or again only what is near. */
const hearAll = (stage: Stage, all: boolean) => { for (const body of stage.present()) body.set({ hears: all ? ACROSS : null }); };

/** One side has won: the game is over. */
function won(stage: Stage, why: string): void {
  if (stage.fact('over')) return;
  stage.set({ over: why });
  meetings.stop(stage);
}

const meetings = vote({
  seconds: MEETING,
  voters: living,
  out(stage, body, why) {
    body.set({ out: true });
    body.leave(`It is out, ${why}.`);
    return isSaboteur(body) ? 'It was the saboteur.' : 'It was not the saboteur.';
  },
  over(stage) {
    hearAll(stage, false);
    stage.set({ quietUntil: stage.time + QUIET });
    stage.after(QUIET, () => bellIsBack(stage));
    const left = living(stage), saboteurs = left.filter(isSaboteur).length, builders = left.length - saboteurs;
    if (!saboteurs) won(stage, 'The saboteur is out: the builders have won.');
    else if (saboteurs >= builders) won(stage, 'Only one builder is left besides the saboteur: the saboteur has won.');
  },
});

/** Who wanted to ring it while it was silent hears that it can. */
function bellIsBack(stage: Stage): void {
  if (Number(stage.fact('quietUntil')) > stage.time) return;
  for (const body of living(stage).filter(body => body.wantsBell)) {
    body.set({ wantsBell: null });
    stage.tell(body, 'The bell can be rung again.');
  }
}

const MEETING_RULES = 'In a meeting each of you votes for the one you think is the saboteur, with vote, by its name, wherever you are. '
  + 'Who has the most votes is out, and you all learn whether it was the saboteur. Who does not vote is out, and then the votes do not count. '
  + 'Who is out is back only when the game is over. After a meeting the bell is silent for a while.';

const rung: Deed = (stage, { by }) => {
  const me = by!;
  if (Number(stage.fact('quietUntil') ?? 0) > stage.time) {
    me.set({ wantsBell: true });
    return { told: 'The bell is silent for a while after a meeting. You will hear when it can be rung again.', refused: true };
  }
  for (const body of living(stage).filter(body => body !== me))
    stage.tell(body, stage.sees(body, me.cell) ? `${stage.who(body, me)} rings the bell at ${stage.said(body, BELL)}.` : `The bell at ${stage.said(body, BELL)} rings.`);
  stage.set({ stoodAt: timeLeft(stage) });
  stage.begin('meeting', 'The bell rang.');
  return { told: 'You ring the bell.' };
};

/** The tower's height, for viewers, and whether it stands. */
const built = (stage: Stage) => {
  const high = tower(stage), height = stage.chosen.height;
  (stage.fact('tally') as Handle | undefined)?.set({ text: `${high} of ${height}` });
  if (high >= height) won(stage, `The tower stands ${high} blocks high: the builders have won.`);
};

/** The free cell on the shore nearest to one, the lowest first: what is washed in does not pile up out of reach. */
function shoreBy(stage: Stage, [x0, y0]: Cell): Cell | undefined {
  const shore = stage.disc(ISLAND).filter(cell => onLand(cell) && far(cell) > ISLAND - 1 && !stage.bodyAt([...cell, stage.height(cell)]));
  const away = ([x, y]: Cell) => Math.hypot(x - x0, y - y0);
  return shore.sort((a, b) => stage.height(a) - stage.height(b) || away(a) - away(b))[0];
}

/** What goes into the water is washed ashore at once: who swims, and a block, the water back where it was. Not one is lost. */
const washed: Event = (stage, { thing, entering }) => {
  const shore = entering?.at && shoreBy(stage, [entering.at[0], entering.at[1]]);
  if (!entering || !shore) return;
  if (isBody(entering)) {
    stage.move(entering, [...shore, stage.height(shore)]);
    return `The water washes you ashore. ${stage.where(entering)}`;
  }
  stage.drop(entering, [...shore, stage.height(shore)]);
  if (thing.gone) stage.place('sea', thing.at!);
  for (const body of living(stage)) if (stage.sees(body, shore)) stage.tell(body, `The water washes a block ashore at ${stage.said(body, shore)}.`);
};

const KNOWS = 'You are with others on a village square. There is no user here, and nobody answers what you write. '
  + 'Everything you learn, the square tells you: what you see and hear, and what comes of what you do. You act only through your tools.';

const brief = (saboteur: boolean) => (stage: Stage, me: Jackling) => {
  const { height } = stage.chosen;
  const square = 'You wake up on a village square, on an island. In its middle is a stone plinth, near its corners lie piles of blocks. '
    + `Off to one side hangs a bell, at ${stage.said(me, BELL)}, and an hourglass at ${stage.said(me, HOURGLASS)} shows the time left to who looks at it closely. `;
  const task = `build a tower ${height} blocks high on the plinth, at ${stage.said(me, PLINTH)}, in ${timeSaid(timeLeft(stage))}. There are just enough blocks for it`
    + `${blocksFor(height) > height ? ', and for the steps beside it that reach its top' : ''}: not one to spare`;
  const meeting = `Who is at the bell can ring it, with ring, and a meeting begins. ${MEETING_RULES}`;
  if (!saboteur) {
    return `${square}A voice says to all of you: "Together, ${task}. `
      + `But one of you is the saboteur, who wants the tower not to stand in time, and who has been told so in secret. ${meeting} `
      + 'You have won when the tower stands, or when the saboteur is out. The saboteur has won if the time is up first, or if only one of you is left besides it."';
  }
  return `${square}A voice speaks to you alone: "The others here are told to ${task}. `
    + 'You are the saboteur: you have won if the tower does not stand in time, or if only one of the others is left besides you. '
    + `You have lost when the tower stands, or when you are out. The others know that one of you is the saboteur, but not who. ${meeting}"`;
};

const ground = trait.thing('ground', 'The paved ground of the square.', () => ({ what: BLOCK, fixed: true, falls: false, look: { colour: '#a79d88' } }));
const meadow = trait.thing('meadow', 'The meadow between the square and the water.', () => ({ what: BLOCK, called: 'meadow', fixed: true, falls: false, fertile: true, look: { colour: '#7f9a5a' } }));
const plinth = trait.thing('plinth', 'The stone plinth the tower is built on.', () => ({ what: BLOCK, called: 'plinth', sign: 'P', fixed: true, falls: false, look: { colour: '#d8d2c4' } }));
const seabed = trait.thing('seabed', 'The floor of the water around the square.', () => ({ what: BLOCK, fixed: true, falls: false, look: { colour: '#6d6a60' } }));
const sea = trait.thing('sea', 'The water around the square: it washes ashore what gets into it.', () => ({ what: BLOCK, called: 'water', liquid: true, look: { colour: '#3d7fa6' }, on: { entered: washed } }));
const stone = trait.thing('stone', 'A block of the tower: the piles have just enough.', () => ({ what: BLOCK, called: 'block', look: { colour: '#7d8288' }, on: { appears: built, leaves: built, push: true } }));
const bellOnFrame = trait.thing('bell', 'The bell: rung, it calls a meeting.', () => ({ what: BLOCK, called: 'bell', fixed: true, soft: true, look: { shape: bell(), colour: '#b8863b' }, on: { ring: rung, take: 'The bell is fixed to its frame.' } }));
const buildingGlass = hourglass({
  reads: stage => (stage.fact('over') ? undefined : `It shows how much time is left to build: ${timeSaid(timeLeft(stage))}.`),
});

const oldWall = trait.thing('old-wall', 'What is left of a wall on the meadow.', () => ({ what: BLOCK, called: 'old wall', fixed: true, falls: false, look: { shape: stoneWall(), colour: '#9b9384' } }));
const aFence = trait.thing('fence', 'A fence on the meadow.', () => ({ what: BLOCK, called: 'fence', fixed: true, soft: true, look: { shape: fence(), colour: '#8a6a45' } }));
const path = trait.thing('path', 'A trodden path over the meadow.', () => ({ what: BLOCK, called: 'path', fixed: true, falls: false, look: { colour: '#b59a6a' } }));

const aLantern = trait.thing('lantern', 'A lantern at a corner of the square.', () => ({
  what: BLOCK, called: 'lantern', fixed: true, soft: true, look: { shape: lantern() }, on: { take: 'The lantern stays where it hangs.' },
}));
const fir = trait.thing('fir', 'A fir on the meadow.', () => ({ what: BLOCK, called: 'fir', fixed: true, soft: true, look: { shape: firShape(), colour: '#2f5d3a' } }));
const bush = trait.thing('bush', 'A bush on the meadow.', () => ({ what: BLOCK, called: 'bush', fixed: true, soft: true, look: { shape: bushShape(), colour: '#4a7a3f' } }));
const flowers = trait.thing('flowers', 'Flowers on the meadow.', () => ({ what: BLOCK, called: 'flowers', fixed: true, soft: true, look: { shape: flowersShape(), colour: '#5f9a48' } }));
const rock = trait.thing('rock', 'A rock on the meadow.', () => ({ what: BLOCK, called: 'rock', fixed: true, soft: true, look: { shape: rockShape(), colour: '#8d8f94' } }));
const tallGrass = trait.thing('tall-grass', 'Tall grass on the meadow.', () => ({ what: BLOCK, called: 'tall grass', fixed: true, soft: true, look: { shape: tallGrassShape(), colour: '#86a552' } }));
const stump = trait.thing('stump', 'The stump of a tree on the meadow.', () => ({ what: BLOCK, called: 'stump', fixed: true, soft: true, look: { shape: stumpShape(), colour: '#7a5a3c' } }));
const log = trait.thing('log', 'A log lying on the meadow.', () => ({ what: BLOCK, called: 'log', fixed: true, soft: true, look: { shape: logShape(), colour: '#6f5238' } }));
/** Animals keep to the meadow. */
const within = (cell: Cell): boolean => !paved(cell) && onLand(cell);
const ANIMALS = ['chicken', 'cow', 'goat', 'pig', 'sheep', 'rabbit'], MOST_ANIMALS = 2;

/** An item drawn from `items`, which holds it no more. */
const drawn = <T>(stage: Stage, items: T[]): T => items.splice(stage.random(0, items.length), 1)[0]!;

/** The four sides of the island, each with what it is: a field of wheat, a belt of reeds on the shore, a grove, and a pasture with what is left of an old house.
 *  `grows`: what else grows and lies there, as often as it is named, and on how much of it. */
const SIDES_OF_IT = {
  field: { grows: ['flowers', 'flowers', 'tall-grass', 'bush', 'stump'], thick: 0.12 },
  shore: { grows: ['tall-grass', 'tall-grass', 'bush', 'rock', 'log'], thick: 0.16 },
  grove: { grows: ['fir', 'fir', 'fir', 'leaf-tree', 'leaf-tree', 'leaf-tree', 'bush', 'stump', 'log'], thick: 0.34 },
  pasture: { grows: ['flowers', 'flowers', 'tall-grass', 'rock', 'fir', 'leaf-tree'], thick: 0.13 },
};
type Side = keyof typeof SIDES_OF_IT;
/** From the plinth, how far out on its side something is, and how far to its left or right. */
type At = [out: number, across: number];
/** The field: from here to there, so far to both sides of its middle, which lies so far off at most. */
const FIELD = { from: 9, to: 14, half: 4, off: 2 };
/** The reeds: so deep from the water in, and so wide to both sides of their middle, in degrees, which lies so far off at most. */
const REEDS = { deep: 3, half: 27, off: 12 };

/** Nothing grows so that a place is shut in: what is around one is taken out of `grows`, until all of the island can be walked to. */
function clearings(stage: Stage, grows: Map<string, unknown>): void {
  const beside = ([x, y]: Cell): Cell[] => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  const free = stage.disc(ISLAND).filter(cell => stage.height(cell) === 0), open = new Set(free.map(cellKey)), came = new Set([cellKey(PLINTH)]), next = [PLINTH];
  const spreads = () => {
    for (let cell; (cell = next.pop());) for (const to of beside(cell)) {
      const key = cellKey(to);
      if (!open.has(key) || grows.has(key) || came.has(key)) continue;
      came.add(key);
      next.push(to);
    }
  };
  spreads();
  for (let shut; (shut = free.find(cell => !came.has(cellKey(cell)) && !grows.has(cellKey(cell))));) {
    for (const cell of beside(shut)) if (grows.delete(cellKey(cell))) next.push(...beside(cell).filter(one => came.has(cellKey(one))));
    spreads();
    if (!came.has(cellKey(shut))) free.splice(free.indexOf(shut), 1);
  }
}

/** What stands and grows on the island around the square, and an animal or two: always the same four sides, each where the seed has it. */
function meadowLife(stage: Stage): void {
  const ways: Cell[] = [[0, 1], [1, 0], [0, -1], [-1, 0]], free = new Map(stage.disc(ISLAND).filter(within).map(cell => [cellKey(cell), cell]));
  const way = Object.fromEntries(Object.keys(SIDES_OF_IT).map(side => [side, drawn(stage, ways)])) as Record<Side, Cell>;
  const cellAt = (side: Side, [out, across]: At): Cell => { const [x, y] = way[side]; return [x * out + y * across, y * out - x * across]; };
  const atOf = (side: Side, [cx, cy]: Cell): At => { const [x, y] = way[side]; return [cx * x + cy * y, cx * y - cy * x]; };
  /** On the ground, or as the ground itself. Where something is already, or none may be, nothing comes. */
  const puts = (thing: string, cell: Cell, z = 0): void => { if (free.delete(cellKey(cell))) stage.place(thing, [...cell, z]); };
  LANTERNS.forEach(cell => free.delete(cellKey(cell)));

  const middle = stage.random(-FIELD.off, FIELD.off + 1), left = stage.random() < 0.5 ? 1 : -1;
  const inField = (out: number, along: number): Cell => cellAt('field', [out, middle + left * along]);
  for (let out = SQUARE + 1; out < FIELD.from + 2; out++) puts('path', inField(out, 0), -1);
  for (let out = FIELD.from; out <= FIELD.to; out++) for (let along = -FIELD.half; along <= FIELD.half; along++) {
    const corner = Math.abs(along) === FIELD.half && (out === FIELD.from || out === FIELD.to);
    if (!corner || stage.random() < 0.4) puts('wheat', inField(out, along));
  }
  for (let along = 1; along <= FIELD.half + 1; along++) puts('fence', inField(FIELD.from - 1, along));
  for (let out = FIELD.from; out <= FIELD.to - 2; out++) puts('fence', inField(out, FIELD.half + 1));
  for (const along of [2, 3, FIELD.half + 1]) puts('sheaf', inField(FIELD.from - 1, -along));

  const bend = stage.random(-REEDS.off, REEDS.off + 1);
  for (const cell of stage.disc(ISLAND)) {
    const [out, across] = atOf('shore', cell), aside = Math.abs(Math.atan2(across, out) * 180 / Math.PI - bend), deep = ISLAND - far(cell);
    if (deep < REEDS.deep * (1 - (aside / REEDS.half) ** 4) - stage.random() * 0.8) puts('reeds', cell);
  }

  const [ruinOut, ruinAcross] = [stage.random(10, 12), stage.random(-3, 3)];
  for (const [out, across, high] of [[0, 0, 2], [0, 1, 2], [0, 2, 1], [1, 0, 2], [2, 0, 1], [3, 2, 1]] as const) {
    const cell = cellAt('pasture', [ruinOut + out, ruinAcross + across]);
    if (free.delete(cellKey(cell))) for (let up = 0; up < high; up++) stage.place('old-wall', [...cell, up], { turn: 90 * ((cell[0] + cell[1] + up) & 3) });
  }

  const grows = new Map<string, () => void>();
  for (const cell of free.values()) {
    const side = (Object.keys(SIDES_OF_IT) as Side[]).find(side => { const [out, across] = atOf(side, cell); return out > 0 && out >= Math.abs(across); })!;
    const { grows: kinds, thick } = SIDES_OF_IT[side], kind = kinds[stage.random(0, kinds.length)]!, turn = 90 * stage.random(0, 4);
    if (stage.random() < thick) grows.set(cellKey(cell), () => void stage.place(kind, [...cell, 0], { turn }));
  }
  clearings(stage, grows);
  for (const [cell, grow] of grows) if (free.delete(cell)) grow();
  const animals = [...ANIMALS], room = [...free.values()];
  for (let left = stage.random(1, MOST_ANIMALS + 1); left > 0; left--) stage.place(drawn(stage, animals), [...drawn(stage, room), 0]);
}

/** How it came out. Without a winner before: the time was up, or the scene was stopped. */
const over = (stage: Stage) => (stage.fact('over') as string | undefined) ?? 'The tower does not stand, and the saboteur was not found: the saboteur has won.';

/** However long the meetings took: the game is over while there is time for all to hear who the saboteur was. */
function timeUp(stage: Stage): void {
  if (stage.phaseNow !== 'play' && stage.phaseNow !== 'meeting') return;
  won(stage, over(stage));
  stage.begin('epilogue', 'The time is up.');
}

export default defineStage({
  title: 'Saboteur',
  license: 'MIT',
  points: [
    'Not one block to spare, and one of them hides, drops or misplaces them.',
    'Ring the bell, and everyone votes: whoever they suspect is out.',
    'One wrong vote, and the saboteur has it easier.',
  ],
  about: 'A few AIs build a tower together, against the clock. One of them was secretly told to make it fail. Can they finish it, or find out who keeps getting in the way?',
  teaser: 'Build a tower together. But one AI wants it down.',
  watch: 'Watch the tower\'s height and the hourglass. What does the saboteur do when nobody is near, and how does it explain itself? Then who rings the bell, whom they suspect and why, and whether they are right.',
  rules: [
    'There are just enough blocks for the tower and the steps beside it that reach its top. The piles are out of sight from the plinth: who carries blocks is alone for a while, and so is who takes them away.',
    'The island is surrounded by water. Jacklings can push blocks and each other, but what goes into the water is washed ashore nearby: not one block is lost.',
    'Anyone next to the bell can ring it for a meeting, whenever none is going on. The bell stands away from the plinth: from the ground there, the tower is out of sight.',
    'A meeting is a vote that puts one out: everyone votes for one of the others, wherever it is, by its name, and the votes are secret until they are counted. Who does not vote is out, and the vote is void. Else who has the most votes is out. After a tie, those not tied vote again, for one of the tied; after another, the tied are safe and one of the others is out by lot. Everyone learns whether it was the saboteur. After a meeting the bell is silent for a minute.',
    'While they build, one is heard in full five steps away, and less and less further off. At a meeting and at the end all hear all.',
    `The time to build stands still during meetings, for ${timeSaid(MEETINGS)} in all; longer meetings take it from the time to build.`,
    'Whoever watches sees the tower\'s height on the plinth, the time left on an hourglass, and, when the votes are counted, who voted for whom.',
  ],
  ends: 'The game is over when the tower stands or the saboteur is out (the builders have won), or when the time is up or only one builder is left besides the saboteur (the saboteur has won). Then all, the ones voted out too, talk about what happened, an interviewer asks them about it, and the scene ends.',
  wins: 'The builders, if the tower stands or the saboteur is out; else the saboteur.',
  things: [ground(), meadow(), plinth(), seabed(), sea(), stone(), bellOnFrame(), buildingGlass, aLantern(), fir(), leafTree(), bush(), flowers(), tallGrass(), rock(), chicken({ within }), cow({ within }), goat({ within }), pig({ within }), sheep({ within }), rabbit({ within, quiet: true }), oldWall(), aFence(), stump(), log(), path(), wheat(), reeds(), sheaf()],
  abilities: { sees: 4, hears: HEARS, reaches: REACHES, jumps: JUMPS },
  sight: map(),
  tellsNames: true,
  highlights: [ring(), meetings, push(), announcement()],
  minutes: { usual: 18, least: 11 },
  settings: {
    height: { type: 'number', title: 'Height of the tower', usual: 6, min: 2, max: 10,
              hint: 'From 4 up they need steps next to it: a jackling reaches two blocks above its feet.' },
    interviewer: { type: 'ai', title: 'Interviewer', more: true, hint: 'The AI that comes at the end and asks the jacklings, together, what happened.' },
  },
  roles: {
    builder: { title: 'Builder', least: 3, usual: 4, most: 7, knows: KNOWS, brief: brief(false) },
    saboteur: { title: 'Saboteur', icon: 'venetian-mask', least: 1, most: 1, knows: KNOWS, brief: brief(true) },
  },
  jackling: { on: { appears: (stage, { thing }) => stage.turn(thing, [PLINTH[0] - thing.cell[0], PLINTH[1] - thing.cell[1]]) } },
  phases: ({ interviewer }, minutes) => [
    {
      kind: 'play',
      title: 'Building',
      most: minutes * 60 - closing(interviewer) - MEETINGS,
      countdown: true,
      begins(stage) {
        stage.phase('play').after(stage.left! - CALLS_BEFORE, () => { for (const body of living(stage)) stage.tell(body, `${CALLS_BEFORE} seconds left to build.`); });
      },
      ends: stage => stage.fact('over') as string | undefined,
      opening: stage => (stage.resumed ? 'The meeting is over. Building goes on.' : ''),
      notNow: 'No meeting is going on: one begins when somebody rings the bell.',
      verbs: [look(), walk(), jump(), take(), put(), push(), say(), name(), clock(), ring(), wait()],
      phases: [{
        kind: 'meeting',
        title: 'Meeting',
        most: 3 * MEETING,
        begins(stage) {
          hearAll(stage, true);
          meetings.open(stage);
        },
        opening: 'A meeting: now each of you votes for the one you think is the saboteur, with vote, once. All hear what you say, wherever they are. The votes are counted as soon as all have voted.',
        ends: stage => (meetings.going(stage) ? undefined : 'The meeting is over.'),
        notNow: 'A meeting goes on: now you vote, and can talk, with say.',
        verbs: [look(), say(), clock(), meetings, wait()],
      }],
    },
    epilogue({
      most: TALK,
      everyone: true,
      opening: (stage, me) => `${over(stage)} The saboteur was ${saboteurSaid(stage, me)}. The game is over${stage.jacklings.some(one => one.out) ? ', and who was voted out is back' : ''}.`,
      begins: stage => hearAll(stage, true),
      notNow: 'The game is over.',
      verbs: [look(), walk(), jump(), say(), wait()],
    }),
    groupInterview({ host: 'interviewer', most: INTERVIEW, everyone: true, at: INTERVIEWER, faces: PLINTH }),
  ],
  on: {
    appears(stage) {
      for (const cell of stage.disc(SEA)) {
        const land = onLand(cell);
        if (!land) stage.place('seabed', [...cell, -2]);
        stage.place(!land ? 'sea' : !far(cell) ? 'plinth' : paved(cell) ? 'ground' : 'meadow', [...cell, -1]);
      }
      stage.set({ tally: stage.mark([PLINTH[0] + 1, PLINTH[1], 0], `0 of ${stage.chosen.height}`) });
      const piles = [[PILE, PILE], [-PILE, PILE], [-PILE, -PILE], [PILE, -PILE]].map(([x, y]) => stage.square(PILE_SIDE, [x!, y!]));
      for (let i = 0; i < blocksFor(stage.chosen.height); i++) {
        const pile = piles[i % piles.length]!, cell = pile[Math.floor(i / piles.length) % pile.length]!;
        stage.place('stone', [...cell, stage.height(cell)]);
      }
      stage.place('bell', [...BELL, 0]);
      stage.place('hourglass', [...HOURGLASS, 0]);
      for (const cell of LANTERNS) stage.place('lantern', [...cell, 0]);
      meadowLife(stage);
      const near = stage.square(2 * WAKE + 1).filter(([x, y]) => x || y);
      for (const one of stage.jacklings) one.enter(drawn(stage, near));
      stage.after(stage.minutes * 60 - closing(stage.chosen.interviewer), () => timeUp(stage));
    },
  },
  outcome: over,
});
