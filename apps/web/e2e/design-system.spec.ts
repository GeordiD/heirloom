import { expect, goto, test } from './test';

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
