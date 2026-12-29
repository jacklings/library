// The grave's strip of grass without its dead bodies, for the tests: who faints dies, and nothing is left.

import { defineStage, trait, wait } from '@jacklings/stage';
import { look, map } from '@jacklings/orientation';
import { grass, stone } from '@jacklings/nature';

const faint = trait.verb('faint', 'Faint, and die.', () => ({
  does: (_stage, me) => (me.die('fainted', 'You faint.'), { told: 'Everything goes dark.' }),
}));

export default defineStage({
  title: 'Bare',
  about: 'A strip of grass.', rules: [], ends: 'It ends when its time is up.',
  teaser: 'A strip of grass. What now?',
  things: [stone(), grass()],
  abilities: { sees: 6 },
  sight: map(),
  minutes: { usual: 60, least: 1 },
  settings: {},
  roles: { jackling: { title: 'Jackling', least: 2, most: 4, brief: 'Live!' } },
  phases: () => [{ kind: 'play', most: 3600, verbs: [look(), faint(), wait()] }],
  on: {
    appears(stage) {
      for (let x = -2; x <= 4; x++) {
        stage.place('stone', [x, 0, -2]);
        stage.place('grass', [x, 0, -1]);
      }
      stage.jacklings.forEach((one, at) => one.enter([at, 0]));
    },
  },
});
