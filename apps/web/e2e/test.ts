import { resetDatabase } from '@heirloom/api/testing';
import { test as base } from '@playwright/test';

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

export { expect } from '@playwright/test';
