import { fixtures } from '@heirloom/api/testing';
import type { Page } from '@playwright/test';
import { expect, goto, test } from './test';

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

/** Toggles the open recipe's star and waits until the change is saved. */
async function toggleFavorite(page: Page) {
  const saved = page.waitForResponse((response) => response.request().method() === 'PATCH');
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

  await toggleFavorite(page);
  await expect(star).toHaveAccessibleName('Add to favorites');
  // Going back shows the cached list, which must have been refreshed.
  await page.getByRole('button', { name: 'Back to recipes' }).click();
  await expect(tikkaCard.getByTestId('favorite-star')).toHaveCount(0);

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
    await firstSave.opened;
    saved.push(route.request().postDataJSON());
    await route.continue();
  });

  await star.click();
  await expect(star).toHaveAccessibleName('Remove from favorites');
  await star.click();
  await expect(star).toHaveAccessibleName('Add to favorites');
  await star.click();
  await expect(star).toHaveAccessibleName('Remove from favorites');
  const lastSave = page.waitForResponse(
    (response) => response.request().method() === 'PATCH' && saved.length === 3,
  );
  firstSave.open();
  await lastSave;

  expect(saved).toEqual([{ isFavorite: true }, { isFavorite: false }, { isFavorite: true }]);
  await goto(page, tikkaPath);
  await expect(star).toHaveAccessibleName('Remove from favorites');
});

test('empties the star again when saving fails', async ({ page }) => {
  await goto(page, tikkaPath);
  await page.route('**/api/v1/recipes/2', (route) => route.abort());
  const alerted = page.waitForEvent('dialog');

  await page.getByTestId('recipe-favorite').click();

  const dialog = await alerted;
  expect(dialog.message()).toContain('Failed to add recipe to favorites');
  await dialog.accept();
  await expect(page.getByTestId('recipe-favorite')).toHaveAccessibleName('Add to favorites');
});
