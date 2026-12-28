// A sign post, to find the way by. What it says, the thing that wears it says.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';

const POST = '#6b4a2e';

export const signPost = trait.shape('sign-post', 'A board on a wooden post, to find the way by.', () => ({
  shape: shape([box([2, 14, 2], [0, -1, 0], { colour: POST }), box([11, 6, 1], [0, 4, 0.8])]),
}));
