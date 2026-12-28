import { box, shape } from '@jacklings/looks';
import { WOOD } from './parts.ts';

const LEAF = '#4f9a3a';

export const apple = shape([
  box([5, 4.5, 5], [0, 0, 0], { round: 1.6 }),
  box([0.6, 1.6, 0.6], [0, 2.8, 0], { colour: WOOD }),
  box([1.6, 0.4, 1], [1, 3.1, 0], { colour: LEAF }),
]);
