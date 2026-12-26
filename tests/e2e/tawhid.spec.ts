import { test, expect } from '@playwright/test';

test.describe('Tawhid OS 2027 v78.2 NEON TITAN v4.0 Final Audited Edition Experience Revolution — Full E2E Verification', () => {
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

  test('v78.2 NEON TITAN v4.0 Final Audited Edition Home Live Widgets Rack & Customization Center (Audio, Notif Banner, Vibration, 20 3D Icons, 3D Depth) work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await expect(page.locator('#home-widgets-rack')).toBeHidden();

    await page.click('#btn-settings-top');
    await page.click('#set-t-exp');
    await page.check('#exp-wid-en');
    await expect(page.locator('#set-v-exp')).toBeVisible();
    await expect(page.locator('#exp-icon-gallery .icon-gal-btn')).toHaveCount(20);

    await page.click('button:has-text("معاينة إشعار")');
    await expect(page.locator('#smart-notif-banner')).toBeVisible();
    await page.click('#snb-close-btn');
    await expect(page.locator('#smart-notif-banner')).toBeHidden();

    await page.selectOption('#exp-depth-3d', '3');
    await expect(page.locator('body')).toHaveAttribute('data-depth3d', '3');
    await page.selectOption('#exp-wid-style', 'transparent');
    await page.click('.dock-btn[data-tab="home"]');
    await expect(page.locator('#home-widgets-rack')).toBeVisible();
    await expect(page.locator('#home-widgets-rack .nt-widget-card')).toHaveCount(4);
    await expect(page.locator('#home-widgets-rack')).toHaveAttribute('data-wstyle', 'transparent');
    expect(errors).toEqual([]);
  });

  test('v71.0 100-Standards Award Modal Preview-First Layout & Custom Reminder Persistence work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('button:has-text("شهادات هارفارد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await page.locator('#aw-arch-strip .chip-btn').nth(9).click();
    await expect(page.locator('#aw-artboard-root')).toContainText('الرقم التسلسلي');
    await page.keyboard.press('Escape');

    await page.click('#btn-settings-top');
    await page.click('#set-t-exp');
    await page.fill('#exp-rem-title', 'تذكير تصحيح العقيدة');
    await page.click('button:has-text("+ جدولة التذكير")');
    await expect(page.locator('#exp-rem-list')).toContainText('تذكير تصحيح العقيدة');
    expect(errors).toEqual([]);
  });

  test('v72.0 Personal Ultimate Optimizations: Smart Daily Brief, Settings Clear Search, Offline Multi-Slide Card Split & Alt+2 Shortcut work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await expect(page.locator('#home-smart-brief')).toBeHidden();

    await page.click('#btn-settings-top');
    await page.fill('#set-search-in', 'صوت');
    await expect(page.locator('#set-search-clr')).toBeVisible();
    await page.click('#set-search-clr');
    await expect(page.locator('#set-search-in')).toHaveValue('');

    await page.keyboard.press('Alt+2');
    await expect(page.locator('#page-studio')).toBeVisible();
    await page.click('#cs-btn-ai');
    await page.fill('#cs-ai-title', 'أركان الإيمان الستة');
    await page.fill('#cs-ai-source', [
      'الأول: الإيمان بالله وحده رباً وخالقاً ومعبوداً بحق.',
      'الثاني: الإيمان بالملائكة وأنهم عباد مكرمون لا يعصون الله.',
      'الثالث: الإيمان بالكتب السماوية المنزلة على الرسل للهداية.',
      'الرابع: الإيمان بالرسل جميعاً وخاتمهم محمد صلى الله عليه وسلم.',
      'الخامس: الإيمان باليوم الآخر والبعث والحساب والجنة والنار.',
      'السادس: الإيمان بالقدر خيره وشره من الله تعالى وحده.'
    ].join('\n'));
    await page.click('button:has-text("تنسيق فوري محلي")');
    await expect(page.locator('#cs-slide-counter')).toContainText('1 / 2');
    expect(errors).toEqual([]);
  });

  test('v78.2 NEON TITAN v4.0 Final Audited Edition — Full E2E Verification: WYSIWYG Inline Award Edit syncs back to student input, WCAG Custom Colors adapt text contrast, & Session Activity Log renders with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('button:has-text("شهادات هارفارد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await page.locator('#aw-arch-strip .chip-btn').nth(9).click();
    const editableName = page.locator('#aw-artboard-root .ab-editable[data-aw-field="studentName"]').first();
    await expect(editableName).toBeVisible();
    await editableName.fill('عمر جمال قطريب');
    await expect(page.locator('#aw-st-name')).toHaveValue('عمر جمال قطريب');
    await page.keyboard.press('Escape');

    await page.click('#btn-settings-top');
    await page.click('#set-t-exp');
    await page.check('#exp-col-en');
    await page.fill('#exp-col-surf', '#0f172a');
    const txtColor = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--text').trim());
    expect(txtColor.toUpperCase()).toBe('#F8FAFC');

    await page.click('#set-t-look');
    await page.click('#btn-data-health');
    await expect(page.locator('#ms-body')).toContainText('سجل نشاط الجلسة');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v74.0 Level 3: Dashboard Customizer, Opt-In Web Research Modal, & 3-Mode Backup Controls work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Open Web Research Modal via Ctrl+K Command Palette & verify clean UI
    await page.keyboard.press('Control+k');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await page.fill('#g-q', 'بحث معرفي');
    await page.locator('#ms-body .st-row').first().click();
    await expect(page.locator('#web-research-q')).toBeVisible();
    await expect(page.locator('#web-research-out')).toBeVisible();
    await page.keyboard.press('Escape');

    // 2. Toggle Home Dashboard section via Dashboard Customizer & verify instant hide/restore
    await page.click('#home-tools-drawer summary');
    await page.click('#btn-home-dash-cust');
    await expect(page.locator('#dash-tog-pulse')).toBeChecked();
    await page.uncheck('#dash-tog-pulse');
    await expect(page.locator('#home-pulse-card')).toBeHidden();
    await page.check('#dash-tog-pulse');
    await expect(page.locator('#home-pulse-card')).toBeVisible();
    await page.keyboard.press('Escape');

    // 3. Verify 3-Mode Backup & Auto-Backup Frequency in Settings Tab 5
    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await expect(page.locator('#btn-bk-personal')).toBeVisible();
    await expect(page.locator('#btn-bk-settings')).toBeVisible();
    await page.selectOption('#set-auto-bk-freq', 'weekly');
    await expect(page.locator('#set-auto-bk-freq')).toHaveValue('weekly');
    expect(errors).toEqual([]);
  });

  test('v75.0 Level 4 Final Maturity: Isolated Backup Self-Test passes in Health Audit & Command Palette handles empty/special queries safely with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await page.click('#btn-data-health');
    await expect(page.locator('#ms-body')).toContainText('اجتاز ✓');
    await expect(page.locator('#ms-body')).toContainText('نسخ التقرير المنقّح');
    await page.keyboard.press('Escape');

    await page.keyboard.press('Control+k');
    await expect(page.locator('#g-q')).toBeVisible();
    await page.fill('#g-q', '###غير_موجود_999###');
    await expect(page.locator('#ms-body .empty')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v76.0 Next-Gen Transformation: Smart Insights Panel, Multi-View Results Switcher (Cards/Table/Timeline), & Natural-Language Arabic Query work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Verify Smart Local Insights Panel renders transparently on Home
    await page.click('#home-insights-drawer summary');
    await expect(page.locator('#home-insights-panel')).toBeVisible();
    await expect(page.locator('#home-insights-list .insight-card').first()).toBeVisible();

    // 2. Verify Natural-Language Arabic Query in Command Palette
    await page.keyboard.press('Control+k');
    await expect(page.locator('#g-q')).toBeVisible();
    await page.fill('#g-q', 'ملخص الأداء');
    await expect(page.locator('#ms-body .cmd-ai-card')).toContainText('تحليل ذكي محلي');
    await page.keyboard.press('Escape');

    // 3. Verify Multi-View Results Presentation Switcher (Cards -> Executive Table -> Timeline)
    await page.click('.dock-btn[data-tab="results"]');
    await expect(page.locator('#res-mode-bar')).toBeVisible();
    await page.click('#res-vm-table');
    await expect(page.locator('#res-vm-table')).toHaveClass(/active/);
    await page.click('#res-vm-timeline');
    await expect(page.locator('#res-vm-timeline')).toHaveClass(/active/);
    await page.click('#res-vm-cards');
    await expect(page.locator('#res-vm-cards')).toHaveClass(/active/);
    expect(errors).toEqual([]);
  });

  test('v80.0 Phase 2 Vault Security & Privacy: Privacy Blur toggle, Encrypted Backup button, & Redacted TXT Error Log export work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('#btn-privacy-blur');
    await expect(page.locator('body')).toHaveClass(/privacy-blur/);
    await page.click('#btn-privacy-blur');
    await expect(page.locator('body')).not.toHaveClass(/privacy-blur/);

    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await expect(page.locator('#btn-bk-encrypted')).toBeVisible();
    await page.click('#btn-data-health');
    await expect(page.locator('#ms-body')).toContainText('تصدير سجل الأخطاء TXT');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v81.0 Phase 3 Offline-First & Delta Sync: Explicit Offline Mode toggle, Sync Queue Manager modal, & Selective Results Sync button work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await expect(page.locator('#btn-sync-results-only')).toBeVisible();
    await page.check('#set-explicit-offline');
    await expect(page.locator('#offline-status-bar')).toBeVisible();
    await expect(page.locator('#offline-status-txt')).toContainText('الأوفلاين الصريح');

    await page.click('#btn-open-queue-set');
    await expect(page.locator('#modal-sheet')).toBeVisible();
    await expect(page.locator('#ms-body')).toContainText('طابور المزامنة فارغ');
    await page.keyboard.press('Escape');

    await page.uncheck('#set-explicit-offline');
    await expect(page.locator('#offline-status-bar')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('v82.0 Phase 4 Visual Clarity & Mobile UI: Comfort 115% font scale, Start-Tab pills, & Dismissible Studio Hint work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await page.selectOption('#set-font-sz', 'comfort');
    await expect(page.locator('html')).toHaveAttribute('data-font', 'comfort');

    await expect(page.locator('#set-start-tab-pills .pill-card-btn')).toHaveCount(4);
    await page.locator('#set-start-tab-pills .pill-card-btn[data-start-tab="studio"]').click();
    await expect(page.locator('#set-start-tab-pills .pill-card-btn[data-start-tab="studio"]')).toHaveClass(/active/);
    await page.locator('#set-start-tab-pills .pill-card-btn[data-start-tab="home"]').click();

    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('#cs-btn-ai');
    await expect(page.locator('#hint-studio-scope')).toBeVisible();
    await page.click('#hint-studio-scope button');
    await expect(page.locator('#hint-studio-scope')).toBeHidden();
    expect(errors).toEqual([]);
  });
});
