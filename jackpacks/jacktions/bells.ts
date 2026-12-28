// Bells: ringing something next to one. What ringing it means, the thing rung says by its `ring` event.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';

const WOOD = '#6b4a2e', IRON = '#3d4249';

export const ring = trait.verb('ring', 'Ring something next to you.', () => ({ look: { icon: 'bell' }, to: 'thing' }));

export const bell = trait.shape('bell', 'A bell in a wooden frame.', () => ({
  shape: shape([
    ...[-6, 6].map(x => box([2, 20, 2], [x, 2, 0], { colour: WOOD })),
    box([15, 2, 2.4], [0, 12.5, 0], { colour: WOOD }),
    box([1, 1.5, 1], [0, 10.75, 0], { colour: IRON }),
    box([3, 1.5, 3], [0, 9.25, 0], { light: 0.1 }),
    box([5, 3, 5], [0, 7, 0]),
    box([6.5, 3, 6.5], [0, 4, 0], { light: -0.05 }),
    box([8, 1.5, 8], [0, 1.75, 0], { light: -0.1 }),
    box([1.6, 1.6, 1.6], [0, 0.4, 0], { colour: IRON }),
  ]),
}));
