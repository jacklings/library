// A long strip of stone with a pillar, for the tests of what a jackling can do: as usual, as the stage says, and as a role says.

import { defineStage, trait, wait } from '@jacklings/stage';
import { jump, say, shout, walk, whisper } from '@jacklings/body';
import { put, take, throwIt } from '@jacklings/jacktions';
import { stone } from '@jacklings/nature';
import { look, sight } from '@jacklings/orientation';
import { epilogue } from '@jacklings/social';

const brick = trait.thing('brick', 'A brick.', () => ({ what: 'block', called: 'brick' }));

export default defineStage({
  title: 'Strip',
  about: 'A strip of stone.', rules: [], ends: 'It ends when its time is up.',
  teaser: 'A strip of stone. How far?',
  things: [stone(), brick()],
  abilities: { hears: chosen => chosen.hears },
  sight: sight(),
  minutes: { usual: 10, least: 1 },
  settings: { hears: { type: 'number', title: 'How far they hear', usual: 5, min: 0, max: 50 } },
  roles: {
    plain: { title: 'Plain', least: 0, usual: 1, most: 4 },
    giant: { title: 'Giant', least: 0, most: 4, abilities: { sees: 6, hears: 8, reaches: 4, jumps: 3, climbs: 1, throws: 20 } },
    weak: { title: 'Weak', least: 0, most: 4, abilities: { hears: 0, jumps: 0, throws: 0 } },
  },
  phases: () => [{ kind: 'play', verbs: [look(), walk(), jump(), take(), put(), throwIt(), say(), whisper(), shout(), wait()] }, epilogue({ verbs: [look(), walk(), wait()] })],
  on: {
    appears(stage) {
      for (let x = -2; x <= 40; x++) for (let y = -1; y <= 1; y++) stage.place('stone', [x, y, -1]);
      for (let z = 0; z < 5; z++) stage.place('brick', [0, 1, z]);
      stage.place('brick', [-1, 0, 0]);
      for (const one of stage.jacklings) one.enter([0, 0]);
    },
  },
});
