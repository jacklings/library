// A block that falls: how one pushes it off a tower, where it comes to rest, and who hears or sees it fall.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played, type Played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

/** A tower of bricks at (0, 0), so high; the first jackling south of it, standing so high; the others each at its cell. */
const site = async (high: number, up: number, others: [number, number][] = [], settings = {}): Promise<Played> => played(loaded(await built({ folder: join(import.meta.dirname, 'stages', 'tower'), id: 'test/tower' })).stage!, {
  seed: 1, params: { settings: { high, up, others: JSON.stringify(others), ...settings }, cast: [{ role: 'jackling', model: '', prompt: '', count: 1 + others.length }], saving: 'medium', minutes: 10 },
});
const bricks = ({ things }: Played) => [...things().values()].filter(thing => thing.what === 'block' && thing.kind === 'brick').map(thing => (thing.at as number[]).join()).sort();
const heavy = ({ lines }: Played, who: number) => lines.flatMap(line => (line.type === 'told' && line.who === who && /heavy/.test(line.text) ? [line.text] : []));

test('the top block of a tower 2 and 3 high is pushed off from the ground and from the steps beside it: it falls one step beyond, and can be taken again', async () => {
  for (const [high, up, height] of [[2, 0, undefined], [2, 1, undefined], [3, 0, 3], [3, 1, undefined], [3, 2, undefined]] as const) {
    const scene = await site(high, up), said = await scene.act(1, 'push', { what: 'brick', where: '1 north', ...height && { height } });
    assert.match(said, /^You pushed the brick to \(2 north\)\. It lies on a .*: the place there is 1 high\./, `${high} high, from ${up}`);
    assert.ok(bricks(scene).includes('0,1,0') && !bricks(scene).includes(`0,0,${high - 1}`));
    await scene.act(1, 'jump', { direction: 'east', strength: 1 });
    await scene.act(1, 'walk', { path: '2 north' });
    assert.match(await scene.act(1, 'take', { what: 'brick', where: '1 west' }), /^You took a brick/);
  }
});

test('from the ground, a tower 3 high is pushed in its middle unless the height says its top; a top 4 high is out of reach', async () => {
  const middle = await site(3, 0);
  await middle.act(1, 'push', { what: 'brick', where: '1 north' });
  assert.deepEqual(bricks(middle), ['0,0,0', '0,0,1', '0,1,0'], 'what stood on it came down');
  assert.match(await (await site(4, 0)).act(1, 'push', { what: 'brick', where: '1 north', height: 4 }), /out of your reach: standing 0 high, you reach from -1 to 3/);
});

test('who does not see it hears where it fell, once, and wakes; who sees it is told it fell; whose doing it was is not said, and who did it is told by its verb alone', async () => {
  const scene = await site(2, 0, [[4, 0], [0, 3], [12, 0]]), waiting = scene.act(2, 'wait');
  await scene.act(1, 'push', { what: 'brick', where: '1 north' });
  assert.match(await waiting, /You hear something heavy fall at \(4 west, 1 north\)\./);
  assert.deepEqual([1, 2, 3, 4].map(who => heavy(scene, who)), [[], ['You hear something heavy fall at (4 west, 1 north).'], ['You see something heavy fall at (2 south).'], []]);
});

test('it falls the same when the one under it is taken; put on top, nothing falls', async () => {
  const scene = await site(2, 0, [[4, 0]]);
  assert.match(await scene.act(1, 'take', { what: 'brick', where: '1 north', height: 1 }), /^You took/);
  assert.deepEqual(heavy(scene, 2), ['You hear something heavy fall at (4 west).']);
  await scene.act(1, 'put', { where: '1 north' });
  assert.equal(heavy(scene, 2).length, 1);
});

test('what the water washes ashore is not heard to fall as well', async () => {
  const scene = await site(1, 0, [[4, 0]], { sea: true });
  await scene.act(1, 'push', { what: 'brick', where: '1 north' });
  assert.ok(bricks(scene).includes('3,-2,0'));
  assert.deepEqual(heavy(scene, 2), []);
});
