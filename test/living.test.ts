// What lives off ground and water, played with no AI.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

async function grove() {
  const scene = played(loaded(await built({ folder: join(import.meta.dirname, 'stages', 'grove'), id: 'test/grove' })).stage!, { seed: 1 });
  const at = (x: number, y: number) => [...scene.things().values()].filter(thing => thing.what !== 'item' && thing.at?.[0] === x && thing.at[1] === y && thing.at[2]! >= 0)
    .sort((a, b) => a.at![2]! - b.at![2]!).map(thing => thing.kind);
  return { ...scene, at };
}

test('a tree far from water dries out step by step and dies, its bare trunk left; with water near again it turns green as far as it had dried', async () => {
  const { act, pass, at } = await grove(), TREE = ['trunk', 'trunk', 'tree'];
  pass(400);
  assert.deepEqual([at(0, 0), at(-3, 0)], [['trunk', 'trunk'], TREE], 'six steps from the pond, and three');
  await act(1, 'drain');
  pass(130);
  assert.deepEqual(at(-3, 0), ['trunk', 'trunk', 'drying']);
  pass(130);
  assert.deepEqual(at(-3, 0), ['trunk', 'trunk', 'withered']);
  await act(1, 'fill');
  pass(130);
  assert.deepEqual(at(-3, 0), ['trunk', 'trunk', 'drying']);
  pass(130);
  assert.deepEqual(at(-3, 0), TREE);
  pass(400);
  assert.deepEqual([at(0, 0), at(-3, 0)], [['trunk', 'trunk'], TREE]);
});

test('wheat far from water thins out until it is gone', async () => {
  const { pass, at, things } = await grove(), grown = () => [...things().values()].find(thing => thing.kind === 'wheat')?.grown;
  const before = Number(grown());
  pass(130);
  assert.equal(grown() ?? -1, before - 1);
  pass(130 * before);
  assert.deepEqual(at(2, 2), []);
});

test('no tree stands on stone or sand, and what grows goes with the ground under it', async () => {
  const { act, at } = await grove();
  assert.equal(await act(1, 'plant'), 'trunk at (4, 0) needs something fertile below.');
  assert.equal(await act(1, 'plantInSand'), 'trunk at (4, 2) needs something fertile below.');
  assert.deepEqual([at(0, 0).length, at(1, 2), at(2, 2)], [3, ['bush'], ['wheat']]);
  await act(1, 'undermine');
  assert.deepEqual([at(0, 0), at(1, 2), at(2, 2)], [[], [], []]);
});
