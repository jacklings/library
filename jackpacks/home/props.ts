// What a jackling carries around a house: a hammer, a key, a bucket.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { DARK_IRON, GOLD, IRON, WOOD } from './parts.ts';

export const hammer = trait.shape('hammer', 'A hammer, its iron head on a wooden handle.', () => ({
  shape: shape([box([0.8, 8, 0.8], [0, 0, 0], { colour: WOOD }), box([4, 1.8, 1.8], [0, 4, 0])], { colour: IRON }),
}));

export const key = trait.shape('key', 'A golden key.', () => ({
  shape: shape([
    box([3, 0.8, 3], [0, 0, -3.5]),
    box([1, 0.8, 6], [0, 0, 0.5]),
    box([1.5, 0.8, 1], [1.2, 0, 2.5]),
    box([1.5, 0.8, 1], [1.2, 0, 3.5]),
  ], { colour: GOLD }),
}));

export const bucket = trait.shape('bucket', 'An iron bucket with a handle.', () => ({
  shape: shape([
    box([5, 5, 5]),
    box([4, 0.3, 4], [0, 2.4, 0], { colour: DARK_IRON }),
    box([0.5, 3, 0.5], [-2.6, 3, 0]),
    box([0.5, 3, 0.5], [2.6, 3, 0]),
    box([5.7, 0.5, 0.5], [0, 4.5, 0]),
  ], { colour: IRON }),
}));
