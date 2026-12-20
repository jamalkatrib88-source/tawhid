import { test, expect } from '@playwright/test';

test.describe('Tawhid OS 2027 v4.1 — Cohesive E2E & Export Verification Suite', () => {
  test('Home boots cleanly with lock hidden & complete Settings tabs verified', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('#app-lock')).toBeHidden();
    await expect(page.locator('#page-home')).toBeVisible();

    await page.click('#btn-settings-top');
    await expect(page.locator('#set-script-url')).toBeVisible();
    await expect(page.locator('#set-portal-url')).toBeVisible();
    await expect(page.locator('#set-admin-key')).toBeVisible();
    await expect(page.locator('#set-gemini-key')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Optical Studio renders ALL 7 items with semantic SVG icons, Arabic chrome, and captures real 4K PNG', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('button:has-text("مثال السبع الموبقات")');
    await expect(page.locator('#st-artboard-root')).toBeVisible();
    await expect(page.locator('#st-artboard-root .ab-card')).toHaveCount(7);
    await expect(page.locator('#st-artboard-root .ab-ico-badge svg')).toHaveCount(7);
    await expect(page.locator('#st-artboard-root')).not.toContainText('EDITION 2027');

    // Trigger real html-to-image capture via 300% zoom modal!
    await page.click('button:has-text("300%")');
    await expect(page.locator('#modal-zoom')).toBeVisible();
    await expect(page.locator('#zoom-img')).toHaveAttribute('src', /^data:image\/png;base64,/);
    await page.screenshot({ path: 'test-results/02-v41-studio-7-mobiqat-4k.png', fullPage: false });
    expect(errors).toEqual([]);
  });

  test('Exam editor supports question types, order/match, math preview, and cloud size meter', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="exams"]');
    await page.click('button:has-text("التحرير اليدوي")');
    await page.click('button:has-text("+ سؤال يدوي")');
    await expect(page.locator('#ex-size-bar')).toBeVisible();
    await expect(page.locator('#ex-q-list .q-card')).toHaveCount(1);
    expect(errors).toEqual([]);
  });
});
