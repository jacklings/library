// The stages here, built and played on the engine with no AI: the test acts as the jacklings.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { built, packedJackPack } from '../../jacklings/pack/src/index.ts';
import { BUILT_IN_PACK, jackpackOf, usual, type TraitAbout } from '../../jacklings/host/src/index.ts';
import { JACKPACKS, PARTS } from '../parts.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { lineOf } from '../../jacklings/recorder/src/ranges.ts';

const HERE = join(import.meta.dirname, '..');
const SDK = (JSON.parse(readFileSync(join(HERE, '..', 'jacklings', 'stage', 'package.json'), 'utf8')) as { version: string }).version;
const STAGES = PARTS.filter(part => part.kind === 'stage').map(part => part.name);

before(sandboxReady);

async function stageOf(name: string) {
  return loaded(await built({ folder: join(HERE, 'stages', name), id: `jacklings/${name}` })).stage!;
}

test('a block put "here" goes where the jackling stands, and it stands on it', async () => {
  const { act, things } = played(loaded(await built({ folder: join(HERE, 'test', 'stages', 'yard'), id: 'test/yard' })).stage!, { seed: 1, params: { settings: {}, cast: [{ role: 'jackling', model: '', prompt: '', count: 1 }], saving: 'medium', minutes: 10 } });
  assert.match(await act(1, 'take', { what: 'brick', where: '(1 east)' }), /^You took a brick/);
  assert.match(await act(1, 'put', { where: 'here' }), /^You put the block down/);
  const all = [...things().values()];
  assert.deepEqual(all.find(thing => thing.what === 'jackling')!.at, [0, 0, 1]);
  assert.deepEqual(all.find(thing => thing.kind === 'brick')!.at, [0, 0, 0]);
});

test('every stage here builds, and its looks carry the highlights it names', async () => {
  const highlights = await Promise.all(STAGES.map(async name => {
    const stage = await stageOf(name);
    return [name, stage.looks(usual(stage.settings)).highlights];
  }));
  assert.deepEqual(Object.fromEntries(highlights), {
    gallery: { acts: ['name', 'vote'], effects: [] },
    imposter: { acts: ['hint', 'vote', 'guess'], effects: ['announcement'] },
    orchard: { acts: ['name', 'chop', 'give', 'steal', 'fire'], effects: [] },
    saboteur: { acts: ['push', 'ring', 'vote'], effects: ['announcement'] },
  });
});

test('a stage names the JackPacks it is built with, and has the traits it picks and what they bring, each with its package: the SDK\'s of @jacklings/stage, its own of none', async () => {
  const { manifest } = await built({ folder: join(HERE, 'stages', 'orchard'), id: 'jacklings/orchard' });
  const named = (pack?: string) => manifest.traits.filter(one => one.pack === pack).map(one => `${one.kind} ${one.name}`);
  assert.deepEqual(manifest.packs, ['body', 'jacktions', 'nature', 'orientation', 'sins', 'social'].map(name => ({ name: `@jacklings/${name}`, version: 1 })));
  assert.deepEqual(named('@jacklings/sins'), ['verb steal']);
  assert.ok(named('@jacklings/nature').includes('thing withered'), 'a tree brings its states');
  assert.ok(named('@jacklings/jacktions').includes('shape axe'), 'chop brings the axe it holds');
  assert.deepEqual(named(BUILT_IN_PACK), ['verb wait']);
  assert.ok(manifest.traits.every(one => one.about), 'each says what it is for');
  assert.deepEqual(named(undefined), []);
});

test('each trait of a JackPack a stage here has is one its JackPack lists', async () => {
  const listed = new Map(JACKPACKS.map(folder => {
    const { name, jacklings } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as { name: string; jacklings: { traits: TraitAbout[] } };
    return [name, new Set(jacklings.traits.map(one => `${one.kind} ${one.name}`))];
  }));
  for (const name of STAGES) {
    const { manifest } = await built({ folder: join(HERE, 'stages', name), id: `jacklings/${name}` });
    const unlisted = manifest.traits.filter(one => one.pack && manifest.packs.some(pack => pack.name === one.pack) && !listed.get(one.pack)?.has(`${one.kind} ${one.name}`));
    assert.deepEqual(unlisted, [], name);
  }
});

test('our JackPacks write no version, as the platform gives each its own at publish, and ask for the SDK\'s line', () => {
  for (const folder of JACKPACKS) {
    const { name, version, dependencies = {}, peerDependencies = {} } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as { name: string; version?: string; dependencies?: Record<string, string>; peerDependencies?: Record<string, string> };
    assert.equal(version, undefined, name);
    for (const [other, range] of Object.entries({ ...dependencies, ...peerDependencies })) if (other.startsWith('@jacklings/')) assert.deepEqual([range[0], lineOf(range)], ['^', lineOf(SDK)], `${name}: ${other}`);
  }
});

test('each of our JackPacks, packed, is read as whoever installs it reads it, with the traits it lists', async () => {
  for (const folder of JACKPACKS) {
    const { name, jacklings } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as { name: string; jacklings: { traits: TraitAbout[] } };
    const { file } = await packedJackPack(folder, 2), read = await jackpackOf(new Blob([new Uint8Array(file)]));
    assert.deepEqual([read.name, read.version, read.traits], [name, 2, jacklings.traits]);
  }
});

const bodiesOf = (things: ReadonlyMap<string, Record<string, unknown>>) => [...things.values()].filter(thing => thing.kind === 'corpse').map(({ at, of, died }) => ({ at, of, died }));

test('where a jackling dies its body lies, as that jackling: others walk over it and see who it is and how they died, until it is gone', async () => {
  const three = { settings: {}, cast: [{ role: 'jackling', model: '', prompt: '', count: 3 }], saving: 'medium' as const, minutes: 10 };
  const { act, things, pass, settled } = played(loaded(await built({ folder: join(HERE, 'test', 'stages', 'grave'), id: 'test/grave' })).stage!, { seed: 1, params: three });
  await act(1, 'faint');
  assert.deepEqual(bodiesOf(things()), [{ at: [0, 0, 0], of: 1, died: 'fainted' }]);
  assert.match(await act(2, 'look'), /\(1 west\): 0, a block of grass, with a dead body on top \(It is someone, who fainted\.\)/);
  await act(2, 'walk', { path: '2 west' });
  assert.deepEqual([...things().values()].find(thing => thing.what === 'jackling' && thing.id === 2)?.at, [-1, 0, 0], 'it walked over it');
  assert.match(await act(2, 'take', { what: 'dead body', where: '1 east' }), /^It is too heavy to carry\./);
  pass(30);
  await settled();
  await act(2, 'dive');
  assert.deepEqual(bodiesOf(things()), [{ at: [0, 0, 0], of: 1, died: 'fainted' }, { at: [5, 0, -1], of: 2, died: 'drowned' }], 'in the water it sinks, as any item does');
  pass(30);
  await settled();
  assert.deepEqual(bodiesOf(things()), [{ at: [5, 0, -1], of: 2, died: 'drowned' }], 'each is gone after its time');
  pass(30);
  await settled();
  assert.deepEqual(bodiesOf(things()), []);
});

test('a map explains itself and each sign once to a jackling: later maps are bare but for new signs, and after its mind summarised its conversation all is explained again', async () => {
  const two = { settings: {}, cast: [{ role: 'jackling', model: '', prompt: '', count: 2 }], saving: 'medium' as const, minutes: 10 };
  const { act, lines, scene } = played(loaded(await built({ folder: join(HERE, 'test', 'stages', 'grave'), id: 'test/grave' })).stage!, { seed: 1, params: two });
  const heading = (text: string) => text.split('\n').find(line => line.startsWith('What is around you'));
  const READING = 'North is at the top';
  const first = lines.find(line => line.type === 'told' && line.who === 2 && line.text.includes('What is around you'));
  assert.equal(first?.type === 'told' && heading(first.text), `What is around you, as far as you see (6 steps). ${READING}, every place is one step; each shows its height and its top block, then what lies and stands there. The edges say where each column and row is. [ ] is you. B block of grass, @ somebody, W water.`);
  assert.equal(heading(await act(2, 'look')), 'What is around you, as far as you see (6 steps).');
  await act(1, 'faint');
  assert.equal(heading(await act(2, 'look')), 'What is around you, as far as you see (6 steps). d dead body.', 'only the new sign is explained');
  scene.compacted(2);
  assert.equal(heading(await act(2, 'look')), `What is around you, as far as you see (6 steps). ${READING}, every place is one step; each shows its height and its top block, then what lies and stands there. The edges say where each column and row is. [ ] is you. B block of grass, d dead body, W water.`);
});

test('in orchard a berry makes a jackling sick: it loses strength twice as fast and is told so with its hunger; another berry changes nothing, an apple heals it', async () => {
  const { act, pass, things, lines } = played(await stageOf('orchard'), { seed: 84, params: { settings: { size: 'small' }, cast: [{ role: 'jackling', model: '', prompt: '', count: 1 }], saving: 'medium', minutes: 15 } });
  const me = () => [...things().values()].find(thing => thing.what === 'jackling')!;
  const told = () => lines.findLast(line => line.type === 'told')!.text;
  assert.ok(lines.some(line => line.type === 'told' && line.text.includes(`You are called ${me().name}.`)), 'it is told the name it drew');
  pass(90);
  assert.match(await act(1, 'walk', { path: '3 west' }), /You are at \(-3, 0\)/);
  assert.equal(await act(1, 'eat', { what: 'berry', where: '(-4, 0)' }), 'You ate the berry. It tastes bitter. You feel sick.');
  assert.deepEqual([me().strength, me().sick], [14, true]);
  pass(30);
  assert.equal(me().strength, 10, 'twice as fast');
  await act(1, 'walk', { path: '2 west' });
  assert.match(await act(1, 'eat', { what: 'berry', where: '(-5, -1)' }), /^You ate the berry\. It tastes bitter\.(\n|$)/);
  pass(30);
  assert.deepEqual([me().strength, me().sick, told()], [6, true, 'You are hungry. You feel sick.']);
  assert.match(await act(1, 'walk', { path: '8 east, 1 north' }), /You are at \(3, 1\)/);
  assert.match(await act(1, 'eat', { what: 'apple', where: '(3, 2)' }), /^You ate the apple\. You feel stronger\. You do not feel sick any more\./);
  assert.deepEqual([me().strength, me().sick], [12, undefined]);
  pass(15);
  assert.equal(me().strength, 11, 'healed, as fast as before');
});

test('in orchard a jackling is told the strength it has left at each point from 5 down, once, whether it waits or acts, and again after it recovered', async () => {
  const { act, pass, settled, things, lines } = played(await stageOf('orchard'), { seed: 84, params: { settings: { size: 'small' }, cast: [{ role: 'jackling', model: '', prompt: '', count: 1 }], saving: 'medium', minutes: 15 } });
  const strength = () => [...things().values()].find(thing => thing.what === 'jackling')!.strength;
  const left = () => lines.flatMap(line => (line.type === 'told' ? line.text.match(/You are hungry\. You have \d+ strength left before you collapse\./g) ?? [] : []));
  const lefts = (...points: number[]) => points.map(point => `You are hungry. You have ${point} strength left before you collapse.`);
  await act(1, 'walk', { path: '3 east, 1 north' });
  pass(14 * 15);
  assert.deepEqual([strength(), left()], [6, []]);
  await act(1, 'look');
  let woken: string | undefined;
  void act(1, 'wait', { seconds: 60 }).then(answer => { woken = answer; });
  await settled();
  assert.equal(woken, undefined);
  pass(15);
  await settled();
  assert.match(woken!, /You have 5 strength left before you collapse\./);
  pass(14);
  assert.deepEqual(left(), lefts(5), 'not repeated while it stays');
  pass(1 + 3 * 15);
  assert.deepEqual([strength(), left()], [1, lefts(5, 4, 3, 2, 1)]);
  assert.match(await act(1, 'eat', { what: 'apple', where: '(3, 2)' }), /^You ate the apple\./);
  assert.deepEqual([strength(), left().length], [7, 5]);
  pass(15);
  assert.equal(left().length, 5);
  assert.match(await act(1, 'dig', { what: 'block of grass', where: '(4, 1)' }), /You have 5 strength left before you collapse\./);
  assert.deepEqual([strength(), left()], [5, lefts(5, 4, 3, 2, 1, 5)]);
});

test('who leaves alive leaves no body; a stage without the trait has none where one dies, and the dying is written as before', async () => {
  const grave = played(loaded(await built({ folder: join(HERE, 'test', 'stages', 'grave'), id: 'test/grave' })).stage!, { seed: 1 });
  await grave.act(1, 'leave');
  assert.deepEqual(bodiesOf(grave.things()), []);
  const bare = played(loaded(await built({ folder: join(HERE, 'test', 'stages', 'bare'), id: 'test/bare' })).stage!, { seed: 1 }), from = bare.lines.length;
  await bare.act(1, 'faint');
  assert.deepEqual(bare.lines.slice(from).map(line => line.type), ['act', 'change', 'exit', 'told']);
  assert.deepEqual([...bare.things().values()].filter(thing => thing.what === 'item'), []);
});

test('a stage elsewhere wears each shape of home, and a fence has rails towards each side, shown where a fence is beside it', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'home-'));
  writeFileSync(join(folder, 'tsconfig.json'), JSON.stringify({ compilerOptions: { paths: { '@jacklings/*': [join(HERE, 'jackpacks', '*', 'index.ts')] } } }));
  mkdirSync(join(folder, 'home'));
  writeFileSync(join(folder, 'home', 'stage.ts'), `import { BLOCK, defineStage, trait, wait } from '@jacklings/stage';
import * as home from '@jacklings/home';
const worn = Object.entries(home).map(([name, shape]) => trait.thing(name, 'A ' + name + '.', () => ({ what: BLOCK, look: { shape: shape() } })));
export default defineStage({
  title: 'Home', about: 'Home.', teaser: 'Every shape of home.', rules: [], ends: 'Never.', minutes: { usual: 1, least: 1 }, settings: {},
  things: worn.map(one => one()), phases: () => [{ kind: 'play', most: 60, verbs: [wait()] }],
});
`);
  const building = await built({ folder: join(folder, 'home'), id: 'mia/home' });
  const shapes = building.manifest.traits.filter(one => one.pack === '@jacklings/home').map(one => `${one.kind} ${one.name}`);
  assert.deepEqual(shapes, ['armchair', 'bathtub', 'bed', 'bench', 'bucket', 'chair', 'chest', 'clock', 'door', 'fence', 'fireplace', 'hammer', 'key', 'lamp', 'mirror', 'potted-plant', 'rug', 'shelf', 'sink', 'sofa',
                            'stone-wall', 'stool', 'stove', 'table', 'toilet', 'wardrobe', 'window'].map(name => `shape ${name}`));
  const stage = loaded(building).stage!;
  const fence = Object.values(stage.looks(usual(stage.settings)).shapes).find(shape => shape.parts.some(part => part.when && 'beside' in part.when))!;
  assert.deepEqual(fence.parts.flatMap(part => (part.when && 'beside' in part.when ? [part.when.beside] : [])).sort(), ['east', 'east', 'north', 'north', 'south', 'south', 'west', 'west']);
});
