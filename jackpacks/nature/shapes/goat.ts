import { box, shape } from '@jacklings/looks';
import { DARK, HORN, bothSides } from './parts.ts';

export const goat = shape([
  box([6.5, 6.5, 11.5], [0, 8.8, -1]),
  box([3.5, 5.5, 3.5], [0, 12.8, 5]),
  box([3.8, 4, 4.5], [0, 16, 6.5]),
  box([3, 2.8, 3], [0, 15.2, 9.6], { light: 0.4 }),
  box([1.4, 3.5, 1.4], [0, 12.4, 9.8], { light: -0.3 }),
  box([2, 3, 1.4], [0, 12.4, -6.6], { light: -0.15 }),
  ...bothSides(x => [
    box([1.3, 3, 1.5], [x * 1.1, 19.2, 6.6], { colour: HORN }),
    box([1.2, 1.4, 3], [x * 1.3, 20.8, 5], { colour: HORN }),
    box([1, 2, 1.2], [x * 1.5, 19.8, 3], { colour: HORN }),
    box([2.6, 1.1, 1.6], [x * 2.9, 16.4, 5.4], { light: -0.15 }),
    box([0.6, 0.9, 0.9], [x * 1.8, 16.8, 7.6], { colour: DARK }),
    box([1.6, 6, 1.6], [x * 2, 3, 3.2]),
    box([1.6, 6, 1.6], [x * 2, 3, -5.2]),
    box([1.9, 1.4, 1.9], [x * 2, 0.7, 3.2], { colour: DARK }),
    box([1.9, 1.4, 1.9], [x * 2, 0.7, -5.2], { colour: DARK }),
  ]),
]);
