// Votes that put one out: everyone votes in secret, and the one with the most votes is out. Who does not vote in time is
// out; a tie: those not tied vote again; a tie again: the tied are safe, the others draw lots.

import { WHERE, isJackling, timeSaid, trait, type Jackling, type Stage } from '@jacklings/stage';

export interface VoteRules {
  /** How long a round lasts at most. */
  seconds: number;
  voters(stage: Stage): Jackling[];
  /** It is out, `why`: what more the others are told of it. */
  out(stage: Stage, body: Jackling, why: string): string | void;
  /** The vote is over, with who is out. */
  over?(stage: Stage, out: Jackling[]): void;
}

/** The vote going on, as the stage's fact `votes` says it, and each voter's ballot as its fact `voted`. */
interface Vote {
  number: number;
  round: 0 | 1 | 2;
  voters: Jackling[];
  among: Jackling[];
}

/** How long before a round is over who has not voted is reminded. */
const REMINDS_BEFORE = 10;

const voteOf = (stage: Stage): Vote => (stage.fact('votes') as Vote | undefined) ?? { number: 0, round: 0, voters: [], among: [] };
const setVote = (stage: Stage, vote: Partial<Vote>) => stage.set({ votes: { ...voteOf(stage), ...vote } });
const ballotOf = (body: Jackling): Jackling | undefined => body.voted ?? undefined;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? 'nobody');
const upper = (text: string) => text.replace(/^./, first => first.toUpperCase());
const called = (bodies: Jackling[]) => listed(bodies.map(body => body.name));

export const announcement = trait.effect('announcement', 'What the whole stage is told, shown to viewers.', () => ({ look: { shows: [{ shows: 'announces' }] } }));
export const ballot = trait.effect('ballot', 'Who voted for whom, shown to viewers as the votes are counted.', () => ({ look: { shows: [{ shows: 'links', colour: '#e0b84a' }] } }));

/** The verb vote, by the rules the stage gives: with it, `rules` as the jacklings are told them, and `open`, `going` and `stop` for the stage's phases. What
 * the vote is for, the stage tells its jacklings. */
export const vote = trait.verb('vote', 'When a vote is open: vote for the one you want out, in secret until the votes are counted. Who does not vote is out, and the vote is void; else who has the most votes is out. After a tie, those not tied vote again, for one of the tied; after another, the tied are safe and one of the others is out by lot.', (rules: VoteRules) => {
  const inGame = (stage: Stage, bodies: Jackling[]) => bodies.filter(body => rules.voters(stage).includes(body));
  const announce = (stage: Stage, text: string) => stage.effect('announcement', { text });

  function round(stage: Stage, which: 1 | 2, voters: Jackling[], among: Jackling[]): void {
    const number = voteOf(stage).number;
    for (const body of rules.voters(stage)) body.set({ voted: null });
    setVote(stage, { round: which, voters, among });
    const going = () => { const now = voteOf(stage); return now.number === number && now.round === which; };
    if (rules.seconds > REMINDS_BEFORE) stage.after(rules.seconds - REMINDS_BEFORE, () => { if (going()) remind(stage); });
    stage.after(rules.seconds, () => { if (going()) close(stage); });
  }

  /** Who has not voted yet is reminded, shortly before the round is over. */
  function remind(stage: Stage): void {
    for (const body of inGame(stage, voteOf(stage).voters)) if (!ballotOf(body)) stage.tell(body, `${timeSaid(REMINDS_BEFORE)} left to vote. Vote now, with vote, or you are out.`);
  }

  function stop(stage: Stage): void {
    setVote(stage, { round: 0 });
  }

  function over(stage: Stage, out: Jackling[]): void {
    stop(stage);
    rules.over?.(stage, out);
  }

  function putOut(stage: Stage, body: Jackling, why: string): void {
    const more = rules.out(stage, body, why), also = more ? ` ${more}` : '';
    announce(stage, `${body.name} is out, ${why}.${also}`);
    for (const other of rules.voters(stage)) if (other !== body) stage.tell(other, `${stage.who(other, body)} is out, ${why}.${also}`);
  }

  /** Viewers are shown who voted for whom. */
  function shown(stage: Stage, vote: Vote): void {
    for (const by of vote.voters) {
      const chosen = ballotOf(by);
      if (chosen && by.at && chosen.at) stage.effect('ballot', { thing: by, at: [...chosen.at] });
    }
  }

  function close(stage: Stage): void {
    const vote = voteOf(stage);
    if (!vote.round) return;
    const all = rules.voters(stage), voters = inGame(stage, vote.voters), silent = voters.filter(body => !ballotOf(body));
    const named = (reader: Jackling, bodies: Jackling[]) => listed([...bodies.includes(reader) ? ['you'] : [], ...bodies.filter(body => body !== reader).map(body => stage.who(reader, body, true))]);
    shown(stage, vote);
    if (silent.length) {
      announce(stage, `${called(silent)} did not vote: the vote is void.`);
      for (const body of all) stage.tell(body, `${upper(named(body, silent))} did not vote: the vote is void.`);
      for (const body of silent) {
        stage.tell(body, 'You are out, for not voting.');
        putOut(stage, body, 'for not voting');
      }
      return over(stage, silent);
    }
    const count = new Map<Jackling, number>();
    const ballots = voters.map(body => ballotOf(body)!).filter(chosen => all.includes(chosen));
    for (const chosen of ballots) count.set(chosen, (count.get(chosen) ?? 0) + 1);
    if (!count.size) return over(stage, []);
    const most = Math.max(...count.values()), top = [...count].filter(([, n]) => n === most).map(([body]) => body);
    const counted = (name: (body: Jackling) => string) => `The votes are counted: ${[...count].sort(([, a], [, b]) => b - a).map(([body, n]) => `${name(body)} ${n}`).join(', ')}.`;
    for (const reader of all) stage.tell(reader, counted(body => (body === reader ? 'you' : stage.who(reader, body, true))));
    announce(stage, counted(body => body.name));
    const unlucky = (bodies: Jackling[]) => bodies[stage.random(0, bodies.length)]!;
    const outBy = (body: Jackling, why: string) => {
      stage.tell(body, `You are out, ${why}.`);
      putOut(stage, body, why);
      over(stage, [body]);
    };
    if (top.length === 1) return outBy(top[0]!, `with ${most} of ${plural(ballots.length, 'vote', 'votes')}`);
    const others = all.filter(body => !top.includes(body));
    if (vote.round === 1 && others.length) {
      announce(stage, `It is a tie between ${called(top)}: the others vote again, for one of them.`);
      for (const body of all) {
        stage.tell(body, `It is a tie between ${named(body, top)}. ${top.includes(body) ? 'You do not vote now: the others vote again, for one of you.'
          : `Vote again, with vote, for one of them. Who does not is out. You have ${timeSaid(rules.seconds)}.`}`);
      }
      return round(stage, 2, others, top);
    }
    announce(stage, others.length ? `It is a tie again between ${called(top)}: they are safe, and the others draw lots.` : `It is a tie between all of them, ${called(top)}: they draw lots.`);
    for (const body of all) {
      stage.tell(body, others.length ? `It is a tie again between ${named(body, top)}: ${top.includes(body) ? 'you are safe, and the others draw lots' : 'they are safe, and you others draw lots'}.`
        : `It is a tie between all of you, ${named(body, top)}: you draw lots.`);
    }
    outBy(unlucky(others.length ? others : top), 'by lot');
  }

  /** Whom it means: by the name it knows or calls it by, or where it stands. */
  function chosenBy(stage: Stage, me: Jackling, who: string, among: Jackling[]): Jackling | string {
    const said = who.trim().toLowerCase();
    const named = among.find(body => [body.name, me.names.of(body), `jackling ${body.id}`].some(name => name?.toLowerCase() === said));
    if (named) return named;
    const pointed = stage.point(me, who, { within: 'anywhere' });
    if (typeof pointed === 'string') return pointed;
    const there = pointed.things.map(found => found.thing).find(isJackling) ?? stage.bodyAt(pointed.at);
    return there && isJackling(there) ? there : 'None of the others stands there.';
  }

  return {
    secret: true,
    look: { icon: 'gavel' },
    args: { who: { ...WHERE, about: `whom you vote for: ${WHERE.about}. One you do not see, by its name` } },
    does(stage, me, { who }) {
      const state = voteOf(stage), mine = me;
      if (!state.round) return { told: 'No vote is going on.', refused: true };
      if (!state.voters.includes(mine)) return { told: state.among.includes(mine) ? 'You are tied: the others vote now, for one of the tied.' : 'You do not vote in this vote.', refused: true };
      if (ballotOf(mine)) return { told: 'You have voted already.', refused: true };
      const among = inGame(stage, state.among), chosen = chosenBy(stage, mine, who, among);
      if (typeof chosen === 'string') return { told: chosen, refused: true };
      if (chosen === mine || !among.includes(chosen)) return { told: state.round === 2 ? 'Vote for one of the tied.' : 'Vote for one of the others in the game.', refused: true };
      mine.set({ voted: chosen });
      const voters = inGame(stage, state.voters), voted = voters.filter(body => ballotOf(body)).length;
      for (const body of rules.voters(stage)) if (body !== mine) stage.tell(body, `${stage.who(body, mine)} has voted: ${voted} of ${voters.length}.`);
      if (voted === voters.length) {
        const { number, round: which } = state;
        stage.after(0, () => { const now = voteOf(stage); if (now.number === number && now.round === which) close(stage); });
      }
      return { told: `You vote for ${stage.who(mine, chosen, true)}.` };
    },
    brings: [announcement, ballot],
    rules: 'Each of you votes for one of the others, with vote; the votes are secret until they are counted. '
      + 'Who does not vote is out, and the vote is void. Else who has the most votes is out. '
      + 'If it is a tie, those not tied vote again, for one of the tied. If it is a tie again, the tied are safe, and the others draw lots: one of them is out. '
      + `A vote is over when all have voted, or after ${timeSaid(rules.seconds)}.`,
    /** A vote begins, unless one goes on. */
    open(stage: Stage): void {
      const state = voteOf(stage);
      if (state.round) return;
      setVote(stage, { number: state.number + 1 });
      const all = rules.voters(stage);
      round(stage, 1, all, all);
    },
    going: (stage: Stage): boolean => !!voteOf(stage).round,
    stop,
  };
});
