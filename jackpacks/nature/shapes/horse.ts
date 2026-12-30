import { box, shape } from '@jacklings/looks';
import { DARK, bothSides } from './parts.ts';

const MANE = '#3a2a22';

export const horse = shape([
  box([7, 7, 16], [0, 12.5, -1]),
  box([4.8, 7, 6], [0, 16, 6]),
  box([4, 5.5, 5], [0, 19.5, 8]),
  box([4.2, 4.6, 5], [0, 21.5, 10]),
  box([3.4, 3.6, 5.5], [0, 20.3, 14]),
  box([3.6, 3, 1.8], [0, 19.8, 16.4], { light: -0.35 }),
  box([1.5, 6, 2.4], [0, 17.8, 3.4], { colour: MANE }),
  box([1.5, 5.5, 2.4], [0, 21.5, 5.8], { colour: MANE }),
  box([1.6, 1.6, 4], [0, 23.9, 8.6], { colour: MANE }),
  box([2, 2, 2.5], [0, 15, -9.8], { colour: MANE }),
  box([2.6, 9, 2.2], [0, 10.5, -11.2], { colour: MANE }),
  ...bothSides(x => [
    box([1.2, 2, 1], [x * 1.5, 24.4, 8.8]),
    box([0.6, 1, 1], [x * 2, 22.4, 10.8], { colour: DARK }),
    box([0.5, 0.7, 0.7], [x * 1.7, 20.2, 16.6], { colour: DARK }),
    box([2.2, 9.5, 2.2], [x * 2.3, 4.75, 5]),
    box([2.2, 9.5, 2.2], [x * 2.3, 4.75, -7]),
    box([2.5, 1.8, 2.5], [x * 2.3, 0.9, 5], { colour: DARK }),
    box([2.5, 1.8, 2.5], [x * 2.3, 0.9, -7], { colour: DARK }),
  ]),
]);
