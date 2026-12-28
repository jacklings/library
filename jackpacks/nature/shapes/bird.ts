import { box, shape, type Motion } from '@jacklings/looks';
import { DARK, bothSides } from './parts.ts';

const BEAK = '#e89a2c';
/** How high a bird flies up while its stage says it is `flying`. */
const FLIES = 1.4 * 16;

const flaps = (joint: string, by: number): Motion =>
  ({ joint, does: 'turns', axis: 'z', by: by * 0.9 * 180 / Math.PI, as: 'wave', every: Math.PI / 15, when: { away: 'body' } });

export const bird = shape([
  box([4, 4, 5.5], [0, 3.5, 0], { joint: 'body' }),
  box([3, 2.5, 4], [0, 2.6, 0.6], { joint: 'body', light: 0.6 }),
  box([3.5, 3.5, 3.5], [0, 6.2, 2.2], { joint: 'body' }),
  box([1, 1, 1.6], [0, 6, 4.4], { joint: 'body', colour: BEAK }),
  box([3, 0.6, 3.5], [0, 4.2, -4], { joint: 'body' }),
  ...bothSides(x => [
    box([0.6, 0.8, 0.8], [x * 1.75, 6.8, 3], { joint: 'body', colour: DARK }),
    box([0.5, 1.5, 0.5], [x * 1, 0.75, 0], { joint: 'body', colour: BEAK }),
    box([0.6, 3, 4.5], [x * 0.3, -1.5, -0.5], { joint: x > 0 ? 'wingL' : 'wingR' }),
  ]),
], {
  joints: { body: { at: [0, 0, 0] }, wingL: { at: [2, 5, 0], on: 'body' }, wingR: { at: [-2, 5, 0], on: 'body' } },
  motions: [
    { joint: 'body', does: 'shifts', axis: 'y', by: FLIES, as: 'held', when: { is: 'flying' } },
    flaps('wingL', 1),
    flaps('wingR', -1),
  ],
});
