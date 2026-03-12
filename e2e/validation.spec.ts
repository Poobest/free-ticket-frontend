import { test, expect } from '@playwright/test';
import { loginAdmin, clearCookiesAndStorage, ADMIN_EMAIL, ADMIN_PASSWORD } from './helpers';

test.describe('Validation — Client-side', () => {
  test.beforeEach(async ({ page }) => {
    await clearCookiesAndStorage(page);
  });

  test('Register: submit empty form → inline errors on all fields (no API call)', async ({ page }) => {
    await page.goto('/register');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Name is required')).toBeVisible();
    await expect(page.locator('text=Email is required')).toBeVisible();
    await expect(page.locator('text=Password is required')).toBeVisible();
    await expect(page).toHaveURL('/register');
  });

  test('Register: invalid email format → inline error under email field', async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[placeholder="Name"]', 'Test');
    await page.fill('input[placeholder="Email"]', 'not-an-email');
    await page.fill('input[placeholder="Password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Invalid email format')).toBeVisible();
  });

  test('Register: password < 8 chars → inline error under password field', async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[placeholder="Name"]', 'Test');
    await page.fill('input[placeholder="Email"]', 'test@example.com');
    await page.fill('input[placeholder="Password"]', 'short');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Password must be at least 8 characters')).toBeVisible();
  });

  test('Login: submit empty form → inline errors (no API call)', async ({ page }) => {
    await page.goto('/login');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Email is required')).toBeVisible();
    await expect(page.locator('text=Password is required')).toBeVisible();
    await expect(page).toHaveURL('/login');
  });

  test('Admin key step: submit empty key → inline error (no API call)', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[placeholder="Email"]', ADMIN_EMAIL);
    await page.fill('input[placeholder="Password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForSelector('input[placeholder="Admin Key"]');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Admin key is required')).toBeVisible();
  });

  test('Create Concert: submit empty form → inline errors (no API call)', async ({ page }) => {
    await loginAdmin(page);
    await page.click('button:has-text("Create")');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Concert name is required')).toBeVisible();
    await expect(page.locator('text=Must be at least 1')).toBeVisible();
  });

  test('Create Concert: totalSeats = 0 → inline error (no API call)', async ({ page }) => {
    await loginAdmin(page);
    await page.click('button:has-text("Create")');
    await page.fill('input[placeholder="Concert Name"]', 'Test');
    await page.fill('input[type="number"]', '0');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Must be at least 1')).toBeVisible();
  });
});

test.describe('Validation — Server-side errors', () => {
  test.beforeEach(async ({ page }) => {
    await clearCookiesAndStorage(page);
  });

  test('Login with wrong password → toast error', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[placeholder="Email"]', 'nobody@example.com');
    await page.fill('input[placeholder="Password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    // Toast should appear (any toast in fixed top-right position)
    await expect(page.locator('[class*="fixed"][class*="top-4"]')).toBeVisible();
  });

  test('Network error → toast "Network error. Please try again."', async ({ page }) => {
    await page.route('**/auth/login', route => route.abort());
    await page.goto('/login');
    await page.fill('input[placeholder="Email"]', 'test@example.com');
    await page.fill('input[placeholder="Password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Network error. Please try again.')).toBeVisible();
  });
});
