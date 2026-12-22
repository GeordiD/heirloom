import type { Page } from '@playwright/test';

export async function pickCuisine(page: Page, cuisine: string) {
  await page.getByTestId('recipe-filters').click();
  await page.getByTestId('recipe-filter-cuisine').click();
  await page.getByRole('listbox').getByText(cuisine).click();
}
