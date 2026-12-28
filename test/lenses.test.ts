// Our lenses, built and run on scenes recorded on a stage of the tests with no AI: the test acts as the jacklings and answers as the AI.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { before, test } from 'node:test';
import { loaded, sandboxReady } from '../../jacklings/engine/src/index.ts';
import { played } from '../../jacklings/engine/src/test.ts';
import { built } from '../../jacklings/pack/src/index.ts';
import { run, sceneOf } from '../../jacklings/lens/src/test.ts';
import { recordHash, type Layer } from '../../jacklings/scene/src/index.ts';
import type { LensDefinition } from '../../jacklings/host/src/index.ts';

const HERE = join(import.meta.dirname, '..');

before(sandboxReady);

const builtFrom = async (folder: string, name: string) => loaded(await built({ folder: join(HERE, folder, name), id: `jacklings/${name}` }));
const lensOf = async (name: string): Promise<LensDefinition> => (await builtFrom('lenses', name)).lens!;

/** Two jacklings on the grave: the first names itself, the second too where `both`, else it leaves. */
async function recorded(both: boolean) {
  const scene = played((await builtFrom('test/stages', 'grave')).stage!, { seed: 1, params: { settings: {}, cast: [{ role: 'jackling', model: '', prompt: '', count: 2 }], saving: 'medium', minutes: 10 } });
  await scene.act(1, 'name', { name: 'Mia', what: 'yourself' });
  await (both ? scene.act(2, 'name', { name: 'Tobu', what: 'yourself' }) : scene.act(2, 'leave'));
  scene.stop();
  return sceneOf([...scene.lines]);
}

test('a lens says on its card that it is alpha, and a finished one says nothing of it', async () => {
  const cardOf = async (name: string) => (await built({ folder: join(HERE, 'lenses', name), id: `jacklings/${name}` })).card;
  assert.equal((await cardOf('behaviours')).alpha, true);
  assert.equal('alpha' in await cardOf('film'), false);
});

test('behaviours finds what each jackling did from the record alone, and marks what only one of several did, in its words', async () => {
  const behaviours = await lensOf('behaviours'), alone = await recorded(false);
  const { shows } = await run(behaviours, alone);
  assert.deepEqual(shows.behaviours?.map(({ jackling, what }) => [jackling, what]), [[1, 'names itself'], [2, 'gives up']]);
  assert.deepEqual(shows.marks?.map(({ jackling, text }) => [jackling, text]), [[1, 'The only one who names itself.'], [2, 'The only one who gives up.']]);
  assert.deepEqual(shows.marks?.map(mark => mark.steps), shows.behaviours?.map(one => [one.steps[0]]), 'each mark is where it first showed');
  const { shows: both } = await run(behaviours, await recorded(true));
  assert.deepEqual([both.behaviours?.length, both.marks], [2, undefined], 'what all did stands out for none');
});

/** A scene with what behaviours found and what the review made: its words, and its chapters unless `chaptered` is false. */
async function reviewed(chaptered = true) {
  const alone = await recorded(false), of = recordHash(alone.record), behaviours = await run(await lensOf('behaviours'), alone);
  const layer = (lens: string, at: number, shows: Layer['shows'], model?: string): Layer => ({ lens, title: lens, build: 'b', of, made: { at, ...model && { model } }, shows });
  const half = Math.floor(alone.record.length / 2);
  const chapters = [{ from: 0, to: half - 1, title: 'Mia names herself', who: [1], text: 'One names itself.' }, { from: half, to: alone.record.length - 1, title: 'The other leaves', who: [2], text: 'The other leaves.' }];
  const review = { words: { name: 'Two', summary: 'One named itself, one left.' }, ...chaptered && { chapters } };
  return { ...alone, layers: [layer('jacklings/behaviours', 1, behaviours.shows), layer('review', 2, review, 'tool/judge')] };
}

/** The director's answers, by what it is asked. */
const directing = (take: number) => (question: { answer: unknown }): unknown => {
  const shape = question.answer as Record<string, unknown>;
  if ('gists' in shape) return { gists: {} };
  if ('story' in shape) return { title: 'Two', story: 'One stays.', chapters: [{ chapter: 1, needs: 'the moment it names itself' }] };
  if ('sequences' in shape) return { cover: 1, credits: [{ jackling: 1, role: 'the one who stayed', moment: take }], sequences: [{ chapter: 'Alone', tells: 'Who stays?', seconds: 10, idea: 'Mia names herself.', footage: [[take, take + 2]] }] };
  if ('verdict' in shape) return { verdict: 'Fine.', notes: [] };
  if ('title?' in shape) return { title: 'Two', story: 'One stays.', shots: [{ shot: 'card', text: 'Alone', sub: 'Who stays?', chapter: true }, { shot: 'take', from: take, to: take + 2, seconds: 4, on: 1, cover: true }] };
  return { shots: [{ shot: 'take', from: take, to: take + 2, seconds: 4, on: 1, cover: true }] };
};

test('the film says in its credits what each jackling did, as behaviours found it, and who reviewed the scene, whose words and the run\'s focus its director is told', async () => {
  const scene = await reviewed(), take = scene.record.findIndex(line => line.type === 'act');
  const { shows, asked } = await run(await lensOf('film'), scene, { focus: 'Who left first.', answers: directing(take) });
  assert.deepEqual(shows.film?.credits, [{ jackling: 1, role: 'the one who stayed', moment: take, did: ['names itself'] }, { jackling: 2, did: ['gives up'] }]);
  assert.deepEqual(shows.film?.crew, [{ what: 'Reviewed by', who: 'tool/judge' }]);
  assert.deepEqual([shows.film?.title, shows.film?.story], ['Two', 'One stays.']);
  assert.ok(asked.some(question => question.prompt.includes('What a reviewer wrote of it: "Two". One named itself, one left.')));
  assert.ok(asked.some(question => question.prompt.includes('wants the film to focus on: Who left first.')), 'its director is told the focus');
});

test('the film starts from the chapters: its story is found from them alone, its footage read with the record tools where the story needs it, and each sequence cut from the lines it asked for', async () => {
  const scene = await reviewed(), take = scene.record.findIndex(line => line.type === 'act');
  const { asked } = await run(await lensOf('film'), scene, { answers: directing(take) });
  const [story, plan, sequence] = asked;
  assert.ok(story!.prompt.includes('Chapter 1, lines [0] to') && story!.prompt.includes('"Mia names herself"'), 'the story is found from the chapters');
  assert.doesNotMatch(story!.prompt, /^\[\d+\] \d+s /m, 'and not from the record');
  assert.match(sequence!.prompt, /^\[\d+\] \d+s /m, 'a sequence is cut from lines of the record');
  assert.equal((story as { reads?: true }).reads, undefined);
  assert.equal((plan as { reads?: true }).reads, true, 'its footage is found with the record tools');
  assert.ok(plan!.prompt.includes('The story needs of it: the moment it names itself') && plan!.prompt.includes('Its story: One stays.'));
  assert.ok(sequence!.prompt.includes('Cut sequence 1 now'));
  assert.ok(asked.every(question => !(question as { reads?: true }).reads || question === plan), 'only the plan reads the record');
  assert.ok(asked.some(question => question.prompt.includes('CARD (chapter): "Alone" / "Who stays?"')), 'each sequence opens with its chapter card');
});

test('without the review\'s chapters there is no film, and nothing is asked', async () => {
  await assert.rejects(run(await lensOf('film'), await reviewed(false), { answers: () => assert.fail('nothing is asked') }), { message: 'The film needs the scene\'s chapters: the review has not made them.' });
});
