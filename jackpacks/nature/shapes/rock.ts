import { box, shape } from '@jacklings/looks';

export const rock = shape([
  box([12, 7, 11], [0, -4.5, 0]),
  box([8, 5, 7], [-1, 1, 1], { light: 0.1 }),
  box([5, 4, 5], [4, -4, -4.5], { light: -0.1 }),
]);
