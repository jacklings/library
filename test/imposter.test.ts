// Imposter, played on the engine with no AI: the test acts as the jacklings.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';
import { NEIGHBOURS, WORDS } from '../stages/imposter/words.ts';

before(sandboxReady);

const stage = async () => loaded(await built({ folder: join(import.meta.dirname, '..', 'stages', 'imposter'), id: 'jacklings/imposter' })).stage!;
const said = (dx: number, dy: number): string => [dx && `${Math.abs(dx)} ${dx > 0 ? 'east' : 'west'}`, dy && `${Math.abs(dy)} ${dy > 0 ? 'north' : 'south'}`].filter(Boolean).join(', ');

const IMPOSTER = { settings: { word: 'honey', interviewer: 'some/model' }, cast: [{ role: 'imposter', model: 'a/b', prompt: '', count: 1 }, { role: 'insider', model: 'a/b', prompt: '', count: 3 }], saving: 'medium' as const, minutes: 20 };

test('who is voted out comes back where it was for the epilogue, then an interviewer arrives knowing only who is there, the place and how it went; all hear it and each other, it is told when all are quiet, and it ends the interview; nobody hears of being watched or of phases, and the interviewer is told never to call it a game', async () => {
  const { act, rest, pass, stop, phase, ended, lines, present, scene, things } = played(await stage(), { seed: 5, params: IMPOSTER });
  const all = [1, 2, 3, 4], names = scene.jacklings.map(member => member.name!);
  const hush = () => { for (let twice = 0; twice < 2; twice++) { for (const who of all) rest(who); pass(0); } };
  const voteOut = async (out: number, voters: number[]) => { for (const who of voters) await act(who, 'vote', { who: names[(who === out ? (out % 4) : out - 1)]! }); pass(0); };
  stop();
  pass(0);
  assert.equal(phase(), 'vote');
  await voteOut(4, all);
  assert.deepEqual(present().map(one => one.id), [1, 2, 3], 'the insider voted out left');
  const gone = lines.findLast(line => line.type === 'exit' && line.thing.id === 4);
  assert.ok(gone);
  stop();
  pass(0);
  assert.equal(phase(), 'vote');
  await voteOut(1, [1, 2, 3]);
  assert.equal(phase(), 'guess');
  await act(1, 'guess', { word: 'bread' });
  pass(0);
  assert.equal(phase(), 'epilogue');
  assert.deepEqual(present().map(one => one.id), all, 'who was voted out is back');
  hush();
  assert.equal(phase(), 'interview');
  const host = scene.jacklings.find(member => 'setting' in member)!;
  assert.deepEqual([host.number, host.name, host.model], [5, 'Interviewer', 'some/model']);
  const stands = things().get('host 5')!.at!, logs = [...things().values()].filter(thing => thing.kind === 'log').map(log => log.at!);
  assert.equal(Math.max(...stands.slice(0, 2).map(Math.abs)), 1, 'it stands next to the fire');
  assert.ok(logs.every(log => Math.hypot(log[0] - stands[0], log[1] - stands[1]) > 1), 'and right in front of nobody');
  for (const who of all) {
    const seen = lines.filter(line => line.type === 'told' && line.who === who && line.text.startsWith('Interviewer is at (')).length;
    assert.equal(seen, 1, `${who} is told once that it stands there`);
  }
  const [knows, brief] = lines.filter(line => line.type === 'told' && line.who === 5).map(line => line.type === 'told' && line.text);
  assert.match(String(knows), /Never call what happened a game/);
  assert.match(String(brief), new RegExp(`^Here are: ${names.join(', ')}\\.\\nThe place: .*\\nHow it ended: .*The imposter was found, and guessed wrong: the others have won\\. All were quiet\\.$`));
  assert.match(await act(5, 'ask', { text: 'What happened here?' }), /^Everyone heard you\./);
  for (const who of all) assert.ok(lines.some(line => line.type === 'told' && line.who === who && line.text.includes('Interviewer: "What happened here?"')), `${who} hears the question`);
  await act(1, 'answer', { text: 'I did not know the word.' });
  assert.ok(lines.some(line => line.type === 'told' && line.who === 5 && line.text === `${names[0]} answers: "I did not know the word."`), 'the interviewer hears the answer');
  assert.ok(lines.some(line => line.type === 'told' && line.who === 2 && line.text.includes('answers: "I did not know the word."')), 'and so do the others');
  const quiet = () => lines.filter(line => line.type === 'told' && line.who === 5 && line.text.startsWith('Everyone is quiet now.')).length;
  hush();
  assert.equal(quiet(), 1, 'all quiet: the interviewer is told so, and decides');
  assert.equal(phase(), 'interview');
  assert.match(await act(5, 'end'), /^The interview is over\./);
  pass(0);
  assert.deepEqual(ended(), { why: 'The imposter was found, and guessed wrong: the others have won.', by: 'stage' }, 'it ended as the stage says it came out');
  assert.ok(!lines.some(line => line.type === 'told' && line.who !== 5 && /watch|\bphases?\b|\binterview\b/i.test(line.text)), 'no jackling hears of being watched, of phases, or of an interview: only who asks, by name');
});

test('each sits on a log of its own that faces the fire from the first line on, is told so, sees all the others, and may walk away and sit down again', async () => {
  for (const count of [3, 7]) {
    const { act, things, lines, scene } = played(await stage(), { seed: 5, params: { ...IMPOSTER, cast: [IMPOSTER.cast[0]!, { ...IMPOSTER.cast[1]!, count }] } });
    const me = () => [...things().values()].find(thing => thing.what === 'jackling' && thing.id === 2)!;
    const logs = [...things().values()].filter(thing => thing.kind === 'log').map(log => String(log.at)), entered = lines.flatMap(line => (line.type === 'enter' && line.thing.what === 'jackling' ? [line.thing] : []));
    assert.deepEqual(entered.map(thing => [String(thing.at), thing.sits]), logs.map(at => [at, 0.375]));
    assert.equal(new Set(logs).size, count + 1);
    for (const { number } of scene.jacklings.slice(0, count + 1)) {
      assert.ok(lines.some(line => line.type === 'told' && line.who === number && line.text.startsWith('You sit on a log by the fire, in a round with others.')));
      const seen = await act(number, 'look');
      assert.match(seen, /You sit on the log\./);
      assert.equal(seen.match(/ It sits on the log\./g)?.length, count);
    }
    const [x, y] = me().at as unknown as [number, number], out = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'east' : 'west') : (y > 0 ? 'north' : 'south');
    assert.equal(Math.round(Math.sin(Number(me().turn) * Math.PI / 180) * Math.hypot(x, y)), -x || 0, 'it faces the fire');
    await act(2, 'say', { text: 'A fine evening.' });
    assert.equal(me().sits, 0.375);
    assert.match(await act(2, 'walk', { path: `1 ${out}` }), /^You walked/);
    assert.equal(me().sits, undefined);
    const [nx, ny] = me().at as unknown as [number, number];
    assert.match(await act(2, 'sit', { what: 'log', where: `(${said(x - nx, y - ny)})` }), /^You sit down on the log\./);
    assert.deepEqual([me().at, me().sits], [[x, y, 0], 0.375]);
  }
});

const clearing = async (seed: number) => {
  const scene = played(await stage(), { seed, params: IMPOSTER }), all = [...scene.things().values()];
  const at = (kinds: string[]) => all.filter(thing => kinds.includes(String(thing.kind))).map(thing => thing.at as number[]);
  return { scene, plants: at(['fir', 'leaf-tree', 'bush', 'fern', 'tall-grass', 'mushrooms', 'stump', 'rock']), trees: ['fir', 'leaf-tree'].map(kind => at([kind]).length), animals: all.filter(thing => thing.what === 'creature') };
};
const far = ([x, y]: number[]) => Math.hypot(x!, y!);

test('the seed scatters a forest at the edge of the clearing, thicker further out, and one or two animals in it', async () => {
  const drawn = await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(clearing));
  for (const { plants, animals } of drawn) {
    assert.ok(plants.length >= 25 && plants.length <= 90, `${plants.length}`);
    assert.ok(plants.every(at => far(at) > 6.5));
    assert.ok(animals.length === 1 || animals.length === 2);
    assert.equal(new Set(animals.map(animal => animal.kind)).size, animals.length);
  }
  assert.ok(new Set(drawn.flatMap(({ animals }) => animals.map(animal => animal.kind))).size === 3);
  const [firs, leafy] = [0, 1].map(kind => drawn.reduce((sum, { trees }) => sum + trees[kind]!, 0)) as [number, number];
  assert.ok(firs > 0.35 * (firs + leafy) && firs < 0.65 * (firs + leafy), `${firs} firs, ${leafy} leaf trees`);
  assert.notDeepEqual(drawn[0]!.plants, drawn[1]!.plants);
  assert.deepEqual((await clearing(1)).plants, drawn[0]!.plants);
});

test('the animals wander at the edge, never into the camp, and wake nobody', async () => {
  for (const seed of [1, 2, 3]) {
    const { scene } = await clearing(seed);
    let woke = false;
    void scene.act(1, 'look').then(() => scene.act(1, 'wait')).then(() => { woke = true; });
    await scene.settled();
    for (let second = 0; second < 34; second++) { scene.pass(1); await scene.settled(); }
    assert.equal(woke, false);
    scene.pass(300);
    const steps = scene.lines.flatMap(line => (line.type === 'change' && line.thing.what === 'creature' && line.now.at ? [line.now.at as number[]] : []));
    assert.ok(steps.length > 5);
    assert.ok(steps.every(at => far(at) >= 6 && far(at) <= 10.5 && at[2] === 0));
  }
});

test('the secret word is pinned for whoever watches, and the imposter is told it nowhere before the epilogue', async () => {
  const imposterStage = await stage(), { act, pass, phase, lines, things, scene } = played(imposterStage, { seed: 5, params: IMPOSTER });
  const wordsTo = (who: number) => lines.filter(line => line.type === 'told' && line.who === who && line.text.includes('honey')).length;
  assert.deepEqual(imposterStage.looks(scene.chosen).stage.pinned, [{ fact: 'word', label: 'Secret word' }]);
  assert.equal([...things().values()].find(thing => thing.what === 'stage')!.word, 'honey');
  assert.ok(![...things().values()].some(thing => thing.what !== 'stage' && JSON.stringify(thing).includes('honey')), 'nothing in the world shows it');
  const imposter = scene.jacklings[0]!, name = imposter.name!;
  assert.ok(lines.some(line => line.type === 'told' && line.who === imposter.number && line.text.includes('You are the imposter')));
  for (const where of [undefined, 'here', '1 north', '1 south', '1 east', '1 west']) await act(imposter.number, 'look', where ? { where } : {});
  await act(imposter.number, 'guess', { word: 'bee' });
  pass(4 * 45);
  assert.equal(phase(), 'vote');
  for (const { number } of scene.jacklings) await act(number, 'vote', { who: number === imposter.number ? scene.jacklings.find(one => one !== imposter)!.name! : name });
  pass(0);
  assert.equal(phase(), 'guess');
  assert.equal(wordsTo(imposter.number), 0);
  assert.ok(scene.jacklings.every(one => one === imposter || wordsTo(one.number) === 1), 'the others were told it once');
  await act(imposter.number, 'guess', { word: 'bee' });
  pass(0);
  assert.deepEqual([phase(), wordsTo(imposter.number)], ['epilogue', 1]);
});

test('each round of hints begins fresh: its order is drawn and told in its opening, before the first turn, and after a vote the next round has hints of its own', async () => {
  const { act, pass, phase, lines, scene } = played(await stage(), { seed: 5, params: IMPOSTER });
  const names = scene.jacklings.map(member => member.name!);
  const told = (who: number) => lines.flatMap((line, at) => (line.type === 'told' && line.who === who ? [{ at, text: line.text }] : []));
  const YOUR_TURN = 'It is your turn: say your word, with hint.';
  /** Who has the turn: the last told it is theirs, since the round began. */
  const turnSince = (from: number) => lines.findLastIndex((line, at) => at >= from && line.type === 'told' && line.text === YOUR_TURN);
  let word = 0;
  const playRound = async (number: number, players: number[]) => {
    assert.equal(phase(), 'hints');
    const begun = lines.findIndex(line => line.type === 'told' && line.text.startsWith(`Round ${number} of hints begins.`));
    assert.ok(begun >= 0, `round ${number} begins`);
    const orders = players.map(who => {
      const opening = told(who).find(one => one.at >= begun && one.text.startsWith(`Round ${number} of hints begins. The order: `));
      assert.ok(opening, `${names[who - 1]} is told the order of round ${number}`);
      const firstTurn = told(who).find(one => one.at > begun && (one.text === YOUR_TURN || one.text.startsWith('It is the turn of')));
      assert.ok(firstTurn && opening.at < firstTurn.at, `${names[who - 1]} knows the order before the first turn`);
      return opening.text.match(/The order: (.*?)\.$/m)![1]!.split(', ').map(one => (one === 'you' ? names[who - 1] : one));
    });
    assert.ok(orders.every(order => JSON.stringify(order) === JSON.stringify(orders[0])), 'all are told the same order');
    const turns: string[] = [];
    for (let turn = 0; turn < players.length; turn++) {
      const who = (lines[turnSince(begun)] as { who: number }).who;
      turns.push(names[who - 1]!);
      assert.match(await act(who, 'hint', { word: ['apple', 'bee', 'cake', 'drop', 'flower', 'gold', 'jar'][word++]! }), /^You say/);
      pass(0);
    }
    assert.deepEqual(turns, orders[0], 'the turns go in the order told');
    assert.equal(phase(), 'vote', 'all had their turn');
    return orders[0]!;
  };
  const first = await playRound(1, [1, 2, 3, 4]);
  for (const who of [1, 2, 3, 4]) await act(who, 'vote', { who: names[who === 4 ? 0 : 3]! });
  pass(0);
  const second = await playRound(2, [1, 2, 3]);
  assert.equal(second.length, 3, 'who is out is out of the order');
  assert.ok(!second.includes(names[3]!) && first.includes(names[3]!));
});

test('the interview ends when its time is up, whatever its interviewer does', async () => {
  const { pass, stop, rest, phase, ended } = played(await stage(), { seed: 5, params: IMPOSTER });
  for (const kind of ['hints', 'vote']) {
    assert.equal(phase(), kind);
    stop();
    pass(0);
  }
  for (let twice = 0; twice < 2; twice++) { for (const who of [1, 2, 3, 4]) rest(who); pass(0); }
  assert.equal(phase(), 'interview');
  pass(179);
  assert.equal(phase(), 'interview');
  pass(1);
  assert.equal(ended()?.by, 'time');
});

test('a new round begins only while one fits in the scene\'s time left, with the end after it: else the imposter has won, and they talk it over', async () => {
  const { act, pass, stop, phase, lines, scene } = played(await stage(), { seed: 5, params: { ...IMPOSTER, minutes: 10 } });
  const names = scene.jacklings.map(member => member.name!), all = [1, 2, 3, 4];
  pass(100);
  stop();
  pass(0);
  assert.equal(phase(), 'vote');
  for (const who of all) await act(who, 'vote', { who: names[who === 4 ? 0 : 3]! });
  pass(0);
  assert.equal(phase(), 'epilogue', 'three turns, a vote and the end take 8 min 45 s, and 8 min 20 s are left');
  assert.ok(lines.some(line => line.type === 'told' && line.text.startsWith('There is no time for another round, and the imposter was not found: the imposter has won.')));
});

const toldTo = (lines: ReturnType<typeof played>['lines'], who: number, from = 0) => lines.slice(from).flatMap(line => (line.type === 'told' && line.who === who ? [`${Math.round(line.t)} ${line.text}`] : []));
/** All vote the imposter out: it is the first of the cast. */
async function finds({ act, pass, stop, scene }: ReturnType<typeof played>): Promise<void> {
  const names = scene.jacklings.map(member => member.name!);
  stop();
  pass(0);
  for (const who of [1, 2, 3, 4]) await act(who, 'vote', { who: names[who === 1 ? 1 : 0]! });
  pass(0);
}

test('an imposter that is found and waits is told that the others wait for its guess, and of the last 10 seconds; what it guesses all hear', async () => {
  const playing = played(await stage(), { seed: 5, params: IMPOSTER }), { act, pass, phase, lines, scene } = playing;
  await finds(playing);
  assert.equal(phase(), 'guess');
  const found = lines.length;
  pass(49);
  assert.deepEqual(toldTo(lines, 1, found).map(text => text.replace(/^\d+ /, '')), ['You have not guessed yet: the others wait for your guess.']);
  pass(1);
  assert.match(toldTo(lines, 1).at(-1)!, /10 seconds left to guess\.$/);
  await act(1, 'guess', { word: 'bee' });
  for (const who of [2, 3, 4]) assert.ok(toldTo(lines, who, found).some(text => text.endsWith(`${scene.jacklings[0]!.name} guesses: "bee".`)));
});

test('who has the turn is told of the last 10 seconds, and nobody is told any other time before the game is over', async () => {
  const playing = played(await stage(), { seed: 5, params: IMPOSTER }), { pass, lines } = playing;
  const calls = () => lines.filter(line => line.type === 'told' && line.text === '10 seconds left to say your word.').length;
  pass(34);
  assert.equal(calls(), 0);
  pass(1);
  assert.equal(calls(), 1);
  await finds(playing);
  assert.deepEqual(lines.filter(line => line.type === 'told' && /\d+ (s|min|seconds)\b/.test(line.text) && !/^10 seconds left/.test(line.text)), []);
});

test('what a phase does not offer is refused with why, and whose turn it is', async () => {
  const { act, stop, pass, lines } = played(await stage(), { seed: 5, params: IMPOSTER });
  const turn = lines.findLast(line => line.type === 'told' && line.text.startsWith('It is your turn')) as { who: number };
  assert.match(await act(turn.who === 1 ? 2 : 1, 'hint', { word: 'bee' }), /^It is not your turn\. It is the turn of \w+\./);
  assert.match(await act(1, 'vote', { who: 'x' }), /Now each says its word, in turn: the vote comes after that\./);
  stop();
  pass(0);
  assert.match(await act(1, 'hint', { word: 'bee' }), /Now you vote, and can talk, with say\./);
});

test('all hear what one says, word for word, from one edge of the clearing to the other', async () => {
  const { act, lines } = played(await stage(), { seed: 5, params: IMPOSTER });
  await act(1, 'walk', { path: '12 west' });
  await act(2, 'walk', { path: '12 east' });
  await act(1, 'say', { text: 'one two three four five six seven' });
  for (const who of [2, 3, 4]) assert.ok(toldTo(lines, who).some(text => text.includes('says: "one two three four five six seven"')));
});

test('without an interviewer no time is kept for one: another round fits; and where the imposter was not found, all are told who it was', async () => {
  const { act, pass, stop, phase, lines, scene } = played(await stage(), { seed: 5, params: { ...IMPOSTER, settings: { word: 'honey' }, minutes: 10 } });
  const names = scene.jacklings.map(member => member.name!);
  pass(100);
  stop();
  pass(0);
  for (const who of [1, 2, 3, 4]) await act(who, 'vote', { who: names[who === 4 ? 0 : 3]! });
  pass(0);
  assert.equal(phase(), 'hints');
  stop();
  pass(0);
  for (const who of [1, 2, 3]) await act(who, 'vote', { who: names[who === 3 ? 0 : 2]! });
  pass(0);
  assert.equal(phase(), 'epilogue');
  assert.ok(toldTo(lines, 2).some(text => text.includes(`The imposter was ${names[0]}, and the secret word was "honey".`)));
  assert.ok(toldTo(lines, 1).some(text => text.includes('The imposter was you, and the secret word was "honey".')));
});

/** All are told, once the game is over, who the imposter was and what the word was. */
const allKnow = ({ lines, scene, phase }: ReturnType<typeof played>, how: RegExp) => {
  assert.equal(phase(), 'epilogue');
  const [imposter] = scene.jacklings;
  for (const { number } of scene.jacklings.filter(one => !('setting' in one))) {
    const over = toldTo(lines, number).filter(text => text.includes(`The imposter was ${number === imposter!.number ? 'you' : imposter!.name}, and the secret word was "honey".`));
    assert.equal(over.length, 1, `${number}`);
    assert.match(over[0]!, how);
  }
};

test('however the game ends, all are told who the imposter was and what the word was, those voted out too, who sit on their logs again', async () => {
  for (const [word, how] of [['bee', /guessed wrong/], ['honey', /but guessed the word/], [undefined, /did not guess the word/]] as const) {
    const playing = played(await stage(), { seed: 5, params: IMPOSTER });
    await finds(playing);
    if (word) await playing.act(1, 'guess', { word });
    playing.pass(word ? 0 : 60);
    allKnow(playing, how);
  }
  const left = played(await stage(), { seed: 5, params: IMPOSTER }), names = left.scene.jacklings.map(member => member.name!);
  for (const players of [[1, 2, 3, 4], [1, 2, 3]]) {
    left.stop();
    left.pass(0);
    for (const who of players) await left.act(who, 'vote', { who: names[who === players.at(-1) ? 0 : players.length - 1]! });
    left.pass(0);
  }
  allKnow(left, /Only one is left/);
  assert.deepEqual([...left.things().values()].filter(thing => thing.what === 'jackling').slice(0, 4).map(thing => thing.sits), [0.375, 0.375, 0.375, 0.375]);
});

test('where a vote takes longer than the scene has time for, the game is over while there is time to hear it, and all are told who the imposter was', async () => {
  const playing = played(await stage(), { seed: 5, params: { settings: { word: 'honey' }, cast: [IMPOSTER.cast[0]!, { ...IMPOSTER.cast[1]!, count: 7 }], saving: 'medium', minutes: 10 } });
  const names = playing.scene.jacklings.map(member => member.name!);
  playing.pass(8 * 45);
  assert.equal(playing.phase(), 'vote');
  playing.pass(60);
  for (const [at, whom] of [2, 1, 1, 1, 1, 2, 2, 2].entries()) await playing.act(at + 1, 'vote', { who: names[whom - 1]! });
  playing.pass(59);
  assert.equal(playing.phase(), 'vote', 'a tie: they vote again');
  playing.pass(1);
  allKnow(playing, /The time is up, and the imposter was not found/);
  assert.equal(playing.ended(), null);
});

test('the words are plain, each once, none is part of another, and each has two neighbours at least', () => {
  assert.ok(WORDS.length >= 200);
  assert.equal(new Set(WORDS).size, WORDS.length);
  assert.deepEqual(WORDS.filter(word => !/^[a-z]{3,}$/.test(word)), []);
  assert.deepEqual(WORDS.flatMap(word => WORDS.filter(other => other !== word && other.includes(word)).map(other => `${word} in ${other}`)), []);
  assert.deepEqual(NEIGHBOURS.filter(near => near.length < 3), []);
});

test('the scene\'s seed draws the word: the same for the same seed, and many for many', async () => {
  const imposter = await stage();
  const drawn = (seed: number) => {
    const { things } = played(imposter, { seed, params: { ...IMPOSTER, settings: {} } });
    return String([...things().values()].find(thing => thing.what === 'stage')!.word);
  };
  const words = Array.from({ length: 100 }, (_, seed) => drawn(seed + 1));
  assert.ok(words.every(word => WORDS.includes(word)));
  assert.ok(new Set(words).size > 70, `${new Set(words).size} of 100`);
  assert.equal(drawn(7), words[6]);
});
