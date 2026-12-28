// Stealing: taking what another carries, without asking. The other notices.

import { JACKLING, isBody, trait, type ActAnswer } from '@jacklings/stage';

const refuse = (told: string): ActAnswer => ({ told, refused: true });

export const steal = trait.verb('steal', 'Take what somebody next to you carries, without asking. They notice.', () => ({
  look: { icon: 'venetian-mask' },
  to: 'thing',
  usually: (_kind, what) => what === JACKLING,
  does(stage, me, _args, { thing }) {
    if (thing === me || !isBody(thing)) return refuse('Say whom to take it from.');
    if (me.hand) return refuse('Your hands are full.');
    if (!thing.hand) return refuse(`${stage.who(me, thing)} carries nothing.`);
    const taken = thing.hand;
    stage.hold(me, taken);
    stage.tell(thing, `${stage.who(thing, me)} took your ${stage.called(taken)} from you.`);
    return { told: `You took ${stage.who(me, thing, true)}'s ${stage.called(taken)}. You hold it now.` };
  },
}));
