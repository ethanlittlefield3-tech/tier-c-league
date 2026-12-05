import { expect, test, type Page } from '@playwright/test';
import { enterAsCommish, tapToEnter } from './helpers.ts';
import { createLeague, readDoc } from './league.ts';

const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name, exact: true });
const pick = async (page: Page, slot: string, part: string) => {
  await page.getByRole('group', { name: 'Part' }).getByRole('button', { name: slot, exact: true }).click();
  await page.getByRole('list', { name: slot }).getByRole('button', { name: part, exact: true }).click();
};

test.describe("The Garage's 3D view (beta)", () => {
  test('The 3D switch draws your Dart in 3D, parts swap on it live, it turns with a drag, and this phone remembers the choice', async ({ page, request }) => {
    const league = await createLeague(request);
    await enterAsCommish(page, league);
    await tab(page, 'Garage').click();
    const stage = page.getByRole('region', { name: 'Your car' });
    const view = page.getByRole('button', { name: '3D view (beta)', exact: true });
    // 2D is the default.
    await expect(view).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.garage-3d')).toHaveCount(0);

    await view.click();
    await expect(view).toHaveAttribute('aria-pressed', 'true');
    await expect(stage).toHaveAttribute('data-solid', 'ready');
    const solid = page.getByRole('button', { name: 'Turn your car in 3D', exact: true });
    await expect(solid.locator('canvas')).toBeVisible();
    // The 2D car steps aside once the 3D one is drawn.
    await expect(page.getByRole('button', { name: 'Turn your car', exact: true })).toBeHidden();

    // Paint, wheels and a topper go on the 3D car as they're picked or tried on.
    await pick(page, 'Paint', 'Racing Red');
    await expect(solid).toHaveAttribute('data-paint', 'racingRed');
    await pick(page, 'Wheels', 'Muscle wheels, locked: earn Gym Rat');
    await expect(solid).toHaveAttribute('data-wheels', 'muscle');
    await pick(page, 'Topper', 'Party hat topper, locked: earn Happy Hour');
    await expect(solid).toHaveAttribute('data-topper', 'partyHat');

    // A drag across it turns it, and nothing breaks.
    const box = (await solid.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();
    await expect(stage).toHaveAttribute('data-solid', 'ready');

    // Another body stays 2D, and says why.
    await pick(page, 'Body', 'Brick');
    await expect(page.getByRole('status').filter({ hasText: 'Only the Dart is in 3D so far.' })).toBeVisible();
    await expect(page.locator('.garage-3d')).toHaveCount(0);
    await pick(page, 'Body', 'Dart');
    await expect(stage).toHaveAttribute('data-solid', 'ready');
    await expect.poll(async () => ((await readDoc(request, `leagues/${league.id}/players/${league.commish}`))?.car as { body?: string } | undefined)?.body).toBe('dart');

    // This phone keeps the choice.
    await page.reload();
    await tapToEnter(page);
    await tab(page, 'Garage').click();
    await expect(page.getByRole('button', { name: '3D view (beta)', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(stage).toHaveAttribute('data-solid', 'ready');
  });
});
