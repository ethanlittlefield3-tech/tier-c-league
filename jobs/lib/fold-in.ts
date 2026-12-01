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
 * The week under way takes them in too (ruling R45), marked with when, so
 * the days that had locked by then score The House's points (engine
 * `standInsFor`): The House's place in a 1v1 (or The House, with an even
 * count), with Rumble items drawn for both for the days still to come; the
 * smaller squad; in a drawn 2v2, the smallest side, the one facing a House
 * duo first. Weeks already over and the playoffs are left as they are. Pure:
 * the schedule job reads the season and writes what this returns.
 */
import { HOUSE, circleOrder, circleWith, isPairedMode, roundPairs, type DuoMatch, type Pair, type WeekMode } from '../../engine/src/index.ts';

export interface FoldWeek {
  id: string;
  week: number;
  mode: string;
  /** Its first day has started. */
  started: boolean;
  /** Its last day has locked. */
  ended?: boolean;
  /** `playoff` for a playoff round. */
  phase?: string;
  /** The round-robin round a 1v1 week plays (`rotation` on the week), once it has been folded into; before that, worked out from the schedule. */
  rotation?: number | null;
  pairs: { a: string; b: string }[];
  teams?: { blue: string[]; orange: string[] } | null;
  roster?: string[] | null;
  /** A Rumble week whose items are drawn. */
  rumbleDrawn?: boolean;
  /** 2v2's matchups, once drawn on its Monday. */
  duos?: DuoMatch[] | null;
  /** Players already added after the week started, with when. */
  joined?: Record<string, number> | null;
}

export interface FoldResult {
  joiners: string[];
  /** The season's circle from now on, for the next newcomer. */
  circle: string[];
  updates: { id: string; data: Record<string, unknown>; redrawRumble: boolean; topUp?: string[] }[];
}

const targetsOf = (pairs: readonly Pair[]) => {
  const targets: Record<string, string[]> = {};
  for (const [a, b] of pairs) {
    targets[a] = [b];
    if (b !== HOUSE) targets[b] = [a];
  }
  return targets;
};

/** Whether anyone in the league is missing from any regular-season week: the job's quick check before reading the calendar. */
export function anyMissing(members: readonly string[], weeks: readonly Pick<FoldWeek, 'phase' | 'pairs' | 'teams' | 'roster' | 'duos'>[]): boolean {
  const regular = weeks.filter((week) => week.phase !== 'playoff');
  return members.some((player) => regular.some((week) => ![...week.pairs.flatMap((pair) => [pair.a, pair.b]), ...(week.teams ? [...week.teams.blue, ...week.teams.orange] : []), ...(week.roster ?? []), ...(week.duos ?? []).flatMap((match) => [...match.a, ...match.b])].includes(player)));
}

export function foldIn(input: {
  /** The league's members, less anyone marked as left, in the order they joined. */
  members: readonly string[];
  /** The season's circle, once a newcomer has been folded in; until then it is worked out from Week 1. */
  circle: readonly string[] | null;
  weeks: readonly FoldWeek[];
  /** Now: when they are added to the week under way. */
  now: number;
}): FoldResult | null {
  const regular = input.weeks.filter((week) => week.phase !== 'playoff').sort((a, b) => a.week - b.week);
  const playersOf = (week: FoldWeek) => [...week.pairs.flatMap((pair) => [pair.a, pair.b]), ...(week.teams ? [...week.teams.blue, ...week.teams.orange] : []), ...(week.roster ?? []), ...(week.duos ?? []).flatMap((match) => [...match.a, ...match.b])];
  const scheduled = new Set(regular.flatMap(playersOf));
  const joiners = input.members.filter((player) => player !== HOUSE && !scheduled.has(player));
  const future = regular.filter((week) => !week.started);
  // On a Monday morning last week's Sunday is still open: the week under way is the newest one started.
  const current = [...regular].reverse().find((week) => week.started && !week.ended) ?? null;
  // Anyone missing from the week under way joins it: a newcomer, or one already put into the weeks to come.
  const inCurrent = new Set(current ? playersOf(current) : []);
  const missing = current ? input.members.filter((player) => player !== HOUSE && !inCurrent.has(player)) : [];
  if (joiners.length === 0 && missing.length === 0) return null;
  if (future.length === 0 && missing.length === 0) return null;

  // Team Week: the squads hold for the season; each newcomer joins the smaller one, orange on a tie.
  const squads = regular.find((week) => week.teams)?.teams;
  const teams = squads ? { blue: [...squads.blue], orange: [...squads.orange] } : null;
  if (teams) for (const player of joiners) (teams.blue.length < teams.orange.length ? teams.blue : teams.orange).push(player);
  const squadTargets = () => {
    const targets: Record<string, string[]> = {};
    for (const player of teams?.blue ?? []) targets[player] = [...(teams?.orange ?? [])];
    for (const player of teams?.orange ?? []) targets[player] = [...(teams?.blue ?? [])];
    return targets;
  };

  const updates: FoldResult['updates'] = [];
  // The week under way: from now, with the days before as The House's (ruling R45).
  let currentPairs: Pair[] = [];
  if (current && missing.length > 0) {
    const joined = { ...(current.joined ?? {}), ...Object.fromEntries(missing.map((player) => [player, input.now])) };
    const roster = current.roster ? [...current.roster, ...missing.filter((player) => !current.roster!.includes(player))] : null;
    if (isPairedMode(current.mode as WeekMode)) {
      const pairs = current.pairs.map((pair) => ({ ...pair }));
      const queue = [...missing];
      const changed: string[] = [];
      const house = pairs.findIndex((pair) => pair.a === HOUSE || pair.b === HOUSE);
      if (house >= 0) {
        const other = pairs[house]!.a === HOUSE ? pairs[house]!.b : pairs[house]!.a;
        const player = queue.shift()!;
        pairs[house] = { a: other, b: player };
        changed.push(other, player);
      }
      while (queue.length >= 2) {
        const [a, b] = [queue.shift()!, queue.shift()!];
        pairs.push({ a, b });
        changed.push(a, b);
      }
      if (queue.length) pairs.push({ a: queue.shift()!, b: HOUSE });
      currentPairs = pairs.map((pair) => [pair.a, pair.b] as Pair);
      updates.push({ id: current.id, data: { pairs, targets: targetsOf(currentPairs), joined }, redrawRumble: false, ...(current.mode === 'rumble' && changed.length ? { topUp: changed } : {}) });
    } else if (current.mode === 'teamWeek' && teams) {
      updates.push({ id: current.id, data: { teams, targets: squadTargets(), joined }, redrawRumble: false });
    } else if (current.mode === 'twoVTwo' && current.duos?.length) {
      const duos = current.duos.map((match) => ({ a: [...match.a], b: [...match.b] }));
      for (const player of missing) {
        // The smallest side of real players; on a tie, the one facing a House duo, then the first.
        const sides = duos.flatMap((match) => [
          { side: match.a, facesHouse: match.b.includes(HOUSE) },
          ...(match.b.includes(HOUSE) ? [] : [{ side: match.b, facesHouse: false }]),
        ]);
        sides.sort((x, y) => x.side.length - y.side.length || Number(y.facesHouse) - Number(x.facesHouse));
        sides[0]!.side.push(player);
      }
      const targets: Record<string, string[]> = {};
      for (const match of duos) {
        for (const player of match.a) targets[player] = [...match.b];
        if (!match.b.includes(HOUSE)) for (const player of match.b) targets[player] = [...match.a];
      }
      updates.push({ id: current.id, data: { duos, targets, ...(roster ? { roster } : {}), joined }, redrawRumble: false });
    } else if (roster) {
      updates.push({ id: current.id, data: { roster, joined }, redrawRumble: false });
    }
  }

  // 1v1 weeks to come: the round-robin, from the season's circle and each week's round.
  const paired = regular.filter((week) => isPairedMode(week.mode as WeekMode));
  const roundOf = (week: FoldWeek) => (typeof week.rotation === 'number' ? week.rotation : paired.indexOf(week));
  const circle = input.circle ?? (paired[0] ? circleOrder(paired[0].pairs.map((pair) => [pair.a, pair.b] as Pair)) : []);
  const coming = paired.filter((week) => !week.started);
  const played = [...paired.filter((week) => week.started && week !== current).flatMap((week) => week.pairs.map((pair) => [pair.a, pair.b] as Pair)), ...currentPairs];
  const next = circle.length ? circleWith({ circle, joiners, rounds: coming.map(roundOf), played }) : { circle: [], rounds: [] };
  for (const week of joiners.length ? future : []) {
    if (isPairedMode(week.mode as WeekMode) && next.circle.length) {
      const round = next.rounds[coming.indexOf(week)]!;
      const pairs = roundPairs(next.circle, round);
      updates.push({ id: week.id, data: { pairs: pairs.map(([a, b]) => ({ a, b })), targets: targetsOf(pairs), rotation: round }, redrawRumble: week.mode === 'rumble' && week.rumbleDrawn === true });
    } else if (week.mode === 'teamWeek' && teams) {
      updates.push({ id: week.id, data: { teams, targets: squadTargets() }, redrawRumble: false });
    } else if (week.roster) {
      updates.push({ id: week.id, data: { roster: [...week.roster, ...joiners.filter((player) => !week.roster!.includes(player))] }, redrawRumble: false });
    }
  }
  if (updates.length === 0) return null;
  return { joiners: [...new Set([...joiners, ...missing])], circle: next.circle, updates };
}
