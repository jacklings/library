// Throwing what one carries: it flies a real curve from place to place, stops where the next
// place is not free, and comes down from there, unless somebody catches it. And a ball to throw.

import { box, shape } from '@jacklings/looks';
import { BLOCK, trait, type ActAnswer, type Cell, type Place, type Position, type Route } from '@jacklings/stage';
import { FLIES, rested } from './rest.ts';

const GRAVITY = 9.8;
const SPEED = 1.5;
const HAND = 1.5;

export const ball = trait.shape('ball', 'A ball, to throw.', () => ({ shape: shape([box([5, 5, 5], [0, 0, 0], { round: 2.4 })]) }));

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

export const throwIt = trait.verb('throw', 'Throw what you carry.', () => ({
  look: { icon: 'send', moves: 'throw' },
  args: {
    direction: { type: 'number', about: 'compass degrees: 0 is north, 90 is east' },
    angle: { type: 'number', about: 'degrees above the ground, 0 to 90', min: 0, max: 90 },
    power: { type: 'number', about: '1 to {throws}', min: 1 },
  },
  does(stage, me, { direction, angle, power }): ActAnswer {
    const thing = me.hand;
    if (!me.throws) return { told: 'You cannot throw.', refused: true };
    if (power > me.throws) return { told: `Power must be a number from 1 to ${me.throws}.`, refused: true };
    if (!thing) return { told: 'You carry nothing.', refused: true };
    const isBlock = thing.what === BLOCK, threw = `You threw the ${stage.called(thing)}. `;
    const speed = power * SPEED, radians = (degrees: number) => (degrees * Math.PI) / 180;
    const forward = speed * Math.cos(radians(angle)), up = speed * Math.sin(radians(angle));
    const dx = Math.sin(radians(direction)), dy = Math.cos(radians(direction));
    stage.turn(me, [dx, dy]);
    const start = me.at[2] + HAND, from = me.cell;
    const path: Position[] = [[from[0] + 0.5, from[1] + 0.5, start]];
    const flown: Route = { path, over: FLIES };
    const done = (said: string): ActAnswer => ({ told: threw + said });

    const comeDown = (left: Place): string => {
      const at: Place = stage.bodyAt(left) === me ? [left[0], left[1], me.at[2] + me.tall] : left;
      const cell: Cell = [at[0], at[1]], catcher = stage.bodyAt(at);
      if (catcher && catcher !== me && catcher.jackling && !catcher.hand) {
        path.push([cell[0] + 0.5, cell[1] + 0.5, catcher.at[2] + HAND]);
        stage.hold(catcher, thing, flown);
        stage.tell(catcher, `You caught ${stage.a(thing)} that ${stage.who(catcher, me, true)} threw.`);
        return `${stage.who(me, catcher)} at ${stage.said(me, cell)} caught it.`;
      }
      const mine = same(cell, me.cell);
      const rests = stage.drop(thing, at, flown);
      if (!rests) return 'It fell out of the world and is gone.';
      const into = stage.block(rests);
      if (!isBlock && into) return `It fell into the ${stage.called(into)} at ${stage.said(me, cell)}.`;
      if (!isBlock) return mine ? `It landed at your feet. ${stage.where(me)}` : `It landed at ${stage.said(me, cell)}.`;
      return `It landed at ${stage.said(me, cell)}. ${rested(stage, me, thing)}${mine ? ` ${stage.standing(me)}` : ''}`;
    };

    let was: Place = [from[0], from[1], Math.floor(start)];
    for (let step = 1; step < 100_000; step++) {
      const t = step * 0.005;
      const z = start + up * t - (GRAVITY * t * t) / 2;
      const x = from[0] + 0.5 + dx * forward * t, y = from[1] + 0.5 + dy * forward * t;
      if (step % 10 === 0) path.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.round(z * 100) / 100]);
      const now: Place = [Math.floor(x), Math.floor(y), Math.floor(z)];
      if (now.every((n, i) => n === was[i])) continue;
      const block = stage.block(now), aside = !same([now[0], now[1]], [was[0], was[1]]);
      if (block && !stage.thingOf(block)!.liquid) {
        const what = aside ? `It hit the side of the ${stage.called(block)} at ${stage.said(me, [now[0], now[1]])} and dropped. `
          : now[2] > was[2] ? `It hit the ${stage.called(block)} over it and dropped. ` : '';
        return done(what + comeDown(was));
      }
      if (block) return done(comeDown(now));
      const hangs = isBlock && !same([now[0], now[1]], from) && !stage.bodyAt(now) && stage.open([now[0], now[1], now[2] - 1]) && stage.stays(thing, now);
      if (hangs) {
        stage.drop(thing, now, flown);
        return done(`It stuck to the side of a block and hangs at ${stage.said(me, [now[0], now[1]])}, ${now[2] + 1} high.`);
      }
      const other = stage.bodyAt(now);
      if (other && other !== me) {
        if (other.jackling && !other.hand) return done(comeDown(now));
        return done(`It hit ${stage.who(me, other, true)} at ${stage.said(me, [now[0], now[1]])} and dropped. ${comeDown(was)}`);
      }
      was = now;
    }
    stage.remove(thing, flown);
    return done('It flew out of sight.');
  },
}));
