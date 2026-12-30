// What a jackling can do, played with no AI: the usual numbers, those of a stage and of a role, and what each verb makes of them.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played, type Played } from '../../jacklings/engine/src/test.ts';
import { schema } from '../../jacklings/host/src/index.ts';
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

test('one hears steps once as somebody it does not see walks to where it hears them, and once as they go: none at the walks between, nor of whom it sees come or go', async () => {
  const steps = async (hears: number) => {
    const scene = await strip(['plain', 'plain'], { hears }), heard: string[] = [];
    for (const path of ['10 east', '6 west', '1 west', '1 east', '7 east', '3 east', '8 west', '6 west', '12 east']) {
      const before = told(scene, 2, /steps to the/).length;
      await scene.act(1, 'walk', { path });
      heard.push(told(scene, 2, /steps to the/).slice(before).map(text => /, (.*)\.$/.exec(text)![1]!).join());
    }
    return heard;
  };
  assert.deepEqual(await steps(5), ['', 'coming closer', '', '', 'going away', '', '', '', '']);
  assert.deepEqual(await steps(28), Array(9).fill(''), 'who hears the whole place hears nobody come or go');
});

/** An argument of its tool, as its AI reads it. */
const asked = ({ tools }: Played, who: number, tool: string, arg: string) => schema(tools(who)[tool]!.args).properties[arg];

test('one jumps as high and far as it jumps, and its tool says how far that is; one that jumps 0 has no such tool', async () => {
  const scene = await strip(['plain', 'giant', 'weak']), { act, tools } = scene;
  assert.deepEqual(asked(scene, 1, 'jump', 'strength'), { type: 'integer', minimum: 1, maximum: 2, description: 'a whole number from 1 to 2' });
  assert.deepEqual(asked(scene, 2, 'jump', 'strength'), { type: 'integer', minimum: 1, maximum: 3, description: 'a whole number from 1 to 3' });
  assert.ok(!('jump' in tools(3)));
  assert.match(await act(1, 'jump', { direction: 'east', strength: 3 }), /^Strength must be a whole number from 1 to 2\./);
  assert.match(await act(1, 'jump', { direction: 'east', strength: 2 }), /^You jumped east\./);
  assert.match(await act(2, 'jump', { direction: 'east', strength: 4 }), /^Strength must be a whole number from 1 to 3\./);
  assert.match(await act(3, 'jump', { direction: 'east', strength: 1 }), /^There is no "jump" here\./);
});

test('the longest walk is told before one tries it, and holds', async () => {
  const { act, tools } = await strip(['plain']), most = Number(/at most (\d+) steps in one walk/.exec(tools(1).walk!.about)![1]);
  assert.match(await act(1, 'walk', { path: `${most + 1} east` }), new RegExp(`at most ${most} steps`));
  assert.match(await act(1, 'walk', { path: `${most} east` }), new RegExp(`^You walked ${most} steps east`));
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
  assert.match(await plain.act(1, 'take', { ...top, height: 5 }), /out of your reach: standing 0 high, you reach from -1 to 3\./);
  assert.match(await giant.act(1, 'take', { ...top, height: 5 }), /^You took a brick\./);
  for (const [{ act }, high] of [[plain, 3], [giant, 5]] as const) {
    await act(1, 'take', { what: 'brick', where: '1 west' });
    assert.match(await act(1, 'put', { where: '1 east', height: 9 }), new RegExp(`you reach from ${2 - high} to ${high}\\.`));
  }
});

test('what it does to things says how far one reaches, sideways and up and down, with its own numbers; and it reaches so far', async () => {
  const scene = await strip(['plain', 'giant']), top = { what: 'brick', where: '1 north' };
  const says = (who: number, tool: string, arg: string) => String((asked(scene, who, tool, arg) as { description: string }).description);
  for (const tool of ['take', 'put']) assert.match(says(1, tool, 'where'), /: you reach where you stand and one step north, east, south or west of it$/);
  assert.match(says(1, 'take', 'height'), /You reach a block from 1 below your feet to 3 above them, a thing from 2 below to 2 above$/);
  assert.match(says(2, 'take', 'height'), /You reach a block from 3 below your feet to 5 above them, a thing from 4 below to 4 above$/);
  assert.match(says(1, 'put', 'height'), /from 1 below your feet to 3 above them\. .* up to 2 below or above your feet$/);
  assert.match(says(2, 'put', 'height'), /from 3 below your feet to 5 above them\. .* up to 4 below or above your feet$/);
  const { act } = await strip(['plain']);
  await act(1, 'take', { ...top, height: 1 });
  await act(1, 'put', { where: '1 west' });
  const refused = /4 high.* is out of your reach: standing 0 high, you reach from -1 to 3\./;
  assert.match(await act(1, 'take', { ...top, height: 4 }), refused, 'a block is taken from no higher than one is put');
  await act(1, 'take', { ...top, height: 1 });
  assert.match(await act(1, 'put', { where: '1 north', height: 4 }), refused);
  assert.match(await act(1, 'put', { where: '1 east' }), /^You put the block down/);
  assert.match(await act(1, 'take', { ...top, height: 3 }), /^You took a brick\./);
});

test('what is said is said whole, however long', async () => {
  const long = 'word '.repeat(1000).trim(), scene = await strip(['plain', 'plain']);
  for (const [tool, does] of [['say', 'says'], ['whisper', 'whispers'], ['shout', 'shouts']] as const) {
    assert.ok((await scene.act(1, tool, { text: long })).includes(`"${long}"`));
    assert.equal(told(scene, 2, new RegExp(` ${does}: `)).filter(text => text.includes(`"${long}"`)).length, 1);
  }
});

test('one throws with the power it throws, and its tool says how much that is', async () => {
  const scene = await strip(['plain', 'giant', 'weak']), { act, tools } = scene;
  assert.deepEqual(asked(scene, 1, 'throw', 'power'), { type: 'number', minimum: 1, maximum: 10, description: 'a number from 1 to 10' });
  assert.deepEqual(asked(scene, 2, 'throw', 'power'), { type: 'number', minimum: 1, maximum: 20, description: 'a number from 1 to 20' });
  assert.deepEqual(asked(scene, 1, 'throw', 'angle'), { type: 'number', minimum: 0, maximum: 90, description: 'degrees above the ground (a number from 0 to 90)' });
  assert.ok(!('throw' in tools(3)));
  assert.match(await act(1, 'throw', { direction: 90, angle: 45, power: 11 }), /^Power must be a number from 1 to 10\./);
  assert.match(await act(2, 'throw', { direction: 90, angle: 45, power: 11 }), /^You carry nothing\./);
  assert.match(await act(3, 'throw', { direction: 90, angle: 45, power: 1 }), /^There is no "throw" here\./);
});

test('in the epilogue one does what its stage lets it, and is told why nothing else', async () => {
  const { stop, act } = await strip(['plain']);
  stop();
  assert.match(await act(1, 'walk', { path: '1 east' }), /^You walked a step east\./);
  assert.equal(await act(1, 'jump', { direction: 'east', strength: 1 }), 'It is over now. What you can do: look, walk, wait.');
});
