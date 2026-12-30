// A shed: walls of planks, a roof with room for one to stand under, and one doorway. From above only its roof is
// seen, so what lies in it is found by who looks in.

import { BLOCK, SIDES, trait, type Cell, type Stage } from '@jacklings/stage';
import { DARK_WOOD, WOOD } from './parts.ts';

const HIGH = 2;
/** How many cells it covers each way. */
export const SHED = 3;

export const shedWall = trait.thing('shed-wall', 'The wall of a shed: it cannot be taken away.', () => ({ what: BLOCK, called: 'shed wall', fixed: true, falls: false, look: { colour: WOOD } }));
export const shedRoof = trait.thing('shed-roof', 'The roof of a shed: from above, nobody sees what is under it.', () => ({ what: BLOCK, called: 'roof', fixed: true, falls: false, look: { colour: DARK_WOOD } }));

/** Builds a shed around a cell, the one inside, on ground as high as there; its doorway is on this side. The stage has the things `shedWall` and `shedRoof`. */
export function shed(stage: Stage, inside: Cell, doorway: keyof typeof SIDES): void {
  const [x, y] = inside, [dx, dy] = SIDES[doorway], floor = stage.height(inside);
  for (const cell of stage.square(SHED, inside)) {
    const open = cell[0] === x && cell[1] === y || cell[0] === x + dx && cell[1] === y + dy;
    if (!open) for (let up = 0; up < HIGH; up++) stage.place('shed-wall', [...cell, floor + up]);
    stage.place('shed-roof', [...cell, floor + HIGH]);
  }
}
