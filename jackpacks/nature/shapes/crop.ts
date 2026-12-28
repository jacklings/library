import { box, shape } from '@jacklings/looks';
import { field } from './parts.ts';

export const crop = shape(field((x, z, at) => [box([1, 6, 1], [x, -3, z], { light: -0.1 + (at % 3) * 0.08 })]));
