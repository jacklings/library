// What a jackling can do, played with no AI: the usual numbers, those of a stage and of a role, and what each verb makes of them.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played, type Played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

const strip = async (roles: string[], settings: Record<string, unknown> = {}): Promise<Played> => played(loaded(await built({ folder: join(import.meta.dirname, 'stages', 'strip'), id: 'test/strip' })).stage!, {
  seed: 1, params: { settings, cast: roles.map(role => ({ role, model: '', prompt: '', count: 1 })), saving: 'medium', minutes: 10 },
});
const facts = ({ things }: Played, id: number) => {
  const { sees, hears, reaches, jumps, climbs, throws } = [...things().values()].find(thing => thing.what === 'jackling' && thing.id === id)!;
  return { sees, hears, reaches, jumps, climbs, throws };
};
const USUAL = { sees: 3, hears: 5, reaches: 2, jumps: 2, climbs: 0, throws: 10 };
const told = ({ lines }: Played, who: number, words: RegExp) => lines.flatMap(line => (line.type === 'told' && line.who === who && words.test(line.text) ? [line.text] : []));

test('a jackling can do what is usual; what the stage says counts before it, and what its role says before both; the record has it', async () => {
  assert.deepEqual(facts(await strip(['plain']), 1), USUAL);
  assert.deepEqual(facts(await strip(['plain'], { hears: 30 }), 1), { ...USUAL, hears: 30 });
  assert.deepEqual(facts(await strip(['giant'], { hears: 30 }), 1), { sees: 6, hears: 8, reaches: 4, jumps: 3, climbs: 1, throws: 20 });
});

/** The first stands this many steps east of the second, and does it. */
async function heardFrom(steps: number, tool: string, roles = ['plain', 'plain'], settings = {}): Promise<string[]> {
  const scene = await strip(roles, settings), { act } = scene;
  for (let left = steps + 1; left > 0; left -= 30) await act(1, 'walk', { path: `${Math.min(left, 30)} east` });
  const [x] = [...scene.things().values()].filter(thing => thing.what === 'jackling').map(thing => (thing.at as number[])[0]!), second = [...scene.things().values()].filter(thing => thing.what === 'jackling')[1]!.at as number[];
  await act(2, 'walk', { path: `${x! - steps - second[0]! || 1} east` });
  await act(1, tool, { text: 'one two three four five six seven' });
  return told(scene, 2, /say|whisper|shout/).filter(text => /says|whispers|shouts/.test(text));
}

test('one hears words as far as it hears: in full 5 steps away, with words lost up to 10, something up to 15; a whisper at 2, a shout at 10', async () => {
  const full = /: "one two three four five six seven"$/;
  assert.match((await heardFrom(5, 'say'))[0]!, full);
  assert.match((await heardFrom(8, 'say'))[0]!, /says: ".*….*"$/);
  assert.match((await heardFrom(15, 'say'))[0]!, /in the distance says something/);
  assert.deepEqual(await heardFrom(16, 'say'), []);
  assert.match((await heardFrom(2, 'whisper'))[0]!, full);
  assert.doesNotMatch((await heardFrom(3, 'whisper'))[0]!, full);
  assert.match((await heardFrom(10, 'shout'))[0]!, full);
  assert.match((await heardFrom(28, 'say', ['plain', 'plain'], { hears: 28 }))[0]!, full, 'as far as the stage says');
  assert.match((await heardFrom(8, 'say', ['plain', 'giant']))[0]!, full, 'as far as its role says');
  assert.deepEqual(await heardFrom(1, 'say', ['plain', 'weak']), [], 'who hears 0 hears nothing');
});

test('one hears steps as far as it hears, of who walks out of its sight', async () => {
  const steps = async (path: string, hears?: number) => {
    const scene = await strip(['plain', 'plain'], hears === undefined ? {} : { hears });
    await scene.act(1, 'walk', { path });
    return told(scene, 2, /steps to the/).length;
  };
  assert.deepEqual([await steps('3 east'), await steps('4 east'), await steps('8 east'), await steps('8 east', 10)], [0, 1, 0, 1]);
});

test('one jumps as high and far as it jumps, and is told its own number', async () => {
  const { act } = await strip(['plain', 'giant', 'weak']);
  assert.match(await act(1, 'jump', { direction: 'east', strength: 3 }), /^Strength must be a whole number from 1 to 2\./);
  assert.match(await act(1, 'jump', { direction: 'east', strength: 2 }), /^You jumped east\./);
  assert.match(await act(2, 'jump', { direction: 'east', strength: 4 }), /^Strength must be a whole number from 1 to 3\./);
  assert.match(await act(3, 'jump', { direction: 'east', strength: 1 }), /^You cannot jump\./);
});

test('one walks up as many levels in a step as it climbs', async () => {
  const at = async (role: string) => {
    const scene = await strip([role]);
    await scene.act(1, 'walk', { path: '1 west' });
    return ([...scene.things().values()].find(thing => thing.what === 'jackling')!.at as number[])[2];
  };
  assert.deepEqual([await at('plain'), await at('giant')], [0, 1]);
});

test('one reaches as many levels up as it reaches, with its own numbers in what refuses it', async () => {
  const plain = await strip(['plain']), giant = await strip(['giant']), top = { what: 'brick', where: '1 north' };
  assert.match(await plain.act(1, 'take', { ...top, height: 5 }), /out of your reach: standing 0 high, you reach from -2 to 3\./);
  assert.match(await giant.act(1, 'take', { ...top, height: 5 }), /^You took a brick\./);
  for (const [{ act }, high] of [[plain, 3], [giant, 5]] as const) {
    await act(1, 'take', { what: 'brick', where: '1 west' });
    assert.match(await act(1, 'put', { where: '1 east', height: 9 }), new RegExp(`you reach from ${2 - high} to ${high}\\.`));
  }
});

test('one throws with the power it throws, and its tool says how much that is', async () => {
  const { act, tools } = await strip(['plain', 'giant', 'weak']), power = (who: number) => tools(who).throw!.args.power!.about;
  assert.deepEqual([power(1), power(2)], ['1 to 10', '1 to 20']);
  assert.match(await act(1, 'throw', { direction: 90, angle: 45, power: 11 }), /^Power must be a number from 1 to 10\./);
  assert.match(await act(2, 'throw', { direction: 90, angle: 45, power: 11 }), /^You carry nothing\./);
  assert.match(await act(3, 'throw', { direction: 90, angle: 45, power: 1 }), /^You cannot throw\./);
});
