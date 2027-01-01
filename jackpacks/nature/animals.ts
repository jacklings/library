// The animals of nature: each wanders about, a step at a time, at its own pace, and the scene's chance says where to. A
// rabbit goes for apples besides.

import { CREATURE, SIDES, sideOf, trait, type Body, type Cell, type Handle, type Maker, type ShapeTrait, type Stage, type ThingDefinition, type ThingTrait } from '@jacklings/stage';
import * as shapes from './shapes/index.ts';

/** How far a rabbit smells apples. */
const SMELL = 3;

/** `within`: the cells it keeps to, usually all. `quiet`: whether it wakes nobody as it comes into sight. */
export interface Roaming { within?: (cell: Cell) => boolean; quiet?: boolean }

export interface Animal extends Roaming {
  called: string;
  shape: ShapeTrait;
  colour: string;
  /** Levels it goes up in a step. */
  climbs?: number;
  /** Seconds from one step to the next. */
  every: number;
  /** How often it stands still instead of the step: 0 never, 1 always. */
  stands?: number;
  /** What it does before it wanders: the cell it goes for, or `busy`, and it takes no step. */
  first?: (stage: Stage, me: Body) => Cell | 'busy' | undefined;
}

const isSeat = (stage: Stage, thing: Handle): boolean => stage.thingOf(thing)?.seat !== undefined;

/** A step to the next cell, if it can stand there and nobody does: not down a cliff, nor onto a seat. */
function steps(stage: Stage, me: Body, side: string, within: (cell: Cell) => boolean): void {
  const cell = stage.next(me.cell, side), step = stage.stepTo(me, cell);
  if (!('to' in step) || within(me.cell) && !within(cell)) return;
  const { to } = step;
  if (me.at[2] - to[2] > 1 || stage.bodyAt(to) || stage.block(to) || stage.items(to).some(item => isSeat(stage, item))) return;
  stage.turn(me, [cell[0] - me.cell[0], cell[1] - me.cell[1]]);
  stage.move(me, to);
}

/** An animal that wanders about, for a thing of a stage's own: `trait.thing('wolf', 'A wolf.', () => wandering({ called: 'wolf', … }))`. */
export const wandering = ({ called, shape, colour, climbs = 1, every, stands = 0, first, within = () => true, quiet = true }: Animal): ThingDefinition => ({
  what: CREATURE, called, abilities: { climbs }, ...quiet && { quiet }, look: { shape, colour },
  on: {
    appears: (stage, { thing: me }) => me.every(every, () => {
      const goal = first?.(stage, me);
      if (goal === 'busy' || !goal && stands && stage.random() < stands) return;
      steps(stage, me, goal ? sideOf(goal[0] - me.cell[0], goal[1] - me.cell[1]) : Object.keys(SIDES)[stage.random(0, 4)]!, within);
    }),
  },
});

type AnimalMaker = Maker<ThingTrait, [options?: Roaming]>;

export const chicken: AnimalMaker = trait.thing('chicken', 'A chicken that wanders about, pecking.', (roaming: Roaming = {}) => wandering({ called: 'chicken', shape: shapes.chicken(), colour: '#b5733c', every: 3, stands: 0.3, ...roaming }));
export const cow: AnimalMaker = trait.thing('cow', 'A cow that wanders about slowly, grazing.', (roaming: Roaming = {}) => wandering({ called: 'cow', shape: shapes.cow(), colour: '#efe9df', every: 10, stands: 0.6, ...roaming }));
export const deer: AnimalMaker = trait.thing('deer', 'A deer that wanders about, and often stands and looks.', (roaming: Roaming = {}) => wandering({ called: 'deer', shape: shapes.deer(), colour: '#a9713f', every: 6, stands: 0.5, ...roaming }));
export const fox: AnimalMaker = trait.thing('fox', 'A fox that wanders about.', (roaming: Roaming = {}) => wandering({ called: 'fox', shape: shapes.fox(), colour: '#c8642b', every: 4, stands: 0.3, ...roaming }));
export const goat: AnimalMaker = trait.thing('goat', 'A goat that wanders about, two levels up in a step.', (roaming: Roaming = {}) => wandering({ called: 'goat', shape: shapes.goat(), colour: '#d9d2c3', climbs: 2, every: 6, stands: 0.4, ...roaming }));
export const horse: AnimalMaker = trait.thing('horse', 'A horse that wanders about, grazing.', (roaming: Roaming = {}) => wandering({ called: 'horse', shape: shapes.horse(), colour: '#8a5a34', every: 8, stands: 0.5, ...roaming }));
export const pig: AnimalMaker = trait.thing('pig', 'A pig that wanders about, rooting in the ground.', (roaming: Roaming = {}) => wandering({ called: 'pig', shape: shapes.pig(), colour: '#e8aaa0', every: 6, stands: 0.4, ...roaming }));
export const sheep: AnimalMaker = trait.thing('sheep', 'A sheep that wanders about, grazing.', (roaming: Roaming = {}) => wandering({ called: 'sheep', shape: shapes.sheep(), colour: '#eeeae0', every: 8, stands: 0.6, ...roaming }));

/** The rabbit eats the apple where it is, or goes for the nearest it smells. */
function forApples(stage: Stage, me: Body): Cell | 'busy' | undefined {
  const apples = (cell: Cell) => stage.items(cell).some(item => item.kind === 'apple');
  const apple = stage.items(me.at).find(item => item.kind === 'apple');
  if (apple) {
    stage.remove(apple);
    return 'busy';
  }
  const far = ([x, y]: Cell) => Math.hypot(x - me.cell[0], y - me.cell[1]);
  return stage.square(2 * SMELL + 1, me.cell).filter(apples).sort((a, b) => far(a) - far(b))[0];
}

export const rabbit: AnimalMaker = trait.thing('rabbit', 'A rabbit: it goes for apples that lie near it and eats them; else it hops about. Who waits wakes as it comes into sight, unless it is quiet.',
  (roaming: Roaming = {}) => wandering({ called: 'rabbit', shape: shapes.rabbit(), colour: '#d8d2c4', every: 4, first: forApples, quiet: false, ...roaming }));
