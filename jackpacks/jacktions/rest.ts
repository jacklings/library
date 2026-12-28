// How a block came to rest, as the jackling is told, and room for a body.

import type { Body, Handle, Place, Stage } from '@jacklings/stage';

export function rested(stage: Stage, me: Body, block: Handle): string {
  const [x, y, z] = block.at!, below = stage.block([x, y, z - 1]), carrier = stage.bodyAt([x, y, z - 1]);
  if (below !== undefined && !stage.thingOf(below)!.liquid) return `It lies on ${stage.a(below)}: the place there is ${z + 1} high.`;
  if (carrier) return `It lies on ${carrier === me ? 'your head' : `the head of ${stage.who(me, carrier, true)}`}, ${z + 1} high: nothing else holds it.`;
  if (!stage.thingOf(block)!.floats) return `It sticks there, ${z + 1} high, with nothing under it.`;
  return `It floats, ${z + 1} high.`;
}

/** Room for the body at this place, from it up: no block there, and no body but its own. */
export function roomFor(stage: Stage, body: Body, [x, y, z]: Place): boolean {
  for (let level = z; level < z + body.tall; level++) if (!stage.open([x, y, level])) return false;
  return !stage.bodyAt([x, y, z], { tall: body.tall, but: body });
}

export const middle = ([x, y, z]: Place): [number, number, number] => [x + 0.5, y + 0.5, z + 0.5];

/** Seconds a thrown thing is in the air, and a pushed block slides. */
export const FLIES = 0.7;
