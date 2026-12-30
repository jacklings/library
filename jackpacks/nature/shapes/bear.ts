import { box, shape } from '@jacklings/looks';
import { DARK, bothSides } from './parts.ts';

export const bear = shape([
  box([12, 11, 17], [0, 11.5, -2], { round: 2.4 }),
  box([10, 4, 7], [0, 17, 2.5], { round: 1.6 }),
  box([8, 7.5, 7], [0, 16.5, 9.5], { round: 1.6 }),
  box([4, 3.4, 3.5], [0, 14.8, 14], { light: 0.4 }),
  box([1.8, 1.2, 0.8], [0, 16, 15.7], { colour: DARK }),
  box([3, 3, 2], [0, 14, -11]),
  ...bothSides(x => [
    box([2.8, 2.8, 1.6], [x * 3.1, 20.6, 8.6], { round: 0.8 }),
    box([1.6, 1.6, 0.5], [x * 3.1, 20.5, 9.4], { light: 0.4 }),
    box([1, 1, 0.5], [x * 1.9, 17.9, 13], { colour: DARK }),
    box([4.4, 8, 4.6], [x * 3.6, 4, 3.8], { light: -0.12 }),
    box([4.4, 8, 4.6], [x * 3.6, 4, -7.4], { light: -0.12 }),
    box([4.2, 1.8, 2], [x * 3.6, 0.9, 6.4], { light: -0.3 }),
    box([4.2, 1.8, 2], [x * 3.6, 0.9, -4.8], { light: -0.3 }),
  ]),
]);
