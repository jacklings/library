// The things of nature: the ground and the water, trees that bear apples, dry out without water and burn,
// bushes with poison berries. What a verb does to one, it says by the verb's name: `chop`,
// `dig`, `fire`, `eat`. A jackling's `strength` fact, if it has one, is what an apple gives, and digging and
// chopping cost. A berry makes the one who eats it `sick`, a fact an apple takes away: what being sick does, the stage says.

import { BLOCK, ITEM, SIDES, cellKey, isBody, trait, type ActAnswer, type Body, type Cell, type Deed, type Event, type Events, type Handle, type Happened, type Maker, type Place, type Stage, type ThingDefinition, type ThingTrait } from '@jacklings/stage';
import { GROUND, WET, watered } from './ground.ts';
import * as shapes from './shapes/index.ts';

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
const ROTS = 180;

/** A tree's crown, from green to dry. Past the last the tree is dead: its trunk is `dead`. `said`: as the tree gets there. */
const CROWNS = [
  { kind: 'tree', colour: '#2f7d32', called: 'tree', sign: 'T', said: '' },
  { kind: 'drying', colour: '#a9a43c', called: 'drying tree', sign: 'D', said: 'is drying out' },
  { kind: 'withered', colour: '#8a6d3b', called: 'withered tree', sign: 'd', said: 'has withered' },
] as const;
const isCrown = (kind: string) => CROWNS.some(crown => crown.kind === kind);
/** A tree's trunk, under its crown or bare. */
const isTrunk = (kind: string) => kind === 'trunk' || kind === 'dead';
/** What each part of a tree may be meant by, whatever it is called. */
const PART = 'tree trunk';

/** Where trees stand and live, as the stage's fact `trees`. */
const trees = (stage: Stage): string[] => (stage.fact('trees') as string[] | undefined) ?? [];

const same = (a: readonly number[], b: readonly number[]) => a.every((n, i) => n === b[i]);
const cellOf = (at: Place): Cell => [at[0], at[1]];
/** A tree is counted while it lives, whatever state it is in. */
const counted: Event = (stage, { thing }) => stage.set({ trees: [...new Set([...trees(stage), cellKey(cellOf(thing.at!))])] });
const uncounted: Event = (stage, { thing }) => stage.set({ trees: trees(stage).filter(key => key !== cellKey(cellOf(thing.at!))) });
const isTree = (stage: Stage, cell: Cell) => stage.column(cell).some(([, kind]) => isTrunk(kind) || kind === 'sapling');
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
}

/** A crown becomes the one so many steps drier, or greener; past the last the tree is dead. */
const turns = (steps: 1 | -1, said?: string): Event => (stage, { thing }) => {
  const at = thing.at!, next = CROWNS[CROWNS.findIndex(({ kind }) => kind === thing.kind) + steps];
  if (next) stage.place(next.kind, at);
  else {
    stage.remove(thing);
    for (const [z, kind] of stage.column(cellOf(at))) if (isTrunk(kind)) stage.place('dead', [at[0], at[1], z]);
  }
  tellOfTree(stage, cellOf(at), said ?? next?.said ?? 'has died');
};
/** Far from water a tree dries out and dies; near it again, it turns green. */
const THIRST = watered({ worse: turns(1), better: turns(-1, 'is greener again') });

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
  const cell = cellOf(thing.at!), [x, y] = cell, column = stage.column(cell), stem = column.filter(([, kind]) => isTrunk(kind));
  for (const [z, kind] of column) if (isCrown(kind)) stage.remove(stage.block([x, y, z])!);
  for (const [z] of stem) stage.place('wood', [x, y, z]);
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
  const stem = column.findLast(([, kind]) => isTrunk(kind)), over: Place | undefined = stem && [x, y, stem[0] + 1];
  if (!green && (!over || !stage.open(over) || stage.bodyAt(over))) return;
  const flames = stage.place('flames', green ? [x, y, green[0]] : over!);
  tellOfTree(stage, cell, 'is on fire');
  flames.after(CATCHES, () => {
    for (const near of stage.square(2 * SPARKS + 1, cell))
      if (!same(near, cell) && isTree(stage, near) && stage.random() < CATCH) ignite(stage, near);
  });
  flames.after(BURNS, () => {
    const burned = stage.column(cell).filter(([, kind]) => isTrunk(kind) || kind === 'flames').sort((a, b) => b[0] - a[0]);
    for (const [z] of burned) stage.remove(stage.block([x, y, z])!);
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
  what: BLOCK, ...ground, fertile: true, called: 'block of soil', look: { colour: '#7a5536' },
  on: {
    dig: dugOut(),
    fire: 'Soil does not burn.',
    appears: (stage, { thing }) => void (stage.block([thing.at![0], thing.at![1], thing.at![2] + 1]) || growOver(thing, stage)),
  },
  brings: [grass],
}));

export const grass: Maker<ThingTrait, []> = trait.thing('grass', 'Grass over soil: dug out, it comes out as soil.', () => ({
  what: BLOCK, ...ground, fertile: true, called: 'block of grass', look: { colour: '#4f8f34' },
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

const stem = (called: string, sign: string) => ({
  what: BLOCK, ...ground, fertile: true, needs: [GROUND], called, also: PART, sign,
  look: { shape: shapes.trunk(), colour: '#6b4a2e' }, on: { chop: chopped, fire: setOnFire },
  brings: [wood, flames],
} as const);

export const trunk: Maker<ThingTrait, []> = trait.thing('trunk', 'The trunk of a tree, under its crown. It can be chopped down to wood, and burns.', () => stem('trunk', 'R'));
export const dead: Maker<ThingTrait, []> = trait.thing('dead', 'A dead tree: its trunk, bare. It can be chopped down to wood, and burns.', () => stem('dead tree', 'X'));

const crown = ({ colour, called, sign }: typeof CROWNS[number], thirst: boolean): ThingDefinition & { on: Events } => ({
  what: BLOCK, ...ground, called, also: PART, sign, soft: true, look: { shape: shapes.treetop(), colour },
  needs: [GROUND, ...thirst ? [THIRST] : []],
  on: { appears: counted, leaves: uncounted, chop: chopped, fire: setOnFire },
});

/** `thirst`: far from water, it dries out and dies. */
export const tree: Maker<ThingTrait, [options?: { thirst?: boolean }]> = trait.thing('tree', `A tree: its green crown on a trunk ${TRUNK} high, on fertile ground. It drops apples now and then; it can be chopped down to wood, and burns. With thirst, it needs water within ${WET} steps: further from it, it dries out, withers and dies; with water near again, it turns green.`, ({ thirst = false }: { thirst?: boolean } = {}) => {
  const green = crown(CROWNS[0], thirst);
  return {
    ...green,
    on: { ...green.on, appears: (stage: Stage, happened: Happened) => { counted(stage, happened); bears(stage, happened.thing, 'apple', FALLS); } },
    brings: [...thirst ? [drying, withered, dead] : [], trunk, wood, flames, apple],
  };
});

export const drying: Maker<ThingTrait, []> = trait.thing('drying', 'A tree drying out, far from water: it drops no apples.', () => crown(CROWNS[1], true));
export const withered: Maker<ThingTrait, []> = trait.thing('withered', 'A withered tree: next it dies, unless water is near.', () => crown(CROWNS[2], true));

export const bush: Maker<ThingTrait, []> = trait.thing('bush', 'A bush on fertile ground that drops poison berries; chopped down, nothing is left of it.', () => ({
  what: BLOCK, ...ground, called: 'bush', sign: 'B', soft: true, needs: [GROUND],
  look: { shape: shapes.bush(), colour: '#3f6b3a' },
  on: { chop: cleared, fire: 'It is too green to burn.', appears: (stage, { thing }) => bears(stage, thing, 'berry', 1) },
  brings: [berry],
}));

export const flames: Maker<ThingTrait, []> = trait.thing('flames', 'A tree burning down: it may set the trees near it on fire; where it stood on grass, soil is left.', () => ({
  what: BLOCK, ...ground, called: 'burning tree', sign: 'F', soft: true, needs: [GROUND],
  look: { shape: shapes.flames(), colour: '#e8692a' }, on: { leaves: uncounted, chop: 'It burns.', fire: 'It burns already.' },
  brings: [soil],
}));

export const sapling: Maker<ThingTrait, []> = trait.thing('sapling', 'A young tree, grown from an apple: it grows into a tree where it has room.', () => ({
  what: BLOCK, ...ground, called: 'young tree', sign: 't', soft: true, needs: [GROUND],
  look: { shape: shapes.sprout(), colour: '#7bbf5a' },
  on: {
    chop: 'It is too young to give wood.',
    fire: setOnFire,
    leaves: uncounted,
    appears: (stage, { thing }) => {
      counted(stage, { thing });
      thing.every(90, () => {
        const [x, y, z] = thing.at!;
        if (Array.from({ length: TRUNK }, (_, up) => z + 1 + up).every(level => !stage.block([x, y, level]))) grow(stage, [x, y, z]);
      });
    },
  },
  brings: [tree, flames],
}));

export const apple: Maker<ThingTrait, []> = trait.thing('apple', 'An apple: eaten, it gives strength and heals one who is sick; left lying on fertile ground, it grows into a young tree.', () => ({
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
        const cell = cellOf(at);
        const lies = !!thing.at && same(thing.at, at), room = trees(stage).length < MOST_TREES && !stage.bodyAt(at) && !crowded(stage, cell);
        if (!lies || !room || !stage.stays('sapling', at)) return;
        for (const other of stage.items(at)) stage.remove(other);
        stage.place('sapling', at);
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
