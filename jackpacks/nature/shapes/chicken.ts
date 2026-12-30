import { box, shape } from '@jacklings/looks';
import { BEAK, DARK, bothSides } from './parts.ts';

const COMB = '#d5352f';

export const chicken = shape([
  box([4.6, 4.2, 6], [0, 4.6, -0.3]),
  box([3.4, 3, 2], [0, 5, 2.8], { light: 0.3 }),
  box([2.6, 5, 2.6], [0, 8.2, 2.4]),
  box([1.2, 1, 1.8], [0, 9.2, 4.4], { colour: BEAK }),
  box([0.9, 1.5, 1.5], [0, 7.9, 4], { colour: COMB }),
  box([0.7, 1.4, 2.6], [0, 11.2, 2.4], { colour: COMB }),
  box([0.7, 1, 0.9], [0, 12, 2.9], { colour: COMB }),
  box([2.6, 3.5, 1.6], [0, 7.4, -3.4], { light: -0.12 }),
  box([1.8, 3, 1.4], [0, 9.2, -4.5], { light: -0.3 }),
  ...bothSides(x => [
    box([0.8, 2.8, 4], [x * 2.5, 5, -0.6], { light: -0.12 }),
    box([0.5, 0.8, 0.8], [x * 1.2, 9.6, 3], { colour: DARK }),
    box([0.6, 3, 0.6], [x * 1.2, 1.5, 0], { colour: BEAK }),
    box([1.5, 0.5, 2.2], [x * 1.2, 0.25, 0.6], { colour: BEAK }),
  ]),
]);
