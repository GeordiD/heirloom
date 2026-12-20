import type { Page } from '@playwright/test';
import { expect, goto, test } from './test';

const scheme = (page: Page) => page.locator('html');

test('toggle cycles light, dark, auto and persists across reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await goto(page, '/');
  await expect(scheme(page)).toHaveAttribute('data-mantine-color-scheme', 'light');

  // Nothing stored defaults to auto, so the cycle runs auto, light, dark, auto.
  const toggle = page.getByTestId('theme-toggle');
  await expect(toggle).toHaveAttribute('aria-label', /auto/);
  await toggle.click();
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');

  await toggle.click();
  await expect(scheme(page)).toHaveAttribute('data-mantine-color-scheme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');

  await page.reload();
  await expect(scheme(page)).toHaveAttribute('data-mantine-color-scheme', 'dark');

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-label', /auto/);
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('auto');

  await page.reload();
  await expect(toggle).toHaveAttribute('aria-label', /auto/);
});

test('a stored preference is honored before hydration', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  // Blocking external scripts leaves only the inline head script, so React never hydrates.
  await page.route('**/*', (route) =>
    route.request().resourceType() === 'script' ? route.abort() : route.continue(),
  );
  await page.goto('/');
  await expect(scheme(page)).not.toHaveAttribute('data-hydrated', 'true');
  await expect(scheme(page)).toHaveAttribute('data-mantine-color-scheme', 'dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(34, 33, 30)');
});

test('auto follows OS changes live', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('theme', 'auto'));
  await goto(page, '/');
  await expect(scheme(page)).toHaveAttribute('data-mantine-color-scheme', 'light');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(scheme(page)).toHaveAttribute('data-mantine-color-scheme', 'dark');
});
