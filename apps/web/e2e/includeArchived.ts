import type { Page } from '@playwright/test';

export async function includeArchived(page: Page) {
  await page.getByTestId('recipe-filters').click();
  await page.getByTestId('recipe-filter-archived').click();
}
