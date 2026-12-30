// What closes a house and its garden: a door, a window, a wall of stones, a fence. The colour of the door, the window's
// frame, the stones and the fence is the thing's that wears it.

import { box, shape } from '@jacklings/looks';
import { trait } from '@jacklings/stage';
import { GLASS, GOLD, MOSS, rails, WOOD } from './parts.ts';

export const door = trait.shape('door', 'A door of planks in its frame, with a golden knob.', () => ({
  shape: shape([
    box([2, 32, 3], [-7, 8, 0], { light: -0.15 }),
    box([2, 32, 3], [7, 8, 0], { light: -0.15 }),
    box([16, 2, 3], [0, 23, 0], { light: -0.15 }),
    box([12, 29.5, 1.5], [0, 6.75, 0]),
    box([0.4, 29.5, 1.7], [-2, 6.75, 0], { light: -0.2 }),
    box([0.4, 29.5, 1.7], [2, 6.75, 0], { light: -0.2 }),
    box([1, 1, 1.2], [4.5, 6, 1.2], { colour: GOLD }),
  ]),
}));

export const window = trait.shape('window', 'A window of four panes in its frame, with a sill.', () => ({
  shape: shape([
    ...[-7, 7].map(x => box([2, 16, 3], [x, 0, 0], { light: -0.15 })),
    ...[-7, 7].map(y => box([15.6, 2, 2.8], [0, y, 0], { light: -0.15 })),
    box([1.2, 13, 1.8], [0, 0, 0]),
    box([13, 1.2, 1.6], [0, 0, 0]),
    box([13, 13, 0.6], [0, 0, 0], { colour: GLASS }),
    box([0.9, 4, 0.9], [-4.4, 3.4, 0], { colour: GLASS, light: 0.6 }),
    box([0.9, 4, 0.9], [2, -3, 0], { colour: GLASS, light: 0.6 }),
    box([16, 1.2, 5], [0, -6.2, 0.6]),
  ], { colour: WOOD }),
}));

/** The layers of a wall from below: where the stones of each meet, along the wall and across it, and how light its four stones are. */
const LAYERS: [along: number, across: number, light: number[]][] = [
  [-1.6, 1.2, [-0.12, 0.06, 0, -0.18]], [2.4, -1, [0.08, -0.1, -0.04, 0.12]], [-3, -1.8, [-0.02, 0.14, -0.16, 0.04]], [1, 2, [0.1, -0.06, 0.16, -0.08]],
];

export const stoneWall = trait.shape('stone-wall', 'A wall of rough stones, with moss on it.', () => ({
  shape: shape([
    ...LAYERS.flatMap(([along, across, light], layer) => light.map((one, at) => {
      const [east, north] = [at % 2, at >> 1], [wide, deep] = [east ? 8 - along : 8 + along, north ? 8 - across : 8 + across];
      return box([wide - 0.3, 3.8, deep - 0.3], [east ? 8 - wide / 2 : wide / 2 - 8, layer * 4 - 6, north ? 8 - deep / 2 : deep / 2 - 8], { light: one, round: 0.9 });
    })),
    ...([[-4.5, 7.9, 3, 5, 3.4], [3.6, 7.9, -4.4, 4, 5]] as const).map(([x, y, z, wide, deep]) => box([wide, 0.8, deep], [x, y, z], { colour: MOSS, round: 0.3 })),
    box([3, 2.4, 0.6], [-3.4, -6.4, 8], { colour: MOSS, light: -0.1, round: 0.2 }),
  ]),
}));

export const fence = trait.shape('fence', 'A fence post, with rails to each fence beside it.', () => ({
  shape: shape([box([2.5, 14, 2.5], [0, -1, 0]), ...rails([-3, 2])]),
}));
