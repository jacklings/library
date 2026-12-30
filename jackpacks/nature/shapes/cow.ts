import { box, shape } from '@jacklings/looks';
import { DARK, HORN, PINK, bothSides } from './parts.ts';

const PATCH = '#3b2f2a';

export const cow = shape([
  box([9, 8.5, 16], [0, 11.5, -1.5]),
  box([3, 6, 6], [3.3, 13.2, -4.5], { colour: PATCH }),
  box([2, 4, 4], [3.8, 10.5, 2.5], { colour: PATCH }),
  box([3.4, 5, 7], [-3.1, 13.7, 1], { colour: PATCH }),
  box([2, 4, 3.5], [-3.8, 10.5, -6], { colour: PATCH }),
  box([4.5, 5, 3], [0, 13.5, 7]),
  box([5.4, 5.6, 5.5], [0, 16, 10]),
  box([1.8, 3, 0.5], [0, 16.6, 12.7], { light: 0.6 }),
  box([4.4, 3, 2.4], [0, 14.4, 13.2], { colour: PINK }),
  box([4, 2.4, 4], [0, 6.6, -5], { colour: PINK }),
  box([0.9, 8, 0.9], [0, 10.6, -9.7]),
  box([1.6, 2.4, 1.6], [0, 6.4, -9.7], { colour: PATCH }),
  ...bothSides(x => [
    box([2.2, 1.2, 1.2], [x * 3, 19, 9.6], { colour: HORN }),
    box([1, 2.2, 1], [x * 4, 20.2, 9.6], { colour: HORN }),
    box([2.6, 1.4, 1], [x * 3.7, 17, 8.8], { colour: PATCH }),
    box([0.6, 1, 1], [x * 2.6, 17, 11.4], { colour: DARK }),
    box([0.7, 0.8, 0.4], [x * 1.2, 14.8, 14.3], { colour: DARK }),
    box([2.4, 8, 2.4], [x * 3, 4, 4]),
    box([2.4, 8, 2.4], [x * 3, 4, -7.5]),
    box([2.7, 1.6, 2.7], [x * 3, 0.8, 4], { colour: DARK }),
    box([2.7, 1.6, 2.7], [x * 3, 0.8, -7.5], { colour: DARK }),
  ]),
]);
