// Sitting: on a thing that is a seat, which says by its `seat` how high one sits on it, or on the ground where
// one stands. Who sits stays seated until it is somewhere else, or its seat is.

import { trait, type ActAnswer, type Body, type Handle, type Place, type Stage, type Target } from '@jacklings/stage';

/** The fact of a jackling that sits: how many levels above its place, or below it. */
const SITS = 'sits';

/** `where`: where it and its seat were when it sat down. */
interface Seated { seat?: Handle; where: string }

const seated = new WeakMap<Body, Seated>();

const whereOf = (me: Body, seat?: Handle): string => JSON.stringify([me.at, seat && !seat.gone ? seat.at : null]);

/** How it sits, if it still does. */
function sitting(me: Body): Seated | undefined {
  const sat = seated.get(me);
  return sat && whereOf(me, sat.seat) === sat.where ? sat : undefined;
}

function standsUp(me: Body): void {
  if (seated.delete(me)) me.set({ [SITS]: null });
}

const on = (stage: Stage, seat?: Handle): string => `on the ${seat ? stage.called(seat) : 'ground'}`;

const roomAt = (stage: Stage, me: Body, [x, y, z]: Place): boolean => Array.from({ length: me.tall }, (_, up) => up).every(up => stage.open([x, y, z + up]));

/** The step that turns a body to these compass degrees. */
const towards = (turn: number): [number, number] => [Math.sin(turn * Math.PI / 180), Math.cos(turn * Math.PI / 180)];

const refuse = (told: string): ActAnswer => ({ told, refused: true });

export const sit = trait.verb('sit', 'Sit down: on a seat, or on the ground where you stand. You stay seated until you walk away.', () => ({
  look: { icon: 'armchair' },
  to: 'thing',
  called: 'sit on',
  alone: 'on the ground where you stand',
  usually: thing => thing.seat !== undefined,
  does(stage, me, _args, target?: Target): ActAnswer {
    const seat = target?.thing, at = target?.at ?? me.at, sat = sitting(me);
    if (target?.inHand) return refuse(`You hold the ${target.called}: put it down first.`);
    if (sat && sat.seat === seat) return refuse(`You sit ${on(stage, seat)} already.`);
    const there = stage.bodyAt(at, { tall: me.tall, but: me });
    if (there) return refuse(`${stage.who(me, there)} is there already.`);
    if (!roomAt(stage, me, at)) return refuse(`There is no room for you ${on(stage, seat)}.`);
    if (seat) {
      stage.turn(me, towards(seat.turn));
      stage.move(me, at);
    }
    seated.set(me, { ...seat && { seat }, where: whereOf(me, seat) });
    me.set({ [SITS]: seat ? seat.at![2] + stage.thingOf(seat)!.seat! - at[2] : 0 });
    return { told: `You sit down ${on(stage, seat)}.` };
  },
  jackling: {
    look: { sits: SITS },
    seen(stage, { thing, by }) {
      const sat = sitting(thing);
      return sat && `${thing === by ? 'You sit' : 'It sits'} ${on(stage, sat.seat)}.`;
    },
    on: {
      settles: (_stage, { thing }) => void (sitting(thing) || standsUp(thing)),
      leaves: (_stage, { thing }) => standsUp(thing),
    },
  },
}));
