// Sitting, played with no AI: on a seat and on the ground, seated by the stage, and how it ends.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played, type Played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

const camp = async (count = 2): Promise<Played> => played(loaded(await built({ folder: join(import.meta.dirname, 'stages', 'camp'), id: 'test/camp' })).stage!, {
  seed: 1, params: { settings: {}, cast: [{ role: 'jackling', model: '', prompt: '', count }], saving: 'medium', minutes: 10 },
});
const body = ({ things }: Played, id: number) => {
  const { at, turn, sits } = [...things().values()].find(thing => thing.what === 'jackling' && thing.id === id)!;
  return { at, turn, sits };
};
const LOG = { what: 'log', where: '1 east' };

test('one sits down on a seat it points at: it is on it, at its height, and faces as the seat does; it and the others see it', async () => {
  const camped = await camp(), { act } = camped;
  assert.equal(await act(1, 'sit', LOG), 'You sit down on the log.');
  assert.deepEqual(body(camped, 1), { at: [1, 0, 0], turn: 270, sits: 0.375 });
  assert.match(await act(1, 'look'), /^You are on a block of grass\. A log lies at your feet\. You sit on the log\./);
  assert.match(await act(2, 'look'), /is at \(1 west\)\. It sits on the log\./);
  assert.match(await act(2, 'look', { where: '1 west' }), /is there\. It sits on the log\./);
});

test('pointing at nothing, one sits down on the ground where it stands, and stays seated while it talks, looks, takes and eats', async () => {
  const camped = await camp(), { act } = camped;
  assert.equal(await act(1, 'sit'), 'You sit down on the ground.');
  await act(1, 'say', { text: 'Hello.' });
  await act(1, 'look', { where: '1 east' });
  await act(1, 'take', { what: 'apple', where: 'here' });
  assert.match(await act(2, 'look'), /is at \(2 west\), holding an apple\. It sits on the ground\./);
  assert.match(await act(1, 'eat', { what: 'apple', where: 'hand' }), /^You ate the apple\./);
  assert.equal(body(camped, 1).sits, 0);
  assert.equal(await act(1, 'sit', { what: 'ground', where: 'here' }), 'You sit on the ground already.');
  assert.match(await act(1, 'sit', { what: 'log' }), /^At \(here\) there is no "log".* You see a log at \(1 east\)/);
});

test('a taken seat, one without room over it, one sat on already, one too far and what is no seat are refused, each with its reason', async () => {
  const camped = await camp(), { act } = camped;
  await act(2, 'sit', { what: 'log', where: '1 west' });
  assert.match(await act(1, 'sit', LOG), /^Someone is there already\./);
  assert.equal(await act(2, 'sit', { where: 'here' }), 'You sit on the log already.');
  assert.match(await act(1, 'sit', { what: 'apple', where: '1 west' }), /^At \(1 west\) there is no "apple"/);
  assert.equal(await act(1, 'sit', { what: 'grass', where: '1 west' }), 'You cannot sit on a block of grass.');
  assert.match(await act(1, 'sit', { what: 'log', where: '3 west' }), /reach|far|step/);
  await act(1, 'walk', { path: '2 west' });
  assert.equal(await act(1, 'sit', { what: 'log', where: '1 west' }), 'There is no room for you on the log.');
  assert.equal(body(camped, 1).sits, undefined);
});

test('one that walks, jumps or is pushed stands up, and may sit down again', async () => {
  const camped = await camp(), { act } = camped;
  await act(1, 'sit');
  await act(1, 'walk', { path: '1 west' });
  assert.equal(body(camped, 1).sits, undefined);
  assert.doesNotMatch(await act(2, 'look'), /sits/);
  await act(1, 'sit');
  await act(1, 'jump', { direction: 'east', strength: 1 });
  assert.equal(body(camped, 1).sits, undefined);
  await act(1, 'sit', LOG);
  await act(2, 'push', { what: 'someone', where: '1 west' });
  assert.deepEqual([body(camped, 1).at, body(camped, 1).sits], [[0, 0, 0], undefined]);
  assert.match(await act(1, 'sit', LOG), /^You sit down on the log\./);
});

test('a seat that goes from under one ends its sitting', async () => {
  const camped = await camp(), { act } = camped;
  await act(1, 'sit', LOG);
  await act(2, 'burn');
  assert.deepEqual([body(camped, 1).at, body(camped, 1).sits], [[1, 0, 0], undefined]);
  assert.doesNotMatch(await act(1, 'look'), /You sit/);
  assert.equal(await act(1, 'sit'), 'You sit down on the ground.');
});

test('a stage seats a jackling as it enters: the record has it seated from its first line, and it walks away and sits down again as any other', async () => {
  const meadow = await played(loaded(await built({ folder: join(import.meta.dirname, 'stages', 'meadow'), id: 'test/meadow' })).stage!, {
    seed: 1, params: { settings: {}, cast: [{ role: 'jackling', model: '', prompt: '', count: 2 }], saving: 'medium', minutes: 10 },
  }), { act, lines } = meadow;
  const entered = lines.filter(line => line.type === 'enter').map(({ t, thing }) => ({ t, at: thing.at, sits: thing.sits }));
  assert.deepEqual(entered, [{ t: 0, at: [0, -1, 0], sits: 0.375 }, { t: 0, at: [-1, 0, 0], sits: 0.375 }]);
  assert.ok(!lines.some(line => line.type === 'change' && 'sits' in line.now));
  assert.match(await act(1, 'look'), /You sit on the log\./);
  assert.equal(await act(1, 'sit', { where: 'here' }), 'You sit on the log already.');
  await act(1, 'walk', { path: '1 south' });
  assert.equal(body(meadow, 1).sits, undefined);
  assert.equal(await act(1, 'sit', { what: 'log', where: '1 north' }), 'You sit down on the log.');
  assert.deepEqual(body(meadow, 1), { at: [0, -1, 0], turn: 0, sits: 0.375 });
});
