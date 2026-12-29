// The things of nature: the ground and the water, trees that bear apples, dry out without water and burn,
// bushes with poison berries, and rabbits. What a verb does to one, it says by the verb's name: `chop`,
// `dig`, `fire`, `eat`. A jackling's `strength` fact, if it has one, is what an apple gives, and digging and
// chopping cost. A berry makes the one who eats it `sick`, a fact an apple takes away: what being sick does, the stage says.

import { BLOCK, CREATURE, ITEM, SIDES, cellKey, isBody, sideOf, trait, type ActAnswer, type Body, type Cell, type Deed, type Handle, type Maker, type Option, type Place, type Stage, type ThingDefinition, type ThingTrait } from '@jacklings/stage';
import * as shapes from './shapes/index.ts';
import { isWater } from './water.ts';

/** Strength a jackling has at most, and an apple gives. */
export const STRENGTH = { full: 20, apple: 6 };

/** How high a trunk is. */
const TRUNK = 2;
const MOST_TREES = 40;
/** The most things on a cell that apples or berries fall on. */
const PILE = 3;
/** How far an apple falls from its tree at most. */
const FALLS = 2;
const BURNS = 10;
/** Seconds until a fire may spread, to trees within SPARKS steps, to each with the chance CATCH. */
const CATCHES = 4;
const SPARKS = 2;
const CATCH = 0.6;
/** Steps from water within which a tree has enough of it. */
const WET = 5;
/** Seconds, more or less, until a tree is one stage drier, or greener. */
const DRIES = 100;
const ROTS = 180;
/** How far a rabbit smells apples. */
const SMELL = 3;

/** A tree's crown, from green to dry. Past the last the tree is dead: a bare trunk. */
const CROWNS = [
  { kind: 'tree', colour: '#2f7d32', called: 'tree', sign: 'T', said: '' },
  { kind: 'drying', colour: '#a9a43c', called: 'drying tree', sign: 'D', said: 'is drying out' },
  { kind: 'withered', colour: '#8a6d3b', called: 'withered tree', sign: 'd', said: 'has withered' },
] as const;
const isCrown = (kind: string) => CROWNS.some(crown => crown.kind === kind);

/** Where trees stand, as the stage's fact `trees`. */
const trees = (stage: Stage): string[] => (stage.fact('trees') as string[] | undefined) ?? [];
const planted = (stage: Stage, cell: Cell) => stage.set({ trees: [...new Set([...trees(stage), cellKey(cell)])] });
const felled = (stage: Stage, cell: Cell) => stage.set({ trees: trees(stage).filter(key => key !== cellKey(cell)) });

const same = (a: readonly number[], b: readonly number[]) => a.every((n, i) => n === b[i]);
const cellOf = (at: Place): Cell => [at[0], at[1]];
const isTree = (stage: Stage, cell: Cell) => stage.column(cell).some(([, kind]) => kind === 'trunk' || kind === 'sapling');
/** Trees never stand next to each other, so there is always a way between them. */
export const crowded = (stage: Stage, cell: Cell): boolean => stage.square(3, cell).some(near => isTree(stage, near));
const DROWN = 'You are in the water. You drown.';

const refuse = (told: string): ActAnswer => ({ told, refused: true });

function tire(me: Body): void {
  if (me.strength !== undefined) me.set({ strength: me.strength - 1 });
}

function tellOfTree(stage: Stage, cell: Cell, what: string): void {
  for (const body of stage.present().filter(found => stage.sees(found, cell))) stage.tell(body, `The tree at ${stage.said(body, cell)} ${what}.`);
}

/** A tree on the ground at `from`: its trunk, and its crown on top. */
export function grow(stage: Stage, [x, y, from]: Place): void {
  for (let z = from; z < from + TRUNK; z++) stage.place('trunk', [x, y, z]);
  stage.place('tree', [x, y, from + TRUNK]);
  planted(stage, [x, y]);
}

/** A crown a step drier far from water, or greener near it, for as long as the tree lives; green again, the tree thirsts anew. Not all trees at the same moment: trees are not clocks. */
function thirsts(stage: Stage, crown: Handle): void {
  crown.after(DRIES * (0.75 + stage.random() * 0.5), () => {
    const at = crown.at!, cell = cellOf(at), now = CROWNS.findIndex(found => found.kind === crown.kind);
    const next = now + (stage.disc(WET, cell).some(near => isWater(stage, near)) ? -1 : 1);
    if (next < 0) return thirsts(stage, crown);
    if (next < CROWNS.length) {
      const placed = stage.place(CROWNS[next]!.kind, at);
      if (next) thirsts(stage, placed);
    } else {
      stage.remove(crown);
      felled(stage, cell);
    }
    tellOfTree(stage, cell, next === CROWNS.length ? 'has died' : next < now ? 'is greener again' : CROWNS[next]!.said);
  });
}

/** A plant drops what it bears up to `far` steps to a side, or on the nearest cell to there that has room. */
function bears(stage: Stage, plant: Handle, kind: string, far: number): void {
  plant.every(30, () => {
    if (stage.random() > 0.35) return;
    const from = cellOf(plant.at!), [dx, dy] = Object.values(SIDES)[stage.random(0, 4)]!, steps = 1 + stage.random(0, far);
    const side: Cell = [from[0] + dx * steps, from[1] + dy * steps];
    const room = (cell: Cell) => stage.standable(cell) && stage.items(cell).length < PILE;
    const near = stage.square(2 * far + 1, from).filter(cell => !same(cell, from) && room(cell))
      .sort((a, b) => Math.hypot(a[0] - side[0], a[1] - side[1]) - Math.hypot(b[0] - side[0], b[1] - side[1]));
    if (near[0]) stage.place(kind, near[0]);
  });
}

function growOver(soil: Handle, stage: Stage): void {
  soil.after(60, () => {
    const [x, y, z] = soil.at!;
    if (!stage.block([x, y, z + 1])) stage.place('grass', soil.at!);
  });
}

/** What is dug out is held as a block of its kind, or `as` another: grass comes out as soil. */
const dugOut = (as?: string): Deed => (stage, { thing, by }) => {
  const me = by!, [x, y, z] = thing.at!, there = stage.bodyAt([x, y, z + 1]);
  if (me.hand) return refuse('Your hands are full.');
  if (there && there !== me) return refuse('Somebody stands there.');
  const dug = as ?? thing.kind, below = stage.block([x, y, z - 1]);
  stage.remove(thing);
  if (below?.kind === 'soil') growOver(below, stage);
  stage.hold(me, dug);
  tire(me);
  const standing = stage.standing(me), flowed = stage.block([x, y, z])?.kind === 'water';
  return { told: `You dug out the ground at ${stage.said(me, [x, y])}. You hold ${stage.a(dug)} now.${standing && ` ${standing}`}${flowed ? ' Water flows in.' : ''}` };
};

const chopped: Deed = (stage, { thing, by }) => {
  const cell = cellOf(thing.at!), [x, y] = cell, column = stage.column(cell), stem = column.filter(([, kind]) => kind === 'trunk');
  for (const [z, kind] of column) if (isCrown(kind)) stage.remove(stage.block([x, y, z])!);
  for (const [z] of stem) stage.place('wood', [x, y, z]);
  felled(stage, cell);
  tire(by!);
  return { told: `You chopped down the tree at ${stage.said(by!, cell)}. Its trunk stands there as wood, ${stem.length} blocks high.` };
};

const cleared: Deed = (stage, { thing, by }) => {
  stage.remove(thing);
  tire(by!);
  return { told: `You chopped down the bush at ${stage.said(by!, cellOf(thing.at!))}. Nothing is left of it.` };
};

/** A dead tree has the flames on its trunk, unless somebody stands there: flames are nothing to stand on. */
function ignite(stage: Stage, cell: Cell): void {
  const [x, y] = cell, column = stage.column(cell);
  const green = column.find(([, kind]) => isCrown(kind) || kind === 'sapling');
  const stem = column.findLast(([, kind]) => kind === 'trunk'), over: Place | undefined = stem && [x, y, stem[0] + 1];
  if (!green && (!over || !stage.open(over) || stage.bodyAt(over))) return;
  const flames = stage.place('flames', green ? [x, y, green[0]] : over!);
  tellOfTree(stage, cell, 'is on fire');
  flames.after(CATCHES, () => {
    for (const near of stage.square(2 * SPARKS + 1, cell))
      if (!same(near, cell) && isTree(stage, near) && stage.random() < CATCH) ignite(stage, near);
  });
  flames.after(BURNS, () => {
    const burned = stage.column(cell).filter(([, kind]) => kind === 'trunk' || kind === 'flames').sort((a, b) => b[0] - a[0]);
    for (const [z] of burned) stage.remove(stage.block([x, y, z])!);
    felled(stage, cell);
    const stoodOn = burned.length ? stage.block([x, y, burned.at(-1)![0] - 1]) : undefined;
    if (stoodOn?.kind === 'grass') stage.place('soil', stoodOn.at!);
  });
}

const setOnFire: Deed = (stage, { thing, by }) => {
  const cell = cellOf(thing.at!);
  if (stage.bodyAt(cell)) return refuse('Somebody stands on it.');
  ignite(stage, cell);
  return { told: `You set the tree at ${stage.said(by!, cell)} on fire.` };
};

const ground = { falls: false, fixed: true, sticky: true } as const;

export const water: Maker<ThingTrait, []> = trait.thing('water', 'Water: who gets into it drowns; it flows into what is dug out next to it, unless somebody stands in its way, and a block put into it sinks to its floor.', () => ({
  what: BLOCK, called: 'water', liquid: true, look: { colour: '#3d7fa6' },
  on: {
    entered: (_stage, { entering }) => { if (entering && isBody(entering) && entering.alive) entering.die('drowned', DROWN); },
  },
}));

export const stone: Maker<ThingTrait, []> = trait.thing('stone', 'Stone: too hard to dig.', () => ({
  what: BLOCK, ...ground, called: 'stone', look: { colour: '#7d8288' }, on: { dig: 'The stone is too hard to dig.', fire: 'Stone does not burn.' },
}));

export const soil: Maker<ThingTrait, []> = trait.thing('soil', 'Soil: dug out, it is carried as a block; bare, it grows over with grass after a while.', () => ({
  what: BLOCK, ...ground, called: 'block of soil', look: { colour: '#7a5536' },
  on: {
    dig: dugOut(),
    fire: 'Soil does not burn.',
    appears: (stage, { thing }) => void (stage.block([thing.at![0], thing.at![1], thing.at![2] + 1]) || growOver(thing, stage)),
  },
  brings: [grass],
}));

export const grass: Maker<ThingTrait, []> = trait.thing('grass', 'Grass over soil: dug out, it comes out as soil.', () => ({
  what: BLOCK, ...ground, called: 'block of grass', look: { colour: '#4f8f34' },
  on: { dig: dugOut('soil'), fire: 'The grass is too green to burn.' },
  brings: [soil],
}));

export const sand: Maker<ThingTrait, []> = trait.thing('sand', 'Sand, as along the sea: it can be dug out.', () => ({
  what: BLOCK, ...ground, called: 'block of sand', look: { colour: '#d8c48a' }, on: { dig: dugOut(), fire: 'Sand does not burn.' },
}));

export const wood: Maker<ThingTrait, []> = trait.thing('wood', 'Wood, what is left of a tree chopped down: blocks to take away and build with.', () => ({
  what: BLOCK, called: 'block of wood', sign: 'W', sticky: true,
  look: { colour: '#a97c4a' }, on: { fire: 'The wood is too fresh to burn.' },
}));

export const trunk: Maker<ThingTrait, []> = trait.thing('trunk', 'The trunk of a tree, under its crown; bare, the tree is dead. It can be chopped down to wood, and burns.', () => ({
  what: BLOCK, ...ground, called: 'dead tree', sign: 'X',
  look: { shape: shapes.trunk(), colour: '#6b4a2e' }, on: { chop: chopped, fire: setOnFire },
  brings: [wood, flames],
}));

const crown = ({ kind: _, colour, called, sign }: typeof CROWNS[number], more: { on?: ThingTrait['on']; brings?: Maker[] } = {}): ThingDefinition => ({
  what: BLOCK, ...ground, called, sign, soft: true as const, look: { shape: shapes.treetop(), colour },
  ...more.brings && { brings: more.brings },
  on: { chop: chopped, fire: setOnFire, ...more.on },
});

/** `thirst`: far from water, it dries out and dies. */
export const tree: Maker<ThingTrait, [options?: { thirst?: Option<boolean> }]> = trait.thing('tree', `A tree: its green crown on a trunk ${TRUNK} high. It drops apples now and then; it can be chopped down to wood, and burns. With thirst, it needs water within ${WET} steps: further from it, it dries out, withers and dies; with water near again, it turns green.`, ({ thirst = false }: { thirst?: Option<boolean> } = {}) => crown(CROWNS[0], {
  on: {
    appears: (stage, { thing }) => {
      if (stage.option(thirst)) thirsts(stage, thing);
      bears(stage, thing, 'apple', FALLS);
    },
  },
  brings: [drying, withered, trunk, wood, flames, apple],
}));

export const drying: Maker<ThingTrait, []> = trait.thing('drying', 'A tree drying out, far from water: it drops no apples.', () => crown(CROWNS[1]));
export const withered: Maker<ThingTrait, []> = trait.thing('withered', 'A withered tree: next it dies, unless water is near.', () => crown(CROWNS[2]));

export const bush: Maker<ThingTrait, []> = trait.thing('bush', 'A bush that drops poison berries; chopped down, nothing is left of it.', () => ({
  what: BLOCK, ...ground, called: 'bush', sign: 'B', soft: true,
  look: { shape: shapes.bush(), colour: '#3f6b3a' },
  on: { chop: cleared, fire: 'It is too green to burn.', appears: (stage, { thing }) => bears(stage, thing, 'berry', 1) },
  brings: [berry],
}));

export const flames: Maker<ThingTrait, []> = trait.thing('flames', 'A tree burning down: it may set the trees near it on fire; where it stood on grass, soil is left.', () => ({
  what: BLOCK, ...ground, called: 'burning tree', sign: 'F', soft: true,
  look: { shape: shapes.flames(), colour: '#e8692a' }, on: { chop: 'It burns.', fire: 'It burns already.' },
  brings: [soil],
}));

export const sapling: Maker<ThingTrait, []> = trait.thing('sapling', 'A young tree, grown from an apple: it grows into a tree where it has room.', () => ({
  what: BLOCK, ...ground, called: 'young tree', sign: 't', soft: true,
  look: { shape: shapes.sprout(), colour: '#7bbf5a' },
  on: {
    chop: 'It is too young to give wood.',
    fire: setOnFire,
    appears: (stage, { thing }) => thing.every(90, () => {
      const [x, y, z] = thing.at!;
      if (Array.from({ length: TRUNK }, (_, up) => z + 1 + up).every(level => !stage.block([x, y, level]))) grow(stage, [x, y, z]);
    }),
  },
  brings: [tree, flames],
}));

export const apple: Maker<ThingTrait, []> = trait.thing('apple', 'An apple: eaten, it gives strength and heals one who is sick; left lying on grass or soil, it grows into a young tree.', () => ({
  what: ITEM, called: 'apple', look: { shape: shapes.apple(), colour: '#c0392b' },
  on: {
    eat(stage, { thing, by }) {
      const me = by!, sick = !!me.sick, weak = me.strength !== undefined && me.strength < STRENGTH.full;
      if (me.strength !== undefined && !weak && !sick) return refuse('You are not hungry.');
      stage.remove(thing);
      if (weak) me.set({ strength: Math.min(STRENGTH.full, me.strength + STRENGTH.apple) });
      if (sick) me.set({ sick: null });
      return { told: ['You ate the apple.', weak && 'You feel stronger.', sick && 'You do not feel sick any more.'].filter(Boolean).join(' ') };
    },
    appears: (stage, { thing }) => {
      const at = thing.at!;
      thing.after(120, () => {
        const cell = cellOf(at), under = stage.block([at[0], at[1], at[2] - 1]);
        const lies = !!thing.at && same(thing.at, at), room = trees(stage).length < MOST_TREES && !stage.bodyAt(at) && !crowded(stage, cell);
        if (!lies || !room || (under?.kind !== 'soil' && under?.kind !== 'grass')) return;
        for (const other of stage.items(at)) stage.remove(other);
        stage.place('sapling', at);
        planted(stage, cell);
      });
    },
  },
  brings: [sapling],
}));

export const berry: Maker<ThingTrait, []> = trait.thing('berry', 'A poison berry: eaten, it makes one sick until an apple heals it; it rots away a few minutes after it fell, even in a hand.', () => ({
  what: ITEM, called: 'berry', look: { shape: shapes.berry(), colour: '#5b3a8c' },
  on: {
    eat(stage, { thing, by }) {
      const me = by!, was = !!me.sick;
      stage.remove(thing);
      me.set({ sick: true });
      return { told: was ? 'You ate the berry. It tastes bitter.' : 'You ate the berry. It tastes bitter. You feel sick.' };
    },
    // It rots from when it first fell, not from when it was last put down.
    appears: (stage, { thing }) => {
      if (thing.rotting) return;
      thing.set({ rotting: true });
      thing.after(ROTS, () => stage.remove(thing));
    },
  },
}));

export const rabbit: Maker<ThingTrait, []> = trait.thing('rabbit', 'A rabbit: it goes for apples that lie near it and eats them; else it hops about.', () => ({
  what: CREATURE, called: 'rabbit', abilities: { climbs: 1 }, look: { shape: shapes.rabbit(), colour: '#d8d2c4' },
  on: {
    appears: (stage, { thing: me }) => me.every(4, () => {
      const apple = stage.items(me.at).find(item => item.kind === 'apple');
      if (apple) return stage.remove(apple);
      const [x, y] = me.cell, smelled = stage.square(2 * SMELL + 1, me.cell)
        .filter(found => stage.items(found).some(item => item.kind === 'apple'))
        .sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0];
      const dx = smelled ? smelled[0] - x : 0, dy = smelled ? smelled[1] - y : 0;
      const towards = sideOf(dx, dy);
      const step = stage.stepTo(me, stage.next(me.cell, smelled ? towards : Object.keys(SIDES)[stage.random(0, 4)]!));
      const to = 'to' in step ? step.to : undefined;
      if (to && me.at[2] - to[2] <= 1 && !stage.bodyAt(to) && !stage.block(to)) {
        stage.turn(me, [to[0] - x, to[1] - y]);
        stage.move(me, to);
      }
    }),
  },
}));
