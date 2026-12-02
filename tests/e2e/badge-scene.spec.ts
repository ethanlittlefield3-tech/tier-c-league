import { expect, test } from '@playwright/test';
import { enterAsCommish, tapToEnter } from './helpers.ts';
import { createLeague, patchDoc } from './league.ts';

test.describe('The badge-earned scene', () => {
  test('A badge earned since this phone last looked plays its scene the next time the app opens, once: the medal, how it was earned, and the part it unlocks, off to the Garage', async ({ page, request }) => {
    const league = await createLeague(request);
    const profile = `leagues/${league.id}/players/${league.commish}`;
    // A badge from before this phone's first look plays nothing.
    await patchDoc(request, profile, { badges: { foundingMember: { at: new Date(), season: 's1' } } });
    await enterAsCommish(page, league);
    await expect(page.getByRole('heading', { name: 'Game Day', level: 1 })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Founding Member' })).toHaveCount(0);
    // The phone notes what you have once the league answers.
    await expect.poll(() => page.evaluate(() => Object.entries(localStorage).find(([key]) => key.startsWith('tcl.badges.'))?.[1])).toBe('["foundingMember"]');

    // Two more arrive while the app is closed.
    await patchDoc(request, profile, { badges: { foundingMember: { at: new Date(), season: 's1' }, gymRat: { at: new Date(), season: 's1' }, ironStreak: { at: new Date(), season: 's1' } } });
    await page.reload();
    await tapToEnter(page);
    const first = page.getByRole('dialog', { name: 'Iron Streak' });
    await expect(first).toContainText('Badge earned');
    await expect(first).toContainText('30-day check-in streak.');
    await expect(first).toContainText('Gold boost trail');
    await expect(first).toContainText('Elite');
    await first.getByRole('button', { name: 'Next badge (2 of 2)' }).click();
    const second = page.getByRole('dialog', { name: 'Gym Rat' });
    await expect(second).toContainText('Muscle wheels');
    await second.getByRole('button', { name: 'Carry on' }).click();
    await expect(page.getByRole('heading', { name: 'Game Day', level: 1 })).toBeVisible();

    // Once only.
    await page.reload();
    await tapToEnter(page);
    await expect(page.getByRole('heading', { name: 'Game Day', level: 1 })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Gym Rat' })).toHaveCount(0);
  });
});
