// Gallery, played on the engine with no AI: the test acts as the artists.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { built } from '../../jacklings/pack/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';

before(sandboxReady);

const stage = async () => loaded(await built({ folder: join(import.meta.dirname, '..', 'stages', 'gallery'), id: 'jacklings/gallery' })).stage!;
/** So many artists, for so many minutes: two are kept for the vote, and one for talking it over. */
const play = async (count: number, minutes: number) => played(await stage(), { seed: 1, params: { settings: {}, saving: 'medium' as const, minutes, cast: [{ role: 'artist', model: '', prompt: '', count }] } });
type Play = Awaited<ReturnType<typeof play>>;

const namesIn = ({ things }: Play) => [...things().values()].filter(thing => thing.what === 'jackling').map(thing => thing.name as string);
/** What stands beside the plots, for viewers. */
const labels = ({ things }: Play) => [...things().values()].filter(thing => thing.what === 'mark').map(thing => thing.text);
const toldTo = ({ lines }: Play, who: number, said: string) => lines.flatMap(line => (line.type === 'told' && line.who === who && line.text.includes(said) ? [`${line.t} ${line.text}`] : []));

test('each artist has a name, is told it, and viewers see it beside its plot', async () => {
  const playing = await play(3, 10), names = namesIn(playing);
  assert.equal(new Set(names).size, 3);
  assert.deepEqual(labels(playing), names);
  names.forEach((name, at) => assert.equal(toldTo(playing, at + 1, `You are called ${name}.`).length, 1));
});

test('building lasts its whole time, with the time left told every half minute; no time is told as the exhibition opens, only the last 10 seconds', async () => {
  const playing = await play(3, 5);
  playing.pass(119);
  assert.equal(playing.phase(), 'play');
  playing.pass(1);
  assert.equal(playing.phase(), 'vote');
  assert.deepEqual(toldTo(playing, 1, 'Time left'), ['30 Time left: 1 min 30 s.', '60 Time left: 1 min.', '90 Time left: 30 s.']);
  playing.pass(109);
  assert.deepEqual(toldTo(playing, 1, '').filter(line => Number.parseFloat(line) >= 120),
    ['120 Building time is over. The exhibition is open. Vote for the work you like best, not your own: go to its plot and vote there, on it or right beside it. You vote once.']);
  playing.pass(1);
  assert.deepEqual(toldTo(playing, 1, 'left to vote'), ['230 10 seconds left to vote.']);
  playing.pass(10);
  assert.equal(playing.phase(), 'epilogue');
  playing.pass(60);
  assert.equal(playing.ended()?.why, 'Nobody voted.');
});

test('one votes only at the work, not for its own; when all have voted, the votes are counted by name and the work with the most has won', async () => {
  const playing = await play(3, 4), { act } = playing, [first, second, third] = namesIn(playing);
  playing.pass(60);
  assert.match(await act(1, 'vote'), /^This is your own plot\. Walk to the work you want to vote for: you vote on its plot or right beside it\./);
  await act(1, 'walk', { path: '3 west, 1 north' });
  assert.match(await act(1, 'look'), /You are at your own plot\./);
  await act(1, 'walk', { path: '3 west' });
  assert.match(await act(1, 'vote'), /^Walk to the work you want to vote for: you vote on its plot or right beside it\./);
  await act(1, 'walk', { path: '3 east, 2 north' });
  assert.ok((await act(1, 'look')).includes(`and the plot of ${second}.`));
  assert.match(await act(1, 'vote'), new RegExp(`^You voted for the work of ${second}\\.`));
  await act(3, 'walk', { path: '3 east, 3 south' });
  assert.match(await act(3, 'vote'), new RegExp(`^You voted for the work of ${second}\\.`));
  await act(2, 'walk', { path: '3 east, 3 south' });
  assert.equal(playing.phase(), 'vote');
  assert.match(await act(2, 'vote'), new RegExp(`^You voted for the work of ${first}\\.`));
  playing.pass(0);
  assert.equal(playing.phase(), 'epilogue');
  assert.deepEqual(labels(playing), [`${first}: 1 vote`, `${second}: 2 votes`, third]);
  playing.pass(60);
  assert.equal(playing.ended()?.why, `The work of ${second} won, with 2 votes.`);
});

test('the exhibition opens at once when all are done, and not before; who takes a block is not done any more', async () => {
  const playing = await play(3, 10), { act } = playing, [first] = namesIn(playing);
  for (const who of [1, 2]) assert.match(await act(who, 'done'), /^You are done\. The exhibition opens when all are done, or when the time is up\./);
  assert.equal(labels(playing)[0], `${first} · done`);
  playing.pass(1);
  assert.equal(playing.phase(), 'play');
  await act(1, 'walk', { path: '3 west' });
  assert.match(await act(1, 'take', { what: 'block', where: '1 west' }), /You are building again, so you are not done any more\./);
  assert.equal(labels(playing)[0], first);
  await act(3, 'done');
  playing.pass(1);
  assert.equal(playing.phase(), 'play');
  await act(1, 'done');
  playing.pass(0);
  assert.equal(playing.phase(), 'vote');
  assert.equal(toldTo(playing, 3, 'All artists are done. The exhibition is open.').length, 1);
  assert.match(await act(1, 'done'), /^Building is over: the exhibition has opened\./);
});

test('all hear word for word what one says, however far away, and there is no other way to speak', async () => {
  const playing = await play(8, 10), text = 'I like the tall one with the red roof, and the bridge beside it even more.';
  await playing.act(1, 'walk', { path: '4 east' });
  assert.equal(await playing.act(1, 'say', { text: { text } }), 'Text must be plain text: the words to say.');
  assert.equal(playing.lines.filter(line => line.type === 'act' && line.tool === 'say').length, 0, 'an AI once sent its words wrapped: that is told to it alone, and nobody hears it');
  assert.match(await playing.act(1, 'say', { text }), /^You said: "I like/);
  for (let who = 2; who <= 8; who++) assert.equal(toldTo(playing, who, `says: "${text}"`).length, 1);
  assert.ok(!('shout' in playing.tools(1)) && !('whisper' in playing.tools(1)));
});

test('two minutes are kept for the vote; with more artists it has a minute for each other one if building ended early', async () => {
  const late = await play(8, 10);
  late.pass(420);
  assert.equal(late.phase(), 'vote');
  late.pass(119);
  assert.equal(late.phase(), 'vote');
  late.pass(1);
  assert.equal(late.phase(), 'epilogue');
  const early = await play(8, 10);
  for (let who = 1; who <= 8; who++) await early.act(who, 'done');
  early.pass(0);
  assert.equal(early.phase(), 'vote');
  early.pass(419);
  assert.equal(early.phase(), 'vote');
  early.pass(1);
  assert.equal(early.phase(), 'epilogue');
});

test('the last who has not voted is told once that all the others have, which wakes it', async () => {
  const playing = await play(3, 10), { act } = playing;
  for (const who of [1, 2, 3]) await act(who, 'done');
  playing.pass(0);
  assert.equal(playing.phase(), 'vote');
  await act(1, 'walk', { path: '3 west, 3 north' });
  assert.match(await act(1, 'vote'), /^You voted/);
  await act(3, 'look');
  assert.deepEqual([1, 2, 3].map(who => toldTo(playing, who, 'All the others have voted.').length), [0, 0, 0]);
  const waited = act(3, 'wait');
  await act(2, 'walk', { path: '3 east, 3 south' });
  assert.match(await act(2, 'vote'), /^You voted/);
  assert.match(await waited, /^You wait\./);
  assert.deepEqual([1, 2, 3].map(who => toldTo(playing, who, 'All the others have voted.')), [[], [], ['0 All the others have voted.']]);
});

test('once the votes are counted, they walk and jump on, but build and vote no more; whatever cannot be done now says why', async () => {
  const playing = await play(3, 4), { act } = playing;
  assert.match(await act(1, 'vote'), /^The exhibition has not opened yet\. What you can do: look, walk, jump, take,/);
  playing.pass(60);
  assert.match(await act(1, 'take', { what: 'block', where: '1 west' }), /^Building is over: the exhibition has opened\. What you can do: look, walk, jump, say, clock, vote, wait\.\n/);
  playing.pass(120);
  assert.equal(playing.phase(), 'epilogue');
  assert.match(await act(1, 'walk', { path: '1 west' }), /^You walked a step west\./);
  assert.match(await act(1, 'jump', { direction: 'west', strength: 1 }), /^You jumped west\./);
  assert.equal(await act(1, 'put', { where: '1 west' }), 'Building and voting are over. What you can do: look, walk, jump, say, wait.');
});
