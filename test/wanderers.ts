// Jacklings with no AI for the tests: each does something its tools offer, drawn by chance, to what is around it. They play badly, but they
// play every scene to its end, and come to places nobody thought of.

import type { Tool } from '../../jacklings/host/src/index.ts';
import type { ThingState } from '../../jacklings/record/src/index.ts';

const WAYS = ['north', 'south', 'east', 'west'];
const WORDS = ['smoke', 'river', 'cold', 'wood', 'music', 'salt', 'paper', 'night', 'bird', 'wheel', 'glass', 'king', 'friend, come here'];

export const said = (dx: number, dy: number): string => [dx && `${Math.abs(dx)} ${dx > 0 ? 'east' : 'west'}`, dy && `${Math.abs(dy)} ${dy > 0 ? 'north' : 'south'}`].filter(Boolean).join(', ');

export interface Act { tool: string; args: Record<string, unknown> }

/** `prefers`: tools it does more often than others, each so many times. */
export function wanders(chance: () => number, who: number, tools: Record<string, Tool>, things: ReadonlyMap<string, ThingState>, prefers: Record<string, number> = {}): Act {
  const one = <T>(of: readonly T[]): T => of[Math.floor(chance() * of.length)]!;
  const all = [...things.values()], me = all.find(thing => thing.what === 'jackling' && thing.id === who), [x, y] = (me?.at ?? [0, 0]) as number[];
  const near = all.flatMap(({ at, what, kind }) => {
    if (!Array.isArray(at)) return [];
    const dx = Math.floor(at[0] as number) - x!, dy = Math.floor(at[1] as number) - y!;
    return Math.abs(dx) + Math.abs(dy) > 0 && Math.max(Math.abs(dx), Math.abs(dy)) <= 1 ? [{ what: what === 'jackling' ? 'someone' : String(kind ?? what), where: said(dx, dy) }] : [];
  });
  const tool = one(Object.keys(tools).flatMap(name => Array<string>(prefers[name] ?? 1).fill(name)));
  const others = all.filter(thing => thing.what === 'jackling' && thing.id !== who), aim = near.length && chance() < 0.8 ? one(near) : { what: 'block', where: one(['here', said(1, 0), said(-1, 1), said(4, 3)]) };
  const values: Record<string, () => unknown> = {
    path: () => `${1 + Math.floor(chance() * 6)} ${one(WAYS)}, ${1 + Math.floor(chance() * 3)} ${one(WAYS)}`,
    what: () => aim.what, where: () => aim.where, word: () => one(WORDS), text: () => one(WORDS), name: () => one(WORDS),
    who: () => (others.length ? one(others).name : 'nobody'),
    direction: () => (tools[tool]!.args.direction?.type === 'number' ? Math.floor(chance() * 360) : one(WAYS)),
    strength: () => 1 + Math.floor(chance() * 2), angle: () => Math.floor(chance() * 90), power: () => 1 + Math.floor(chance() * 10), height: () => 1 + Math.floor(chance() * 3),
  };
  const args = Object.entries(tools[tool]!.args).flatMap(([name, arg]) => ('optional' in arg && arg.optional && chance() < 0.5 ? [] : [[name, values[name]?.() ?? one(WORDS)]]));
  return { tool, args: Object.fromEntries(args) };
}

/** The most steps of one walk. */
const FAR = 30;

/** The walks that bring one to a cell, or beside it, never up, and around water and others. */
export function wayTo(things: ReadonlyMap<string, ThingState>, id: number, [tx, ty]: readonly [number, number], beside: boolean): string[] {
  const all = [...things.values()].filter(thing => Array.isArray(thing.at)), high = new Map<string, number>(), closed = new Set<string>();
  let from: [number, number] = [0, 0];
  for (const { what, kind, id: one, at } of all) {
    const [x, y, z] = at as [number, number, number], cell = `${x},${y}`;
    if (what === 'jackling' && one === id) from = [x, y];
    else if (what === 'jackling' || what === 'creature' || kind === 'water' || kind === 'sea') closed.add(cell);
    if (what === 'block') high.set(cell, Math.max(high.get(cell) ?? -Infinity, z + 1));
  }
  const there = ([x, y]: [number, number]) => Math.abs(x - tx) + Math.abs(y - ty) === (beside ? 1 : 0);
  const came = new Map<string, string[]>([[String(from), []]]), next: [number, number][] = [from];
  for (let cell; (cell = next.shift());) {
    const [x, y] = cell, steps = came.get(String(cell))!;
    if (there(cell)) return Array.from({ length: Math.ceil(steps.length / FAR) }, (_, i) => steps.slice(i * FAR, (i + 1) * FAR).join(', '));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const to: [number, number] = [x + dx, y + dy], key = String(to);
      if (came.has(key) || closed.has(key) || !high.has(key) || high.get(key)! > high.get(String(cell))!) continue;
      came.set(key, [...steps, said(dx, dy)]);
      next.push(to);
    }
  }
  throw new Error(`Jackling ${id} finds no way to ${tx}, ${ty}.`);
}
