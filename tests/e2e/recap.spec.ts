import { expect, test, type Page } from '@playwright/test';
import { enterAsCommish } from './helpers.ts';
import { createLeague, startSeason, writeDoc } from './league.ts';

const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true });

/** A week's habits, as the weekly job keeps them: screen time gave away the most. */
const stats = {
  days: 7,
  goalDays: 6,
  logged: 7,
  noShows: 0,
  hits: { mind: 5, body: 4, wildcard: 2 },
  screenDays: 7,
  screenMinutes: 1500,
  beers: 2,
  perfect: 0,
  points: -5,
  leaks: { goals: 4, screen: 9.5, beers: 2, noShows: 0 },
};

test.describe('The weekly recap', () => {
  test("Once last week settles, Game Day offers its recap: your result, the MVP, your biggest leak and this week's opponent, to swipe through and share; Done puts it away for the week", async ({ page, request }) => {
    const league = await createLeague(request);
    const season = await startSeason(request, league);
    const me = league.commish;
    await writeDoc(request, `leagues/${league.id}/players/maya`, { displayName: 'Maya', joinedAt: new Date() });
    // Week 1 settled today: Maya won, and was MVP. Today is in Week 2, against Maya again.
    await writeDoc(request, `${season.path}/weeks/w01`, {
      week: 1,
      mode: 'regular',
      pairs: [{ a: me, b: 'maya' }],
      status: 'provisional',
      settledAt: new Date(),
      results: {
        [me]: { player: me, opponent: 'maya', points: -5, opponentPoints: 24, outcome: 'loss', seasonPoints: -5, beers: 2 },
        maya: { player: 'maya', opponent: me, points: 24, opponentPoints: -5, outcome: 'win', seasonPoints: 29, beers: 0 },
      },
      lines: [],
      awards: { mvp: ['maya'], bust: [me], wheel: [] },
      stats: { [me]: stats },
    });
    await writeDoc(request, `${season.path}/weeks/w02`, { week: 2, mode: 'regular', pairs: [{ a: me, b: 'maya' }] });
    await enterAsCommish(page, league);

    const banner = page.getByRole('region', { name: 'Week 1 recap' });
    await expect(banner).toContainText('Maya beat you');
    await banner.getByRole('button', { name: 'Open' }).click();

    const recap = page.getByRole('dialog', { name: 'Week 1 recap' });
    await expect(recap.getByRole('region', { name: 'Your result' })).toContainText('Maya beat you');
    await expect(recap.getByRole('region', { name: 'Your result' })).toContainText('−5 to 24');
    await expect(recap.getByRole('region', { name: 'MVP of the week' })).toContainText('Maya');
    await expect(recap.getByRole('region', { name: 'Your biggest leak' })).toContainText('Screen time cost you 9.5 points against its best.');
    await expect(recap.getByRole('region', { name: 'Next up' })).toContainText('Week 2: you against Maya');

    // The dots swipe between the cards.
    await recap.getByRole('button', { name: 'Next up' }).click();
    await expect(recap.getByRole('button', { name: 'Next up' })).toHaveAttribute('aria-current', 'true');

    // Share makes the recap one picture for the group chat.
    await recap.getByRole('button', { name: 'Share' }).click();
    const reel = page.getByRole('dialog', { name: 'Your Week 1 recap' });
    await expect(reel.getByRole('img')).toBeVisible();
    await reel.getByRole('button', { name: 'Close' }).click();

    // Done puts it away for the week, on this phone.
    await recap.getByRole('button', { name: 'Done' }).click();
    await expect(banner).toBeHidden();
    await tab(page, 'Feed').click();
    await tab(page, 'Game Day').click();
    await expect(page.getByRole('heading', { name: 'Week 2' }).or(page.locator('.today'))).toBeVisible();
    await expect(banner).toBeHidden();
  });
});
