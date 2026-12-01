import { describe, expect, it } from 'vitest';
import { feedEvents, weekday } from '../src/feed/events.ts';

const names: Record<string, string> = { me: 'You', maya: 'Maya', jordan: 'Jordan', sam: 'Sam', HOUSE: 'The House' };
const name = (player: string) => names[player] ?? 'a former player';
const none = { checkIns: [], kit: [], adjustments: [], weeks: [] };

describe('The live feed', () => {
  it('Dates read as weekdays', () => {
    expect(weekday('2027-01-11')).toBe('Mon');
    expect(weekday('2027-01-17')).toBe('Sun');
  });

  it("A holiday event the commish schedules shows in the feed, with what it does; taken off, it says so. Only each day's latest change counts", () => {
    const events = feedEvents({
      ...none,
      name,
      holidays: [
        { id: 'a1', data: { at: 10, target: 'calendar/2027-01-15', reason: 'Double Points Day on Friday, Jan 15' } },
        { id: 'a2', data: { at: 20, target: 'calendar/2027-01-15', reason: 'Dry Day on Friday, Jan 15' } },
        { id: 'a3', data: { at: 30, target: 'calendar/2027-01-16', reason: 'No holiday event on Saturday, Jan 16' } },
      ],
    });
    expect(events).toEqual([
      { id: 'holiday-a3', at: 30, kind: 'holiday', text: 'Sat 1/16 is a normal day again', detail: 'The commish took its holiday event off.' },
      { id: 'holiday-a2', at: 20, kind: 'holiday', text: 'The commish made Fri 1/15 a Dry Day', detail: 'Log 0 beers for +2.' },
    ]);
  });

  it('A check-in is the first time a player logs a day', () => {
    const events = feedEvents({ ...none, name, checkIns: [{ id: 'maya_2027-01-12', data: { player: 'maya', date: '2027-01-12', firstAt: 1000 } }] });
    expect(events).toEqual([{ id: 'checkin-maya_2027-01-12', at: 1000, kind: 'checkIn', text: 'Maya logged Tue' }]);
  });

  it('Power-ups show when they are set: Aerial, Full Boost and Rule One, but not a moved rest day', () => {
    const events = feedEvents({
      ...none,
      name,
      kit: [
        { id: 'a', data: { player: 'maya', item: 'aerial', date: '2027-01-14', at: 3 } },
        { id: 'b', data: { player: 'me', item: 'fullBoost', date: '2027-01-12', lane: 'body', at: 2 } },
        { id: 'c', data: { player: 'jordan', item: 'ruleOne', date: '2027-01-13', at: 1 } },
        { id: 'd', data: { player: 'sam', item: 'rest', date: '2027-01-16', at: 4 } },
      ],
    });
    expect(events.map((event) => event.text)).toEqual(['Maya set an Aerial for Thu', 'You used Full Boost on Tue: Body goal', 'Jordan used Rule One on Wed']);
  });

  it("Every dock shows with its reason (SCOPE.md), and so do voids and corrections", () => {
    const events = feedEvents({
      ...none,
      name,
      adjustments: [
        { id: 'x', data: { player: 'maya', date: '2027-01-12', amount: -1, void: null, reason: 'Late log', at: 3 } },
        { id: 'y', data: { player: 'jordan', date: '2027-01-13', amount: -1, void: 'body', reason: 'No proof', at: 2 } },
        { id: 'z', data: { player: 'me', date: '2027-01-14', amount: 3, void: null, reason: 'Fixed a typo', at: 1 } },
      ],
    });
    expect(events.map((event) => [event.text, event.detail])).toEqual([
      ['The commish docked Maya 1 point on Tue', 'Late log'],
      ["The commish voided Jordan's Body goal on Wed, −1", 'No proof'],
      ['The commish gave you +3 on Thu', 'Fixed a typo'],
    ]);
  });

  it('A Demolition shows at noon the day after, as Landed, Missed or Blocked with the reason', () => {
    const reveal = (player: string, target: string, outcome: string, at: number) => ({ player, target, date: '2027-01-12', lane: 'body' as const, outcome, at });
    const events = feedEvents({
      ...none,
      name,
      weeks: [{ id: 'w02', data: { week: 2, reveals: [reveal('maya', 'jordan', 'landed', 5), reveal('me', 'maya', 'blocked', 4), reveal('jordan', 'me', 'fizzled', 3), reveal('sam', 'jordan', 'ruleOne', 2), reveal('jordan', 'sam', 'missed', 1)] } }],
    });
    expect(events.map((event) => [event.text, event.outcome])).toEqual([
      ["Maya's Demolition on Jordan's Body goal, Tue", 'Landed'],
      ["Your Demolition on Maya's Body goal, Tue", 'Blocked by Full Boost'],
      ["Jordan's Demolition on your Body goal, Tue", 'Blocked: it was a rest day'],
      ["Sam's Demolition on Jordan's Body goal, Tue", 'Blocked by Rule One'],
      ["Jordan's Demolition on Sam's Body goal, Tue", 'Missed'],
    ]);
  });

  it("A week's results post with every matchup and the awards, the MVP and the Bust in the spotlight, then again when they go final", () => {
    const events = feedEvents({
      ...none,
      name,
      weeks: [
        {
          id: 'w02',
          data: {
            week: 2,
            settledAt: 10,
            finalAt: 20,
            results: {
              maya: { opponent: 'jordan', points: 39, opponentPoints: 33, outcome: 'win' },
              jordan: { opponent: 'maya', points: 33, opponentPoints: 39, outcome: 'loss' },
              me: { opponent: 'sam', points: 20, opponentPoints: 20, outcome: 'draw' },
              sam: { opponent: 'me', points: 20, opponentPoints: 20, outcome: 'draw' },
            },
            awards: { mvp: ['maya'], bust: ['jordan'], wheel: ['jordan'] },
          },
        },
      ],
    });
    expect(events).toEqual([
      { id: 'final-w02', at: 20, kind: 'results', text: 'Week 2 is final' },
      {
        id: 'results-w02',
        at: 10,
        kind: 'results',
        text: 'Week 2 results are in',
        detail: 'Maya beat Jordan 39–33\nYou drew with Sam 20–20\nMVP: Maya · Bust: Jordan · Spins the Wheel: Jordan',
        week: 2,
        spotlight: { mvp: ['maya'], bust: ['jordan'] },
      },
    ]);
  });

  it('A score below zero reads "24 to −5", with a true minus, so the dash and the minus don\'t run together', () => {
    const events = feedEvents({
      ...none,
      name,
      weeks: [
        {
          id: 'w02',
          data: {
            week: 2,
            settledAt: 10,
            results: {
              sam: { opponent: 'me', points: 24, opponentPoints: -5, outcome: 'win' },
              me: { opponent: 'sam', points: -5, opponentPoints: 24, outcome: 'loss' },
              maya: { opponent: 'jordan', points: 23.5, opponentPoints: 22, outcome: 'win' },
              jordan: { opponent: 'maya', points: 22, opponentPoints: 23.5, outcome: 'loss' },
            },
          },
        },
      ],
    });
    expect(events[0]?.detail).toBe('Sam beat You 24 to −5\nMaya beat Jordan 23.5–22');
  });

  it("A week's results carry its storylines, the biggest news first", () => {
    const events = feedEvents({
      ...none,
      name,
      weeks: [
        { id: 'w01', data: { week: 1, settledAt: 5, results: { maya: { opponent: 'jordan', points: 32, opponentPoints: 10, outcome: 'win' }, jordan: { opponent: 'maya', points: 10, opponentPoints: 32, outcome: 'loss' } } } },
      ],
    });
    expect(events[0]?.headlines).toEqual(['Maya crushed Jordan by 22']);
  });

  it("A week's picks get a summary in the feed once it is final: the best record, and a tie shares it", () => {
    const news = [
      { id: 'picks_s1_w02', data: { kind: 'picks', player: 'maya', at: 9, data: { top: ['maya'], right: 4, made: 5, week: 2 } } },
      { id: 'picks_s1_w03', data: { kind: 'picks', player: 'maya', at: 10, data: { top: ['maya', 'sam'], right: 3, made: 4, week: 3 } } },
      { id: 'picks_s1_w04', data: { kind: 'picks', player: null, at: 11, data: { top: [], right: 0, made: 0, week: 4, pickers: 2 } } },
    ];
    expect(feedEvents({ ...none, name, news }).map((event) => event.text)).toEqual([
      'Week 4 picks: nobody called a winner',
      'Week 3 picks: Maya and Sam called 3 each, best in the league',
      'Week 2 picks: Maya called 4 of 5, best in the league',
    ]);
  });

  it("The picks summary sets the week's odds against what happened: the underdog's chance in the upset, and how many the odds called", () => {
    const news = [
      { id: 'picks_s1_w04', data: { kind: 'picks', player: 'maya', at: 9, data: { top: ['maya'], right: 2, made: 3, week: 4, pickers: 4, upset: { winner: 'jordan', loser: 'sam', pickedBy: 1, of: 4, chance: 0.36 }, expected: { called: 2, of: 3 } } } },
      { id: 'picks_s1_w05', data: { kind: 'picks', player: 'maya', at: 10, data: { top: ['maya'], right: 1, made: 1, week: 5, pickers: 2, upset: { winner: 'sam', loser: 'jordan', pickedBy: 0, of: 2, chance: 0.61 }, expected: { called: 0, of: 0 } } } },
    ];
    expect(feedEvents({ ...none, name, news }).map((event) => event.detail)).toEqual([
      'Upset of the week: Sam beat Jordan as the 61% favorite, and nobody saw it coming. 2 players picked.',
      'Upset of the week: Jordan beat Sam as the 36% underdog, and only 1 of 4 saw it coming. The odds called 2 of 3. 4 players picked.',
    ]);
  });

  it("The picks summary names the week's biggest upset and how many players picked", () => {
    const news = [
      { id: 'picks_s1_w02', data: { kind: 'picks', player: 'maya', at: 9, data: { top: ['maya'], right: 4, made: 5, week: 2, pickers: 5, upset: { winner: 'jordan', loser: 'sam', pickedBy: 1, of: 5 } } } },
      { id: 'picks_s1_w03', data: { kind: 'picks', player: 'maya', at: 10, data: { top: ['maya'], right: 2, made: 2, week: 3, pickers: 1, upset: { winner: 'sam', loser: 'jordan', pickedBy: 0, of: 1 } } } },
    ];
    expect(feedEvents({ ...none, name, news }).map((event) => event.detail)).toEqual([
      'Upset of the week: Sam beat Jordan, and nobody saw it coming. 1 player picked.',
      'Upset of the week: Jordan beat Sam, and only 1 of 5 saw it coming. 5 players picked.',
    ]);
  });

  it('A rematch shows when it is made, and again with the winner and the score once its week is settled', () => {
    const events = feedEvents({
      ...none,
      name,
      rematches: [
        { id: 'w02_jordan', data: { from: 'jordan', to: 'maya', period: 'w03', at: 5, winner: 'jordan', points: { jordan: 25, maya: 20 }, settledAt: 50 } },
        { id: 'w02_sam', data: { from: 'sam', to: 'me', period: 'w03', at: 6, winner: null, points: { sam: 18, me: 18 }, settledAt: 51 } },
      ],
    });
    expect(events.map((event) => event.text)).toEqual([
      'The rematch between Sam and you ended level, 18–18',
      'Jordan won the rematch against Maya, 25–20',
      'Sam challenged you to a rematch: most points in Week 3 wins',
      'Jordan challenged Maya to a rematch: most points in Week 3 wins',
    ]);
  });

  it('A bye week reads as a game against The House', () => {
    const events = feedEvents({
      ...none,
      name,
      weeks: [{ id: 'w03', data: { week: 3, settledAt: 5, results: { sam: { opponent: 'HOUSE', points: 25, opponentPoints: 30, outcome: 'loss' } }, awards: { mvp: [], bust: [], wheel: ['sam'] } } }],
    });
    expect(events[0]?.detail).toBe('Sam lost to The House 25–30\nSpins the Wheel: Sam');
  });

  it("A group-play week's results post the mode's own lines: the squads' averages, the Bounty, the Alley or the floors", () => {
    const events = feedEvents({
      ...none,
      name,
      weeks: [
        {
          id: 'w04',
          data: {
            week: 4,
            settledAt: 5,
            results: { maya: { opponent: 'GROUP', points: 30, opponentPoints: 24, outcome: 'win' }, sam: { opponent: 'GROUP', points: 20, opponentPoints: 27, outcome: 'loss' } },
            awards: { mvp: ['maya'], bust: [], wheel: ['sam'] },
            group: { mode: 'teamWeek', matches: [{ a: { name: 'blue', players: ['maya'], points: 27 }, b: { name: 'orange', players: ['sam'], points: 24 }, winner: 'a' }] },
          },
        },
      ],
    });
    expect(events.find((event) => event.id === 'results-w04')?.detail).toBe('Blue beat Orange 27–24 on average\nMVP: Maya · Spins the Wheel: Sam');
  });

  it('Receipts show when asked, and again when proven, backed down from, or left past the deadline', () => {
    const base = { by: 'maya', date: '2027-01-12', square: 'body' as const, requestedAt: 1, deadline: 100, proofAt: null, backedDownAt: null };
    const events = feedEvents({
      ...none,
      name,
      now: 200,
      receipts: [
        { id: 'r1', data: { ...base, target: 'jordan', proofAt: 50 } },
        { id: 'r2', data: { ...base, target: 'me', square: 'screen', backedDownAt: 60 } },
        { id: 'r3', data: { ...base, target: 'sam', square: 'mind' } },
      ],
    });
    expect(events.filter((event) => event.kind === 'receipt').map((event) => [event.text, event.outcome ?? null])).toEqual([
      ["No proof from Sam in time: Mind goal, Tue", 'Voided, −1'],
      ['You backed down: Screen time, Tue', 'Voided'],
      ['Jordan proved it: Body goal, Tue', 'Proven'],
      ['Maya asked Jordan for receipts: Body goal, Tue', null],
      ['Maya asked you for receipts: Screen time, Tue', null],
      ['Maya asked Sam for receipts: Mind goal, Tue', null],
    ]);
  });

  it('A receipt still open shows only that it was asked', () => {
    const events = feedEvents({
      ...none,
      name,
      now: 50,
      receipts: [{ id: 'r4', data: { by: 'maya', target: 'sam', date: '2027-01-12', square: 'mind', requestedAt: 1, deadline: 100, proofAt: null, backedDownAt: null } }],
    });
    expect(events.map((event) => event.text)).toEqual(['Maya asked Sam for receipts: Mind goal, Tue']);
  });

  it('The champion is news, with the finalist and the Whiff Bowl, and so is a player leaving in the offseason', () => {
    const events = feedEvents({
      ...none,
      name,
      now: 100,
      news: [
        { id: 'champion_s1', data: { kind: 'champion', player: 'maya', at: 50, data: { season: 's1', finalist: 'sam', whiffLoser: 'jordan' } } },
        { id: 'left_s1_sam', data: { kind: 'left', player: 'sam', at: 60, data: { season: 's1' } } },
      ],
    });
    expect(events.map((event) => [event.kind, event.text, event.detail ?? null])).toEqual([
      ['left', 'Sam left the league after Season 1', null],
      ['champion', 'Maya won Season 1', 'Finalist: Sam. Last in the Whiff Bowl: Jordan.'],
    ]);
  });

  it("A dodged Season Dare, after the playoffs, costs no Season Points, so the feed doesn't say it does", () => {
    const H = 3_600_000;
    const events = feedEvents({
      ...none,
      name,
      now: 100 * H,
      wheel: { eligible: 2, draws: [{ id: 'p02_sam_1', player: 'sam', dueAt: 50 * H }], spins: { p02_sam_1: { at: 2 * H, proofAt: null } }, votes: [] },
    });
    expect(events.filter((event) => event.kind === 'wheel').map((event) => event.text)).toContain('Sam dodged the Season Dare');
  });

  it('The Wheel shows when it is spun, when proof is posted, and how the vote or the deadline ended it', () => {
    const H = 3_600_000;
    const draw = (player: string, dueAt: number) => ({ id: `w02_${player}_1`, player, n: 1, pool: [], drawnAt: 0, dueAt });
    const events = feedEvents({
      ...none,
      name,
      now: 100 * H,
      wheel: {
        eligible: 2,
        draws: [draw('maya', 200 * H), draw('sam', 50 * H), draw('jordan', 200 * H)],
        spins: { w02_maya_1: { at: 1 * H, proofAt: 10 * H }, w02_sam_1: { at: 2 * H, proofAt: null }, w02_jordan_1: { at: 3 * H, proofAt: 20 * H } },
        votes: [
          { voter: 'jordan', player: 'maya', draw: 'w02_maya_1', choice: 'counts', at: 11 * H },
          { voter: 'me', player: 'jordan', draw: 'w02_jordan_1', choice: 'doesntCount', at: 21 * H },
          { voter: 'maya', player: 'jordan', draw: 'w02_jordan_1', choice: 'doesntCount', at: 22 * H },
        ],
      },
    });
    expect(events.filter((event) => event.kind === 'wheel').map((event) => [event.at / H, event.text, event.outcome ?? null])).toEqual([
      [50, 'Sam dodged the dare: −3 Season Points', null],
      // Two can vote: Jordan's second "doesn't count" settled it, and once Maya had one "counts" a veto was out of reach.
      [22, "Jordan's dare proof", "Doesn't count: spins again"],
      [20, 'Jordan posted dare proof: vote now', null],
      [11, "Maya's dare proof", 'Counts'],
      [10, 'Maya posted dare proof: vote now', null],
      [3, 'Jordan spun the Wheel of Shame', null],
      [2, 'Sam spun the Wheel of Shame', null],
      [1, 'Maya spun the Wheel of Shame', null],
    ]);
  });

  it("A player's badges from the same moment share one line, so a big week doesn't flood the feed", () => {
    const M = 60_000;
    const events = feedEvents({
      ...none,
      name,
      news: [
        { id: 'b1', data: { kind: 'badge', player: 'maya', at: 100 * M, data: { badge: 'foundingMember' } } },
        { id: 'b2', data: { kind: 'badge', player: 'maya', at: 100 * M + 1, data: { badge: 'firstBlood' } } },
        { id: 'b3', data: { kind: 'badge', player: 'maya', at: 101 * M, data: { badge: 'cleanSheet' } } },
        // Two hours later is news of its own.
        { id: 'b4', data: { kind: 'badge', player: 'maya', at: 220 * M, data: { badge: 'hatTrick' } } },
      ],
    });
    expect(events.map((event) => [event.text, event.detail ?? null])).toEqual([
      ['Maya earned Hat Trick', '3 perfect days in a row, rest days skipped. Unlocks: Flame decal.'],
      ['Maya earned 3 badges', 'Founding Member, First Blood and Clean Sheet. Each unlocks a part in the Garage.'],
    ]);
  });

  it("The jobs' news: a badge earned, with what it unlocks, and rank changes up, down and first", () => {
    const events = feedEvents({
      ...none,
      name,
      news: [
        { id: 'badge_maya_hatTrick', data: { kind: 'badge', player: 'maya', at: 5, data: { badge: 'hatTrick' } } },
        { id: 'badge_me_happyHour', data: { kind: 'badge', player: 'me', at: 4, data: { badge: 'happyHour' } } },
        { id: 'rank_sam', data: { kind: 'rank', player: 'sam', at: 3, data: { rank: 'platinum', from: 'gold' } } },
        { id: 'rank_jordan', data: { kind: 'rank', player: 'jordan', at: 2, data: { rank: 'silver', from: 'gold' } } },
        { id: 'rank_me', data: { kind: 'rank', player: 'me', at: 1, data: { rank: 'gold', from: null } } },
      ],
    });
    expect(events.map((event) => [event.kind, event.text, event.detail ?? null])).toEqual([
      ['badge', 'Maya earned Hat Trick', '3 perfect days in a row, rest days skipped. Unlocks: Flame decal.'],
      ['badge', 'You earned Happy Hour (shame)', '10 or more beers in one week. Unlocks: Party hat topper, Glizzy Wagon body, Large Pepperoni wheels and Gas-leak boost trail.'],
      ['rank', 'Sam ranked up to Platinum', null],
      ['rank', 'Jordan dropped to Silver', null],
      ['rank', 'You are ranked Gold', null],
    ]);
  });
});
