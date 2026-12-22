import { fixtures } from '@heirloom/api/testing';
import type { Locator, Page } from '@playwright/test';
import { includeArchived } from './includeArchived';
import { pickCuisine } from './pickCuisine';
import { expect, goto, test } from './test';
import { toggleArchived } from './toggleArchived';

const { recipeSlot, customSlot } = fixtures.mealPlan;

function slot(page: Page, dayOfWeek: string, mealType: 'lunch' | 'dinner'): Locator {
  const day = page.locator(`[data-testid="meal-plan-day"][data-day-of-week="${dayOfWeek}"]`);
  return day.locator(`[data-testid="meal-slot"][data-meal-type="${mealType}"]`);
}

test('shows the planned meals', async ({ page }) => {
  await goto(page, '/');

  await expect(
    slot(page, recipeSlot.dayOfWeek, recipeSlot.mealType).getByTestId('meal'),
  ).toHaveText(recipeSlot.recipeName);
  await expect(
    slot(page, customSlot.dayOfWeek, customSlot.mealType).getByTestId('meal'),
  ).toHaveText(customSlot.customText);
});

test('adds a recipe to a day slot', async ({ page }) => {
  await goto(page, '/');
  await slot(page, 'wednesday', 'dinner').getByTestId('meal-slot-add').click();

  await page
    .getByRole('dialog')
    .getByTestId('meal-picker-recipe')
    .filter({ hasText: 'Black Bean Tacos' })
    .click();
  await page.getByTestId('meal-picker-add').click();

  await expect(slot(page, 'wednesday', 'dinner').getByTestId('meal')).toHaveText(
    'Black Bean Tacos',
  );
});

test('filters the recipe picker by cuisine', async ({ page }) => {
  await goto(page, '/');
  await slot(page, 'wednesday', 'dinner').getByTestId('meal-slot-add').click();
  const rows = page.getByTestId('meal-picker-recipe');
  await expect(page.getByTestId('recipe-search')).toBeFocused();

  await pickCuisine(page, 'Mexican');

  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Black Bean Tacos');

  await page.getByTestId('recipe-filter-cuisine-clear').click();

  await expect(rows).toHaveCount(fixtures.recipes.length);

  // Escape closes only the filters, not the picker under them.
  await page.keyboard.press('Escape');

  await expect(page.getByTestId('recipe-filter-cuisine')).toBeHidden();
  await expect(rows).toHaveCount(fixtures.recipes.length);
});

test('resets the recipe picker filters on close', async ({ page }) => {
  await goto(page, '/');
  const add = slot(page, 'wednesday', 'dinner').getByTestId('meal-slot-add');
  await add.click();
  await pickCuisine(page, 'Mexican');
  await page.getByTestId('recipe-search').fill('tacos');

  await page.getByRole('button', { name: 'Cancel' }).click();
  await add.click();

  await expect(page.getByTestId('meal-picker-recipe')).toHaveCount(fixtures.recipes.length);
  await expect(page.getByTestId('recipe-search')).toHaveValue('');
  await expect(page.getByTestId('recipe-filters-count')).toHaveCount(0);
});

test('hides archived recipes from the picker unless included', async ({ page }) => {
  await goto(page, '/');
  await slot(page, 'wednesday', 'dinner').getByTestId('meal-slot-add').click();
  const rows = page.getByTestId('meal-picker-recipe');
  const archivedRow = rows.filter({ hasText: fixtures.archivedRecipe.name });
  await expect(rows).toHaveCount(fixtures.recipes.length);
  await expect(archivedRow).toHaveCount(0);

  await includeArchived(page);

  await expect(rows).toHaveCount(fixtures.recipes.length + 1);
  await expect(archivedRow.getByTestId('archived-badge')).toBeVisible();
});

test('keeps a planned meal when its recipe is archived', async ({ page }) => {
  await goto(page, '/');
  const planned = slot(page, recipeSlot.dayOfWeek, recipeSlot.mealType);
  await planned.getByRole('link', { name: recipeSlot.recipeName }).click();

  await toggleArchived(page);
  await expect(page.getByTestId('archived-badge')).toBeVisible();
  // Loads the plan afresh: going back would show the one cached before archiving.
  await goto(page, '/');

  await expect(planned.getByTestId('meal')).toHaveText(recipeSlot.recipeName);

  await slot(page, 'wednesday', 'dinner').getByTestId('meal-slot-add').click();
  await expect(page.getByTestId('meal-picker-recipe')).toHaveCount(fixtures.recipes.length - 1);
});

test('adds custom text to a day slot', async ({ page }) => {
  await goto(page, '/');
  await slot(page, 'wednesday', 'lunch').getByTestId('meal-slot-add').click();

  await page.getByTestId('recipe-search').fill('Office lunch');
  await page.getByTestId('meal-picker-add-custom').click();

  await expect(slot(page, 'wednesday', 'lunch').getByTestId('meal')).toHaveText('Office lunch');
});

test('edits custom text', async ({ page }) => {
  await goto(page, '/');
  const meal = slot(page, customSlot.dayOfWeek, customSlot.mealType).getByTestId('meal');

  await meal.getByTestId('meal-edit').click();
  await meal.getByTestId('meal-edit-input').fill('Ramen night');
  await meal.getByTestId('meal-save').click();

  await expect(meal).toHaveText('Ramen night');
});

test('removes a meal', async ({ page }) => {
  await goto(page, '/');
  const meals = slot(page, recipeSlot.dayOfWeek, recipeSlot.mealType).getByTestId('meal');

  await meals.getByTestId('meal-slot-remove').click();

  await expect(meals).toHaveCount(0);
});

test('clears the whole plan', async ({ page }) => {
  await goto(page, '/');
  await expect(page.getByTestId('meal')).toHaveCount(2);

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByTestId('meal-plan-clear').click();

  await expect(page.getByTestId('meal')).toHaveCount(0);
});
