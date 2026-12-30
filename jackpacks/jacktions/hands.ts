// What hands do: take, put down and give. A taken block leaves its place and is in the hand, and a
// block again where it is put.

import { BLOCK, ITEM, JACKLING, POSITION, REACH, isBody, trait, type ActAnswer, type Body, type Place, type Stage } from '@jacklings/stage';
import { rested, roomFor } from './rest.ts';

const refuse = (told: string): ActAnswer => ({ told, refused: true });

export const take = trait.verb('take', 'Take something: what lies on top where you point.', () => ({
  look: { icon: 'hand-grab' },
  to: 'thing',
  usually: (thing, what) => what === ITEM || (what === BLOCK && !thing.fixed),
  does(stage, me, _args, { thing, inHand }) {
    if (isBody(thing)) return refuse('You cannot carry somebody.');
    if (inHand) return refuse('You hold it already.');
    if (me.hand) return refuse('Your hands are full.');
    stage.hold(me, thing);
    return { told: `You took ${stage.a(thing)}. ${stage.standing(me)}`.trimEnd() };
  },
}));

/** At `height`, a level, or else on top of what is there. */
function putDown(stage: Stage, me: Body, where: string, height: number | undefined): ActAnswer {
  const thing = me.hand;
  if (!thing) return refuse('You carry nothing.');
  const pointed = stage.point(me, where);
  if (typeof pointed === 'string') return refuse(pointed);
  if (pointed.hand) return refuse('Say where to put it down.');
  const { cell } = pointed, [x, y] = cell, mine = x === me.cell[0] && y === me.cell[1];
  stage.turn(me, [x - me.cell[0], y - me.cell[1]]);
  const there = stage.bodyAt(pointed.at);
  if (there && there !== me && height === undefined) return refuse(`${stage.who(me, there)} stands there.`);
  if (thing.what !== BLOCK) {
    const to: Place = height !== undefined ? [x, y, height + 1] : pointed.at;
    if (!stage.open(to)) return refuse(`There is no room for it there: ${stage.a(stage.block(to)!)} is there.`);
    return stage.drop(thing, to) ? { told: `You put the ${stage.called(thing)} down at ${stage.said(me, cell)}. ${stage.where(me)}` }
      : { told: `You put the ${stage.called(thing)} down. It falls out of the world and is gone.` };
  }
  const before = pointed.at[2], feet = me.at[2], from = height ?? before;
  if (height === undefined && !stage.open(pointed.at)) return refuse(`There is no room for it there: ${stage.a(stage.block(pointed.at)!)} is there, ${before + 1} high.`);
  if (mine && height === undefined && !roomFor(stage, me, [x, y, feet + 1])) return refuse('There is no room over your head to step up on it.');
  if (height !== undefined) {
    const taken = stage.bodyAt([x, y, from]);
    if (Math.abs(from - feet) > me.reaches) return refuse(`A block ${from + 1} high is out of your reach: standing ${feet} high, you reach from ${feet - me.reaches + 1} to ${feet + me.reaches + 1}.`);
    if (!stage.open([x, y, from])) return refuse(`There is ${stage.a(stage.block([x, y, from])!)} already, ${from + 1} high at ${stage.said(me, cell)}.`);
    if (taken) return refuse(taken === me ? 'You are there yourself.' : `${stage.who(me, taken)} stands there.`);
  }
  if (mine && from === feet) stage.move(me, [x, y, feet + 1]);
  const came = stage.drop(thing, [x, y, from]);
  if (!came) return { told: 'You put the block down. It falls out of the world and is gone.' };
  const fell = height !== undefined && came[2] < from ? 'Nothing holds it there, so it fell. ' : '';
  return { told: `You put the block down at ${stage.said(me, cell)}. ${fell}${rested(stage, me, thing)} ${stage.standing(me)}`.trimEnd() };
}

export const put = trait.verb('put', 'Put down what you carry. A block can be put at a height, over your head too: it stays there if a block under it or beside it holds it, else it falls.', () => ({
  look: { icon: 'arrow-down-to-dot' },
  args: {
    where: { type: 'text', about: `a position like ${POSITION}, or "here", or a name you gave a place or a thing there: ${REACH}` },
    height: { type: 'number', whole: true, optional: true, about: 'for a block: how high the place is to be with it, from {reaches - 1} below your feet to {reaches + 1} above them. Left out: it goes on top of what is there, up to {reaches} below or above your feet' },
  },
  does: (stage, me, { where, height }) => putDown(stage, me, where, height === undefined ? undefined : height - 1),
}));

export const give = trait.verb('give', 'Give what you carry to somebody next to you.', () => ({
  look: { icon: 'hand-heart' },
  to: 'thing',
  usually: (_kind, what) => what === JACKLING,
  does(stage, me, _args, { thing }) {
    if (thing === me || !isBody(thing)) return refuse('Say whom to give it to.');
    if (!me.hand) return refuse('You carry nothing.');
    if (thing.hand) return refuse(`${stage.who(me, thing)} has full hands.`);
    const given = me.hand;
    stage.hold(thing, given);
    stage.tell(thing, `${stage.who(thing, me)} gave you ${stage.a(given)}. You hold it now.`);
    return { told: `You gave ${stage.who(me, thing, true)} your ${stage.called(given)}.` };
  },
}));
