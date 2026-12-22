import { fixtures } from '@heirloom/api/testing';
import type { Page, Request } from '@playwright/test';
import { expect, goto, test } from './test';
import { toggleArchived } from './toggleArchived';

const [carbonara, tikka] = fixtures.recipes;
const { favoriteRecipeName, mealPlan } = fixtures;

// The fixtures insert the recipes in order, so Chicken Tikka Masala is the second.
const tikkaPath = '/recipes/2';

function favoritesFilter(page: Page) {
  return page.getByTestId('recipe-filter-favorites');
}

/** A promise to hold requests on until `open` is called. */
function gate() {
  let open = () => {};
  const opened = new Promise<void>((resolve) => (open = resolve));
  return { open, opened };
}

/** Resolves once `count` changes have been saved. */
function waitForSaves(page: Page, count: number) {
  let saves = 0;
  return page.waitForResponse(
    (response) => response.request().method() === 'PATCH' && ++saves === count,
  );
}

/** Counts the API requests with `method` that are still running. */
function trackRequests(page: Page) {
  const running = new Set<Request>();
  page.on('request', (request) => {
    if (request.url().includes('/api/')) running.add(request);
  });
  page.on('requestfinished', (request) => running.delete(request));
  page.on('requestfailed', (request) => running.delete(request));
  return (method: string) => [...running].filter((request) => request.method() === method).length;
}

/** Waits until `running` stays at zero while the page makes a round trip of its own. */
async function settle(page: Page, running: () => number) {
  await expect
    .poll(async () => {
      const before = running();
      await page.evaluate(() => fetch('/api/v1/recipes').then((response) => response.text()));
      return before + running();
    })
    .toBe(0);
}

/** Toggles the open recipe's star and waits until the change is saved. */
async function toggleFavorite(page: Page) {
  const saved = waitForSaves(page, 1);
  await page.getByTestId('recipe-favorite').click();
  expect((await saved).ok()).toBe(true);
}

test('favorites and unfavorites a recipe', async ({ page }) => {
  const cards = page.getByTestId('recipe-card');
  const tikkaCard = cards.filter({ hasText: tikka.name });
  const star = page.getByTestId('recipe-favorite');
  await goto(page, '/recipes');
  await expect(tikkaCard.getByTestId('favorite-star')).toHaveCount(0);

  await favoritesFilter(page).click();

  await expect(favoritesFilter(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText(favoriteRecipeName);
  await expect(page.getByTestId('recipe-filters-count')).toHaveCount(0);

  await favoritesFilter(page).click();
  await tikkaCard.click();
  await expect(star).toHaveAccessibleName('Add to favorites');
  await toggleFavorite(page);
  await expect(star).toHaveAccessibleName('Remove from favorites');

  await goto(page, tikkaPath);
  await expect(star).toHaveAccessibleName('Remove from favorites');

  await goto(page, '/recipes');
  await favoritesFilter(page).click();
  await expect(cards).toHaveCount(2);
  await tikkaCard.getByTestId('favorite-star').click();
  await expect(page.getByTestId('recipe-name')).toHaveText(tikka.name);

  const listRefreshed = page.waitForResponse('**/api/v1/recipes');
  await toggleFavorite(page);
  await expect(star).toHaveAccessibleName('Add to favorites');
  await listRefreshed;
  // Holds any later fetch, so going back can only show what the save left in the cache.
  const laterFetch = gate();
  await page.route('**/api/v1/recipes', async (route) => {
    await laterFetch.opened;
    await route.continue();
  });
  await page.getByRole('button', { name: 'Back to recipes' }).click();
  await expect(tikkaCard).toBeVisible();
  await expect(tikkaCard.getByTestId('favorite-star')).toHaveCount(0);
  laterFetch.open();

  await goto(page, '/recipes');
  await favoritesFilter(page).click();
  await expect(cards).toHaveCount(1);
  await expect(tikkaCard).toHaveCount(0);
});

test('filters the recipe picker by favorites', async ({ page }) => {
  await goto(page, '/');
  await page.getByRole('link', { name: mealPlan.recipeSlot.recipeName }).click();
  await toggleFavorite(page);
  await goto(page, '/');

  await page.getByTestId('meal-slot-add').first().click();
  await favoritesFilter(page).click();

  const rows = page.getByTestId('meal-picker-recipe');
  await expect(rows).toHaveCount(2);
  await expect(rows.filter({ hasText: carbonara.name })).toBeVisible();
  await expect(rows.filter({ hasText: favoriteRecipeName })).toBeVisible();
});

test('keeps the star filled while the recipe reloads', async ({ page }) => {
  await goto(page, tikkaPath);
  const reload = gate();
  await page.route('**/api/v1/recipes/2', async (route) => {
    if (route.request().method() === 'GET') await reload.opened;
    await route.continue();
  });
  const reloading = page.waitForRequest((request) => request.method() === 'GET');

  await toggleFavorite(page);
  await reloading;

  await expect(page.getByTestId('recipe-favorite')).toHaveAccessibleName('Remove from favorites');
  reload.open();
});

test('ends on the last of several quick taps', async ({ page }) => {
  await goto(page, tikkaPath);
  const star = page.getByTestId('recipe-favorite');
  const firstSave = gate();
  const saved: unknown[] = [];
  await page.route('**/api/v1/recipes/2', async (route) => {
    if (route.request().method() !== 'PATCH') return route.continue();
    saved.push(route.request().postDataJSON());
    await firstSave.opened;
    await route.continue();
  });

  await star.click();
  await expect(star).toHaveAccessibleName('Remove from favorites');
  await star.click();
  await expect(star).toHaveAccessibleName('Add to favorites');
  await star.click();
  await expect(star).toHaveAccessibleName('Remove from favorites');
  // Once a later request has made the round trip, any PATCH already sent has arrived too.
  await page.evaluate(() => fetch('/api/v1/recipes/2').then((response) => response.ok));
  expect(saved).toHaveLength(1);
  const allSaved = waitForSaves(page, 3);
  firstSave.open();
  await allSaved;

  expect(saved).toEqual([{ isFavorite: true }, { isFavorite: false }, { isFavorite: true }]);
  await goto(page, tikkaPath);
  await expect(star).toHaveAccessibleName('Remove from favorites');
});

test('saves queued taps to their own recipe after switching recipes', async ({ page }) => {
  await goto(page, tikkaPath);
  await page.getByTestId('nav-home').click();
  await page.getByRole('link', { name: mealPlan.recipeSlot.recipeName }).click();
  await expect(page.getByTestId('recipe-name')).toHaveText(carbonara.name);
  const star = page.getByTestId('recipe-favorite');
  const firstSave = gate();
  const saved: string[] = [];
  await page.route('**/api/v1/recipes/*', async (route) => {
    const request = route.request();
    if (request.method() !== 'PATCH') return route.continue();
    saved.push(`${new URL(request.url()).pathname} ${request.postData()}`);
    await firstSave.opened;
    await route.continue();
  });

  await star.click();
  await expect(star).toHaveAccessibleName('Remove from favorites');
  await star.click();
  await expect(star).toHaveAccessibleName('Add to favorites');
  await toggleArchived(page);
  // Straight from one recipe to another, which reuses the page component.
  await page.evaluate(() => history.go(-2));
  await expect(page.getByTestId('recipe-name')).toHaveText(tikka.name);
  const allSaved = waitForSaves(page, 3);
  firstSave.open();
  await allSaved;

  expect(saved).toEqual([
    '/api/v1/recipes/1 {"isFavorite":true}',
    '/api/v1/recipes/1 {"isFavorite":false}',
    '/api/v1/recipes/1 {"archived":true}',
  ]);
});

const starTap = (page: Page) => page.getByTestId('recipe-favorite').click();

for (const { title, first, second } of [
  { title: 'archiving right after starring', first: starTap, second: toggleArchived },
  { title: 'starring right after archiving', first: toggleArchived, second: starTap },
]) {
  test(`shows both changes when ${title}`, async ({ page }) => {
    await goto(page, tikkaPath);
    const running = trackRequests(page);
    const staleReload = gate();
    let isHeld = false;
    // Reads the recipe for the first reload at once, but delivers it late.
    await page.route('**/api/v1/recipes/2', async (route) => {
      if (route.request().method() !== 'GET' || isHeld) return route.continue();
      isHeld = true;
      const response = await route.fetch();
      await staleReload.opened;
      await route.fulfill({ response });
    });

    await first(page);
    await expect.poll(() => isHeld).toBe(true);
    await second(page);
    // Lets the second save finish if it was sent, without requiring that it was.
    await settle(page, () => running('PATCH'));
    staleReload.open();
    await settle(page, () => running('PATCH') + running('GET'));

    await expect(page.getByTestId('recipe-favorite')).toHaveAccessibleName('Remove from favorites');
    await expect(page.getByTestId('archived-badge')).toBeVisible();
  });
}

test('still saves a queued change after the one before it fails', async ({ page }) => {
  await goto(page, tikkaPath);
  const firstSave = gate();
  let isHeld = false;
  await page.route('**/api/v1/recipes/2', async (route) => {
    if (route.request().method() !== 'PATCH' || isHeld) return route.continue();
    isHeld = true;
    await firstSave.opened;
    await route.abort();
  });
  page.on('dialog', (dialog) => void dialog.accept());

  await starTap(page);
  await toggleArchived(page);
  // The star's state is its own, so the queued archive doesn't change it.
  await expect(page.getByTestId('recipe-favorite')).toHaveAccessibleName('Remove from favorites');
  firstSave.open();

  await expect(page.getByTestId('archived-badge')).toBeVisible();
  await expect(page.getByTestId('recipe-favorite')).toHaveAccessibleName('Add to favorites');
});

test('empties the star again when saving fails', async ({ page }) => {
  await goto(page, tikkaPath);
  await page.route('**/api/v1/recipes/2', (route) => route.abort());
  // Accepted from a handler, because the alert can open before the click has returned.
  const alerts: string[] = [];
  page.on('dialog', (dialog) => {
    alerts.push(dialog.message());
    void dialog.accept();
  });

  await page.getByTestId('recipe-favorite').click();

  await expect.poll(() => alerts).toEqual([expect.stringContaining('add recipe to favorites')]);
  await expect(page.getByTestId('recipe-favorite')).toHaveAccessibleName('Add to favorites');
});
