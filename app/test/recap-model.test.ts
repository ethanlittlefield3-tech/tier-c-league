import { describe, expect, it } from 'vitest';
import { RECAP_HOURS, weeklyRecap, type RecapInput, type RecapWeek } from '../src/recap/model.ts';

const HOUR = 3_600_000;
const SETTLED = Date.UTC(2027, 0, 18, 17, 5);
const NAMES: Record<string, string> = { me: 'You', sam: 'Sam', jo: 'Jo', maya: 'Maya', HOUSE: 'The House' };

const stats = (leaks: Partial<{ goals: number; screen: number; beers: number; noShows: number }>, hits = { mind: 5, body: 4, wildcard: 2 }) => ({
  days: 7,
  goalDays: 6,
  logged: 7,
  noShows: 0,
  hits,
  screenDays: 7,
  screenMinutes: 900,
  beers: 3,
  perfect: 1,
  points: 12,
  leaks: { goals: 0, screen: 0, beers: 0, noShows: 0, ...leaks },
});

const week2: RecapWeek = {
  id: 'w02',
  week: 2,
  settledAt: SETTLED,
  results: {
    me: { opponent: 'sam', points: -5, opponentPoints: 24, outcome: 'loss', seasonPoints: -5 },
    sam: { opponent: 'me', points: 24, opponentPoints: -5, outcome: 'win', seasonPoints: 27 },
    jo: { opponent: 'maya', points: 22, opponentPoints: 23.5, outcome: 'loss', seasonPoints: 22 },
    maya: { opponent: 'jo', points: 23.5, opponentPoints: 22, outcome: 'win', seasonPoints: 26.5 },
  },
  awards: { mvp: ['sam'], bust: ['me'] },
  stats: { me: stats({ goals: 7, screen: 9.5, beers: 3 }) },
};
const week3: RecapWeek = {
  id: 'w03',
  week: 3,
  mode: 'regular',
  pairs: [
    { a: 'me', b: 'jo' },
    { a: 'sam', b: 'maya' },
  ],
};

const history = (points: number) => [{ season: 's1', period: 'w01', points }];
const input = (overrides: Partial<RecapInput> = {}): RecapInput => ({
  me: 'me',
  seasonId: 's1',
  weeks: [week2, week3],
  now: SETTLED + HOUR,
  name: (player) => NAMES[player] ?? 'a former player',
  history: (player) => (player === 'me' ? history(14) : player === 'jo' ? history(28) : null),
  ...overrides,
});

describe('The weekly recap', () => {
  it('Recaps your latest settled week: your result, with a true minus on a score below zero', () => {
    const recap = weeklyRecap(input());
    expect(recap?.period).toBe('w02');
    expect(recap?.result).toEqual({ headline: 'Sam beat you', score: '−5 to 24', outcome: 'loss', seasonPoints: -5 });
  });

  it("Shows from when the week settles, on its Monday, for three days; then it's gone until the next week settles", () => {
    expect(RECAP_HOURS).toBe(72);
    expect(weeklyRecap(input({ now: SETTLED + 71 * HOUR }))).not.toBeNull();
    expect(weeklyRecap(input({ now: SETTLED + 73 * HOUR }))).toBeNull();
    // A week not settled yet has no recap, and neither does a week you didn't play.
    expect(weeklyRecap(input({ weeks: [{ ...week2, settledAt: null }, week3] }))).toBeNull();
    expect(weeklyRecap(input({ me: 'riley' }))).toBeNull();
  });

  it('Names the MVP with their points, and says so when it is you', () => {
    expect(weeklyRecap(input())?.mvp).toEqual({ players: ['sam'], names: 'Sam', points: 24, you: false });
    expect(weeklyRecap(input({ me: 'sam' }))?.mvp).toMatchObject({ you: true });
    expect(weeklyRecap(input({ weeks: [{ ...week2, awards: { mvp: ['sam', 'maya'] } }, week3] }))?.mvp).toMatchObject({ names: 'Sam and Maya' });
  });

  it('Your biggest points leak that week, in points, with what to work on; a clean week says so', () => {
    expect(weeklyRecap(input())?.leak).toEqual({ kind: 'screen', points: 9.5, text: 'Screen time cost you 9.5 points against its best.' });
    const goals = { ...week2, stats: { me: stats({ goals: 7, screen: 2 }) } };
    expect(weeklyRecap(input({ weeks: [goals, week3] }))?.leak).toEqual({ kind: 'goals', points: 7, text: 'Missed goals cost you 7 points. Wildcard was hit least.' });
    const clean = { ...week2, stats: { me: stats({}) } };
    expect(weeklyRecap(input({ weeks: [clean, week3] }))?.leak).toEqual({ kind: null, points: 0, text: 'Nothing given away. A clean week.' });
    // A week settled before habits were kept has no leak to show.
    expect(weeklyRecap(input({ weeks: [{ ...week2, stats: undefined }, week3] }))?.leak).toBeNull();
  });

  it("This week's opponent, with the odds the Schedule shows", () => {
    const next = weeklyRecap(input())?.next;
    expect(next).toMatchObject({ week: 3, opponent: 'jo', name: 'Jo', mode: null });
    expect(next?.odds).toBeGreaterThan(0);
    expect(next?.odds).toBeLessThan(0.5);
    expect(next?.text).toBe('Week 3: you against Jo');
  });

  it('Against The House there are no odds; a group-play week names its mode; after the last week, the playoffs or the end', () => {
    const house = { ...week3, pairs: [{ a: 'me', b: 'HOUSE' }] };
    expect(weeklyRecap(input({ weeks: [week2, house] }))?.next).toMatchObject({ opponent: 'HOUSE', name: 'The House', odds: null });
    const team = { id: 'w03', week: 3, mode: 'teamWeek' };
    expect(weeklyRecap(input({ weeks: [week2, team] }))?.next).toMatchObject({ opponent: null, mode: 'teamWeek', text: 'Week 3 is Team Week' });
    expect(weeklyRecap(input({ weeks: [week2, { id: 'p01' }] }))?.next).toMatchObject({ week: null, text: 'Playoffs next' });
    expect(weeklyRecap(input({ weeks: [week2] }))?.next).toMatchObject({ week: null, text: 'That was the last week of the regular season' });
  });

  it('A group-play week reads as your side, and a week with no head-to-head shows your points', () => {
    const team = { ...week2, results: { me: { opponent: 'GROUP', points: 18, opponentPoints: 15, outcome: 'win' as const, seasonPoints: 21 } } };
    expect(weeklyRecap(input({ weeks: [team, week3] }))?.result).toEqual({ headline: 'Your side won', score: '18–15', outcome: 'win', seasonPoints: 21 });
    const alley = { ...week2, results: { me: { opponent: 'GROUP', points: 12, opponentPoints: 0, outcome: 'none' as const, seasonPoints: 12 } } };
    expect(weeklyRecap(input({ weeks: [alley, week3] }))?.result).toEqual({ headline: 'You scored 12', score: null, outcome: 'none', seasonPoints: 12 });
  });

  it('The words to share with the group chat say it all in the first person', () => {
    expect(weeklyRecap(input())?.text).toBe(['Week 2 recap', 'Sam beat me, −5 to 24', 'MVP: Sam, 24', 'Biggest leak: screen time, 9.5 points', 'Next: Week 3 against Jo'].join('\n'));
  });
});
