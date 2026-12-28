import { box, shape } from '@jacklings/looks';

const BLOSSOM = '#f28cb1';

export const cactus = shape([
  box([5, 20, 5], [0, 2, 0]),
  box([4, 2.5, 3], [-4.5, 0, 0], { light: -0.05 }),
  box([2.5, 6, 3], [-6, 3.5, 0], { light: -0.05 }),
  box([4, 2.5, 3], [4.5, 4, 0], { light: -0.05 }),
  box([2.5, 5, 3], [6, 7, 0], { light: -0.05 }),
  box([2, 1, 2], [0, 12.5, 0], { colour: BLOSSOM }),
]);
