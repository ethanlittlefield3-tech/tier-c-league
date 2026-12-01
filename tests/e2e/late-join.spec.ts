import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { expect, test, type Page } from '@playwright/test';
import { addDays, localDate } from '../../engine/src/calendar.ts';
import { mondayOf } from '../../jobs/lib/calendar-docs.ts';
import { joinAs } from './helpers.ts';
import { createLeague, deleteDoc, patchDoc, quietPlayer, readDoc, startSeason, thisWeek, writeDoc, type TestLeague } from './league.ts';

const run = promisify(execFile);
const scheduleJob = fileURLToPath(new URL('../../jobs/schedule.ts', import.meta.url));
const HOUSE = 'HOUSE';

/** Runs the real schedule job against the local database, for one league. */
async function runSchedule(league: TestLeague): Promise<string> {
  const { stdout } = await run(process.execPath, [scheduleJob], { env: { ...process.env, FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', GCLOUD_PROJECT: 'demo-tier-c', LEAGUE_ID: league.id } });
  return stdout;
}

const seatsOf = (week: Record<string, unknown> | null) => ((week?.pairs ?? []) as { a: string; b: string }[]).flatMap((pair) => [pair.a, pair.b]);

test.describe('Joining after the draft', () => {
  test('A sixth player who joined after the draft order was drawn is folded into every week still to come, in every mode: The House is gone from the 1v1s, Team Week puts them on the smaller squad, and 2v2, Bounty and the Alley list them', async ({
    request,
  }) => {
    const league = await createLeague(request, { name: 'Sunday Squad' });
    const path = `leagues/${league.id}/seasons/s1`;
    const kickoff = addDays(mondayOf(localDate(Date.now(), 'America/New_York')), 14);
    // Five in the draft: Alex (the commish) and four more. Week 1 from the rival picks, Sam against The House.
    for (const [id, name] of [
      ['maya', 'Maya'],
      ['riley', 'Riley'],
      ['jordan', 'Jordan'],
      ['sam', 'Sam'],
    ] as const)
      await quietPlayer(request, league, id, name);
    const order = [league.commish, 'maya', 'riley', 'jordan', 'sam'];
    await writeDoc(request, path, {
      name: 'Season 1',
      status: 'draft',
      regularWeeks: 8,
      playoffs: 'none',
      playoffSize: 4,
      par: 3,
      groupWeeks: [2, 3, 4, 5],
      timeZone: 'America/New_York',
      kickoff,
      draftAt: null,
      joinMidSeason: true,
      holidayEvents: false,
    });
    await writeDoc(request, `${path}/draft/state`, { step: 'done', order, picks: { [league.commish]: 'maya', riley: 'jordan' }, left: ['sam'] });
    // The group-play vote put Team Week, 2v2, Bounty Week and the Alley in Weeks 2 to 5.
    for (const [voter, ranking] of order.map((voter) => [voter, ['teamWeek', 'twoVTwo', 'bounty', 'alley', 'rumble', 'dropShot']] as const)) await writeDoc(request, `${path}/votes/${voter}_modes`, { voter, kind: 'modes', ranking: [...ranking] });
    await writeDoc(request, `leagues/${league.id}`, { ...((await readDoc(request, `leagues/${league.id}`)) as Record<string, never>), season: 's1' });
    // Casey joins after the order was drawn.
    await quietPlayer(request, league, 'casey', 'Casey');

    const log = await runSchedule(league);
    expect(log).toContain('8 weeks scheduled, season active');
    expect(log).toContain('1 newcomer folded into 8 weeks still to come');

    // Week 1: Sam had The House; now Sam faces Casey, and the rival picks stand.
    const week1 = await readDoc(request, `${path}/weeks/w01`);
    expect(seatsOf(week1)).not.toContain(HOUSE);
    expect(week1?.pairs).toEqual(
      expect.arrayContaining([
        { a: league.commish, b: 'maya' },
        { a: 'riley', b: 'jordan' },
      ]),
    );
    expect(seatsOf(week1)).toEqual(expect.arrayContaining(['sam', 'casey']));
    expect((week1?.targets as Record<string, string[]>).casey).toEqual(['sam']);

    // Every 1v1 week: all six play, nobody faces The House.
    for (const id of ['w01', 'w06', 'w07', 'w08']) {
      const seats = seatsOf(await readDoc(request, `${path}/weeks/${id}`));
      expect(new Set(seats).size).toBe(6);
      expect(seats).not.toContain(HOUSE);
    }
    // Team Week: three a side.
    const team = (await readDoc(request, `${path}/weeks/w02`))?.teams as { blue: string[]; orange: string[] };
    expect(team.blue).toHaveLength(3);
    expect(team.orange).toHaveLength(3);
    expect([...team.blue, ...team.orange]).toContain('casey');
    // 2v2, Bounty Week and the Alley list everyone.
    for (const id of ['w03', 'w04', 'w05']) expect((await readDoc(request, `${path}/weeks/${id}`))?.roster).toContain('casey');

    // Run again: nothing more to do.
    expect(await runSchedule(league)).toContain('0 newcomers folded in');
  });

  test("Someone who joins mid-week plays the week they joined: they take The House's place now, and the days that locked before they joined score The House's points", async ({ page, request }) => {
    const league = await createLeague(request, { name: 'Sunday Squad' });
    const season = await startSeason(request, league);
    for (const [id, name] of [
      ['maya', 'Maya'],
      ['riley', 'Riley'],
      ['jordan', 'Jordan'],
      ['sam', 'Sam'],
    ] as const)
      await quietPlayer(request, league, id, name);
    // Week 2 is this week: Sam against The House, as in every week here.
    const { period, dates } = thisWeek(season);
    const pairs = [
      { a: league.commish, b: 'maya' },
      { a: 'riley', b: 'jordan' },
      { a: 'sam', b: HOUSE },
    ];
    const targets = { [league.commish]: ['maya'], maya: [league.commish], riley: ['jordan'], jordan: ['riley'], sam: [HOUSE] };
    for (const [week, offset] of [
      [1, -7],
      [2, 0],
      [3, 7],
    ] as const) {
      await writeDoc(request, `${season.path}/weeks/w0${week}`, { week, period: `w0${week}`, mode: 'regular', pairs, targets, monday: addDays(dates[0]!, offset) });
    }
    expect(period).toBe('w02');

    const key = await joinAs(page, league, 'Casey');
    const casey = String((await readDoc(request, `leagues/${league.id}/lookup/${key}`))?.player);
    expect(await runSchedule(league)).toContain('1 newcomer folded into 2 weeks still to come');

    const now = await readDoc(request, `${season.path}/weeks/w02`);
    expect(now?.pairs).toContainEqual({ a: 'sam', b: casey });
    expect((now?.targets as Record<string, string[]>)[casey]).toEqual(['sam']);
    expect(Object.keys(now?.joined as object)).toEqual([casey]);
    expect(seatsOf(await readDoc(request, `${season.path}/weeks/w03`))).toContain(casey);
    // Last week is left as it was.
    expect(seatsOf(await readDoc(request, `${season.path}/weeks/w01`))).not.toContain(casey);

    // On Casey's phone, Game Day has Sam as this week's opponent.
    await (page as Page).getByRole('button', { name: "I've saved it", exact: true }).click();
    await expect(page.locator('.week-them')).toContainText('Sam');
  });

  test('A player the commish marks as left, or whose key is deleted, becomes The House from the week under way: their opponent faces The House, and last week stands', async ({ request }) => {
    const league = await createLeague(request, { name: 'Sunday Squad' });
    const season = await startSeason(request, league);
    for (const [id, name] of [
      ['maya', 'Maya'],
      ['riley', 'Riley'],
      ['jordan', 'Jordan'],
    ] as const)
      await quietPlayer(request, league, id, name);
    const { dates } = thisWeek(season);
    const pairs = [
      { a: league.commish, b: 'maya' },
      { a: 'riley', b: 'jordan' },
    ];
    const targets = { [league.commish]: ['maya'], maya: [league.commish], riley: ['jordan'], jordan: ['riley'] };
    for (const [week, offset] of [
      [1, -7],
      [2, 0],
      [3, 7],
    ] as const) {
      await writeDoc(request, `${season.path}/weeks/w0${week}`, { week, period: `w0${week}`, mode: 'regular', pairs, targets, monday: addDays(dates[0]!, offset), ...(week === 1 ? { status: 'final' } : {}) });
    }
    // The commish marks Maya as left; Jordan's key is deleted.
    const members = (await readDoc(request, `leagues/${league.id}`))?.members as Record<string, boolean>;
    delete members.maya;
    await patchDoc(request, `leagues/${league.id}`, { members, former: { maya: 's1' } });
    await deleteDoc(request, `leagues/${league.id}/keys/jordan`);

    const log = await runSchedule(league);
    expect(log).toContain('1 player with a deleted key marked as left');
    expect(log).toContain('2 players who left replaced by The House');
    expect(((await readDoc(request, `leagues/${league.id}`))?.former as Record<string, string>).jordan).toBe('s1');
    for (const id of ['w02', 'w03']) {
      expect((await readDoc(request, `${season.path}/weeks/${id}`))?.pairs).toEqual([
        { a: league.commish, b: HOUSE },
        { a: 'riley', b: HOUSE },
      ]);
    }
    expect((await readDoc(request, `${season.path}/weeks/w01`))?.pairs).toEqual(pairs);
  });
});
