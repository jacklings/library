// What one sits on at a camp: a log, and a hammock between its posts. Nobody carries them, and others walk over them.
// The front of each, where one who sits looks, is its shape's.

import { box, shape } from '@jacklings/looks';
import { ITEM, trait } from '@jacklings/stage';
import { CUT, DARK_WOOD, ROPE, WOOD } from './parts.ts';

export const lyingTrunk = trait.shape('lying-trunk', 'A thick trunk, lying, a branch cut short.', () => ({
  shape: shape([
    box([13, 6, 6], [0, 3, 0], { round: 1.6 }),
    box([0.4, 4, 4], [6.5, 3, 0], { colour: CUT, round: 0.2 }),
    box([0.4, 4, 4], [-6.5, 3, 0], { colour: CUT, round: 0.2 }),
    box([2, 2, 2.4], [-3.5, 4, -3.6], { light: -0.12 }),
  ]),
}));

export const hungCloth = trait.shape('hung-cloth', 'A cloth hung by ropes between two posts.', () => ({
  shape: shape([
    ...[-14, 14].map(x => box([2.4, 18, 2.4], [x, 9, 0], { colour: WOOD })),
    ...[-1, 1].flatMap(x => [
      box([3, 0.8, 0.8], [x * 11.6, 13, 0], { colour: ROPE }),
      box([2, 4, 4], [x * 9.4, 11, 0]),
      box([2.6, 4, 5], [x * 7.4, 8, 0]),
    ]),
    box([13, 1.6, 6], [0, 6, 0], { light: 0.08 }),
  ]),
}));

export const log = trait.thing('log', 'A log, lying, that one can sit on.', () => ({
  what: ITEM, called: 'log', seat: 6 / 16, look: { shape: lyingTrunk(), colour: DARK_WOOD }, on: { take: 'The log is too heavy to carry.' },
}));

export const hammock = trait.thing('hammock', 'A hammock between two posts that one can sit in, wider than a block.', () => ({
  what: ITEM, called: 'hammock', seat: 6.8 / 16, look: { shape: hungCloth(), colour: '#c8553d' }, on: { take: 'The hammock is tied to its posts.' },
}));
