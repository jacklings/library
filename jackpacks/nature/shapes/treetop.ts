import { shape } from '@jacklings/looks';
import { leaves } from './parts.ts';

export const treetop = shape(leaves([{ half: 3, gaps: 0.35 }, { half: 3, gaps: 0.15 }, { half: 2, gaps: 0.3 }, { half: 1, gaps: 0 }]));
