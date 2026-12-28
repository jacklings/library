import { box, shape } from '@jacklings/looks';
import { DARK, bothSides } from './parts.ts';

export const fox = shape([
  box([5, 5, 10], [0, 6.5, -1]),
  box([3.5, 3, 4], [0, 5.5, 3], { light: 0.6 }),
  box([5, 4.5, 5], [0, 9.5, 5]),
  box([2.6, 2, 3], [0, 8.4, 8.5], { light: 0.6 }),
  box([0.8, 0.8, 0.6], [0, 9.2, 10.1], { colour: DARK }),
  box([2.5, 2.5, 7], [0, 7, -9]),
  box([2.6, 2.6, 2], [0, 7, -13], { light: 0.6 }),
  ...bothSides(x => [
    box([1.5, 2.5, 1], [x * 1.6, 12.8, 4.5]),
    box([1.5, 0.8, 1.05], [x * 1.6, 13.7, 4.5], { colour: DARK }),
    box([0.8, 0.8, 0.5], [x * 1.4, 10.4, 7.4], { colour: DARK }),
    box([1.4, 4.5, 1.4], [x * 1.6, 2.25, 2.5], { colour: DARK }),
    box([1.4, 4.5, 1.4], [x * 1.6, 2.25, -4.5], { colour: DARK }),
  ]),
]);
