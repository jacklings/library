// The clock that stands for all to see: it shows viewers the time of a phase, and tells it to who looks at it closely.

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

const timeLeft = (stage: Stage): string | undefined => (stage.left === null ? undefined : `It shows how much time is left: ${timeSaid(Math.round(stage.left))}.`);

export const standingClock = trait.thing('clock', 'A clock on a post that shows the time left; options: phase, the one whose time it shows (play), format, how it shows it (m:s), and reads, what it tells who looks at it closely (the time left).',
  ({ phase = 'play', format = 'm:s', reads = timeLeft }: Clock = {}) => ({
    what: BLOCK, called: 'clock', fixed: true, soft: true, look: { shape: clockFace(), colour: '#39424d', clock: { phase, format } },
    seen: (stage, { close }) => (close ? reads(stage) : undefined),
    on: { take: 'The clock is fixed to the ground.' },
  }));
