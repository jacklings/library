// Where water is, as the land and what is built on it say.

import type { Cell, Stage } from '@jacklings/stage';

/** What is built over water is still over water. */
export const isWater = (stage: Stage, cell: Cell): boolean => stage.column(cell).some(([, kind]) => stage.thingOf(kind)!.liquid);
