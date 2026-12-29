// A strip of grass with a pond at its east end, for the tests: who faints dies where it stands, who dives
// into the pond drowns, and where one dies its body lies for a minute.

import { defineStage, leave, trait, wait } from '@jacklings/stage';
import { corpse, walk } from '@jacklings/body';
import { look, map } from '@jacklings/orientation';
import { take } from '@jacklings/jacktions';
import { name } from '@jacklings/social';
import { grass, stone, water } from '@jacklings/nature';

const faint = trait.verb('faint', 'Faint, and die.', () => ({
  does: (_stage, me) => (me.die('fainted', 'You faint.'), { told: 'Everything goes dark.' }),
}));
const dive = trait.verb('dive', 'Dive into the pond.', () => ({
  does: (stage, me) => (stage.move(me, [5, 0, -1]), { told: 'You dive.' }),
}));

export default defineStage({
  title: 'Field',
  about: 'A strip of grass with a pond at its east end.', rules: [], ends: 'It ends when its time is up.',
  teaser: 'A strip of grass and a pond. What now?',
  things: [stone(), grass(), water(), corpse({ lies: 60 })],
  abilities: { sees: 6 },
  sight: map(),
  minutes: { usual: 60, least: 1 },
  settings: {},
  roles: { jackling: { title: 'Jackling', least: 2, most: 4, brief: 'Live!' } },
  phases: () => [{ kind: 'play', most: 3600, verbs: [look(), walk(), take(), faint(), dive(), name(), leave(), wait()] }],
  on: {
    appears(stage) {
      for (let x = -2; x <= 6; x++) {
        stage.place('stone', [x, 0, -2]);
        stage.place(x >= 5 ? 'water' : 'grass', [x, 0, -1]);
      }
      stage.jacklings.forEach((one, at) => one.enter([at, 0]));
    },
  },
});
