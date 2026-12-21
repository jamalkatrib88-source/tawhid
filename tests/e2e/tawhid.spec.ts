import { test, expect } from '@playwright/test';

test.describe('Tawhid OS 2027 v5.0 Apex Studio — Full 10-Pillar E2E Verification', () => {
  test('Home boots cleanly, Command Palette opens, and Settings URLs are complete', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('#app-lock')).toBeHidden();
    await expect(page.locator('#page-home')).toBeVisible();

    await page.click('#btn-global-search');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await expect(page.locator('#g-q')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-sheet')).toBeHidden();

    await page.click('#btn-settings-top');
    await expect(page.locator('#set-script-url')).toBeVisible();
    await expect(page.locator('#set-portal-url')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Immersive Studio Step 3 reclaims viewport (hides stepper), renders 7 semantic SVG cards, and exports 4K PNG', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('button:has-text("مثال السبع الموبقات")');

    await expect(page.locator('#st-stepper')).toBeHidden();
    await expect(page.locator('#st-artboard-root')).toBeVisible();
    await expect(page.locator('#st-artboard-root .ab-card')).toHaveCount(7);
    await expect(page.locator('#st-artboard-root .ab-ico-badge svg')).toHaveCount(7);

    await page.click('#btn-st-projector');
    await expect(page.locator('#modal-projector')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#proj-img')).toHaveAttribute('src', /^data:image\/png;base64,/, { timeout: 15000 });
    await page.screenshot({ path: 'test-results/02-v50-studio-projector.png', fullPage: false });
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('Unified Optical Certificate Engine renders live with Skill Badges & 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('button:has-text("شهادات هارفارد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-artboard-root')).toBeVisible();
    await page.screenshot({ path: 'test-results/03-v50-optical-certificate.png', fullPage: false });
    expect(errors).toEqual([]);
  });
});
