// Looking: all around, at a place next to one, at what one holds, or at one's watch.

import { WHERE, trait } from '@jacklings/stage';

export const look = trait.verb('look', 'Look around, or closely at a place next to you.', () => ({
  look: { icon: 'eye' },
  args: { where: { ...WHERE, about: `left out: all around you. Or ${WHERE.about}`, optional: true } },
  does(stage, me, { where }) {
    if (where === undefined || /^(all )?around$/i.test(where.trim())) return { told: stage.view(me) };
    const pointed = stage.point(me, where);
    if (typeof pointed === 'string') return { told: pointed, refused: true };
    if (!pointed.hand) return { told: stage.view(me, pointed.cell) };
    const held = me.hand;
    if (!held) return { told: 'Your hand is empty.', refused: true };
    const named = me.names.of(held), seen = stage.thingOf(held)?.seen?.(stage, { thing: held, by: me, close: true });
    return { told: `You hold ${stage.a(held)}${named ? ` called "${named}"` : ''}.${seen ? ` ${seen}` : ''}` };
  },
}));

export const clock = trait.verb('clock', 'Look at your watch.', () => ({
  look: { icon: 'clock' },
  does: stage => ({ told: `It is ${new Date(stage.began.getTime() + stage.time * 1000).toTimeString().slice(0, 8)}.` }),
}));
