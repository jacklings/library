import { box, shape } from '@jacklings/looks';
import { FLAME, PINK } from './parts.ts';

/** Where the water is under it, which is lower than its block. */
const WATER = -12.8;
const PADS = [[-2.5, -2, 8], [4.5, 3.5, 5.5], [-4, 5, 4.5]] as const;

export const waterLily = shape([
  ...PADS.flatMap(([x, z, wide], at) => [
    box([wide, 0.6, wide * 0.65], [x, WATER + 0.4, z], { light: -at * 0.1 }),
    box([wide * 0.65, 0.64, wide], [x, WATER + 0.4, z], { light: -at * 0.1 }),
  ]),
  box([4.6, 1, 2], [-2.5, WATER + 1.2, -2], { colour: PINK }),
  box([2, 1.06, 4.6], [-2.5, WATER + 1.2, -2], { colour: PINK }),
  box([3, 1.6, 3], [-2.5, WATER + 1.7, -2], { colour: PINK, light: 0.4 }),
  box([1.4, 1, 1.4], [-2.5, WATER + 2.6, -2], { colour: FLAME }),
]);
