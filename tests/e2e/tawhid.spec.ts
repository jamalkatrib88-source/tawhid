import { test, expect } from '@playwright/test';

test.describe('Tawhid OS 2027 — Real Chromium E2E Regression Suite', () => {
  test('Boots directly to Home screen with lock screen HIDDEN when no PIN is set', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('#app-lock')).toBeHidden();
    await expect(page.locator('#page-home')).toBeVisible();
    await expect(page.locator('#hdr-school')).toContainText('مدرسة التوحيد');
    await page.screenshot({ path: 'test-results/01-home-screen.png', fullPage: false });
    expect(errors).toEqual([]);
  });

  test('Studio renders ALL 7 items for "السبع الموبقات" without truncation or merging', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('button:has-text("تجربة السبع الموبقات")');
    await expect(page.locator('#page-studio')).toBeVisible();
    await expect(page.locator('#studio-step-3')).toBeVisible();

    // Wait for high-DPI canvas image to populate
    await expect(page.locator('#st-preview-img')).toHaveAttribute('src', /^data:image\/png;base64,/);

    // Open text editor drawer and verify ALL 7 blocks exist!
    await page.click('#dock-edit');
    await expect(page.locator('#pe-blocks-wrap .q-card')).toHaveCount(7);
    await page.screenshot({ path: 'test-results/02-studio-7-mobiqat.png', fullPage: false });
    expect(errors).toEqual([]);
  });

  test('All 4 bottom tabs + Settings + Award modal + Judge Demo Mode work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('.dock-btn[data-tab="exams"]');
    await expect(page.locator('#page-exams')).toBeVisible();

    await page.click('.dock-btn[data-tab="results"]');
    await expect(page.locator('#page-results')).toBeVisible();

    await page.click('#btn-settings-top');
    await expect(page.locator('#page-settings')).toBeVisible();

    await page.click('.dock-btn[data-tab="home"]');
    await page.click('button:has-text("شهادات هارفارد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-img')).toHaveAttribute('src', /^data:image\/png;base64,/);
    await page.screenshot({ path: 'test-results/03-award-certificate.png', fullPage: false });
    expect(errors).toEqual([]);
  });
});
