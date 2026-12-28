import { box, shape } from '@jacklings/looks';
import { DARK_WOOD } from './parts.ts';

export const sprout = shape([
  box([1.5, 7, 1.5], [0, -4.5, 0], { colour: DARK_WOOD }),
  box([6, 4, 6], [0, 1, 0]),
  box([4, 3, 4], [1, 4.5, -1], { light: 0.15 }),
]);
