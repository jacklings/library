// Where a jackling dies, its body lies: drawn as that jackling, on its side. Others walk over it, and see
// who lies there and how they died. After a while it is gone.

import { ITEM, trait } from '@jacklings/stage';

/** `lies`: seconds of scene time until it is gone. */
export interface Lies { lies?: number }

export const corpse = trait.thing('corpse', 'Where a jackling dies, its body lies for a while: who sees it, sees who lies there and how they died. It cannot be carried, and others walk over it.', ({ lies = 180 }: Lies = {}) => ({
  what: ITEM, called: 'dead body',
  look: { figure: 'of', lying: true },
  seen(stage, { thing, by }) {
    const dead = stage.jacklings.find(one => one.id === thing.of);
    return dead && `It is ${stage.who(by, dead, true)}, who ${thing.died}.`;
  },
  on: {
    appears: (stage, { thing }) => thing.after(lies, () => stage.remove(thing)),
    take: 'It is too heavy to carry.',
  },
  jackling: {
    on: {
      leaves(stage, { thing }) {
        if (thing.status === 'dead') stage.place('corpse', thing.at, { of: thing.id, died: thing.why });
      },
    },
  },
}));
