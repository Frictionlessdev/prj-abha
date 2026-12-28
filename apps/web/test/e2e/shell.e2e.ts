import { expect, test } from '@playwright/test';

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

test.describe('shell', () => {
  test('the landing page renders in en and hi', async ({ page }) => {
    await page.goto('/en');
    await expect(page.locator('h1')).toHaveText('Abha');

    await page.goto('/hi');
    await expect(page.locator('h1')).toHaveText('आभा');
  });

  test('an unauthenticated role page is guarded (redirects to the locale landing page)', async ({ page }) => {
    await page.goto('/en/teacher');
    await expect(page).toHaveURL(/\/en$/);
  });

  test('demo switch -> /student -> switch to /teacher works', async ({ page }) => {
    await page.request.post(`${API_URL}/dev/session`, { data: { role: 'student' } });
    await page.goto('/en/student');
    await expect(page.locator('h1')).toHaveText('Student');

    await page.request.post(`${API_URL}/dev/session`, { data: { role: 'teacher' } });
    await page.goto('/en/teacher');
    await expect(page.locator('h1')).toHaveText('Teacher');
  });

  test('school_admin lands on the teacher layout (D5a)', async ({ page }) => {
    await page.request.post(`${API_URL}/dev/session`, { data: { role: 'school_admin' } });
    await page.goto('/en/teacher');
    await expect(page.locator('h1')).toHaveText('Teacher');
  });
});
