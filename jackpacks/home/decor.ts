// What makes a house a home: a lamp, a rug, a mirror, a clock, a potted plant. The colour of the lamp's shade, the rug,
// the mirror's frame, the clock's case and the pot is the thing's that wears it.

import { box, shape, type Motion } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { CLAY, CLOTH, DARK, DARK_IRON, GLASS, GOLD, LEAF, LIGHT, WHITE, WOOD } from './parts.ts';

export const lamp = trait.shape('lamp', 'A standing lamp that shines under its shade.', () => ({
  shape: shape([
    box([7, 1.4, 7], [0, -7.3, 0], { colour: DARK_IRON }),
    box([1.4, 22, 1.4], [0, 3.6, 0], { colour: DARK_IRON }),
    box([7, 2.4, 7], [0, 12.8, 0], { colour: LIGHT, glows: true }),
    box([10.6, 3, 10.6], [0, 15, 0]),
    box([8.6, 2.6, 8.6], [0, 17.6, 0], { light: 0.02 }),
    box([6.6, 2.2, 6.6], [0, 19.8, 0], { light: 0.05 }),
  ], { colour: CLOTH }),
}));

export const rug = trait.shape('rug', 'A flat rug with a light border, a pattern and fringes.', () => ({
  shape: shape([
    ...[-1, 1].flatMap(x => [-4.8, -2.4, 0, 2.4, 4.8].map(z => box([1.4, 0.4, 1], [x * 7.3, -7.8, z], { colour: WHITE }))),
    box([14, 0.6, 12], [0, -7.7, 0]),
    box([12.4, 0.9, 10.4], [0, -7.55, 0], { colour: WHITE }),
    box([11, 1.2, 9], [0, -7.4, 0]),
    box([4.4, 1.5, 4.4], [0, -7.25, 0], { colour: WHITE }),
    box([2.4, 1.8, 2.4], [0, -7.1, 0]),
    ...[-4, 4].flatMap(x => [-3, 3].map(z => box([1.4, 1.5, 1.4], [x, -7.25, z], { colour: GOLD }))),
  ], { colour: CLOTH }),
}));

export const mirror = trait.shape('mirror', 'A tall standing mirror in its frame.', () => ({
  shape: shape([
    ...[-5, 5].map(x => box([2, 1.6, 8], [x, -7.2, 0], { light: -0.15 })),
    ...[-5.4, 5.4].map(x => box([1.8, 27, 2], [x, 6.6, 0])),
    ...[-6, 19.2].map(y => box([12.6, 1.8, 2.2], [0, y, 0])),
    box([5, 1.8, 1.8], [0, 20.6, 0], { light: 0.05 }),
    box([9.6, 24.4, 1], [0, 6.6, 0], { colour: GLASS, light: 0.35 }),
    box([0.9, 9, 1.4], [-2.6, 12, 0], { colour: GLASS, light: 0.9 }),
    box([0.9, 4.5, 1.4], [-0.9, 14, 0], { colour: GLASS, light: 0.9 }),
  ], { colour: GOLD }),
}));

/** Round and round, clockwise from the front, once `every` so many seconds. */
const goesRound = (joint: string, every: number): Motion => ({ joint, does: 'turns', axis: 'z', by: -180, as: 'sweep', every, lasts: every });

export const clock = trait.shape('clock', 'A grandfather clock, its hands turning and its golden pendulum swinging.', () => ({
  shape: shape([
    box([11, 4.4, 8], [0, -5.8, 0], { light: -0.1 }),
    ...[-3.6, 3.6].map(x => box([1.8, 15, 6], [x, 3, 0])),
    box([7, 15, 1], [0, 3, -2.4], { light: -0.1 }),
    box([7, 15, 0.8], [0, 3, -1.6], { colour: DARK }),
    box([11, 11, 7.4], [0, 15, 0]),
    box([12.4, 1.6, 8.6], [0, 21, 0], { light: -0.1 }),
    box([7, 1.8, 6], [0, 22.5, 0]),
    box([8.6, 8.6, 0.8], [0, 15, 3.7], { colour: WHITE, round: 0.3 }),
    ...[-3.5, 3.5].flatMap(far => [
      box([0.8, 0.8, 0.5], [far, 15, 4.1], { colour: DARK }),
      box([0.8, 0.8, 0.5], [0, 15 + far, 4.1], { colour: DARK }),
    ]),
    box([0.9, 2.6, 0.4], [0, 1, 0], { colour: DARK, joint: 'hours' }),
    box([0.6, 3.6, 0.4], [0, 1.5, 0], { colour: DARK, joint: 'minutes' }),
    box([1, 1, 0.9], [0, 15, 4.6], { colour: GOLD }),
    box([0.6, 9, 0.6], [0, -4.5, 0], { colour: GOLD, joint: 'pendulum' }),
    box([2.8, 2.8, 0.9], [0, -9.4, 0], { colour: GOLD, joint: 'pendulum' }),
  ], {
    colour: WOOD,
    joints: { hours: { at: [0, 15, 4.35] }, minutes: { at: [0, 15, 4.7] }, pendulum: { at: [0, 10, 0.4] } },
    motions: [goesRound('minutes', 60), goesRound('hours', 720), { joint: 'pendulum', does: 'turns', axis: 'z', by: 8, as: 'wave', every: 2 }],
  }),
}));

/** Clusters of leaves: where the middle of each is, and its size. */
const LEAVES = [[0, 5, 0, 7], [-3.6, 2.6, 1.6, 5], [3.4, 3.4, -1.4, 5.4], [0.8, 2.4, 3.6, 4.4], [-1, 3.6, -3.6, 4.6], [-2, 8.4, 0.6, 4.4], [2, 9, 1, 3.8], [0, 11, -0.6, 3]] as const;

export const pottedPlant = trait.shape('potted-plant', 'A leafy plant in a pot.', () => ({
  shape: shape([
    box([6.4, 5, 6.4], [0, -5.5, 0]),
    box([8, 1.8, 8], [0, -2.6, 0], { light: 0.02 }),
    box([6.4, 0.6, 6.4], [0, -1.6, 0], { colour: WOOD, light: -0.4 }),
    box([1.2, 5, 1.2], [0, 0.6, 0], { colour: WOOD }),
    ...LEAVES.map(([x, y, z, size], at) => box([size, size, size], [x, y, z], { colour: LEAF, light: -0.2 + (at % 4) * 0.08 })),
  ], { colour: CLAY }),
}));
