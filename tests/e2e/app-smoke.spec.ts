import { expect, test } from '@playwright/test';

test('homepage loads with the main photobooth controls', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: /kho/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /take photo|chụp/i })).toBeVisible();
});
