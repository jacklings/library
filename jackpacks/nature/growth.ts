// High growth one walks through, that covers what lies in it: from further than a step one sees the growth alone.

import { BLOCK, trait, type Maker, type ShapeTrait, type ThingDefinition, type ThingTrait } from '@jacklings/stage';
import * as shapes from './shapes/index.ts';

/** Ground, with what grows on it: each place a little thicker or thinner than the next. */
const growth = (called: string, shape: ShapeTrait): ThingDefinition => ({
  what: BLOCK, called, fixed: true, falls: false, covers: true, look: { shape },
  on: { appears: (stage, { thing }) => thing.set({ grown: stage.random(0, 3) }) },
});

export const wheat: Maker<ThingTrait, []> = trait.thing('wheat', 'A place of a field of high wheat: one walks through it, and what lies in it is seen only from one step away.', () => growth('wheat', shapes.wheat()));
export const reeds: Maker<ThingTrait, []> = trait.thing('reeds', 'A place of a belt of high reeds: one walks through it, and what lies in it is seen only from one step away.', () => growth('reeds', shapes.reedBed()));
