import { describe, expect, it } from 'vitest';
import { HOUSE, buildSchedule, type Pair, type WeekMode } from '../../engine/src/index.ts';
import { anyMissing, foldIn, type FoldWeek } from '../lib/fold-in.ts';

/** A season for players p1 to pn, as the schedule job writes it, with the first `started` weeks under way. */
function season(n: number, options: { started?: number; modes?: Record<number, WeekMode>; weeks?: number; underWay?: boolean } = {}): FoldWeek[] {
  const players = Array.from({ length: n }, (_, i) => `p${i + 1}`);
  const picks: Pair[] = [];
  for (let i = 0; i + 1 < n; i += 2) picks.push([players[i]!, players[i + 1]!]);
  if (n % 2 === 1) picks.push([players[n - 1]!, HOUSE]);
  return buildSchedule({ picks, weeks: options.weeks ?? 8, modes: options.modes ?? {} }).map((plan) => ({
    id: `w0${plan.week}`,
    week: plan.week,
    mode: plan.mode,
    started: plan.week <= (options.started ?? 0),
    // The last week started is under way unless the test says otherwise; earlier ones are over.
    ended: plan.week < (options.started ?? 0) || (plan.week === options.started && options.underWay === false),
    pairs: plan.pairs.map(([a, b]) => ({ a, b })),
    ...(plan.mode === 'teamWeek' ? { teams: { blue: players.filter((_, at) => at % 2 === 0), orange: players.filter((_, at) => at % 2 === 1) } } : {}),
    ...(['twoVTwo', 'bounty', 'alley'].includes(plan.mode) ? { roster: [...players] } : {}),
  }));
}
const NOW = Date.UTC(2027, 0, 13, 20);
const members = (n: number, ...more: string[]) => [...Array.from({ length: n }, (_, i) => `p${i + 1}`), ...more];
const update = (result: ReturnType<typeof foldIn>, id: string) => result?.updates.find((each) => each.id === id)?.data;

describe('Folding a player who joined late into the schedule (ruling R44)', () => {
  it("In 5, the newcomer takes The House's place in every week still to come: whoever had The House faces them", () => {
    const weeks = season(5, { started: 2, underWay: false });
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks, now: NOW })!;
    expect(result.joiners).toEqual(['p6']);
    for (const week of weeks.slice(2)) {
      const before = week.pairs.find((pair) => pair.b === HOUSE)!;
      const after = update(result, week.id) as { pairs: { a: string; b: string }[]; targets: Record<string, string[]> };
      const theirs = after.pairs.find((pair) => pair.a === 'p6' || pair.b === 'p6')!;
      expect([theirs.a, theirs.b].sort()).toEqual([before.a, 'p6'].sort());
      expect(after.pairs.flatMap((pair) => [pair.a, pair.b])).not.toContain(HOUSE);
      expect(after.targets.p6).toEqual([before.a]);
      expect(after.targets[before.a]).toEqual(['p6']);
    }
  });

  it('Weeks already over, and the playoffs, are left as they are', () => {
    const weeks = [...season(5, { started: 2, underWay: false }), { id: 'p01', week: 9, mode: 'regular', started: false, phase: 'playoff', pairs: [{ a: 'p1', b: 'p2' }] }];
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks, now: NOW })!;
    expect(result.updates.map((each) => each.id)).toEqual(['w03', 'w04', 'w05', 'w06', 'w07', 'w08']);
  });

  it('Before kickoff, Week 1 changes too', () => {
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5), now: NOW })!;
    expect(update(result, 'w01')).toMatchObject({
      pairs: [
        { a: 'p1', b: 'p2' },
        { a: 'p3', b: 'p4' },
        { a: 'p5', b: 'p6' },
      ],
    });
  });

  it('In 6, the newcomer and The House join the rotation: everyone still plays once a week, one player a week against The House', () => {
    const result = foldIn({ members: members(6, 'p7'), circle: null, weeks: season(6, { started: 3 }), now: NOW })!;
    expect(result.circle).toHaveLength(8);
    for (const id of ['w04', 'w05', 'w06', 'w07', 'w08']) {
      const pairs = (update(result, id) as { pairs: { a: string; b: string }[] }).pairs;
      const seats = pairs.flatMap((pair) => [pair.a, pair.b]);
      expect(new Set(seats).size).toBe(8);
      expect(seats).toContain('p7');
      expect(seats).toContain(HOUSE);
    }
  });

  it('Team Week: the newcomer joins the smaller squad (orange on a tie), and can demolish anyone on the other one', () => {
    const odd = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 1, modes: { 3: 'teamWeek' } }), now: NOW })!;
    // Blue p1, p3, p5 against orange p2, p4.
    expect(update(odd, 'w03')).toMatchObject({ teams: { blue: ['p1', 'p3', 'p5'], orange: ['p2', 'p4', 'p6'] } });
    expect((update(odd, 'w03') as { targets: Record<string, string[]> }).targets.p6).toEqual(['p1', 'p3', 'p5']);
    expect((update(odd, 'w03') as { targets: Record<string, string[]> }).targets.p1).toEqual(['p2', 'p4', 'p6']);
    const even = foldIn({ members: members(6, 'p7'), circle: null, weeks: season(6, { started: 1, modes: { 3: 'teamWeek' } }), now: NOW })!;
    expect(update(even, 'w03')).toMatchObject({ teams: { blue: ['p1', 'p3', 'p5'], orange: ['p2', 'p4', 'p6', 'p7'] } });
  });

  it('2v2, Bounty Week and the Alley: the newcomer is on the roster, so 2v2 draws them into a duo on its Monday', () => {
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 1, modes: { 2: 'twoVTwo', 3: 'bounty', 4: 'alley' } }), now: NOW })!;
    for (const id of ['w02', 'w03', 'w04']) expect(update(result, id)).toEqual({ roster: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] });
  });

  it('Rumble and Drop Shot are 1v1s like any week; a Rumble week whose items were already drawn is drawn again, before anyone has seen them', () => {
    const weeks = season(5, { started: 1, modes: { 2: 'rumble', 3: 'dropShot', 4: 'rumble' } }).map((week) => (week.id === 'w02' ? { ...week, rumbleDrawn: true } : week));
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks, now: NOW })!;
    expect(result.updates.find((each) => each.id === 'w02')?.redrawRumble).toBe(true);
    expect(result.updates.find((each) => each.id === 'w04')?.redrawRumble).toBe(false);
    expect((update(result, 'w03') as { pairs: { a: string; b: string }[] }).pairs.flatMap((pair) => [pair.a, pair.b])).toContain('p6');
  });

  it("Everyone already in the schedule, or every week over: nothing changes. A player who left isn't a member, so isn't added", () => {
    expect(foldIn({ members: members(5), circle: null, weeks: season(5, { started: 2, underWay: false }), now: NOW })).toBeNull();
    expect(foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 8, underWay: false }), now: NOW })).toBeNull();
  });

  it('A second newcomer later on is folded in from the schedule as the first one left it', () => {
    const first = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 1 }), now: NOW })!;
    const weeks = season(5, { started: 3, underWay: false }).map((week) => {
      const changed = update(first, week.id) as Partial<FoldWeek> | undefined;
      return changed ? { ...week, ...changed } : week;
    });
    const second = foldIn({ members: members(5, 'p6', 'p7'), circle: first.circle, weeks, now: NOW })!;
    expect(second.joiners).toEqual(['p7']);
    for (const id of ['w04', 'w05']) {
      const seats = (update(second, id) as { pairs: { a: string; b: string }[] }).pairs.flatMap((pair) => [pair.a, pair.b]);
      expect(seats).toEqual(expect.arrayContaining(['p6', 'p7', HOUSE]));
      expect(seats).toHaveLength(8);
    }
  });
});

describe('A newcomer in the week under way (ruling R45)', () => {
  it("1v1: they take The House's place this week too, and are marked as added now, so the days before score The House's points", () => {
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 2 }), now: NOW })!;
    const now = update(result, 'w02') as { pairs: { a: string; b: string }[]; targets: Record<string, string[]>; joined: Record<string, number> };
    const before = season(5, { started: 2 })[1]!.pairs.find((pair) => pair.b === HOUSE)!.a;
    expect(now.pairs).toContainEqual({ a: before, b: 'p6' });
    expect(now.targets.p6).toEqual([before]);
    expect(now.joined).toEqual({ p6: NOW });
    // The weeks to come take them in as before, and aren't marked.
    expect(update(result, 'w03')).not.toHaveProperty('joined');
  });

  it('1v1 with an even count: the newcomer plays The House this week', () => {
    const result = foldIn({ members: members(6, 'p7'), circle: null, weeks: season(6, { started: 2 }), now: NOW })!;
    const pairs = (update(result, 'w02') as { pairs: { a: string; b: string }[] }).pairs;
    expect(pairs.at(-1)).toEqual({ a: 'p7', b: HOUSE });
    expect(pairs).toHaveLength(4);
  });

  it('A Rumble week under way: the newcomer and their opponent are drawn items for the days still to come', () => {
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 2, modes: { 2: 'rumble' } }), now: NOW })!;
    const week = result.updates.find((each) => each.id === 'w02')!;
    expect(week.topUp?.sort()).toEqual([season(5, { started: 2 })[1]!.pairs.find((pair) => pair.b === HOUSE)!.a, 'p6'].sort());
  });

  it('Team Week under way: the smaller squad, from now', () => {
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 2, modes: { 2: 'teamWeek' } }), now: NOW })!;
    expect(update(result, 'w02')).toMatchObject({ teams: { blue: ['p1', 'p3', 'p5'], orange: ['p2', 'p4', 'p6'] }, joined: { p6: NOW } });
  });

  it('2v2 under way: the newcomer joins the smallest side, the one facing a House duo first, and can demolish the other side', () => {
    const weeks = season(5, { started: 2, modes: { 2: 'twoVTwo' } }).map((week) => (week.id === 'w02' ? { ...week, duos: [{ a: ['p1', 'p2'], b: ['p3', 'p4', 'p5'] }] } : week));
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks, now: NOW })!;
    expect(update(result, 'w02')).toMatchObject({ duos: [{ a: ['p1', 'p2', 'p6'], b: ['p3', 'p4', 'p5'] }], roster: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], joined: { p6: NOW } });
    expect((update(result, 'w02') as { targets: Record<string, string[]> }).targets.p6).toEqual(['p3', 'p4', 'p5']);
    const house = season(6, { started: 2, modes: { 2: 'twoVTwo' } }).map((week) =>
      week.id === 'w02'
        ? {
            ...week,
            duos: [
              { a: ['p1', 'p2'], b: ['p3', 'p4'] },
              { a: ['p5', 'p6'], b: [HOUSE] },
            ],
          }
        : week,
    );
    expect(update(foldIn({ members: members(6, 'p7'), circle: null, weeks: house, now: NOW }), 'w02')).toMatchObject({
      duos: [
        { a: ['p1', 'p2'], b: ['p3', 'p4'] },
        { a: ['p5', 'p6', 'p7'], b: [HOUSE] },
      ],
    });
  });

  it('Bounty Week and the Alley under way: on the roster, from now', () => {
    for (const mode of ['bounty', 'alley'] as const) {
      const result = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 2, modes: { 2: mode } }), now: NOW })!;
      expect(update(result, 'w02')).toEqual({ roster: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], joined: { p6: NOW } });
    }
  });

  it("On a Monday morning, while last week's Sunday is still open, the newcomer joins the new week, not the one finishing", () => {
    const weeks = season(5, { started: 3 }).map((week) => (week.week === 2 ? { ...week, ended: false } : week));
    const result = foldIn({ members: members(5, 'p6'), circle: null, weeks, now: NOW })!;
    expect(result.updates.map((each) => each.id)).not.toContain('w02');
    expect(update(result, 'w03')).toHaveProperty('joined');
  });

  it('Someone already put into the weeks to come but missing from the week under way joins it too, from now', () => {
    const first = foldIn({ members: members(5, 'p6'), circle: null, weeks: season(5, { started: 2, underWay: false }), now: NOW })!;
    // A week later: Week 3 is under way, without p6, who is in the weeks after it.
    const weeks = season(5, { started: 3 }).map((week) => {
      const changed = week.week > 3 ? (update(first, week.id) as Partial<FoldWeek> | undefined) : undefined;
      return changed ? { ...week, ...changed } : week;
    });
    const result = foldIn({ members: members(5, 'p6'), circle: first.circle, weeks, now: NOW })!;
    expect(result.updates.map((each) => each.id)).toEqual(['w03']);
    expect(update(result, 'w03')).toMatchObject({ joined: { p6: NOW } });
    expect((update(result, 'w03') as { pairs: { a: string; b: string }[] }).pairs.flatMap((pair) => [pair.a, pair.b])).not.toContain(HOUSE);
  });

  it("The job's quick check: anyone missing from any regular week", () => {
    expect(anyMissing(members(5), season(5))).toBe(false);
    expect(anyMissing(members(5, 'p6'), season(5))).toBe(true);
  });
});

describe('A player who leaves becomes The House (the commish marks them as left, or their key is deleted)', () => {
  const leftFrom = (weeks: FoldWeek[]) => foldIn({ members: members(6).filter((player) => player !== 'p2'), leavers: ['p2'], circle: null, weeks, now: NOW })!;

  it('Their opponent faces The House instead, in the week under way and every week to come; weeks already over keep them', () => {
    const weeks = season(6, { started: 3 });
    const result = leftFrom(weeks);
    expect(result.updates.map((each) => each.id)).toEqual(['w03', 'w04', 'w05', 'w06', 'w07', 'w08']);
    for (const week of weeks.slice(2)) {
      const before = week.pairs.find((pair) => pair.a === 'p2' || pair.b === 'p2')!;
      const opponent = before.a === 'p2' ? before.b : before.a;
      const after = update(result, week.id) as { pairs: { a: string; b: string }[]; targets: Record<string, string[]> };
      expect(after.pairs).toContainEqual({ a: opponent, b: HOUSE });
      expect(after.pairs.flatMap((pair) => [pair.a, pair.b])).not.toContain('p2');
      expect(after.targets[opponent]).toEqual([HOUSE]);
    }
  });

  it('If they had The House that week, the game is simply off', () => {
    const weeks = season(5, { started: 1 });
    const result = foldIn({ members: members(5).filter((player) => player !== 'p5'), leavers: ['p5'], circle: null, weeks, now: NOW })!;
    // Week 1: p5 had The House.
    expect((update(result, 'w01') as { pairs: { a: string; b: string }[] }).pairs).toEqual([
      { a: 'p1', b: 'p2' },
      { a: 'p3', b: 'p4' },
    ]);
  });

  it('They come off the Team Week squads and the 2v2, Bounty and Alley rosters, and who sits out Demolition is worked out again', () => {
    const result = leftFrom(season(6, { started: 1, modes: { 2: 'teamWeek', 3: 'twoVTwo', 4: 'bounty' } }));
    // Blue p1, p3, p5 against orange p4, p6: p5 sits out.
    expect(update(result, 'w02')).toMatchObject({ teams: { blue: ['p1', 'p3', 'p5'], orange: ['p4', 'p6'] }, noDemolition: ['p5'] });
    expect(update(result, 'w03')).toMatchObject({ roster: ['p1', 'p3', 'p4', 'p5', 'p6'] });
    expect(update(result, 'w04')).toMatchObject({ roster: ['p1', 'p3', 'p4', 'p5', 'p6'] });
  });

  it('In a 2v2 already drawn, they come off their side; a side left empty becomes a House duo', () => {
    const weeks = season(6, { started: 2, modes: { 2: 'twoVTwo' } }).map((week) =>
      week.id === 'w02'
        ? {
            ...week,
            duos: [
              { a: ['p1', 'p2'], b: ['p3', 'p4'] },
              { a: ['p5'], b: ['p6', 'p2'] },
            ],
          }
        : week,
    );
    const result = foldIn({ members: members(6).filter((player) => player !== 'p2'), leavers: ['p2'], circle: null, weeks, now: NOW })!;
    expect(update(result, 'w02')).toMatchObject({
      duos: [
        { a: ['p1'], b: ['p3', 'p4'] },
        { a: ['p5'], b: ['p6'] },
      ],
    });
    const alone = season(4, { started: 2, modes: { 2: 'twoVTwo' } }).map((week) => (week.id === 'w02' ? { ...week, duos: [{ a: ['p1', 'p2'], b: ['p3', 'p4'] }] } : week));
    const gone = foldIn({ members: ['p3', 'p4'], leavers: ['p1', 'p2'], circle: null, weeks: alone, now: NOW })!;
    expect(update(gone, 'w02')).toMatchObject({ duos: [{ a: ['p3', 'p4'], b: [HOUSE] }] });
  });

  it("A newcomer at the same time takes the leaver's place: their old opponent faces the newcomer", () => {
    const weeks = season(6, { started: 3 });
    const result = foldIn({ members: [...members(6).filter((player) => player !== 'p2'), 'p7'], leavers: ['p2'], circle: null, weeks, now: NOW })!;
    for (const week of weeks.slice(3)) {
      const before = week.pairs.find((pair) => pair.a === 'p2' || pair.b === 'p2')!;
      const opponent = before.a === 'p2' ? before.b : before.a;
      const seats = (update(result, week.id) as { pairs: { a: string; b: string }[] }).pairs;
      expect(seats.find((pair) => pair.a === opponent || pair.b === opponent)).toEqual(expect.objectContaining({}));
      expect(seats.flatMap((pair) => [pair.a, pair.b]).sort()).toEqual(['p1', 'p3', 'p4', 'p5', 'p6', 'p7'].sort());
    }
  });

  it('Nothing to do for a player who left after their weeks were over', () => {
    expect(foldIn({ members: members(6).filter((player) => player !== 'p2'), leavers: ['p2'], circle: null, weeks: season(6, { started: 8, underWay: false }), now: NOW })).toBeNull();
  });
});
