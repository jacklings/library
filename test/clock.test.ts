// A clock on a post, played with no AI: viewers see the time of its phase on it, who looks closely is told, and one's watch is another thing.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { usual } from '../../jacklings/host/src/index.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

test('a standing clock shows viewers its phase, and tells who looks at it closely the time that is left', async () => {
  const stage = loaded(await built({ folder: join(import.meta.dirname, 'stages', 'clock'), id: 'test/clock' })).stage!, { act, pass } = played(stage, { params: { settings: {}, cast: [{ role: 'jackling', model: '', prompt: '', count: 1 }], saving: 'medium', minutes: 10 } });
  assert.deepEqual(stage.looks(usual(stage.settings)).blocks.clock?.clock, { phase: 'play', format: 'm:s' });
  pass(100);
  assert.doesNotMatch(await act(1, 'look'), /time is left/);
  assert.match(await act(1, 'look', { where: '1 east' }), /1 clock, 0 ground block\. It shows how much time is left: 3 min 20 s\./);
  assert.match(await act(1, 'clock'), /^It is \d\d:\d\d:\d\d\.$/);
});
