// The film: an AI cuts a short film from the scene, starting from its chapters, as the review found them. From the
// chapters and the review's words it writes the story to tell and picks the chapters that carry it; then it reads the
// record with the record tools only where that story needs footage, and plans its sequences; it cuts them all at once
// from the lines each asked for, screens the film and cuts it again. Its credits say what each jackling did, as
// behaviours found it, and who reviewed it.

import { ABOUT_FOOTAGE, CREDITED, GISTS, LINE_KINDS, MOST_CREDITED, SHOTS, SHOTS_ANSWER, directed, director, gistable, gisted, inParts, lens, memberOf, reel, refined,
         type Chapter, type Director, type Film, type Scene, type Uses } from '@jacklings/lens';
import { CRAFT } from './craft.ts';
import { paceHeld } from './pace.ts';
import { screening } from './screening.ts';

/** Characters of script in one question at most. */
const PART = 120_000;
/** The same where the lines are put in a few words: smaller, as the answer grows with it. */
const READ = 40_000;
/** Lines of the script given before and after a sequence's footage. */
const AROUND = 3;
/** Seconds a film runs at most: a longer plan is shortened to it. */
const LONGEST = 300;
/** A sequence that runs this many times over its seconds is too long: its director hears of it. */
const OVER = 1.4;

export const UNCHAPTERED = 'The film needs the scene\'s chapters: the review has not made them.';

const STORY = { title: 'text', story: 'text', chapters: [{ chapter: 'number', needs: 'text' }] } as const;
const PLAN = { 'cover?': 'anything', 'credits?': 'anything', sequences: ['anything'] } as const;
const READING = { gists: 'anything' } as const;

/** The film with its credits: what each jackling did, of the behaviours found, and who wrote the words it was told. */
function credited(film: Film, { behaviours = [], words = [] }: Uses): Film {
  const found = behaviours.flatMap(one => one.made);
  const did = (jackling: number) => [...new Set(found.filter(one => one.jackling === jackling).map(one => one.what))].slice(0, MOST_CREDITED.did);
  const billed = film.credits ?? [], unbilled = [...new Set(found.map(one => one.jackling))].filter(jackling => !billed.some(one => one.jackling === jackling));
  const credits = [...billed, ...unbilled.map(jackling => ({ jackling }))].map(one => (did(one.jackling).length ? { ...one, did: did(one.jackling) } : one));
  const reviewers = [...new Set(words.flatMap(one => one.model ?? []))];
  return { ...film, ...credits.length && { credits }, ...reviewers.length && { crew: [{ what: 'Reviewed by', who: reviewers.join(', ') }] } };
}

/** What a reviewer wrote of the scene, the last made, for the director to know. */
function reviewed({ uses }: Scene): string {
  const words = uses.words?.findLast(one => one.made.summary)?.made;
  return words ? `\nWhat a reviewer wrote of it: ${[words.name && `"${words.name}".`, words.summary].filter(Boolean).join(' ')}\n` : '';
}

/** The chapters as the director is told them, each by its number (the first is 1). */
const chaptersSaid = (chapters: readonly Chapter[], scene: Scene, needs: ReadonlyMap<number, string> = new Map()): string => chapters.map((one, i) =>
  `Chapter ${i + 1}, lines [${one.from}] to [${one.to}]: "${one.title}". With ${one.who.map(who => `${memberOf(scene.jacklings, who).name} (${who})`).join(', ') || 'nobody'}. ${one.text}${
    needs.has(i + 1) ? `\n  The story needs of it: ${needs.get(i + 1)!}` : ''}`).join('\n');

/** Short versions of the long lines the film shows, to read in its bubbles. */
async function read(by: Director, told: readonly string[]): Promise<Record<string, unknown>> {
  const gists: Record<string, unknown> = {};
  await Promise.all(inParts(told, READ).map(async (part, i) => {
    try {
      const answer = await by.ask(`gists ${i + 1}`, `People will watch a film of this scene, and nobody reads long texts while watching. You make it easy to follow.

${ABOUT_FOOTAGE}

${GISTS}

The lines:
${part.join('\n')}`, READING);
      if (answer.gists && typeof answer.gists === 'object') Object.assign(gists, answer.gists);
    } catch { /* these lines stay as they are */ }
  }));
  return gists;
}

export default lens({
  title: 'Film',
  license: 'FSL-1.1-MIT',
  about: 'Cuts a short film from the scene: its story, told in takes of the record, with the jacklings\' own words over them.',
  points: [
    'All that wandering about, cut down to a short film in chapters.',
    'A narrator tells the story, and the jacklings get their best lines, in their own words.',
    'Every star of the film is introduced, with its name and its part in the story.',
    'A tragedy? A nature film? Give it a focus, and the AI cutting it is told.',
  ],
  uses: ['words', 'behaviours', 'chapters'],
  makes: ['film', 'gists'],
  async make({ scene, ask, focus = '', progress }) {
    const chapters = scene.uses.chapters?.findLast(one => one.made.length)?.made;
    if (!chapters) throw new Error(UNCHAPTERED);
    const { record: lines } = scene, told = scene.scriptLines(), script = new Map(told.map(line => [line.number, line.text]));
    const lasted = Math.round(lines[told.at(-1)?.number ?? 0]?.t ?? 0);
    const brief = focus.trim();
    const cast = scene.jacklings.map(member => `${member.number} ${member.name}`).join(', ');
    const known = `${scene.stageSaid()}
${scene.stage.card.watch ? 'What there is to watch for is what the film must make clear to someone who knows nothing of this stage.\n' : ''}The jacklings, by number: ${cast}.
The record is ${Math.floor(lasted / 60)} min ${lasted % 60} s long, ${told.length} lines.
${reviewed(scene)}${brief ? `\nWhat the person who recorded the scene wants the film to focus on: ${brief.slice(0, 2000)}\n` : ''}`;
    const by = director(ask);
    const cutting: Record<string, unknown> = { ...brief && { focus: brief } };

    progress(0, 'Finding the story');
    const story = await by.ask('story', `${CRAFT}

${known}
A reviewer has read all of the scene and found its chapters: the stretches of it between its turning points, in order.
${chaptersSaid(chapters, scene)}

Before anything is cut, find the story to tell, from these chapters alone: whose story it is, what they want, what
stands in the way, how it ends. Most chapters do not carry it, and that is right. But the end is the story's end:
what happens after the turn belongs in the ending, shortly: where later chapters tell what came of it, the film closes with them.
Answer with:
"title": the film's name (a few words), "story": what it tells, in 2 to 4 sentences, and "chapters": the chapters that
carry it, the most important first, each with "chapter" (its number) and "needs" (what the film needs from it: the
moment to show, the line to find, whose side of it to tell).
Answer with nothing but a JSON object: {"title": "...", "story": "...", "chapters": [{"chapter": 1, "needs": "..."}]}`, STORY);
    const needs = new Map(story.chapters.filter(one => chapters[one.chapter - 1]).map(one => [one.chapter, one.needs]));
    if (!needs.size) throw new Error('The director found no story to tell.');
    cutting.story = story;

    progress(0.1, 'Finding its footage');
    const plan = await by.ask('plan', `${CRAFT}

${ABOUT_FOOTAGE}

${known}
The film's title: ${story.title}
Its story: ${story.story}

The scene's chapters, as a reviewer found them, with what the story needs of those that carry it:
${chaptersSaid(chapters, scene, needs)}

You have not seen the footage yet. You have tools to read the record, each line by its number: "lines" gives lines in
full, filtered by "from" and "to", "who" (jacklings) and "kinds" (${Object.keys(LINE_KINDS).join(', ')}); "search" finds where a text
is said; "count" counts; "spine" sums up a stretch. Look only where the story needs footage: in the chapters that
carry it, for the moments it shows and the lines it quotes. Do not read the rest.

Then plan the film, before it is cut: its sequences in the order the film shows them (not the order they happened in,
where another order tells it better). A sequence is a chapter of the film: 3 to 8 of them. For each: "chapter" (its
name on its chapter card, a few words; empty for an opening before the first chapter), "tells" (one sentence on that card that
tells the viewer where the story is now: a promise or a question, not the outcome), "seconds" (how long it runs: they
add up to the film's length), "idea" (for the editor who cuts it: what it has to do in the film, whose view it is told
from, how it should feel, which one or two lines to quote, by their numbers) and "footage" (the stretches of lines you
want to cut it from, as [from, to] pairs; a stretch may be used by more than one sequence). Ask only for footage you
mean to use: the cut of each sequence is made from exactly these lines. Plan enough footage for short takes: a
sequence of 30 seconds is some 8 to 12 takes. The last sequence closes the story: where the chapters go on after
the turn, it shows what came of it, in a few quick takes.
Name the film's poster too: "cover", the number of the sequence (the first is 1) that holds the one picture people
should see before they play the film. And its credits:
${CREDITED}
Answer with nothing but a JSON object: {"cover": 1, "credits": [...], "sequences": [{"chapter": "...", "tells": "...", "seconds": 30, "idea": "...", "footage": [[0, 0]]}]}`, PLAN, true);
    const sequences = (plan.sequences as Record<string, unknown>[]).slice(0, 12).map((sequence, i) => ({
      cover: plan.cover === i + 1,
      chapter: String(sequence.chapter ?? '').trim(), tells: String(sequence.tells ?? '').trim(),
      seconds: Math.min(120, Math.max(8, Number(sequence.seconds) || 30)),
      idea: String(sequence.idea ?? '').slice(0, 1500),
      footage: (Array.isArray(sequence.footage) ? sequence.footage as unknown[] : []).flatMap(pair => {
        const [from, to] = [pair].flat().map(Number);
        return Number.isInteger(from) && Number.isInteger(to) && from! <= to! ? [[from!, to!] as const] : [];
      }),
    })).filter(sequence => sequence.idea && sequence.footage.length);
    if (!sequences.length) throw new Error('The director found no footage for its story.');
    cutting.plan = plan;
    const planned = sequences.reduce((sum, sequence) => sum + sequence.seconds, 0);
    if (planned > LONGEST) for (const sequence of sequences) sequence.seconds = Math.round(sequence.seconds * LONGEST / planned);
    const runs = (shots: unknown[]) => Math.round(reel(directed({ shots }, scene).film, lines).length);

    // All at once: one after another, the film took longer to cut than the scene to play.
    const steps = told.map(line => line.number);
    const outline = sequences.map((sequence, i) => `${i + 1}. ${sequence.chapter ? `"${sequence.chapter}" ` : ''}(${sequence.seconds} s) ${sequence.idea}`).join('\n');
    const made: unknown[] = [];
    let done = 0;
    progress(0.4, `Cutting its ${sequences.length} sequences`);
    const cuts = await Promise.all(sequences.map(async (sequence, i): Promise<unknown[]> => {
      const wanted = new Set<number>();
      for (const [from, to] of sequence.footage) {
        const first = steps.findIndex(step => step >= from), last = steps.findLastIndex(step => step <= to);
        for (let at = Math.max(0, first - AROUND); first >= 0 && at <= Math.min(steps.length - 1, last + AROUND); at++) wanted.add(at);
      }
      let footage = '', before = -1;
      for (const at of [...wanted].sort((a, b) => a - b)) {
        if (footage.length > PART) break;
        footage += `${before >= 0 && at > before + 1 ? '\n(…)' : ''}\n${told[at]!.text}`;
        before = at;
      }
      if (!footage) return [];
      const answer = await refined(by, `sequence ${i + 1}`, `${CRAFT}

${ABOUT_FOOTAGE}

${SHOTS}

${known}
The film is written. Its title: ${story.title}
Its story: ${story.story}
Its sequences, in the order the film shows them:
${outline}

Cut sequence ${i + 1} now, and only that one: its shots, from the footage below (the lines it asked for; "(…)" is where
lines are left out).${i ? '' : ' It opens the film: its first shots decide whether anyone stays.'}${i === sequences.length - 1 ? ' It ends the film: its last shot is what stays.' : ''}
${sequence.chapter ? `Its chapter card ("${sequence.chapter}": ${sequence.tells}) is put before your shots: make none yourself.` : 'It has no chapter card.'}
${sequence.cover ? 'The film\'s poster comes from this sequence: mark one of its takes with "cover": true.' : 'The film\'s poster comes from another sequence: mark no take as "cover".'}
It runs ${sequence.seconds} seconds, all its takes together. Every word the viewer has to read (a quote, your words on screen,
a speech bubble in a take that is no time-lapse) costs a third of a second, and takes are made longer for it: so
${sequence.seconds} seconds hold ${Math.round(sequence.seconds * 1.5)} words at the very most, and far fewer is better.
Answer with nothing but a JSON object: {"shots": [...]}

The footage:${footage}`, SHOTS_ANSWER, scene, cut => {
        const ran = Math.round(reel(cut, lines).length);
        return [...ran > sequence.seconds * OVER ? [`The sequence runs ${ran} seconds instead of ${sequence.seconds}: too long. Fewer quotes, shorter takes, shorter parts of them, more time-lapse.`] : [], ...paceHeld(cut)];
      });
      const shots = (answer.shots as Record<string, unknown>[]).filter(shot => shot?.shot !== 'card' || !shot.chapter);
      made[i] = { seconds: sequence.seconds, ran: runs(shots), shots };
      progress(0.4 + 0.3 * ++done / sequences.length, `Cutting its ${sequences.length} sequences`);
      if (!shots.length) return [];
      return [...(sequence.chapter ? [{ shot: 'card', text: sequence.chapter, sub: sequence.tells, chapter: true }] : []), ...shots];
    }));
    let film: { title?: unknown; story?: unknown; credits?: unknown; shots: unknown[] } = { title: story.title, story: story.story, credits: plan.credits, shots: cuts.flat() };
    cutting.sequences = made;
    let checked = directed(film, scene);
    if (!checked.film.shots.length) throw new Error('The director did not answer as asked.');
    // Beside the screening, which keeps to the lines the first cut shows.
    const reading = read(by, told.filter(line => checked.film.shots.some(shot => shot.shot === 'take' && line.number >= shot.from && line.number <= shot.to) && gistable(line.number, scene)).map(line => line.text));
    progress(0.7, 'Screening the film');
    try {
      const recut = await screening(by, checked.film, scene, script, notes => {
        cutting.screening = notes;
        progress(0.85, 'Cutting it again after the screening');
      });
      const second = { ...recut, credits: film.credits }, again = directed(second, scene);
      // A recut that lost its takes, or grew, is not the better film: the first cut stays.
      if (again.film.shots.length && reel(again.film, lines).length <= reel(checked.film, lines).length) {
        cutting.first = film;
        film = second;
        checked = again;
      } else cutting.refused = second;
    } catch (error) {
      cutting.screeningFailed = error instanceof Error ? error.message : String(error);
    }
    const gists = gisted(await reading, scene);
    return {
      film: credited(checked.film, scene.uses), gists,
      data: { ...cutting, film, changes: checked.changes, ...Object.keys(by.objected).length && { objected: by.objected }, calls: by.calls, runs: Math.round(reel(checked.film, lines).length) },
    };
  },
});
