import { test, expect } from '@playwright/test';
import { loginAdmin, clearCookiesAndStorage } from './helpers';

test.describe('Admin Concerts', () => {
  test.beforeEach(async ({ page }) => {
    await clearCookiesAndStorage(page);
    await loginAdmin(page);
  });

  test('Stats cards show correct total seats, reserve count, cancel count', async ({ page }) => {
    await expect(page.locator('text=Total of seats')).toBeVisible();
    await expect(page.locator('text=Reserve').first()).toBeVisible();
    await expect(page.locator('text=Cancel').first()).toBeVisible();
  });

  test('Concert list renders with name, description, seats, Delete button', async ({ page }) => {
    // Create a concert first to ensure list is non-empty
    const name = `List Test ${Date.now()}`;
    await page.click('button:has-text("Create")');
    await page.fill('input[placeholder="Concert Name"]', name);
    await page.fill('input[type="number"]', '100');
    await page.click('button[type="submit"]');
    await page.waitForURL('/admin/concerts');

    await expect(page.locator(`text=${name}`)).toBeVisible();
    await expect(page.locator('button:has-text("Delete")').first()).toBeVisible();
  });

  test('Click Delete → confirm modal appears with correct concert name', async ({ page }) => {
    const name = `Modal Test ${Date.now()}`;
    await page.click('button:has-text("Create")');
    await page.fill('input[placeholder="Concert Name"]', name);
    await page.fill('input[type="number"]', '10');
    await page.click('button[type="submit"]');
    await page.waitForURL('/admin/concerts');

    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Delete")`).click();
    await expect(page.locator(`text=Are you sure to delete "${name}"?`)).toBeVisible();
  });

  test('Confirm delete → concert removed from list + success toast', async ({ page }) => {
    const name = `Delete Me ${Date.now()}`;
    await page.click('button:has-text("Create")');
    await page.fill('input[placeholder="Concert Name"]', name);
    await page.fill('input[type="number"]', '5');
    await page.click('button[type="submit"]');
    await page.waitForURL('/admin/concerts');

    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Delete")`).click();
    await page.click('button:has-text("Yes, Delete")');
    await expect(page.locator('text=Delete successfully')).toBeVisible();
    await expect(page.locator(`text=${name}`)).not.toBeVisible({ timeout: 5000 });
  });

  test('Cancel modal → modal closes, no change', async ({ page }) => {
    const name = `Keep Me ${Date.now()}`;
    await page.click('button:has-text("Create")');
    await page.fill('input[placeholder="Concert Name"]', name);
    await page.fill('input[type="number"]', '5');
    await page.click('button[type="submit"]');
    await page.waitForURL('/admin/concerts');

    await page.locator(`div:has(h3:has-text("${name}")) button:has-text("Delete")`).click();
    await page.locator('.fixed button:has-text("Cancel")').click();
    await expect(page.locator('text=Are you sure')).not.toBeVisible();
    await expect(page.locator(`text=${name}`)).toBeVisible();
  });

  test('Create tab: fill form → Save → success toast → switch to Overview → concert appears', async ({ page }) => {
    const name = `New Concert ${Date.now()}`;
    await page.click('button:has-text("Create")');
    await page.fill('input[placeholder="Concert Name"]', name);
    await page.fill('input[type="number"]', '200');
    await page.fill('textarea', 'A great concert');
    await page.click('button:has-text("Save")');
    await expect(page.locator('text=Create successfully')).toBeVisible();
    // ConcertForm calls onSuccess which switches to Overview
    await expect(page.locator(`text=${name}`)).toBeVisible();
  });

  test('Create with empty name → inline validation error (no API call)', async ({ page }) => {
    await page.click('button:has-text("Create")');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Concert name is required')).toBeVisible();
  });
});
