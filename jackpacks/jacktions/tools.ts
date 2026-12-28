// Work with tools: chopping with an axe, digging with a shovel, and setting on fire. What each does to a
// thing, the thing says by its `chop`, `dig` and `fire` events.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';

const WOOD = '#8a5a3b', IRON = '#9aa1a8';

export const axe = trait.shape('axe', 'An axe, held as one chops.', () => ({
  shape: shape([box([0.8, 10, 0.8], [0, 0, 0], { colour: WOOD }), box([3, 2.5, 0.6], [1.5, 3.8, 0]), box([1, 3.6, 0.5], [3.2, 3.8, 0], { light: 0.3 })], { colour: IRON }),
}));

export const shovel = trait.shape('shovel', 'A shovel, held as one digs.', () => ({
  shape: shape([box([0.8, 9, 0.8], [0, 1, 0], { colour: WOOD }), box([2.5, 0.8, 0.8], [0, 5.5, 0], { colour: WOOD }), box([3, 4, 0.6], [0, -5, 0])], { colour: IRON }),
}));

export const chop = trait.verb('chop', 'Chop down a tree next to you.', () => ({ look: { icon: 'axe', holds: axe() }, to: 'thing' }));
export const dig = trait.verb('dig', 'Dig out the ground: under you, or next to you.', () => ({ look: { icon: 'shovel', holds: shovel() }, to: 'thing' }));
export const fire = trait.verb('fire', 'Set something on fire.', () => ({ look: { icon: 'flame' }, to: 'thing' }));
