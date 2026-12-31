// What a tree is called as it lives and once it is dead, and by which words it is meant, played with no AI.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

const stage = built({ folder: join(import.meta.dirname, 'stages', 'copse'), id: 'test/copse' });

const AT = { where: '1 north' };

/** The first stands before a tree by a pond, the second before one far from water, dead by now. */
async function copse() {
  const scene = played(loaded(await stage).stage!,
    { seed: 1, params: { settings: {}, cast: [{ role: 'one', model: '', prompt: '', count: 2 }], saving: 'medium', minutes: 60 } });
  scene.pass(400);
  const { act } = scene;
  return { ...scene, chop: (who: number, what: string, height?: number) => act(who, 'chop', { ...AT, what, ...height !== undefined && { height } }) };
}

test('under its crown a trunk is told as a trunk, bare as a dead tree: in the legends, on the map, from the front and looked at', async () => {
  const { act, lines } = await copse(), sees = async (who: number) => (await act(who, 'look')).split('What you face') as [string, string];
  const legends = (who: number) => lines.flatMap(line => (line.type === 'told' && line.who === who ? line.text.match(/\b[RXT] [a-z]+(?: tree)?(?=[,.])/g) ?? [] : []));
  const [above, front] = await sees(1);
  assert.match(above, /^1N .*3T/m);
  assert.match(front, /^2 +T1\n1 +R1\n0 +R1/m);
  assert.match(await act(1, 'look', AT), /3 tree, 1 to 2 trunk, 0 block of grass/);
  assert.deepEqual(legends(1), ['T tree', 'R trunk']);
  const [deadAbove, deadFront] = await sees(2);
  assert.match(deadAbove, /^1N .*2X/m);
  assert.match(deadFront, /^1 +X1\n0 +X1/m);
  assert.match(await act(2, 'look', AT), /1 to 2 dead tree, 0 block of grass/);
  assert.deepEqual(legends(2), ['T tree', 'R trunk', 'X dead tree']);
});

for (const [who, words] of [[1, ['tree', 'trunk']], [2, ['dead tree', 'tree', 'trunk']]] as const)
  for (const word of words) for (const height of [undefined, 1])
    test(`${who === 1 ? 'a living' : 'a dead'} tree is chopped as "${word}"${height ? ', pointed at its trunk' : ''}`, async () => {
      const { chop } = await copse();
      assert.match(await chop(who, word, height), /^You chopped down the tree at \(1 north\)\. Its trunk stands there as wood, 2 blocks high\./);
      assert.match(await chop(who, 'trunk'), /there is no "trunk", only (an apple and )?a block of wood/);
    });

test('a living tree is not meant by "dead tree"', async () => {
  const { chop } = await copse();
  assert.match(await chop(1, 'dead tree'), /there is no "dead tree", only a tree/);
  assert.match(await chop(1, 'dead tree', 1), /there is no "dead tree", only a trunk/);
});
