// What one sits or lies on in a house: a chair, a stool, a bench, a sofa, an armchair, a bed. The colour of the wooden
// seats, the sofa's and the armchair's cloth and the bed's cover is the thing's that wears it.

import { box, shape, type Part } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { CLOTH, legs, WHITE, WOOD } from './parts.ts';

export const chair = trait.shape('chair', 'A wooden chair with a back.', () => ({
  shape: shape([
    ...legs(6, [4, 4], { light: -0.12 }),
    box([10, 1.6, 10], [0, -1.8, 0]),
    ...[-4, 4].map(x => box([1.8, 12, 1.8], [x, 4, -4], { light: -0.12 })),
    box([7, 3, 1], [0, 7.5, -4]),
    box([7, 2, 1], [0, 3, -4]),
  ], { colour: WOOD }),
}));

export const stool = trait.shape('stool', 'A wooden stool.', () => ({
  shape: shape([
    ...legs(6, [3, 3], { light: -0.12 }),
    ...[-3, 3].map(z => box([5, 1, 1], [0, -5.5, z], { light: -0.2 })),
    box([9, 1.8, 9], [0, -1.9, 0]),
  ], { colour: WOOD }),
}));

export const bench = trait.shape('bench', 'A wooden bench with a back, as wide as a block: side by side, benches make a longer one.', () => ({
  shape: shape([
    ...legs(6, [5.5, 3.5], { light: -0.2 }),
    ...[-2.4, 2.4].map(z => box([16, 1.6, 4.4], [0, -1.8, z])),
    ...[-5.5, 5.5].map(x => box([1.8, 9, 1.4], [x, 2, -4.6], { light: -0.2 })),
    ...[2, 5.4].map(y => box([16, 2.6, 1.2], [0, y, -3.8])),
  ], { colour: WOOD }),
}));

/** Cloth all over, on short wooden legs: so wide, its back so high, with so many cushions side by side. */
function upholstered(wide: number, high: number, cushions: number): Part[] {
  const each = (wide - 5) / cushions;
  return [
    ...legs(2, [wide / 2 - 1.8, 5], { colour: WOOD }),
    box([wide - 1, 4, 12.5], [0, -4.8, 0.2], { light: -0.12 }),
    box([wide - 1, high, 3.4], [0, -6.6 + high / 2, -5.4], { light: -0.06 }),
    ...[-1, 1].map(x => box([2.8, 7.4, 13], [x * (wide / 2 - 1.4), -3, 0.8], { light: -0.06 })),
    ...Array.from({ length: cushions }, (_, at) => (at - (cushions - 1) / 2) * each).flatMap(x => [
      box([each - 0.2, 2.6, 10.4], [x, -1.7, 1.8], { light: 0.04, round: 0.9 }),
      box([each - 0.2, high - 7, 2.2], [x, -0.4 + (high - 7) / 2, -3.2], { light: 0.04, round: 0.9 }),
    ]),
  ];
}

export const sofa = trait.shape('sofa', 'A sofa with two cushions and armrests.', () => ({ shape: shape(upholstered(16, 12, 2), { colour: CLOTH }) }));

export const armchair = trait.shape('armchair', 'A soft armchair with a high back.', () => ({ shape: shape(upholstered(12, 15.5, 1), { colour: CLOTH }) }));

export const bed = trait.shape('bed', 'A wooden bed with a white sheet, a pillow and a cover.', () => ({
  shape: shape([
    box([12, 3, 15], [0, -5.5, 0], { colour: WOOD }),
    box([12, 7, 1.5], [0, -2.5, -7], { colour: WOOD }),
    box([11, 2, 13], [0, -3, 0.5], { colour: WHITE }),
    box([8, 1.5, 3], [0, -1.5, -4.5], { colour: WHITE }),
    box([11.4, 2.3, 8], [0, -2.8, 3]),
  ]),
}));
