// The epilogue: at the end, the jacklings talk it over, until all are quiet or its time is up.

import { quiet, timeSaid, trait, type Jackling, type PhaseOf, type Stage, type Text, type Verb } from '@jacklings/stage';

const told = (text: Text, stage: Stage, me: Jackling) => (typeof text === 'string' ? text : text(stage, me));

/** `verbs`: what they talk it over with. `opening`: what is over, before how long they have. `everyone`: the dead and those that left come back for it;
 *  without, those in the world talk. */
export interface TalkingOver { verbs: Verb[]; most?: number; opening?: Text; begins?: PhaseOf['begins']; everyone?: true }

export const epilogue = trait.phase('epilogue', 'At the end, the jacklings talk about what happened, until all are quiet or its time is up; options: verbs, what they talk with, most, opening, begins, everyone.',
  ({ verbs, most = 60, opening = 'It is over now.', begins, everyone }: TalkingOver) => ({ phase: {
    most, countdown: true, reveals: true, verbs, ends: quiet(), ...begins && { begins }, ...everyone && { everyone },
    opening: (stage: Stage, me: Jackling) => `${told(opening, stage, me)} You have up to ${timeSaid(stage.left ?? most)} more to talk it over.`,
  } }));
