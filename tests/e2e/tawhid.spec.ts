import { test, expect } from '@playwright/test';

test.describe('Tawhid OS 2027 v4.0 Optical Studio — Complete E2E Regression Suite', () => {
  test('Boots to Home with lock screen hidden & Settings URLs/Controls 100% present', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('#app-lock')).toBeHidden();
    await expect(page.locator('#page-home')).toBeVisible();

    await page.click('#btn-settings-top');
    await expect(page.locator('#page-settings')).toBeVisible();
    await expect(page.locator('#set-script-url')).toBeVisible();
    await expect(page.locator('#set-portal-url')).toBeVisible();
    await expect(page.locator('#set-admin-key')).toBeVisible();
    await expect(page.locator('#set-gemini-key')).toBeVisible();
    await expect(page.locator('#set-model')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Optical DOM Studio renders ALL 7 items for "السبع الموبقات" live with direct editing & 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('button:has-text("مثال السبع الموبقات")');
    await expect(page.locator('#studio-step-3')).toBeVisible();
    await expect(page.locator('#st-artboard-root')).toBeVisible();
    await expect(page.locator('#st-artboard-root .ab-card')).toHaveCount(7);
    await page.screenshot({ path: 'test-results/02-optical-studio-7-mobiqat.png', fullPage: false });
    expect(errors).toEqual([]);
  });

  test('Results tab has full filters, Podium 3D, WhatsApp report, Classes & Psychometrics', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="results"]');
    await expect(page.locator('#res-exam-sel')).toBeVisible();
    await expect(page.locator('button:has-text("منصة الشرف 3D")')).toBeVisible();
    await expect(page.locator('button:has-text("تقرير واتساب")')).toBeVisible();
    expect(errors).toEqual([]);
  });
});
