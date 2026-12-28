import { box, shape } from '@jacklings/looks';
import { DARK, bothSides } from './parts.ts';

/** A fish leaps out of the water every so many seconds, for so long, so high, its nose from this far up to this far down. */
const LEAPS = { every: 5, lasts: 0.7 }, HIGH = 0.6 * 16, TIPS = 0.8 * 180 / Math.PI;
/** How high a fish's middle is when it does not leap. */
const SWIMS = 2.5;

export const fish = shape([
  box([2.5, 4, 8], [0, 0, 0], { joint: 'body' }),
  box([2.2, 1.5, 6], [0, -1.5, 0.5], { joint: 'body', light: 0.6 }),
  box([0.6, 4.5, 2.5], [0, 0, -5], { joint: 'body' }),
  box([0.5, 1.5, 3], [0, 2.6, -0.5], { joint: 'body' }),
  ...bothSides(x => [box([0.4, 0.8, 0.8], [x * 1.3, 0.8, 2.8], { joint: 'body', colour: DARK })]),
], {
  joints: { body: { at: [0, SWIMS, 0] } },
  motions: [
    { joint: 'body', does: 'shifts', axis: 'y', by: HIGH, as: 'leap', ...LEAPS },
    { joint: 'body', does: 'turns', axis: 'x', by: TIPS, as: 'sweep', ...LEAPS },
  ],
});
