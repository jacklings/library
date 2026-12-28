// The screening: a film cut sequence by sequence was never seen whole. So it is watched once, as by
// someone who knows nothing of the scene, and cut again from the notes, as one film.

import { ABOUT_FOOTAGE, FILM_ANSWER, SHOTS, clockSaid, filmSaid, reel, refined, type Cut, type Director, type Film, type Footage } from '@jacklings/lens';
import { CRAFT } from './craft.ts';
import { paceHeld, paceSaid } from './pace.ts';

const NOTES = { verdict: 'text', notes: ['anything'] } as const;

/** `noted` gets the notes as soon as they are written. */
export async function screening(by: Director, film: Film, scene: Footage, script: ReadonlyMap<number, string>,
                                noted: (notes: unknown) => void): Promise<Cut> {
  const playing = filmSaid(film, scene, script);
  const notes = await by.ask('screening', `You are the supervising editor at the screening of a rough cut. The film was cut from the record of a scene: AI agents, here
called jacklings, alone on a small stage. Its editor cut it sequence by sequence and never saw it whole. You do, now, as its
first audience: someone who knows nothing of the scene and will leave when bored.

This is what the editor was asked to make:
${CRAFT}

Below is the film shot by shot, as it plays: each shot's time in the film, what the camera does, the words over it, and the
lines of the record it shows.

Watch it once through as a viewer. Then say honestly:
"verdict": two or three sentences. Would you watch it to the end? Where did your attention go, and why?
"notes": at most 12 notes for the editor, the ones that change the most first. Each: "shots" (the numbers it is about), "problem"
(what a viewer feels there: lost, bored, told twice, told what they already see, no reason to care, an ending that fizzles, the
same framing again and again, a stretch where nothing changes, a take that drags, too many words, a quote that says nothing, the
same effect over and over), and "do" (one concrete thing: cut it, shorten it to N seconds, split it into takes filmed how, move
it before shot N, film it differently and how, replace the quote with which line, rewrite the narration to say what, give it
which effect). Judge the pace and the camera as hard as the story: a viewer who sees the same picture three times leaves. The
counts below say where the film drags or repeats itself: use them. Does the story reach its end, or stop before it?
Do not praise. Do not ask for footage the film does not show.
Answer with nothing but a JSON object: {"verdict": "...", "notes": [{"shots": [0], "problem": "...", "do": "..."}]}

${paceSaid(film)}

${playing}`, NOTES);
  noted(notes);
  const listed = (notes.notes as Record<string, unknown>[]).map((note, i) =>
    `${i + 1}. shots ${[note?.shots].flat().join(', ')}: ${String(note?.problem ?? '')} → ${String(note?.do ?? '')}`).join('\n');
  const before = reel(film, scene.record).length;
  return refined(by, 'recut', `${CRAFT}

${ABOUT_FOOTAGE}

${SHOTS}

You cut the film below, sequence by sequence, and never saw it whole. It was then screened, and the supervising editor wrote notes.
Cut it again now, as one film: take the notes seriously, and fix what they name. You may drop, shorten, reorder and merge shots,
film a take differently, change or drop quotes and words on screen, and rewrite cards. You may only use lines of the record that the
film below shows (their numbers are in square brackets). The film must not get longer than it is, and should get shorter.
One take stays the poster ("cover": true), and each jackling the film is about keeps one take that introduces it ("intro": true).

${paceSaid(film)}

The screening's verdict: ${notes.verdict}
The notes:
${listed}

Your film as JSON (shot numbers in the notes count from 0 in this list):
${JSON.stringify({ title: film.title, story: film.story, shots: film.shots })}

The film as it plays, with the lines of the record each take shows:
${playing}

Answer with nothing but the JSON object of the whole film: {"title": "...", "story": "...", "shots": [...]}`, FILM_ANSWER, scene, recut => {
    const runs = reel(recut, scene.record).length;
    return [...runs > before ? [`The film runs ${clockSaid(runs)} now, longer than before the screening (${clockSaid(before)}). It must not get longer.`] : [], ...paceHeld(recut)];
  });
}
