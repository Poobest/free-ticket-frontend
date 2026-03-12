import { test, expect } from '@playwright/test';
import { loginAdmin, clearCookiesAndStorage, registerUser, uniqueEmail, USER_PASSWORD } from './helpers';

async function createConcert(page: import('@playwright/test').Page, name: string, seats: number) {
  await clearCookiesAndStorage(page);
  await loginAdmin(page);
  await page.click('button:has-text("Create")');
  await page.fill('input[placeholder="Concert Name"]', name);
  await page.fill('input[type="number"]', String(seats));
  await page.click('button[type="submit"]');
  await page.waitForURL('/admin/concerts');
}

async function loginFreshUser(page: import('@playwright/test').Page): Promise<string> {
  const email = uniqueEmail('user');
  await clearCookiesAndStorage(page);
  await registerUser(page, 'Test User', email);
  return email;
}

test.describe('User', () => {
  test('Concert list shows all concerts', async ({ page }) => {
    const name = `ListConcert ${Date.now()}`;
    await createConcert(page, name, 100);
    await loginFreshUser(page);
    await expect(page.locator('main').locator('.bg-white.border').first()).toBeVisible();
  });

  test('Concert without reservation shows blue Reserve button', async ({ page }) => {
    const name = `ReserveBtn ${Date.now()}`;
    await createConcert(page, name, 100);
    await loginFreshUser(page);
    await expect(page.locator(`div:has(h3:has-text("${name}")) button:has-text("Reserve")`)).toBeVisible();
  });

  test('Click Reserve → button changes to Cancel → toast success', async ({ page }) => {
    const name = `ReserveFlow ${Date.now()}`;
    await createConcert(page, name, 100);
    await loginFreshUser(page);
    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Reserve")`).click();
    await expect(page.locator('text=Reserved successfully')).toBeVisible();
    await expect(page.locator(`div:has(h3:has-text("${name}")) button:has-text("Cancel")`)).toBeVisible();
  });

  test('Concert with active reservation shows red Cancel button', async ({ page }) => {
    const name = `CancelBtn ${Date.now()}`;
    await createConcert(page, name, 100);
    await loginFreshUser(page);
    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Reserve")`).click();
    await page.waitForSelector('text=Reserved successfully');
    await expect(page.locator(`div:has(h3:has-text("${name}")) button:has-text("Cancel")`)).toBeVisible();
  });

  test('Click Cancel → button changes to Reserve → toast success', async ({ page }) => {
    const name = `CancelFlow ${Date.now()}`;
    await createConcert(page, name, 100);
    await loginFreshUser(page);
    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Reserve")`).click();
    await page.waitForSelector('text=Reserved successfully');
    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Cancel")`).click();
    await expect(page.locator('text=Cancelled successfully')).toBeVisible();
    await expect(page.locator(`div:has(h3:has-text("${name}")) button:has-text("Reserve")`)).toBeVisible();
  });

  test('Clicking Reserve on fully booked concert → error toast', async ({ page }) => {
    const name = `FullConcert ${Date.now()}`;
    await createConcert(page, name, 1);

    // First user takes the only seat
    const email1 = uniqueEmail('first');
    await clearCookiesAndStorage(page);
    await registerUser(page, 'First User', email1);
    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Reserve")`).click();
    await page.waitForSelector('text=Reserved successfully');

    // Second user tries → should get error toast
    await loginFreshUser(page);
    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Reserve")`).click();
    await expect(page.locator('[class*="bg-red"]').first()).toBeVisible();
  });
});
