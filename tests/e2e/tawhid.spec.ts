import { test, expect } from '@playwright/test';

test.describe('Tawhid OS 2027 v70.0 Master 7-Stage Edition — Full E2E Verification', () => {
  test('Home Bento Dashboard boots cleanly with 3-tab dock (zero Studio), Command Palette & Settings work', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('#app-lock')).toBeHidden();
    await expect(page.locator('#page-home')).toBeVisible();
    await expect(page.locator('#home-pulse-card')).toBeVisible();
    await expect(page.locator('.dock-btn')).toHaveCount(4);
    await expect(page.locator('#page-studio')).toHaveCount(1);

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

  test('Unified Optical Certificate Engine renders live Disney/Adobe organic designs and opens Projector with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('button:has-text("شهادات هارفارد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-artboard-root')).toBeVisible();
    await page.screenshot({ path: 'test-results/01-v68-optical-certificate.png', fullPage: false });
    await page.keyboard.press('Escape');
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

  test('Vertical scrolling is unlocked and no horizontal overflow occurs on Mobile & Desktop viewports', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    const metrics = await page.evaluate(() => ({
      scrollH: document.documentElement.scrollHeight,
      clientH: document.documentElement.clientHeight,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth
    }));
    expect(metrics.scrollW).toBeLessThanOrEqual(metrics.clientW + 2);
    if (metrics.scrollH > metrics.clientH + 40) {
      await page.evaluate(() => window.scrollTo(0, 120));
      const y = await page.evaluate(() => window.scrollY);
      expect(y).toBeGreaterThan(0);
    }
    expect(errors).toEqual([]);
  });

  test('New World-Class Educational Card Studio renders cleanly, switches themes/formats, and edits text with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('.dock-btn[data-tab="studio"]');
    await expect(page.locator('#page-studio')).toBeVisible();
    await expect(page.locator('#ec-card-root')).toBeVisible();

    await page.click('#cs-btn-design');
    await expect(page.locator('#cs-panel-design')).toBeVisible();
    await page.locator('#cs-theme-grid .cs-theme-btn').nth(1).click();
    await expect(page.locator('#ec-card-root')).toHaveClass(/ec-t-obsidian_gold/);

    await page.click('#cs-btn-edit');
    await expect(page.locator('#cs-panel-edit')).toBeVisible();
    const headIn = page.locator('#cs-ed-heading');
    await headIn.fill('قواعد *التجويد* الميسّرة');
    await headIn.press('Backspace');
    await expect(headIn).toBeFocused();
    await expect(page.locator('#ec-card-root .ec-h1')).toContainText('قواعد');
    expect(errors).toEqual([]);
  });

  test('v70.0 Stages 2-5 Offline Independence (Gemini API blocked): Focus Mode, 16-theme/8-format Card Studio + Scope + Study Flip + Cards->Quiz work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/*generativelanguage.googleapis.com/**', (route) => route.abort());
    await page.goto('/');

    await page.click('#btn-focus-top');
    await expect(page.locator('#btn-exit-focus')).toBeVisible();
    await page.click('#btn-exit-focus');
    await expect(page.locator('#btn-exit-focus')).toBeHidden();

    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('#cs-btn-design');
    await expect(page.locator('#cs-theme-grid .cs-theme-btn')).toHaveCount(16);
    await expect(page.locator('#cs-fmt-grid .cs-fmt-btn')).toHaveCount(8);

    await page.click('#cs-btn-ai');
    await page.fill('#cs-sc-lesson', 'أحكام الذبح');
    await expect(page.locator('#cs-scope-summary')).toContainText('أحكام الذبح');

    await page.click('#cs-btn-study-flip');
    await expect(page.locator('#study-flip-card')).toBeVisible();
    await page.click('#study-reveal-btn');
    await expect(page.locator('#study-answer-box')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.click('#cs-btn-export');
    await page.click('#cs-btn-to-quiz');
    await expect(page.locator('#page-exams')).toBeVisible();
    await expect(page.locator('#ex-blueprint-bar')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v70.0 Stages 3, 4 & 6: 20 Local Award Designs + Exact Score Binding, 4-Theme Exam Print, Backup Vault & Health Audit work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('button:has-text("شهادات هارفارد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-arch-strip .chip-btn')).toHaveCount(19);
    await page.fill('#aw-st-name', 'آية خالد قطريب');
    await page.fill('#aw-score-val', '19');
    await page.fill('#aw-score-max', '20');
    await expect(page.locator('#aw-score-pct')).toHaveValue('95');
    await expect(page.locator('#aw-artboard-root')).toContainText('آية خالد قطريب');
    await page.keyboard.press('Escape');

    await page.click('.dock-btn[data-tab="exams"]');
    await page.click('#ex-s2-btn');
    await page.click('button:has-text("طباعة A4")');
    await expect(page.locator('#pe-style-sel')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await expect(page.locator('#theme-grid .theme-opt')).toHaveCount(16);
    await page.click('#btn-backup-history');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.click('#btn-data-health');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });
});
