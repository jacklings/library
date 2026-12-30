// A clock on a post and an hourglass, played with no AI: viewers see the time of their phase on them, who looks closely is told, and one's watch is another thing.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { usual } from '../../jacklings/host/src/index.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

const playing = async () => {
  const stage = loaded(await built({ folder: join(import.meta.dirname, 'stages', 'clock'), id: 'test/clock' })).stage!;
  return { stage, ...played(stage, { params: { settings: {}, cast: [{ role: 'jackling', model: '', prompt: '', count: 1 }], saving: 'medium', minutes: 10 } }) };
};

test('a standing clock shows viewers its phase, and tells who looks at it closely the time that is left', async () => {
  const { stage, act, pass } = await playing();
  assert.deepEqual(stage.looks(usual(stage.settings)).blocks.clock?.clock, { phase: 'play', format: 'm:s' });
  pass(100);
  assert.doesNotMatch(await act(1, 'look'), /time is left/);
  assert.match(await act(1, 'look', { where: '1 east' }), /1 clock, 0 ground block\. It shows how much time is left: 3 min 20 s\./);
  assert.match(await act(1, 'clock'), /^It is \d\d:\d\d:\d\d\.$/);
});

test('the sand of an hourglass runs out with the time of its phase, stands still while that waits, and is told to nobody who does not look at it', async () => {
  const { stage, act, pass, things, heard, phase, ended } = await playing();
  assert.deepEqual(stage.looks(usual(stage.settings)).blocks.hourglass?.clock, { phase: 'play', format: 'm:s' });
  const sand = () => { const glass = [...things().values()].find(thing => thing.kind === 'hourglass')!; return [glass.sand, glass.fallen, !!glass.runs]; };
  assert.deepEqual(sand(), [8, 0, false]);
  pass(20);
  assert.deepEqual(sand(), [8, 0, true]);
  pass(130);
  assert.deepEqual(sand(), [4, 4, true]);
  assert.match(await act(1, 'look', { where: '1 west' }), /1 hourglass, 0 ground block\. It shows how much time is left: 2 min 30 s\./);
  heard(1);
  pass(55);
  assert.equal(phase(), 'break');
  assert.deepEqual(sand(), [3, 5, false]);
  pass(50);
  assert.deepEqual(sand(), [3, 5, false]);
  pass(20);
  assert.deepEqual([phase(), sand()[2]], ['play', true]);
  assert.ok(!heard(1).some(text => text.includes('hourglass')));
  while (!ended()) pass(1);
  assert.deepEqual(sand().slice(0, 2), [0, 8]);
});
