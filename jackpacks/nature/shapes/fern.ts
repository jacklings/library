import { shape } from '@jacklings/looks';
import { fronds } from './parts.ts';

export const fern = shape(fronds([0, -8, 0], [
  { out: 0.9, up: 1.5, long: 1.2, wide: 0.9, high: 3 },
  { out: 1.8, up: 4, long: 1.4, wide: 1, high: 3 },
  { out: 3.2, up: 6, long: 2.6, wide: 2, high: 1.8 },
  { out: 5.4, up: 6.8, long: 2.8, wide: 2.6, high: 1.2 },
  { out: 7.5, up: 6, long: 2.6, wide: 2, high: 1.4 },
  { out: 9.2, up: 4.8, long: 1.8, wide: 1.2, high: 1.6 },
]));
