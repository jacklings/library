import { box, shape } from '@jacklings/looks';
import { field } from './parts.ts';

export const ripeCrop = shape(field((x, z, at) => [
  box([1, 9, 1], [x, -1.5, z], { light: -0.1 + (at % 3) * 0.06 }),
  box([1.6, 3, 1.6], [x, 4, z], { light: 0.15 }),
]));
