// High growth one walks through, that covers what lies in it: from further than a step one sees the growth alone.

import { GROWTH, trait, type Maker, type ShapeTrait, type ThingDefinition, type ThingTrait } from '@jacklings/stage';
import { GROUND, WET, watered } from './ground.ts';
import * as shapes from './shapes/index.ts';

/** How thick it grows at most, as its fact `grown`: each place a little thicker or thinner than the next. */
const THICK = 2;

/** `thirst`: far from water it grows thinner, until nothing is left. */
interface Growing { thirst?: boolean }

const THIRST = watered({
  worse: (stage, { thing }) => (thing.grown ? thing.set({ grown: thing.grown - 1 }) : stage.remove(thing)),
  better: (_stage, { thing }) => thing.set({ grown: thing.grown + 1 }),
});

const growth = (called: string, shape: ShapeTrait, { thirst }: Growing = {}): ThingDefinition => ({
  what: GROWTH, called, covers: true, needs: [GROUND, ...thirst ? [THIRST] : []], look: { shape },
  on: { appears: (stage, { thing }) => thing.set({ grown: stage.random(0, THICK + 1) }) },
});

const DRYING = `With thirst, it stays only near water, within ${WET} steps: further off, it thins out until nothing is left; with water near again, it thickens.`;

export const wheat: Maker<ThingTrait, [options?: Growing]> = trait.thing('wheat', `High wheat, on fertile ground: one walks through it, and what lies in it is seen only from one step away. ${DRYING}`, (growing?: Growing) => growth('wheat', shapes.wheat(), growing));
export const reeds: Maker<ThingTrait, [options?: Growing]> = trait.thing('reeds', `A belt of high reeds, on fertile ground: one walks through it, and what lies in it is seen only from one step away. ${DRYING}`, (growing?: Growing) => growth('reeds', shapes.reedBed(), growing));
