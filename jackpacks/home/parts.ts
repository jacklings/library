// What home's shapes are built with: colours, and a fence's rails.

import { box, type Part } from '@jacklings/looks';

export const WOOD = '#8a5a3b', IRON = '#9aa1a8', DARK_IRON = '#3d4249', GOLD = '#d9b24a', WHITE = '#f1eee6';

/** Rails at these heights towards each side where a block of the same kind stands. */
export const rails = (heights: number[]): Part[] => heights.flatMap(y => [
  box([6.75, 1.5, 1], [4.6, y, 0], { light: -0.05, when: { beside: 'east' } }),
  box([6.75, 1.5, 1], [-4.6, y, 0], { light: -0.05, when: { beside: 'west' } }),
  box([1, 1.5, 6.75], [0, y, -4.6], { light: -0.05, when: { beside: 'north' } }),
  box([1, 1.5, 6.75], [0, y, 4.6], { light: -0.05, when: { beside: 'south' } }),
]);
