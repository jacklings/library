import { box, shape } from '@jacklings/looks';

export const berry = shape([
  box([2.2, 2.2, 2.2], [-1, -0.6, 0], { round: 0.9 }),
  box([2.2, 2.2, 2.2], [1, -0.6, 0.4], { round: 0.9 }),
  box([2.2, 2.2, 2.2], [0, 1.1, -0.2], { round: 0.9 }),
]);
