// What stands about a camp: a fire, a tent, a lantern. The colour of the flames and of the tent's cloth is the
// thing's that wears it.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { DARK, DARK_WOOD, EMBER, FLAME, IRON, LIGHT, STONE, WOOD } from './parts.ts';

export const campfire = trait.shape('campfire', 'A fire in a ring of stones, smoking.', () => ({
  shape: shape([
    ...[0, 1, 2, 3, 4, 5].map(at => box([3, 2, 3], [Math.cos(at * Math.PI / 3) * 5.5, -7, Math.sin(at * Math.PI / 3) * 5.5], { colour: STONE })),
    box([10, 2, 2], [0, -6.5, 0], { colour: DARK_WOOD }),
    box([2, 2, 10], [0, -6, 0], { colour: DARK_WOOD }),
    box([6, 6.5, 6], [0, -2.5, 0], { glows: true }),
    box([4, 5.5, 4], [0.6, 1.5, -0.4], { colour: EMBER, glows: true }),
    box([2.2, 3.5, 2.2], [-0.5, 5, 0.5], { colour: FLAME, glows: true }),
  ], { gives: [{ gives: 'smoke', from: [0, 5, 0], many: 3 }] }),
}));

/** The tent's cloth in steps, each narrower than the one below; its entrance the same, up to a point. */
const STEPS = 11, STEP = 2, WIDE = 26, ENTRANCE = 13;
const steps = (many: number, wide: number, deep: number, at: number, colour?: string) => Array.from({ length: many }, (_, up) =>
  box([wide * (1 - up / STEPS), STEP + 0.2, deep], [0, -8 + STEP * (up + 0.5), at], { round: 0.4, ...colour && { colour } }));

export const tent = trait.shape('tent', 'A tent of cloth, its entrance open, larger than a block.', () => ({
  shape: shape([
    ...steps(STEPS, WIDE, 26, 0),
    ...steps(STEPS - 3, ENTRANCE, 1, 12.8, DARK),
    box([1.4, 1.4, 30], [0, -7.6 + STEP * STEPS, 0], { colour: WOOD }),
  ]),
}));

export const lantern = trait.shape('lantern', 'A lantern that shines, hung from a post.', () => ({
  shape: shape([
    box([2, 26, 2], [-4, 5, 0], { colour: WOOD }),
    box([10, 1.6, 1.6], [0, 17, 0], { colour: WOOD }),
    box([0.6, 2, 0.6], [3.5, 15.4, 0], { colour: IRON }),
    box([5, 1.2, 5], [3.5, 14, 0], { colour: IRON }),
    box([3.8, 5, 3.8], [3.5, 11, 0], { colour: LIGHT, glows: true }),
    box([5, 1.2, 5], [3.5, 8, 0], { colour: IRON }),
  ]),
}));
