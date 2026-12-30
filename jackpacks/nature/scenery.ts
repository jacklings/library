// What only stands about: no verb does anything to it, and nothing comes of it.

import { BLOCK, trait, type Maker, type ThingTrait } from '@jacklings/stage';
import { GROUND } from './ground.ts';
import * as shapes from './shapes/index.ts';

export const leafTree: Maker<ThingTrait, []> = trait.thing('leaf-tree', 'A tree with leaves that only stands there, on fertile ground: it bears nothing, and cannot be chopped down.', () => ({
  what: BLOCK, called: 'tree', fixed: true, soft: true, needs: [GROUND], look: { shape: shapes.leafTree(), colour: '#4b8a3a' },
}));

export const sheaf: Maker<ThingTrait, []> = trait.thing('sheaf', 'A sheaf of cut wheat that only stands there.', () => ({
  what: BLOCK, called: 'sheaf of wheat', fixed: true, soft: true, look: { shape: shapes.sheaf(), colour: '#d3a640' },
}));
