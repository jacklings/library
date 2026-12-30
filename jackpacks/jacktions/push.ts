// Pushing something or somebody next to one a step away from one.

import { BLOCK, ITEM, JACKLING, isBody, trait, type ActAnswer, type Cell, type Place, type Route } from '@jacklings/stage';
import { FLIES, middle, rested } from './rest.ts';

const refuse = (told: string): ActAnswer => ({ told, refused: true });

export const push = trait.verb('push', 'Push something or somebody next to you one step away from you: it falls if nothing holds it there.', () => ({
  look: { icon: 'move', moves: 'push' },
  to: 'thing',
  usually: (_kind, what) => what === JACKLING,
  does(stage, me, _args, found): ActAnswer {
    const { thing } = found, [x, y] = found.cell, dx = x - me.cell[0], dy = y - me.cell[1];
    if (found.inHand) return refuse('You hold it.');
    if (!dx && !dy) return refuse('You cannot push what is under you.');
    const to: Cell = [x + dx, y + dy], level = thing.at![2];
    const blocked = `what is at ${stage.said(me, to)} is in the way`;
    if (isBody(thing)) {
      const who = stage.who(me, thing, true), pusher = stage.who(thing, me), step = stage.stepTo(thing, to, 0);
      if (!('to' in step)) return refuse(`You pushed ${who}, but ${blocked}.`);
      const behind = stage.bodyAt(step.to, { tall: thing.tall, but: thing });
      if (behind) return refuse(`${stage.who(me, behind)} at ${stage.said(me, to)} is in the way.`);
      const into = stage.block(step.to);
      stage.tell(thing, `${pusher} pushed you.`);
      stage.move(thing, step.to);
      if (!thing.alive) return { told: `You pushed ${who} into the ${stage.called(into ?? 'water')}.` };
      stage.tell(thing, stage.where(thing));
      return { told: `You pushed ${who} to ${stage.said(me, to)}.` };
    }
    const behind = stage.bodyAt([to[0], to[1], level]);
    if (behind) return refuse(`${stage.who(me, behind)} at ${stage.said(me, to)} is in the way.`);
    const next: Place = [to[0], to[1], level];
    if (!stage.open(next)) return refuse(`You pushed the ${found.called}, but ${blocked}.`);
    if (thing.what === ITEM) {
      const rests = stage.drop(thing, next);
      return { told: `You pushed the ${found.called} to ${stage.said(me, to)}.${rests ? '' : ' It fell out of the world and is gone.'}` };
    }
    if (thing.what !== BLOCK) return refuse(`You cannot push the ${found.called}.`);
    if (stage.bodyAt([x, y, level + 1])) return refuse('Somebody stands on it.');
    const slid: Route = { path: [middle(thing.at!), middle(next)], over: FLIES };
    if (!stage.drop(thing, next, slid)) return { told: `You pushed the ${found.called} out of the world. It is gone.` };
    return { told: `You pushed the ${found.called} to ${stage.said(me, to)}. ${rested(stage, me, thing)}` };
  },
}));
