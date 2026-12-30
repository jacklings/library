// What closes a house and its garden: a door, a window, a fence. The colour of the door, the window's frame and the
// fence is the thing's that wears it.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { GLASS, GOLD, rails, WOOD } from './parts.ts';

export const door = trait.shape('door', 'A door of planks in its frame, with a golden knob.', () => ({
  shape: shape([
    box([2, 32, 3], [-7, 8, 0], { light: -0.15 }),
    box([2, 32, 3], [7, 8, 0], { light: -0.15 }),
    box([16, 2, 3], [0, 23, 0], { light: -0.15 }),
    box([12, 29.5, 1.5], [0, 6.75, 0]),
    box([0.4, 29.5, 1.7], [-2, 6.75, 0], { light: -0.2 }),
    box([0.4, 29.5, 1.7], [2, 6.75, 0], { light: -0.2 }),
    box([1, 1, 1.2], [4.5, 6, 1.2], { colour: GOLD }),
  ]),
}));

export const window = trait.shape('window', 'A window of four panes in its frame, with a sill.', () => ({
  shape: shape([
    ...[-7, 7].map(x => box([2, 16, 3], [x, 0, 0], { light: -0.15 })),
    ...[-7, 7].map(y => box([15.6, 2, 2.8], [0, y, 0], { light: -0.15 })),
    box([1.2, 13, 1.8], [0, 0, 0]),
    box([13, 1.2, 1.6], [0, 0, 0]),
    box([13, 13, 0.6], [0, 0, 0], { colour: GLASS }),
    box([0.9, 4, 0.9], [-4.4, 3.4, 0], { colour: GLASS, light: 0.6 }),
    box([0.9, 4, 0.9], [2, -3, 0], { colour: GLASS, light: 0.6 }),
    box([16, 1.2, 5], [0, -6.2, 0.6]),
  ], { colour: WOOD }),
}));

export const fence = trait.shape('fence', 'A fence post, with rails to each fence beside it.', () => ({
  shape: shape([box([2.5, 14, 2.5], [0, -1, 0]), ...rails([-3, 2])]),
}));
