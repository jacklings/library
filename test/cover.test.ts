// What lies in high growth, played with no AI: only who is one step from it is told of it, by any way there is to be told.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';

before(sandboxReady);

/** The first stands by two stones and a coin, two steps from the wheat; the second two steps further off. */
async function field() {
  const scene = played(loaded(await built({ folder: join(import.meta.dirname, 'stages', 'field'), id: 'test/field' })).stage!,
    { seed: 1, params: { settings: {}, cast: [{ role: 'one', model: '', prompt: '', count: 2 }], saving: 'medium', minutes: 10 } });
  const { act, lines, things } = scene;
  return {
    ...scene,
    walks: async (who: number, ...paths: string[]) => { let told = ''; for (const path of paths) told = await act(who, 'walk', { path }); return told; },
    sees: async (who: number) => { const [above, front = ''] = (await act(who, 'look')).split('What you face'); return { above: above!, front }; },
    toldTo: (who: number, from: number) => lines.slice(from).flatMap(line => (line.type === 'told' && line.who === who ? [line.text] : [])).join('\n'),
    stones: () => [...things().values()].filter(thing => thing.kind === 'stone' && thing.at).map(thing => String(thing.at)),
    wheat: () => [...things().values()].filter(thing => thing.kind === 'wheat').length,
  };
}

test('one walks through high growth, and a block put there lies in it, on the ground; the growth stays, and who comes by takes it out again', async () => {
  const { act, walks, stones, wheat, toldTo, lines } = await field(), grew = wheat();
  await act(1, 'take', { what: 'stone', where: '1 east' });
  assert.match(await walks(1, '6 north'), /^You walked 6 steps north\./);
  await walks(1, '4 south');
  assert.match(await act(1, 'put', { where: '1 north' }), /^You put the block down at \(1 north\)\. .*1 high/);
  assert.deepEqual([stones().includes('0,0,0'), wheat()], [true, grew]);
  assert.match(await act(1, 'look', { where: '1 north' }), /1 high\. Blocks there, by level from the top: 0 stone, -1 wheat|1 high\. Blocks there, by level from the top: 1 stone, 0 wheat/);
  await walks(1, '3 west');
  await walks(2, '4 north');
  assert.match(await act(2, 'take', { what: 'stone', where: '1 north' }), /^You took a stone/);
  assert.deepEqual([stones().includes('0,0,0'), wheat()], [false, grew]);

  await walks(1, '2 east');
  const from = lines.length;
  await walks(2, '1 north');
  await act(2, 'put', { where: '1 west' });
  assert.match(await act(1, 'put', { where: '1 north' }) + toldTo(1, from), /New in sight: \(1 north\): 1, a stone\./, 'who stands one step from it hears of it');
});

test('from two steps off, neither the map nor the front view nor news tells what is put into it, lies there or is taken out; the growth looks as before; from one step off all do', async () => {
  const { act, walks, sees, toldTo, lines } = await field();
  await act(1, 'take', { what: 'stone', where: '1 east' });
  await walks(1, '1 north');
  await walks(2, '1 north');
  const rowOf = (above: string, row: string) => above.split('\n').find(line => line.startsWith(`${row} `))!;
  const before = await sees(2);
  assert.match(before.above, /0W/);
  let from = lines.length;
  await act(1, 'put', { where: '1 north' });
  assert.doesNotMatch(await act(2, 'put', { where: '1 north' }) + toldTo(2, from), /stone at|New in sight/);
  await walks(1, '3 west');
  await act(2, 'look');
  const after = await sees(2);
  assert.equal(rowOf(after.above, '3N'), rowOf(before.above, '3N'));
  assert.doesNotMatch(after.front, /X\d/);

  assert.match((await sees(1)).above, /0W/);
  await walks(2, '2 north');
  const near = await sees(2);
  assert.match(near.above, /1X/);
  assert.match(near.front, /X1/);

  const gone = await walks(2, '1 south');
  assert.doesNotMatch(gone, /Seen on your way/, 'what it knows to lie there is no news as it goes');
  assert.doesNotMatch(rowOf(gone, '2N'), /X/);
  await walks(1, '3 east');
  from = lines.length;
  assert.match(await act(1, 'take', { what: 'stone', where: '1 north' }), /^You took/);
  assert.doesNotMatch(await act(2, 'put', { where: '1 north' }) + toldTo(2, from), /New in sight/);
  assert.match(await act(2, 'look'), /holding a stone/, 'what one carries is seen');
  await act(1, 'walk', { path: '2 west' });
  await walks(2, '1 north');
  assert.doesNotMatch((await sees(2)).front, /X1/);
});

test('who walks through is told what it passed one step beside its way, once; a loose thing is covered as a block is, a second block on the first is seen from afar', async () => {
  const { act, walks, sees } = await field();
  await act(1, 'take', { what: 'stone', where: '1 east' });
  await walks(1, '1 north');
  await act(1, 'put', { where: '1 north' });
  await walks(1, '1 south');
  await act(1, 'take', { what: 'coin', where: '1 west' });
  await walks(1, '1 north, 3 west');
  assert.match(await act(1, 'put', { where: '1 north' }), /^You put the coin down/);
  await walks(1, '1 south');
  assert.doesNotMatch((await sees(1)).above, /0Wc|1X.*\n 0/);

  await walks(2, '1 east');
  assert.match(await walks(2, '6 north'), /Seen on your way: \(1 west, 2 south\): 1, a stone\./);
  assert.doesNotMatch(await walks(2, '3 south'), /Seen on your way/);
  assert.match(await walks(2, '3 north, 3 west, 3 south'), /Seen on your way: \(1 west, 1 north\): 0, a wheat, with a coin on top\./);

  await walks(1, '5 east');
  await act(1, 'take', { what: 'stone', where: '1 south' });
  await walks(1, '1 north, 2 west');
  assert.match(await act(1, 'put', { where: '1 north' }), /2 high/);
  await walks(1, '2 south');
  assert.match((await sees(1)).above, /2X/);
});
