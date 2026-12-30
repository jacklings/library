import { box, shape } from '@jacklings/looks';
import { WOOD } from './parts.ts';

/** How wide each tier of branches is, from the lowest up, and how high. */
const TIERS = [20, 17, 13.5, 10, 6.5], HIGH = 7;

export const fir = shape([
  box([4, 8, 4], [0, -4, 0], { colour: WOOD }),
  ...TIERS.flatMap((wide, tier) => [
    box([wide, 3, wide], [0, -3 + tier * HIGH, 0], { light: tier * 0.05 - 0.3 }),
    box([wide * 0.75, 3, wide * 0.75], [0, -0.5 + tier * HIGH, 0], { light: tier * 0.05 - 0.25 }),
    box([wide * 0.45, 3, wide * 0.45], [0, 2 + tier * HIGH, 0], { light: tier * 0.05 - 0.2 }),
  ]),
  box([1.6, 4, 1.6], [0, 33, 0]),
]);
