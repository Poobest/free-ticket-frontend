import { Page } from '@playwright/test';
import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(__dirname, '../.env.local') });

export const USER_PASSWORD = 'password123';
export const USER_NAME = 'Test User';

export const ADMIN_EMAIL = 'admin@example.com';
export const ADMIN_PASSWORD = 'secret123';
export const ADMIN_KEY = process.env.NEXT_PUBLIC_ADMIN_KEY ?? '';

export async function registerUser(page: Page, name: string, email: string, password = USER_PASSWORD) {
  await page.goto('/register');
  await page.fill('input[placeholder="Name"]', name);
  await page.fill('input[placeholder="Email"]', email);
  await page.fill('input[placeholder="Password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('/user');
}

export async function loginUser(page: Page, email: string, password = USER_PASSWORD) {
  await page.goto('/login');
  await page.fill('input[placeholder="Email"]', email);
  await page.fill('input[placeholder="Password"]', password);
  await page.click('button[type="submit"]');
}

export async function loginAdmin(page: Page) {
  await page.goto('/login');
  await page.fill('input[placeholder="Email"]', ADMIN_EMAIL);
  await page.fill('input[placeholder="Password"]', ADMIN_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForSelector('input[placeholder="Admin Key"]');
  await page.fill('input[placeholder="Admin Key"]', ADMIN_KEY);
  await page.click('button[type="submit"]');
  await page.waitForURL('/admin/concerts');
}

export async function clearCookiesAndStorage(page: Page) {
  // Wait for network idle so any in-flight useEffect API calls complete before we
  // clear tokens — otherwise they'd get 401 and trigger window.location='/login'
  // mid-test, wiping form fields.
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.context().clearCookies();
  await page.evaluate(() => localStorage.clear());
}

export function uniqueEmail(prefix = 'user') {
  return `${prefix}_${Date.now()}@example.com`;
}
