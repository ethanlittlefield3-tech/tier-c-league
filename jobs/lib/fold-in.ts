/**
 * Keeping the schedule in step with the league. A player who leaves (marked
 * as left by the commish, or whose key was deleted) becomes The House in the
 * week under way and every week to come: their opponent faces The House,
 * and they come off squads and rosters (the commish's ruling, 2026-12-01).
 * Weeks already over keep them.
 *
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
import { HOUSE, circleOrder, circleWith, demolitionSitOuts, isPairedMode, roundPairs, type DuoMatch, type Pair, type WeekMode } from '../../engine/src/index.ts';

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
  /** Leavers taken off the weeks still open. */
  left: string[];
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
  return members.some((player) => regular.some((week) => !playersOf(week).includes(player)));
}

/** Everyone a week lists: its pairs, squads, roster and duos, The House included. */
function playersOf(week: Pick<FoldWeek, 'pairs' | 'teams' | 'roster' | 'duos'>): string[] {
  return [...week.pairs.flatMap((pair) => [pair.a, pair.b]), ...(week.teams ? [...week.teams.blue, ...week.teams.orange] : []), ...(week.roster ?? []), ...(week.duos ?? []).flatMap((match) => [...match.a, ...match.b])];
}

const clone = (week: FoldWeek): FoldWeek => ({
  ...week,
  pairs: week.pairs.map((pair) => ({ ...pair })),
  teams: week.teams ? { blue: [...week.teams.blue], orange: [...week.teams.orange] } : (week.teams ?? null),
  roster: week.roster ? [...week.roster] : (week.roster ?? null),
  duos: week.duos ? week.duos.map((match) => ({ a: [...match.a], b: [...match.b] })) : (week.duos ?? null),
  joined: week.joined ? { ...week.joined } : (week.joined ?? null),
});

const duoTargets = (duos: readonly DuoMatch[]) => {
  const targets: Record<string, string[]> = {};
  for (const match of duos) {
    for (const player of match.a) targets[player] = [...match.b];
    if (!match.b.includes(HOUSE)) for (const player of match.b) targets[player] = [...match.a];
  }
  return targets;
};

export function foldIn(input: {
  /** The league's members, less anyone marked as left, in the order they joined. */
  members: readonly string[];
  /** Players who left: marked as left by the commish, or with their key deleted. */
  leavers?: readonly string[];
  /** The season's circle, once a newcomer has been folded in; until then it is worked out from Week 1. */
  circle: readonly string[] | null;
  weeks: readonly FoldWeek[];
  /** Now: when they are added to the week under way. */
  now: number;
}): FoldResult | null {
  const regular = input.weeks.filter((week) => week.phase !== 'playoff').sort((a, b) => a.week - b.week);
  const scheduled = new Set(regular.flatMap(playersOf));
  const joiners = input.members.filter((player) => player !== HOUSE && !scheduled.has(player));
  const future = regular.filter((week) => !week.started);
  // On a Monday morning last week's Sunday is still open: the week under way is the newest one started.
  const current = [...regular].reverse().find((week) => week.started && !week.ended) ?? null;
  const open = [...(current ? [current] : []), ...future];
  const leavers = (input.leavers ?? []).filter((player) => open.some((week) => playersOf(week).includes(player)));
  const gone = (player: string) => leavers.includes(player);
  // Anyone missing from the week under way joins it: a newcomer, or one already put into the weeks to come.
  const inCurrent = new Set(current ? playersOf(current) : []);
  const missing = current ? input.members.filter((player) => player !== HOUSE && !inCurrent.has(player)) : [];
  if (joiners.length === 0 && missing.length === 0 && leavers.length === 0) return null;

  // Working copies of the weeks still open, leavers taken off first.
  const work = new Map(open.map((week) => [week.id, clone(week)]));
  for (const week of work.values()) {
    week.pairs = week.pairs.flatMap((pair) => {
      if (!gone(pair.a) && !gone(pair.b)) return [pair];
      const other = gone(pair.a) ? pair.b : pair.a;
      return gone(other) || other === HOUSE ? [] : [{ a: other, b: HOUSE }];
    });
    if (week.teams) week.teams = { blue: week.teams.blue.filter((player) => !gone(player)), orange: week.teams.orange.filter((player) => !gone(player)) };
    if (week.roster) week.roster = week.roster.filter((player) => !gone(player));
    if (week.duos) {
      week.duos = week.duos
        .map((match) => ({ a: match.a.filter((player) => !gone(player)), b: match.b.filter((player) => !gone(player)) }))
        .map((match) => (match.a.length === 0 ? { a: match.b, b: [HOUSE] } : match.b.length === 0 ? { a: match.a, b: [HOUSE] } : match))
        .filter((match) => match.a.length > 0 && !match.a.includes(HOUSE));
    }
    if (week.joined) for (const player of leavers) delete week.joined[player];
  }

  // Team Week: the squads hold for the season, less anyone who left; each newcomer joins the smaller one, orange on a tie.
  const squads = [...regular].reverse().find((week) => week.teams)?.teams;
  const teams = squads ? { blue: squads.blue.filter((player) => !gone(player)), orange: squads.orange.filter((player) => !gone(player)) } : null;
  if (teams) for (const player of joiners) (teams.blue.length < teams.orange.length ? teams.blue : teams.orange).push(player);
  for (const week of work.values()) if (week.teams && teams) week.teams = { blue: [...teams.blue], orange: [...teams.orange] };

  const topUps = new Map<string, string[]>();
  // The week under way: from now, with the days before as The House's (ruling R45).
  const now = current ? work.get(current.id)! : null;
  if (now && missing.length > 0) {
    now.joined = { ...(now.joined ?? {}), ...Object.fromEntries(missing.map((player) => [player, input.now])) };
    if (now.roster) now.roster = [...now.roster, ...missing.filter((player) => !now.roster!.includes(player))];
    if (isPairedMode(now.mode as WeekMode)) {
      const queue = [...missing];
      const changed: string[] = [];
      const house = now.pairs.findIndex((pair) => pair.a === HOUSE || pair.b === HOUSE);
      if (house >= 0) {
        const other = now.pairs[house]!.a === HOUSE ? now.pairs[house]!.b : now.pairs[house]!.a;
        const player = queue.shift()!;
        now.pairs[house] = { a: other, b: player };
        changed.push(other, player);
      }
      while (queue.length >= 2) {
        const [a, b] = [queue.shift()!, queue.shift()!];
        now.pairs.push({ a, b });
        changed.push(a, b);
      }
      if (queue.length) now.pairs.push({ a: queue.shift()!, b: HOUSE });
      if (now.mode === 'rumble' && changed.length) topUps.set(now.id, changed);
    } else if (now.mode === 'twoVTwo' && now.duos?.length) {
      for (const player of missing) {
        // The smallest side of real players; on a tie, the one facing a House duo, then the first.
        const sides = now.duos.flatMap((match) => [{ side: match.a, facesHouse: match.b.includes(HOUSE) }, ...(match.b.includes(HOUSE) ? [] : [{ side: match.b, facesHouse: false }])]);
        sides.sort((x, y) => x.side.length - y.side.length || Number(y.facesHouse) - Number(x.facesHouse));
        sides[0]!.side.push(player);
      }
    }
  }

  // 1v1 weeks to come: the round-robin, from the season's circle (a leaver's seat is The House's) and each week's round.
  const paired = regular.filter((week) => isPairedMode(week.mode as WeekMode));
  const roundOf = (week: FoldWeek) => (typeof week.rotation === 'number' ? week.rotation : paired.indexOf(week));
  const circle = (input.circle ?? (paired[0] ? circleOrder(paired[0].pairs.map((pair) => [pair.a, pair.b] as Pair)) : [])).map((seat) => (gone(seat) ? HOUSE : seat));
  const coming = paired.filter((week) => !week.started);
  const played = [...paired.filter((week) => week.started && week !== current).flatMap((week) => week.pairs.map((pair) => [pair.a, pair.b] as Pair)), ...(now ? now.pairs.map((pair) => [pair.a, pair.b] as Pair) : [])];
  const next = circle.length && joiners.length ? circleWith({ circle, joiners, rounds: coming.map(roundOf), played }) : { circle, rounds: coming.map(roundOf) };
  if (joiners.length && circle.length) {
    coming.forEach((week, index) => {
      const copy = work.get(week.id)!;
      copy.pairs = roundPairs(next.circle, next.rounds[index]!)
        .filter(([a, b]) => !(a === HOUSE && b === HOUSE))
        .map(([a, b]) => (a === HOUSE ? { a: b, b: a } : { a, b }));
      copy.rotation = next.rounds[index]!;
    });
  }
  for (const week of future) {
    const copy = work.get(week.id)!;
    if (copy.roster && joiners.length) copy.roster = [...copy.roster, ...joiners.filter((player) => !copy.roster!.includes(player))];
  }

  // What changed, week by week.
  const updates: FoldResult['updates'] = [];
  for (const week of open) {
    const copy = work.get(week.id)!;
    const data: Record<string, unknown> = {};
    const differs = (a: unknown, b: unknown) => JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);
    if (differs(copy.pairs, week.pairs)) {
      data.pairs = copy.pairs;
      data.targets = targetsOf(copy.pairs.map((pair) => [pair.a, pair.b] as Pair));
      if (typeof copy.rotation === 'number' && copy.rotation !== week.rotation) data.rotation = copy.rotation;
    }
    if (copy.teams && differs(copy.teams, week.teams)) {
      data.teams = copy.teams;
      const targets: Record<string, string[]> = {};
      for (const player of copy.teams.blue) targets[player] = [...copy.teams.orange];
      for (const player of copy.teams.orange) targets[player] = [...copy.teams.blue];
      data.targets = targets;
      data.noDemolition = demolitionSitOuts([{ a: copy.teams.blue, b: copy.teams.orange }]);
    }
    if (copy.duos && differs(copy.duos, week.duos)) {
      data.duos = copy.duos;
      data.targets = duoTargets(copy.duos);
      data.noDemolition = demolitionSitOuts(copy.duos);
    }
    if (copy.roster && differs(copy.roster, week.roster)) data.roster = copy.roster;
    if (differs(copy.joined && Object.keys(copy.joined).length ? copy.joined : null, week.joined && Object.keys(week.joined).length ? week.joined : null)) data.joined = copy.joined ?? {};
    if (Object.keys(data).length === 0) continue;
    const topUp = topUps.get(week.id);
    updates.push({ id: week.id, data, redrawRumble: week !== current && week.mode === 'rumble' && week.rumbleDrawn === true && 'pairs' in data, ...(topUp ? { topUp } : {}) });
  }
  if (updates.length === 0) return null;
  return { joiners: [...new Set([...joiners, ...missing])], left: leavers, circle: next.circle, updates };
}
