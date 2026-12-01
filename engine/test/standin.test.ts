import { describe, expect, it } from 'vitest';
import { alleyRace, bountyProgress, playerWeek, standInDays, withStandIns, type CalendarTimes, type DayCell, type KitPlay } from '../src/index.ts';

const H = 3_600_000;
const NOW = Date.UTC(2027, 0, 13, 15); // Wednesday of Week 2, 10:00 am in New York: Monday has locked.

const WEEK: (CalendarTimes & Record<string, unknown>)[] = [0, 1, 2, 3, 4, 5, 6].map((dayIndex) => {
  const start = NOW - 10 * H + (dayIndex - 2) * 24 * H;
  return { date: `2027-01-${String(11 + dayIndex).padStart(2, '0')}`, period: 'w02', week: 2, dayIndex, phase: 'regular', kit: ['aerial', 'demolition', 'fullBoost'], start, lock: start + 36 * H };
});
const MONDAY = WEEK[0]!.date;
const TUESDAY = WEEK[1]!.date;
const all = (screenMinutes: number, beers = 0) => ({ goals: { mind: true, body: true, wildcard: true }, screenMinutes, beers });
const weekOf = (logs: Record<string, ReturnType<typeof all>>) => playerWeek({ par: 3, days: WEEK, logs, kit: [] as KitPlay[], demolitionsOn: [], adjustments: [], now: NOW + 3 * H });

describe('A player added to a week after it started (ruling R45)', () => {
  // Maya: Monday +6 (3 goals, 1 h under par... +3 + 2), Riley: Monday +4 with a beer. Casey joined Tuesday evening.
  const maya = weekOf({ [MONDAY]: all(60), [TUESDAY]: all(60) });
  const riley = weekOf({ [MONDAY]: all(120, 1), [TUESDAY]: all(120) });
  const casey = weekOf({});
  const weeks: Record<string, DayCell[]> = { maya: maya.cells, riley: riley.cells, casey: casey.cells };
  const cutoff = WEEK[1]!.lock + H;

  it("Each day that had locked before they were added scores The House's points that day: everyone else's average, with their average beers", () => {
    const stand = standInDays({ weeks, days: WEEK, cutoff, leaveOut: ['casey'] });
    expect(Object.keys(stand)).toEqual([MONDAY, TUESDAY]);
    const mondays = [maya.cells[0]!.score!.total, riley.cells[0]!.score!.total];
    expect(stand[MONDAY]).toEqual({ points: (mondays[0]! + mondays[1]!) / 2, beers: 0.5 });
  });

  it('Days still open when they were added are their own: nothing logged is a no-show, as for anyone', () => {
    const stand = standInDays({ weeks, days: WEEK, cutoff: WEEK[0]!.lock, leaveOut: ['casey'] });
    expect(Object.keys(stand)).toEqual([MONDAY]);
    const after = withStandIns(casey, stand);
    expect(after.cells[1]!.score!.kind).toBe('noShow');
  });

  it('A day they logged anyway is theirs, whatever the average', () => {
    const logged = weekOf({ [MONDAY]: all(300, 3) });
    const after = withStandIns(logged, standInDays({ weeks, days: WEEK, cutoff, leaveOut: ['casey'] }));
    expect(after.cells[0]!.score).toEqual(logged.cells[0]!.score);
  });

  it("A stand-in day isn't a no-show or a check-in, and the week adds it up like any day", () => {
    const stand = standInDays({ weeks, days: WEEK, cutoff, leaveOut: ['casey'] });
    const after = withStandIns(casey, stand);
    expect(after.cells.slice(0, 2).map((cell) => cell.score!.kind)).toEqual(['standIn', 'standIn']);
    expect(after.totals.noShows).toBe(0);
    expect(after.totals.checkIns).toBe(0);
    expect(after.totals.points).toBeCloseTo(stand[MONDAY]!.points + stand[TUESDAY]!.points);
    expect(after.totals.beers).toBeCloseTo(0.5);
  });

  it("Whoever faces The House is left out of the average, as they are from The House's own", () => {
    const stand = standInDays({ weeks, days: WEEK, cutoff, leaveOut: ['casey', 'riley'] });
    expect(stand[MONDAY]).toEqual({ points: maya.cells[0]!.score!.total, beers: 0 });
  });

  it('In the Alley a stand-in day never hits the wall, and in Bounty Week it adds nothing and breaks nothing', () => {
    const stood = withStandIns(casey, standInDays({ weeks, days: WEEK, cutoff, leaveOut: ['casey'] }));
    expect(alleyRace({ casey: stood.cells }).find((row) => row.player === 'casey')!.walls).toBe(0);
    const dry = bountyProgress({ kind: 'dry', date: MONDAY }, { casey: stood.cells });
    expect(dry.broke).toEqual([]);
  });
});
