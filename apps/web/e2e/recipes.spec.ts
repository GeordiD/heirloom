import { fixtures } from '@heirloom/api/testing';
import type { Page } from '@playwright/test';
import { includeArchived } from './includeArchived';
import { pickCuisine } from './pickCuisine';
import { expect, goto, test } from './test';
import { toggleArchived } from './toggleArchived';

const [carbonara, tikka, tacos] = fixtures.recipes;
const { archivedRecipe } = fixtures;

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

test('filters the recipes by cuisine', async ({ page }) => {
  await goto(page, '/recipes');
  const cards = page.getByTestId('recipe-card');

  await pickCuisine(page, tikka.cuisine);

  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText(tikka.name);
  await expect(page.getByTestId('recipe-filters-count')).toHaveText('1');

  await page.getByTestId('recipe-filter-cuisine-clear').click();

  await expect(cards).toHaveCount(fixtures.recipes.length);
  await expect(page.getByTestId('recipe-filters-count')).toHaveCount(0);
});

test('resets the recipe filters after leaving the list', async ({ page }) => {
  await goto(page, '/recipes');
  await page.getByTestId('recipe-search').fill('chicken');
  await pickCuisine(page, tikka.cuisine);
  // The filter menu covers the card.
  await page.keyboard.press('Escape');
  await page.getByTestId('recipe-card').click();
  await expect(page.getByTestId('recipe-name')).toHaveText(tikka.name);

  await page.goBack();

  await expect(page.getByTestId('recipe-card')).toHaveCount(fixtures.recipes.length);
  await expect(page.getByTestId('recipe-search')).toHaveValue('');
  await expect(page.getByTestId('recipe-filters-count')).toHaveCount(0);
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

  const ingredient = (text: string) =>
    page.getByTestId('recipe-ingredient').filter({ hasText: text });
  await expect(ingredient('300 g spaghetti')).toBeVisible();
  await expect(ingredient(carbonara.ingredients[1])).toHaveAttribute('data-unused', 'true');
  await expect(ingredient(carbonara.ingredients[2])).toHaveAttribute('data-unused', 'false');
});

test('archives and unarchives a recipe', async ({ page }) => {
  await goto(page, '/recipes');
  const cards = page.getByTestId('recipe-card');
  const tikkaCard = cards.filter({ hasText: tikka.name });
  const badge = page.getByTestId('archived-badge');
  await tikkaCard.click();

  await toggleArchived(page);
  await expect(badge).toBeVisible();
  await page.getByRole('button', { name: 'Back to recipes' }).click();

  await expect(cards).toHaveCount(fixtures.recipes.length - 1);
  await expect(tikkaCard).toHaveCount(0);
  await expect(cards.filter({ hasText: carbonara.name })).toBeVisible();

  await includeArchived(page);

  await expect(page.getByTestId('recipe-filters-count')).toHaveText('1');
  await expect(tikkaCard.getByTestId('archived-badge')).toBeVisible();

  // The filter menu covers the cards.
  await page.keyboard.press('Escape');
  await tikkaCard.click();
  await toggleArchived(page);
  await expect(badge).toHaveCount(0);
  await page.getByRole('button', { name: 'Back to recipes' }).click();

  await expect(cards).toHaveCount(fixtures.recipes.length);
  await expect(tikkaCard).toBeVisible();
});

test('opens an archived recipe by its URL', async ({ page }) => {
  // The fixtures insert the archived recipe after the others.
  await goto(page, `/recipes/${fixtures.recipes.length + 1}`);

  await expect(page.getByTestId('recipe-name')).toHaveText(archivedRecipe.name);
  await expect(page.getByTestId('archived-badge')).toBeVisible();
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
