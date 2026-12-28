// Paper: a sheet to write on, for signs and notes. What it says and what it does, the thing that wears it says.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';

export const sheet = trait.shape('sheet', 'A sheet of paper, for signs and notes.', () => ({ shape: shape([box([9.6, 0.8, 7.2], [0, 0, 0], { round: 0.3 })]) }));
