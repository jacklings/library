import { box, shape } from '@jacklings/looks';

const BERRY = '#5b3a8c';

export const bush = shape([
  box([12, 6, 12], [0, -5, 0], { light: -0.1 }),
  box([8, 5, 8], [1, 0.5, -1], { light: 0.1 }),
  box([5, 4, 5], [-4.5, -3.5, 4.5], { light: 0.2 }),
  box([1.5, 1.5, 1.5], [3.5, -4, 6.25], { colour: BERRY }),
  box([1.5, 1.5, 1.5], [-6.25, -5, -2], { colour: BERRY }),
  box([1.5, 1.5, 1.5], [2, 1, 3.25], { colour: BERRY }),
]);
