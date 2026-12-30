import { box, shape } from '@jacklings/looks';
import { CUT, bothSides } from './parts.ts';

const TOP = -1;

export const stump = shape([
  box([10, 7, 10], [0, TOP - 3.5, 0], { round: 1.4 }),
  ...[8.4, 6.2, 4, 1.8].map((wide, ring) => box([wide, 0.4, wide], [0, TOP + ring * 0.12, 0], { colour: CUT, light: -(ring % 2) * 0.25, round: 0.15 })),
  box([3, 2.4, 4], [2, -6.8, 5.6], { light: -0.12 }),
  box([3, 2, 4], [-1.5, -7, -5.6], { light: -0.12 }),
  ...bothSides(x => [box([4, 2.8, 3], [x * 5.6, -6.6, x * -2], { light: -0.12 })]),
]);
