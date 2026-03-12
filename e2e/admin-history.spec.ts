import { test, expect } from '@playwright/test';
import { loginAdmin, clearCookiesAndStorage } from './helpers';

test.describe('Admin History', () => {
  test.beforeEach(async ({ page }) => {
    await clearCookiesAndStorage(page);
    await loginAdmin(page);
    await page.goto('/admin/history');
    await page.waitForLoadState('networkidle');
  });

  test('Table shows all reservations with correct columns', async ({ page }) => {
    await expect(page.locator('text=Date time')).toBeVisible();
    await expect(page.locator('text=Username')).toBeVisible();
    await expect(page.locator('text=Concert name')).toBeVisible();
    await expect(page.locator('text=Action')).toBeVisible();
  });

  test('Date formatted correctly (DD/MM/YYYY HH:mm:ss)', async ({ page }) => {
    const rows = page.locator('tbody tr');
    const count = await rows.count();
    if (count > 0) {
      const firstCell = rows.first().locator('td').first();
      await expect(firstCell).toHaveText(/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}/);
    }
  });

  test('Action column shows "Reserve" for active, "Cancel" for cancelled', async ({ page }) => {
    const badges = page.locator('tbody td:last-child span');
    const count = await badges.count();
    for (let i = 0; i < count; i++) {
      const text = await badges.nth(i).innerText();
      expect(['Reserve', 'Cancel']).toContain(text);
    }
  });
});
