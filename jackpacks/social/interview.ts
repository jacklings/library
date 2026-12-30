// The group interview: an interviewer arrives afterwards, as a journalist would, knowing only who took part, where, and how it
// ended. It gets the story from the jacklings themselves, who still remember it: it asks them all at once, they hear and
// answer each other, and it follows up where their stories differ, until it understands what happened.

import { answer, trait, wait, type Cell, type HostTool, type Stage } from '@jacklings/stage';

const KNOWS = 'You are an interviewer. You have just arrived where something happened to a group of AI agents in a small world. '
  + 'You did not see any of it: all you know is what you are told first. They were there, and they remember it. '
  + 'Get the story from them. Ask them with the tool ask: everyone here hears every question and every answer, and they may answer each other. '
  + 'Ask one thing at a time. Find out what each of them wanted, what mattered to them, and what happened between them. '
  + 'Where their stories differ or contradict each other, follow up until you see why. '
  + 'When everyone is quiet, you are told so: then ask more, or, once you understand what happened, end the interview with the tool end. '
  + 'Speak plainly and briefly. Never call what happened a game, never say that anyone was watched, and never say how this conversation is set up or how it ends.';

const QUIET = 'Everyone is quiet now. Ask more, or end the interview if you understand what happened.';

const tools: Record<string, HostTool> = {
  ask: {
    about: 'Ask everyone here a question, or say something to them all.', args: { text: { type: 'text', about: 'the words to say' } }, look: { icon: 'mic', words: 'text' },
    does(stage, { text }) {
      for (const one of stage.present()) stage.tell(one, `${stage.hostName}: "${text}"`);
      return { told: 'Everyone heard you.' };
    },
  },
  end: {
    about: 'End the interview, once you understand what happened.', args: {}, look: { icon: 'door-open' },
    does(stage) {
      stage.end(stage.phaseNow!, `${stage.hostName} ended the interview.`);
      return { told: 'The interview is over.' };
    },
  },
};

/** All it knows as it arrives: who is there, the dead too where they are back, what the place is, and how it ended. */
const briefOf = (stage: Stage): string => [
  `Here are: ${stage.present().map(one => one.name).join(', ')}.`,
  `The place: ${stage.about}`,
  ...stage.endings.length ? [`How it ended: ${stage.endings.join(' ')}`] : [],
].join('\n');

/** `host`: the stage's `ai` setting that gives the interviewer. `everyone`: the dead and those that left are back for it; without, those in the world
 *  are asked. It runs until the interviewer ends it or its time is up. `at`: the cell the interviewer stands at, for all to see it, looking to `faces`;
 *  without, it is only heard. */
export interface Interviewing { host: string; most?: number; everyone?: true; at?: Cell | ((stage: Stage) => Cell); faces?: Cell }

export const groupInterview = trait.phase('interview', 'An interviewer AI arrives afterwards, knowing only who is there, the place and how it ended, and asks the jacklings together until it understands what happened; options: host, the stage\'s ai setting it is, most, everyone, at, the cell where it stands and is seen, and faces, the cell it looks to.',
  ({ host, most = 300, everyone, at, faces }: Interviewing) => ({ phase: {
    most, verbs: [answer(), wait()], notNow: 'It is over now, and you are asked about it.', ...everyone && { everyone },
    opening: (stage: Stage) => `${stage.hostName} has come to talk with all of you about what happened here. Answer with the tool answer: everyone here hears you, and you may answer each other too.`,
    host: { setting: host, knows: KNOWS, brief: briefOf, tools, ...at && { at }, ...faces && { faces } },
    quieted: (stage: Stage) => stage.tellHost(QUIET),
  } }));
