import { expect, goto, test } from './test';

test('footer tabs reach each screen', async ({ page }) => {
  await goto(page, '/');
  await expect(page.getByTestId('page-title')).toHaveText('Meal Plan');

  await page.getByTestId('footer-tab-recipes').click();
  await expect(page).toHaveURL('/recipes');
  await expect(page.getByTestId('page-title')).toHaveText('Recipes');

  await page.getByTestId('footer-tab-shopping-list').click();
  await expect(page).toHaveURL('/list');
  await expect(page.getByTestId('page-title')).toHaveText('Shopping List');

  await page.getByTestId('footer-tab-add-recipe').click();
  await expect(page).toHaveURL('/add');
  await expect(page.getByTestId('page-title')).toHaveText('Add Recipe');

  await page.getByTestId('footer-tab-meal-plan').click();
  await expect(page).toHaveURL('/');
  await expect(page.getByTestId('page-title')).toHaveText('Meal Plan');
});
