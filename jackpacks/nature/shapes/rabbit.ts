import { box, shape } from '@jacklings/looks';
import { DARK, bothSides } from './parts.ts';

const PINK = '#e9a3a3';
const HOPS = 0.28 * 16;

export const rabbit = shape([
  box([6, 5, 8], [0, 3.5, -1]),
  box([5, 4.5, 4.5], [0, 6.25, 3.75]),
  box([3, 2, 1], [0, 5.5, 6.5], { light: 0.6 }),
  box([1, 0.8, 0.6], [0, 6.4, 6.9], { colour: PINK }),
  box([2, 2, 1.5], [0, 4, -5.75], { light: 0.6 }),
  ...bothSides(x => [
    box([1.5, 6, 1], [x * 2, 11, 2.5]),
    box([0.8, 4.8, 0.3], [x * 2, 11.4, 3.1], { colour: PINK }),
    box([1, 1, 0.6], [x * 2, 7, 5.8], { colour: DARK }),
    box([2, 4, 5], [x * 3, 2, -2.5]),
    box([2, 1, 3], [x * 3, 0.5, 1.5], { light: 0.6 }),
    box([1.5, 1, 1.5], [x * 1.25, 0.5, 3.75], { light: 0.6 }),
  ]),
], { walks: { hops: HOPS } });
