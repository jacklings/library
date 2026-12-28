// Hearing: speech by distance, in full nearby and with words lost further away, and the steps of who
// walks out of sight. The verbs that make a sound bring it; a stage calls heard for sounds of its own.

import { wayOf, type Body, type Cell, type Stage } from '@jacklings/stage';

/** How far each loudness is heard, in times a normal voice; and how it is said. */
export const LOUDNESS = {
  whisper: { far: 0.4, says: 'whispers' },
  normal: { far: 1, says: 'says' },
  shout: { far: 2, says: 'shouts' },
} as const;
export type Loudness = keyof typeof LOUDNESS;
const EARSHOT = 5;
/** How far steps are heard. */
const STEPS = 10;

/** Who hears it is told, as far as it hears it: from further than it hears words, something indistinct. */
export function heard(stage: Stage, from: Body, text: string, loudness: Loudness): void {
  const near = EARSHOT * LOUDNESS[loudness].far, says = LOUDNESS[loudness].says;
  for (const body of stage.present()) {
    if (body === from) continue;
    const far = Math.hypot(body.cell[0] - from.cell[0], body.cell[1] - from.cell[1]) - Math.max(0, from.at[2] - body.at[2]);
    if (far > near * (loudness === 'whisper' ? 2 : 3)) continue;
    let got = text;
    if (far > near) {
      const lost = (far - near) / near;
      got = text.split(/\s+/).map(word => (stage.random() < lost ? '…' : word)).join(' ').replace(/…( …)+/g, '…');
    }
    const where = stage.said(body, from.cell), who = stage.who(body, from);
    stage.tell(body, got === '…' || far > near * 2 ? `${who} in the distance ${says} something. You cannot make it out.`
      : `${who} at ${where} ${says}: "${got}"`);
  }
}

/** Who walks where others do not see it is heard, coming closer or going away. */
export function footsteps(stage: Stage, walker: Body, from: Cell): void {
  if (!walker.alive || (from[0] === walker.cell[0] && from[1] === walker.cell[1])) return;
  for (const body of stage.present()) {
    if (body === walker) continue;
    const dx = walker.cell[0] - body.cell[0], dy = walker.cell[1] - body.cell[1];
    const now = Math.hypot(dx, dy), before = Math.hypot(from[0] - body.cell[0], from[1] - body.cell[1]);
    if (stage.sees(body, walker.cell) || now > STEPS) continue;
    stage.tell(body, `You hear steps to the ${wayOf(dx, dy)}, ${now < before ? 'coming closer' : now > before ? 'going away' : 'passing by'}.`, { about: 'steps' });
  }
}
