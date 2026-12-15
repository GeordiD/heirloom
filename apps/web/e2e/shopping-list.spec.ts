import { fixtures } from '@heirloom/api/testing';
import type { Locator, Page } from '@playwright/test';
import { expect, goto, test } from './test';

const [paperTowels, coffeeBeans, dishSoap] = fixtures.shoppingList;
const [carbonara] = fixtures.recipes;

// Recipe step rows only hold inputs, so they are found by the value of the input.
function createRow(page: Page, ingredient: string): Locator {
  return page
    .getByTestId('create-ingredient')
    .filter({ has: page.locator(`input[value="${ingredient}"]`) });
}

function item(page: Page, text: string): Locator {
  return page.getByTestId('shopping-item').filter({ hasText: text });
}

test('shows the shopping list', async ({ page }) => {
  await goto(page, '/list');

  await expect(page.getByTestId('shopping-item')).toHaveCount(fixtures.shoppingList.length);
  await expect(
    item(page, coffeeBeans.ingredientText).getByTestId('shopping-item-toggle'),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('creates a list from the meal plan', async ({ page }) => {
  await goto(page, '/');
  await page.getByTestId('meal-plan-create-list').click();

  // Recipe step.
  await expect(page.getByTestId('create-step-title')).toHaveText(
    fixtures.mealPlan.recipeSlot.recipeName,
  );
  await createRow(page, carbonara.ingredients[0]).getByTestId('create-ingredient-toggle').check();
  await createRow(page, carbonara.ingredients[1]).getByTestId('create-ingredient-toggle').check();
  await page.getByTestId('create-next').click();

  // Custom meal step.
  await expect(page.getByTestId('create-step-title')).toHaveText(
    fixtures.mealPlan.customSlot.customText,
  );
  await page.getByTestId('create-custom-add').click();
  await page.getByTestId('create-ingredient-text').fill('Sushi rice');
  await page.getByTestId('create-next').click();

  // Unchecked items carried over from the previous list.
  await expect(page.getByTestId('create-step-title')).toHaveText('Previous Items');
  await page
    .getByTestId('create-ingredient')
    .filter({ hasText: dishSoap.ingredientText })
    .getByTestId('create-ingredient-toggle')
    .uncheck();
  await page.getByTestId('create-next').click();

  await expect(page).toHaveURL('/list');
  // Manual items sort first, then recipe and meal items in the order they were picked.
  await expect(page.getByTestId('shopping-item')).toHaveText([
    new RegExp(`^${paperTowels.ingredientText}`),
    new RegExp(`^${carbonara.ingredients[0]}`),
    new RegExp(`^${carbonara.ingredients[1]}`),
    /^Sushi rice/,
  ]);
});

test('adds an item', async ({ page }) => {
  await goto(page, '/list');

  await page.getByTestId('shopping-add').click();
  await page.getByTestId('shopping-add-input').fill('Olive oil');
  await page.getByTestId('shopping-add-save').click();

  await expect(item(page, 'Olive oil')).toBeVisible();
  await expect(page.getByTestId('shopping-item')).toHaveCount(fixtures.shoppingList.length + 1);
});

test('checks off an item', async ({ page }) => {
  await goto(page, '/list');
  const toggle = item(page, dishSoap.ingredientText).getByTestId('shopping-item-toggle');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  await toggle.click();

  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
});

test('deletes an item in edit mode', async ({ page }) => {
  await goto(page, '/list');

  await page.getByTestId('shopping-menu').click();
  await page.getByTestId('shopping-edit').click();
  await item(page, dishSoap.ingredientText).getByTestId('shopping-item-delete').click();
  await page.getByTestId('shopping-done').click();

  await expect(item(page, dishSoap.ingredientText)).toHaveCount(0);
  await expect(page.getByTestId('shopping-item')).toHaveCount(fixtures.shoppingList.length - 1);
});
