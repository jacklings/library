import { box, shape } from '@jacklings/looks';
import { DARK_WOOD, WOOD, fronds } from './parts.ts';

/** The trunk in pieces, each further to the side than the one below. */
const PIECES = 9, HIGH = 4;
const leans = (piece: number) => 6 * (piece / PIECES) ** 2 - 3;
const TOP = { x: leans(PIECES), y: -8 + PIECES * HIGH };

export const palm = shape([
  ...Array.from({ length: PIECES }, (_, piece) =>
    box([4 - piece * 0.15, HIGH + 0.6, 4 - piece * 0.15], [leans(piece), -8 + (piece + 0.5) * HIGH, 0], { colour: WOOD, light: -(piece % 2) * 0.15 })),
  ...[[1.8, 1.6], [-2, 0.8], [0.3, -2.2]].map(([x, z]) => box([2.6, 2.6, 2.6], [TOP.x + x!, TOP.y - 1.4, z!], { colour: DARK_WOOD, round: 1 })),
  ...fronds([TOP.x, TOP.y, 0], [
    { out: 2.5, up: 1, long: 5, wide: 2.4, high: 1.6 },
    { out: 6.5, up: 1.8, long: 5, wide: 3.6, high: 1.6 },
    { out: 10.5, up: 0.8, long: 4.5, wide: 3.2, high: 1.6 },
    { out: 13.5, up: -1, long: 3.5, wide: 2.4, high: 1.6 },
    { out: 15.2, up: -3, long: 2, wide: 1.6, high: 1.6 },
  ]),
]);
