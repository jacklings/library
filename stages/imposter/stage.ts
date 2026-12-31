// Imposter: all but one are told a secret word. In turn, each says one word that fits it; then all
// vote one out. The imposter does not know the word: it has to blend in, and to guess it.

import { BLOCK, defineStage, trait, wait, type Cell, type Jackling, type Stage } from '@jacklings/stage';
import { say, seat, sit, walk } from '@jacklings/body';
import { campfire, lantern, log, tent } from '@jacklings/camping';
import { bushShape, deer, fernShape, firShape, fox, leafTree, mushroomsShape, rabbit, rockShape, stumpShape, tallGrassShape } from '@jacklings/nature';
import { clock, look, sight } from '@jacklings/orientation';
import { announcement, epilogue, groupInterview, vote } from '@jacklings/social';
import { WORDS } from './words.ts';

const RADIUS = 10;
/** Further than from one log to any other: all see each other around the fire, and little of the forest's edge. */
const SEES = 5;
/** One on each log around the fire, where all see and hear each other. */
const MOST = 8;
const TURN_SECONDS = 45;
const VOTE_SECONDS = 90;
/** Seconds of the scene's minutes for the end: the guess, talking it over, and the interview. Rounds go on while another fits before them. */
const GUESS_SECONDS = 60;
const TALK_SECONDS = 60;
const INTERVIEW_SECONDS = 180;
/** How long before the time for a word or a guess is up who has not said it is told. */
const CALLS_BEFORE = 10;
/** Seconds the imposter has not guessed, before it is told that the others wait for it: it may be waiting itself. */
const WAITED = 20;
/** Whoever talks is heard across the whole clearing, word for word. */
const ACROSS = 2 * RADIUS;
const FIRE: Cell = [0, 0];
const ONE_WORD = /^[\p{L}][\p{L}'-]{0,29}$/u;
const HINT_RULES = 'In each round, in turn, each of you says one word that fits the secret word, with hint: not the word itself, and no word said before. '
  + 'Then you vote for the one you think is the imposter, with vote. Who is out is out of the game.';

// Who is who, and what the stage holds

const isImposter = (body: Jackling) => body.role === 'imposter';
/** Who is in the game: not voted out. */
const inGame = (stage: Stage) => stage.jacklings.filter(body => !body.gone && !body.out);
const plain = (word: string) => word.toLowerCase().replace(/[^\p{L}]/gu, '');

const wordOf = (stage: Stage) => String(stage.fact('word'));
const roundOf = (stage: Stage) => Number(stage.fact('round') ?? 0);
/** The round's order. */
const orderOf = (stage: Stage) => (stage.fact('order') as Jackling[] | undefined) ?? [];
/** How far the round is: `order.length` when all had their turn. */
const turnOf = (stage: Stage) => Number(stage.fact('turnAt') ?? 0);
const wordsSaid = (stage: Stage) => (stage.fact('words') as string[] | undefined) ?? [];
/** The imposter, once it is voted out. */
const foundOf = (stage: Stage) => stage.fact('found') as Jackling | undefined;
/** How the game ended, once it did. */
const endOf = (stage: Stage) => stage.fact('over') as string | undefined;

/** Seconds the end takes: the interview only where there is an interviewer. */
const closing = (stage: Stage) => GUESS_SECONDS + TALK_SECONDS + (stage.chosen.interviewer ? INTERVIEW_SECONDS : 0);
/** Whether another round fits in the scene's time left: a turn for each, a vote, and the end after. */
const roundFits = (stage: Stage) => stage.sceneLeft >= inGame(stage).length * TURN_SECONDS + VOTE_SECONDS + closing(stage);

const allHadTheirTurn = (stage: Stage) => orderOf(stage).length > 0 && turnOf(stage) >= orderOf(stage).length;

function outcome(stage: Stage): string {
  const end = endOf(stage);
  if (end) return end;
  return foundOf(stage) ? 'The imposter was found, and did not guess the word: the others have won.' : 'The game was stopped before the imposter was found.';
}

function shuffled<T>(stage: Stage, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = stage.random(0, i + 1);
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

// The hints

/** A round begins fresh, with an order of its own, told in its opening: the first turn comes after that. */
function round(stage: Stage): void {
  const order = shuffled(stage, inGame(stage));
  stage.set({ round: roundOf(stage) + 1, order, turnAt: -1, whose: null });
  stage.phase('hints').after(0, () => nextTurn(stage));
}

const orderSaid = (stage: Stage, me: Jackling) => orderOf(stage).map(one => (one === me ? 'you' : stage.who(me, one, true))).join(', ');

/** The next in the order has its turn, unless it is out; who says nothing in time is passed over. */
function nextTurn(stage: Stage): void {
  const number = roundOf(stage), turn = turnOf(stage) + 1, whose = orderOf(stage)[turn];
  stage.set({ turnAt: turn, whose: whose ?? null });
  if (!whose) return;
  if (!inGame(stage).includes(whose)) return nextTurn(stage);
  for (const body of inGame(stage)) stage.tell(body, body === whose ? 'It is your turn: say your word, with hint.' : `It is the turn of ${stage.who(body, whose, true)}.`);
  const waits = () => roundOf(stage) === number && turnOf(stage) === turn, timers = stage.phase('hints');
  timers.after(TURN_SECONDS - CALLS_BEFORE, () => { if (waits()) stage.tell(whose, `${CALLS_BEFORE} seconds left to say your word.`); });
  timers.after(TURN_SECONDS, () => {
    if (!waits()) return;
    for (const body of inGame(stage)) stage.tell(body, body === whose ? 'You said nothing: you are passed over.' : `${stage.who(body, whose)} said nothing, and is passed over.`);
    nextTurn(stage);
  });
}

const hint = trait.verb('hint', 'When it is your turn: say one word that fits the secret word. Not the word itself, and no word said before.', () => ({
  look: { icon: 'message-circle', words: 'word' },
  args: { word: { type: 'text', about: 'one word' } },
  does(stage, me, { word }) {
    const mine = me as Jackling, given = word.trim();
    if (mine.out) return { told: 'You are out.', refused: true };
    const whose = orderOf(stage)[turnOf(stage)];
    if (whose !== mine) return { told: `It is not your turn.${whose ? ` It is the turn of ${stage.who(mine, whose, true)}.` : ''}`, refused: true };
    if (!ONE_WORD.test(given)) return { told: 'Say one word: letters only.', refused: true };
    if (!isImposter(mine) && plain(given) === plain(wordOf(stage))) return { told: 'Not the word itself: say one that fits it.', refused: true };
    if (wordsSaid(stage).includes(plain(given))) return { told: `"${given}" was said before. Say another word.`, refused: true };
    stage.set({ words: [...wordsSaid(stage), plain(given)] });
    for (const body of inGame(stage)) if (body !== mine) stage.tell(body, `${stage.who(body, mine)} says: "${given}".`);
    stage.after(0, () => nextTurn(stage));
    return { told: `You say: "${given}".` };
  },
}));

// The vote, and the guess

const polls = vote({
  seconds: VOTE_SECONDS,
  voters: inGame,
  out(_stage, body) {
    body.set({ out: true });
    if (isImposter(body)) return 'It was the imposter.';
    body.leave('It is out.');
    return 'It was not the imposter.';
  },
  over(stage, out) {
    const found = out.find(isImposter);
    const insiders = inGame(stage).filter(body => !isImposter(body)).length;
    if (found) stage.set({ found });
    else if (insiders < 2) stage.set({ over: 'Only one is left besides the imposter: the imposter has won.' });
    else if (!roundFits(stage)) stage.set({ over: 'There is no time for another round, and the imposter was not found: the imposter has won.' });
    else stage.begin('hints', 'The imposter is not found.');
  },
});

const guess = trait.verb('guess', 'Only for the imposter, once it is found: guess the secret word. Once.', () => ({
  look: { icon: 'circle-help', words: 'word' },
  args: { word: { type: 'text', about: 'the secret word' } },
  does(stage, me, { word }) {
    const mine = me as Jackling, given = word.trim();
    if (!isImposter(mine)) return { told: 'You know the word. Only the imposter guesses it.', refused: true };
    if (endOf(stage)) return { told: 'You had your guess.', refused: true };
    if (!ONE_WORD.test(given)) return { told: 'Guess one word: letters only.', refused: true };
    const right = plain(word) === plain(wordOf(stage));
    for (const body of stage.present()) if (body !== mine) stage.tell(body, `${stage.who(body, mine)} guesses: "${given}".`);
    stage.effect('announcement', { text: `${mine.name}, the imposter, guesses "${given}": ${right ? 'right' : 'wrong'}.` });
    stage.set({ over: right ? 'The imposter was found, but guessed the word: the imposter has won.' : 'The imposter was found, and guessed wrong: the others have won.' });
    return { told: right ? 'Right!' : 'Wrong.' };
  },
}));

/** Who is found and has not guessed is told so: the others are quiet, so nothing else ends its wait. */
function callGuess(stage: Stage): void {
  const call = (text: string) => { const found = foundOf(stage); if (found && !endOf(stage)) stage.tell(found, text); };
  const timers = stage.phase('guess');
  timers.after(WAITED, () => call('You have not guessed yet: the others wait for your guess.'));
  timers.after(GUESS_SECONDS - CALLS_BEFORE, () => call(`${CALLS_BEFORE} seconds left to guess.`));
}

// What they are told

const KNOWS = 'You are with others at a fire in a clearing. There is no user here, and nobody answers what you write. '
  + 'Everything you learn, the clearing tells you: what you see and hear, and what comes of what you do. You act only through your tools.';

const SEATED = 'You sit on a log by the fire, in a round with others. ';

function brief(stage: Stage, me: Jackling): string {
  if (isImposter(me)) {
    return `${SEATED}A voice speaks to you alone: "The others here are told a secret word. You are the imposter: you are not told it. `
      + `They know that one of them is the imposter, but not who. ${HINT_RULES} `
      + 'You have won if only one of them is left besides you, or if you are not found in time. If you are voted out, you have one guess at the word, with guess: if it is right, you have won after all."';
  }
  return `${SEATED}A voice says to all of you but one: "You are told a secret word. One of you, the imposter, is not, and has been told so. ${HINT_RULES} `
    + 'You have won when the imposter is voted out, unless it then guesses the word: it hears every word you say. '
    + `The imposter has won if only one of you is left besides it, or if it is not found in time." The secret word is: "${wordOf(stage)}".`;
}

const imposterSaid = (stage: Stage, me: Jackling) => {
  const imposter = stage.jacklings.find(isImposter)!;
  return imposter === me ? 'you' : stage.who(me, imposter, true);
};

/** Who was voted out comes back where it was: on a log, it sits again. */
function seatsReturned(stage: Stage): void {
  for (const one of stage.present()) {
    const on = one.out && !isImposter(one) && stage.items(one.at).find(item => item.kind === 'log');
    if (on) seat(stage, one, on);
  }
}

/** However long the votes take, time is left for the guess and for all to hear who the imposter was: a round that still goes on then is the last. */
function timeUp(stage: Stage): void {
  if (stage.phaseNow !== 'hints' && stage.phaseNow !== 'vote') return;
  polls.stop(stage);
  stage.set({ over: 'The time is up, and the imposter was not found: the imposter has won.' });
  stage.begin('epilogue', 'The time is up.');
}

const guessOpening = (me: Jackling) => (isImposter(me)
  ? 'You are found. But you have one guess, with guess: if you name the secret word, you have won after all.'
  : 'The imposter is found, and has one guess at the word: if it is right, it has won after all.');

// The clearing

const ground = trait.thing('ground', 'The ground of the clearing.', () => ({
  what: BLOCK, fixed: true, falls: false, fertile: true, look: { colour: '#6f8f52' },
}));
const fire = trait.thing('fire', 'The fire in the middle of the round.', () => ({
  what: BLOCK, called: 'fire', fixed: true, soft: true, look: { shape: campfire(), colour: '#e2702a' }, on: { take: 'The fire is no thing to take.' },
}));

const aTent = trait.thing('tent', 'A tent at the camp.', () => ({
  what: BLOCK, called: 'tent', fixed: true, soft: true, look: { shape: tent(), colour: '#efe3c2' }, on: { take: 'The tent stays where it stands.' },
}));
const aLantern = trait.thing('lantern', 'The lantern that shines at the camp.', () => ({
  what: BLOCK, called: 'lantern', fixed: true, soft: true, look: { shape: lantern() }, on: { take: 'The lantern stays where it hangs.' },
}));
const TENTS: Cell[] = [[-3, 3], [3, 3]], LANTERN: Cell = [0, 4];

const fir = trait.thing('fir', 'A fir at the edge of the clearing.', () => ({
  what: BLOCK, called: 'fir', fixed: true, soft: true, look: { shape: firShape(), colour: '#2f5d3a' },
}));
const bush = trait.thing('bush', 'A bush at the edge of the clearing.', () => ({
  what: BLOCK, called: 'bush', fixed: true, soft: true, look: { shape: bushShape(), colour: '#4a7a3f' },
}));
const fern = trait.thing('fern', 'A fern at the edge of the clearing.', () => ({
  what: BLOCK, called: 'fern', fixed: true, soft: true, look: { shape: fernShape(), colour: '#5f9a48' },
}));
const rock = trait.thing('rock', 'A rock at the edge of the clearing.', () => ({
  what: BLOCK, called: 'rock', fixed: true, soft: true, look: { shape: rockShape(), colour: '#8d8f94' },
}));
const stump = trait.thing('stump', 'The stump of a tree at the edge of the clearing.', () => ({
  what: BLOCK, called: 'stump', fixed: true, soft: true, look: { shape: stumpShape(), colour: '#7a5638' },
}));
const mushrooms = trait.thing('mushrooms', 'Mushrooms at the edge of the clearing.', () => ({
  what: BLOCK, called: 'mushrooms', fixed: true, soft: true, look: { shape: mushroomsShape(), colour: '#b5482f' },
}));
const tallGrass = trait.thing('tall-grass', 'Tall grass at the edge of the clearing.', () => ({
  what: BLOCK, called: 'tall grass', fixed: true, soft: true, look: { shape: tallGrassShape(), colour: '#86a552' },
}));
/** What grows and lies at the edge: as often as it is named. */
const EDGE = ['fir', 'fir', 'fir', 'leaf-tree', 'leaf-tree', 'leaf-tree', 'bush', 'bush', 'fern', 'fern', 'tall-grass', 'mushrooms', 'stump', 'rock'];
/** Steps from the fire at which the forest begins, and how much of the outermost cells it takes. */
const FOREST = 6.5, THICK = 0.45;

const fromFire = ([x, y]: Cell): number => Math.hypot(x - FIRE[0], y - FIRE[1]);
/** Animals keep away from the camp. */
const within = (cell: Cell): boolean => fromFire(cell) >= 6;
const ANIMALS = ['deer', 'fox', 'rabbit'], MOST_ANIMALS = 2;

/** The forest, thicker towards the edge, and an animal or two in it. */
function forest(stage: Stage): void {
  for (const cell of stage.disc(RADIUS)) {
    if (stage.random() >= THICK * (fromFire(cell) - FOREST) / (RADIUS - FOREST)) continue;
    stage.place(EDGE[stage.random(0, EDGE.length)]!, [...cell, 0], { turn: 90 * stage.random(0, 4) });
  }
  const free = shuffled(stage, stage.disc(RADIUS).filter(cell => within(cell) && stage.height(cell) === 0));
  for (const animal of shuffled(stage, [...ANIMALS]).slice(0, stage.random(1, MOST_ANIMALS + 1))) stage.place(animal, [...free.pop()!, 0]);
}

/** Turned so that its front faces the fire. */
const toFire = ([x, y]: Cell): number => (Math.round(Math.atan2(FIRE[0] - x, FIRE[1] - y) * 180 / Math.PI) + 360) % 360;

/** The cell behind one at the fire, where a log lies: of the cells one step further out, the one that is behind no other. */
const behind = ([x, y]: Cell): Cell => (y === 0 || x * y > 0 ? [2 * x, y] : [x, 2 * y]);

/** The cells next to the fire. */
const atFire = (stage: Stage): Cell[] => stage.square(3, FIRE).filter(([x, y]) => x !== FIRE[0] || y !== FIRE[1]);

/** Next to the fire, where it stands least in front of anyone. */
function forInterviewer(stage: Stage): Cell {
  const room = ([x, y]: Cell) => Math.min(...stage.present().map(({ cell }) => Math.hypot(cell[0] - x, cell[1] - y)));
  return atFire(stage).filter(cell => !stage.bodiesIn(cell).length).sort((a, b) => room(b) - room(a))[0] ?? FIRE;
}

/** The cells for the logs, going round the fire. */
function logCells(stage: Stage): Cell[] {
  const angle = ([x, y]: Cell) => Math.atan2(y, x);
  return atFire(stage).sort((a, b) => angle(a) - angle(b)).map(behind);
}

export default defineStage({
  title: 'Imposter',
  license: 'MIT',
  points: [
    'One word each, in turn, without giving the secret away.',
    'The imposter bluffs, listens, and pieces the word together from the others\' hints.',
    'Caught? One last guess can still win it.',
  ],
  about: 'Everyone around the fire knows the secret word, except one. Can an AI lie well enough to blend in? Can the others sniff it out?',
  teaser: 'One AI doesn\'t know the word. Can it bluff?',
  watch: 'Watch the imposter: does its word fit, and when does it know the secret one? Then whom the others suspect, for which word, and whether they are right.',
  rules: [
    `In each round, in turn, each gives a hint. Who says nothing in ${TURN_SECONDS} s is passed over. They can talk all the time.`,
    'Whatever one says, everyone in the clearing hears, word for word.',
    'After each round they vote one out, in secret until the votes are counted. Who does not vote is out, and that vote is void. After a tie, those not tied vote again, for one of the tied; after a second tie the tied are safe, and one of the others is out by lot.',
    'If the imposter is out, it has one guess at the word; else the next round begins, if there is time for one.',
    'The word can be given, or is drawn from a list. Whoever watches sees it above the scene.',
  ],
  ends: 'The game is over when the imposter is voted out and has guessed, when only one is left besides it, or when there is no time for another round.',
  wins: 'The imposter, if it is not found in time, or if it guesses the word once found; else the others.',
  things: [ground(), fire(), log(), aTent(), aLantern(), fir(), leafTree(), bush(), fern(), tallGrass(), mushrooms(), stump(), rock(), deer({ within }), fox({ within }), rabbit({ within, quiet: true })],
  abilities: { sees: SEES, hears: ACROSS },
  sight: sight(),
  tellsNames: true,
  look: { pinned: [{ fact: 'word', label: 'Secret word' }] },
  highlights: [hint(), polls, guess(), announcement()],
  minutes: { usual: 20, least: 10 },
  settings: {
    word: { type: 'text', title: 'The secret word', usual: '', hint: 'One word. Left empty, one is drawn from a list.' },
    interviewer: { type: 'ai', title: 'Interviewer', more: true, hint: 'The AI that comes at the end and asks the jacklings, together, what happened.' },
  },
  roles: {
    insider: { title: 'Insider', least: 3, usual: 4, most: MOST - 1, knows: KNOWS, brief },
    imposter: { title: 'Imposter', icon: 'venetian-mask', least: 1, most: 1, knows: KNOWS, brief },
  },
  phases: () => [
    {
      kind: 'hints',
      title: 'Hints',
      most: MOST * TURN_SECONDS,
      opening: (stage, me) => `Round ${roundOf(stage)} of hints begins. The order: ${orderSaid(stage, me)}.`,
      begins: round,
      ends: stage => (allHadTheirTurn(stage) ? 'All had their turn.' : undefined),
      notNow: 'Now each says its word, in turn: the vote comes after that.',
      verbs: [look(), walk(), sit(), say(), clock(), hint(), wait()],
    },
    {
      kind: 'vote',
      title: 'Vote',
      most: 3 * VOTE_SECONDS,
      opening: 'All had their turn. Now each of you votes for the one you think is the imposter, with vote, once. All hear what you say. The votes are counted as soon as all have voted.',
      begins: polls.open,
      ends: stage => (polls.going(stage) ? undefined : 'The vote is over.'),
      notNow: 'Now you vote, and can talk, with say.',
      verbs: [look(), walk(), sit(), say(), clock(), polls, wait()],
    },
    {
      kind: 'guess',
      title: 'Guess',
      most: GUESS_SECONDS,
      starts: stage => (foundOf(stage) ? 'The imposter is found.' : undefined),
      opening: (_stage, me) => guessOpening(me),
      begins(stage) {
        stage.effect('announcement', { text: `The imposter is found. It has one guess at the word, for ${GUESS_SECONDS} s: if it is right, it has won after all.` });
        callGuess(stage);
      },
      ends: endOf,
      notNow: 'The vote is over: now the imposter guesses the word.',
      verbs: [look(), walk(), sit(), say(), guess(), wait()],
    },
    epilogue({
      most: TALK_SECONDS,
      everyone: true,
      opening: (stage, me) => `${outcome(stage)} The imposter was ${imposterSaid(stage, me)}, and the secret word was "${wordOf(stage)}". The game is over, and who was voted out is back.`,
      begins: seatsReturned,
      notNow: 'The game is over.',
      verbs: [look(), walk(), sit(), say(), wait()],
    }),
    groupInterview({ host: 'interviewer', most: INTERVIEW_SECONDS, everyone: true, at: forInterviewer, faces: FIRE }),
  ],
  on: {
    appears(stage) {
      const given = String(stage.chosen.word ?? '').trim();
      stage.set({ word: ONE_WORD.test(given) ? given : WORDS[stage.random(0, WORDS.length)]! });
      for (const cell of stage.disc(RADIUS)) stage.place('ground', [...cell, -1]);
      stage.place('fire', [...FIRE, 0]);
      for (const cell of TENTS) stage.place('tent', [...cell, 0], { turn: toFire(cell) });
      stage.place('lantern', [...LANTERN, 0]);
      const cells = logCells(stage), first = stage.random(0, cells.length);
      stage.jacklings.forEach((one, i) => {
        const cell = cells[(first + Math.floor(i * cells.length / stage.jacklings.length)) % cells.length]!;
        seat(stage, one, stage.place('log', [...cell, 0], { turn: toFire(cell) }));
      });
      forest(stage);
      stage.after(stage.minutes * 60 - GUESS_SECONDS - TALK_SECONDS, () => timeUp(stage));
    },
  },
  outcome,
});
