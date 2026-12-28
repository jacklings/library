// An island: the shape of its land, with hills, a rim and lakes, and the sea around it.

import { SIDES, cellKey, type Cell, type Stage } from '@jacklings/stage';
import { fractal } from './land.ts';
import { isWater } from './water.ts';



export const smooth = (from: number, to: number, t: number): number => {
  const part = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return part * part * (3 - 2 * part);
};

/** How high the land is at any point of an island `half` wide: below 0 is water, around 0.6 are its heights. Within `home` of the middle it is flat, and there are no lakes; one lake for every `perLake` cells. */
export function heights(stage: Pick<Stage, 'random'>, half: number, { home, perLake }: { home: number; perLake: number }): (x: number, y: number) => number {
  const random = () => stage.random();
  const hills = fractal(stage, Math.max(10, half * 0.9)), coast = fractal(stage, half * 0.6, 3), shores = fractal(stage, 5, 2);
  const lakes: [x: number, y: number, size: number][] = [], wanted = Math.round(Math.PI * half * half / perLake);
  for (let tries = 0; lakes.length < wanted && tries < 200; tries++) {
    const far = (0.35 + random() * 0.3) * half, turn = random() * Math.PI * 2, size = 1.8 + random() * Math.min(2.6, half / 8);
    const x = Math.cos(turn) * far, y = Math.sin(turn) * far;
    if (far - size > home + 1 && lakes.every(([lx, ly, other]) => Math.hypot(lx - x, ly - y) > (size + other) * 2 + 2)) lakes.push([x, y, size]);
  }
  const hillsFrom = Math.min(7, half * 0.6);
  return (x, y) => {
    const out = Math.hypot(x, y) / half, hilly = smooth(home - 0.5, hillsFrom, Math.hypot(x, y));
    // The rim is here further out and there further in, but at the very edge there is sea all around.
    const rim = Math.max(smooth(0.82, 1, out + (coast(x, y) - 0.5) * 0.45), smooth(0.9, 1, out));
    let high = (hills(x, y) - 0.5) * 0.8 + 0.15 + 0.3 * (1 - out) - rim * 1.5;
    high = high * hilly + 0.03 * (1 - hilly);
    for (const [lx, ly, size] of lakes) {
      const near = Math.hypot(x - lx, y - ly) / size + (shores(x, y) - 0.5) * 0.9;
      high = high * smooth(0.8, 2.2, near) - (1 - smooth(0.6, 1.1, near)) * 0.1;
    }
    return high;
  };
}

/** The water around the island within `radius`, by cell, not the lakes on it. */
export function sea(stage: Stage, radius: number): Set<string> {
  const found = new Set<string>(), next: Cell[] = [[radius, 0]];
  while (next.length) {
    const cell = next.pop()!;
    if (found.has(cellKey(cell)) || !isWater(stage, cell) || Math.max(Math.abs(cell[0]), Math.abs(cell[1])) > radius) continue;
    found.add(cellKey(cell));
    for (const way of Object.keys(SIDES)) next.push(stage.next(cell, way));
  }
  return found;
}
