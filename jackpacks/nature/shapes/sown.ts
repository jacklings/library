import { box, shape } from '@jacklings/looks';
import { field } from './parts.ts';

export const sown = shape(field((x, z) => [box([1, 1, 1], [x, -5.5, z])]));
