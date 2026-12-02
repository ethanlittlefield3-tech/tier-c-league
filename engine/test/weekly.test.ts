import { describe, expect, it } from 'vitest';
import { canRequestReceipt, maxWeekPoints, playerWeek, receiptFixes, rumbleWeek, settleDue, standInDays, weeklyWindows, withStandIns, WEEKLY_GOAL_POINTS, type CalendarTimes, type KitPlay, type StoredReceipt, type WeekInput } from '../src/index.ts';

const H = 3_600_000;
// A week in New York: Monday 2027-01-11 to Sunday 2027-01-17. Each day locks at noon the next day.
const WEEK: (CalendarTimes & { nextEnd: number } & Record<string, unknown>)[] = [0, 1, 2, 3, 4, 5, 6].map((dayIndex) => {
  const start = Date.UTC(2027, 0, 11 + dayIndex, 5);
  return { date: `2027-01-${String(11 + dayIndex).padStart(2, '0')}`, period: 'w02', week: 2, dayIndex, phase: 'regular', kit: ['aerial', 'demolition', 'fullBoost'], start, lock: start + 36 * H, nextEnd: start + 48 * H };
});
const MONDAY = WEEK[0]!;
const SUNDAY = WEEK[6]!;
const all = { goals: { mind: true, body: true, wildcard: true }, screenMinutes: 60, beers: 0 };
const input = (extra: Partial<WeekInput> = {}): WeekInput => ({ par: 3, days: WEEK, logs: { [MONDAY.date]: all }, kit: [] as KitPlay[], demolitionsOn: [], adjustments: [], now: SUNDAY.lock + H, ...extra });

describe('The weekly goal (ruling R64)', () => {
  it('A weekly goal ticked done adds +2 to the week; not done, or none set, adds nothing', () => {
    const plain = playerWeek(input());
    expect(WEEKLY_GOAL_POINTS).toBe(2);
    expect(playerWeek(input({ weekly: { done: true } })).totals).toMatchObject({ points: plain.totals.points + 2, weekly: 2 });
    expect(playerWeek(input({ weekly: { done: false } })).totals).toMatchObject({ points: plain.totals.points, weekly: 0 });
    expect(playerWeek(input({ weekly: null })).totals.points).toBe(plain.totals.points);
  });

  it('No power-up touches it: an Aerial doubles its day, never the weekly goal; Rule One zeroes its day, not the +2', () => {
    const aerial = input({ kit: [{ item: 'aerial', period: 'w02', date: MONDAY.date }] });
    const doubled = playerWeek(aerial).totals.points;
    expect(playerWeek({ ...aerial, weekly: { done: true } }).totals.points).toBe(doubled + 2);
    const ruleOne = input({ kit: [{ item: 'ruleOne', date: MONDAY.date, number: 1 }] });
    expect(playerWeek({ ...ruleOne, weekly: { done: true } }).totals.points).toBe(playerWeek(ruleOne).totals.points + 2);
  });

  it('It counts in a Rumble week too, for each side', () => {
    const both = rumbleWeek(input({ weekly: { done: true } }), input(), { items: {}, boots: {} });
    expect(both.a.totals.points).toBe(both.b.totals.points + 2);
  });

  it("A newcomer's stand-in days don't take the +2 away", () => {
    const week = playerWeek(input({ logs: {}, weekly: { done: true }, now: WEEK[3]!.start + H }));
    const stand = standInDays({ weeks: { maya: playerWeek(input({ now: WEEK[3]!.start + H })).cells, casey: week.cells }, days: WEEK, cutoff: WEEK[1]!.lock, leaveOut: ['casey'] });
    expect(withStandIns(week, stand).totals.weekly).toBe(2);
  });

  it('It is written from Monday until Monday locks at noon on Tuesday, and ticked done any time until Sunday locks at noon on Monday', () => {
    expect(weeklyWindows(WEEK)).toEqual({ set: { start: MONDAY.start, lock: MONDAY.lock }, tick: { start: MONDAY.start, lock: SUNDAY.lock }, monday: MONDAY.date, sunday: SUNDAY.date });
    expect(weeklyWindows(WEEK.slice(0, 3))).toBeNull();
  });

  it('Receipts apply: anyone can ask for proof once it is ticked, until Sunday locks; failing voids the +2 and costs 1 more, backing down voids it free', () => {
    const ask = { target: SUNDAY.date, square: 'weekly' as const, timeZone: 'America/New_York', ownDay: false, restDay: false, claimed: true, alreadyRequested: false, usedThisWeek: 0, window: { start: MONDAY.start, lock: SUNDAY.lock } };
    expect(canRequestReceipt({ ...ask, now: WEEK[2]!.start })).toEqual({ ok: true });
    expect(canRequestReceipt({ ...ask, now: SUNDAY.lock })).toMatchObject({ ok: false });
    expect(canRequestReceipt({ ...ask, now: WEEK[2]!.start, claimed: false })).toMatchObject({ ok: false });
    const receipt = (extra: Partial<StoredReceipt>): StoredReceipt => ({ date: SUNDAY.date, square: 'weekly', deadline: SUNDAY.nextEnd, proofAt: null, backedDownAt: null, ...extra });
    const done = (receipts: StoredReceipt[]) => playerWeek(input({ weekly: { done: true }, adjustments: receiptFixes(receipts, SUNDAY.nextEnd + H) })).totals;
    const kept = done([receipt({ proofAt: SUNDAY.start })]);
    expect(kept.weekly).toBe(2);
    expect(done([receipt({})])).toMatchObject({ weekly: 0, points: kept.points - 3 });
    expect(done([receipt({ backedDownAt: SUNDAY.start })])).toMatchObject({ weekly: 0, points: kept.points - 2 });
    // A receipt from another week's weekly goal stays in that week.
    expect(done([receipt({ date: '2027-01-10', backedDownAt: SUNDAY.start })]).weekly).toBe(2);
  });

  it("The House's points take in the league's average weekly goal, like any point", () => {
    const players = { maya: { logs: {}, kit: [], adjustments: [], weekly: { done: true } }, riley: { logs: {}, kit: [], adjustments: [], weekly: { done: true } }, sam: { logs: {}, kit: [], adjustments: [] } };
    const settled = settleDue({
      week: 2,
      period: 'w02',
      par: 3,
      timeZone: 'America/New_York',
      days: WEEK,
      pairs: [
        { a: 'maya', b: 'riley' },
        { a: 'sam', b: 'HOUSE' },
      ],
      players,
      demolitions: [],
      earlier: {},
      now: SUNDAY.lock + H,
    });
    const blank = settleDue({
      week: 2,
      period: 'w02',
      par: 3,
      timeZone: 'America/New_York',
      days: WEEK,
      pairs: [
        { a: 'maya', b: 'riley' },
        { a: 'sam', b: 'HOUSE' },
      ],
      players: { maya: { logs: {}, kit: [], adjustments: [] }, riley: { logs: {}, kit: [], adjustments: [] }, sam: { logs: {}, kit: [], adjustments: [] } },
      demolitions: [],
      earlier: {},
      now: SUNDAY.lock + H,
    });
    expect(settled!.results.maya!.points).toBe(blank!.results.maya!.points + 2);
    expect(settled!.house!.points).toBe(blank!.house!.points + 2);
  });

  it('The most a week can score takes in the weekly goal: 41 at par 3', () => {
    expect(maxWeekPoints(3)).toBe(41);
  });
});
