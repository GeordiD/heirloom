import { resetDatabase } from '@heirloom/api/testing';
import { expect, test as base, type Page } from '@playwright/test';

function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is set by global setup');
  return url;
}

/** `test` with the database reset to the fixtures before every test. */
export const test = base.extend<{ database: void }>({
  database: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      await resetDatabase(getDatabaseUrl());
      await use();
    },
    { auto: true },
  ],
});

export { expect };

/** Navigates and waits for hydration, so clicks and typing aren't lost before React attaches. */
export async function goto(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true');
}
