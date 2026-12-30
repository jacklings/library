// Talk: saying something out loud, whispering it or shouting it. Who hears it, and how much, hearing says.

import { trait } from '@jacklings/stage';
import { LOUDNESS, heard, type Loudness } from './hearing.ts';

const MOST = 500;
const DONE = { whisper: 'whispered', normal: 'said', shout: 'shouted' } satisfies Record<Loudness, string>;

const spoken = (name: string, about: string, loudness: Loudness) => trait.verb(name, about, () => ({
  look: { icon: 'message-circle', words: 'text', ...loudness !== 'normal' && { loudness } },
  args: { text: { type: 'text', about: 'the words to say' } },
  does(stage, me, { text }) {
    const said = text.slice(0, MOST);
    heard(stage, me, said, loudness);
    return { told: `You ${DONE[loudness]}: "${said}"` };
  },
}));

export const say = spoken('say', 'Say something out loud.', 'normal');
export const whisper = spoken('whisper', `Whisper something: only who is near hears it, at ${LOUDNESS.whisper.far * 100}% of the distance a voice carries.`, 'whisper');
export const shout = spoken('shout', `Shout something: it carries ${LOUDNESS.shout.far} times as far as a voice.`, 'shout');
