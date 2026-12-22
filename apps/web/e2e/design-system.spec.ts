import type { Page } from '@playwright/test';
import { expect, goto, test } from './test';

// React reports hydration mismatches as console errors, and they regenerate the whole document.
const errors = new WeakMap<Page, string[]>();

test.beforeEach(({ page }) => {
  const collected: string[] = [];
  errors.set(page, collected);
  page.on('pageerror', (error) => collected.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('Hydration failed')) {
      collected.push(message.text());
    }
  });
});

test.afterEach(({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

const seaInk = (page: Page) =>
  page
    .getByTestId('palette-swatch')
    .filter({ has: page.getByText('--sea-ink', { exact: true }) })
    .getByTestId('swatch-value');

test('design system page renders its sections', async ({ page }) => {
  await goto(page, '/design-system');
  await expect(page.getByTestId('page-title')).toHaveText('Design system');
  for (const id of ['palette', 'mantine', 'components']) {
    await expect(page.getByTestId(`section-${id}`)).toBeVisible();
  }
  await expect(
    page.getByTestId('palette-swatch').filter({ hasText: '--lagoon-deep' }),
  ).toBeVisible();
  await expect(page.getByTestId('lagoon-shade')).toHaveCount(20);

  await page.getByTestId('menu-example-target').click();
  await expect(page.getByRole('menu')).toBeVisible();
});

test('hydrates when the stored scheme differs from the OS and follows the toggle', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  await goto(page, '/design-system');
  await expect(page.locator('html')).toHaveAttribute('data-mantine-color-scheme', 'dark');
  await expect(seaInk(page)).toHaveText('#fffdf8');

  // The toggle cycles dark, auto, light; auto follows the light OS scheme.
  const toggle = page.getByTestId('theme-toggle');
  await toggle.click();
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-mantine-color-scheme', 'light');
  await expect(seaInk(page)).toHaveText('#3e3c39');
});
