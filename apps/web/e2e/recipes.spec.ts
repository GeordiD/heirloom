import { fixtures } from '@heirloom/api/testing';
import type { Page } from '@playwright/test';
import { expect, goto, test } from './test';

const [carbonara, tikka, tacos] = fixtures.recipes;

// The rows only hold inputs, so they are found by the value the input starts with.
function editRow(page: Page, ingredient: string) {
  return page
    .getByTestId('edit-ingredient')
    .filter({ has: page.locator(`input[value="${ingredient}"]`) });
}

test('lists the recipes', async ({ page }) => {
  await goto(page, '/recipes');

  await expect(page.getByTestId('recipe-card')).toHaveCount(fixtures.recipes.length);
  for (const recipe of fixtures.recipes) {
    await expect(page.getByTestId('recipe-card').filter({ hasText: recipe.name })).toBeVisible();
  }
});

test('opens a recipe', async ({ page }) => {
  await goto(page, '/recipes');
  await page.getByTestId('recipe-card').filter({ hasText: tikka.name }).click();

  await expect(page.getByTestId('recipe-name')).toHaveText(tikka.name);
  await expect(page.getByTestId('recipe-ingredient')).toHaveText(tikka.ingredients);
});

test('renames a recipe', async ({ page }) => {
  await goto(page, '/recipes');
  await page.getByTestId('recipe-card').filter({ hasText: tacos.name }).click();

  await page.getByTestId('recipe-menu').click();
  await page.getByTestId('recipe-rename').click();
  await page.getByTestId('recipe-name-input').fill('Spicy Bean Tacos');
  await page.getByTestId('recipe-name-save').click();

  await expect(page.getByTestId('recipe-name')).toHaveText('Spicy Bean Tacos');
});

test('edits the ingredients of a recipe', async ({ page }) => {
  await goto(page, '/recipes');
  await page.getByTestId('recipe-card').filter({ hasText: carbonara.name }).click();

  await page.getByTestId('recipe-menu').click();
  await page.getByTestId('recipe-edit-ingredients').click();
  const spaghetti = editRow(page, carbonara.ingredients[0]);
  await spaghetti.getByTestId('edit-ingredient-name').fill('300 g spaghetti');
  const pancetta = editRow(page, carbonara.ingredients[1]);
  await pancetta.getByTestId('edit-ingredient-remove').click();
  await expect(pancetta.getByTestId('edit-ingredient-restore')).toBeVisible();
  await page.getByTestId('edit-ingredients-save').click();

  const ingredients = page.getByTestId('recipe-ingredient');
  await expect(ingredients.nth(0)).toHaveText('300 g spaghetti');
  await expect(ingredients.nth(1)).toHaveClass(/line-through/);
  await expect(ingredients.nth(2)).toHaveText(carbonara.ingredients[2]);
});

test('deletes a recipe', async ({ page }) => {
  await goto(page, '/recipes');
  await page.getByTestId('recipe-card').filter({ hasText: tikka.name }).click();

  await page.getByTestId('recipe-menu').click();
  await page.getByTestId('recipe-delete').click();
  await page.getByTestId('recipe-delete-confirm').click();

  await expect(page).toHaveURL('/recipes');
  await expect(page.getByTestId('recipe-card')).toHaveCount(fixtures.recipes.length - 1);
  await expect(page.getByTestId('recipe-card').filter({ hasText: tikka.name })).toHaveCount(0);
});
