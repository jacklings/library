import { box, shape, type Part } from '@jacklings/looks';
import { EAR, SOIL, STRAW, hashed, lush } from './parts.ts';

/** One stalk, leaning on no other: a straw, its ear and the ear's beard. */
function stalk(x: number, z: number, high: number, light: number, more: Partial<Part>): Part[] {
  return [
    box([0.7, high, 0.7], [x, 8 + high / 2, z], { colour: STRAW, light: light - 0.12, round: 0.1, ...more }),
    box([1.35, 4.6, 1.35], [x, 8 + high + 1.6, z], { colour: EAR, light, round: 0.5, ...more }),
    box([0.35, 1.6, 0.35], [x + 0.2, 8 + high + 4.4, z], { colour: EAR, light: light + 0.2, round: 0.1, ...more }),
  ];
}

export const wheat = shape([
  box([16, 16, 16], [0, 0, 0], { colour: SOIL, round: 0 }),
  ...Array.from({ length: 36 }, (_, at): [number, number] => [at % 6, Math.floor(at / 6)]).flatMap(([i, j]) => {
    const off = (salt: number) => (hashed(i, j, salt) - 0.5) * 1.6;
    return stalk(i * 2.9 - 7.25 + off(1), j * 2.9 - 7.25 + off(2), 10.5 + hashed(i, j, 3) * 5, hashed(i, j, 4) * 0.25 - 0.1, lush(hashed(i, j, 5)));
  }),
]);
