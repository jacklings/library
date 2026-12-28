import { box, shape } from '@jacklings/looks';
import { DARK, bothSides } from './parts.ts';

const FACE = '#3a3433';

export const sheep = shape([
  box([9, 7, 12], [0, 8.5, -1]),
  box([5, 3, 3], [0, 11.5, 5]),
  box([4, 4.5, 4.5], [0, 9.5, 6.5], { colour: FACE }),
  box([2.5, 2.5, 2], [0, 6, -7.5]),
  ...bothSides(x => [
    box([2.5, 1.2, 1.5], [x * 3, 10.5, 6], { colour: FACE }),
    box([0.8, 0.8, 0.5], [x * 1.3, 10.4, 8.8], { colour: DARK }),
    box([1.6, 5, 1.6], [x * 2.6, 2.5, 3], { colour: FACE }),
    box([1.6, 5, 1.6], [x * 2.6, 2.5, -5], { colour: FACE }),
  ]),
]);
