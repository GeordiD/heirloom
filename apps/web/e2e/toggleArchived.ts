import type { Page } from '@playwright/test';

/** Archives or unarchives the recipe whose page is open. */
export async function toggleArchived(page: Page) {
  await page.getByTestId('recipe-menu').click();
  await page.getByTestId('recipe-archive').click();
}
