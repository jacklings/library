import { box, shape } from '@jacklings/looks';
import { DARK_WOOD, MUD, hashed, lush } from './parts.ts';

const BLADE = '#6f8f45', STALK = '#a8a564';

export const reedBed = shape([
  box([16, 16, 16], [0, 0, 0], { colour: MUD, round: 0 }),
  ...Array.from({ length: 25 }, (_, at): [number, number] => [at % 5, Math.floor(at / 5)]).flatMap(([i, j]) => {
    const off = (salt: number) => (hashed(i, j, salt) - 0.5) * 2.4, x = i * 3.5 - 7 + off(11), z = j * 3.5 - 7 + off(12), light = hashed(i, j, 13) * 0.35 - 0.2, more = lush(hashed(i, j, 14));
    if (hashed(i, j, 15) < 0.62) {
      const high = 9 + hashed(i, j, 16) * 8, flat = hashed(i, j, 17) < 0.5;
      return [box(flat ? [1.6, high, 0.5] : [0.5, high, 1.6], [x, 8 + high / 2, z], { colour: BLADE, light, round: 0.1, ...more })];
    }
    const high = 15 + hashed(i, j, 18) * 6;
    return [
      box([0.6, high, 0.6], [x, 8 + high / 2, z], { colour: STALK, light, round: 0.1, ...more }),
      box([1.8, 4.6, 1.8], [x, 8 + high - 1.6, z], { colour: DARK_WOOD, round: 0.8, ...more }),
    ];
  }),
]);
