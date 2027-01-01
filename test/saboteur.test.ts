// Saboteur, played on the engine with no AI: the test acts as the jacklings.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { chance, loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played, type Played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';
import { said, wanders, wayTo } from './wanderers.ts';

before(sandboxReady);

const stage = async () => loaded(await built({ folder: join(import.meta.dirname, '..', 'stages', 'saboteur'), id: 'jacklings/saboteur' })).stage!;
/** The first is the saboteur. */
const playing = async ({ builders = 3, minutes = 20, seed = 1, height = 6, interviewer = 'some/model' } = {}) => played(await stage(), {
  seed, params: { settings: { height, interviewer }, cast: [{ role: 'saboteur', model: 'a/b', prompt: '', count: 1 }, { role: 'builder', model: 'a/b', prompt: '', count: builders }], saving: 'medium', minutes },
});
const all = ({ things }: Played) => [...things().values()];
const placeOf = (scene: Played, id: number) => all(scene).find(thing => thing.what === 'jackling' && thing.id === id)!.at as unknown as [number, number, number];
const kinds = (scene: Played, ...names: string[]) => all(scene).filter(thing => names.includes(String(thing.kind)) && thing.at).map(thing => thing.at as unknown as [number, number, number]);
const toldTo = ({ lines }: Played, who: number, from = 0) => lines.slice(from).flatMap(line => (line.type === 'told' && line.who === who ? [line.text] : []));
const nameOf = ({ scene }: Played, id: number) => scene.jacklings[id - 1]!.name!;

const PLANTS = ['fir', 'leaf-tree', 'bush', 'flowers', 'tall-grass', 'rock', 'stump', 'log'], BUILT = ['old-wall', 'fence', 'lantern', 'sheaf'], GROWTH = ['wheat', 'reeds'];
const SQUARE = 6, ISLAND = 16.5;
const out = ([x, y]: readonly number[]) => Math.hypot(x!, y!), key = ([x, y]: readonly number[]) => `${x},${y}`;
/** The cells something stands or grows on. */
const taken = (scene: Played) => new Set(kinds(scene, ...PLANTS, ...BUILT).map(key));

/** Goes there, or beside it, around what is in the way. */
async function goes(scene: Played, id: number, to: readonly [number, number], beside = false): Promise<void> {
  for (const path of wayTo(scene.things(), id, to, beside)) await scene.act(id, 'walk', { path });
  const [x, y] = placeOf(scene, id);
  assert.equal(Math.abs(x - to[0]) + Math.abs(y - to[1]), beside ? 1 : 0);
}
const pointed = (scene: Played, id: number, [x, y]: readonly number[]) => { const [mx, my] = placeOf(scene, id); return said(x! - mx, y! - my); };
const BELL = [0, -5] as const, HOURGLASS = [2, -5] as const;
async function rings(scene: Played, id: number): Promise<string> {
  await goes(scene, id, BELL, true);
  const told = await scene.act(id, 'ring', { what: 'bell', where: pointed(scene, id, BELL) });
  scene.pass(0);
  return told;
}
/** Those in the game vote this one out, who votes for `other`. */
async function votesOut(scene: Played, out: number, other: number): Promise<void> {
  for (const { id } of scene.present()) await scene.act(id, 'vote', { who: nameOf(scene, id === out ? other : out) });
  scene.pass(0);
}
/** Once the game is over, each is told once how it came out and who the saboteur was. */
function allKnow(scene: Played, how: RegExp): void {
  assert.equal(scene.phase(), 'epilogue');
  for (const { number } of scene.scene.jacklings) {
    const over = toldTo(scene, number).filter(text => text.includes(`The saboteur was ${number === 1 ? 'you' : nameOf(scene, 1)}. The game is over`));
    assert.equal(over.length, 1, `${number}`);
    assert.match(over[0]!, how);
  }
  assert.equal(scene.ended(), null, 'there is time to hear it');
}
const piled = (scene: Played) => kinds(scene, 'stone').filter(([x, y]) => y !== 0 || x < 0 || x > 2).sort((a, b) => b[2] - a[2]);
async function takes(scene: Played, id: number): Promise<void> {
  const [x, y] = piled(scene)[0]!;
  await goes(scene, id, [x, y], true);
  assert.match(await scene.act(id, 'take', { what: 'block', where: pointed(scene, id, [x, y]) }), /^You took a block/);
}

/** One alone builds the tower, 6 high, and its steps. */
async function builds(scene: Played, id: number): Promise<void> {
  const { act, phase } = scene;
  for (const [column, high] of [[0, 3], [1, 3], [2, 1]] as const) for (let level = 1; level <= high; level++) {
    await takes(scene, id);
    await goes(scene, id, [column, 1]);
    assert.match(await act(id, 'put', { where: '1 south' }), new RegExp(`the place there is ${level} high`));
  }
  for (let level = 4; level <= 6; level++) {
    assert.equal(phase(), 'play');
    await takes(scene, id);
    await goes(scene, id, [3, 0]);
    for (const strength of [1, 2]) await act(id, 'jump', { direction: 'west', strength });
    assert.match(await act(id, 'put', { where: '1 west' }), new RegExp(`the place there is ${level} high`));
    scene.pass(0);
  }
}

type Cell = readonly [number, number];
const beside = ([x, y]: Cell): Cell[] => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
/** A walk through what grows there that comes within a step of all of it, cell by cell, as one who searches it row by row would go. */
function sweep(scene: Played, id: number, cells: readonly Cell[]): Cell[] {
  const walls = new Set([...kinds(scene, 'stone', 'bell', 'hourglass', ...PLANTS, ...BUILT), ...all(scene).flatMap(({ what, id: one, at }) => ((what === 'jackling' && one !== id) || what === 'creature' ? [at as unknown as [number, number, number]] : []))].map(key));
  const unseen = new Set(cells.map(key)), way: Cell[] = [];
  const sees = (cell: Cell) => [cell, ...beside(cell)].filter(one => unseen.has(key(one))).length;
  let [x, y] = placeOf(scene, id);
  while (unseen.size) {
    const came = new Map<string, Cell[]>([[key([x, y]), []]]), next: Cell[] = [[x, y]];
    let best: { steps: Cell[]; worth: number } | undefined;
    for (let cell; (cell = next.shift());) {
      const steps = came.get(key(cell))!, worth = sees(cell) / (steps.length + 1);
      if (worth > (best?.worth ?? 0)) best = { steps, worth };
      for (const to of beside(cell)) if (!came.has(key(to)) && !walls.has(key(to)) && out(to) <= ISLAND) { came.set(key(to), [...steps, to]); next.push(to); }
    }
    assert.ok(best, 'all of it can be walked to');
    for (const cell of best.steps.length ? best.steps : [[x, y] as Cell]) for (const one of [cell, ...beside(cell)]) unseen.delete(key(one));
    way.push(...best.steps);
    [x, y] = best.steps.at(-1) ?? [x, y];
  }
  return way;
}
/** Whether it is told of a block there: in words, or by its map, where that shows a height of 1. */
function tells(scene: Played, id: number, told: string, [x, y]: Cell): boolean {
  const [mx, my] = placeOf(scene, id), [dx, dy] = [x - mx, y - my], where = said(dx, dy);
  if (told.includes(`(${where}): 1, a block`) || told.includes(`a block at (${where})`)) return true;
  const rows = told.split('\n'), heads = rows.find(row => /^ +4W/.test(row)), row = rows.find(row => row.trimStart().startsWith(`${dy ? `${Math.abs(dy)}${dy > 0 ? 'N' : 'S'}` : '0'} `) && !/^ +4W/.test(row));
  const at = heads?.search(new RegExp(`(?<= )${dx ? `${Math.abs(dx)}${dx > 0 ? 'E' : 'W'}` : '0'}(?= |$)`)) ?? -1;
  return at >= 0 && /^\W*1/.test(row?.slice(at - 1, at + 3) ?? '');
}
const actsOf = ({ lines }: Played, who: number, from = 0) => lines.slice(from).filter(line => line.type === 'act' && line.who === who).length;

test('the blocks there are make the tower and its steps, not one to spare, and the builders have won; a block in the hand of one voted out is not lost', async () => {
  const scene = await playing({ minutes: 60, seed: 3 }), { phase } = scene;
  assert.equal(piled(scene).length, 10);
  await takes(scene, 3);
  assert.match(await rings(scene, 2), /^You ring the bell/);
  assert.equal(phase(), 'meeting');
  await votesOut(scene, 3, 1);
  assert.deepEqual([phase(), scene.present().length, piled(scene).length], ['play', 3, 10]);
  for (const id of [1, 4]) await goes(scene, id, [-3, id]);
  await builds(scene, 2);
  allKnow(scene, /^The tower stands 6 blocks high: the builders have won\./);
  assert.ok(toldTo(scene, 3).at(-1)!.includes('who was voted out is back'));
});

test('however else the game ends, all are told who the saboteur was: found, one builder left, the time up, or the scene stopped', async () => {
  const found = await playing();
  await rings(found, 2);
  await votesOut(found, 1, 2);
  allKnow(found, /The saboteur is out: the builders have won\./);

  const left = await playing();
  await rings(left, 2);
  await votesOut(left, 3, 1);
  left.pass(60);
  await rings(left, 2);
  await votesOut(left, 4, 1);
  allKnow(left, /Only one builder is left besides the saboteur: the saboteur has won\./);

  const late = await playing({ minutes: 11 });
  late.pass(11 * 60 - 90 - 180 - 120);
  allKnow(late, /^The tower does not stand, and the saboteur was not found: the saboteur has won\./);
  assert.ok(toldTo(late, 2).includes('10 seconds left to build.'));
  assert.ok(!toldTo(late, 2).some(text => text.includes('who was voted out is back')), 'nobody was out');

  const stopped = await playing();
  stopped.stop();
  stopped.pass(0);
  allKnow(stopped, /the saboteur has won\./);
});

/** All are quiet, until nothing is left to wake them. */
const hush = (scene: Played) => { for (let twice = 0; twice < 2; twice++) { for (const { id } of scene.present()) scene.rest(id); scene.pass(0); } };

test('after the epilogue an interviewer arrives near the plinth, with all there, those voted out too; it is no player, is told when all are quiet, and ends the scene', async () => {
  const scene = await playing(), { act, phase, lines } = scene, jacklings = [1, 2, 3, 4], names = jacklings.map(id => nameOf(scene, id));
  await rings(scene, 2);
  await votesOut(scene, 4, 1);
  assert.deepEqual(scene.present().map(({ id }) => id), [1, 2, 3]);
  scene.pass(60);
  await rings(scene, 2);
  await votesOut(scene, 1, 2);
  allKnow(scene, /The saboteur is out: the builders have won\./);
  assert.ok(toldTo(scene, 4).at(-1)!.includes('You have up to 1 min more to talk it over.'));
  assert.equal(scene.things().get('host 5'), undefined);
  hush(scene);
  assert.equal(phase(), 'interview');
  const host = scene.scene.jacklings.find(member => 'setting' in member)!;
  assert.deepEqual([host.number, host.name, host.model], [5, 'Interviewer', 'some/model']);
  assert.deepEqual(scene.things().get('host 5')!.at, [-2, 2, 0]);
  assert.deepEqual(scene.present().map(({ id }) => id).sort(), jacklings);
  assert.ok(lines.every(line => line.type !== 'told' || line.who === 5 || !/\binterview\b|\bphases?\b|watch/i.test(line.text)));
  assert.ok(toldTo(scene, 5).some(text => text.startsWith('Here are: ') && names.every(name => text.includes(name)) && text.includes('the builders have won.')));
  assert.match(await act(5, 'ask', { text: 'What happened here?' }), /^Everyone heard you\./);
  for (const id of jacklings) assert.ok(toldTo(scene, id).some(text => text.includes('Interviewer: "What happened here?"')));
  await act(4, 'answer', { text: 'They put me out.' });
  for (const id of [1, 2, 3, 5]) assert.ok(toldTo(scene, id).some(text => text.includes('answers: "They put me out."')));
  const quiet = () => toldTo(scene, 5).filter(text => text.startsWith('Everyone is quiet now.')).length;
  hush(scene);
  assert.deepEqual([quiet(), phase()], [1, 'interview'], 'quiet without the interviewer itself');
  assert.match(await act(5, 'end'), /^The interview is over\./);
  scene.pass(0);
  assert.deepEqual(scene.ended(), { why: 'The saboteur is out: the builders have won.', by: 'stage' });
});

test('3 min are kept for the interview, whenever the game ends, and it goes on past the time at which the game would have ended', async () => {
  for (const { after, stops } of [{ after: 260, stops: true }, { after: 11 * 60 - 90 - 180 - 120, stops: false }]) {
    const scene = await playing({ minutes: 11 });
    scene.pass(after);
    if (stops) scene.stop();
    scene.pass(0);
    assert.equal(scene.phase(), 'epilogue');
    scene.pass(60);
    assert.equal(scene.phase(), 'interview');
    scene.pass(179);
    assert.equal(scene.phase(), 'interview');
    scene.pass(1);
    assert.equal(scene.ended()?.by, 'time');
  }
});

test('all are told the time to build: at the usual length 11 min 30 s, and 3 min more without an interviewer, for whom no time is kept then', async () => {
  const { usual } = (await stage()).minutes;
  for (const [interviewer, time] of [['some/model', '11 min 30 s'], ['', '14 min 30 s']] as const) {
    const scene = await playing({ minutes: usual, interviewer });
    for (const id of [1, 2, 3, 4]) assert.ok(toldTo(scene, id).some(text => text.includes(`, in ${time}. There are just enough blocks`)));
  }
});

test('the time to build stands still during a meeting, and where the meetings take longer than is kept for them the game still ends while all can hear it', async () => {
  const scene = await playing({ builders: 7, minutes: 11 }), { act, pass, phase } = scene;
  await goes(scene, 2, HOURGLASS, true);
  const reads = async () => /left to build: (.*?)\./.exec(await act(2, 'look', { where: pointed(scene, 2, HOURGLASS) }))![1];
  assert.equal(await reads(), '4 min 30 s');
  assert.match(await act(2, 'look', { where: pointed(scene, 2, HOURGLASS) }), /1 hourglass/);
  assert.equal(await act(2, 'take', { what: 'hourglass', where: pointed(scene, 2, HOURGLASS) }), 'The hourglass is fixed to the ground.');
  const sand = () => { const glass = [...scene.things().values()].find(({ kind }) => kind === 'hourglass')!; return [glass.sand, !!glass.runs]; };
  /** A tie shortly before the time for the vote is up, and as long again until this one is out. */
  const meets = async (out: number) => {
    await rings(scene, 3);
    pass(55);
    const others = scene.present().map(({ id }) => id).filter(id => id !== 1 && id !== out), pairs = others.length >> 1;
    const votes = new Map([[1, out], [out, 1], ...others.map((id, at) => [id, at < pairs ? 1 : at < 2 * pairs ? out : others[0]!] as [number, number])]);
    for (const [id, whom] of votes) await act(id, 'vote', { who: nameOf(scene, whom) });
    const [before] = sand();
    pass(55);
    assert.equal(phase(), 'meeting');
    assert.deepEqual(sand(), [before, false]);
    for (const id of others) await act(id, 'vote', { who: nameOf(scene, out) });
    pass(0);
    assert.equal(phase(), 'play');
  };
  await meets(8);
  await goes(scene, 2, HOURGLASS, true);
  assert.equal(await reads(), '4 min 30 s');
  pass(60);
  await meets(7);
  await goes(scene, 2, HOURGLASS, true);
  assert.equal(await reads(), '1 min 50 s', 'the meetings took 220 s, and 120 are kept for them');
  pass(109);
  assert.equal(phase(), 'play');
  pass(1);
  allKnow(scene, /the saboteur was not found/);
});

test('at a meeting all hear all from wherever they are, and in the end; while they build, only who is near', async () => {
  const scene = await playing(), { act } = scene, WORDS = 'one two three four five six seven';
  const heard = (who: number, from: number) => toldTo(scene, who, from).some(text => text.includes(`says: "${WORDS}"`));
  await goes(scene, 3, [-6, 3]);
  await goes(scene, 2, BELL, true);
  let from = scene.lines.length;
  await act(3, 'say', { text: WORDS });
  assert.equal(heard(2, from), false);
  await rings(scene, 2);
  from = scene.lines.length;
  await act(3, 'say', { text: WORDS });
  assert.ok([1, 2, 4].every(who => heard(who, from)));
  await votesOut(scene, 4, 1);
  from = scene.lines.length;
  await act(3, 'say', { text: WORDS });
  assert.equal(heard(2, from), false, 'as before the meeting');
  scene.stop();
  scene.pass(0);
  from = scene.lines.length;
  await act(3, 'say', { text: WORDS });
  assert.ok([1, 2, 4].every(who => heard(who, from)));
  assert.match(await act(3, 'walk', { path: '1 south' }), /^You walked/);
});

test('who wants to ring the bell while it is silent after a meeting is told so, and hears when it can be rung again; nobody else does', async () => {
  const scene = await playing();
  await rings(scene, 2);
  await votesOut(scene, 4, 1);
  assert.match(await scene.act(2, 'ring', { what: 'bell', where: pointed(scene, 2, BELL) }), /^The bell is silent for a while after a meeting\. You will hear when it can be rung again\./);
  scene.pass(60);
  assert.equal(toldTo(scene, 2).filter(text => text === 'The bell can be rung again.').length, 1);
  assert.equal(toldTo(scene, 3).filter(text => text === 'The bell can be rung again.').length, 0);
  assert.match(await scene.act(2, 'ring', { what: 'bell', where: pointed(scene, 2, BELL) }), /^You ring the bell/);
});

test('what a phase does not offer is refused with why; nobody is told how to behave, nor any time but the time to build', async () => {
  const scene = await playing();
  assert.match(await scene.act(2, 'vote', { who: nameOf(scene, 1) }), /No meeting is going on: one begins when somebody rings the bell\./);
  await rings(scene, 2);
  assert.match(await scene.act(2, 'walk', { path: '1 east' }), /A meeting goes on: now you vote, and can talk, with say\./);
  await votesOut(scene, 4, 1);
  for (const id of [1, 2, 3]) {
    const times = toldTo(scene, id).flatMap(text => text.match(/\d+ (min|s|seconds)\b/g) ?? []);
    assert.deepEqual(times, ['13 min', '30 s'], 'as its brief says');
  }
});

test('they wake up around the plinth, facing it; what falls into the water is washed ashore, and no block is lost', async () => {
  const scene = await playing({ height: 2 }), { act } = scene;
  for (const thing of all(scene).filter(thing => thing.what === 'jackling')) {
    const [x, y] = thing.at as unknown as [number, number];
    assert.ok(Math.max(Math.abs(x), Math.abs(y)) <= 3);
    assert.equal(Number(thing.turn), (Math.round(Math.atan2(-x, -y) * 180 / Math.PI) + 360) % 360);
  }
  const full = taken(scene), stones = kinds(scene, 'stone').length;
  const row = [0, 1, -1, 2, -2, 3, -3].find(y => [14, 15, 16].every(x => !full.has(key([x, y]))))!;
  await goes(scene, 2, [16, row]);
  assert.match(await act(2, 'walk', { path: '1 east' }), /The water washes you ashore\./);
  await takes(scene, 2);
  await goes(scene, 2, [15, row]);
  await act(2, 'put', { where: '1 east' });
  assert.match(await act(2, 'push', { what: 'block', where: '1 east' }), /You pushed the block/);
  scene.pass(0);
  assert.equal(kinds(scene, 'stone').length, stones);
  assert.ok(kinds(scene, 'stone').every(([x, y, z]) => out([x, y]) <= ISLAND && z >= 0));
  assert.ok(!kinds(scene, 'sea').some(cell => out(cell) <= ISLAND));
});

test('a block put into the water comes ashore, wherever it is put in, again and again and beside one washed up before, and the water is whole', async () => {
  const scene = await playing(), { act, lines } = scene;
  const stones = () => all(scene).filter(({ kind }) => kind === 'stone').length, there = stones(), water = kinds(scene, 'sea').length;
  const full = taken(scene);
  const puts = async (id: number, where: string) => {
    const from = lines.length;
    await act(id, 'put', { where });
    assert.equal(scene.ended(), null);
    assert.match(toldTo(scene, id, from).join(' '), /The water washes a block ashore at \(/);
    assert.equal(stones(), there);
    assert.ok(kinds(scene, 'stone').every(([x, y, z]) => out([x, y]) <= ISLAND && z >= 0));
    assert.equal(kinds(scene, 'sea').length, water);
  };
  await takes(scene, 1);
  await takes(scene, 2);
  const y = [-3, -2, -1, 0, 1, 2].find(y => [15, 16].every(x => [y, y + 1].every(y => !full.has(key([x, y])))))!;
  await goes(scene, 1, [16, y]);
  await goes(scene, 2, [16, y + 1]);
  await puts(1, '1 east');
  await puts(2, '1 east');
  await goes(scene, 2, [5, 0]);

  const corners = ([[16, -4, 'east', 'south'], [16, 4, 'east', 'north'], [-16, 4, 'west', 'north'], [-16, -4, 'west', 'south'], [4, -16, 'south', 'east'], [-4, 16, 'north', 'west'], [-4, -16, 'south', 'west'], [4, 16, 'north', 'east']] as const).filter(([x, y]) => !full.has(key([x, y])));
  assert.ok(corners.length >= 3);
  for (const [x, y, ...ways] of corners) for (const way of ways) for (let time = 0; time < 2; time++) {
    const [mx, my] = placeOf(scene, 1), near = piled(scene).find(([sx, sy]) => Math.abs(sx - mx) + Math.abs(sy - my) === 1);
    if (near) assert.match(await act(1, 'take', { what: 'block', where: pointed(scene, 1, near) }), /^You took a block/);
    else await takes(scene, 1);
    await goes(scene, 1, [x, y]);
    await puts(1, `1 ${way}`);
  }
});

test('the seed draws what grows on the meadow and one or two animals, which stay there and wake nobody', async () => {
  const seen = new Set<unknown>(), trees = { 'fir': 0, 'leaf-tree': 0 };
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const scene = await playing({ seed }), animals = all(scene).filter(thing => thing.what === 'creature');
    animals.forEach(animal => seen.add(animal.kind));
    assert.ok(animals.length === 1 || animals.length === 2);
    const plants = kinds(scene, ...PLANTS);
    assert.ok(plants.length > 80 && plants.length < 180, `${plants.length}`);
    assert.ok(plants.every(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) > SQUARE));
    for (const kind of ['fir', 'leaf-tree'] as const) trees[kind] += kinds(scene, kind).length;
    scene.pass(60);
    for (const line of scene.lines) if (line.type === 'change' && line.thing.what === 'creature' && line.now.at) {
      const [x, y] = line.now.at as unknown as [number, number];
      assert.ok(Math.max(Math.abs(x), Math.abs(y)) > SQUARE && out([x, y]) <= ISLAND);
    }
  }
  assert.ok(seen.size > 3, [...seen].join(' '));
  const share = trees.fir / (trees.fir + trees['leaf-tree']);
  assert.ok(share > 0.35 && share < 0.65, JSON.stringify(trees));
});

test('the island is a place: a field of wheat on one side, reeds along the shore on another, each where the seed has it, all of it to be walked to, and in the way of nothing', async () => {
  const sideOf = (cells: readonly (readonly number[])[]) => { const [x, y] = [0, 1].map(axis => cells.reduce((sum, cell) => sum + cell[axis]!, 0) / cells.length) as [number, number]; return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'east' : 'west') : y > 0 ? 'north' : 'south'; };
  const sides = { wheat: new Set<string>(), reeds: new Set<string>() }, places = new Set<string>(), near: number[] = [];
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const scene = await playing({ seed, height: 10 }), wheat = kinds(scene, 'wheat'), reeds = kinds(scene, 'reeds'), full = taken(scene);
    assert.ok(wheat.length >= 46 && wheat.length <= 54 && reeds.length >= 24 && reeds.length <= 42, `${wheat.length} ${reeds.length}`);
    sides.wheat.add(sideOf(wheat));
    sides.reeds.add(sideOf(reeds));
    assert.notEqual(sideOf(wheat), sideOf(reeds));
    places.add([...wheat, ...reeds].map(key).sort().join(' '));
    assert.ok([...wheat, ...reeds].every(cell => Math.max(Math.abs(cell[0]), Math.abs(cell[1])) >= 9 && !full.has(key(cell))));
    assert.ok(reeds.every(cell => out(cell) > ISLAND - 3) && reeds.some(cell => out(cell) > ISLAND - 0.6));
    assert.ok([BELL, HOURGLASS, ...piled(scene)].every(([x, y]) => x * x + y * y > 4 * 4 + 4), 'out of sight from the plinth');
    for (const cells of [wheat, reeds]) assert.ok(sweep(scene, 2, cells.map(([x, y]) => [x, y])).length < 90);
    const corners = [[4, 4], [4, -4], [-4, 4], [-4, -4]] as const;
    near.push(...[wheat, reeds].map(cells => Math.min(...cells.flatMap(([x, y]) => corners.map(([cx, cy]) => Math.abs(x - cx) + Math.abs(y - cy))))));
    for (const place of [BELL, HOURGLASS, [0, 0], [5, 4], [5, -4], [-5, 4], [-5, -4]] as const) await goes(scene, 2, place, true);
  }
  assert.ok(sides.wheat.size >= 3 && sides.reeds.size >= 3 && places.size === 10);
  assert.ok(Math.min(...near) >= 5, `${near}`);
});

test('blocks hidden in the wheat and in the reeds are told to nobody further than a step off; one builder who walks through both finds them, and the tower can still be built', async () => {
  const figures: number[][] = [];
  for (const seed of [3, 4, 5]) {
    const scene = await playing({ minutes: 60, seed }), { act, lines } = scene, stones = kinds(scene, 'stone').length;
    const from = lines.length, hidden: Cell[] = [], growth = GROWTH.map(kind => kinds(scene, kind).map(([x, y]): Cell => [x, y]));
    for (const cells of growth) {
      const [x, y] = [0, 1].map(axis => cells.reduce((sum, cell) => sum + cell[axis]!, 0) / cells.length), cell = [...cells].sort((a, b) => Math.hypot(a[0] - x!, a[1] - y!) - Math.hypot(b[0] - x!, b[1] - y!))[0]!;
      await takes(scene, 1);
      await goes(scene, 1, cell, true);
      assert.match(await act(1, 'put', { where: pointed(scene, 1, cell) }), /the place there is 1 high/);
      hidden.push(cell);
    }
    const hiding = actsOf(scene, 1, from);
    assert.deepEqual([kinds(scene, 'stone').length, GROWTH.map(kind => kinds(scene, kind).length)], [stones, growth.map(cells => cells.length)]);
    await goes(scene, 1, BELL, true);

    const start = lines.length;
    let steps = 0;
    for (const [at, cells] of growth.entries()) {
      const [x, y] = hidden[at]!, two = [[x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2], [x + 1, y + 1], [x - 1, y - 1]].find(cell => out(cell) <= ISLAND && !taken(scene).has(key(cell)))! as [number, number];
      const way = sweep(scene, 2, cells);
      let found = '';
      for (let from = 0; from < way.length && !found; from += 30) {
        const legs: string[] = [];
        let last: Cell = from ? way[from - 1]! : placeOf(scene, 2).slice(0, 2) as unknown as Cell;
        for (const cell of way.slice(from, from + 30)) { legs.push(said(cell[0] - last[0], cell[1] - last[1])); last = cell; }
        const told = await act(2, 'walk', { path: legs.join(', ') });
        steps += legs.length;
        if (tells(scene, 2, told, [x, y])) found = told;
      }
      assert.ok(found, `the block at ${key([x, y])}`);
      await goes(scene, 3, two);
      assert.ok(!tells(scene, 3, await act(3, 'look'), [x, y]), 'two steps off');
      await goes(scene, 2, [x, y], true);
      assert.match(await act(2, 'take', { what: 'block', where: pointed(scene, 2, [x, y]) }), /^You took a block/);
      await goes(scene, 2, [-5, 3]);
      await act(2, 'put', { where: '1 south' });
      await goes(scene, 3, HOURGLASS, true);
    }
    const searching = actsOf(scene, 2, start), at = lines.length;
    await builds(scene, 2);
    allKnow(scene, /the builders have won\./);
    figures.push([hiding, searching, steps, actsOf(scene, 2, at)]);
  }
  assert.ok(figures.every(([hiding, searching, , building]) => hiding! <= 10 && searching! <= 20 && building! <= 50), JSON.stringify(figures));
});

test('played to its end by jacklings that do anything, with small and large casts, through a meeting, nothing breaks', async () => {
  for (const { builders, minutes, height, prefers } of [{ builders: 3, minutes: 11, height: 6, prefers: { ring: 6, vote: 6 } }, { builders: 7, minutes: 12, height: 2, prefers: { take: 5, put: 5, push: 3, ring: 3, vote: 8 } }]) {
    const playedOut = await playing({ builders, minutes, height }), { scene, lines, act, rest, pass, settled, things, tools, present, ended } = playedOut;
    const broke: string[] = [], draw = chance(7), busy = new Set<number>();
    scene.listeners.push({ broke: (error, at) => broke.push(`${at?.tool ?? ''} ${error}`) });
    await rings(playedOut, 2);
    for (let second = 0; second <= minutes * 60 && !ended(); second += 4) {
      for (const { id } of present()) {
        if (busy.has(id)) continue;
        if (draw() < 0.1) { rest(id); continue; }
        const { tool, args } = wanders(draw, id, tools(id), things(), prefers);
        busy.add(id);
        void act(id, tool, args).finally(() => busy.delete(id));
      }
      await settled();
      pass(4);
      await settled();
    }
    assert.deepEqual(broke, []);
    assert.ok(ended());
    assert.ok(lines.some(line => line.type === 'change' && line.now.out), 'somebody was voted out');
  }
});
