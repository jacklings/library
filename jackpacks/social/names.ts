// The verb name: what a jackling calls itself, others, things and places. Every jackling has a name of its own
// from the start; whether it is told it and knows the others', its stage says (`tellsNames`).

import { MOST_NAME, WHERE, isBody, trait } from '@jacklings/stage';

export const name = trait.verb('name', 'Give something a name of your own: what you hold, someone or something you see, a place, or yourself. You can point at it by that name then.', () => ({
  look: { icon: 'tag' },
  args: {
    name: { type: 'text' },
    what: { type: 'text', about: 'what it is, in a word or two, as you see it: "someone", what a thing is called, "place", or "yourself"' },
    where: { ...WHERE, about: `${WHERE.about}; left out when you name yourself`, optional: true },
  },
  does(stage, me, args) {
    const given = args.name.trim().slice(0, MOST_NAME), what = args.what.trim();
    if (!given) return { told: 'Name is missing.', refused: true };
    if (/^(around|yourself|place)$/i.test(given) || typeof stage.point(me, given, { within: 'anywhere' }) !== 'string')
      return { told: 'That cannot be a name: it already means something.', refused: true };
    if (/^(yourself|myself|me)$/i.test(what)) {
      me.names.give(me, given);
      return { told: `You call yourself "${given}" now.` };
    }
    if (args.where === undefined) return { told: 'Say where it is.', refused: true };
    const place = /^(the )?(place|spot)$/i.test(what);
    const pointed = stage.point(me, args.where, { within: 'sight', ...!place && { what } });
    if (typeof pointed === 'string') return { told: pointed, refused: true };
    const { cell, hand, things } = pointed, found = things[0];
    if (!hand && place) {
      me.names.give(cell, given);
      return { told: `You call the place ${stage.said(me, cell)} "${given}" now.` };
    }
    if (!found) return { told: 'There is nothing there to name.', refused: true };
    me.names.give(found.thing, given);
    if (isBody(found.thing)) return { told: `You call ${found.called} at ${stage.said(me, cell)} "${given}" now.` };
    return { told: `You call the ${found.called}${found.inHand ? ' in your hand' : ` at ${stage.said(me, cell)}`} "${given}" now.` };
  },
}));
