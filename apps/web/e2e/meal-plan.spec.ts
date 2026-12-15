import { fixtures } from '@heirloom/api/testing';
import type { Locator, Page } from '@playwright/test';
import { expect, goto, test } from './test';

const { recipeSlot, customSlot } = fixtures.mealPlan;

function slot(page: Page, dayOfWeek: string, mealType: 'lunch' | 'dinner'): Locator {
  const label = mealType === 'lunch' ? 'L' : 'D';
  return page
    .getByTestId('meal-plan-day')
    .filter({ hasText: dayOfWeek })
    .getByTestId('meal-slot')
    .filter({ has: page.getByText(label, { exact: true }) });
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

test('adds custom text to a day slot', async ({ page }) => {
  await goto(page, '/');
  await slot(page, 'wednesday', 'lunch').getByTestId('meal-slot-add').click();

  await page.getByTestId('meal-picker-search').fill('Office lunch');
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
