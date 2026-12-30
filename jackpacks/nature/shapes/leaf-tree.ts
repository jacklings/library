import { box, shape } from '@jacklings/looks';
import { WOOD, leaves } from './parts.ts';

/** How far over the floor its leaves begin. */
const BARE = 12;

export const leafTree = shape([
  box([4, BARE + 6, 4], [0, -8 + (BARE + 6) / 2, 0], { colour: WOOD }),
  ...leaves([{ half: 2, gaps: 0.2 }, { half: 3, gaps: 0.2 }, { half: 3, gaps: 0.15 }, { half: 2, gaps: 0.25 }, { half: 1, gaps: 0 }], BARE),
]);
