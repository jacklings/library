import { box, shape } from '@jacklings/looks';
import { WHITE } from './parts.ts';

const SPOT = '#ffffff';

export const mushrooms = shape(([[-3, 2, 1], [3, -2, 0.8], [1, 4.5, 0.55]] as const).flatMap(([x, z, big]) => {
  return [
    box([1.6 * big, 4 * big, 1.6 * big], [x, -8 + 2 * big, z], { colour: WHITE }),
    box([5 * big, 2 * big, 5 * big], [x, -8 + 5 * big, z]),
    box([0.9, 0.4, 0.9], [x + big, -8 + 6 * big + 0.1, z - big], { colour: SPOT }),
  ];
}));
