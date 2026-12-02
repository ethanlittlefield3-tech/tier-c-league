import { expect, type Locator, type Page } from '@playwright/test';
import { formatLeagueCode } from '../../engine/src/ids.ts';
import type { TestLeague } from './league.ts';

/**
 * Make the page believe it was opened from its Home Screen icon. This is the
 * same signal a real iPhone gives the app. Call it before `page.goto`.
 */
export async function fromHomeScreen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true });
  });
}

/** The size of a picture the app serves, in real pixels. */
export async function pictureSize(page: Page, url: string): Promise<{ width: number; height: number }> {
  return page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  }, url);
}

/**
 * Tap past the title. The title ignores taps for its first third of a second,
 * so this waits until the title is ready (it takes the focus then) and jumps
 * the clock past that moment instead of waiting it out. The page's clock must
 * already be installed.
 */
export async function tapToEnter(page: Page): Promise<void> {
  const enterButton = page.getByRole('button', { name: 'Tap to enter', exact: true });
  await expect(enterButton).toBeFocused();
  await page.clock.fastForward(1000);
  await enterButton.click();
}

/** Monday's picks card (ruling R25), which pops up over any screen. */
export const picksCard = (page: Page): Locator => page.getByRole('dialog', { name: /^Week \d+ picks$/ });

const closingPicks = new WeakMap<Page, Locator>();

/**
 * A test about something else closes Monday's picks card whenever it pops
 * up, so a test run on a real Monday goes the same as on any other day.
 */
async function closePicksCards(page: Page): Promise<void> {
  if (closingPicks.has(page)) return;
  const card = picksCard(page);
  closingPicks.set(page, card);
  await page.addLocatorHandler(card, async (found) => {
    await found.getByRole('button', { name: /^(Later|Done)$/ }).click();
  });
}

/** The weekly goal's one-time pop-up (ruling R64), the first time a Monday window is open. */
export const weeklyIntro = (page: Page): Locator => page.getByRole('dialog', { name: 'Your weekly goal' });

const closingIntro = new WeakMap<Page, Locator>();

/** A test about something else closes the weekly goal's pop-up whenever it shows, as it does the picks card. */
async function closeWeeklyIntro(page: Page): Promise<void> {
  if (closingIntro.has(page)) return;
  const intro = weeklyIntro(page);
  closingIntro.set(page, intro);
  await page.addLocatorHandler(intro, async (found) => {
    await found.getByRole('button', { name: 'Later', exact: true }).click();
  });
}

/** For the weekly goal's own tests: its pop-up stays up until the test closes it. */
export async function keepWeeklyIntro(page: Page): Promise<void> {
  const intro = closingIntro.get(page);
  if (intro) await page.removeLocatorHandler(intro);
}

/** For the picks tests themselves: the picks card stays up until the test closes it. */
export async function keepPicksCards(page: Page): Promise<void> {
  const card = closingPicks.get(page);
  if (card) await page.removeLocatorHandler(card);
}

/** Open the app from the Home Screen and tap past the title, to whatever comes after it. */
export async function enter(page: Page): Promise<void> {
  await closePicksCards(page);
  await closeWeeklyIntro(page);
  await fromHomeScreen(page);
  // With Reduce Motion on, the title is up at once: these tests are about what comes after it.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/');
  await tapToEnter(page);
}

/** Go through the join steps as a new player. Returns the recovery key the app shows. */
export async function joinAs(page: Page, league: TestLeague, name: string): Promise<string> {
  const button = (label: string) => page.getByRole('button', { name: label, exact: true });
  await enter(page);
  await button('Join a league').click();
  await page.getByLabel('League code').fill(formatLeagueCode(league.code));
  await button('Next').click();
  await page.getByLabel('Display name').fill(name);
  await button('Join the league').click();
  await expect(page.getByRole('heading', { name: 'Save your recovery key' })).toBeVisible();
  return (await page.locator('.join-key').textContent()) ?? '';
}

/** In the app itself: the frame shows the league's name and this player's badge. */
export async function expectInApp(page: Page, name: string, leagueName: string): Promise<void> {
  await expect(page.getByRole('button', { name: `Your profile, ${name}`, exact: true })).toBeVisible();
  await expect(page.locator('.frame-league')).toHaveText(leagueName);
}

/** The commish of a test league gets in on this phone with the key the league was made with. */
export async function enterAsCommish(page: Page, league: TestLeague): Promise<void> {
  const button = (label: string) => page.getByRole('button', { name: label, exact: true });
  await enter(page);
  await button("I'm already in a league").click();
  await page.getByLabel('League code').fill(league.code);
  await page.getByLabel('Recovery key').fill(league.commishKey);
  await button('Find my profile').click();
  await button("I've saved it").click();
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
}
