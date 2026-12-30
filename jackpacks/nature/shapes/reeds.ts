import { box, shape } from '@jacklings/looks';
import { DARK_WOOD } from './parts.ts';

/** How deep they reach: under the ground, or to the water, which is lower than its block. */
const DEEP = -13;
const STALKS = [[-4, -3, 19], [-1, 1.5, 23], [2.5, -4, 17], [4.5, 1, 21], [-4.5, 4, 16], [1.5, 5, 18.5]] as const;
const BLADES = [[-5.5, 0, 12], [-2, -5, 15], [1, -1.5, 13], [5.5, -2.5, 11], [3.5, 4, 14], [-1.5, 5.5, 11]] as const;

export const reeds = shape([
  ...STALKS.flatMap(([x, z, high]) => [
    box([0.7, high + 5, 0.7], [x, DEEP + (high + 5) / 2, z]),
    box([1.8, 5, 1.8], [x, -8 + high, z], { colour: DARK_WOOD, round: 0.8 }),
    box([0.4, 2, 0.4], [x, -8 + high + 3.2, z], { light: 0.2 }),
  ]),
  ...BLADES.map(([x, z, high], at) => box([1.3, high + 5, 0.5], [x, DEEP + (high + 5) / 2, z], { light: -0.2 + (at % 3) * 0.12 })),
]);
