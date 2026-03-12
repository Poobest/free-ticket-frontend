import { test, expect } from '@playwright/test';
import {
  registerUser, loginUser, loginAdmin, clearCookiesAndStorage, uniqueEmail,
  ADMIN_EMAIL, ADMIN_PASSWORD,
} from './helpers';

test.describe('Auth', () => {
  test.beforeEach(async ({ page }) => {
    await clearCookiesAndStorage(page);
  });

  test('Register new user → redirect to /user', async ({ page }) => {
    await registerUser(page, 'Test User', uniqueEmail('reg'));
    await expect(page).toHaveURL('/user');
  });

  test('Login as user → redirect to /user', async ({ page }) => {
    const email = uniqueEmail('login');
    await registerUser(page, 'Test User', email);
    await clearCookiesAndStorage(page);
    await loginUser(page, email);
    await expect(page).toHaveURL('/user');
  });

  test('Login as admin (email+password) → show admin key step', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[placeholder="Email"]', ADMIN_EMAIL);
    await page.fill('input[placeholder="Password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page.locator('input[placeholder="Admin Key"]')).toBeVisible();
  });

  test('Enter wrong admin key → show error', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[placeholder="Email"]', ADMIN_EMAIL);
    await page.fill('input[placeholder="Password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForSelector('input[placeholder="Admin Key"]');
    await page.fill('input[placeholder="Admin Key"]', 'wrongkey');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Invalid admin key')).toBeVisible();
  });

  test('Enter correct admin key → redirect to /admin/concerts', async ({ page }) => {
    await loginAdmin(page);
    await expect(page).toHaveURL('/admin/concerts');
  });

  test('Logout from admin → redirect to /login', async ({ page }) => {
    await loginAdmin(page);
    await page.click('button:has-text("Logout")');
    await expect(page).toHaveURL('/login');
  });

  test('Logout from user → redirect to /login', async ({ page }) => {
    await registerUser(page, 'Test User', uniqueEmail('logout'));
    await page.click('button:has-text("Logout")');
    await expect(page).toHaveURL('/login');
  });

  test('Access /admin/* without auth → redirect to /login', async ({ page }) => {
    await page.goto('/admin/concerts');
    await expect(page).toHaveURL('/login');
  });

  test('Access /user/* without auth → redirect to /login', async ({ page }) => {
    await page.goto('/user');
    await expect(page).toHaveURL('/login');
  });
});
