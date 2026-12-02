/**
 * The weekly goal (the commish's ruling R64, 2026-12-02): each player writes
 * one goal of their own for the week, from Monday until Monday's day locks at
 * noon on Tuesday, and ticks it done any time until Sunday's day locks at noon
 * on the next Monday. Done, it adds +2 to the week's points, in every mode and
 * in the playoffs; The House adds the league's average with its own. No
 * power-up touches it, and receipts apply: failing them voids the +2 and
 * costs 1 more, backing down voids it for free.
 */
import type { CalendarTimes } from './days.ts';
import type { Instant } from './calendar.ts';

export const WEEKLY_GOAL_POINTS = 2;

/** The longest a weekly goal can be, in characters. */
export const WEEKLY_GOAL_LENGTH = 80;

/** A player's weekly goal, as the scoring reads it. */
export interface WeeklyGoal {
  done: boolean;
}

/** A week's weekly-goal windows, from its calendar: written on Monday's, ticked until Sunday's lock. `null` without the whole week. */
export function weeklyWindows(days: readonly CalendarTimes[]): { set: { start: Instant; lock: Instant }; tick: { start: Instant; lock: Instant }; monday: string; sunday: string } | null {
  const monday = days.find((day) => day.dayIndex === 0);
  const sunday = days.find((day) => day.dayIndex === 6);
  if (!monday || !sunday) return null;
  return { set: { start: monday.start, lock: monday.lock }, tick: { start: monday.start, lock: sunday.lock }, monday: monday.date, sunday: sunday.date };
}
