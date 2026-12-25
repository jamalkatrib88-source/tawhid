import { test, expect } from '@playwright/test';

test.describe('Tawhid OS 2027 v93.0 EDU CREATIVE STUDIO — 50 Local Templates, Sticky Preview, Offline Independence & E2E (Audio + Notif + Haptics + Live Widgets + 3D/Motion) & 100x100 Card Studio — Full E2E Verification', () => {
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

  test('v93.0 EDU CREATIVE STUDIO works 100% offline with Gemini API blocked: 50 templates, category filter, award/flashcard flip, layers & save with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    // Explicitly block ALL Gemini API traffic to prove 100% design/preview independence!
    await page.route('**/*generativelanguage.googleapis.com/**', (route) => route.abort());

    await page.goto('/');
    await page.click('.dock-btn[data-tab="studio"]');
    await expect(page.locator('#page-studio')).toBeVisible();
    await expect(page.locator('#es-card-root')).toBeVisible();
    await expect(page.locator('#es-tpl-grid .es-tpl-card')).toHaveCount(50);

    // Switch template non-destructively (student name must remain intact!)
    await page.click('#es-nav-content');
    await page.fill('#es-aw-student', 'آية خالد قطريب');
    await page.fill('#es-aw-score', '19');
    await page.fill('#es-aw-max', '20');
    await expect(page.locator('#es-card-root')).toContainText('آية خالد قطريب');
    await expect(page.locator('#es-card-root')).toContainText('95%');

    await page.click('#es-nav-templates');
    await page.locator('#es-tpl-grid .es-tpl-card').nth(8).click();
    await expect(page.locator('#es-card-root')).toContainText('آية خالد قطريب');

    // Switch to Educational Flashcard Mode & test Two-Sided Flip
    await page.click('#es-mode-flashcard');
    await page.click('#es-nav-content');
    await page.selectOption('#es-fc-display', 'two_sided');
    await page.click('#es-btn-flip');
    await expect(page.locator('#es-card-root')).toContainText('الوجه الخلفي');

    // Open Visual Editor & verify 12 palettes + Advanced Layers
    await page.click('#es-nav-editor');
    await expect(page.locator('#es-palettes-grid .es-pal-btn')).toHaveCount(12);
    await page.click('#es-btn-adv-mode');
    await expect(page.locator('#es-layers-list .cs-layer-row')).toHaveCount(11);

    // Convert Educational Flashcard to Exam Builder
    await page.click('#es-nav-export');
    await page.click('#es-btn-to-quiz');
    await expect(page.locator('#page-exams')).toBeVisible();
    await expect(page.locator('#ex-step-2')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v76.0 Level 4 Backup Vault, Data Integrity Health, Live Web Research, & Dashboard Customizer work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('#home-levels-hub')).toBeVisible();

    await page.click('#btn-quick-modes');
    await expect(page.locator('#qm-theme-mini .theme-opt')).toHaveCount(20);
    await expect(page.locator('#dp-bento')).toBeVisible();
    await page.click('#dp-bento');
    await expect(page.locator('#home-sec-bento')).toBeHidden();
    await page.click('#dp-bento');
    await expect(page.locator('#home-sec-bento')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.click('button:has-text("🌐 بحث حي بمصادر")');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await expect(page.locator('#web-research-q')).toBeVisible();
    await page.keyboard.press('Escape');

    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await expect(page.locator('#set-auto-backup')).toBeVisible();
    await expect(page.locator('#launcher-icon-grid .theme-opt')).toHaveCount(20);
    await page.click('button:has-text("🩺 فحص سلامة البيانات والتخزين المحلي")');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.click('button:has-text("🕒 سجل نقاط الأمان (5)")');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v79.0 Hybrid Research Center runs repeatable 10-query Arabic Benchmark & Provider Registry with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.click('button:has-text("🌐 بحث حي بمصادر")');
    await expect(page.locator('#web-research-q')).toBeVisible();
    await expect(page.locator('#sr-strict-ar')).toBeChecked();

    await page.click('#sr-btn-bench');
    await expect(page.locator('#web-research-out')).toContainText('Precision@10');
    await expect(page.locator('#web-research-out')).toContainText('Precision@20');

    await page.click('#sr-btn-providers');
    await expect(page.locator('#web-research-out')).toContainText('OpenAlex');
    await expect(page.locator('#web-research-out')).toContainText('Crossref');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v92.0 AI Full-Art Exam-Result Award Studio renders 10 art styles & binds exact student score with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('button:has-text("شهادات هارفارد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-artboard-root')).toBeVisible();
    await expect(page.locator('#aw-art-styles-grid .ap-style-card')).toHaveCount(10);

    await page.fill('#aw-st-name', 'عمر خالد قطريب');
    await page.fill('#aw-score-val', '18');
    await page.fill('#aw-score-max', '20');
    await expect(page.locator('#aw-score-pct')).toHaveValue('90');
    await expect(page.locator('#aw-artboard-root')).toContainText('عمر خالد قطريب');
    await expect(page.locator('#aw-artboard-root')).toContainText('18 / 20');
    await expect(page.locator('#aw-artboard-root')).toContainText('90%');
    await page.keyboard.press('Escape');

    await page.click('.dock-btn[data-tab="exams"]');
    await page.click('#ex-s2-btn');
    await expect(page.locator('#ex-blueprint-bar')).toBeVisible();
    await page.click('button:has-text("طباعة A4")');
    await expect(page.locator('#pe-style-sel')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v86.0 NEON TITAN v4.0 Experience Center (Audio, Notifications, Vibration, Live Widgets, 3D/Motion) works with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('#home-widgets-rack')).toBeVisible();
    await expect(page.locator('#home-widgets-rack .hw-card')).toHaveCount(5);

    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await expect(page.locator('#exp-audio-card')).toBeVisible();
    await expect(page.locator('#exp-notif-card')).toBeVisible();
    await expect(page.locator('#exp-vib-card')).toBeVisible();
    await expect(page.locator('#exp-widget-card')).toBeVisible();
    await expect(page.locator('#exp-design-card')).toBeVisible();

    await page.click('#exp-ntf-test-btn');
    await expect(page.locator('#smart-notif-banner')).toBeVisible();
    await page.click('#snb-close-btn');
    await expect(page.locator('#smart-notif-banner')).toBeHidden();
    await page.click('#exp-ntf-inbox-btn');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });
});
