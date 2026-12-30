// Sight as text: every place around a jackling with its height and top block, what lies and stands
// there and what it notices, a single place looked at closely, and what is new in sight since it was
// told last. The map draws the same as a map.

import { JACKLING, cellKey, cellOf, trait, type Body, type Cell, type Handle, type Option, type Stage } from '@jacklings/stage';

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

/** The things of a cell a jackling sees besides who stands there: its top block and what lies on top. */
export function thingsAt(stage: Stage, cell: Cell): Handle[] {
  const top = stage.column(cell).at(-1), block = top && stage.block([cell[0], cell[1], top[0]]);
  return [...block ? [block] : [], ...stage.lying(cell).slice(-1)];
}

/** What it notices of the things of a cell, in sentences. */
export const notices = (stage: Stage, me: Body, cell: Cell, close: boolean): string[] =>
  thingsAt(stage, cell).flatMap(thing => noticed(stage, me, thing, close) ?? []);

export function atFeet(stage: Stage, me: Body): string {
  const lying = stage.items(me.at), heap = lying.length ? pile(stage, me, lying) : '';
  return heap ? ` ${heap[0]!.toUpperCase()}${heap.slice(1)} ${lying.length === 1 ? 'lies' : 'lie'} at your feet.` : '';
}

/** A cell as it is seen from afar: its height and top block, what lies on it, the names it has, what one notices there. */
function described(stage: Stage, me: Body, cell: Cell): string {
  const top = stage.column(cell).at(-1);
  if (!top) return 'nothing: the world ends there';
  const block = stage.block([cell[0], cell[1], top[0]])!, lying = stage.lying(cell), place = me.names.of(cell);
  const seen = notices(stage, me, cell, false);
  return `${stage.height(cell)}, ${named(stage, me, block)}`
    + (lying.length ? `, with ${pile(stage, me, lying)} on top` : '')
    + (place ? `, the place you call "${place}"` : '')
    + seen.map(text => ` (${text})`).join('');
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
  beings: string[];
  /** Whom it saw of those that wake it as they come into sight. */
  waking: Set<Body['id']>;
  feet: string;
  at: Cell;
  reach: number;
}

/** By jackling: what it saw when it was told last. Its handle is its own in its scene. */
const sawLast = new WeakMap<Body, Seen>();

export function around(stage: Stage, me: Body): Seen {
  const reach = me.sees, cells = new Map<string, string>();
  for (const cell of stage.disc(reach, me.cell)) if (!same(cell, me.cell)) cells.set(cellKey(cell), described(stage, me, cell));
  const others = stage.bodies().filter(other => other !== me && stage.sees(me, other.cell));
  const beings = others.map(other => `${stage.who(me, other)} is at ${whereIs(stage, me, other)}${holding(stage, other)}.${
    [noticed(stage, me, other, false)].filter(Boolean).map(text => ` ${text}`).join('')}`);
  return { cells, beings, waking: new Set(others.filter(other => !stage.thingOf(other)?.quiet).map(other => other.id)), feet: atFeet(stage, me), at: me.cell, reach };
}

/** Places that look alike, said once: "(1, 0), (2, 0): 0, a block of grass". Of `all` around, the most of them, if many, as all the others. */
export function grouped(stage: Stage, me: Body, cells: [string, string][], all = false): string {
  const alike = new Map<string, string[]>();
  for (const [cell, text] of cells) alike.set(text, [...alike.get(text) ?? [], stage.said(me, cellOf(cell))]);
  const groups = [...alike].sort((a, b) => b[1].length - a[1].length), most = groups[0];
  const rest = all && most && most[1].length > MANY ? groups.slice(1) : groups;
  return [...rest.map(([text, at]) => `${at.join(', ')}: ${text}`), ...rest === groups ? [] : [`${rest.length ? 'everywhere else' : 'everywhere'}: ${most![0]}`]].join('; ');
}

function glimpse(stage: Stage, me: Body, keep: boolean): string[] {
  const before = sawLast.get(me), now = around(stage, me);
  const fresh = [...now.cells].filter(([cell, text]) => before?.cells.get(cell) !== text);
  const lines = [...(fresh.length ? [`New in sight: ${grouped(stage, me, fresh)}.`] : []), ...now.beings.filter(line => !before?.beings.includes(line))];
  if (keep) sawLast.set(me, now);
  return lines;
}

/** What is new wakes it: anything but somebody moving in its sight, or one that is quiet. */
function startles(stage: Stage, me: Body, lines: string[]): boolean {
  const before = sawLast.get(me), now = around(stage, me);
  const moved = now.beings.filter(line => !before?.beings.includes(line));
  return lines.length > moved.length || [...now.waking].some(id => !before?.waking.has(id));
}

/** What changed in sight of one that saw before. */
export function news(stage: Stage, me: Body, keep: boolean): { told: string; startles: boolean } | undefined {
  if (!sawLast.has(me)) return undefined;
  const lines = glimpse(stage, me, false), startled = lines.length > 0 && startles(stage, me, lines);
  if (keep) sawLast.set(me, around(stage, me));
  return lines.length ? { told: lines.join('\n'), startles: startled } : undefined;
}

/** All it sees, said: where it is and what it carries, then `seen` as the sight writes it, then who is there. */
export function surroundings(stage: Stage, me: Body, hand: boolean, written: (seen: Seen) => string[]): string {
  const seen = around(stage, me);
  sawLast.set(me, seen);
  return [
    [stage.where(me) + seen.feet, noticed(stage, me, me, true)].filter(Boolean).join(' '),
    ...(hand ? [`You carry: ${me.hand ? `${stage.a(me.hand)}${calledBy(me, me.hand)}` : 'nothing'}.`] : []),
    ...written(seen),
    ...seen.beings,
  ].join('\n');
}

/** What it sees new since it was told last, after it moved. */
export const sinceLast = (stage: Stage, me: Body): string => `${stage.where(me)}${atFeet(stage, me)}\n${glimpse(stage, me, true).join('\n') || 'Nothing new in sight.'}`;

/** Only a jackling that comes back sees anew: what it saw before it went is forgotten. */
export const forgets = { appears: (_stage: Stage, { thing }: { thing: Body }) => void (thing.what === JACKLING && sawLast.delete(thing)) };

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
  jackling: { look: { ring: 'sees' }, on: forgets },
}));
