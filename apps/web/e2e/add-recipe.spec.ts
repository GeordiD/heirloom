import { fileURLToPath } from 'node:url';
import { expect, goto, test } from './test';
import { RECIPE_PAGE_URL } from './constants';

const asset = (name: string) => fileURLToPath(new URL(`./assets/${name}`, import.meta.url));

test('adds a recipe from a URL', async ({ page }) => {
  await goto(page, '/add');
  await page.getByTestId('add-url-input').fill(RECIPE_PAGE_URL);
  await page.getByTestId('add-url-submit').click();

  await expect(page).toHaveURL(/\/recipes\/\d+$/);
  await expect(page.getByTestId('recipe-name')).toHaveText('Imported Pancakes');
  await expect(page.getByTestId('recipe-ingredient')).toHaveCount(3);
});

test('adds a recipe manually', async ({ page }) => {
  await goto(page, '/add');
  await page.getByTestId('add-manual').click();

  await page.getByTestId('manual-name').fill('Garlic Toast');
  await page.getByTestId('manual-ingredient').first().fill('2 slices bread');
  await page.getByTestId('manual-add-ingredient').click();
  await page.getByTestId('manual-ingredient').last().fill('1 clove garlic');
  await page.getByTestId('manual-add-step').click();
  await page.getByTestId('manual-instruction').fill('Toast the bread.');
  await page.getByTestId('manual-save').click();

  await expect(page).toHaveURL(/\/recipes\/\d+$/);
  await expect(page.getByTestId('recipe-name')).toHaveText('Garlic Toast');
  await expect(page.getByTestId('recipe-ingredient')).toHaveText([
    '2 slices bread',
    '1 clove garlic',
  ]);
});

test('adds a recipe from a photo', async ({ page }) => {
  await goto(page, '/add');
  await page.getByTestId('add-photo').click();

  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('photo-select').click();
  await (await chooser).setFiles(asset('recipe-photo.png'));
  await page.getByTestId('photo-submit').click();

  await expect(page).toHaveURL(/\/recipes\/\d+$/);
  await expect(page.getByTestId('recipe-name')).toHaveText('Photographed Waffles');
});

test('adds a recipe from a file', async ({ page }) => {
  await goto(page, '/add');
  await page.getByTestId('add-file').click();

  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('file-select').click();
  await (await chooser).setFiles(asset('recipe.txt'));
  await page.getByTestId('file-submit').click();

  await expect(page).toHaveURL(/\/recipes\/\d+$/);
  await expect(page.getByTestId('recipe-name')).toHaveText('Imported Pancakes');
});
