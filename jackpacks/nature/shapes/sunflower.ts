import { box, shape } from '@jacklings/looks';
import { DARK_WOOD, FLAME, bothSides } from './parts.ts';

/** The middle of its head, which looks to its front. */
const HEAD = 16;

export const sunflower = shape([
  box([1.4, 24, 1.4], [0, 4, 0]),
  box([2.4, 2.4, 1.6], [0, HEAD, 0.6], { light: -0.1 }),
  ...Array.from({ length: 8 }, (_, petal) => petal * Math.PI / 4).map((angle, petal) =>
    box([3.4, 3.4, 0.8], [Math.cos(angle) * 4, HEAD + Math.sin(angle) * 4, 1.4 + (petal % 2) * 0.3], { colour: FLAME, light: -(petal % 2) * 0.15 })),
  box([5.6, 5.6, 1.6], [0, HEAD, 1.9], { colour: DARK_WOOD, round: 0.8 }),
  box([3, 3, 0.6], [0, HEAD, 2.8], { colour: DARK_WOOD, light: -0.3 }),
  ...bothSides(x => [
    box([3, 0.8, 1.6], [x * 1.8, 1 + x * 2, 0]),
    box([3, 0.8, 2.8], [x * 4.2, 1.8 + x * 2, 0]),
    box([1.6, 0.8, 1.6], [x * 6, 1.2 + x * 2, 0]),
  ]),
]);
