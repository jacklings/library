import { box, shape, type Part } from '@jacklings/looks';
import { DARK_WOOD, EAR, STRAW, hashed } from './parts.ts';

/** The stalks of a sheaf, on rings around its middle: how many, and how far out they stand at the foot, at the band and at the ears. */
const RINGS = [[1, 0, 0, 0], [6, 2.4, 1.4, 2.3], [11, 4.6, 2.6, 4.4], [15, 6, 3.3, 6.2]] as const;

export const sheaf = shape([
  ...RINGS.flatMap(([many, foot, band, ears], ring) => Array.from({ length: many }, (_, at) => at).flatMap((at): Part[] => {
    const angle = (at + hashed(at, ring, 1) * 0.5) / many * Math.PI * 2, light = hashed(at, ring, 2) * 0.3 - 0.15, high = hashed(at, ring, 3) * 2.4 - ring * 0.7;
    const out = (far: number, y: number): [number, number, number] => [Math.cos(angle) * far, y, Math.sin(angle) * far];
    return [
      box([1.5, 5, 1.5], out(foot, -5.5), { colour: STRAW, light: light - 0.12, round: 0.2 }),
      box([1.5, 5, 1.5], out((foot + band) / 2, -1.6), { colour: STRAW, light: light - 0.06, round: 0.2 }),
      box([1.5, 5.5, 1.5], out((band + ears) / 2, 4.6), { colour: STRAW, light, round: 0.2 }),
      box([1.5, 4.6, 1.5], out(ears, 8.6 + high), { colour: EAR, light: light + 0.05, round: 0.6 }),
      box([0.4, 1.6, 0.4], out(ears + 0.2, 11.4 + high), { colour: EAR, light: light + 0.25, round: 0.1 }),
    ];
  })),
  box([7.6, 1.5, 7.6], [0, 1.3, 0], { colour: DARK_WOOD, round: 0.7 }),
]);
