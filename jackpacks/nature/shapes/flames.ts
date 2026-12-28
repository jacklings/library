import { box, shape } from '@jacklings/looks';
import { FLAME, smoke } from './parts.ts';

export const flames = shape([
  box([12, 8, 12], [0, -4, 0], { glows: true }),
  box([9, 9, 9], [1, 3.5, -1], { light: 0.25, glows: true }),
  box([4, 6, 4], [-1.5, 10, 1.5], { colour: FLAME, glows: true }),
], { gives: [smoke(12)] });
