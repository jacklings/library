// Sight as a map: what is around a jackling drawn as a small map from above, each place its height and
// the sign of its top block, its edges saying where each column and row is; beside it, what it faces,
// drawn from the front; below them what the maps cannot say. The rest of it is as sight in words says it.

import { BLOCK, CREATURE, GROWTH, cellOf, trait, type Body, type Cell, type Stage } from '@jacklings/stage';
import { forgets, grouped, lookedAt, news, notices, passes, seenAt, surroundings, witnessed, type Seeing, type Seen } from './sight.ts';

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

const ABOVE = 'North is at the top, every place is one step; each shows its height and its top block, then what lies and stands there. The edges say where each column and row is. [ ] is you.';
const AHEAD = 'Each column is a step to your left (L) or right (R), each row a step above your feet, from 0 at your feet up. Each shows the nearest you see there, then how many steps ahead it is.';

/** A drawing's words: what it is, then how to read it and what its signs mean, each only while it is new to the jackling. A mark, numbered anew in each drawing, is always said. */
function headed(stage: Stage, me: Body, title: string, reading: string, meant: Map<string, string>): string {
  const signs = [...meant].map(([sign, what]) => `${sign} ${what}`).filter(said => said.startsWith('#') || stage.once(me, said));
  return [title, ...stage.once(me, reading) ? [reading] : [], ...signs.length ? [`${signs.join(', ')}.`] : []].join(' ');
}

/** Each thing its letter: its own sign, else one of its name; capital for a block or a growth. */
function lettersOf(stage: Stage): Record<string, string> {
  const letters: Record<string, string> = {}, taken = new Set<string>();
  const give = (name: string, called: string, capital: boolean, own?: string) => {
    const free = [...called, ...'abcdefghijklmnopqrstuvwxyz'].filter(letter => /[a-z]/i.test(letter)).map(letter => (capital ? letter.toUpperCase() : letter.toLowerCase()));
    taken.add(letters[name] = own ?? free.find(letter => !taken.has(letter))!);
  };
  const all = [...stage.things()], capital = (what: string) => what === BLOCK || what === GROWTH;
  for (const [name, { thing }] of all) if (thing.sign) give(name, '', true, thing.sign);
  for (const [name, { what, thing }] of all) if (!thing.sign && capital(what)) give(name, thing.called ?? name, true);
  for (const [name, { what, thing }] of all) if (!thing.sign && !capital(what)) give(name, thing.called ?? name, false);
  return letters;
}

/** The labels of a column and a row, in the words places are told in. */
function axes(located: boolean, from: Cell, cell: Cell): [column: string, row: string] {
  if (located) return [String(cell[0]), String(cell[1])];
  const dx = cell[0] - from[0], dy = cell[1] - from[1];
  return [dx ? `${Math.abs(dx)}${dx > 0 ? 'E' : 'W'}` : '0', dy ? `${Math.abs(dy)}${dy > 0 ? 'N' : 'S'}` : '0'];
}

/** Of a cell, all it holds is on the map: at most one thing lying, nothing noticed. */
const plain = (stage: Stage, me: Body, cell: Cell): boolean => seenAt(stage, me, cell).lying.length <= 1 && !notices(stage, me, cell, false).length;

function drawn(stage: Stage, me: Body, reach: number, located: boolean): string {
  const [x, y] = me.cell, letters = lettersOf(stage), meant = new Map<string, string>(), rows: string[][] = [];
  const letter = (kind: string, what: string) => (meant.set(letters[kind]!, what), letters[kind]!);
  const mark = (what: string, name: string | undefined) => (name ? (meant.set(`#${++marks}`, `${what} "${name}"`), `#${marks}`) : '');
  let marks = 0;
  for (let cy = y + reach; cy >= y - reach; cy--) {
    const row: string[] = [];
    for (let cx = x - reach; cx <= x + reach; cx++) {
      const cell: Cell = [cx, cy], seen = seenAt(stage, me, cell), block = seen.top, lying = seen.lying.at(-1), there = stage.bodiesIn(cell).find(body => body !== me);
      if (!stage.sees(me, cell) || !block) { row.push(''); continue; }
      let shown = String(seen.height) + letter(block.kind, stage.called(block));
      if (lying) shown += letter(lying.kind, stage.called(lying));
      if (there) shown += there.what === CREATURE ? letter(there.kind, stage.called(there)) : (meant.set('@', 'somebody'), '@');
      shown += mark(stage.called(block), me.names.of(block));
      if (lying) shown += mark(stage.called(lying), me.names.of(lying));
      shown += mark('place', me.names.of(cell));
      row.push(same(cell, me.cell) ? `[${shown}]` : ` ${shown} `);
    }
    rows.push(row);
  }
  const columns = Array.from({ length: 2 * reach + 1 }, (_, at) => axes(located, me.cell, [x - reach + at, y])[0]);
  const labels = rows.map((_, at) => axes(located, me.cell, [x, y + reach - at])[1]);
  const wide = Math.max(...rows.flat().map(shown => shown.length), ...columns.map(label => label.length + 2));
  const side = Math.max(...labels.map(label => label.length)) + 1;
  return `${headed(stage, me, `What is around you, as far as you see (${reach} steps).`, ABOVE, meant)}\n`
    + [' '.repeat(side) + columns.map(label => ` ${label}`.padEnd(wide)).join('').trimEnd(),
      ...rows.map((row, at) => labels[at]!.padStart(side - 1) + ' ' + row.map(shown => shown.padEnd(wide)).join('').trimEnd())].join('\n');
}

/** The way it faces, of the four, as a step and as the step to its right. */
const WAYS = [{ name: 'north', ahead: [0, 1], right: [1, 0] }, { name: 'east', ahead: [1, 0], right: [0, -1] },
  { name: 'south', ahead: [0, -1], right: [-1, 0] }, { name: 'west', ahead: [-1, 0], right: [0, 1] }] as const;

/** What it faces, drawn from the front: each column a step to its left or right, each row a step above its feet; each shows the nearest that it sees there, block or body, and how many steps ahead. Nothing above its feet, no drawing. */
function front(stage: Stage, me: Body, reach: number): string | undefined {
  const way = WAYS[Math.round(me.turn / 90) % 4]!, letters = lettersOf(stage), meant = new Map<string, string>();
  const [x, y] = me.cell, feet = me.at[2], across = Array.from({ length: 2 * reach + 1 }, (_, at) => at - reach);
  const lines = across.map(side => Array.from({ length: reach }, (_, at): Cell => [x + way.ahead[0] * (at + 1) + way.right[0] * side, y + way.ahead[1] * (at + 1) + way.right[1] * side]));
  const seen = lines.flat().filter(cell => stage.sees(me, cell));
  const high = Math.max(...seen.map(cell => seenAt(stage, me, cell).height), ...seen.flatMap(cell => stage.bodiesIn(cell).map(body => body.at[2] + body.tall)));
  const there = (cell: Cell, z: number): string | undefined => {
    const kind = seenAt(stage, me, cell).levels.find(([level]) => level === z)?.[1], body = stage.bodiesIn(cell).find(one => one.at[2] <= z && z < one.at[2] + one.tall);
    if (kind) return meant.set(letters[kind]!, stage.called(kind)), letters[kind]!;
    if (!body) return undefined;
    if (body.what === CREATURE) return meant.set(letters[body.kind]!, stage.called(body)), letters[body.kind]!;
    return meant.set('@', 'somebody'), '@';
  };
  const rows: string[][] = [];
  for (let z = high - 1; z >= feet; z--) {
    rows.push(lines.map(line => {
      const ahead = line.findIndex(cell => stage.sees(me, cell) && there(cell, z) !== undefined);
      return ahead < 0 ? '' : `${there(line[ahead]!, z)}${ahead + 1}`;
    }));
  }
  if (!rows.some(row => row.some(Boolean))) return undefined;
  const labels = rows.map((_, at) => String(high - 1 - at - feet)), side = Math.max(...labels.map(label => label.length)) + 1;
  const columns = across.map(at => (at ? `${Math.abs(at)}${at > 0 ? 'R' : 'L'}` : '0'));
  const wide = Math.max(...rows.flat().map(shown => shown.length), ...columns.map(label => label.length)) + 2;
  return `${headed(stage, me, `What you face, ${way.name}, drawn from the front.`, AHEAD, meant)}\n`
    + [' '.repeat(side) + columns.map(label => ` ${label}`.padEnd(wide)).join('').trimEnd(),
      ...rows.map((row, at) => labels[at]!.padStart(side - 1) + ' ' + row.map(shown => ` ${shown}`.padEnd(wide)).join('').trimEnd())].join('\n');
}

const written = (stage: Stage, me: Body, located: boolean) => (seen: Seen): string[] => {
  const more = [...seen.cells].filter(([cell]) => !plain(stage, me, cellOf(cell))), faced = front(stage, me, seen.reach);
  return [drawn(stage, me, seen.reach, located), ...(faced ? [faced] : []), ...(more.length ? [`More than the maps show: ${grouped(stage, me, more)}.`] : [])];
};

export const map = trait.sight('map', 'Sight drawn as a small map from above, with what a jackling faces drawn from the front and the rest in words; options: located, whether places are told as map positions (off).', ({ located = false }: Seeing = {}) => ({
  located,
  view(stage: Stage, me: Body, of?: Cell | 'new') {
    if (of !== undefined && of !== 'new') return lookedAt(stage, me, of);
    return surroundings(stage, me, of === undefined, written(stage, me, stage.option(located)));
  },
  news,
  passes,
  jackling: { look: { ring: 'sees' }, on: forgets },
  stage: { on: { perished: witnessed } },
}));
