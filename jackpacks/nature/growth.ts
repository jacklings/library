// High growth one walks through, that covers what lies in it: from further than a step one sees the growth alone.

import { GROWTH, trait, type Maker, type ShapeTrait, type ThingDefinition, type ThingTrait } from '@jacklings/stage';
import * as shapes from './shapes/index.ts';

/** Each place a little thicker or thinner than the next. */
const growth = (called: string, shape: ShapeTrait): ThingDefinition => ({
  what: GROWTH, called, covers: true, needs: { below: 'fertile' }, look: { shape },
  on: { appears: (stage, { thing }) => thing.set({ grown: stage.random(0, 3) }) },
});

export const wheat: Maker<ThingTrait, []> = trait.thing('wheat', 'High wheat, on fertile ground: one walks through it, and what lies in it is seen only from one step away.', () => growth('wheat', shapes.wheat()));
export const reeds: Maker<ThingTrait, []> = trait.thing('reeds', 'High reeds, on fertile ground: one walks through them, and what lies in them is seen only from one step away.', () => growth('reeds', shapes.reedBed()));
