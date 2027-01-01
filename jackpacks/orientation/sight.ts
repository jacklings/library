// Sight as text: every place around a jackling with its height and top block, what lies and stands
// there and what it notices, a single place looked at closely, and what is new in sight since it was
// told last. The map draws the same as a map.

import { JACKLING, cellKey, cellOf, trait, type Body, type Cell, type Event, type Handle, type Option, type Perished, type Stage } from '@jacklings/stage';

/** More places alike than are worth listing. */
const MANY = 4;

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

export const calledBy = (me: Body, thing: Handle | Cell): string => {
  const name = me.names.of(thing);
  return name ? ` called "${name}"` : '';
};

const whereIs = (stage: Stage, me: Body, body: Body) => `${stage.said(me, body.cell)}${body.at[2] ? `, ${body.at[2]} high` : ''}`;
const holding = (stage: Stage, body: Body) => (body.hand ? `, holding ${stage.a(body.hand)}` : '');

const named = (stage: Stage, me: Body, thing: Handle): string => `${stage.a(thing)}${calledBy(me, thing)}`;

function pile(stage: Stage, me: Body, items: Handle[]): string {
  return items.length === 1 ? named(stage, me, items[0]!) : `${items.length} things (on top: ${named(stage, me, items.at(-1)!)})`;
}

/** What it notices about a thing, as the thing says. */
export function noticed(stage: Stage, me: Body, thing: Handle, close: boolean): string | undefined {
  return stage.thingOf(thing)?.seen?.(stage, { thing, by: me, close }) || undefined;
}

const near = (me: Body, cell: Cell): boolean => Math.abs(me.cell[0] - cell[0]) + Math.abs(me.cell[1] - cell[1]) <= 1;

/** What there is to see of a cell besides who stands there: its blocks by level, each as its surface, and what lies on them, from below; the surface of the top one, and its height. */
export interface Sighted { levels: [z: number, kind: string][]; lying: Handle[]; top: Handle | undefined; height: number }

/** The levels of a cell at which a growth covers what lies in it. */
const coveredIn = (stage: Stage, cell: Cell): number[] => stage.column(cell).map(([z]) => z + 1).filter(z => {
  const growth = stage.growth([...cell, z]);
  return growth && stage.thingOf(growth)!.covers;
});
const covers = (stage: Stage, cell: Cell): boolean => coveredIn(stage, cell).length > 0;

/** Of a cell, all; `afar`, what is seen from further than a step: not what lies in a growth that covers. */
function sighted(stage: Stage, cell: Cell, afar: boolean): Sighted {
  const covered = afar ? coveredIn(stage, cell) : [], seen = (z: number) => !covered.includes(z);
  const surfaces = stage.column(cell).flatMap(([z]) => (seen(z) ? [[z, stage.surface([...cell, z])!] as const] : [])), top = surfaces.at(-1);
  return {
    levels: surfaces.map(([z, { kind }]) => [z, kind]), lying: stage.lying(cell).filter(({ at }) => seen(Math.floor(at![2]))),
    top: top?.[1], height: top ? top[0] + 1 : 0,
  };
}

/** What a jackling sees of a cell from where it is. */
export const seenAt = (stage: Stage, me: Body, cell: Cell): Sighted => sighted(stage, cell, !near(me, cell));

/** What it notices of the things of a cell, in sentences. */
export const notices = (stage: Stage, me: Body, cell: Cell, close: boolean, { top, lying } = seenAt(stage, me, cell)): string[] =>
  [...top ? [top] : [], ...lying.slice(-1)].flatMap(thing => noticed(stage, me, thing, close) ?? []);

export function atFeet(stage: Stage, me: Body): string {
  const lying = stage.items(me.at), heap = lying.length ? pile(stage, me, lying) : '';
  return heap ? ` ${heap[0]!.toUpperCase()}${heap.slice(1)} ${lying.length === 1 ? 'lies' : 'lie'} at your feet.` : '';
}

/** A cell as it is seen from afar: its height and top block, what lies on it, the names it has, what one notices there. */
function described(stage: Stage, me: Body, cell: Cell, seen = seenAt(stage, me, cell)): string {
  const { top, lying, height } = seen, place = me.names.of(cell);
  if (!top) return 'nothing: the world ends there';
  return `${height}, ${named(stage, me, top)}`
    + (lying.length ? `, with ${pile(stage, me, lying)} on top` : '')
    + (place ? `, the place you call "${place}"` : '')
    + notices(stage, me, cell, false, seen).map(text => ` (${text})`).join('');
}

export function lookedAt(stage: Stage, me: Body, cell: Cell): string {
  const column = stage.column(cell), items = stage.lying(cell);
  const place = me.names.of(cell), spot = place ? ` This is the place you call "${place}".` : '';
  if (!column.length) return `Nothing is at ${stage.said(me, cell)}: the world ends there.`;
  let said = `At ${stage.said(me, cell)}, ${stage.height(cell)} high.${spot} Blocks there, by level from the top: ${stage.levels(cell)}.`;
  if (items.length) {
    const top = items.at(-1)!;
    said += items.length === 1 ? ` There lies ${stage.a(top)}${calledBy(me, top)}.` : ` ${items.length} things lie there, on top ${stage.a(top)}${calledBy(me, top)}.`;
  }
  const there = stage.bodiesIn(cell).find(body => body !== me);
  if (there) said += ` ${stage.who(me, there)} is there${holding(stage, there)}.`;
  return [said, ...notices(stage, me, cell, true), ...there ? [noticed(stage, me, there, true) ?? []].flat() : []].join(' ');
}

/** What it saw, as it was told it last. */
export interface Seen {
  cells: Map<string, string>;
  /** Of those that cover, how each looks from afar. */
  covering: Map<string, string>;
  beings: string[];
  /** Whom it saw of those that wake it as they come into sight. */
  waking: Set<Body['id']>;
  feet: string;
  at: Cell;
  reach: number;
}

/** By jackling, its handle its own in its scene: what it saw when it was told last; */
const sawLast = new WeakMap<Body, Seen>();
/** what it knows to lie in cells that cover, as it was told it last, wherever it went since; */
const found = new WeakMap<Body, Map<string, string>>();
/** and what it passed there since, and is not told yet. */
const passed = new WeakMap<Body, Map<string, string>>();

/** Something that went for what it lost: what it was seen as, where, and up to which level it stood. */
interface Gone { called: string; cell: Cell; top: number; lost: string; quiet: boolean }

/** What went in its sight, and it is not told yet. */
const missed = new WeakMap<Body, Gone[]>();

/** What stood on another that went, or in it, is one with it: seen as its topmost, gone for what its lowest lost. */
function wholes(stage: Stage, perished: readonly Perished[]): Gone[] {
  const all: Gone[] = [];
  for (const { thing, lost } of [...perished].sort((a, b) => a.thing.at![2] - b.thing.at![2])) {
    const [x, y, top] = thing.at!, cell: Cell = [x, y], seenAs = { called: stage.called(thing), top, quiet: !!stage.thingOf(thing)?.quiet };
    const under = all.find(one => same(one.cell, cell) && top - one.top <= 1);
    if (under) Object.assign(under, seenAs);
    else all.push({ ...seenAs, cell, lost });
  }
  return all;
}

const goneSaid = (stage: Stage, me: Body, { called, cell, lost }: Gone): string => `The ${called} at ${stage.said(me, cell)} lost ${lost} and is gone.`;
const missing = (stage: Stage, me: Body): string[] => (missed.get(me) ?? []).map(gone => goneSaid(stage, me, gone));

/** Who sees something go for what it lost is told with what is new in its sight; whose act it was, with its answer. */
export const witnessed: Event = (stage, { perished = [], by }) => {
  const all = wholes(stage, perished), seenBy = (me: Body) => all.filter(({ cell, top }) => stage.sees(me, cell) && (near(me, cell) || !coveredIn(stage, cell).includes(Math.floor(top))));
  for (const body of stage.present()) if (body !== by && sawLast.has(body)) missed.set(body, [...missed.get(body) ?? [], ...seenBy(body)]);
  return by?.alive ? seenBy(by).map(gone => goneSaid(stage, by, gone)).join(' ') : undefined;
};

const mapOf = (of: WeakMap<Body, Map<string, string>>, me: Body): Map<string, string> => of.get(me) ?? of.set(me, new Map()).get(me)!;

/** How a cell that covers looks from afar; none, if it does not cover. */
const fromAfar = (stage: Stage, me: Body, cell: Cell): string | undefined => (covers(stage, cell) ? described(stage, me, cell, sighted(stage, cell, true)) : undefined);

function knows(stage: Stage, me: Body, cell: string, text: string): void {
  if (text === fromAfar(stage, me, cellOf(cell))) mapOf(found, me).delete(cell);
  else mapOf(found, me).set(cell, text);
}

/** What it passes: a cell that covers, one step beside it, with something in it that it does not know of, or without what it knew there. */
export function passes(stage: Stage, me: Body): void {
  if (!sawLast.has(me)) return;
  for (const cell of stage.disc(1, me.cell).filter(cell => near(me, cell))) {
    const key = cellKey(cell), text = covers(stage, cell) ? described(stage, me, cell) : undefined;
    if (text === undefined || (mapOf(found, me).get(key) ?? fromAfar(stage, me, cell)) === text) passed.get(me)?.delete(key);
    else mapOf(passed, me).set(key, text);
  }
}

export function around(stage: Stage, me: Body): Seen {
  const reach = me.sees, cells = new Map<string, string>(), covering = new Map<string, string>();
  for (const cell of stage.disc(reach, me.cell)) if (!same(cell, me.cell)) {
    const key = cellKey(cell), text = described(stage, me, cell);
    cells.set(key, text);
    if (covers(stage, cell)) covering.set(key, near(me, cell) ? fromAfar(stage, me, cell)! : text);
  }
  const others = stage.bodies().filter(other => other !== me && stage.sees(me, other.cell));
  const beings = others.map(other => `${stage.who(me, other)} is at ${whereIs(stage, me, other)}${holding(stage, other)}.${
    [noticed(stage, me, other, false)].filter(Boolean).map(text => ` ${text}`).join('')}`);
  return { cells, covering, beings, waking: new Set(others.filter(other => !stage.thingOf(other)?.quiet).map(other => other.id)), feet: atFeet(stage, me), at: me.cell, reach };
}

/** Places that look alike, said once: "(1, 0), (2, 0): 0, a block of grass". Of `all` around, the most of them, if many, as all the others. */
export function grouped(stage: Stage, me: Body, cells: [string, string][], all = false): string {
  const alike = new Map<string, string[]>();
  for (const [cell, text] of cells) alike.set(text, [...alike.get(text) ?? [], stage.said(me, cellOf(cell))]);
  const groups = [...alike].sort((a, b) => b[1].length - a[1].length), most = groups[0];
  const rest = all && most && most[1].length > MANY ? groups.slice(1) : groups;
  return [...rest.map(([text, at]) => `${at.join(', ')}: ${text}`), ...rest === groups ? [] : [`${rest.length ? 'everywhere else' : 'everywhere'}: ${most![0]}`]].join('; ');
}

/** It is told what it sees now, and what it passed. */
function told(stage: Stage, me: Body, now: Seen): void {
  for (const [cell, text] of passed.get(me) ?? []) knows(stage, me, cell, text);
  passed.delete(me);
  missed.delete(me);
  for (const cell of now.covering.keys()) if (near(me, cellOf(cell))) knows(stage, me, cell, now.cells.get(cell)!);
  sawLast.set(me, now);
}

/** What it passed and is not one step from now, said. */
function onItsWay(stage: Stage, me: Body): string[] {
  const way = [...passed.get(me) ?? []].filter(([cell]) => !near(me, cellOf(cell)));
  return way.length ? [`Seen on your way: ${grouped(stage, me, way)}.`] : [];
}

/** What is new in what it sees now. */
function glimpse(stage: Stage, me: Body, now: Seen): string[] {
  const before = sawLast.get(me);
  /** A cell that covers: from afar, only its growth is news; from near, what is not as it knows it. */
  const knew = (cell: string): string | undefined => (now.covering.has(cell) && near(me, cellOf(cell)) ? found.get(me)?.get(cell) : undefined) ?? before?.covering.get(cell) ?? before?.cells.get(cell);
  const fresh = [...now.cells].filter(([cell, text]) => knew(cell) !== text);
  return [...missing(stage, me), ...(fresh.length ? [`New in sight: ${grouped(stage, me, fresh)}.`] : []), ...onItsWay(stage, me), ...now.beings.filter(line => !before?.beings.includes(line))];
}

/** What is new wakes it: anything but somebody moving in its sight, or what is quiet. */
function startles(me: Body, now: Seen, lines: string[]): boolean {
  const before = sawLast.get(me);
  const moved = now.beings.filter(line => !before?.beings.includes(line));
  const quiet = (missed.get(me) ?? []).filter(gone => gone.quiet);
  return lines.length > moved.length + quiet.length || [...now.waking].some(id => !before?.waking.has(id));
}

/** What changed in sight of one that saw before. */
export function news(stage: Stage, me: Body, keep: boolean): { told: string; startles: boolean } | undefined {
  if (!sawLast.has(me)) return undefined;
  const now = around(stage, me), lines = glimpse(stage, me, now), startled = lines.length > 0 && startles(me, now, lines);
  if (keep) told(stage, me, now);
  return lines.length ? { told: lines.join('\n'), startles: startled } : undefined;
}

/** All it sees, said: where it is and what it carries, then `seen` as the sight writes it, then who is there. */
export function surroundings(stage: Stage, me: Body, hand: boolean, written: (seen: Seen) => string[]): string {
  const seen = around(stage, me), gone = missing(stage, me), way = onItsWay(stage, me);
  told(stage, me, seen);
  return [
    [stage.where(me) + seen.feet, noticed(stage, me, me, true)].filter(Boolean).join(' '),
    ...(hand ? [`You carry: ${me.hand ? `${stage.a(me.hand)}${calledBy(me, me.hand)}` : 'nothing'}.`] : []),
    ...written(seen),
    ...gone,
    ...way,
    ...seen.beings,
  ].join('\n');
}

/** What it sees new since it was told last, after it moved. */
export function sinceLast(stage: Stage, me: Body): string {
  const now = around(stage, me), fresh = glimpse(stage, me, now);
  told(stage, me, now);
  return `${stage.where(me)}${now.feet}\n${fresh.join('\n') || 'Nothing new in sight.'}`;
}

/** Only a jackling that comes back sees anew: what it saw before it went is forgotten. */
export const forgets = { appears: (_stage: Stage, { thing }: { thing: Body }) => void (thing.what === JACKLING && [sawLast, found, passed, missed].forEach(one => one.delete(thing))) };

/** `located`: places are told by where they are on the map. */
export interface Seeing { located?: Option<boolean> }

export const sight = trait.sight('sight', 'Sight in words: every place around a jackling with its height, top block and what is there, one place looked at closely, and what is new since it was told last; options: located, whether places are told as map positions (off).', ({ located = false }: Seeing = {}) => ({
  located,
  view(stage, me, of) {
    if (of === 'new') return sinceLast(stage, me);
    if (of) return lookedAt(stage, me, of);
    return surroundings(stage, me, true, seen => [`Around you, as far as you see (${seen.reach} steps), each place with its height and top block: ${grouped(stage, me, [...seen.cells], true)}.`]);
  },
  news,
  passes,
  jackling: { look: { ring: 'sees' }, on: forgets },
  stage: { on: { perished: witnessed } },
}));
