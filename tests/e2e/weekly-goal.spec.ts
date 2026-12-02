import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { joinAs, keepWeeklyIntro, tapToEnter } from './helpers.ts';
import { addPlayer, createLeague, futureDays, patchDoc, readDoc, setGoals, setTargets, startSeason, thisWeek, writeDoc } from './league.ts';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Riley against Maya in Week 2, on Game Day, with both rest days moved off today. */
async function onBoard(page: Page, request: APIRequestContext) {
  const league = await createLeague(request, { name: 'Sunday Squad' });
  const season = await startSeason(request, league);
  const key = await joinAs(page, league, 'Riley');
  await keepWeeklyIntro(page);
  const me = String((await readDoc(request, `leagues/${league.id}/lookup/${key}`))?.player);
  await setGoals(request, season, me, { mind: 'Read 20 pages', body: '10k steps', wildcard: 'No vaping' });
  await addPlayer(request, league, season, 'maya', 'Maya');
  await setTargets(request, season, { [me]: ['maya'], maya: [me] });
  const [, dayB] = await futureDays(request, season);
  const { period, dates } = thisWeek(season);
  for (const player of [me, 'maya']) {
    await writeDoc(request, `${season.path}/kit/${period}_${player}_rest`, { player, item: 'rest', period, date: dayB, at: new Date() });
  }
  // Mid-week: Monday started days ago and its window has closed. (futureDays may have moved it.)
  await patchDoc(request, `${season.path}/calendar/${dates[0]}`, { start: new Date(Date.now() - 48 * 3_600_000), lock: new Date(Date.now() - 3_600_000) });
  await button(page, "I've saved it").click();
  await expect(page.locator('.board')).toBeVisible();
  return { league, season, me, period, monday: dates[0]!, sunday: dates[6]! };
}

test.describe('The weekly goal (ruling R64)', () => {
  test('Mid-week there is nothing to enter, just when it opens; once Monday is open a pop-up asks for it, once; set and ticked, it is +2 on your week', async ({ page, request }) => {
    const { season, me, period, monday } = await onBoard(page, request);
    const row = page.getByRole('region', { name: 'Weekly goal' });
    await expect(row).toContainText('No weekly goal this week. The next one opens Monday');
    await expect(page.getByRole('dialog', { name: 'Your weekly goal' })).toHaveCount(0);

    // Monday's window opens: the pop-up asks, the first time only.
    await patchDoc(request, `${season.path}/calendar/${monday}`, { lock: new Date(Date.now() + 6 * 3_600_000) });
    const intro = page.getByRole('dialog', { name: 'Your weekly goal' });
    await expect(intro).toContainText('+2');
    await intro.getByRole('textbox', { name: 'Your weekly goal' }).fill('Run 15 miles');
    await intro.getByRole('button', { name: 'Set goal' }).click();
    await expect(intro).toHaveCount(0);
    await expect(row).toContainText('Run 15 miles');
    await expect.poll(async () => (await readDoc(request, `${season.path}/weekly/${me}_${period}`))?.text).toBe('Run 15 miles');

    // Ticked, it's +2 on your week, live.
    const points = async () => Number((await page.locator('.week-me .board-points').textContent())!.replace('−', '-'));
    const before = await points();
    await row.getByRole('button', { name: 'Weekly goal: Run 15 miles' }).click();
    await expect(row.getByRole('button', { name: 'Weekly goal: Run 15 miles' })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(points).toBe(before + 2);
    await expect.poll(async () => (await readDoc(request, `${season.path}/weekly/${me}_${period}`))?.done).toBe(true);

    // Never again: the pop-up was once.
    await page.reload();
    await tapToEnter(page);
    await expect(row).toContainText('Run 15 miles');
    await expect(page.getByRole('dialog', { name: 'Your weekly goal' })).toHaveCount(0);
  });

  test("Your opponent's weekly goal is on their day; once they tick it, you can ask for receipts on it", async ({ page, request }) => {
    const { season, me, period, monday, sunday } = await onBoard(page, request);
    await writeDoc(request, `${season.path}/weekly/maya_${period}`, { player: 'maya', period, monday, sunday, text: 'Meal prep every day', done: true, setAt: new Date(), updatedAt: new Date() });
    await page.getByRole('button', { name: /^See Maya's day/ }).click();
    const sheet = page.getByRole('dialog', { name: "Maya's day" });
    await expect(sheet).toContainText('Meal prep every day');
    await expect(sheet).toContainText('Done');
    await sheet.getByRole('button', { name: 'Ask for receipts', exact: true }).click();
    await expect(sheet).toContainText('Asked. Maya has');
    await expect.poll(async () => (await readDoc(request, `${season.path}/receipts/maya_${sunday}_weekly`))?.by).toBe(me);
  });
});
