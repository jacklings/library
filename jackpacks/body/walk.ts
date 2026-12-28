// Walking a path, step by step, until something is in the way or the land ends; and jumping.

import { SIDES, WAYS, trait, type ActAnswer, type Cell, type Handle, type Place } from '@jacklings/stage';
import { footsteps } from './hearing.ts';

const FAR = 30;
/** How high and far a body jumps whose thing does not say. */
const JUMP = 2;

function legs(text: string): [steps: number, way: string][] | undefined {
  const words = text.toLowerCase().replace(/[()]/g, ' ').replace(/\b(north|south)[\s-]*(east|west)\b/g, '$1-$2')
    .split(/[\s,;]+|\b(?:and|then|steps?)\b/).filter(Boolean);
  const path: [number, string][] = [];
  let count: number | undefined;
  for (const word of words) {
    if (word in WAYS) {
      path.push([count ?? 1, word]);
      count = undefined;
    } else if (/^\d+$/.test(word) && count === undefined && Number(word) > 0) count = Number(word);
    else return undefined;
  }
  return path.length && count === undefined ? path : undefined;
}

export const walk = trait.verb('walk', 'Walk a path: steps and directions, one after the other, like "3 east" or "2 north, 4 north-east". You stop where something is in your way or the land ends. Tells what is in sight then.', () => ({
  look: { icon: 'footprints' },
  args: { path: { type: 'text', about: `directions are ${Object.keys(WAYS).join(', ')}` } },
  does(stage, me, args): ActAnswer {
    const path = legs(args.path);
    if (!path) return { told: `That is no path. Say steps and directions, one after the other, like "3 east" or "2 north, 4 north-east". ${stage.where(me)}`, refused: true };
    const all = path.reduce((sum, [count]) => sum + count, 0), from = me.cell;
    if (all > FAR) return { told: `That is too far for one walk: at most ${FAR} steps. ${stage.where(me)}`, refused: true };
    const done: [number, string][] = [];
    const walked = () => done.filter(([count]) => count).map(([count, way]) => `${count === 1 ? 'a step' : `${count} steps`} ${way}`).join(', ');
    const over = (said: string): ActAnswer => {
      footsteps(stage, me, from);
      return { told: `${said} ${stage.view(me, 'new')}`, ...!walked() && { refused: true } };
    };
    for (const [count, way] of path) {
      const leg: [number, string] = [0, way];
      done.push(leg);
      stage.turn(me, WAYS[way as keyof typeof WAYS]);
      for (; leg[0] < count; leg[0]++) {
        const ahead = stage.next(me.cell, way), step = stage.stepTo(me, ahead), at = stage.said(me, ahead);
        const before = walked() ? `You walked ${walked()}. Then ` : '', then = (what: string) => over(`${before}${before ? what : what[0]!.toUpperCase() + what.slice(1)}.`);
        if ('edge' in step) return then(`the world ends at ${at}`);
        if ('wall' in step) {
          const { wall } = step, z = wall.at![2];
          if (stage.thingOf(wall)!.soft) return all > 1 ? then(`the ${stage.called(wall)} at ${at} is in your way`) : { told: `You cannot stand on the ${stage.called(wall)} at ${at}. ${stage.where(me)}`, refused: true };
          let top = z;
          while (!stage.open([ahead[0], ahead[1], top + 1])) top++;
          return then(z > me.at[2] ? `${stage.a(wall)} at ${at}, ${z + 1} high, is in your way: there is no room for you under it`
            : `${stage.a(stage.block([ahead[0], ahead[1], top])!)} at ${at}, ${top + 1} high, is in your way: too steep to walk up`);
        }
        const there = stage.bodyAt(step.to, { tall: me.tall, but: me });
        if (there) return over(`${walked() ? `You walked ${walked()}. Then ${stage.who(me, there, true)}` : stage.who(me, there)} at ${at} is in your way.`);
        const liquid = stage.block(step.to);
        if (liquid && all > 1) return over(`${walked() ? `You walked ${walked()} and stopped` : 'You did not move'}: the next step ${way} is ${stage.called(liquid)}.`);
        stage.move(me, step.to);
        if (!me.alive) return { told: `You stepped ${way}.` };
      }
    }
    return over(`You walked ${walked()}.`);
  },
}));

export const jump = trait.verb('jump', 'Jump in a direction. More strength gets you further and higher.', () => ({
  look: { icon: 'arrow-big-up', moves: 'jump' },
  args: {
    direction: { type: 'one of', options: Object.keys(SIDES) },
    strength: { type: 'number', min: 1, whole: true },
  },
  does(stage, me, { direction, strength }): ActAnswer {
    const strongest = stage.thingOf(me)!.jump ?? JUMP;
    if (strength > strongest) return { told: `Strength must be a whole number from 1 to ${strongest}.`, refused: true };
    const [dx, dy] = SIDES[direction as keyof typeof SIDES], own = me.at[2];
    stage.turn(me, [dx, dy]);
    let landing: Place | null = null, wall: Cell | null = null, blocked: Handle | null = null;
    for (let cells = 1; cells <= strength; cells++) {
      const cell: Cell = [me.cell[0] + dx * cells, me.cell[1] + dy * cells], step = stage.stepTo(me, cell, strength);
      if ('edge' in step) break;
      if ('wall' in step || stage.bodyAt(step.to, { tall: me.tall, but: me })) {
        wall = cell;
        blocked = 'wall' in step ? step.wall : null;
        break;
      }
      landing = step.to;
      if (landing[2] - own === strength) break;
    }
    if (!landing && wall) {
      if (!blocked) return { told: `${stage.who(me, stage.bodyAt([wall[0], wall[1], own], { tall: strength + me.tall, but: me })!)} at ${stage.said(me, wall)} is in your way. ${stage.where(me)}`, refused: true };
      return { told: `You jumped ${strength} high, but ${stage.a(blocked)} at ${stage.said(me, wall)}, ${blocked.at![2] + 1} high, is in your way. ${stage.where(me)}` };
    }
    if (!landing) return { told: `The world ends ${direction} of you. ${stage.where(me)}`, refused: true };
    const from = me.cell;
    stage.move(me, landing);
    footsteps(stage, me, from);
    const under = stage.block([me.at[0], me.at[1], me.at[2] - 1]);
    return { told: `You jumped ${direction}. ${stage.standing(me)}`.trimEnd(), ...under && { on: [under] } };
  },
}));
