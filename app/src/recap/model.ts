/**
 * The weekly recap (the commish's request, 2026-12-01): once a week settles,
 * on its Monday, a few cards to swipe through on Game Day: your result, the
 * MVP, your biggest points leak, and this week's opponent with the odds.
 * Shareable as one picture for the group chat. Pure, so it is tested apart
 * from the screen: the screen passes in the weeks, names and rank histories.
 */
import { GROUP, HOUSE, LANES, MODE_NAMES, biggestLeak, isPairedMode, weekOdds, weekPeriod, type GroupMode, type HabitStats, type Lane, type WeekMode } from '@tcl/engine';

/** How long the recap stays on Game Day after its week settles: Monday noon to Thursday noon. */
export const RECAP_HOURS = 72;

type Outcome = 'win' | 'draw' | 'loss' | 'none';

/** A season's week, as the recap reads it. */
export interface RecapWeek {
  id: string;
  week?: number;
  mode?: string;
  settledAt?: number | null;
  results?: Record<string, { opponent: string; points: number; opponentPoints: number; outcome: Outcome; seasonPoints?: number }>;
  awards?: { mvp?: string[]; bust?: string[] };
  stats?: Record<string, HabitStats>;
  pairs?: readonly { a: string; b: string }[];
}

export interface RecapInput {
  me: string;
  seasonId: string;
  weeks: readonly RecapWeek[];
  now: number;
  name: (player: string) => string;
  /** A player's rank history, for this week's odds. */
  history: (player: string) => readonly { season: string; period: string; points: number }[] | null | undefined;
}

export interface Recap {
  period: string;
  week: number;
  result: { headline: string; score: string | null; outcome: Outcome; seasonPoints: number | null };
  mvp: { players: string[]; names: string; points: number | null; you: boolean } | null;
  /** Null when the week kept no habits (settled before they were kept). */
  leak: { kind: keyof HabitStats['leaks'] | null; points: number; text: string } | null;
  next: { week: number | null; opponent: string | null; name: string | null; odds: number | null; mode: string | null; text: string };
  /** The recap in words, for the share sheet. */
  text: string;
}

const LANE_NAMES: Record<Lane, string> = { mind: 'Mind', body: 'Body', wildcard: 'Wildcard' };
const tenth = (value: number) => Math.round(value * 10) / 10;
const points = (value: number) => String(tenth(value)).replace('-', '−');
/** `24–20`, or `24 to −5` when a side is below zero, so the dash and the minus don't run together. */
const scoreline = (a: number, b: number) => `${points(a)}${a < 0 || b < 0 ? ' to ' : '–'}${points(b)}`;
const joined = (names: readonly string[]) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

const LEAK_WORDS: Record<keyof HabitStats['leaks'], { name: string; text: (points: string, lane?: Lane) => string }> = {
  goals: { name: 'missed goals', text: (n, lane) => `Missed goals cost you ${n} points.${lane ? ` ${LANE_NAMES[lane]} was hit least.` : ''}` },
  screen: { name: 'screen time', text: (n) => `Screen time cost you ${n} points against its best.` },
  beers: { name: 'beers', text: (n) => `Beers cost you ${n} points.` },
  noShows: { name: 'days with nothing logged', text: (n) => `Days with nothing logged cost you ${n} points.` },
};

/** Your result in words: against a player or The House, or as your side in group play. */
function resultOf(result: NonNullable<RecapWeek['results']>[string], name: RecapInput['name']): Recap['result'] {
  const seasonPoints = result.seasonPoints ?? null;
  if (result.outcome === 'none') return { headline: `You scored ${points(result.points)}`, score: null, outcome: 'none', seasonPoints };
  const score = scoreline(result.points, result.opponentPoints);
  if (result.opponent === GROUP) {
    const headline = result.outcome === 'win' ? 'Your side won' : result.outcome === 'loss' ? 'Your side lost' : 'The sides drew';
    return { headline, score, outcome: result.outcome, seasonPoints };
  }
  const them = name(result.opponent);
  const headline = result.outcome === 'win' ? `You beat ${them}` : result.outcome === 'loss' ? `${them} beat you` : `You drew with ${them}`;
  return { headline, score, outcome: result.outcome, seasonPoints };
}

/** The week after: your opponent and the odds, a group-play mode, the playoffs, or the end. */
function nextOf(input: RecapInput, week: number): Recap['next'] {
  const doc = input.weeks.find((each) => each.id === weekPeriod(week + 1));
  if (!doc) {
    const playoffs = input.weeks.some((each) => /^p[0-9]+$/.test(each.id));
    return { week: null, opponent: null, name: null, odds: null, mode: null, text: playoffs ? 'Playoffs next' : 'That was the last week of the regular season' };
  }
  const mode = (doc.mode ?? 'regular') as WeekMode;
  const modeName = mode === 'regular' ? null : (MODE_NAMES[mode as GroupMode] ?? null);
  const number = week + 1;
  if (!isPairedMode(mode)) return { week: number, opponent: null, name: null, odds: null, mode, text: `Week ${number} is ${modeName ?? 'group play'}` };
  const pair = doc.pairs?.find((each) => each.a === input.me || each.b === input.me);
  const opponent = pair ? (pair.a === input.me ? pair.b : pair.a) : null;
  const opponentName = opponent ? input.name(opponent) : null;
  const odds = opponent && opponent !== HOUSE ? weekOdds(input.history(input.me), input.history(opponent), input.seasonId, number) : null;
  const against = opponentName ? `you against ${opponentName}` : 'no matchup for you yet';
  return { week: number, opponent, name: opponentName, odds, mode: mode === 'regular' ? null : mode, text: modeName ? `Week ${number} is ${modeName}: ${against}` : `Week ${number}: ${against}` };
}

/**
 * The recap of your latest settled regular week, for RECAP_HOURS after it
 * settles, or `null`: before any week settles, after that, and for a week
 * you didn't play.
 */
export function weeklyRecap(input: RecapInput): Recap | null {
  const settled = input.weeks.filter((each) => /^w[0-9]+$/.test(each.id) && typeof each.settledAt === 'number' && each.results).sort((a, b) => b.id.localeCompare(a.id))[0];
  if (!settled || input.now - settled.settledAt! > RECAP_HOURS * 3_600_000) return null;
  const mine = settled.results![input.me];
  if (!mine) return null;
  const week = settled.week ?? Number(settled.id.slice(1));

  const result = resultOf(mine, input.name);

  const mvps = settled.awards?.mvp ?? [];
  const mvp = mvps.length
    ? {
        players: mvps,
        names: joined(mvps.map(input.name)),
        points: settled.results![mvps[0]!]?.points ?? null,
        you: mvps.includes(input.me),
      }
    : null;

  const stats = settled.stats?.[input.me];
  let leak: Recap['leak'] = null;
  if (stats) {
    const biggest = biggestLeak(stats);
    const lost = biggest ? tenth(stats.leaks[biggest.kind]) : 0;
    leak =
      biggest && lost > 0
        ? { kind: biggest.kind, points: lost, text: LEAK_WORDS[biggest.kind].text(points(lost), biggest.kind === 'goals' ? (biggest.lane ?? LANES[0]) : undefined) }
        : { kind: null, points: 0, text: 'Nothing given away. A clean week.' };
  }

  const next = nextOf(input, week);

  const text = [
    `Week ${week} recap`,
    result.score
      ? `${result.headline
          .replace(/\byou\b/, 'me')
          .replace(/^You\b/, 'I')
          .replace(/^Your\b/, 'My')}, ${result.score}`
      : result.headline.replace(/^You\b/, 'I'),
    ...(mvp ? [`MVP: ${mvp.names}${mvp.points !== null ? `, ${points(mvp.points)}` : ''}`] : []),
    ...(leak?.kind ? [`Biggest leak: ${LEAK_WORDS[leak.kind].name}, ${points(leak.points)} points`] : []),
    next.week === null ? (next.text === 'Playoffs next' ? 'Next: the playoffs' : next.text) : `Next: ${next.name ? `Week ${next.week} against ${next.name}` : next.text}`,
  ].join('\n');

  return { period: settled.id, week, result, mvp, leak, next, text };
}
