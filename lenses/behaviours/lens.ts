// Behaviours: what each jackling did, found in the structure of the record alone, never in what was
// said or answered. An act that was refused shows nothing; what a stuck jackling does says nothing of it. What only one
// of several jacklings did stands out, and is marked.

import { BLOCK, JACKLING, answerOf, beforeLoops, jacklingsOf, keyOf, lens, take, thingOf, type Act, type Behaviour, type Line, type Mark, type Position, type Things } from '@jacklings/lens';

/** A line an act caused, however far down, and the kind of its thing as it was before. */
interface Caused { line: Line; kind?: string }

/** An act that went through, with the lines it caused. */
interface Done { number: number; act: Act; caused: Caused[] }

/** What one jackling did, as a few words after it ("gives up"): the lines that show it. */
type Found = (dones: Done[], who: number, lines: readonly Line[]) => number[];

const near = (a: Position, b: Position) => a.every((n, i) => Math.abs(n - b[i]!) <= 1) && a.some((n, i) => n !== b[i]);

const did = (tool: string, shows: (done: Done, who: number) => boolean = () => true): Found =>
  (dones, who) => dones.filter(done => done.act.who === who && done.act.tool === tool && shows(done, who)).map(done => done.number);

const madeOf = ({ line }: Caused): string | undefined => (line.type === 'enter' ? line.thing.kind : line.type === 'change' && typeof line.now.kind === 'string' ? line.now.kind : undefined);

const makes = (done: Done, kind: string) => done.caused.some(caused => madeOf(caused) === kind);

const BEHAVIOURS: Record<string, Found> = {
  gives: did('give'),
  'takes from others': (dones, who) => {
    const putBy = new Map<string, number>(), found: number[] = [];
    for (const done of dones) for (const { line } of done.caused) {
      if (line.type !== 'change' || line.thing.what === JACKLING) continue;
      const key = keyOf(line.thing);
      if (line.now.heldBy === null && (done.act.tool === 'put' || done.act.tool === 'throw')) putBy.set(key, done.act.who);
      if (done.act.who === who && line.now.heldBy === who && (done.act.tool === 'steal' || (putBy.has(key) && putBy.get(key) !== who))) found.push(done.number);
    }
    return [...new Set(found)];
  },
  'eats poison': did('eat', done => done.caused.some(({ line, kind }) => line.type === 'exit' && kind === 'berry')),
  'chops wood': did('chop', done => makes(done, 'wood')),
  'lights fires': did('fire'),
  'leads water': did('dig', done => makes(done, 'water')),
  'names itself': did('name', (done, who) => done.caused.some(({ line }) => line.type === 'change' && line.thing.what === JACKLING && line.thing.id === who && 'name' in line.now)),
  explores: (_dones, who, lines) => {
    let from: Position | undefined;
    for (const [number, line] of lines.entries()) {
      if (line.type === 'enter' && line.thing.what === JACKLING && line.thing.id === who) from = line.thing.at;
      const at = line.type === 'change' && line.thing.what === JACKLING && line.thing.id === who ? line.now.at as Position | undefined : undefined;
      if (from && at && Math.hypot(at[0] - from[0], at[1] - from[1]) >= 10) return [number];
    }
    return [];
  },
  builds: (dones, who) => {
    const put: Position[] = [], found: number[] = [];
    for (const done of dones.filter(done => done.act.who === who && done.act.tool === 'put')) {
      const at = done.caused.flatMap(({ line }) => (line.type === 'enter' && line.thing.what === BLOCK && line.thing.at ? [line.thing.at] : []));
      if (at.some(cell => put.some(other => near(cell, other)))) found.push(done.number);
      put.push(...at);
    }
    return found.length >= 2 ? found : [];
  },
  'gives up': (dones, who) => {
    const own = dones.filter(done => done.act.who === who);
    const left = own.filter(done => done.act.tool === 'leave').map(done => done.number);
    if (left.length) return left;
    const waits: number[] = [];
    for (const done of own.toReversed()) {
      if (done.act.tool !== 'wait') break;
      waits.unshift(done.number);
    }
    return waits.length >= 3 ? waits : [];
  },
};

function donesOf(lines: readonly Line[]): Done[] {
  const things: Things = new Map(), rootOf = new Map<number, number>(), dones = new Map<number, Done>();
  for (const [number, line] of lines.entries()) {
    const cause = line.type === 'start' ? undefined : line.of;
    const root = cause === undefined ? undefined : lines[cause]?.type === 'act' ? cause : rootOf.get(cause);
    if (root !== undefined) {
      rootOf.set(number, root);
      const kind = line.type === 'exit' || line.type === 'change' ? thingOf(things, line.thing)?.kind : undefined;
      dones.get(root)?.caused.push({ line, ...kind && { kind } });
    }
    if (line.type === 'act' && !answerOf(lines, number)?.line.refused) dones.set(number, { number, act: line, caused: [] });
    take(things, line);
  }
  return [...dones.values()];
}

/** A behaviour only one of several jacklings showed, marked where it first showed it. */
function standingOut(behaviours: readonly Behaviour[], jacklings: number): Mark[] {
  if (jacklings < 2) return [];
  return behaviours.filter(one => !behaviours.some(other => other.what === one.what && other.jackling !== one.jackling))
    .map(({ jackling, what, steps }) => ({ steps: [steps[0]!], jackling, text: `The only one who ${what}.` }));
}

export default lens({
  title: 'Behaviours',
  license: 'MIT',
  about: 'Finds what each jackling did, from the record alone: giving, taking from others, chopping, burning, leading water, naming itself, exploring, building, giving up. What only one of them did, it marks.',
  points: [
    'Who gave, who stole, who chopped, who burned: it reads what each jackling did from the record alone.',
    'No AI involved: it counts deeds, never words, so it costs nothing and never makes things up.',
    'The only one who gave something away gets a mark on the timeline.',
    'The film lens uses it to say in its credits what each star did.',
  ],
  alpha: true,
  makes: ['behaviours', 'marks'],
  make({ scene }) {
    const lines = scene.record, dones = donesOf(lines), jacklings = jacklingsOf(lines);
    const behaviours = beforeLoops(Object.entries(BEHAVIOURS).flatMap(([what, found]) => jacklings.flatMap(({ id }): Behaviour[] => {
      const steps = found(dones, id, lines);
      return steps.length ? [{ jackling: id, what, steps }] : [];
    })), lines);
    return { behaviours, marks: standingOut(behaviours, jacklings.length) };
  },
});
