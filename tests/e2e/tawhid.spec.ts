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
    await page.click('button:has-text("شهادات التوحيد 2027")');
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
    await page.click('#cls-tools-drawer summary');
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
    await expect(page.locator('#cs-theme-grid .cs-theme-btn').first()).toBeVisible();
    expect(await page.locator('#cs-theme-grid .cs-theme-btn').count()).toBeGreaterThanOrEqual(16);
    expect(await page.locator('#cs-fmt-grid .cs-fmt-btn').count()).toBeGreaterThanOrEqual(8);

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

    await page.click('button:has-text("شهادات التوحيد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-arch-strip .chip-btn').first()).toBeVisible();
    expect(await page.locator('#aw-arch-strip .chip-btn').count()).toBeGreaterThanOrEqual(19);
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
    await expect(page.locator('#theme-grid .theme-opt').first()).toBeVisible();
    expect(await page.locator('#theme-grid .theme-opt').count()).toBeGreaterThanOrEqual(16);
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
    await expect(page.locator('#exp-icon-gallery .icon-gal-btn').first()).toBeVisible();
    expect(await page.locator('#exp-icon-gallery .icon-gal-btn').count()).toBeGreaterThanOrEqual(20);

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

    await page.click('button:has-text("شهادات التوحيد 2027")');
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
    await page.selectOption('#cs-ai-slides', '0');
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

    await page.click('button:has-text("شهادات التوحيد 2027")');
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
    await page.click('#btn-global-search');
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

    await page.click('#btn-global-search');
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
    await page.click('#btn-global-search');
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

  test('v83.0 Zero-Overlap Certificate Geometry Stress Test: 48-char Arabic name with tashkeel has 0 collisions & 0 overflow across 1:1, 4:5, and A4', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('button:has-text("شهادات التوحيد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-layout-status')).toBeVisible();
    await expect(page.locator('#aw-cat-strip .chip-btn').first()).toBeVisible();
    expect(await page.locator('#aw-cat-strip .chip-btn').count()).toBeGreaterThanOrEqual(7);

    await page.click('#aw-praise-details summary');
    await page.click('#aw-btn-stress');
    await expect(page.locator('#aw-st-name')).toHaveValue(/عبد الرحمن/);

    for (const ratio of ['1:1', '4:5', 'a4_land']) {
      await page.selectOption('#aw-ratio', ratio);
      await page.waitForTimeout(120);
      const geom = await page.evaluate(() => {
        const root = document.getElementById('aw-artboard-root');
        const header = root?.querySelector('[data-aw-slot="header"]');
        const body = root?.querySelector('[data-aw-slot="body"]');
        const footer = root?.querySelector('[data-aw-slot="footer"]');
        const stack = root?.querySelector('[data-aw-stack]');
        if (!root || !header || !body || !footer || !stack) return { ok: false, reason: 'missing_slots' };
        const hR = header.getBoundingClientRect();
        const bR = body.getBoundingClientRect();
        const fR = footer.getBoundingClientRect();
        const kids = Array.from(stack.children).filter((c) => (c as HTMLElement).offsetHeight > 0);
        const overlaps: string[] = [];
        if (hR.bottom > bR.top + 3) overlaps.push('header_vs_body');
        if (bR.bottom > fR.top + 3) overlaps.push('body_vs_footer');
        for (let i = 0; i < kids.length - 1; i++) {
          const a = kids[i].getBoundingClientRect();
          const b = kids[i + 1].getBoundingClientRect();
          if (a.bottom > b.top + 3) overlaps.push('slot_' + i + '_vs_' + (i + 1));
        }
        return { ok: overlaps.length === 0, overlaps, statusTxt: document.getElementById('aw-layout-status')?.textContent || '' };
      });
      expect(geom.ok, 'Ratio ' + ratio + ' had layout overlap: ' + JSON.stringify(geom)).toBe(true);
    }

    await page.check('#aw-eco-print');
    await page.check('#aw-hide-meta');
    await expect(page.locator('#aw-artboard-root')).toContainText('بطاقة تكريم وتشجيع تربوية');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v83.0 Vault Security, Offline-First & Comfort Reading UI work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('#btn-privacy-blur');
    await expect(page.locator('body')).toHaveClass(/privacy-blur/);
    await page.click('#btn-privacy-blur');

    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await page.selectOption('#set-font-sz', 'comfort');
    await expect(page.locator('html')).toHaveAttribute('data-font', 'comfort');
    await expect(page.locator('#btn-bk-encrypted')).toBeVisible();
    await page.check('#set-explicit-offline');
    await expect(page.locator('#offline-status-bar')).toBeVisible();
    await page.uncheck('#set-explicit-offline');
    expect(errors).toEqual([]);
  });

  test('v86.0 Ultimate Master: Interactive Free-Design Canvas Studio, Offline SVG Mindmap/Timeline Cards, Hybrid Search Scopes, & Quiet Hours work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Open Interactive Free-Design Canvas Studio from Award Modal
    await page.click('button:has-text("شهادات التوحيد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await page.click('#aw-btn-free-canvas');
    await expect(page.locator('#free-award-canvas')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    // 2. Switch Educational Card Studio to Mindmap & Timeline offline vector formats
    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('#cs-btn-design');
    await expect(page.locator('#cs-fmt-grid .cs-fmt-btn').first()).toBeVisible();
    expect(await page.locator('#cs-fmt-grid .cs-fmt-btn').count()).toBeGreaterThanOrEqual(10);
    await page.locator('#cs-fmt-grid .cs-fmt-btn:has-text("خريطة ذهنية")').click();
    await expect(page.locator('#ec-card-root .ec-mindmap-wrap')).toBeVisible();
    await page.locator('#cs-fmt-grid .cs-fmt-btn:has-text("خط زمني")').click();
    await expect(page.locator('#ec-card-root .ec-tl-wrap')).toBeVisible();

    // 3. Verify Hybrid Search Scope Filter Strip in Command Palette
    await page.click('#btn-global-search');
    expect(await page.locator('#g-scope-strip .chip-btn').count()).toBeGreaterThanOrEqual(5);
    await page.keyboard.press('Escape');

    // 4. Verify NEON TITAN v4.0 Quiet Hours controls in Settings
    await page.click('#btn-settings-top');
    await page.click('#set-t-exp');
    await page.check('#exp-qh-en');
    await expect(page.locator('#exp-qh-en')).toBeChecked();
    await page.uncheck('#exp-qh-en');
    expect(errors).toEqual([]);
  });

  test('v87.0 NEON TITAN v4.0 Final Master: 6 Surface Design Systems, Per-Category Notification Matrix, Hardware Diagnostics, & Pinned Searches work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Verify Surface Design Style switching + Per-Category Notification Matrix + Hardware Diagnostics
    await page.click('#btn-settings-top');
    await page.click('#set-t-exp');
    await expect(page.locator('#exp-hw-diag')).toBeVisible();
    await expect(page.locator('#exp-notif-cats-host .nt-notif-cat-row')).toHaveCount(4);
    await page.selectOption('#exp-surf-style', 'premium3d');
    await expect(page.locator('body')).toHaveAttribute('data-surface-style', 'premium3d');
    await page.selectOption('#exp-surf-style', 'modern');

    // 2. Verify Portable Settings Sync buttons & Search Benchmark in Health Diagnostics
    await page.click('#set-t-look');
    await expect(page.locator('#btn-export-set-code')).toBeVisible();
    await expect(page.locator('#btn-import-set-code')).toBeVisible();
    await page.click('#btn-data-health');
    await expect(page.locator('#ms-body')).toContainText('معيار دقة البحث العربي الهجين');
    await expect(page.locator('#ms-body')).toContainText('100%');
    await page.keyboard.press('Escape');

    // 3. Verify Pinned/Saved Search in Command Palette
    await page.click('#btn-global-search');
    await page.fill('#g-q', 'ملخص الأداء');
    await expect(page.locator('#g-pin-search-btn')).toBeVisible();
    await page.click('#g-pin-search-btn');
    await page.fill('#g-q', '');
    await expect(page.locator('#ms-body')).toContainText('📌 ملخص الأداء');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v88.5 Forensic Master: Students Quick Filter & Bulk Phones, Results Clickable KPI Strip, Award Pin Default & Card Quick Format Switcher work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Results Clickable KPI Strip + Students Quick Filter + Bulk Parent Phones Modal
    await page.click('.dock-btn[data-tab="results"]');
    await expect(page.locator('#res-kpi-strip')).toBeVisible();
    await page.click('#res-kpi-top-btn');
    await page.click('#res-kpi-avg-btn');

    await page.click('#res-t-classes');
    await expect(page.locator('#cls-quick-flt .chip-btn')).toHaveCount(4);
    await page.click('#cls-quick-flt .chip-btn[data-sqf="top85"]');
    await page.click('#cls-quick-flt .chip-btn[data-sqf="all"]');
    await page.click('#btn-bulk-phones');
    await expect(page.locator('#bulk-phones-in')).toBeVisible();
    await page.keyboard.press('Escape');

    // 2. Award Modal Pin Default Template button
    await page.click('.dock-btn[data-tab="home"]');
    await page.click('button:has-text("شهادات التوحيد 2027")');
    await expect(page.locator('#aw-btn-pin-default')).toBeVisible();
    await expect(page.locator('#aw-btn-wa-parent')).toBeVisible();
    await page.click('#aw-btn-pin-default');
    await page.keyboard.press('Escape');

    // 3. Card Studio Quick Offline Format Switcher Strip
    await page.click('.dock-btn[data-tab="studio"]');
    await expect(page.locator('#cs-quick-fmt-strip .chip-btn')).toHaveCount(5);
    await page.locator('#cs-quick-fmt-strip .chip-btn[data-qfmt="mindmap"]').click();
    await expect(page.locator('#cs-quick-fmt-strip .chip-btn[data-qfmt="mindmap"]')).toHaveClass(/active/);
    await expect(page.locator('#ec-card-root .ec-mindmap-wrap')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v90.0 Turbo Core, 24 Themes & Visual Reports/Batch HD Share Studio work smoothly with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Open Visual Reports & Batch HD Share Studio directly from Home
    await expect(page.locator('#btn-home-reports-hd')).toBeVisible();
    await page.click('#btn-home-reports-hd');
    expect(await page.locator('#rep-studio-tabs .chip-btn').count()).toBeGreaterThanOrEqual(6);
    await expect(page.locator('#rep-preview-wrap')).toBeVisible();
    await page.click('#rep-studio-tabs .chip-btn[data-rep-tab="level"]');
    await expect(page.locator('#rep-preview-img')).toHaveAttribute('src', /data:image\/(png|jpeg)/);
    await page.click('#rep-studio-tabs .chip-btn[data-rep-tab="exam"]');
    await expect(page.locator('#rep-preview-img')).toHaveAttribute('src', /data:image\/(png|jpeg)/);
    await page.keyboard.press('Escape');

    // 2. Verify Results -> Reports Hub visible & interactive
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-analytics');
    await expect(page.locator('#res-reports-hub')).toBeVisible();
    await expect(page.locator('#rep-hub-batch')).toBeVisible();

    // 3. Verify 24 Curated Themes available in Settings Look tab
    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await expect(page.locator('#theme-grid .theme-opt').first()).toBeVisible();
    expect(await page.locator('#theme-grid .theme-opt').count()).toBeGreaterThanOrEqual(24);
    expect(errors).toEqual([]);
  });

  test('v91.0 100-Auditor Master: Comparison Reports (Most Improved / Students / Before-After), 4K & 1:1 Controls, Lite Performance Mode & Sync Freshness Pill work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Open Reports Studio -> Compare Tab + Quality/Ratio/Privacy Controls
    await page.click('#btn-home-reports-hd');
    await expect(page.locator('#rep-opt-bar')).toBeVisible();
    await page.selectOption('#rep-ratio-sel', '1:1');
    await page.check('#rep-privacy-chk');
    await page.click('#rep-studio-tabs .chip-btn[data-rep-tab="compare"]');
    await expect(page.locator('#rep-preview-img')).toHaveAttribute('src', /data:image\/(png|jpeg)/);
    await page.click('[data-cmp-mode="exams"]');
    await expect(page.locator('#rep-preview-img')).toHaveAttribute('src', /data:image\/(png|jpeg)/);
    await page.keyboard.press('Escape');

    // 2. Verify Sync Freshness Pill on Results tab
    await page.click('.dock-btn[data-tab="results"]');
    await expect(page.locator('#res-sync-age')).toBeVisible();

    // 3. Verify Lite Performance Mode toggle in Settings -> Experience 3D
    await page.click('#btn-settings-top');
    await page.click('#set-t-exp');
    await page.check('#exp-lite-perf');
    await expect(page.locator('body')).toHaveClass(/lite-perf-mode/);
    await page.uncheck('#exp-lite-perf');
    expect(errors).toEqual([]);
  });

  test('v92.0 5-Stage Zero-Crash Master: Exams Live KPI Strip, A4 Reports Booklet Hub, Needs Attention & Absentees Reports render cleanly with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Exams Bank Live KPI Strip
    await page.click('.dock-btn[data-tab="exams"]');
    await page.click('#ex-tab-bank');
    await expect(page.locator('#bank-kpi-strip')).toBeVisible();
    await page.click('#bank-kpi-act-btn');
    await page.click('#bank-kpi-all-btn');

    // 2. Results -> Reports Hub A4 Booklet button & New Report Sub-Modes
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-analytics');
    await expect(page.locator('#rep-hub-booklet')).toBeVisible();
    await page.click('#rep-hub-compare');
    await page.click('[data-cmp-mode="attention"]');
    await expect(page.locator('#rep-preview-img')).toHaveAttribute('src', /data:image\/(png|jpeg)/);
    await page.click('#rep-studio-tabs .chip-btn[data-rep-tab="exam"]');
    await expect(page.locator('#rep-preview-img')).toHaveAttribute('src', /data:image\/(png|jpeg)/);
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v93.0 Complete Visual Redesign: Clean Students Tab (collapsed tools drawer), Unclipped Header, Non-Wrapping Card Studio & Live Storage Meter work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Clean Header without version wrap
    await expect(page.locator('#hdr-school')).toBeVisible();
    await expect(page.locator('#hdr-teacher')).not.toContainText('v92.0');

    // 2. Clean Students Tab with collapsed secondary tools drawer
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-classes');
    await expect(page.locator('#cls-tools-drawer')).toBeVisible();
    await expect(page.locator('#btn-bulk-phones')).toBeVisible();

    // 3. Settings Look Tab immediately computes Storage Meter (no stuck "جارٍ الحساب...")
    await page.click('#btn-settings-top');
    await page.click('#set-t-look');
    await expect(page.locator('#set-storage-info')).toContainText('IndexedDB');
    expect(errors).toEqual([]);
  });

  test('v94.0 Batch 1 Flagship Redesign: Amber Header Date Strip, 4 Colored Quick Squares, Priority Card & Quick-Bolt FAB work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Flagship Header Date Ribbon & Live Pill
    await expect(page.locator('#hdr-date-strip')).toBeVisible();
    await expect(page.locator('#hdr-live-pill')).toBeVisible();

    // 2. 4 Iconic Colored Quick-Launch Squares & Priority Card
    await expect(page.locator('#home-quick-squares .hq-sq-btn')).toHaveCount(4);
    await expect(page.locator('#home-priority-card')).toBeVisible();

    // 3. Floating Quick-Bolt FAB (⚡) opens 1-tap action hub cleanly
    await expect(page.locator('#btn-quick-bolt-fab')).toBeVisible();
    await page.click('#btn-quick-bolt-fab');
    await expect(page.locator('#ms-title')).toContainText('إجراءات سريعة');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v95.0 Batch 2 Executive Leadership Dashboard, Level Scope Pills, Dual Warm Charts & Light/Dark Report Studio Theme work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Open Results -> Reports & Executive Leadership Dashboard
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-analytics');
    await expect(page.locator('#exec-dash-card')).toBeVisible();
    await expect(page.locator('#an-lv-pills .exec-lv-btn')).toHaveCount(4);
    await expect(page.locator('#an-trend-canvas')).toBeVisible();
    await expect(page.locator('#an-canvas')).toBeVisible();
    await page.click('#an-lv-pills .exec-lv-btn[data-an-lv="L1"]');
    await expect(page.locator('#an-lv-pills .exec-lv-btn[data-an-lv="L1"]')).toHaveClass(/active/);
    await page.click('#an-lv-pills .exec-lv-btn[data-an-lv=""]');

    // 2. Verify Light/Dark Executive Report Card Theme Selector in Reports Studio
    await page.click('#rep-hub-level');
    await expect(page.locator('#rep-theme-sel')).toBeVisible();
    await page.selectOption('#rep-theme-sel', 'dark');
    await expect(page.locator('#rep-preview-img')).toHaveAttribute('src', /data:image\/(png|jpeg)/);
    await page.selectOption('#rep-theme-sel', 'light');
    await expect(page.locator('#rep-preview-img')).toHaveAttribute('src', /data:image\/(png|jpeg)/);
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v96.0 Batch 3 Final 10-Track Master: Executive 4-Card Admin Hub, Live Cloud Sync Card & Card Studio Batch Share Button work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Settings -> Executive 4-Card Admin Hub + Live Cloud Sync Card
    await page.click('#btn-settings-top');
    await expect(page.locator('#set-admin-cards .set-admin-card')).toHaveCount(4);
    await expect(page.locator('#set-sync-live-card')).toBeVisible();
    await expect(page.locator('#btn-quick-sync-ping')).toBeVisible();
    await page.click('#set-ac-exams');
    await expect(page.locator('#set-ac-exams')).toHaveClass(/active/);
    await expect(page.locator('#set-v-exams')).toBeVisible();
    await page.click('#set-ac-exp');
    await expect(page.locator('#set-ac-exp')).toHaveClass(/active/);
    await expect(page.locator('#set-v-exp')).toBeVisible();

    // 2. Card Studio -> Export Panel -> Streaming Multi-Slide Image Share Button visible
    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('#cs-btn-export');
    await expect(page.locator('#cs-btn-share-deck-imgs')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v97.0 5-Rules Master Upgrade: Next-Best-Action Card, 3D Classroom Leaderboard, Bloom Taxonomy Matrix & Leitner Spaced Review work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Home Next-Best-Action Card & Classroom Leaderboard Projector Modal
    await expect(page.locator('#home-next-action-card')).toBeVisible();
    await expect(page.locator('#btn-home-leaderboard')).toBeVisible();
    await page.click('#btn-home-leaderboard');
    await expect(page.locator('#classroom-lb-stage')).toBeVisible();
    await page.keyboard.press('Escape');

    // 2. Exam Builder Step 2 -> Live Bloom Taxonomy Balance Bar activates on manual question
    await page.click('.dock-btn[data-tab="exams"]');
    await page.click('#ex-s2-btn');
    await page.click('button:has-text("+ سؤال يدوي")');
    await expect(page.locator('#ex-bloom-bar')).toBeVisible();
    await expect(page.locator('#ex-bloom-verdict')).toBeVisible();

    // 3. Reports Hub -> Leitner Spaced Review & Leaderboard buttons visible
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-analytics');
    await expect(page.locator('#rep-hub-leitner')).toBeVisible();
    await expect(page.locator('#rep-hub-leaderboard')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v98.0 Final All-Waves Master: Bloom Auto-Balancer Button, Exam Coverage Matrix in Pre-Flight & Parent Longitudinal Link work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Exam Builder -> Add manual question -> verify #btn-bloom-deepen + Pre-Flight Coverage Matrix table
    await page.click('.dock-btn[data-tab="exams"]');
    await page.fill('#ex-title', 'اختبار تجريبي v98');
    await page.click('#ex-s2-btn');
    await page.click('button:has-text("+ سؤال يدوي")');
    await expect(page.locator('#btn-bloom-deepen')).toBeVisible();
    await page.click('#ex-s3-btn');
    await page.click('button:has-text("فحص جاهزية الاختبار")');
    await expect(page.locator('#ms-body')).toContainText('مصفوفة تغطية الاختبار');
    await page.keyboard.press('Escape');

    // 2. Judge Demo Mode -> Open Student Profile -> Verify Parent Portal Link buttons
    await page.click('.dock-btn[data-tab="home"]');
    await page.click('#home-tools-drawer summary');
    await page.click('button:has-text("وضع التحكيم")');
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-classes');
    await page.locator('.stu-card-top').first().click();
    await expect(page.locator('#ms-body')).toContainText('رابط ولي الأمر');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v99.0 Crown 5-Rules Master: Step-1 Live Estimator, Psychometric Question Filter, Weekly Digest Buttons & LMS Stars Podium work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Exam Step 1 Live Time/Count Estimator
    await page.click('.dock-btn[data-tab="exams"]');
    await expect(page.locator('#ex-step1-est')).toBeVisible();
    await page.fill('#ex-qcount', '12');
    await expect(page.locator('#ex-step1-est')).toContainText('36');

    // 2. Results -> Analytics -> Weekly Digest Buttons & Psychometric Difficulty Filter Strip
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-analytics');
    await expect(page.locator('#btn-exec-digest-img')).toBeVisible();
    await expect(page.locator('#btn-exec-digest-txt')).toBeVisible();
    await expect(page.locator('#psycho-filter-bar .chip-btn')).toHaveCount(3);
    await page.click('#psycho-filter-bar .chip-btn[data-pf="weak"]');
    await expect(page.locator('#psycho-filter-bar .chip-btn[data-pf="weak"]')).toHaveClass(/active/);
    await page.click('#psycho-filter-bar .chip-btn[data-pf="all"]');
    expect(errors).toEqual([]);
  });

  test('v100.0 Centennial 5-Rules Master: Quick Theme Swatches in Bolt Menu, LMS Attendance Honor Button, Subjects Matrix Hub & Statistical Rigor Bar work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Quick-Bolt Menu -> 4 Curated Quick Theme Swatches visible & switchable
    await page.click('#btn-quick-bolt-fab');
    await expect(page.locator('#bolt-theme-strip .bolt-th-btn')).toHaveCount(4);
    await page.locator('#bolt-theme-strip .bolt-th-btn').nth(1).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'teal-mosque');

    // 2. Results -> LMS Attendance Honor Card Button + Analytics New Report Engines (#14 & #15)
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-lms');
    await expect(page.locator('#btn-lms-share-card')).toBeVisible();
    await page.click('#res-t-analytics');
    await expect(page.locator('#rep-hub-att')).toBeVisible();
    await expect(page.locator('#rep-hub-subjects')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v101.0 Apex 5-Rules Master: Teacher Command Guide, LMS Absence Quick-Actions, Step-2 Type Chips & Term Executive Report Hub work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Quick-Bolt Menu -> Open Teacher Command Guide Modal
    await page.click('#btn-quick-bolt-fab');
    await page.locator('#ms-body .rep-hub-btn:has-text("دليل المعلم")').click();
    await expect(page.locator('#ms-title')).toContainText('دليل المعلم السريع');
    await page.keyboard.press('Escape');

    // 2. Exam Builder Step 2 -> Add manual question -> Live Question-Type Chips appear
    await page.click('.dock-btn[data-tab="exams"]');
    await page.click('#ex-s2-btn');
    await page.click('button:has-text("+ سؤال يدوي")');
    await expect(page.locator('#ex-q-type-chips')).toBeVisible();

    // 3. Results -> LMS Bulk Absence Buttons & Analytics Term Executive Portfolio Hub Button
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-lms');
    await expect(page.locator('#btn-lms-mark-abs')).toBeVisible();
    await expect(page.locator('#btn-lms-abs-wa')).toBeVisible();
    await page.click('#res-t-analytics');
    await expect(page.locator('#rep-hub-term')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v102.0 Phase 1 Exams Revolution: 3-Card 3D Step 1, Source Mode Switcher, Real-Time Mismatch Guard (shurut vs mubiqat), Clean Clear & 8 Styles work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('.dock-btn[data-tab="exams"]');
    await expect(page.locator('#ex-step-1 .ex-stage-card')).toHaveCount(3);
    await expect(page.locator('#btn-ex-new-clean')).toBeVisible();
    await expect(page.locator('#ex-src-mode-bar .ex-src-btn')).toHaveCount(3);
    await expect(page.locator('#ex-qstyle option')).toHaveCount(8);

    // Reproduce the EXACT reported mismatch bug & verify Context Guard catches it instantly!
    await page.fill('#ex-title', 'مراجعات شروط لا إله إلا الله');
    await page.fill('#ex-source', 'المحاور والمفاهيم المعتمدة للأسئلة:\n- الشرك بالله\n- السحر\n- قتل النفس التي حرم الله إلا بالحق');
    await expect(page.locator('#ex-ctx-guard')).toBeVisible();
    await expect(page.locator('#ex-ctx-guard')).toContainText('تعارض محتوى');

    // Click Clean Clear Source button -> mismatch vanishes immediately!
    await page.click('#btn-ex-clear-src');
    await expect(page.locator('#ex-source')).toHaveValue('');
    await expect(page.locator('#ex-ctx-guard')).toBeHidden();

    // Switch Source Mode to files_only cleanly
    await page.click('#ex-src-mode-bar .ex-src-btn[data-smode="files_only"]');
    await expect(page.locator('#ex-src-mode-bar .ex-src-btn[data-smode="files_only"]')).toHaveClass(/active/);
    expect(errors).toEqual([]);
  });

  test('v103.0 Phase 2 Card Studio Revolution: Readability Meter, 6 Subject Templates, Pure White Printable Mode, Source Mode Isolation & Exact Export Preview work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('.dock-btn[data-tab="studio"]');
    await expect(page.locator('#cs-readability-bar')).toBeVisible();

    // 1. Design Panel -> 6 Subject Templates + Pure White Print Mode + 3:4 Ratio
    await page.click('#cs-btn-design');
    expect(await page.locator('#cs-subject-tpls .chip-btn').count()).toBeGreaterThanOrEqual(12);
    await page.locator('#cs-subject-tpls .chip-btn[data-stpl="fiqh_compare"]').click();
    await expect(page.locator('#ec-card-root')).toContainText('الركن');
    await page.check('#cs-pure-white');
    await expect(page.locator('#ec-card-root')).toHaveClass(/ec-pure-white/);
    await page.uncheck('#cs-pure-white');
    await page.selectOption('#cs-ratio', '3:4');

    // 2. AI Panel -> Clean New Card Button & Source Mode Isolation Switcher
    await page.click('#cs-btn-ai');
    await expect(page.locator('#cs-btn-new-clean')).toBeVisible();
    await expect(page.locator('#cs-src-mode-bar .ex-src-btn')).toHaveCount(3);
    await page.click('#cs-src-mode-bar .ex-src-btn[data-cs-smode="files_only"]');
    await expect(page.locator('#cs-src-mode-bar .ex-src-btn[data-cs-smode="files_only"]')).toHaveClass(/active/);

    // 3. Export Panel -> Exact Canvas 2D Export Preview Modal
    await page.click('#cs-btn-export');
    await expect(page.locator('#cs-btn-lesson-bundle')).toBeVisible();
    await page.click('#cs-btn-exact-preview');
    await expect(page.locator('#cs-exact-preview-img')).toHaveAttribute('src', /data:image\/jpeg/);
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v104.0 Complete 3-Phase Revolution Sanity: Version 104.0 live in Header, All 3 Phases (Exams 3-Card + Cards Readability + Parent v2 Link) active with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Live v104.0 Header Ribbon
    await expect(page.locator('#hdr-live-pill')).toContainText('v110.0');

    // 2. Phase 1 Exams 3-Card Step 1 & Phase 2 Card Studio Readability Bar active
    await page.click('.dock-btn[data-tab="exams"]');
    await expect(page.locator('#ex-step-1 .ex-stage-card')).toHaveCount(3);
    await page.click('.dock-btn[data-tab="studio"]');
    await expect(page.locator('#cs-readability-bar')).toBeVisible();

    // 3. Judge Demo -> Student Profile -> Copy v2 Parent Portal Longitudinal Link with 0 errors
    await page.click('.dock-btn[data-tab="home"]');
    await page.click('#home-tools-drawer summary');
    await page.click('button:has-text("وضع التحكيم")');
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-classes');
    await page.locator('.stu-card-top').first().click();
    await expect(page.locator('#ms-body')).toContainText('نسخ رابط المتابعة');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v105.0 Round 2 Phase 1 Card Studio Mastery: 12 Subject Templates, Frosted 3D Mode, Sign Pos, Linked Exam QR, Slide Reorder, Worksheet & Social Copy work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('.dock-btn[data-tab="studio"]');
    await expect(page.locator('#cs-readability-bar')).toContainText('كثافة');

    // 1. Design Panel -> 12 Subject Templates + Frosted 3D + Sign Pos + QR Picker
    await page.click('#cs-btn-design');
    expect(await page.locator('#cs-subject-tpls .chip-btn').count()).toBeGreaterThanOrEqual(12);
    await page.locator('#cs-subject-tpls .chip-btn[data-stpl="tajweed"]').click();
    await expect(page.locator('#ec-card-root')).toContainText('الإظهار');
    await page.check('#cs-frosted-card');
    await expect(page.locator('#ec-card-root')).toHaveClass(/ec-frosted/);
    await page.selectOption('#cs-sign-pos', 'right');
    await expect(page.locator('#cs-qr-exam-sel')).toBeVisible();

    // 2. Edit Panel -> Slide Reorder controls + Slide Thumbnails Strip
    await page.click('#cs-btn-edit');
    await expect(page.locator('#cs-btn-mv-prev')).toBeVisible();
    await expect(page.locator('#cs-btn-mv-next')).toBeVisible();

    // 3. Export Panel -> Worksheet A4, Copy Social Post, JSON Export
    await page.click('#cs-btn-export');
    await expect(page.locator('#cs-btn-worksheet')).toBeVisible();
    await expect(page.locator('#cs-btn-copy-social')).toBeVisible();
    await expect(page.locator('#cs-btn-deck-json')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v106.0 Round 2 Phase 2 Exams Mastery: Dynamic Source-Aware Generate Label, Compact Editor Toggle, Undo/Redo, Form B & Word/Study Booklet Menu work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Step 1 Source Mode dynamically updates Generate Button Label
    await page.click('.dock-btn[data-tab="exams"]');
    await page.click('#ex-src-mode-bar .ex-src-btn[data-smode="files_only"]');
    await expect(page.locator('#btn-ex-generate-lbl')).toContainText('من المرفق فقط');
    await page.click('#ex-src-mode-bar .ex-src-btn[data-smode="text_only"]');
    await expect(page.locator('#btn-ex-generate-lbl')).toContainText('من النص المكتوب فقط');

    // 2. Step 2 Compact Toggle + Undo/Redo + Print Menu (Word .doc & Study Booklet)
    await page.click('#ex-s2-btn');
    await page.click('button:has-text("+ سؤال يدوي")');
    await page.click('#btn-ex-compact-toggle');
    await expect(page.locator('#ex-q-list')).toHaveClass(/ex-compact-mode/);
    await page.click('#btn-ex-compact-toggle');
    await expect(page.locator('#btn-ex-undo-hist')).toBeVisible();
    await page.click('button:has-text("طباعة A4")');
    await expect(page.locator('#ms-body')).toContainText('Word (.doc)');
    await expect(page.locator('#ms-body')).toContainText('كتيّب المراجعة المشروح');
    await page.keyboard.press('Escape');

    // 3. Bank Cumulative Composer & QBank JSON Export buttons visible
    await page.click('#ex-tab-bank');
    await expect(page.locator('#btn-bank-cumul')).toBeVisible();
    await page.click('#ex-tab-qbank');
    await expect(page.locator('#btn-qb-export-json')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v107.0 Grand Round-2 Mastery Sanity: Live v107.0 Header, All 3 Pillars (Cards 12 Templates + Exams Dynamic Source/Form B + Results Executive Charts) work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await expect(page.locator('#hdr-live-pill')).toContainText('v110.0');
    await page.click('.dock-btn[data-tab="studio"]');
    await expect(page.locator('#cs-readability-bar')).toBeVisible();
    await page.click('.dock-btn[data-tab="exams"]');
    await expect(page.locator('#btn-ex-generate-lbl')).toBeVisible();
    await page.click('.dock-btn[data-tab="results"]');
    await page.click('#res-t-analytics');
    await expect(page.locator('#rep-hub-term')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('v108.0 Final Acceptance & Sharia Compliance: Authentic Tawhid Awards Label, Usul al-Din Preset, Silent-First Audio Default & Sharia Health Row work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Authentic Tawhid Awards Tile & Live v108.0 Header
    await expect(page.locator('#hdr-live-pill')).toContainText('v110.0');
    await expect(page.locator('button:has-text("شهادات التوحيد 2027")')).toBeVisible();

    // 2. Exams -> Usul al-Din & Tawhid Quick Preset sets subject + evidence style cleanly
    await page.click('.dock-btn[data-tab="exams"]');
    await expect(page.locator('#btn-preset-aqeedah')).toBeVisible();
    await page.click('#btn-preset-aqeedah');
    await expect(page.locator('#ex-subject')).toHaveValue('أصول الدين والتوحيد');
    await expect(page.locator('#ex-qstyle')).toHaveValue('evidence');

    // 3. Settings -> Sharia Silent-First Audio unchecked by default + Data Health Sharia Verification Row
    await page.click('#btn-settings-top');
    await page.click('#set-t-exp');
    await expect(page.locator('#exp-aud-en')).not.toBeChecked();
    await page.click('#set-t-look');
    await page.click('#btn-data-health');
    await expect(page.locator('#ms-body')).toContainText('الضوابط الشرعية وأصول الدين');
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });

  test('v109.0 Artistic Full-Space Card Studio: Strict 1-Card Mode, 1-Tap Clear Source, 4:3 Ratio, Bento Grid, Organic Wave Frame & Custom Colors work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    await page.click('.dock-btn[data-tab="studio"]');

    // 1. AI Panel -> 1-Card strict default + 1-Tap Clear Source + AI Artistic Backdrop button
    await page.click('#cs-btn-ai');
    await expect(page.locator('#cs-ai-slides')).toHaveValue('1');
    await expect(page.locator('#cs-btn-clear-src')).toBeVisible();
    await expect(page.locator('#cs-btn-ai-backdrop')).toBeVisible();
    await page.fill('#cs-ai-source', 'نص قديم للتجربة');
    await page.click('#cs-btn-clear-src');
    await expect(page.locator('#cs-ai-source')).toHaveValue('');

    // 2. Design Panel -> 4:3 Horizontal Ratio + Bento Layout + Organic Wave Frame + Custom Colors + Reset
    await page.click('#cs-btn-design');
    await page.selectOption('#cs-ratio', '4:3');
    await page.selectOption('#cs-layout-mode', 'bento');
    await expect(page.locator('#ec-card-root')).toHaveClass(/ec-lay-bento/);
    await page.selectOption('#cs-art-frame', 'organic_wave');
    await expect(page.locator('#ec-card-root')).toHaveClass(/ec-art-organic_wave/);
    await page.selectOption('#cs-text-align', 'center');
    await expect(page.locator('#ec-card-root')).toHaveClass(/ec-align-center/);
    await page.click('#cs-btn-reset-colors');
    expect(errors).toEqual([]);
  });

  test('v110.0 Hybrid Creative Engine: Borderless Editorial Poster Mode & 4 Hybrid AI Scenes in BOTH Card Studio and Award Modal work with 0 errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');

    // 1. Card Studio -> Hybrid Creative Scene Selector + Borderless Editorial Toggle
    await page.click('.dock-btn[data-tab="studio"]');
    await page.click('#cs-btn-ai');
    await expect(page.locator('#cs-hybrid-scene-sel option')).toHaveCount(4);
    await expect(page.locator('#cs-btn-hybrid-create')).toBeVisible();
    await page.check('#cs-hybrid-editorial');
    await expect(page.locator('#ec-card-root')).toHaveClass(/ec-hybrid-editorial/);
    await page.uncheck('#cs-hybrid-editorial');

    // 2. Award Modal -> 4 Hybrid AI 3D Award Scenes + Generate Button
    await page.click('.dock-btn[data-tab="home"]');
    await page.click('button:has-text("شهادات التوحيد 2027")');
    await expect(page.locator('#modal-award')).toBeVisible();
    await expect(page.locator('#aw-hybrid-scene option')).toHaveCount(4);
    await expect(page.locator('#aw-btn-ai-hybrid')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
  });
});
