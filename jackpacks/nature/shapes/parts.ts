// What nature's shapes are built with: colours, a crown of leaves, fronds, a field, smoke, the two sides of a creature.

import { box, type Gives, type Part, type Triple } from '@jacklings/looks';

export const WOOD = '#8a5a3b', DARK_WOOD = '#6b4a2e', FLAME = '#ffd45a', DARK = '#2b3038', WHITE = '#f1eee6', PINK = '#e9a3a3', HORN = '#d9c9a3', BEAK = '#e89a2c', CUT = '#c79c6a', SOIL = '#8a6b3f', MUD = '#6d6a48', STRAW = '#d3a640', EAR = '#e9bf55';

/** A number in [0, 1) that is a cell's own; `salt` gives another for each use. */
export const hashed = (x: number, y: number, salt: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Layers of cubes on a grid of quarter blocks, from `up` sixteenths over the floor. `half`: cubes from the middle to the side. `gaps`: how many of the cubes along the sides are left out. */
export function leaves(layers: { half: number; gaps: number }[], up = 0): Part[] {
  return layers.flatMap(({ half, gaps }, k) => {
    const made: Part[] = [];
    for (let i = -half; i < half; i++) for (let j = -half; j < half; j++) {
      const sideI = i === -half || i === half - 1, sideJ = j === -half || j === half - 1, side = sideI || sideJ;
      if (sideI && sideJ && half > 1) continue;
      if (side && hashed(i, j, k + 60) < gaps) continue;
      const light = -0.15 + hashed(i, j, k) / 4 + k * 0.05;
      const size = (side ? 2.5 : 4) + Math.round(hashed(i, j, k + 20) * 3);
      // Each a little off the grid its own way: cubes that overlap never share a face, which would flicker.
      const off = (salt: number) => hashed(i, j, k + salt) * 0.6;
      made.push(box([size, size, size], [i * 4 + 1.7 + off(30), up + k * 4 - 8 + size / 2 + off(40), j * 4 + 1.7 + off(50)], { light }));
    }
    return made;
  });
}

/** Fronds from a point to eight sides, each of boxes that follow each other: `out` and `up` from there, so `long`, `wide` and `high`. */
export function fronds([fromX, fromY, fromZ]: Triple, boxes: { out: number; up: number; long: number; wide: number; high: number }[]): Part[] {
  return Array.from({ length: 8 }, (_, side) => side * Math.PI / 4).flatMap((angle, side) => boxes.map(({ out, up, long, wide, high }, at) => {
    const x = Math.cos(angle), z = Math.sin(angle), across = (along: number) => wide + (long - wide) * Math.abs(along);
    return box([across(x), high, across(z)], [fromX + x * out, fromY + up + (side % 2) * 0.4, fromZ + z * out], { light: -(side % 2) * 0.12 - at * 0.05 });
  }));
}

/** Furrows in rows along x, and what `plant` gives standing in them. */
export function field(plant: (x: number, z: number, at: number) => Part[]): Part[] {
  const rows = [-5, 0, 5];
  return [
    ...rows.map(z => box([15, 2, 3.5], [0, -7, z], { colour: DARK_WOOD })),
    ...rows.flatMap(z => [-5, -2.5, 0, 2.5, 5].flatMap((x, at) => plant(x, z, at))),
  ];
}

/** When a stalk stands: most always, the others where it grows thicker, as the thing's fact `grown` says, from 0 to 2. `share`: which one it is, in [0, 1). */
export const lush = (share: number): Partial<Part> => (share < 0.6 ? {} : { when: { is: 'grown', least: share < 0.8 ? 1 : 2 } });

/** `from`: sixteenths over the middle. */
export const smoke = (from: number): Gives => ({ gives: 'smoke', from: [0, from, 0], many: 3 });

/** `x` times a place is right, and left. */
export const bothSides = (parts: (x: 1 | -1) => Part[]): Part[] => ([1, -1] as const).flatMap(parts);
