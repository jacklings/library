// What stands about a house: a door, a chest, a bed, a fence. The colour of the door, the chest and the bed's cover is
// the thing's that wears it.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { DARK_IRON, GOLD, rails, WHITE, WOOD } from './parts.ts';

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

export const chest = trait.shape('chest', 'A chest with a lid, iron bands and a golden lock.', () => ({
  shape: shape([
    box([12, 7, 9], [0, -4.5, 0]),
    box([12.4, 3, 9.4], [0, 0.5, 0], { light: 0.12 }),
    box([0.8, 10.4, 9.6], [-4, -2.8, 0], { colour: DARK_IRON }),
    box([0.8, 10.4, 9.6], [4, -2.8, 0], { colour: DARK_IRON }),
    box([2, 2.4, 0.8], [0, -1, 4.9], { colour: GOLD }),
  ]),
}));

export const bed = trait.shape('bed', 'A wooden bed with a white sheet, a pillow and a cover.', () => ({
  shape: shape([
    box([12, 3, 15], [0, -5.5, 0], { colour: WOOD }),
    box([12, 7, 1.5], [0, -2.5, -7], { colour: WOOD }),
    box([11, 2, 13], [0, -3, 0.5], { colour: WHITE }),
    box([8, 1.5, 3], [0, -1.5, -4.5], { colour: WHITE }),
    box([11.4, 2.3, 8], [0, -2.8, 3]),
  ]),
}));

export const fence = trait.shape('fence', 'A fence post, with rails to each fence beside it.', () => ({
  shape: shape([box([2.5, 14, 2.5], [0, -1, 0]), ...rails([-3, 2])]),
}));
