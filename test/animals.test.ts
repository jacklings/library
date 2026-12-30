// Animals that wander, played with no AI: by the clock and the seed, where they go, and whom they wake.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played, type Played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

const meadow = async (animals: string, { seed = 1, far = 'no' } = {}): Promise<Played> => played(loaded(await built({ folder: join(import.meta.dirname, 'stages', 'meadow'), id: 'test/meadow' })).stage!, {
  seed, params: { settings: { animals, far }, cast: [{ role: 'jackling', model: '', prompt: '', count: 2 }], saving: 'medium', minutes: 60 },
});
/** The steps of the animals, as the record has them. */
const steps = ({ lines }: Played) => lines.flatMap(line => (line.type === 'change' && line.thing.what === 'creature' && line.now.at ? [{ t: line.t, id: 'id' in line.thing && line.thing.id, at: line.now.at as number[] }] : []));

test('an animal steps by the scene\'s clock to a place beside it, now and then, and the seed says where to; the record has each step', async () => {
  const one = await meadow('deer'), again = await meadow('deer'), other = await meadow('deer', { seed: 2 });
  for (const scene of [one, again, other]) scene.pass(300);
  const taken = steps(one);
  assert.ok(taken.length > 10 && taken.length < 45, `${taken.length} of 50`);
  assert.ok(taken.every(({ t }) => t % 6 === 0));
  let at = [-2, 2, 0];
  for (const step of taken) {
    assert.equal(Math.abs(step.at[0]! - at[0]!) + Math.abs(step.at[1]! - at[1]!), 1);
    at = step.at;
  }
  assert.deepEqual([...one.things().values()].find(thing => thing.kind === 'deer')!.at, at);
  assert.deepEqual(steps(again), taken);
  assert.notDeepEqual(steps(other), taken);
});

test('animals keep to the cells they are given and to the ground, and go neither into the fire, onto a seat nor where somebody is', async () => {
  const scene = await meadow('deer deer rabbit', { far: 'no' }), wandered = [];
  await scene.act(1, 'walk', { path: '1 south' });
  for (let minutes = 0; minutes < 15; minutes++) {
    scene.pass(60);
    const at = [...scene.things().values()].filter(thing => thing.what === 'creature' || thing.what === 'jackling').map(thing => String(thing.at));
    assert.equal(new Set(at).size, at.length, 'nobody is where another is');
  }
  for (const { id, at: [x, y, z] } of steps(scene)) wandered.push({ id, cell: `${x},${y}`, z, far: Math.max(Math.abs(x!), Math.abs(y!)) });
  assert.ok(wandered.every(({ z, far }) => z === 0 && far <= 5));
  const rabbit = [...scene.things().values()].find(thing => thing.kind === 'rabbit')!.id;
  assert.ok(wandered.every(({ id, far }) => id === rabbit || far <= 3), 'the deer keep to theirs');
  assert.ok(wandered.some(({ id, far }) => id === rabbit && far > 3), 'the rabbit has no such cells');
  for (const cell of ['1,1', '0,-1', '-1,0', '0,-2']) assert.ok(!wandered.some(step => step.cell === cell), `none at ${cell}`);
});

/** Who waits, and an animal comes into its sight: whether it wakes before its wait is over, and what it is told then. */
async function comesTo(animal: string): Promise<{ woke: boolean; told: string }> {
  const scene = await meadow(animal, { seed: 3, far: 'yes' });
  await scene.act(1, 'walk', { path: '6 north' });
  await scene.act(1, 'walk', { path: '3 north, 5 west' });
  for (let tries = 0; tries < 60; tries++) {
    let over = false;
    const before = steps(scene).length, waited = scene.act(1, 'wait').then(told => { over = true; return told; });
    await scene.settled();
    for (let second = 0; second < 59; second++) {
      scene.pass(1);
      await scene.settled();
      if (over) return { woke: true, told: await waited };
    }
    scene.pass(1);
    await scene.settled();
    const told = await waited;
    if (steps(scene).length > before && /is at/.test(told)) return { woke: false, told };
  }
  throw new Error(`No ${animal} came into sight.`);
}

test('a quiet animal that comes into sight wakes nobody: who waits is told where it is as its wait is over; a rabbit, which goes for the apples, wakes who waits', async () => {
  const deer = await comesTo('deer');
  assert.equal(deer.woke, false);
  assert.match(deer.told, /A deer is at \(/);
  const rabbit = await comesTo('rabbit');
  assert.equal(rabbit.woke, true);
  assert.match(rabbit.told, /A rabbit is at \(/);
});
