// What things are put on or in: a table, a shelf, a wardrobe, a chest. The colour of their wood is the thing's that
// wears it.

import { box, shape, type Part } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { DARK_IRON, GOLD, legs, WOOD } from './parts.ts';

export const table = trait.shape('table', 'A wooden table on four legs.', () => ({
  shape: shape([
    ...legs(11, [5.8, 5.2], { thick: 2, light: -0.12 }),
    box([12, 1.8, 10.8], [0, 1.8, 0], { light: -0.2 }),
    box([15.6, 1.6, 14], [0, 3.4, 0]),
  ], { colour: WOOD }),
}));

const BOOKS = ['#b5472f', '#3f6fa8', '#d9b24a', '#4d8a5a', '#7a4f94', '#e0d6bf'];
const BOOK_SIZES = [[1.6, 5], [1.2, 4.4], [2, 5.4], [1.4, 4.8], [1.8, 4], [1.2, 5.2], [1.6, 4.6]] as const;

/** Books side by side on a board, from its left; `first`: where among the sizes and colours they begin. */
function books(board: number, first: number, many: number): Part[] {
  let left = -6.2;
  return Array.from({ length: many }, (_, at) => {
    const [wide, high] = BOOK_SIZES[(first + at) % BOOK_SIZES.length]!;
    left += wide + 0.1;
    return box([wide, high, 4.6], [left - wide / 2, board + 0.6 + high / 2, 0.4], { colour: BOOKS[(first + at) % BOOKS.length], round: 0.2 });
  });
}

export const shelf = trait.shape('shelf', 'A tall shelf of boards, with books in many colours.', () => ({
  shape: shape([
    ...[-7.2, 7.2].map(x => box([1.6, 31, 7], [x, 7.5, 0], { light: -0.12 })),
    box([14, 30, 0.8], [0, 7.4, -3.1], { light: -0.3 }),
    ...[-7, 0, 7, 14, 21].map(y => box([14, 1.2, 6.4], [0, y, 0])),
    ...books(-7, 0, 7), ...books(0, 3, 5), ...books(7, 8, 7), ...books(14, 5, 4),
  ], { colour: WOOD }),
}));

export const wardrobe = trait.shape('wardrobe', 'A tall wardrobe with two doors and golden knobs.', () => ({
  shape: shape([
    ...legs(2.4, [6, 4], { light: -0.3 }),
    box([15, 28, 11], [0, 7.6, 0], { light: -0.15 }),
    ...[-5.8, 22].map(y => box([16, 1.8, 12.4], [0, y, 0], { light: -0.05 })),
    ...[-1, 1].flatMap(x => [
      box([6.6, 25, 1], [x * 3.5, 8, 5.6]),
      ...[1.8, 14.2].map(y => box([4.4, 10, 0.8], [x * 3.5, y, 6], { light: 0.03 })),
      box([1, 1.6, 1.2], [x * 0.9, 8, 6.6], { colour: GOLD }),
    ]),
  ], { colour: WOOD }),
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
