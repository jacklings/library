// A shed, played with no AI: what lies in it is told to nobody but who looks in, and whoever finds it can take it.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

const one = { role: 'one', model: '', prompt: '', count: 2 };

test('what lies in a shed is on no map and is no news; it is seen from the front through the doorway, and by a close look; who finds it takes it', async () => {
  const { act, lines } = played(loaded(await built({ folder: join(import.meta.dirname, 'stages', 'shed'), id: 'test/shed' })).stage!, { seed: 1, params: { settings: {}, cast: [one], saving: 'medium', minutes: 10 } });
  const sees = async (who: number) => { const [above, front = ''] = (await act(who, 'look')).split('What you face'); return { above: above!, front }; };
  const inside = { where: '1 north', height: 1 };

  assert.match((await sees(2)).above, /1X/);
  await act(1, 'take', { what: 'stone', where: '1 east' });
  assert.match(await act(1, 'walk', { path: '1 north' }), /under a roof/);
  await act(2, 'look');
  const from = lines.length;
  assert.match(await act(1, 'put', inside), /^You put the block down at \(1 north\)/);
  await act(1, 'walk', { path: '5 south' });
  const told = lines.slice(from).flatMap(line => (line.type === 'told' && line.who === 2 ? [line.text] : [])).join('\n') + (await act(2, 'look', { where: 'here' }));
  assert.doesNotMatch(told, /stone/);

  /** From the east, the north and the west a wall is nearer; from the south one looks in. */
  for (const [path, through] of [['3 north, 1 west', false], ['1 east, 3 north, 3 west, 1 south', false], ['1 north, 3 west, 2 south, 1 east', false], ['1 west, 4 south, 3 east, 1 north', true]] as const) {
    for (const leg of path.split(', ')) await act(2, 'walk', { path: leg });
    const { above, front } = await sees(2);
    assert.match(above, /3R/);
    assert.doesNotMatch(above, /\dX/);
    assert.equal(/X\d/.test(front), through, `${path}\n${above}${front}`);
  }
  await act(2, 'walk', { path: '1 north' });
  assert.match(await act(2, 'look', { where: '1 north' }), /3 roof, 1 stone, 0 ground/);
  assert.match(await act(2, 'take', { what: 'stone', ...inside }), /^You took a stone/);
});
