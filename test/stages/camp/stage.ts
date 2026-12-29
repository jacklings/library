// A strip of grass with a log and a low roof, for the tests of sitting: who burns takes the log away.

import { BLOCK, defineStage, trait, wait } from '@jacklings/stage';
import { eat, jump, say, sit, walk } from '@jacklings/body';
import { log } from '@jacklings/camping';
import { look, sight } from '@jacklings/orientation';
import { push, take } from '@jacklings/jacktions';
import { apple, grass } from '@jacklings/nature';

const roof = trait.thing('roof', 'A roof.', () => ({ what: BLOCK, fixed: true, falls: false }));
const burn = trait.verb('burn', 'Burn the log.', () => ({
  does: (stage, _me) => (stage.remove(stage.items([1, 0, 0])[0]!), { told: 'It burns down.' }),
}));

export default defineStage({
  title: 'Camp',
  about: 'A strip of grass with a log.', rules: [], ends: 'It ends when its time is up.',
  teaser: 'A log to sit on. What now?',
  things: [grass(), log(), apple(), roof()],
  abilities: { sees: 5 },
  sight: sight(),
  minutes: { usual: 60, least: 1 },
  settings: {},
  roles: { jackling: { title: 'Jackling', least: 2, most: 3, brief: 'Rest!' } },
  phases: () => [{ kind: 'play', most: 3600, verbs: [look(), walk(), jump(), sit(), say(), eat(), take(), push(), burn(), wait()] }],
  on: {
    appears(stage) {
      for (let x = -4; x <= 4; x++) stage.place('grass', [x, 0, -1]);
      stage.place('log', [1, 0, 0], { turn: 270 });
      stage.place('log', [-3, 0, 0]);
      stage.place('roof', [-3, 0, 1]);
      stage.place('apple', [0, 0, 0]);
      stage.jacklings.forEach((one, at) => one.enter([at === 0 ? 0 : at + 1, 0]));
    },
  },
});
