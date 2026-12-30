// The clocks that stand for all to see, a clock on a post and an hourglass: each shows viewers the time a phase has left, and tells it to who looks at it closely.

import { box, shape, type ClockFormat } from '@jacklings/looks';
import { BLOCK, timeSaid, trait, type Stage } from '@jacklings/stage';

const IRON = '#3d4249';

export const clockFace = trait.shape('clock-face', 'A clock face on a post.', () => ({
  shape: shape([
    box([6, 1.5, 6], [0, -7.25, 0], { colour: IRON }),
    box([2, 12, 2], [0, -1, 0], { colour: IRON }),
    box([15, 8, 4], [0, 9, 0], { shows: 'clock' }),
  ]),
}));

/** `phase`: whose time it shows viewers. `reads`: what it tells who looks at it closely; without it, the time that is left. */
export interface Clock { phase?: string; format?: ClockFormat; reads?: (stage: Stage) => string | undefined }

const timeLeft = (phase: string) => (stage: Stage): string | undefined => (stage.left === null || stage.phaseNow !== phase ? undefined : `It shows how much time is left: ${timeSaid(Math.round(stage.left))}.`);

export const standingClock = trait.thing('clock', 'A clock on a post that shows the time left; options: phase, the one whose time it shows (play), format, how it shows it (m:s), and reads, what it tells who looks at it closely (the time left).',
  ({ phase = 'play', format = 'm:s', reads = timeLeft(phase) }: Clock = {}) => ({
    what: BLOCK, called: 'clock', fixed: true, soft: true, look: { shape: clockFace(), colour: '#39424d', clock: { phase, format } },
    seen: (stage, { close }) => (close ? reads(stage) : undefined),
    on: { take: 'The clock is fixed to the ground.' },
  }));

/** The sand falls in so many parts; every so many seconds it is seen how much is left. */
const PARTS = 8, SEEN = 2;
const SAND = '#e3b95b', WOODEN = '#6b4a2e', THIN = 0.8;
const wide = (part: number): number => 1.5 + part * 0.85;

export const hourglassShape = trait.shape('hourglass', 'An hourglass under a block that shows its time in digits on all four sides: as much sand is above as the thing\'s fact "sand" says, from 8 to 0, and below as "fallen" says; it runs while "runs" is set.', () => ({
  shape: shape([
    box([16, 8, 16], [0, 14.2, 0], { shows: 'clock' }),
    box([16, 3, 16], [0, -6.5, 0]),
    box([12, 1.2, 12], [0, -4.4, 0], { colour: WOODEN }),
    ...[-5, 5].flatMap(x => [-5, 5].map(z => box([1.2, 14, 1.2], [x, 3.2, z], { colour: WOODEN }))),
    ...Array.from({ length: PARTS }, (_, at) => at + 1).flatMap(part => [
      box([wide(part), THIN, wide(part)], [0, 3.2 + part * THIN, 0], { colour: SAND, round: 0.1, when: { is: 'sand', least: part } }),
      box([wide(PARTS + 1 - part), THIN, wide(PARTS + 1 - part)], [0, part * THIN - 4.2, 0], { colour: SAND, round: 0.1, when: { is: 'fallen', least: part } }),
    ]),
    box([0.6, 7.6, 0.6], [0, 0, 0], { colour: SAND, round: 0.1, when: { is: 'runs' } }),
  ]),
}));

export const hourglass = trait.thing('hourglass', 'An hourglass whose sand runs out with the time of a phase, and stands still while that phase waits; options: phase, the one whose time it shows (play), format, how its digits show it (m:s), and reads, what it tells who looks at it closely (the time left).',
  ({ phase = 'play', format = 'm:s', reads = timeLeft(phase) }: Clock = {}) => ({
    what: BLOCK, called: 'hourglass', fixed: true, soft: true, look: { shape: hourglassShape(), colour: '#39424d', clock: { phase, format } },
    seen: (stage, { close }) => (close ? reads(stage) : undefined),
    on: {
      take: 'The hourglass is fixed to the ground.',
      appears(stage, { thing }) {
        let full = 0, before = 0;
        const shown = (sand: number, runs: boolean) => thing.set({ sand, fallen: PARTS - sand, runs });
        shown(PARTS, false);
        thing.every(SEEN, () => {
          const { left } = stage;
          if (stage.phaseNow !== phase || left === null) return void thing.set({ runs: false });
          if (left > before) full = left;
          before = left;
          const sand = Math.max(0, Math.ceil((left - SEEN) / full * PARTS));
          shown(sand, sand > 0);
        });
      },
    },
  }));
