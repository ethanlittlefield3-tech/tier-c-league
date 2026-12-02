/**
 * A player added to a week after it started (ruling R45): the week they
 * joined the league in, or the week under way when the schedule took them
 * in. Each day of it that had locked by then, and that they logged nothing
 * on, scores The House's points that day: the average of everyone else's
 * day, leaving out anyone else stood in and whoever faces The House, with
 * their average beers. A day they logged anyway is their own, and so is
 * every day still open when they were added.
 */
import type { DayCell } from './days.ts';
import type { DayScore } from './scoring.ts';
import { totalWeek, type Side, type WeekTotals } from './week.ts';

/** The House's points for each day that had locked by `cutoff`, from everyone's days but those left out. */
export function standInDays(input: {
  weeks: Readonly<Record<string, readonly DayCell[]>>;
  days: readonly { date: string; lock: number }[];
  /** When the player was added to the week. */
  cutoff: number;
  /** Anyone stood in, and whoever faces The House. */
  leaveOut: readonly string[];
}): Record<string, Side> {
  const out: Record<string, Side> = {};
  const others = Object.entries(input.weeks).filter(([player]) => !input.leaveOut.includes(player));
  for (const day of [...input.days].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    if (day.lock > input.cutoff) continue;
    const scores = others.map(([, cells]) => cells.find((cell) => cell.date === day.date)?.score).filter((score): score is DayScore => !!score && score.kind !== 'standIn');
    if (scores.length === 0) continue;
    out[day.date] = {
      points: scores.reduce((sum, score) => sum + score.total, 0) / scores.length,
      beers: scores.reduce((sum, score) => sum + score.beers, 0) / scores.length,
    };
  }
  return out;
}

/** A player's week with The House's points on each stand-in day they logged nothing on. */
export function withStandIns(week: { cells: DayCell[]; totals: WeekTotals }, standIns: Readonly<Record<string, Side>>): { cells: DayCell[]; totals: WeekTotals } {
  if (Object.keys(standIns).length === 0) return week;
  const cells = week.cells.map((cell): DayCell => {
    const stand = standIns[cell.date];
    const score = cell.score;
    if (!stand || !score || (score.kind !== 'noShow' && score.kind !== 'restNoLog')) return cell;
    return {
      ...cell,
      score: {
        ...score,
        kind: 'standIn',
        total: stand.points + score.adjustmentPoints,
        base: stand.points,
        beers: stand.beers,
        goalPoints: 0,
        beerPoints: 0,
        floor: 0,
        demolitions: [],
        demolitionPoints: 0,
        aerial: 'none',
        aerialPoints: 0,
        perfect: false,
        checkedIn: false,
      },
    };
  });
  // The weekly goal isn't a day's: it stays as it was (ruling R64).
  const weekly = week.totals.weekly ?? 0;
  const totals = totalWeek(cells.flatMap((cell) => (cell.score ? [cell.score] : [])));
  return { cells, totals: { ...totals, points: totals.points + weekly, weekly } };
}

/**
 * One player's stand-in days in a week, as settlement and every live screen
 * work them out: The House's points on each day that had locked by the time
 * they were added, from everyone else's days, leaving out everyone added
 * late and whoever faces The House. None for a player who wasn't added late.
 */
export function standInsFor(input: {
  player: string;
  weeks: Readonly<Record<string, readonly DayCell[]>>;
  /** Players added after the week started, with when (the week's `joined`). */
  joined: Readonly<Record<string, number>> | null | undefined;
  days: readonly { date: string; lock: number }[];
  pairs: readonly { a: string; b: string }[];
}): Record<string, Side> {
  const cutoff = input.joined?.[input.player];
  if (typeof cutoff !== 'number') return {};
  const bye = input.pairs.flatMap((pair) => (pair.a === 'HOUSE' ? [pair.b] : pair.b === 'HOUSE' ? [pair.a] : []));
  return standInDays({ weeks: input.weeks, days: input.days, cutoff, leaveOut: [...Object.keys(input.joined ?? {}), ...bye] });
}
