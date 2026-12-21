import { test, expect } from '@playwright/test';

test.describe('Tawhid OS 2027 v60.0 Apex Hardened — Full E2E Verification', () => {
  test('Home Bento Dashboard boots cleanly, Command Palette opens, and Settings 5-tab URLs + Search work', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('#app-lock')).toBeHidden();
    await expect(page.locator('#page-home')).toBeVisible();
    await expect(page.locator('#home-pulse-card')).toBeVisible();

    await page.click('#btn-global-search');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await expect(page.locator('#g-q')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-sheet')).toBeHidden();

    await page.click('#btn-settings-top');
    await expect(page.locator('#set-script-url')).toBeVisible();
    await expect(page.locator('#set-portal-url')).toBeVisible();
    await expect(page.locator('#set-search-in')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Immersive Studio Step 3 reclaims viewport, renders 7 semantic SVG cards, and opens Projector cleanly', async ({ page }) => {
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
    await page.screenshot({ path: 'test-results/02-v60-studio-projector.png', fullPage: false });
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('Studio text inputs never lose focus or freeze during typing and Backspace deletion', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('button:has-text("مثال السبع الموبقات")');
    await page.click('#dock-edit');
    await expect(page.locator('#st-drawer-edit')).toBeVisible();

    const firstCardInput = page.locator('#pe-blocks-wrap input').first();
    await firstCardInput.click();
    await firstCardInput.fill('اختبار الكتابة والحذف');
    await page.waitForTimeout(350);
    await firstCardInput.press('Backspace');
    await firstCardInput.press('Backspace');
    await page.waitForTimeout(350);
    await expect(firstCardInput).toBeFocused();
    await expect(firstCardInput).toHaveValue('اختبار الكتابة والح');
    expect(errors).toEqual([]);
  });

  test('Unified Optical Certificate Engine renders live Disney/Adobe organic designs with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('button:has-text("شهادات هارفارد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-artboard-root')).toBeVisible();
    await page.screenshot({ path: 'test-results/03-v60-optical-certificate.png', fullPage: false });
    expect(errors).toEqual([]);
  });

  test('Results 4-Tab Flow (Papers, Student Directory 8K + Batch Merge, Attendance LMS, Analytics) renders with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="results"]');
    await expect(page.locator('#page-results')).toBeVisible();

    await page.click('#res-t-classes');
    await expect(page.locator('#res-view-classes')).toBeVisible();
    await expect(page.locator('#cls-search')).toBeVisible();
    await page.click('button:has-text("دمج الأسماء المتشابهة")');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.click('#res-t-lms');
    await expect(page.locator('#res-view-lms')).toBeVisible();
    await expect(page.locator('#lms-date')).toBeVisible();

    await page.click('#res-t-analytics');
    await expect(page.locator('#res-view-analytics')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('Exams Builder manual question typing + Backspace + Native Arabic Prompt Modal + Pre-Flight Modal work smoothly', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="exams"]');
    await page.click('#ex-s2-btn');
    await expect(page.locator('#ex-step-2')).toBeVisible();

    await page.click('button:has-text("+ سؤال يدوي")');
    await expect(page.locator('#ex-q-list .q-card')).toHaveCount(1);

    const qTextarea = page.locator('#ex-q-list textarea').first();
    await qTextarea.click();
    await qTextarea.fill('ما هي عاصمة سوريا؟');
    await qTextarea.press('Backspace');
    await expect(qTextarea).toHaveValue('ما هي عاصمة سوريا');

    await page.click('button:has-text("توحيد الدرجة")');
    await expect(page.locator('#modal-prompt')).toBeVisible();
    await page.fill('#pr-input', '2');
    await page.click('#pr-yes');
    await expect(page.locator('#modal-prompt')).toBeHidden();
    await expect(page.locator('#draft-pts')).toHaveText('2');

    await page.click('#ex-s3-btn');
    await page.click('button:has-text("فحص جاهزية الاختبار")');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    expect(errors).toEqual([]);
  });
});
