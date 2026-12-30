// Gallery: an exhibition. Each jackling builds on a plot of its own, told every half minute how long it has left.
// When all are done, or the time is up, the exhibition opens, and each votes at the work of another that it likes best.

import { BLOCK, defineStage, timeSaid, trait, wait, type ActAnswer, type Body, type Cell, type Handle, type Jackling, type Stage } from '@jacklings/stage';
import { jump, say, walk } from '@jacklings/body';
import { clock, look, map } from '@jacklings/orientation';
import { push, put, take, throwIt } from '@jacklings/jacktions';
import { epilogue, name } from '@jacklings/social';

const MOST = 8;
/** A plot is a square this wide, its middle this far from the middle of the square. */
const PLOT = 5;
const HALF = PLOT >> 1;
const AROUND = 9;
/** How far the square reaches from its middle. */
const SQUARE = 14;
/** Whoever talks is heard across the whole square, word for word. */
const ACROSS = 2 * SQUARE;
/** Seconds the vote has for each other artist, and those kept for it, enough for the least artists: more only if building leaves it. */
const VOTING_EACH = 60;
const VOTING_KEPT = 120;
/** Seconds for talking it over after. Building gets the rest of the scene. */
const TALK = 60;
/** How often the artists are told how long they have left to build. */
const TELLS_LEFT = 30;
/** How many piles the blocks lie in at first, and what share of them. */
const PILES = 4;
const PILED = 0.5;
/** How many seconds before the vote's end who has not voted is told of it. */
const CALLS_BEFORE = 10;
const COLOURS = {
  red: '#d1403a',
  orange: '#e8873a',
  yellow: '#efcf45',
  green: '#4f9f45',
  blue: '#3c74c9',
  purple: '#8350b0',
  white: '#f1f0ea',
  black: '#26262b',
};
const OPENING = 'The exhibition is open. Vote for the work you like best, not your own: '
  + 'go to its plot and vote there, on it or right beside it. You vote once.';
const WHERE_TO_VOTE = 'Walk to the work you want to vote for: you vote on its plot or right beside it.';

// How long things take

/** Seconds the vote lasts at most, as it begins. */
const votingTime = (stage: Stage) => Math.min(VOTING_EACH * (stage.jacklings.length - 1), stage.sceneLeft - TALK);

// Where things are

/** The direction of its plot, seen from the middle. */
function directionOf(stage: Stage, artist: Jackling): number {
  return stage.jacklings.indexOf(artist) * 2 * Math.PI / MOST;
}

/** The middle of its plot. */
function plotOf(stage: Stage, artist: Jackling): Cell {
  const angle = directionOf(stage, artist);
  return [Math.round(AROUND * Math.cos(angle)), Math.round(AROUND * Math.sin(angle))];
}

/** Just outside its plot, on the side away from the middle: where its label stands. */
function besidePlot(stage: Stage, artist: Jackling): Cell {
  const angle = directionOf(stage, artist);
  const [x, y] = plotOf(stage, artist);
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const out = (HALF + 1) / Math.max(Math.abs(dx), Math.abs(dy));
  return [x + Math.round(dx * out), y + Math.round(dy * out)];
}

/** Whether the cell is on its plot, or at most so many steps beside it. */
function atPlot(stage: Stage, artist: Jackling, [x, y]: Cell, beside: number): boolean {
  const [px, py] = plotOf(stage, artist);
  return Math.max(Math.abs(x - px), Math.abs(y - py)) <= HALF + beside;
}

/** Whose plots one there is at: on one, or right beside one or two. */
const artistsAt = (stage: Stage, cell: Cell) => stage.jacklings.filter(artist => atPlot(stage, artist, cell, 1));

/** Its plot's corners, as `me` says them. */
function extent(stage: Stage, me: Body, artist: Jackling): string {
  const [x, y] = plotOf(stage, artist);
  return `from ${stage.said(me, [x - HALF, y - HALF])} to ${stage.said(me, [x + HALF, y + HALF])}`;
}

const plotSaid = (stage: Stage, me: Body, artist: Jackling) => (artist === me ? 'your own plot' : `the plot of ${stage.who(me, artist, true)}`);

function shuffled<T>(stage: Stage, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = stage.random(0, i + 1);
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

/** The cells of the square off the plots and a step around them, in random order. */
function freeCells(stage: Stage): Cell[] {
  const nearPlots = new Set(stage.jacklings.flatMap(artist => stage.square(PLOT + 2, plotOf(stage, artist))).map(String));
  return shuffled(stage, stage.disc(SQUARE - 1).filter(cell => !nearPlots.has(String(cell))));
}

/** The blocks lie in disorder, their colours mixed: some heaped in piles, the rest scattered one by one. */
function strew(stage: Stage, blocks: string[]): void {
  const cells = freeCells(stage), free = new Set(cells.map(String));
  const piles = cells.slice(0, PILES).map(middle => stage.square(3, middle).filter(cell => free.has(String(cell))));
  const scattered = cells.slice(PILES);
  const anyOf = (spot: Cell[]) => spot[stage.random(0, spot.length)]!;
  const mixed = shuffled(stage, blocks), piled = Math.round(mixed.length * PILED);
  mixed.forEach((block, i) => {
    const cell = i < piled ? anyOf(piles[i % PILES]!) : scattered[(i - piled) % scattered.length]!;
    stage.place(block, [...cell, stage.height(cell)]);
  });
}

// What they are told

const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]!);
const plotsSaid = (stage: Stage, me: Body, artists: Jackling[]) => listed(artists.map(artist => plotSaid(stage, me, artist)));

/** What one is told of a block it looks at closely: whose plot it is on. */
function onWhosePlot(stage: Stage, { thing, by, close }: { thing: Handle; by: Body; close: boolean }): string | undefined {
  if (!close || !thing.at) return undefined;
  const [x, y] = thing.at, artist = stage.jacklings.find(one => atPlot(stage, one, [x, y], 0));
  return artist && `This is on ${plotSaid(stage, by, artist)}.`;
}

/** What one is told of where it is: at whose plot. */
function atWhosePlot(stage: Stage, { thing, by }: { thing: Body; by: Body }): string | undefined {
  const artists = thing === by ? artistsAt(stage, by.cell) : [];
  return artists.length ? `You are at ${plotsSaid(stage, by, artists)}.` : undefined;
}

function tellLeft(stage: Stage): void {
  const left = Math.round(stage.left ?? 0);
  if (left > 0) for (const body of stage.present()) if (!body.done) stage.tell(body, `Time left: ${timeSaid(left)}.`);
}

function callTime(stage: Stage): void {
  for (const body of stage.present()) if (!body.voted) stage.tell(body, `${CALLS_BEFORE} seconds left to vote.`);
}

// Being done

const allDone = (stage: Stage) => stage.present().every(body => body.done);

/** It is done with its work, or not any more: the others hear it, and viewers see it beside its plot. */
function setDone(stage: Stage, artist: Jackling, isDone: boolean): void {
  artist.set({ done: isDone || null });
  artist.label?.set({ text: isDone ? `${artist.name} · done` : artist.name });
  for (const body of stage.present()) if (body !== artist) stage.tell(body, `${stage.who(body, artist)} is ${isDone ? 'done' : 'building again'}.`);
}

/** Who takes or puts down a block is not done. */
function buildsOn(stage: Stage, { by }: { by?: Jackling }): ActAnswer {
  if (!by?.done) return { told: '' };
  setDone(stage, by, false);
  return { told: 'You are building again, so you are not done any more.' };
}

const done = trait.verb('done', 'Say that your work is finished.', () => ({
  look: { icon: 'check' },
  does(stage, me) {
    if (me.done) return { told: 'You are done already.', refused: true };
    setDone(stage, me, true);
    return { told: 'You are done. The exhibition opens when all are done, or when the time is up. If you take or put down a block before, you are not done any more.' };
  },
}));

// The vote

/** Who won, once the votes are counted. */
const result = (stage: Stage) => stage.fact('counted') as string | undefined;

const votes = (n: number) => `${n} ${n === 1 ? 'vote' : 'votes'}`;
const capitalized = (text: string) => text.replace(/^./, first => first.toUpperCase());

/** The artists who got votes, with how many, most first. */
function tally(stage: Stage): [Jackling, number][] {
  const got = new Map<Jackling, number>();
  for (const body of stage.present()) {
    const chosen = stage.jacklings.find(artist => artist.id === body.voted);
    if (chosen) got.set(chosen, (got.get(chosen) ?? 0) + 1);
  }
  return [...got].sort(([, a], [, b]) => b - a);
}

/** What `body` is told of the counted votes. */
function countSaid(stage: Stage, body: Body, counted: [Jackling, number][]): string {
  if (!counted.length) return 'The votes are counted. Nobody voted.';
  const whose = (artist: Jackling) => (artist === body ? 'your plot' : `the plot of ${stage.who(body, artist, true)}, ${extent(stage, body, artist)}`);
  const lines = counted.map(([artist, n]) => `${whose(artist)}: ${votes(n)}`);
  return `The votes are counted. ${capitalized(lines.join('; '))}.`;
}

function winnersSaid(counted: [Jackling, number][]): string {
  if (!counted.length) return 'Nobody voted.';
  const most = counted[0]![1];
  const best = counted.filter(([, n]) => n === most).map(([artist]) => artist.name).sort();
  if (best.length === 1) return `The work of ${best[0]} won, with ${votes(most)}.`;
  return `The works of ${listed(best)} won together, with ${votes(most)} each.`;
}

/** The votes are counted, once: everyone hears them, viewers see them beside the plots, and the vote is over. */
function count(stage: Stage): void {
  if (result(stage)) return;
  const counted = tally(stage);
  for (const [artist, n] of counted) artist.label?.set({ text: `${artist.name}: ${votes(n)}` });
  for (const body of stage.present()) stage.tell(body, countSaid(stage, body, counted));
  stage.set({ counted: winnersSaid(counted) });
}

const vote = trait.verb('vote', 'When the exhibition is open: vote for the work whose plot you are on or right beside. Once. Not your own.', () => ({
  look: { icon: 'award' },
  secret: true,
  does(stage, me) {
    if (me.voted) return { told: 'You have voted already.', refused: true };
    const at = artistsAt(stage, me.cell), [artist, another] = at.filter(one => one !== me);
    if (!artist) return { told: `${at.length ? 'This is your own plot. ' : ''}${WHERE_TO_VOTE}`, refused: true };
    if (another) return { told: `You are at ${plotsSaid(stage, me, [artist, another])}. Go where you are at only the one you want to vote for.`, refused: true };
    me.set({ voted: artist.id });
    const missing = stage.present().filter(body => !body.voted);
    if (!missing.length) count(stage);
    else if (missing.length === 1) stage.tell(missing[0]!, 'All the others have voted.');
    return { told: `You voted for the work of ${stage.who(me, artist, true)}.` };
  },
}));

// The things

const ground = trait.thing('ground', 'The ground of the square.', () => ({
  what: BLOCK, sign: 'G', fixed: true, falls: false, look: { colour: '#9fb08a' },
}));
const plot = trait.thing('plot', 'The pale stone of a plot, one for each jackling to build on.', () => ({
  what: BLOCK, called: 'plot', sign: 'P', fixed: true, falls: false, seen: onWhosePlot, look: { colour: '#d9d2c3' },
}));
const blocks = Object.entries(COLOURS).map(([colour, hex]) => trait.thing(colour, `A block to build with, ${colour}.`, () => ({
  what: BLOCK, seen: onWhosePlot, look: { colour: hex }, on: { push: true, take: buildsOn, put: buildsOn },
})));

const moving = () => [look(), walk(), jump()];

export default defineStage({
  title: 'Gallery',
  license: 'MIT',
  points: [
    'No one tells them what art is.',
    'Then the exhibition opens: they walk around, judge each other\'s work, and vote.',
    'Honest praise, flattery, or the best blocks stolen first?',
  ],
  about: 'Give AIs a pile of coloured blocks and a few minutes. What do they make when they have to impress each other, and whom do they vote for when it can\'t be themselves?',
  teaser: 'AIs build to impress. Whom do they vote for?',
  watch: 'The works grow side by side. Watch who builds what, how each looks when it is finished, and whom each artist votes for.',
  rules: [
    'Each artist has a plot of its own to build on. Nothing stops a jackling from taking blocks from another\'s plot, or building there.',
    'While they build, every half minute each artist who is not done is told how long is left. Who says it is done, and then takes or puts down a block, is not done any more.',
    'When all are done, or the time is up, the exhibition opens. Then they can only walk around, look, talk and vote; and once the votes are counted, they have a minute more, to walk around, look and talk it over.',
    'Whatever one says, everyone on the square hears, word for word.',
    'One votes at the work, on its plot or right beside it: once, and never for one\'s own.',
    'The vote lasts at most a minute for each other artist: two minutes are kept for it, and more only if building ended early. They are not told how long: only 10 seconds before its end, who has not voted hears of it. The last who has not voted is told that all the others have.',
    'When all have voted, or when the vote\'s time is up, the votes are counted, everyone hears them, and whoever watches sees them beside the plots.',
  ],
  ends: 'Building ends when all are done or its time is up, and the vote when the votes are counted.',
  wins: 'The work with the most votes wins. Works with equally many win together.',
  things: [ground(), plot(), ...blocks.map(made => made())],
  abilities: { sees: 4, hears: ACROSS },
  sight: map(),
  tellsNames: true,
  highlights: [vote(), name()],
  minutes: { usual: 10, least: 4 },
  settings: {
    blocks: { type: 'number', title: 'Blocks of each colour', usual: 12, min: 1, max: 20, hint: 'Few blocks: they may want some of the others\'.' },
  },
  roles: {
    artist: {
      title: 'Artist', least: 3, usual: 3, most: MOST,
      knows: 'You are an artist on a square where an exhibition is held. There is no user here, and nobody answers what you write. '
        + 'Everything you learn, the square tells you: what you see and hear, and what comes of what you do. You act only through your tools.',
      brief: (stage, me) => 'You wake up on a square with plots of pale stone, and blocks of many colours lie about between them. '
        + `A voice says: "You are artists, and this is an exhibition. Each of you has a plot of its own: yours reaches ${extent(stage, me, me)}. `
        + `Impress the others with what you build on it. You have ${timeSaid(stage.left ?? 0)} to build. `
        + 'The exhibition opens when that time is up, or sooner, when each of you has said that its work is finished, with done. '
        + 'Then you all vote for the best work, never your own, and the one with the most votes wins."',
    },
  },
  jackling: {
    seen: atWhosePlot,
    on: {
      appears(stage, { thing }) {
        const artist = thing as Jackling;
        artist.set({ label: stage.mark([...besidePlot(stage, artist), 0], artist.name) });
      },
    },
  },
  phases: (_chosen, minutes) => [
    {
      kind: 'play',
      most: minutes * 60 - VOTING_KEPT - TALK,
      countdown: true,
      begins: stage => stage.phase('play').every(TELLS_LEFT, () => tellLeft(stage)),
      ends: stage => (allDone(stage) ? 'All artists are done.' : undefined),
      notNow: 'The exhibition has not opened yet.',
      verbs: [...moving(), take(), put(), push(), throwIt(), done(), say(), name(), clock(), wait()],
    },
    {
      kind: 'vote',
      title: 'Vote',
      opening: stage => `${allDone(stage) ? 'All artists are done.' : 'Building time is over.'} ${OPENING}`,
      begins(stage) {
        for (const artist of stage.jacklings) artist.label?.set({ text: artist.name });
        const time = votingTime(stage), timers = stage.phase('vote');
        timers.after(time - CALLS_BEFORE, () => callTime(stage));
        timers.after(time, () => count(stage));
      },
      ends: result,
      notNow: 'Building is over: the exhibition has opened.',
      verbs: [...moving(), say(), clock(), vote(), wait()],
    },
    epilogue({
      most: TALK,
      opening: stage => `${result(stage)} The vote is over.`,
      begins: count,
      notNow: 'Building and voting are over.',
      verbs: [...moving(), say(), wait()],
    }),
  ],
  on: {
    appears(stage) {
      for (const cell of stage.disc(SQUARE)) stage.place('ground', [...cell, -1]);
      for (const artist of stage.jacklings) {
        const middle = plotOf(stage, artist);
        for (const cell of stage.square(PLOT, middle)) stage.place('plot', [...cell, -1]);
        artist.enter(middle);
      }
      strew(stage, Object.keys(COLOURS).flatMap(colour => Array<string>(stage.chosen.blocks).fill(colour)));
    },
  },
  outcome: stage => result(stage) ?? 'There was no vote.',
});
