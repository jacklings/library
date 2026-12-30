// What a house has for fire and for water: a stove, a fireplace, a sink, a bathtub, a toilet. The colour of the stove's
// iron, the fireplace's bricks and the porcelain is the thing's that wears it.

import { box, shape, type Part, type Triple } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { BRICK, DARK, DARK_IRON, EMBER, FLAME, GOLD, IRON, legs, PORCELAIN, WATER, WOOD } from './parts.ts';

export const stove = trait.shape('stove', 'An iron stove with four hotplates, a fire behind its oven door, and a pipe.', () => ({
  shape: shape([
    ...legs(2.4, [5.4, 4.6], { light: -0.2 }),
    box([14, 10, 12], [0, -1.4, 0]),
    box([15, 1.4, 13], [0, 4, 0], { light: 0.12 }),
    ...[-3.4, 3.4].flatMap(x => [-1.4, 3.6].map(z => box([4.4, 0.6, 4.4], [x, 4.9, z], { light: -0.35 }))),
    box([10, 6, 0.8], [0, -2.6, 6.1], { light: 0.12 }),
    box([6.4, 2.4, 0.6], [0, -3.2, 6.4], { colour: EMBER, glows: true }),
    box([7, 0.7, 0.9], [0, -0.6, 7], { colour: IRON }),
    ...[-4.5, -1.5, 1.5, 4.5].map(x => box([1.3, 1.3, 0.9], [x, 2, 6.2], { colour: IRON })),
    box([3, 19, 3], [0, 14, -5]),
    ...[5.2, 17].map(y => box([4, 1.2, 4], [0, y, -5], { light: 0.12 })),
  ], { colour: DARK_IRON }),
}));

/** Single bricks a little out of the wall. */
const BRICKS = [[-6, -5, 6], [6.2, -2.4, 6], [-5.8, 0.4, 6], [6, 3, 6], [-3.4, 6, 6], [2.6, 7.2, 6], [-3, 14, 2], [2.8, 17, 2], [-1.6, 20.4, 2]] as const;

export const fireplace = trait.shape('fireplace', 'A fireplace of bricks with a wooden mantel, a fire burning in it, its chimney smoking.', () => ({
  shape: shape([
    ...[-6, 6].map(x => box([4, 13, 12], [x, -1.5, 0])),
    box([16, 4.4, 12], [0, 6.6, 0]),
    box([9, 13, 1.4], [0, -1.5, -5.2]),
    box([9, 13, 1], [0, -1.5, -4.2], { colour: DARK }),
    box([9, 1, 11], [0, -7.5, 0], { colour: DARK }),
    box([16, 1.8, 14], [0, 9.6, 0.4], { colour: WOOD }),
    box([11, 13, 8], [0, 16.5, -2]),
    box([12.4, 2, 9.4], [0, 23, -2], { light: -0.12 }),
    ...BRICKS.map((at, one) => box([2.6, 1.4, 0.6], [...at], { light: one % 2 ? 0.05 : -0.2, round: 0.2 })),
    box([8, 1.6, 1.8], [0, -6.4, 3.2], { colour: WOOD, light: -0.2 }),
    box([1.8, 1.6, 7], [0.8, -5.6, 1.4], { colour: WOOD, light: -0.2 }),
    box([7, 4.8, 5], [0, -3.4, 0], { colour: EMBER, light: -0.12, glows: true }),
    box([4.8, 4, 3.8], [0.6, -0.8, 0.4], { colour: EMBER, glows: true }),
    box([2.4, 3, 2.4], [-0.5, 1.8, 0.8], { colour: FLAME, glows: true }),
  ], { colour: BRICK, gives: [{ gives: 'smoke', from: [0, 24, -2], many: 3 }] }),
}));

/** Open at its top, water in it; `at` is its middle. */
function basin([wide, high, deep]: Triple, [x, y, z]: Triple): Part[] {
  const wall = 1.5;
  return [
    ...[-1, 1].map(side => box([wall, high, deep], [x + side * (wide - wall) / 2, y, z])),
    ...[-1, 1].map(side => box([wide, high, wall], [x, y, z + side * (deep - wall) / 2])),
    box([wide - 1, high - 1.6, deep - 1], [x, y - 0.8, z], { light: -0.05 }),
    box([wide - 2 * wall + 0.2, 0.6, deep - 2 * wall + 0.2], [x, y + high / 2 - 1.2, z], { colour: WATER }),
  ];
}

/** Up from `at`, its spout to the front, a handle on each side. */
const tap = ([x, y, z]: Triple): Part[] => [
  box([1.4, 5, 1.4], [x, y + 2.5, z], { colour: IRON }),
  box([1.4, 1.4, 4.4], [x, y + 4.6, z + 1.6], { colour: IRON }),
  box([1, 1.4, 1], [x, y + 3.6, z + 3.2], { colour: IRON }),
  ...[-2.6, 2.6].map(side => box([1.6, 1.6, 1.6], [x + side, y + 0.6, z], { colour: IRON })),
];

export const sink = trait.shape('sink', 'A porcelain sink on its foot, with a tap.', () => ({
  shape: shape([
    box([6, 1.4, 6], [0, -7.3, -1]),
    box([4, 9, 4], [0, -3.4, -1]),
    ...basin([13, 4, 9], [0, 2.4, 0.8]),
    box([13, 4.4, 3], [0, 2.6, -4.6]),
    ...tap([0, 4.6, -4.6]),
  ], { colour: PORCELAIN }),
}));

export const bathtub = trait.shape('bathtub', 'A porcelain bathtub full of water, on golden feet, with a tap.', () => ({
  shape: shape([
    ...legs(2.6, [5.8, 3.4], { colour: GOLD }),
    ...basin([16, 7, 11], [0, -2.8, 0]),
    ...tap([0, 0.2, -4.8]),
  ], { colour: PORCELAIN }),
}));

export const toilet = trait.shape('toilet', 'A porcelain toilet, its lid up, with a cistern.', () => ({
  shape: shape([
    box([5.4, 5, 7.4], [0, -5.5, 0.4]),
    ...basin([8.4, 3.4, 9.4], [0, -2, 1.8]),
    box([10, 8.4, 3.6], [0, 2.4, -5.6]),
    box([10.8, 1.2, 4.4], [0, 7, -5.6], { light: -0.08 }),
    box([2.2, 0.8, 1.6], [0, 7.8, -5.6], { colour: IRON }),
    box([7.8, 7.4, 1], [0, 2.8, -3.2], { light: -0.12 }),
  ], { colour: PORCELAIN }),
}));
