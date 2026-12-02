import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { trickFor } from '../../app/src/today/tricks.ts';
import { joinAs } from './helpers.ts';
import { addPlayer, createLeague, futureDays, readDoc, setGoals, setTargets, startSeason, thisWeek, writeDoc } from './league.ts';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const goal = (page: Page, lane: string) => page.locator(`.check-goal[data-lane="${lane}"]`);

/** Riley against Maya in Week 2, on Game Day, with both rest days moved off today. */
async function onBoard(page: Page, request: APIRequestContext) {
  const league = await createLeague(request, { name: 'Sunday Squad' });
  const season = await startSeason(request, league);
  const key = await joinAs(page, league, 'Riley');
  const me = String((await readDoc(request, `leagues/${league.id}/lookup/${key}`))?.player);
  await setGoals(request, season, me, { mind: 'Read 20 pages', body: '10k steps', wildcard: 'No vaping' });
  await addPlayer(request, league, season, 'maya', 'Maya');
  await setTargets(request, season, { [me]: ['maya'], maya: [me] });
  const [, dayB] = await futureDays(request, season);
  const { period } = thisWeek(season);
  for (const player of [me, 'maya']) {
    await writeDoc(request, `${season.path}/kit/${period}_${player}_rest`, { player, item: 'rest', period, date: dayB, at: new Date() });
  }
  await button(page, "I've saved it").click();
  await expect(page.locator('.board')).toBeVisible();
  return { league, season, me, period };
}

test.describe('Game Day: the cars move', () => {
  test("Each quarter your dial gains plays a trick on your car, named over it: a different one for each quarter, in the day's own order", async ({ page, request }) => {
    const { me, season } = await onBoard(page, request);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const mine = page.locator('.week-me');

    await goal(page, 'mind').click();
    const first = trickFor(me, season.today, 1);
    await expect(mine.locator('.board-trick')).toHaveAttribute('data-trick', first.id);
    await expect(mine.locator('.trick-name')).toHaveText(first.name);

    await goal(page, 'body').click();
    const second = trickFor(me, season.today, 2);
    expect(second.id).not.toBe(first.id);
    await expect(mine.locator('.board-trick')).toHaveAttribute('data-trick', second.id);
    await expect(mine.locator('.trick-name')).toHaveText(second.name);

    // A goal taken back plays nothing; your opponent's car never does your tricks.
    await goal(page, 'body').click();
    await expect(mine.locator('.trick-name')).toHaveText(second.name);
    await expect(page.locator('.week-them .board-trick[data-trick]')).toHaveCount(0);

    // With reduced motion asked for, the car stays still.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await goal(page, 'wildcard').click();
    await expect(goal(page, 'wildcard')).toHaveAttribute('aria-pressed', 'true');
    await expect(mine.locator('.board-trick[data-trick]')).toHaveCount(0);
  });

  test("Power-ups show on the cars: your Aerial lifts yours, Maya's Rule One puts a shield round hers, and each lands once on this phone", async ({ page, request }) => {
    const { league, season, me, period } = await onBoard(page, request);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await writeDoc(request, `${season.path}/kit/${period}_${me}_aerial`, { player: me, item: 'aerial', period, date: season.today, at: new Date() });
    await writeDoc(request, `${season.path}/kit/ruleOne_maya_1`, { player: 'maya', item: 'ruleOne', number: 1, date: season.today, at: new Date() });

    await expect(page.locator('.week-me .board-car')).toHaveAttribute('data-fx', /aerial/);
    await expect(page.locator('.week-me .board-lift[data-landing]')).toHaveCount(1);
    await expect(page.locator('.week-them .board-car')).toHaveAttribute('data-fx', /ruleOne/);
    await expect(page.locator('.week-them .fx-shield')).toBeVisible();

    // The landing plays once, then the lift and the shield stay for the day.
    await expect(page.locator('.week-me .board-lift[data-landing]')).toHaveCount(0);
    const kept = await page.evaluate(
      (prefix) =>
        Object.keys(localStorage)
          .filter((key) => key.startsWith(prefix))
          .sort(),
      `tcl.fx.${league.id}.${me}.`,
    );
    expect(kept.map((key) => key.split('.').slice(-2).join('.'))).toEqual(['me.aerial', 'them.ruleOne']);
    await expect(page.locator('.week-me .board-car')).toHaveAttribute('data-fx', /aerial/);
    await expect(page.locator('.week-them .fx-shield')).toBeVisible();
  });

  test('When the lead passes to the other side, Game Day flashes who took it; level points flash nothing', async ({ page, request }) => {
    const { season } = await onBoard(page, request);
    // You go ahead with a goal in.
    await goal(page, 'mind').click();
    await expect(page.locator('.board .week-lead')).toContainText('You lead');
    await expect(page.locator('.lead-flash')).toHaveCount(0);
    // The phone notes who leads once the scores hold still for a moment.
    await expect.poll(() => page.evaluate(() => Object.entries(localStorage).find(([key]) => key.startsWith('tcl.lead.'))?.[1])).toBe('me');
    // Maya logs a big day and passes you.
    await writeDoc(request, `${season.path}/days/maya_${season.today}`, { player: 'maya', date: season.today, goals: { mind: true, body: true, wildcard: true }, screenMinutes: 0, beers: 0, firstAt: new Date(), updatedAt: new Date() });
    await expect(page.locator('.lead-flash')).toContainText('Maya takes the lead');
    await expect(page.locator('.board [role="status"]')).toHaveText('Maya took the lead.');
    // It clears itself, and the scoreboard is still there to tap.
    await expect(page.locator('.lead-flash')).toHaveCount(0);
    await page.getByRole('button', { name: /^See Maya's day/ }).click();
    await expect(page.getByRole('dialog', { name: "Maya's day" })).toBeVisible();
  });
});
