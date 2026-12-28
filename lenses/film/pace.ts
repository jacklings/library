// The film's pace in numbers: how long its takes run, how its camera and its words change from one shot to the next.
// The director is held to a few of them while it cuts; the screening sees them all.

import { wordsShown, type Film, type Take } from '@jacklings/lens';

/** Seconds a take mostly runs, and runs at most. */
export const TYPICAL = [2, 4] as const, LONGEST_TAKE = 7;
/** Takes in a row filmed the same way, at most; different framings a sequence of SPREAD takes or more uses, at least. */
export const SAME_IN_A_ROW = 1, SPREAD = 5, FRAMINGS = 3;

/** How a take is filmed, as a viewer tells takes apart: split, or near, close or wide, from a view, with a move. */
export const framing = (take: Take): string => (take.split ? `split in ${take.split.length}`
  : [take.on === undefined ? (take.at ? 'on a place' : 'wide') : take.close ? 'close' : 'near', take.view, take.move && `moving ${take.move}`, take.whip && 'whip'].filter(Boolean).join(', '));

const round = (value: number) => Math.round(value * 10) / 10;

/** The longest runs of the same in a row: each with where it starts, as long as it is longer than `most`. */
function runs<T>(items: readonly T[], most: number): { at: number; of: T; long: number }[] {
  const found: { at: number; of: T; long: number }[] = [];
  for (let at = 0; at < items.length;) {
    let end = at + 1;
    while (end < items.length && items[end] === items[at]) end++;
    if (end - at > most) found.push({ at, of: items[at]!, long: end - at });
    at = end;
  }
  return found;
}

export interface Pace {
  shots: number; takes: number; average: number; longest: number; over: number[];
  framings: number; views: string[]; moves: string[]; effects: string[]; headlines: number; splits: number; whips: number;
  /** Takes in a row filmed the same way, by the number of the shot they start at. */
  sameFraming: { at: number; of: string; long: number }[];
  /** Words on screen in a row that come in the same way. */
  sameEffect: { at: number; of: string; long: number }[];
}

export function pace(film: Film): Pace {
  const placed = film.shots.map((shot, at) => ({ shot, at })), takes = placed.filter((one): one is { shot: Take; at: number } => one.shot.shot === 'take');
  const seconds = takes.map(one => one.shot.seconds), framed = takes.map(one => framing(one.shot)), cameras = takes.flatMap(one => one.shot.split ?? [one.shot]);
  const words = takes.flatMap(one => wordsShown(one.shot.words).map(shown => ({ at: one.at, ...shown })));
  const at = (found: { at: number; of: string; long: number }[], where: readonly number[]) => found.map(one => ({ ...one, at: where[one.at]! }));
  return {
    shots: film.shots.length, takes: takes.length, average: round(seconds.reduce((sum, one) => sum + one, 0) / (seconds.length || 1)), longest: round(Math.max(0, ...seconds)),
    over: takes.filter(one => one.shot.seconds > LONGEST_TAKE).map(one => one.at),
    framings: new Set(framed).size, views: [...new Set(cameras.flatMap(one => one.view ?? []))], moves: [...new Set(cameras.flatMap(one => one.move ?? []))],
    effects: [...new Set(words.map(one => one.effect))], headlines: words.filter(one => one.of.role === 'headline').length,
    splits: takes.filter(one => one.shot.split).length, whips: takes.filter(one => one.shot.whip).length,
    sameFraming: at(runs(framed, SAME_IN_A_ROW), takes.map(one => one.at)),
    sameEffect: at(runs(words.map(one => one.effect), 2), words.map(one => one.at)),
  };
}

/** The pace of a film said as facts, for its screening. */
export function paceSaid(film: Film): string {
  const p = pace(film);
  return `The film's pace, counted (shot numbers count from 0):
- ${p.shots} shots, ${p.takes} of them takes. Takes run ${p.average} s on average, the longest ${p.longest} s; ${p.over.length ? `over ${LONGEST_TAKE} s: shots ${p.over.join(', ')}` : `none over ${LONGEST_TAKE} s`}. (Takes mostly run ${TYPICAL[0]} to ${TYPICAL[1]} s.)
- ${p.framings} different framings. Views used: ${p.views.join(', ') || 'none'}. Moves used: ${p.moves.join(', ') || 'none'}. ${p.splits} split takes, ${p.whips} whips.
- Takes in a row filmed the same way: ${p.sameFraming.map(one => `${one.long} from shot ${one.at} (${one.of})`).join('; ') || 'none'}.
- Words on screen: effects used ${p.effects.join(', ') || 'none'}; ${p.headlines} headlines; three or more in a row that come in the same way: ${p.sameEffect.map(one => `${one.long} ${one.of} from shot ${one.at}`).join('; ') || 'none'}.`;
}

/** What the director of a cut hears of its pace, to mend it itself. */
export function paceHeld(film: Film): string[] {
  const p = pace(film), said: string[] = [];
  if (p.over.length) said.push(`Shots ${p.over.join(', ')} run longer than ${LONGEST_TAKE} seconds. Takes mostly run ${TYPICAL[0]} to ${TYPICAL[1]} s: cut a long one into two takes filmed differently, cut on the action, or time-lapse it. Fewer words over it make it shorter too.`);
  if (p.sameFraming.length) said.push(`Takes in a row are filmed the same way: ${p.sameFraming.map(one => `${one.long} from shot ${one.at} (${one.of})`).join('; ')}. Change the framing from one take to the next: near, close or wide, another view, a move.`);
  if (p.takes >= SPREAD && p.framings < FRAMINGS) said.push(`Its ${p.takes} takes use only ${p.framings} framings: use at least ${FRAMINGS}.`);
  return said;
}
