/**
 * Players who join after the schedule is made (ruling R44): mid-draft, after
 * the draft order was drawn, or mid-season. Each one goes into every
 * regular-season week that hasn't started, in every mode:
 *
 * - 1v1 weeks (regular, Rumble, Drop Shot): the round-robin takes them in
 *   (engine `circleWith`): the first takes The House's seat; any more join
 *   the rotation, with The House if the count turns odd. A Rumble week whose
 *   items were already drawn is drawn again, before anyone has seen them.
 * - Team Week: the smaller squad, orange on a tie; the squads hold for the
 *   season, so every Team Week to come gets the same squads.
 * - 2v2, Bounty Week and the Alley: the roster, so 2v2 draws them into a duo
 *   on its Monday.
 *
 * Weeks under way and the playoffs are left as they are. Pure: the schedule
 * job reads the season and writes what this returns.
 */
import { HOUSE, circleOrder, circleWith, isPairedMode, roundPairs, type Pair, type WeekMode } from '../../engine/src/index.ts';

export interface FoldWeek {
  id: string;
  week: number;
  mode: string;
  /** Its first day has started. */
  started: boolean;
  /** `playoff` for a playoff round. */
  phase?: string;
  /** The round-robin round a 1v1 week plays (`rotation` on the week), once it has been folded into; before that, worked out from the schedule. */
  rotation?: number | null;
  pairs: { a: string; b: string }[];
  teams?: { blue: string[]; orange: string[] } | null;
  roster?: string[] | null;
  /** A Rumble week whose items are drawn. */
  rumbleDrawn?: boolean;
}

export interface FoldResult {
  joiners: string[];
  /** The season's circle from now on, for the next newcomer. */
  circle: string[];
  updates: { id: string; data: Record<string, unknown>; redrawRumble: boolean }[];
}

const targetsOf = (pairs: readonly Pair[]) => {
  const targets: Record<string, string[]> = {};
  for (const [a, b] of pairs) {
    targets[a] = [b];
    if (b !== HOUSE) targets[b] = [a];
  }
  return targets;
};

export function foldIn(input: {
  /** The league's members, less anyone marked as left, in the order they joined. */
  members: readonly string[];
  /** The season's circle, once a newcomer has been folded in; until then it is worked out from Week 1. */
  circle: readonly string[] | null;
  weeks: readonly FoldWeek[];
}): FoldResult | null {
  const regular = input.weeks.filter((week) => week.phase !== 'playoff').sort((a, b) => a.week - b.week);
  const scheduled = new Set(regular.flatMap((week) => [...week.pairs.flatMap((pair) => [pair.a, pair.b]), ...(week.teams ? [...week.teams.blue, ...week.teams.orange] : []), ...(week.roster ?? [])]));
  const joiners = input.members.filter((player) => player !== HOUSE && !scheduled.has(player));
  const future = regular.filter((week) => !week.started);
  if (joiners.length === 0 || future.length === 0) return null;

  // 1v1 weeks: the round-robin, from the season's circle and each week's round.
  const paired = regular.filter((week) => isPairedMode(week.mode as WeekMode));
  const roundOf = (week: FoldWeek) => (typeof week.rotation === 'number' ? week.rotation : paired.indexOf(week));
  const circle = input.circle ?? (paired[0] ? circleOrder(paired[0].pairs.map((pair) => [pair.a, pair.b] as Pair)) : []);
  const coming = paired.filter((week) => !week.started);
  const played = paired.filter((week) => week.started).flatMap((week) => week.pairs.map((pair) => [pair.a, pair.b] as Pair));
  const next = circle.length ? circleWith({ circle, joiners, rounds: coming.map(roundOf), played }) : { circle: [], rounds: [] };

  // Team Week: the squads hold for the season; each newcomer joins the smaller one, orange on a tie.
  const squads = regular.find((week) => week.teams)?.teams;
  const teams = squads ? { blue: [...squads.blue], orange: [...squads.orange] } : null;
  if (teams) for (const player of joiners) (teams.blue.length < teams.orange.length ? teams.blue : teams.orange).push(player);

  const updates: FoldResult['updates'] = [];
  for (const week of future) {
    if (isPairedMode(week.mode as WeekMode) && next.circle.length) {
      const round = next.rounds[coming.indexOf(week)]!;
      const pairs = roundPairs(next.circle, round);
      updates.push({ id: week.id, data: { pairs: pairs.map(([a, b]) => ({ a, b })), targets: targetsOf(pairs), rotation: round }, redrawRumble: week.mode === 'rumble' && week.rumbleDrawn === true });
    } else if (week.mode === 'teamWeek' && teams) {
      const targets: Record<string, string[]> = {};
      for (const player of teams.blue) targets[player] = [...teams.orange];
      for (const player of teams.orange) targets[player] = [...teams.blue];
      updates.push({ id: week.id, data: { teams, targets }, redrawRumble: false });
    } else if (week.roster) {
      updates.push({ id: week.id, data: { roster: [...week.roster, ...joiners.filter((player) => !week.roster!.includes(player))] }, redrawRumble: false });
    }
  }
  return { joiners, circle: next.circle, updates };
}
