import { box, shape } from '@jacklings/looks';

export const log = shape([
  box([3.5, 3.5, 9]),
  box([3, 3, 0.3], [0, 0, 4.55], { light: 0.6 }),
  box([3, 3, 0.3], [0, 0, -4.55], { light: 0.6 }),
]);
