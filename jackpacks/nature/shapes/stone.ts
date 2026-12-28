import { box, shape } from '@jacklings/looks';

export const stone = shape([
  box([5, 3.5, 4.2], [0, 0, 0], { round: 1.2 }),
  box([3, 2, 3], [0.8, 1.6, -0.4], { light: 0.1, round: 0.8 }),
]);
