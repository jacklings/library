// What home's shapes are built with: colours, legs, and a fence's rails.

import { box, type Part } from '@jacklings/looks';

export const WOOD = '#8a5a3b', DARK_WOOD = '#5c3f2c', IRON = '#9aa1a8', DARK_IRON = '#3d4249', GOLD = '#d9b24a', WHITE = '#f1eee6', DARK = '#2b3038';
export const PORCELAIN = '#eef1f2', GLASS = '#bfe0ec', WATER = '#6db7d8', BRICK = '#a9543f', CLAY = '#c06a42', LEAF = '#4f9a48', CLOTH = '#b5472f';
export const EMBER = '#f59a35', FLAME = '#ffd45a', LIGHT = '#ffe7a3';

/** Four legs on the floor, so far from the middle to the sides and to the front and back. */
export const legs = (high: number, [x, z]: [x: number, z: number], { thick = 1.8, ...more }: { thick?: number } & Omit<Part, 'size' | 'at'> = {}): Part[] =>
  [-x, x].flatMap(x => [-z, z].map(z => box([thick, high, thick], [x, -8 + high / 2, z], more)));

/** Rails at these heights towards each side where a block of the same kind stands. */
export const rails = (heights: number[]): Part[] => heights.flatMap(y => [
  box([6.75, 1.5, 1], [4.6, y, 0], { light: -0.05, when: { beside: 'east' } }),
  box([6.75, 1.5, 1], [-4.6, y, 0], { light: -0.05, when: { beside: 'west' } }),
  box([1, 1.5, 6.75], [0, y, -4.6], { light: -0.05, when: { beside: 'north' } }),
  box([1, 1.5, 6.75], [0, y, 4.6], { light: -0.05, when: { beside: 'south' } }),
]);
