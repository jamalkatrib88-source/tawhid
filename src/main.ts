import './styles/tokens.css';
import './styles/layout.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/cairo/900.css';
import '@fontsource/amiri/700.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import './styles/components.css';
import './styles/artboard.css';
import './cards/cards.css';
import './awards/honor.css';

import {
  appState, AWARD_ARCHS, type AwardArchCat, DEFAULTS, getExperienceSettings, LEVEL_META, LEVEL_NAMING_PRESETS, getActiveLevelMeta, getPreferredExportQuality, resolveExportPixelRatio, resolveGradeLabel, THEMES, $, esc, normAr, debounce,
  hydrateAllFromIDB, loadAllLocal, saveAttendanceOnly, saveExamsCache, saveLevelOverridesOnly, saveModelsOnly, saveQBankOnly, saveQueueOnly, saveResultsCache, saveRostersOnly, saveSettingsOnly, saveStudentProfilesOnly, saveWaDispatchedOnly
} from './core/state';
import { getStorageUsageSummary, loadCollectionWithMigration, persistCollectionAsync, purgeExpiredAiCache } from './core/storage-idb';
import { formatErrorReportText, getRecentErrors, installGlobalErrorLogger, recordAppError } from './core/error-log';
import { clearAllAiDocCache } from './ai/doc-cache';
import { askConfirm, askConfirmAsync, askPrompt } from './ui/dialogs';
import { cleanWhatsAppPhone, openCustomWhatsAppReportModal, openWhatsAppDispatchQueue, shareParentReport, shareParentVisualReport, shareStudentMistakesCard } from './analytics/parent-report';
import { openCsvImportModal } from './exams/csv-importer';
import { exportVectorAwardPrintPdf } from './studio/vector-pdf-exporter';
import {
  csvSafeCell, hashPin, verifyPinHash, sanitizeMediaUrl, buildQrMatrix, buildPdfUint8FromJpegPages, buildZipUint8, dataUrlToUint8, uint8ToBase64Chunked, utf8ToBase64
} from './core/crypto-qr';
import { idbDelete, idbGet, idbPut, isIDBReady } from './core/idb';
import { cloudPost, fetchTimeout, flushOfflineQueue, isValidScriptUrl, parseJsonSafe, pingCloudLatency } from './core/cloud-adapter';
import {
  acquireScreenWakeLock, bindAndroidBackButton, copyText, exitAndroidApp, installKeyboardViewportGuard, releaseScreenWakeLock, haptic, setBusy, shareBase64File,
  sharePlainText, showAlert, syncStatusBar, toast, triggerBlobDownload
, registerToastFeedbackHook } from './core/native-bridge';
import { callGeminiSmart, cleanApiKey, hydrateDeadModels } from './ai/gemini-engine';
import { adaptLevelQuestions, auditQuestionsQuality, batchDiacritizeQuestions, estimateIdealExamMinutes, extractLessonConceptMap, balanceAndShuffleMcqList, generateGroundedExam, normalizeQuestion, transformSingleQuestion } from './ai/exam-generator';
import { roundRect } from './studio/renderer';
import { clearSavedSignature, clearSignaturePad, initSignaturePad, saveSignatureFromPad } from './awards/signature-pad';
import { captureOpticalCertificate, disconnectCertObserver, mountLiveCertificate } from './awards/optical-certificate';
import {
  aiAutoDesignHonorCardWithAI, auditExamAwardCardQuality,
  AWARD_DESIGNS_100, AWARD_DESIGN_FAMILIES, AWARD_DIRECTIONS_20, AWARD_FULL_ART_STYLES_10, AWARD_MASCOTS_16, AWARD_TPL20_CATS, buildFullArtAwardPrompt, generateFullArtAwardPosterAI, type AwardTpl20Cat,
  buildExamCardContext, generateAwardMascotWithAI, generateAwardPraiseWithAI,
  getActiveAwardThresholds, listHonorFavorites, listStudentAchievementLog,
  saveAwardToAchievementLog, saveHonorFavorites,
  smartMatchAwardCombo, smartSelectExamCard, validateBatchExamResultsForAwards,
  type AwardDesignFamily, type AwardMascotId,
  type HonorAiArtStyle, type HonorAiTone, type HonorFavoriteCombo,
  type HonorSignMode, type HonorVisibilityFlags
, listAwardPersonalTemplates, runStructuredAwardOrchestration, saveAwardPersonalTemplate } from './awards/award-studio-100';
import { CARD_PALETTES_100, CARD_PALETTE_CATS, getCardPaletteById, type CardPaletteCat } from './cards/card-palettes-100';

import { toggleTeacherVoiceRecording, uploadQuestionImageToDrive } from './exams/media-uploader';
import { exportGradebookSheet, exportPrintablePaperExam, type ExamPaperStyle } from './exams/paper-exporter';
import { buildSkillsHeatmap, computePsychometrics, describePsychometricForTeacher, detectAtRiskStudents, detectCollusionPairs } from './analytics/psychometrics';
import { buildCumulativeDirectory, buildLevelPromotionSuggestions, computeLevelComparisonStats, detectNearDuplicateStudents, exportCumulativeGradebookImage, exportCumulativeGradebookPdf, exportStudentTranscriptImage } from './analytics/student-directory';
import { dimsForRatio } from './studio/layout-engine';
import { exportAttendanceCsvFile, getOrCreateAttendance, getStudentAttendanceStatus, recordMeritPoint, setStudentAttendanceStatus, shareAttendanceReportWhatsApp, type AttendanceStatus } from './lms/attendance';
import { buildShellMarkup } from './ui/shell-markup';
import {
  addCardItem, addCardSlide, applySmartCardMatch, buildCardInstantOffline, clearCardHeroImage, clearSelectedSegments, deleteCardSlide,
  downloadCardDeckZip, downloadCardPng, duplicateCardSlide, exportCardStudioBackupData, exportCardVectorPdf, extractCardFileOutline,
  filterCardPaletteCat, filterCardStyleFamily, flushCardDraftNow, generateCardHeroAI, generateCardsFromAI, generateScopedCardsFromStudio, getCardFilesRef,
  initCardStudio, loadCardDemoPreset, loadReviewDeckFromQuestions, moveCardSlide, onCardDesignChange, onCardFieldEdit,
  openCardGalleryModal, randomizeCardStyleAndColor, refreshScopePreviewUI, renderCardStudioUI, restoreCardStudioBackupData,
  rewriteActiveCardAI, saveCurrentCardDeck, searchCardPalettes, searchCardStyles, setCardFiles, setCardHeroImageDataUrl,
  shareCardDeckPdf, shareCardPng, stepCardSlide, toggleCardPanel, toggleCurrentCardFavorite, undoCardEdit, updateCardScopeField
, downloadCardJpeg, exportCardPrintPdf, getConvertedQuizFromCardDeck, onCardContentKindChange, onCardDifficultyChange, redoCardEdit, runCardDeckQualityAudit, toggleCardStageZoom , copyCardDesignStyle, openCreativeDirectorBriefModal, openDeckVersionsModal, openDesignVariationsModal, pasteCardDesignStyle, resetCardOverrides, runCardAiDesignAction, saveCurrentAsBrandIdentity, saveDeckVersionSnapshot, setHybridCreationMode, updateCardOverride , applyStudyDirectionById, openFlashcardStudyModeModal, studioStartFrom , applyEduTemplate20, filterEduTpl20Cat , copyFullArtPromptForGemini, downloadFullArtPosterPng, extractFullArtPointsFromFiles, generateFullArtPosterNow, getFullArtQuizPayload, importFullArtPosterFromPhone, initFullArtPosterStudio, onFullArtFieldChange, openFullArtGalleryModal, renderFullArtStudioUI, saveFullArtPosterToGallery, selectFullArtEduStyle, setFullArtSourceFiles, shareFullArtPosterPng , applyEnterpriseTemplate, exportEnterprisePdf, exportEnterprisePng, exportEnterpriseProjectJson, extractToEnterpriseFlashcardAI, filterEnterpriseTemplates, getEnterpriseFlashcardQuizPayload, importEnterpriseProjectJson, initEnterpriseStudio, loadStudentIntoEnterpriseStudio, mutateEnterpriseLayer, onEnterpriseContentInput, onEnterpriseDesignControl, onEnterpriseImageUpload, openEnterpriseBatchModal, openEnterpriseProjectsModal, openEnterpriseTemplateZoomPreview, pickEnterpriseLocalPraise, printEnterpriseCardSheet, redoEnterpriseStudio, renderEnterpriseStudioUI, resetEnterpriseDesignOnly, saveEnterpriseProject, selectEnterpriseLayer, setEnterpriseStudioMode, setEnterpriseStudioTab, toggleEnterpriseFlashcardFlip, toggleEnterpriseFlashcardHint, toggleEnterpriseTemplateFav, toggleEnterpriseUiComplexity, undoEnterpriseStudio, updateEnterpriseImageControl } from './cards/card-studio';
import {
  getLastSyncLabel, getOfflineStatusSnapshot, recordLastSuccessfulSync,
  registerTeacherServiceWorker, triggerPendingSyncNow, updateOfflineStatusUI
} from './core/offline-manager';
import {
  applyValidatedBackupRestore, buildVerifiedBackupPayload, downloadVerifiedBackupFile,
  listLocalBackupSnapshots, maybeRunAutoBackupSnapshot, saveLocalBackupSnapshot,
  validateBackupObject, type AutoBackupFreq, type BackupScopeMode
} from './core/backup-vault';
import { runDataIntegrityHealthAudit } from './core/integrity-health';
import {
  applyExperienceDesignAndMotion,
  cancelQuickReminder,
  clearCustomAlertAudio,
  clearNotificationInbox,
  deleteCustomThemePreset,
  dispatchSmartNotification,
  duplicateCustomThemePreset,
  getActiveReminderLabel,
  getSystemNotificationPermissionStatus,
  getVibrationCapabilities,
  hydrateCustomAlertAudio,
  importCustomAlertAudioFile,
  importCustomAppIconFile,
  listNotificationInbox,
  moveWidgetOrder,
  playAppSound,
  renameCustomThemePreset,
  renderHomeLiveWidgets,
  requestSystemNotificationPermission,
  resetExperienceDefaults,
  saveCustomThemePreset,
  scheduleQuickReminder,
  suspendAudioEngineForBackground,
  triggerHapticPattern,
  trySwitchNativeLauncherIcon
} from './core/experience-engine';
import type { Depth3dLevel, MotionSpeedId, MotionStyleId, SoundTonePack, SurfaceStyleId, VibrationPatternId, WidgetCardId, WidgetStyleMode } from './core/types';

import { openHybridResearchCenterModal } from './search/research-ui';


import { bindKeyboardShortcuts, openClassroomProjector, openCommandPalette, openOnboardingWizard, renderHomeSkeleton, setTopProgress } from './ui/modals';
import { exportAnimatedStoryReel } from './studio/reel-exporter';
import type { AwardArchId, ExamRecord, LevelId, StudentResult, UploadedFile } from './core/types';

function makeBtn(label: string, cls: string, fn: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn ' + cls; b.textContent = label; b.onclick = fn;
  return b;
}



function buildExamLink(id: string): string {
  let base = String(appState.settings.portalUrl || DEFAULTS.portalUrl).trim();
  if (!base.endsWith('/')) base += '/';
  return base + '?id=' + encodeURIComponent(id);
}

function buildInviteMsg(ex: ExamRecord): string {
  const url = buildExamLink(ex.examId);
  return '*' + appState.settings.schoolName + '*\nاختبار تفاعلي: *' + ex.title + '*\nالمدة: ' + (ex.durationMin || 15) + ' دقيقة' +
    (ex.isMultiLevel ? '\nالمستويات: ' + getActiveLevelMeta().map((m) => m.label).join(' | ') : '') +
    '\n\nرابط الدخول المباشر:\n' + url + '\n\nإشراف: ' + appState.settings.signature;
}


let lastDeletedQuestion: { q: ReturnType<typeof normalizeQuestion>; idx: number; level: LevelId | null } | null = null;
let resultsVisibleLimit = 60;

function flushExamDraftNow(): void {
  persistCollectionAsync('examDraft', 'tawhid_exam_draft_v4', {
    isMultiLevel: appState.isMultiLevel,
    draftQuestions: appState.draftQuestions,
    draftLevels: appState.draftLevels,
    title: $<HTMLInputElement>('ex-title')?.value || '',
    subject: $<HTMLInputElement>('ex-subject')?.value || '',
    grade: $<HTMLInputElement>('ex-grade')?.value || '',
    source: $<HTMLTextAreaElement>('ex-source')?.value || ''
  });
}
const saveExamDraftLocal = debounce(flushExamDraftNow, 700);

async function loadExamDraftLocal(): Promise<void> {
  try {
    const idbDraft = await loadCollectionWithMigration<Record<string, unknown> | null>('examDraft', 'tawhid_exam_draft_v4', null);
    if (idbDraft && typeof idbDraft === 'object') {
      if (Array.isArray(idbDraft.draftQuestions)) appState.draftQuestions = idbDraft.draftQuestions as typeof appState.draftQuestions;
      if (idbDraft.draftLevels && typeof idbDraft.draftLevels === 'object') appState.draftLevels = idbDraft.draftLevels as typeof appState.draftLevels;
      if (typeof idbDraft.isMultiLevel === 'boolean') appState.isMultiLevel = idbDraft.isMultiLevel;
      const setV = (id: string, v: unknown) => { const el = $<HTMLInputElement>(id); if (el && typeof v === 'string' && v) el.value = v; };
      setV('ex-title', idbDraft.title); setV('ex-subject', idbDraft.subject); setV('ex-grade', idbDraft.grade); setV('ex-source', idbDraft.source);
      return;
    }
  } catch (err) { recordAppError('examDraft.load', err); }
  try {
    const d = JSON.parse(localStorage.getItem('tawhid_exam_draft_v4') || 'null');
    if (!d || typeof d !== 'object') return;
    if (Array.isArray(d.draftQuestions)) appState.draftQuestions = d.draftQuestions;
    if (d.draftLevels && typeof d.draftLevels === 'object') {
      appState.draftLevels = {
        L1: Array.isArray(d.draftLevels.L1) ? d.draftLevels.L1 : [],
        L2: Array.isArray(d.draftLevels.L2) ? d.draftLevels.L2 : [],
        L3: Array.isArray(d.draftLevels.L3) ? d.draftLevels.L3 : []
      };
    }
    const setV = (id: string, v: string) => { const el = $<HTMLInputElement>(id); if (el && v) el.value = v; };
    setV('ex-title', d.title || ''); setV('ex-subject', d.subject || ''); setV('ex-grade', d.grade || ''); setV('ex-source', d.source || '');
  } catch (_) {}
}

function formatMathPreviewHtml(raw: string): string {
  return esc(raw || '')
    .replace(/frac\(([^,()]+),([^()]+)\)/gi, '<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 4px;line-height:1.1;"><span style="border-bottom:1.5px solid currentColor;padding:0 4px;">$1</span><span>$2</span></span>')
    .replace(/sqrt\(([^()]+)\)/gi, '√($1)')
    .replace(/\^([0-9+\-]+)/g, '<sup>$1</sup>');
}


function refreshHomeWidgets(): void {
  renderHomeLiveWidgets({
    openExams: () => { goTab('exams'); AppFacade.setExamsView('create'); },
    openResults: () => goTab('results'),
    openHonorStudio: () => AppFacade.openDemoAwardStudio(),
    openCards: () => goTab('studio'),
    syncNow: () => void syncAll(true),
    openBackup: () => void openBackupHistoryModal()
  });
}

function renderCustomThemePresetsBar(): void {
  const bar = $('exp-presets-bar');
  if (!bar) return;
  const presets = getExperienceSettings().design.customPresets;
  if (!presets.length) { bar.classList.add('hidden'); bar.innerHTML = ''; return; }
  bar.classList.remove('hidden');
  bar.innerHTML = '';
  presets.forEach((p) => {
    const wrap = document.createElement('span');
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cs-fav-chip';
    b.textContent = '🎨 ' + p.name;
    b.onclick = () => {
      const exp = getExperienceSettings();
      exp.design.customColorsEnabled = true;
      exp.design.primaryHex = p.primary;
      exp.design.accentHex = p.accent;
      exp.design.radiusPx = p.radiusPx;
      exp.design.surfaceStyle = p.surfaceStyle;
      exp.design.depth3d = p.depth3d;
      appState.settings.experience = exp;
      saveSettingsOnly();
      applyExperienceDesignAndMotion();
      populateExperienceCenterUI();
      toast('🎨 تم تطبيق السمة المخصّصة: ' + p.name, 'ok');
    };
    const dup = document.createElement('button');
    dup.type = 'button';
    dup.className = 'btn btn-outline btn-xs';
    dup.style.cssText = 'min-height:26px;padding:2px 6px;';
    dup.textContent = '⧉';
    dup.setAttribute('aria-label', 'تكرار السمة');
    dup.onclick = () => {
      duplicateCustomThemePreset(p.id);
      renderCustomThemePresetsBar();
      toast('⧉ تم تكرار السمة بنجاح.', 'ok');
    };
    const ren = document.createElement('button');
    ren.type = 'button';
    ren.className = 'btn btn-outline btn-xs';
    ren.style.cssText = 'min-height:26px;padding:2px 6px;';
    ren.textContent = '✏️';
    ren.setAttribute('aria-label', 'إعادة تسمية السمة');
    ren.onclick = async () => {
      const nv = await askPrompt({ title: 'إعادة تسمية السمة', message: 'أدخل الاسم الجديد للسمة:', defaultValue: p.name, okText: 'تحديث' });
      if (nv && renameCustomThemePreset(p.id, nv)) {
        renderCustomThemePresetsBar();
        toast('✅ تم تحديث اسم السمة.', 'ok');
      }
    };
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn-outline btn-xs';
    del.style.cssText = 'min-height:26px;padding:2px 6px;';
    del.textContent = '×';
    del.setAttribute('aria-label', 'حذف السمة');
    del.onclick = async () => {
      const ok = await askConfirmAsync('حذف السمة المخصّصة', 'هل تريد حذف السمة «' + p.name + '» نهائياً؟', 'حذف');
      if (!ok) return;
      deleteCustomThemePreset(p.id);
      renderCustomThemePresetsBar();
      toast('تم حذف السمة المخصّصة.');
    };
    wrap.append(b, dup, ren, del);
    bar.appendChild(wrap);
  });
}


function renderWidgetOrderBar(): void {
  const host = $('exp-wid-order');
  if (!host) return;
  const labels: Record<WidgetCardId, string> = {
    exams: '📝 الاختبارات',
    results: '📊 النتائج',
    honor: '🏆 التكريم',
    cards: '🎨 البطاقات',
    sync: '☁️ المزامنة',
    backup: '🛡️ الأمان'
  };
  const order = (getExperienceSettings().widgets.order || ['exams', 'results', 'honor', 'cards', 'sync', 'backup']) as WidgetCardId[];
  host.innerHTML = '';
  order.forEach((wid, idx) => {
    const ch = document.createElement('span');
    ch.className = 'cs-fav-chip';
    ch.style.cssText = 'display:inline-flex;align-items:center;gap:4px;';
    const lbl = document.createElement('span');
    lbl.textContent = (idx + 1) + '. ' + (labels[wid] || wid);
    const up = document.createElement('button');
    up.type = 'button';
    up.className = 'btn btn-outline btn-xs';
    up.style.cssText = 'min-height:24px;padding:1px 6px;';
    up.textContent = '▶';
    up.setAttribute('aria-label', 'تقديم الودجت');
    up.onclick = () => { moveWidgetOrder(wid, -1); renderWidgetOrderBar(); refreshHomeWidgets(); };
    const dn = document.createElement('button');
    dn.type = 'button';
    dn.className = 'btn btn-outline btn-xs';
    dn.style.cssText = 'min-height:24px;padding:1px 6px;';
    dn.textContent = '◀';
    dn.setAttribute('aria-label', 'تأخير الودجت');
    dn.onclick = () => { moveWidgetOrder(wid, 1); renderWidgetOrderBar(); refreshHomeWidgets(); };
    ch.append(lbl, up, dn);
    host.appendChild(ch);
  });
}

function populateExperienceCenterUI(): void {
  const exp = getExperienceSettings();
  const setChk = (id: string, v: boolean) => { const el = $<HTMLInputElement>(id); if (el) el.checked = v; };
  const setVal = (id: string, v: string) => { const el = $<HTMLInputElement | HTMLSelectElement>(id); if (el) el.value = v; };

  setChk('exp-aud-on', exp.audio.enabled);
  setVal('exp-aud-pack', exp.audio.tonePack);
  setVal('exp-aud-vol', String(exp.audio.volume));
  const vLbl = $('exp-aud-vol-lbl'); if (vLbl) vLbl.textContent = Math.round(exp.audio.volume * 100) + '%';
  setChk('exp-aud-click', exp.audio.clicks);
  setChk('exp-aud-ok', exp.audio.success);
  setChk('exp-aud-alert', exp.audio.alerts);
  setChk('exp-aud-err', exp.audio.errors);
  setChk('exp-aud-nav', exp.audio.navigation);
  $('exp-aud-clr')?.classList.toggle('hidden', !exp.audio.hasCustomAudio);

  setChk('exp-ntf-on', exp.notifications.enabled);
  setVal('exp-ntf-mode', exp.notifications.displayMode);
  setChk('exp-ntf-exam', exp.notifications.categories.exam_results.enabled);
  setChk('exp-ntf-sync', exp.notifications.categories.sync_status.enabled);
  setChk('exp-ntf-bk', exp.notifications.categories.backup_alerts.enabled);
  setChk('exp-ntf-rem', exp.notifications.categories.reminders.enabled);
  const perm = getSystemNotificationPermissionStatus();
  const pBtn = $('exp-ntf-perm-btn');
  if (pBtn) {
    pBtn.textContent =
      perm === 'granted' ? 'الإذن ممنوح ✓'
      : perm === 'denied' ? 'مرفوض (فعّله من إعدادات الجهاز)'
      : perm === 'unsupported' ? 'غير مدعوم في هذا المتصفح'
      : 'طلب إذن إشعارات النظام';
  }

  const vCap = $('exp-vib-cap');
  if (vCap) vCap.textContent = 'ℹ️ ' + getVibrationCapabilities().summaryAr;
  setChk('exp-vib-on', exp.vibration.enabled);
  setVal('exp-vib-pat', exp.vibration.pattern);
  setVal('exp-vib-custom', exp.vibration.customPatternStr);
  setChk('exp-vib-int', exp.vibration.interactions);
  setChk('exp-vib-ntf', exp.vibration.notifications);
  setChk('exp-vib-alt', exp.vibration.alerts);

  setChk('exp-wid-on', exp.widgets.enabled);
  setVal('exp-wid-style', exp.widgets.style);
  setVal('exp-wid-rad', String(exp.widgets.radiusPx));
  const wrLbl = $('exp-wid-rad-lbl'); if (wrLbl) wrLbl.textContent = exp.widgets.radiusPx + 'px';
  setChk('exp-wid-exam', exp.widgets.showExamQuick);
  setChk('exp-wid-res', exp.widgets.showResultsPulse);
  setChk('exp-wid-hon', exp.widgets.showHonorQuick);
  setChk('exp-wid-crd', exp.widgets.showCardsQuick);
  setChk('exp-wid-sync', exp.widgets.showSyncStatus);
  setChk('exp-wid-bk', exp.widgets.showBackupStatus);

  setChk('exp-col-on', exp.design.customColorsEnabled);
  setVal('exp-col-pri', exp.design.primaryHex);
  setVal('exp-col-acc', exp.design.accentHex);
  setVal('exp-surf-style', exp.design.surfaceStyle);
  setVal('exp-depth-3d', exp.design.depth3d);
  setVal('exp-rad-px', String(exp.design.radiusPx));
  const rLbl = $('exp-rad-lbl'); if (rLbl) rLbl.textContent = exp.design.radiusPx + 'px';
  setVal('exp-mot-style', exp.motion.style);
  setVal('exp-mot-speed', exp.motion.speed);
  setChk('exp-mot-red', exp.motion.reducedMotion);

  renderCustomThemePresetsBar();
  renderWidgetOrderBar();
  const remEl = $('exp-rem-status'); if (remEl) remEl.textContent = getActiveReminderLabel();
}

function updateExperienceFromUI(): void {
  const cur = getExperienceSettings();
  const getChk = (id: string, fb: boolean) => $<HTMLInputElement>(id)?.checked ?? fb;
  const getVal = (id: string, fb: string) => $<HTMLInputElement | HTMLSelectElement>(id)?.value ?? fb;

  cur.audio.enabled = getChk('exp-aud-on', cur.audio.enabled);
  cur.audio.tonePack = getVal('exp-aud-pack', cur.audio.tonePack) as SoundTonePack;
  cur.audio.volume = Math.max(0.1, Math.min(1, Number(getVal('exp-aud-vol', String(cur.audio.volume))) || 0.55));
  cur.audio.clicks = getChk('exp-aud-click', cur.audio.clicks);
  cur.audio.success = getChk('exp-aud-ok', cur.audio.success);
  cur.audio.alerts = getChk('exp-aud-alert', cur.audio.alerts);
  cur.audio.errors = getChk('exp-aud-err', cur.audio.errors);
  cur.audio.navigation = getChk('exp-aud-nav', cur.audio.navigation);
  const vLbl = $('exp-aud-vol-lbl'); if (vLbl) vLbl.textContent = Math.round(cur.audio.volume * 100) + '%';

  cur.notifications.enabled = getChk('exp-ntf-on', cur.notifications.enabled);
  const dm = getVal('exp-ntf-mode', cur.notifications.displayMode);
  cur.notifications.displayMode = (dm === 'toast' || dm === 'system' ? dm : 'banner');
  cur.notifications.categories.exam_results.enabled = getChk('exp-ntf-exam', true);
  cur.notifications.categories.sync_status.enabled = getChk('exp-ntf-sync', true);
  cur.notifications.categories.backup_alerts.enabled = getChk('exp-ntf-bk', true);
  cur.notifications.categories.reminders.enabled = getChk('exp-ntf-rem', true);

  cur.vibration.enabled = getChk('exp-vib-on', cur.vibration.enabled);
  cur.vibration.pattern = getVal('exp-vib-pat', cur.vibration.pattern) as VibrationPatternId;
  cur.vibration.customPatternStr = getVal('exp-vib-custom', cur.vibration.customPatternStr);
  cur.vibration.interactions = getChk('exp-vib-int', true);
  cur.vibration.notifications = getChk('exp-vib-ntf', true);
  cur.vibration.alerts = getChk('exp-vib-alt', true);

  cur.widgets.enabled = getChk('exp-wid-on', true);
  cur.widgets.style = getVal('exp-wid-style', cur.widgets.style) as WidgetStyleMode;
  cur.widgets.radiusPx = Math.max(8, Math.min(28, Number(getVal('exp-wid-rad', String(cur.widgets.radiusPx))) || 18));
  const wrLbl = $('exp-wid-rad-lbl'); if (wrLbl) wrLbl.textContent = cur.widgets.radiusPx + 'px';
  cur.widgets.showExamQuick = getChk('exp-wid-exam', true);
  cur.widgets.showResultsPulse = getChk('exp-wid-res', true);
  cur.widgets.showHonorQuick = getChk('exp-wid-hon', true);
  cur.widgets.showCardsQuick = getChk('exp-wid-crd', true);
  cur.widgets.showSyncStatus = getChk('exp-wid-sync', true);
  cur.widgets.showBackupStatus = getChk('exp-wid-bk', false);

  cur.design.customColorsEnabled = getChk('exp-col-on', false);
  cur.design.primaryHex = getVal('exp-col-pri', cur.design.primaryHex);
  cur.design.accentHex = getVal('exp-col-acc', cur.design.accentHex);
  cur.design.surfaceStyle = getVal('exp-surf-style', cur.design.surfaceStyle) as SurfaceStyleId;
  cur.design.depth3d = getVal('exp-depth-3d', cur.design.depth3d) as Depth3dLevel;
  cur.design.radiusPx = Math.max(8, Math.min(28, Number(getVal('exp-rad-px', String(cur.design.radiusPx))) || 18));
  const rLbl = $('exp-rad-lbl'); if (rLbl) rLbl.textContent = cur.design.radiusPx + 'px';

  cur.motion.style = getVal('exp-mot-style', cur.motion.style) as MotionStyleId;
  cur.motion.speed = getVal('exp-mot-speed', cur.motion.speed) as MotionSpeedId;
  cur.motion.reducedMotion = getChk('exp-mot-red', false);

  appState.settings.experience = cur;
  saveSettingsOnly();
  applyExperienceDesignAndMotion();
  refreshHomeWidgets();
}

function testExperienceSound(): void {
  const ok = playAppSound('success', true);
  toast(ok ? '🔊 تم تشغيل نغمة الاختبار بنجاح!' : '⚠️ المتصفح حظر الصوت التلقائي أو لم يدعم Web Audio.', ok ? 'ok' : 'warn');
}

function testExperienceVibration(): void {
  const ok = triggerHapticPattern('alert', undefined, true);
  toast(ok ? '📳 تم إرسال نبضة الاهتزاز بنجاح!' : 'ℹ️ هذا المتصفح أو الجهاز لا يكشف محرك اهتزاز برمجي.', ok ? 'ok' : 'info');
}

async function testExperienceNotification(): Promise<void> {
  const res = await dispatchSmartNotification({
    category: 'exam_results',
    title: 'معاينة إشعار مدرسة التوحيد',
    body: 'اضغط هنا للانتقال مباشرة إلى صفحة نتائج الطلاب.',
    targetTab: 'results',
    forcePreview: true,
    onNavigate: (tab) => goTab(tab)
  });
  if (res.mode === 'system') toast('✅ تم إرسال إشعار النظام بنجاح!', 'ok');
}

async function requestAppNotificationPermission(): Promise<void> {
  const res = await requestSystemNotificationPermission();
  populateExperienceCenterUI();
  if (res === 'granted') toast('✅ تم منح إذن إشعارات النظام بنجاح!', 'ok');
  else if (res === 'denied') toast('⚠️ تم رفض إذن الإشعارات — يمكنك تفعيله من إعدادات التطبيق في أندرويد.', 'warn');
  else toast('ℹ️ المتصفح الحالي لا يدعم إشعارات النظام المباشرة — ستعمل الإشعارات التفاعلية داخل التطبيق.', 'info');
}

async function openNotificationInboxModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '📥 سجل الإشعارات التفاعلي';
  const items = await listNotificationInbox();
  b.innerHTML = '';
  if (!items.length) {
    b.innerHTML = '<div class="empty">لا توجد إشعارات مسجّلة بعد — اضغط «معاينة» لاختبار النظام.</div>';
  } else {
    const clr = makeBtn('🗑️ مسح سجل الإشعارات', 'btn-outline btn-xs', async () => {
      await clearNotificationInbox();
      b.innerHTML = '<div class="empty">تم مسح سجل الإشعارات.</div>';
    });
    clr.style.marginBottom = '8px';
    b.appendChild(clr);
    items.forEach((it) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cursor = 'pointer';
      row.innerHTML =
        '<div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:3px;"><strong>🔔 ' + esc(it.title) + '</strong><span class="badge b-primary">' + esc(it.deliveredVia) + '</span></div>' +
        '<div class="muted" style="font-size:0.73rem;">' + esc(it.body) + '</div>';
      row.onclick = () => { closeModal('modal-sheet'); goTab(it.targetTab); };
      b.appendChild(row);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

async function onCustomAudioUpload(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const res = await importCustomAlertAudioFile(file);
  if (!res.ok) { toast(res.error || 'تعذّر استيراد الصوت.', 'err'); return; }
  populateExperienceCenterUI();
  playAppSound('alert', true);
  toast('✅ تم اعتماد النغمة المخصّصة: ' + res.name, 'ok');
}

async function clearCustomAudioFile(): Promise<void> {
  await clearCustomAlertAudio();
  populateExperienceCenterUI();
  toast('تمت إزالة النغمة المخصّصة والعودة لمكتبة النغمات.');
}

async function onCustomIconUpload(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const res = await importCustomAppIconFile(file);
    if (!res.ok) { toast(res.error || 'تعذّر استيراد الأيقونة.', 'err'); return; }
    applyThemeAndHeader();
    toast('✅ تم اعتماد الأيقونة المخصّصة للتطبيق والشهادات بنجاح!', 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  }
}

function restoreDefaultLauncherIcon(): void {
  appState.settings.customLauncherIconDataUrl = '';
  appState.settings.schoolLogoDataUrl = '';
  saveSettingsOnly();
  const fav = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (fav) fav.href = './icon-512.png';
  applyThemeAndHeader();
  toast('↩ تمت استعادة الأيقونة الأصلية (هلال ومصحف رملي ذهبي).', 'ok');
}

async function saveCustomThemePresetPrompt(): Promise<void> {
  const name = await askPrompt({
    title: 'حفظ سمة مخصّصة',
    message: 'أدخل اسماً لسمتك المخصّصة:',
    defaultValue: 'سمتي الذهبية',
    placeholder: 'مثال: سمتي الرملية الذهبية',
    okText: 'حفظ السمة'
  });
  if (!name || !name.trim()) return;
  const p = saveCustomThemePreset(name.trim());
  renderCustomThemePresetsBar();
  toast('💾 تم حفظ السمة المخصّصة: ' + p.name, 'ok');
}

function scheduleAppReminder(): void {
  const txt = ($<HTMLInputElement>('exp-rem-txt')?.value || '').trim() || 'مراجعة الاختبارات ونتائج الطلاب';
  const mins = Number($<HTMLSelectElement>('exp-rem-min')?.value || 15);
  const lbl = scheduleQuickReminder(mins, txt, (tab) => goTab(tab), () => {
    const stEl = $('exp-rem-status');
    if (stEl) stEl.textContent = getActiveReminderLabel();
  });
  const stEl = $('exp-rem-status');
  if (stEl) stEl.textContent = lbl;
  toast('✅ تم تفعيل التذكير (' + mins + ' دقيقة).', 'ok');
}

function cancelAppReminder(): void {
  cancelQuickReminder();
  const stEl = $('exp-rem-status');
  if (stEl) stEl.textContent = getActiveReminderLabel();
  toast('تم إلغاء التذكير المجدول.');
}

async function resetExperienceAll(): Promise<void> {
  const ok = await askConfirmAsync('استعادة الافتراضي', 'هل تريد إعادة جميع إعدادات الصوت والاهتزاز والإشعارات والودجات والألوان المخصّصة إلى الوضع الافتراضي؟');
  if (!ok) return;
  resetExperienceDefaults();
  populateExperienceCenterUI();
  refreshHomeWidgets();
  toast('↩ تمت استعادة إعدادات التجربة الافتراضية.', 'ok');
}

function applyThemeAndHeader(): void {
  const th = THEMES.find((t) => t.id === appState.settings.theme) || THEMES[0];
  document.documentElement.setAttribute('data-theme', th.id);
  document.documentElement.setAttribute('data-font', appState.settings.fontSize || 'md');
  document.body.setAttribute('data-theme', th.id);
  document.body.setAttribute('data-font', appState.settings.fontSize || 'md');
  document.body.classList.toggle('ui-3d', appState.settings.ui3dCards !== false);
  document.body.classList.toggle('perf-mode', Boolean(appState.settings.uiPerfMode));
  document.body.setAttribute('data-trans', appState.settings.uiTransition || 'slide3d');

  const hs = $('hdr-school'); if (hs) hs.textContent = appState.settings.schoolName || DEFAULTS.schoolName;
  const ht = $('hdr-teacher'); if (ht) ht.textContent = appState.settings.signature || DEFAULTS.signature;
  const emb = document.querySelector('.brand-emblem');
  if (emb) {
    const srcLogo = appState.settings.schoolLogoDataUrl || './icon-512.png';
    emb.innerHTML = '<img src="' + srcLogo + '" alt="شعار المدرسة" style="width:100%;height:100%;object-fit:cover;border-radius:13px;" />';
  }
  const hm = $('home-model-badge'); if (hm) hm.textContent = appState.settings.lastWorkingModel || appState.settings.geminiModel;
  const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', th.status);
  syncStatusBar(th.status, th.id === 'harvard-ivory' || th.id === 'daylight-pure' || th.id === 'sage-academic' || th.id === 'warm-sand');

  $('warn-api')?.classList.toggle('hidden', !!String(appState.settings.geminiKey || '').trim() || appState.settings.useServerGeminiKey);
  $('warn-admin')?.classList.toggle('hidden', !!String(appState.settings.adminKey || '').trim());
  const isExp = appState.settings.uiMode === 'expert';
  document.body.classList.toggle('expert-mode', isExp);
  document.body.classList.toggle('simple-mode', !isExp);
  const mb = $('btn-ui-mode');
  if (mb) mb.textContent = isExp ? 'الوضع الاحترافي ✓' : 'الوضع البسيط';
  const sm = $<HTMLSelectElement>('set-ui-mode');
  if (sm) sm.value = isExp ? 'expert' : 'simple';
  applyExperienceDesignAndMotion();
  renderThemeGrid();
}

function updateContextCrumb(tabId?: string): void {
  const activeTab = tabId || (document.querySelector('.page.active')?.id || 'page-home').replace('page-', '');
  const names: Record<string, string> = {
    home: 'الرئيسية',
    studio: 'استوديو البطاقات التعليمية',
    exams: 'الاختبارات (' + (appState.examsView === 'create' ? ('صانع الاختبار — خطوة ' + appState.examStep) : (appState.examsView === 'bank' ? 'المنشورة' : 'بنك الأسئلة')) + ')',
    results: 'النتائج والتحليلات',
    settings: 'مركز الإعدادات الشامل'
  };
  const el = $('ctx-crumb-txt');
  if (el) {
    el.innerHTML = activeTab === 'home'
      ? 'أنت هنا: <strong>الرئيسية</strong>'
      : 'أنت هنا: الرئيسية ‹ <strong>' + esc(names[activeTab] || activeTab) + '</strong>';
  }
  $('btn-crumb-home')?.classList.toggle('hidden', activeTab === 'home');
}

function populateThemeButtonsInto(containerId: string): void {
  const g = $(containerId); if (!g) return; g.innerHTML = '';
  THEMES.forEach((t) => {
    const b = document.createElement('button'); b.type = 'button';
    const act = appState.settings.theme === t.id;
    b.className = 'theme-opt' + (act ? ' active' : '');
    b.innerHTML =
      '<div class="theme-opt-top"><span class="theme-opt-name">' + esc(t.name) + (act ? ' ✓' : '') + '</span>' +
      '<span class="theme-dots"><i style="background:' + t.dots[0] + ';"></i><i style="background:' + t.dots[1] + ';"></i><i style="background:' + t.dots[2] + ';"></i></span></div>' +
      '<span class="theme-opt-desc">' + esc(t.desc) + '</span>';
    b.onclick = () => {
      haptic();
      appState.settings.theme = t.id;
      saveSettingsOnly();
      applyThemeAndHeader();
      renderThemeGrid();
      syncQuickModesUI();
      toast('السمة 3D: ' + t.name);
    };
    g.appendChild(b);
  });
}


const LAUNCHER_ICON_GALLERY = [
  { id: '01', name: 'هلال ومصحف ذهبي ★',     path: './launcher-icons/01_hilal_mushaf_gold.png' },
  { id: '02', name: 'هلال ومصحف زمردي',       path: './launcher-icons/02_hilal_mushaf_emerald.png' },
  { id: '03', name: 'هلال ومصحف أوبسيديان',   path: './launcher-icons/03_hilal_mushaf_obsidian.png' },
  { id: '04', name: 'هلال ومصحف أكسفورد',     path: './launcher-icons/04_hilal_mushaf_cobalt.png' },
  { id: '05', name: 'قبة ومئذنة ذهبي ملكي',   path: './launcher-icons/05_dome_minaret_gold.png' },
  { id: '06', name: 'قبة ومئذنة زمردي',        path: './launcher-icons/06_dome_minaret_emerald.png' },
  { id: '07', name: 'قبة ومئذنة فيروز مائي',  path: './launcher-icons/07_dome_minaret_teal.png' },
  { id: '08', name: 'قبة ومئذنة هارفارد',     path: './launcher-icons/08_dome_minaret_crimson.png' },
  { id: '09', name: 'القلم والكتاب ذهبي',     path: './launcher-icons/09_qalam_book_gold.png' },
  { id: '10', name: 'القلم والكتاب كحلي',     path: './launcher-icons/10_qalam_book_navy.png' },
  { id: '11', name: 'القلم والكتاب زيتوني',   path: './launcher-icons/11_qalam_book_olive.png' },
  { id: '12', name: 'القلم والكتاب لافندر',   path: './launcher-icons/12_qalam_book_plum.png' },
  { id: '13', name: 'قنديل العلم كهرماني',    path: './launcher-icons/13_arch_lantern_gold.png' },
  { id: '14', name: 'قنديل العلم زمرد ليلي',  path: './launcher-icons/14_arch_lantern_emerald.png' },
  { id: '15', name: 'قنديل العلم سماوي',      path: './launcher-icons/15_arch_lantern_sky.png' },
  { id: '16', name: 'قنديل العلم ياقوتي',     path: './launcher-icons/16_arch_lantern_ruby.png' },
  { id: '17', name: 'مخطوطة وهلال ذهبي',      path: './launcher-icons/17_scroll_hilal_gold.png' },
  { id: '18', name: 'مخطوطة وهلال زمردي',     path: './launcher-icons/18_scroll_hilal_emerald.png' },
  { id: '19', name: 'ميزان الحكمة إسبريسو',   path: './launcher-icons/19_mizan_wisdom_gold.png' },
  { id: '20', name: 'ميزان الحكمة فيروزي',    path: './launcher-icons/20_mizan_wisdom_teal.png' }
];

function openAppearanceAndIcons(): void {
  goTab('settings');
  AppFacade.setSettingsView('look');
  renderThemeGrid();
}

function renderLauncherIconGallery(): void {
  const g = $('launcher-icon-grid');
  if (!g) return;
  g.innerHTML = '';
  LAUNCHER_ICON_GALLERY.forEach((ic) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-opt';
    b.style.flexDirection = 'row';
    b.style.alignItems = 'center';
    b.style.gap = '9px';
    b.innerHTML =
      '<img src="' + ic.path + '" alt="' + esc(ic.name) + '" style="width:40px;height:40px;border-radius:11px;flex-shrink:0;box-shadow:0 3px 8px rgba(0,0,0,0.18);" />' +
      '<span class="theme-opt-name" style="font-size:0.74rem;">' + esc(ic.name) + '</span>';
    b.onclick = async () => { void trySwitchNativeLauncherIcon('AliasIcon' + ic.id);
      haptic();
      try {
        const resp = await fetch(ic.path);
        const blob = await resp.blob();
        const dataUrl = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result || ''));
          r.onerror = rej;
          r.readAsDataURL(blob);
        });
        if (dataUrl) {
          appState.settings.schoolLogoDataUrl = dataUrl;
          saveSettingsOnly();
          const emb = document.querySelector('.brand-emblem');
          if (emb) emb.innerHTML = '<img src="' + dataUrl + '" alt="شعار المدرسة" style="width:100%;height:100%;object-fit:cover;border-radius:13px;" />';
          toast('✅ تم اعتماد «' + ic.name + '» شعاراً للتطبيق والشهادات!', 'ok');
        }
      } catch (_) {
        toast('تعذّر تحميل الأيقونة حالياً.', 'err');
      }
    };
    g.appendChild(b);
  });
}

function renderThemeGrid(): void {
  populateThemeButtonsInto('theme-grid');
  populateThemeButtonsInto('qm-theme-mini');
  renderLauncherIconGallery();
}

function syncQuickModesUI(): void {
  const curTh = THEMES.find((t) => t.id === appState.settings.theme) || THEMES[0];
  $('qm-dark')?.classList.toggle('on', curTh.dark);
  const dSub = $('qm-dark-sub'); if (dSub) dSub.textContent = curTh.dark ? 'ليلي فاخر ✓ — اضغط للفاتح' : 'فاتح 3D ✓ — اضغط لليلي';

  const is3d = appState.settings.ui3dCards !== false;
  $('qm-3d')?.classList.toggle('on', is3d);
  const s3d = $('qm-3d-sub'); if (s3d) s3d.textContent = is3d ? 'طافية نافرة 3D ✓' : 'مسطّحة هادئة';

  const isPerf = Boolean(appState.settings.uiPerfMode);
  $('qm-perf')?.classList.toggle('on', isPerf);
  const sPerf = $('qm-perf-sub'); if (sPerf) sPerf.textContent = isPerf ? 'مفعّل (60fps + توفير بطارية)' : 'متوازن — اضغط للتفعيل';

  const trLabels: Record<string, string> = {
    slide3d: 'انزلاق 3D ناعم',
    spring: 'قفزة حيوية 3D',
    fade: 'تلاشي هادئ',
    instant: 'فوري بلا حركة'
  };
  const tr = appState.settings.uiTransition || 'slide3d';
  $('qm-trans')?.classList.toggle('on', tr !== 'instant');
  const sTr = $('qm-trans-sub'); if (sTr) sTr.textContent = trLabels[tr] || 'انزلاق 3D ناعم';

  const sw = appState.settings.uiSwipeTabs !== false;
  $('qm-swipe')?.classList.toggle('on', sw);
  const sSw = $('qm-swipe-sub'); if (sSw) sSw.textContent = sw ? 'مفعّل ✓ (اسحب يميناً/يساراً)' : 'متوقف';
}


function applyDashboardPrefsUI(): void {
  const dp = appState.settings.dashboardPrefs || { quickLaunch: true, bento: true, pulse: true, recent: true };
  $('home-sec-quick')?.classList.toggle('hidden', dp.quickLaunch === false);
  $('home-sec-bento')?.classList.toggle('hidden', dp.bento === false);
  $('home-pulse-card')?.classList.toggle('hidden', dp.pulse === false);
  $('home-sec-recent')?.classList.toggle('hidden', dp.recent === false);
  (['quickLaunch', 'bento', 'pulse', 'recent'] as const).forEach((k) => {
    $('dp-' + k)?.classList.toggle('on', dp[k] !== false);
  });
}

function toggleDashboardSection(key: 'quickLaunch' | 'bento' | 'pulse' | 'recent'): void {
  haptic();
  const cur = appState.settings.dashboardPrefs || { quickLaunch: true, bento: true, pulse: true, recent: true };
  appState.settings.dashboardPrefs = { ...cur, [key]: cur[key] === false };
  saveSettingsOnly();
  applyDashboardPrefsUI();
}

function setAutoBackupFreq(val: string): void {
  const f: AutoBackupFreq = val === 'weekly' || val === 'off' ? val : 'daily';
  appState.settings.autoBackupFreq = f;
  saveSettingsOnly();
  toast('✅ تم ضبط تكرار نقطة الأمان المحلية: ' + (f === 'daily' ? 'يومياً' : f === 'weekly' ? 'أسبوعياً' : 'يدوياً'), 'ok');
}

async function openDataIntegrityModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🩺 فحص سلامة البيانات والتخزين المحلي';
  b.innerHTML = '<div class="muted">جارٍ فحص سلامة جميع السجلات دون تعديل أي بيانات...</div>';
  $('modal-sheet')?.classList.remove('hidden');

  const rep = await runDataIntegrityHealthAudit();
  const rows = [
    ['الحالة العامة للبيانات', rep.healthy ? 'سليمة ومتّسقة ✓' : 'توجد تنبيهات للمراجعة'],
    ['الاختبارات المحفوظة', rep.examsCount + ' اختبار (مكررات: ' + rep.duplicateExamIds + ')'],
    ['نتائج الطلاب', rep.resultsCount + ' نتيجة (سجلات قديمة معزولة: ' + rep.suspiciousLegacyResults + ')'],
    ['طابور المزامنة المعلّق', rep.pendingSyncMutations + ' عملية • آخر مزامنة: ' + getLastSyncLabel()],
    ['نقاط الأمان المحلية (IndexedDB)', rep.localSnapshotsCount + ' نقطة أمان محفوظة'],
    ['أخطاء الجلسة المسجّلة (منقّحة من الأسرار)', rep.recentErrorsCount + ' خطأ'],
    ['حالة التخزين المحلي', rep.storageSummary]
  ];
  b.innerHTML =
    '<div class="alert ' + (rep.healthy ? 'alert-ok' : 'alert-warn') + '" style="margin-bottom:10px;">' +
    rep.notes.map((n) => '• ' + esc(n)).join('<br/>') +
    '</div>' +
    rows.map(([k, v]) =>
      '<div class="snap-card" style="display:flex;justify-content:space-between;gap:8px;align-items:center;">' +
      '<span class="muted" style="font-size:0.76rem;font-weight:800;">' + esc(k) + '</span>' +
      '<strong style="font-size:0.78rem;text-align:left;">' + esc(v) + '</strong></div>'
    ).join('');
}

function openWebResearchModal(initialQuery = ''): void {
  openHybridResearchCenterModal({
    initialQuery,
    onSendToCardStudio: (title: string, content: string) => {
      $('modal-sheet')?.classList.add('hidden');
      goTab('studio');
      const ct = (document.getElementById('cs-ai-title') as HTMLInputElement | null); if (ct) ct.value = title;
      const cl = (document.getElementById('cs-sc-lesson') as HTMLInputElement | null); if (cl) cl.value = title;
      const cs = (document.getElementById('cs-ai-source') as HTMLTextAreaElement | null); if (cs) cs.value = content;
      updateCardScopeField('lessonOrTopic', title);
      toggleCardPanel('ai');
      toast('✅ تم نقل المرجع الموثّق إلى استوديو البطاقات!', 'ok');
    }
  });
}

async function getFullPersonalBackupSnap() {
  const [cards, honorAchievementLog, honorFavorites] = await Promise.all([
    exportCardStudioBackupData(),
    listStudentAchievementLog(),
    listHonorFavorites()
  ]);
  return { ...cards, honorAchievementLog, honorFavorites };
}

async function openBackupHistoryModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🕒 سجل نقاط الأمان المحلية (استرداد فوري)';
  b.innerHTML = '<div class="muted">جارٍ تحميل نقاط الأمان...</div>';
  $('modal-sheet')?.classList.remove('hidden');

  const snaps = await listLocalBackupSnapshots();
  b.innerHTML = '';

  const topRow = document.createElement('div');
  topRow.className = 'btn-row';
  topRow.style.marginBottom = '10px';
  const bNew = document.createElement('button');
  bNew.type = 'button';
  bNew.className = 'btn btn-primary btn-xs';
  bNew.textContent = '+ حفظ نقطة أمان الآن';
  bNew.onclick = async () => {
    const cardsSnap = await getFullPersonalBackupSnap();
    await saveLocalBackupSnapshot('نقطة أمان يدوية', cardsSnap);
    toast('✅ تم حفظ نقطة أمان جديدة محلياً.', 'ok');
    void openBackupHistoryModal();
  };
  topRow.appendChild(bNew);
  b.appendChild(topRow);

  if (!snaps.length) {
    const emp = document.createElement('div');
    emp.className = 'empty';
    emp.textContent = 'لا توجد نقاط أمان محفوظة بعد — اضغط «+ حفظ نقطة أمان الآن».';
    b.appendChild(emp);
    return;
  }

  snaps.forEach((sn) => {
    const card = document.createElement('div');
    card.className = 'snap-card';
    const dt = new Date(sn.createdAt).toLocaleString('ar-SY');
    card.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
      '<strong>' + esc(sn.reason) + '</strong><span class="badge b-ok">' + esc(dt) + '</span></div>' +
      '<div class="muted" style="font-size:0.73rem;margin-bottom:8px;">اختبارات: ' + sn.counts.exams +
      ' • نتائج: ' + sn.counts.results + ' • حضور: ' + sn.counts.attendance + ' • بطاقات: ' + sn.counts.cardGallery + '</div>';
    const br = document.createElement('div');
    br.className = 'btn-row';
    const bRest = document.createElement('button');
    bRest.type = 'button';
    bRest.className = 'btn btn-gold btn-xs';
    bRest.textContent = '↩ استعادة هذه النقطة';
    bRest.onclick = async () => {
      const ok = await askConfirmAsync('استعادة نقطة الأمان؟', 'سيتم حفظ نقطة أمان لبياناتك الحالية أولاً قبل استعادة «' + sn.reason + '».', 'استعادة آمنة');
      if (!ok) return;
      const curCards = await getFullPersonalBackupSnap();
      await saveLocalBackupSnapshot('أمان تلقائي قبل الاستعادة', curCards);
      await applyValidatedBackupRestore(sn.payload as unknown as Record<string, unknown>, restoreCardStudioBackupData);
      applyThemeAndHeader(); applyDashboardPrefsUI(); populateSettingsForm(); renderAllData();
      $('modal-sheet')?.classList.add('hidden');
      toast('✅ تمت الاستعادة بأمان مع الاحتفاظ بنسخة أمان لوضعك السابق!', 'ok');
    };
    const bDl = document.createElement('button');
    bDl.type = 'button';
    bDl.className = 'btn btn-outline btn-xs';
    bDl.textContent = '💾 تنزيل JSON';
    bDl.onclick = () => downloadVerifiedBackupFile(sn.payload);
    br.append(bRest, bDl);
    card.appendChild(br);
    b.appendChild(card);
  });
}

async function inspectAndConfirmBackupRestore(parsed: unknown): Promise<void> {
  const rep = validateBackupObject(parsed);
  if (!rep.valid) {
    toast('❌ ملف النسخة الاحتياطية غير صالح: ' + rep.errors.join(' '), 'err');
    return;
  }
  const scopeLbl = rep.scope === 'personal_data' ? 'بيانات شخصية فقط' : (rep.scope === 'settings_only' ? 'إعدادات ومظهر فقط' : 'نسخة شاملة كاملة');
  const sum =
    'النوع: ' + scopeLbl + ' (إصدار ' + rep.version + ')\n' +
    'التحقق الرقمي: ' + (rep.checksumStatus === 'verified' ? 'سليم وموثّق ✓' : 'نسخة قديمة بدون بصمة') + '\n' +
    'اختبارات: ' + rep.counts.exams + ' | نتائج: ' + rep.counts.results + ' | بطاقات: ' + rep.counts.cardGallery + '\n\n' +
    'ملاحظة أمان: سيحفظ التطبيق تلقائياً نقطة أمان لبياناتك الحالية قبل تنفيذ الاستعادة.';
  const ok = await askConfirmAsync('تأكيد الاستعادة الآمنة', sum, 'تنفيذ الاستعادة');
  if (!ok) return;
  const curCards = await getFullPersonalBackupSnap();
  await saveLocalBackupSnapshot('أمان تلقائي قبل استعادة ملف خارجي', curCards);
  await applyValidatedBackupRestore(parsed as Record<string, unknown>, restoreCardStudioBackupData);
  applyThemeAndHeader(); applyDashboardPrefsUI(); populateSettingsForm(); renderAllData();
  toast('✅ تمت الاستعادة الموثّقة بنجاح (مع حفظ نقطة أمان سابقة)!', 'ok');
}

function openQuickModes(): void {
  haptic();
  renderThemeGrid();
  syncQuickModesUI();
  applyDashboardPrefsUI();
  $('modal-quick-modes')?.classList.remove('hidden');
}

function toggleDarkLightQuick(): void {
  haptic();
  const curTh = THEMES.find((t) => t.id === appState.settings.theme) || THEMES[0];
  appState.settings.theme = curTh.dark ? 'royal-sand-3d' : 'espresso-gold-3d';
  saveSettingsOnly();
  applyThemeAndHeader();
  renderThemeGrid();
  syncQuickModesUI();
  toast(curTh.dark ? '☀️ تم التبديل للسمة الرملية الذهبية 3D' : '🌙 تم التبديل للسمة الليلية الذهبية 3D');
}

function toggleUi3dCards(): void {
  haptic();
  appState.settings.ui3dCards = appState.settings.ui3dCards === false;
  saveSettingsOnly();
  applyThemeAndHeader();
  syncQuickModesUI();
}

function togglePerfMode(): void {
  haptic();
  appState.settings.uiPerfMode = !appState.settings.uiPerfMode;
  saveSettingsOnly();
  applyThemeAndHeader();
  syncQuickModesUI();
}

function cycleUiTransition(): void {
  haptic();
  const order: Array<'slide3d' | 'spring' | 'fade' | 'instant'> = ['slide3d', 'spring', 'fade', 'instant'];
  const cur = appState.settings.uiTransition || 'slide3d';
  appState.settings.uiTransition = order[(order.indexOf(cur) + 1) % order.length];
  saveSettingsOnly();
  applyThemeAndHeader();
  syncQuickModesUI();
}

function toggleSwipeTabs(): void {
  haptic();
  appState.settings.uiSwipeTabs = appState.settings.uiSwipeTabs === false;
  saveSettingsOnly();
  syncQuickModesUI();
}


function toggleFocusMode(): void {
  haptic();
  const on = document.body.classList.toggle('focus-mode');
  $('btn-exit-focus')?.classList.toggle('hidden', !on);
  $('qm-focus')?.classList.toggle('on', on);
  const sub = $('qm-focus-sub'); if (sub) sub.textContent = on ? 'مفعّل ✓ (انقر للخروج)' : 'إخفاء الأشرطة للتركيز التام';
  if (on) closeModal('modal-quick-modes');
}

function clearSettingsSearch(): void {
  const inp = $<HTMLInputElement>('set-search-in');
  if (inp) { inp.value = ''; inp.focus(); }
  $('set-search-clr')?.classList.add('hidden');
  AppFacade.filterSettingsCards('');
}

function scrollToTopSmooth(): void {
  haptic();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function installInteractiveShellGestures(): void {
  const fab = $('btn-scroll-top');
  if (fab) {
    window.addEventListener('scroll', () => {
      fab.classList.toggle('hidden', window.scrollY < 280);
    }, { passive: true });
  }

  function isTouchInsideHorizontalArea(startEl: HTMLElement | null): boolean {
    if (!startEl) return true;
    if (document.querySelector('.modal-bg:not(.hidden), .projector-bg:not(.hidden)')) return true;
    if (startEl.closest('input,textarea,select,canvas,button,[contenteditable="true"],.h-strip,.cs-cat-strip,.cs-dir-strip,.tpl20-grid,.tpl20-card,.aw-hub-strip,.aw-mascot-strip,.cs-fav-bar,.set-tabs-strip,.modal-bg,.sheet-bg,.cs-stage-frame,.hs-stage-frame,.artboard-viewport,#page-studio')) {
      return true;
    }
    let cur: HTMLElement | null = startEl;
    while (cur && cur !== document.body) {
      if (cur.scrollWidth > cur.clientWidth + 4) {
        const ox = window.getComputedStyle(cur).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  let sx = 0, sy = 0, tracking = false;
  const tabOrder = ['home', 'studio', 'exams', 'results'];
  document.addEventListener('touchstart', (ev) => {
    if (appState.settings.uiSwipeTabs === false) return;
    if (ev.touches.length !== 1) { tracking = false; return; }
    const t = ev.target as HTMLElement | null;
    if (isTouchInsideHorizontalArea(t)) { tracking = false; return; }
    const touch = ev.touches[0];
    if (!touch) return;
    sx = touch.clientX; sy = touch.clientY; tracking = true;
  }, { passive: true });

  document.addEventListener('touchmove', (ev) => {
    if (!tracking || ev.touches.length !== 1) { tracking = false; return; }
    const touch = ev.touches[0];
    if (!touch) return;
    if (Math.abs(touch.clientY - sy) > 28) tracking = false;
  }, { passive: true });

  document.addEventListener('touchend', (ev) => {
    if (!tracking) return;
    tracking = false;
    if (document.querySelector('.modal-bg:not(.hidden), .projector-bg:not(.hidden)')) return;
    const touch = ev.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - sx;
    const dy = touch.clientY - sy;
    if (Math.abs(dx) < 110 || Math.abs(dx) < Math.abs(dy) * 2.2) return;
    const activePage = document.querySelector('.page.active')?.id?.replace('page-', '') || '';
    const idx = tabOrder.indexOf(activePage);
    if (idx < 0) return;
    const nextIdx = dx > 0 ? idx + 1 : idx - 1;
    if (nextIdx >= 0 && nextIdx < tabOrder.length) {
      goTab(tabOrder[nextIdx]);
    }
  }, { passive: true });
}

function populateModelDropdown(): void {
  const sel = $<HTMLSelectElement>('set-model'); if (!sel) return;
  const cur = appState.settings.geminiModel || DEFAULTS.geminiModel;
  const base = [
    { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite — أعلى حصة مجانية وسرعة فائقة' },
    { id: 'gemini-2.5-flash',      label: 'Gemini 2.5 Flash — متوازن ومستقر جداً' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite — سريع وحديث' },
    { id: 'gemini-3.8-flash',      label: 'Gemini 3.8 Flash — عمق أكاديمي' },
    { id: 'gemini-4-hydrogen',     label: 'Gemini 4 Hydrogen — متوازن حديث' },
    { id: 'gemini-4-neon',         label: 'Gemini 4 Neon — فائق (API مدفوع)' }
  ];
  const seen = new Set(base.map((x) => x.id));
  const all = base.concat((appState.discoveredModels || []).filter((m) => !seen.has(m.id)));
  sel.innerHTML = '';
  all.forEach((m) => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.label; sel.appendChild(o); });
  sel.value = Array.from(sel.options).some((o) => o.value === cur) ? cur : base[0].id;
}


function readCustomLevelsFromExamInputs(): Record<LevelId, { label: string; ageRange: string }> {
  const active = getActiveLevelMeta();
  const getM = (id: LevelId) => active.find((m) => m.id === id) || { id, label: id, ageRange: '' };
  const val = (elId: string, fb: string) => {
    const v = ($<HTMLInputElement>(elId)?.value || '').trim();
    return v || fb;
  };
  return {
    L1: { label: val('ex-lv1-name', getM('L1').label), ageRange: val('ex-lv1-age', getM('L1').ageRange) },
    L2: { label: val('ex-lv2-name', getM('L2').label), ageRange: val('ex-lv2-age', getM('L2').ageRange) },
    L3: { label: val('ex-lv3-name', getM('L3').label), ageRange: val('ex-lv3-age', getM('L3').ageRange) }
  };
}

function syncLevelTabsUI(): void {
  const metas = getActiveLevelMeta();
  const shortLbl = (label: string, age: string) => {
    const clean = label.replace(/^المستوى\s+(الأول|الثاني|الثالث)\s*/, '').replace(/[()]/g, '').trim() || label;
    return clean + (age ? ' • ' + age.slice(0, 12) : '');
  };
  metas.forEach((m, i) => {
    const tabSpan = $('lbl-' + m.id);
    if (tabSpan) tabSpan.textContent = shortLbl(m.label, m.ageRange);
    const fltOpt = $('flt-lv-' + m.id);
    if (fltOpt) fltOpt.textContent = m.label + (m.ageRange ? ' (' + m.ageRange + ')' : '');
    const n = i + 1;
    const exN = $<HTMLInputElement>('ex-lv' + n + '-name');
    const exA = $<HTMLInputElement>('ex-lv' + n + '-age');
    const setN = $<HTMLInputElement>('set-lv' + n + '-name');
    const setA = $<HTMLInputElement>('set-lv' + n + '-age');
    if (exN && !exN.matches(':focus')) exN.value = m.label;
    if (exA && !exA.matches(':focus')) exA.value = m.ageRange;
    if (setN && !setN.matches(':focus')) setN.value = m.label;
    if (setA && !setA.matches(':focus')) setA.value = m.ageRange;
  });
}

function speakQuestionPreview(q: { text: string; options?: string[] }): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast('القراءة الصوتية غير مدعومة في هذا المتصفح.');
      return;
    }
    window.speechSynthesis.cancel();
    const parts = [q.text, ...(q.options || [])]
      .map((s) => String(s || '').replace(/\*\*/g, '').trim())
      .filter(Boolean)
      .join(' ... ');
    const u = new SpeechSynthesisUtterance(parts);
    u.lang = 'ar-SA';
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
    toast('🔊 جارٍ اختبار قراءة السؤال...');
  } catch (_) {
    toast('تعذّر تشغيل القراءة الصوتية.');
  }
}

function renderExamOverviewSheet(title: string, sections: Array<{ heading: string; list: import('./core/types').Question[] }>, livePreviewUrl?: string): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = title;
  let showAns = true;

  const draw = () => {
    b.innerHTML = '';
    const bar = document.createElement('div');
    bar.className = 'btn-row';
    bar.style.marginBottom = '10px';
    bar.appendChild(
      makeBtn(showAns ? 'إخفاء الإجابات الصحيحة' : 'إظهار الإجابات الصحيحة', 'btn-outline btn-xs', () => {
        showAns = !showAns;
        draw();
      })
    );
    if (livePreviewUrl) {
      bar.appendChild(
        makeBtn('تجربة حية كطالب (بدون حفظ)', 'btn-primary btn-xs', () => {
          window.open(livePreviewUrl, '_blank', 'noopener,noreferrer');
        })
      );
    }
    b.appendChild(bar);

    const totalQ = sections.reduce((s, sec) => s + sec.list.length, 0);
    if (!totalQ) {
      b.innerHTML += '<div class="empty">لا توجد أسئلة للمعاينة.</div>';
      return;
    }

    const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
    sections.forEach((sec) => {
      if (!sec.list.length) return;
      const sh = document.createElement('div');
      sh.style.cssText = 'font-weight:900;color:var(--accent);margin:10px 0 6px;padding:6px 10px;border-radius:10px;background:var(--surface-2);';
      sh.textContent = sec.heading + ' (' + sec.list.length + ' سؤال)';
      b.appendChild(sh);

      sec.list.forEach((q, i) => {
        const d = document.createElement('div'); d.className = 'q-card';
        let optsHtml = '';
        if (q.type === 'mcq' || q.type === 'tf') {
          optsHtml = (q.options || []).map((o, k) => {
            const isOk = showAns && k === q.correctIndex;
            return '<div class="muted" style="margin-bottom:3px;font-weight:' + (isOk ? '900' : '600') + ';color:' + (isOk ? 'var(--success)' : 'var(--muted)') + ';">' +
              (letters[k] || String(k + 1)) + ') ' + esc(o) + (isOk ? ' ✓' : '') + '</div>';
          }).join('');
        } else if (q.type === 'short') {
          optsHtml = showAns ? '<div style="color:var(--success);font-weight:800;">الإجابة: ' + esc(q.correctAnswer || (q.acceptedAnswers || []).join(' / ')) + '</div>' : '<div class="muted">إجابة قصيرة يكتبها الطالب</div>';
        } else if (q.type === 'order') {
          optsHtml = '<div class="muted">الترتيب الصحيح: ' + esc((q.items || []).join(' ← ')) + '</div>';
        } else if (q.type === 'match') {
          optsHtml = (q.pairs || []).map((p) => '<div class="muted">' + esc(p.left) + ' ⇄ ' + esc(p.right) + '</div>').join('');
        }
        d.innerHTML =
          '<div style="font-weight:900;margin-bottom:6px;">' + (i + 1) + '. ' + esc(q.text) + ' <span class="badge b-primary" style="font-size:0.68rem;">' + (q.points || 1) + ' د</span></div>' +
          optsHtml +
          (showAns && q.explanation ? '<div class="muted" style="margin-top:5px;font-size:0.78rem;border-top:1px dashed var(--border);padding-top:4px;">التعليل: ' + esc(q.explanation) + '</div>' : '');
        b.appendChild(d);
      });
    });
  };

  draw();
  $('modal-sheet')?.classList.remove('hidden');
}

function populateSettingsForm(): void {
  populateModelDropdown();
  const setV = (id: string, v: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = v; };
  setV('set-gemini-key', appState.settings.geminiKey || '');
  setV('set-conn', appState.settings.connectionMode || 'relay');
  setV('set-school', appState.settings.schoolName || DEFAULTS.schoolName);
  setV('set-sign', appState.settings.signature || DEFAULTS.signature);
  setV('set-admin-key', appState.settings.adminKey || '');
  setV('set-script-url', appState.settings.scriptUrl || DEFAULTS.scriptUrl);
  setV('set-portal-url', appState.settings.portalUrl || DEFAULTS.portalUrl);
  setV('set-style-notes', appState.settings.teacherStyleNotes || '');
  setV('set-font-sz', appState.settings.fontSize || 'md');
  setV('set-auto-backup', appState.settings.autoBackupFreq || 'daily');
  setV('set-pin', '');
  const setC = (id: string, v: boolean) => { const el = $<HTMLInputElement>(id); if (el) el.checked = v; };
  setC('set-use-srv-key', Boolean(appState.settings.useServerGeminiKey));
  const th = getActiveAwardThresholds();
  setV('set-th-perfect', String(th.perfect));
  setV('set-th-excellence', String(th.excellence));
  setV('set-th-excellent', String(th.excellent));
  setV('set-th-verygood', String(th.veryGood));
  setV('set-th-good', String(th.good));
  setV('set-th-goodstart', String(th.goodStart));
  setV('set-th-delta', String(th.improvementDelta));
  setC('set-aw-require-approval', appState.settings.requireAwardApproval !== false);
  setC('set-hijri', appState.settings.dualHijriDate !== false);
  setC('set-qr-cert', appState.settings.showQrVerifyOnCert !== false);
  setV('set-def-dur', String(appState.settings.defaultDurationMin || 15));
  setV('set-def-qcount', String(appState.settings.defaultQCount || 8));
  setV('set-def-qtypes', appState.settings.defaultQTypes || 'mixed');
  setV('set-def-slides', appState.settings.defaultSlideCount || 'per_item');
  setC('set-def-show-card', appState.settings.defaultShowCard !== false);
  setC('set-def-strict', appState.settings.strictGroundingDefault !== false);
  // Apply master defaults to fresh forms
  setV('ex-duration', String(appState.settings.defaultDurationMin || 15));
  setV('ex-qcount', String(appState.settings.defaultQCount || 8));
  setV('ex-qtypes', appState.settings.defaultQTypes || 'mixed');
  setC('ac-show-card', appState.settings.defaultShowCard !== false);
  setV('set-def-optcount', String(appState.settings.defaultOptionCount || 4));
  setV('set-def-qstyle', appState.settings.defaultQuestionStyle || 'direct');
  setC('set-def-back', Boolean(appState.settings.defaultAllowBackNav));
  setV('ex-opt-count', String(appState.settings.defaultOptionCount || 4));
  setV('ex-qstyle', appState.settings.defaultQuestionStyle || 'direct');
  setC('ac-allow-back', Boolean(appState.settings.defaultAllowBackNav));
  setV('ac-pass-mark', String(appState.settings.defaultPassMark || 60));
  setV('set-def-pass', String(appState.settings.defaultPassMark || 60));
  setV('set-def-qlen', appState.settings.defaultQuestionLength || 'short');
  setV('set-def-qdiff', appState.settings.defaultDifficulty || 'balanced');
  setV('ex-qlen', appState.settings.defaultQuestionLength || 'short');
  setV('ex-qdiff', appState.settings.defaultDifficulty || 'balanced');
  setC('set-def-vocl1', appState.settings.defaultVocalizeL1 !== false);
  setC('ex-voc-l1', appState.settings.defaultVocalizeL1 !== false);
  setC('set-def-shufq', appState.settings.defaultShuffleQuestions !== false);
  setC('set-def-shufo', appState.settings.defaultShuffleOptions !== false);
  setC('set-def-timer', appState.settings.defaultShowTimer !== false);
  setC('set-def-pts', appState.settings.defaultShowPoints !== false);
  setC('ac-shuffle', appState.settings.defaultShuffleQuestions !== false);
  setC('ac-shuffle-opts', appState.settings.defaultShuffleOptions !== false);
  setC('ac-show-timer', appState.settings.defaultShowTimer !== false);
  setC('ac-show-points', appState.settings.defaultShowPoints !== false);
  setC('ac-show-exp', appState.settings.defaultShowExplanation !== false);
  setC('set-def-feedback', appState.settings.defaultShowFeedback !== false);
  setC('ac-feedback', appState.settings.defaultShowFeedback !== false);
  setV('set-def-ratio', appState.settings.defaultRatio || '4:5');
  setV('set-def-font', appState.settings.defaultFont || 'Cairo');
  const eq = appState.settings.exportQuality || '8k';
  setV('set-export-res', eq);
  setV('aw-export-res', eq);
  setV('set-cert-l1', appState.settings.defaultCertL1 || 'sprout_garden');
  setV('set-cert-l2', appState.settings.defaultCertL2 || 'crystal_slab');
  setV('set-cert-l3', appState.settings.defaultCertL3 || 'royal_laurel');
  const gr = appState.settings.customGradeLabels;
  if (gr) {
    setV('set-gr-90', gr.g90 || 'ممتاز بامتياز');
    setV('set-gr-80', gr.g80 || 'ممتاز');
    setV('set-gr-70', gr.g70 || 'جيد جداً');
    setV('set-gr-60', gr.g60 || 'جيد');
    setV('set-gr-low', gr.gLow || 'يحتاج متابعة');
  }
  setV('set-ui-mode', appState.settings.uiMode === 'expert' ? 'expert' : 'simple');
  if (appState.settings.perLevelCounts) {
    setV('ex-qcnt-l1', String(appState.settings.perLevelCounts.L1 || 8));
    setV('ex-qcnt-l2', String(appState.settings.perLevelCounts.L2 || 10));
    setV('ex-qcnt-l3', String(appState.settings.perLevelCounts.L3 || 12));
  }
  syncLevelTabsUI();
}

const TAB_ORDER = ['home', 'studio', 'exams', 'results', 'settings'];
let lastActiveTabId = 'home';

function goTab(tabId: string): void {
  haptic();
  const prevIdx = TAB_ORDER.indexOf(lastActiveTabId);
  const nextIdx = TAB_ORDER.indexOf(tabId);
  const enterCls = nextIdx >= prevIdx ? 'nt-enter-next' : 'nt-enter-prev';
  lastActiveTabId = tabId;

  document.querySelectorAll('.page').forEach((p) => {
    p.classList.remove('active', 'nt-enter-next', 'nt-enter-prev');
  });
  const targetPage = $('page-' + tabId);
  if (targetPage) {
    targetPage.classList.add('active', enterCls);
  }
  document.querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tabId));
  playAppSound('nav');
  if (tabId === 'home') refreshHomeWidgets();
  if (tabId === 'results' && appState.resultsView === 'analytics') requestAnimationFrame(() => renderAnalyticsView());
  if (tabId === 'studio') renderEnterpriseStudioUI();
  if (tabId === 'settings') populateExperienceCenterUI();
  updateContextCrumb(tabId);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeModal(id: string): void { $(id)?.classList.add('hidden'); if (id === 'modal-projector') releaseScreenWakeLock(); if (id === 'modal-award') disconnectCertObserver(); }

function stopLiveRadar(): void {
  if (appState.radarTimer !== null) { clearInterval(appState.radarTimer); appState.radarTimer = null; }
}
function closeSheetModal(): void { stopLiveRadar(); closeModal('modal-sheet'); }

function activeQRef() {
  return appState.isMultiLevel ? appState.draftLevels[appState.activeLevel] : appState.draftQuestions;
}

// ================= Results, Filtering, Classes, Analytics & Psychometrics =================
function populateResultsExamFilter(): void {
  const sel = $<HTMLSelectElement>('res-exam-sel'); if (!sel) return;
  const cur = sel.value;
  sel.innerHTML = '<option value="">جميع الاختبارات (' + appState.results.length + ')</option>';
  appState.exams.forEach((ex) => {
    const o = document.createElement('option');
    o.value = ex.examId;
    o.textContent = ex.title + ' (' + (ex.submissionsCount || 0) + ')';
    sel.appendChild(o);
  });
  sel.value = cur;
}

function getFilteredResults(): StudentResult[] {
  const eid = $<HTMLSelectElement>('res-exam-sel')?.value || '';
  const lv = $<HTMLSelectElement>('res-lv-sel')?.value || '';
  const gr = $<HTMLSelectElement>('res-grade-sel')?.value || 'all';
  const sp = $<HTMLSelectElement>('res-speed-sel')?.value || 'all';
  const q = ($<HTMLInputElement>('res-search')?.value || '').trim().toLowerCase();
  const srt = $<HTMLSelectElement>('res-sort-sel')?.value || 'latest';
  const list = appState.results.filter((r) => {
    if (eid && r.examId !== eid) return false;
    if (lv && r.levelId !== lv) return false;
    if (q && !String(r.studentName).toLowerCase().includes(q)) return false;
    const pct = Number(r.percentage) || 0;
    if (gr === 'top' && pct < 85) return false;
    if (gr === 'vgood' && (pct < 75 || pct >= 85)) return false;
    if (gr === 'good' && (pct < 60 || pct >= 75)) return false;
    if (gr === 'low' && pct >= 60) return false;
    const viol = Number(r.violations) || 0;
    const sec = Number(r.timeSpentSec) || 0;
    if (sp === 'clean' && viol > 0) return false;
    if (sp === 'flagged' && viol === 0) return false;
    if (sp === 'fast' && (sec <= 0 || sec >= 120)) return false;
    if (sp === 'slow' && sec <= 600) return false;
    return true;
  });
  if (srt === 'highest') list.sort((a, b) => (b.percentage - a.percentage) || ((a.timeSpentSec || 9999) - (b.timeSpentSec || 9999)));
  else if (srt === 'fastest') list.sort((a, b) => (a.timeSpentSec || 9999) - (b.timeSpentSec || 9999));
  else if (srt === 'name') list.sort((a, b) => String(a.studentName).localeCompare(String(b.studentName), 'ar'));
  return list;
}

function buildResultCard(r: StudentResult, compact: boolean): HTMLElement {
  const card = document.createElement('div'); card.className = 'item-card';
  const pct = Number(r.percentage) || 0;
  const bc = pct >= 85 ? 'b-ok' : (pct >= 60 ? 'b-accent' : 'b-bad');
  const mm = Math.floor((Number(r.timeSpentSec) || 0) / 60), ss = (Number(r.timeSpentSec) || 0) % 60;
  card.innerHTML = '<div class="item-top"><div style="cursor:pointer;" class="st-prof-hit"><h4 class="item-t">' + esc(r.studentName) + '</h4><p class="muted">' + esc(r.examTitle) + '</p></div><span class="badge ' + bc + '" style="font-size:0.86rem;">' + r.score + '/' + r.totalPoints + ' (' + pct + '%)</span></div>' +
    '<div class="meta-row"><span class="meta-pill">' + esc(r.gradeLabel || '') + '</span><span class="meta-pill">' + mm + 'د ' + ss + 'ث</span><span class="meta-pill">' + ((Number(r.violations) || 0) === 0 ? 'نزيه' : (r.violations + ' خروج')) + '</span>' + (r.studentCode ? '<span class="meta-pill">' + esc(r.studentCode) + '</span>' : '') + '</div>';
  card.querySelector<HTMLElement>('.st-prof-hit')?.addEventListener('click', () => openStudentProfile(r.studentName));
  const row = document.createElement('div'); row.className = 'btn-row';
  row.appendChild(makeBtn('بطاقة تكريم 2027', 'btn-gold btn-xs', () => openAwardModal(r)));
  if (!compact) {
    row.append(
      makeBtn('الورقة', 'btn-outline btn-xs', () => openPaperModal(r)),
      makeBtn('تقرير ولي الأمر', 'btn-success btn-xs', () => shareParentReport(r)),
      makeBtn('تقرير مصوّر', 'btn-primary btn-xs', () => void shareParentVisualReport(r)),
      makeBtn('تعديل الاسم', 'btn-outline btn-xs', () => openRenameStudentModal(r.studentName)),
      makeBtn('إعادة', 'btn-danger btn-xs', () => deleteResult(r))
    );
  }
  card.appendChild(row);
  return card;
}

function renderResults(): void {
  const list = getFilteredResults();
  const cntLbl = $('res-count-lbl');
  if (cntLbl) cntLbl.textContent = 'يعرض ' + list.length + ' من أصل ' + appState.results.length + ' ورقة';
  const hasFilter = Boolean(
    ($<HTMLSelectElement>('res-exam-sel')?.value || '') ||
    ($<HTMLSelectElement>('res-lv-sel')?.value || '') ||
    (($<HTMLSelectElement>('res-grade-sel')?.value || 'all') !== 'all') ||
    (($<HTMLSelectElement>('res-speed-sel')?.value || 'all') !== 'all') ||
    ($<HTMLInputElement>('res-search')?.value || '').trim()
  );
  $('btn-res-reset-flt')?.classList.toggle('hidden', !hasFilter);
  const wrap = $('res-list'); if (!wrap) return; wrap.innerHTML = '';
  if (!list.length) {
    wrap.innerHTML = '<div class="card empty">لا توجد نتائج مطابقة حالياً — اضغط زر المزامنة بالأعلى أو تحقق من الإعدادات.</div>';
    return;
  }
  list.slice(0, resultsVisibleLimit).forEach((r) => wrap.appendChild(buildResultCard(r, false)));
  if (list.length > resultsVisibleLimit) {
    const more = makeBtn('عرض المزيد (' + (list.length - resultsVisibleLimit) + ' نتيجة إضافية)', 'btn-outline btn-block btn-sm', () => {
      resultsVisibleLimit += 60;
      renderResults();
    });
    more.style.marginTop = '8px';
    wrap.appendChild(more);
  }
  if (appState.resultsView === 'analytics') renderAnalyticsView();
}
const renderResultsDebounced = debounce(renderResults, 140);

function deleteResult(r: StudentResult): void {
  askConfirm('السماح بالإعادة', 'حذف سجل «' + r.studentName + '» لتمكينه من إعادة الاختبار؟', 'حذف', async () => {
    setBusy(true, 'جارٍ الحذف...');
    try {
      await cloudPost({ action: 'deleteResult', submissionId: r.submissionId });
      appState.results = appState.results.filter((x) => x.submissionId !== r.submissionId);
      saveResultsCache(); renderAllData(); toast('تم السماح بالإعادة.');
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  });
}

function openPaperModal(r: StudentResult, errorsOnly = false): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  const filtered = getFilteredResults();
  const curIdx = filtered.findIndex((x) => x.submissionId === r.submissionId);
  const allRev = Array.isArray(r.review) ? r.review : [];
  const wrongsCnt = allRev.filter((x) => !x.isCorrect).length;

  t.textContent = 'ورقة الطالب: ' + r.studentName + (curIdx !== -1 ? (' (' + (curIdx + 1) + '/' + filtered.length + ')') : '');
  b.innerHTML = '';

  // Sticky Top Navigation + Quick Actions Bar
  const navRow = document.createElement('div');
  navRow.className = 'btn-row';
  navRow.style.marginBottom = '8px';
  if (curIdx > 0) {
    navRow.appendChild(makeBtn('▶ الطالب السابق', 'btn-outline btn-xs', () => openPaperModal(filtered[curIdx - 1], errorsOnly)));
  }
  if (curIdx !== -1 && curIdx < filtered.length - 1) {
    navRow.appendChild(makeBtn('الطالب التالي ◀', 'btn-primary btn-xs', () => openPaperModal(filtered[curIdx + 1], errorsOnly)));
  }
  navRow.appendChild(
    makeBtn(errorsOnly ? 'عرض كل الأسئلة (' + allRev.length + ')' : 'الأخطاء فقط (' + wrongsCnt + ')', errorsOnly ? 'btn-gold btn-xs' : 'btn-outline btn-xs', () => openPaperModal(r, !errorsOnly))
  );
  navRow.appendChild(makeBtn('📌 بطاقة الأخطاء PNG', 'btn-gold btn-xs', () => void shareStudentMistakesCard(r)));
  navRow.appendChild(makeBtn('📲 واتساب ولي الأمر', 'btn-success btn-xs', () => shareParentReport(r)));
  b.appendChild(navRow);

  const summary = document.createElement('div');
  summary.className = 'alert ' + (r.percentage >= 60 ? 'alert-ok' : 'alert-bad');
  summary.textContent =
    'الدرجة: ' + r.score + '/' + r.totalPoints + ' (' + r.percentage + '%) • الأخطاء: ' + wrongsCnt + ' • تنبيهات الخروج: ' + (r.violations || 0);
  b.appendChild(summary);

  const itemsToDraw = allRev.map((it, idx) => ({ it, idx })).filter((x) => !errorsOnly || !x.it.isCorrect);
  if (!itemsToDraw.length) {
    const empty = document.createElement('div');
    empty.className = 'alert alert-ok';
    empty.textContent = '🌟 لا توجد أي أخطاء في هذه الورقة!';
    b.appendChild(empty);
  }

  itemsToDraw.forEach(({ it, idx }) => {
    const d = document.createElement('div'); d.className = 'q-card';
    const pp = Number(it.pointsPossible) || 1;
    const pe = it.pointsEarned !== undefined ? Number(it.pointsEarned) : (it.isCorrect ? pp : 0);
    const tSec = Number(it.timeSec) || 0;
    const timeBadge = tSec > 0
      ? '<span class="badge ' + (tSec <= 2 ? 'b-bad' : 'b-primary') + '" style="font-size:0.7rem;">⏱ ' + tSec + 'ث</span>'
      : '';

    d.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;margin-bottom:4px;">' +
      '<div style="font-weight:900;">' + (idx + 1) + '. ' + esc(it.text) + '</div>' + timeBadge + '</div>' +
      '<div style="font-size:0.8rem;font-weight:800;color:' + (it.isCorrect ? 'var(--success)' : 'var(--danger)') + ';">إجابة الطالب: ' + esc(it.studentAnswer) + ' (' + pe + '/' + pp + ')</div>' +
      (!it.isCorrect && it.correctAnswer ? '<div class="muted" style="margin-top:3px;">الصحيح: ' + esc(it.correctAnswer) + '</div>' : '') +
      (it.teacherNote ? '<div class="muted" style="margin-top:3px;color:var(--accent);">📝 ملاحظة المعلم: ' + esc(it.teacherNote) + '</div>' : '');

    const ctrlRow = document.createElement('div');
    ctrlRow.className = 'btn-row';
    ctrlRow.style.marginTop = '8px';

    ctrlRow.appendChild(makeBtn(it.isCorrect ? 'تعديل إلى خطأ' : 'احتساب كصحيح', 'btn-outline btn-xs', async () => {
      const keepY = b.scrollTop;
      setBusy(true, 'جارٍ التعديل...');
      try {
        const res = await cloudPost({ action: 'regradeResult', submissionId: r.submissionId, questionIndex: idx, isCorrect: !it.isCorrect });
        Object.assign(r, { score: res.score, totalPoints: res.totalPoints, percentage: res.percentage, gradeLabel: res.gradeLabel, review: res.review });
        saveResultsCache(); renderAllData(); openPaperModal(r, errorsOnly);
        b.scrollTop = keepY;
        toast('تم تحديث الدرجة ✓');
      } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
    }));

    // Partial credit button (0..pp step 0.5)
    ctrlRow.appendChild(makeBtn('درجة جزئية', 'btn-outline btn-xs', async () => {
      const raw = await askPrompt({
        title: 'درجة جزئية للسؤال #' + (idx + 1),
        message: 'أدخل الدرجة المستحقة من 0 إلى ' + pp + ' (مثال: 0.5 أو ' + (pp / 2) + '):',
        defaultValue: String(pe),
        inputType: 'text',
        okText: 'اعتماد الدرجة'
      });
      if (raw === null) return;
      const normRaw = raw.replace(/[٠-٩]/g, (ch) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)));
      const numPts = Math.max(0, Math.min(pp, Number(normRaw) || 0));
      setBusy(true, 'جارٍ حفظ الدرجة الجزئية...');
      try {
        const res = await cloudPost({
          action: 'regradeResult', submissionId: r.submissionId, questionIndex: idx,
          isCorrect: numPts >= pp * 0.5, pointsEarned: numPts
        });
        Object.assign(r, { score: res.score, totalPoints: res.totalPoints, percentage: res.percentage, gradeLabel: res.gradeLabel, review: res.review });
        saveResultsCache(); renderAllData(); openPaperModal(r, errorsOnly);
        toast('تم حفظ الدرجة الجزئية (' + numPts + '/' + pp + ') ✓');
      } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
    }));

    // 1-Click Bulk Regrade across ALL students in this exam!
    if (!it.isCorrect && it.studentAnswer && it.studentAnswer !== 'لم يُجب') {
      ctrlRow.appendChild(makeBtn('⚡ اعتماد للجميع', 'btn-gold btn-xs', async () => {
        const ok = await askConfirmAsync(
          'اعتماد الإجابة لجميع طلاب الاختبار',
          'هل تريد اعتماد إجابة «' + it.studentAnswer + '» كإجابة صحيحة لجميع طلاب هذا الاختبار وتحديث علاماتهم في Google Sheets؟',
          'نعم، صحّح للجميع ⚡'
        );
        if (!ok) return;
        setBusy(true, 'جارٍ إعادة التصحيح الجماعي السريع...');
        try {
          const out = await cloudPost({
            action: 'bulkRegradeExam',
            examId: r.examId,
            questionText: it.text,
            newCorrectAnswer: it.studentAnswer
          }, 30000);
          toast('✅ تم تحديث أوراق ' + (Number(out.affectedCount) || 0) + ' طالب في السحابة — جارٍ المزامنة...');
          await syncAll(true);
        } catch (e) { toast((e as Error).message); } finally { setBusy(false); }
      }));
    }

    d.appendChild(ctrlRow);
    b.appendChild(d);
  });
  $('modal-sheet')?.classList.remove('hidden');
}

function buildSparklineSvg(pctsDesc: number[]): string {
  const vals = pctsDesc.slice(0, 12).reverse();
  if (vals.length < 2) return '';
  const W = 320, H = 74, pad = 12;
  const pts = vals.map((v, i) => {
    const x = pad + (i / Math.max(1, vals.length - 1)) * (W - pad * 2);
    const y = H - pad - (Math.max(0, Math.min(100, v)) / 100) * (H - pad * 2);
    return x.toFixed(1) + ',' + y.toFixed(1);
  });
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:74px;background:var(--surface-2);border-radius:12px;margin-bottom:10px;border:1px solid var(--border);" aria-hidden="true">' +
    '<polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(' ') + '" />' +
    vals.map((v, i) => {
      const [cx, cy] = pts[i].split(',');
      return '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="' + (v >= 85 ? '#10B981' : v >= 60 ? '#38BDF8' : '#F43F5E') + '" />';
    }).join('') +
    '</svg>'
  );
}

function openStudentProfile(studentName: string): void {
  const norm = normAr(studentName);
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm);
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = 'ملف الطالب الشامل: ' + studentName;
  b.innerHTML = '';

  const pcts = hist.map((r) => Number(r.percentage) || 0);
  const avg = hist.length ? Math.round(pcts.reduce((s, v) => s + v, 0) / hist.length) : 0;
  const best = hist.length ? Math.max(...pcts) : 0;
  const low = hist.length ? Math.min(...pcts) : 0;

  // Attendance & merits summary across all attendance records
  let presDays = 0, absDays = 0, meritPts = 0;
  appState.attendance.forEach((rec) => {
    if (rec.present?.some((x) => normAr(x) === norm)) presDays++;
    if (rec.absent?.some((x) => normAr(x) === norm)) absDays++;
    Object.entries(rec.merits || {}).forEach(([k, v]) => { if (normAr(k) === norm) meritPts += Number(v) || 0; });
  });

  const sumBox = document.createElement('div');
  sumBox.className = 'alert alert-ok';
  sumBox.innerHTML =
    'الاختبارات: <strong>' + hist.length + '</strong> • المعدل: <strong>' + avg + '%</strong> • الأعلى: ' + best + '% • الأدنى: ' + low + '%<br>' +
    'الحضور: <strong>' + presDays + '</strong> يوم • الغياب: ' + absDays + ' • نجوم التميّز: <strong>' + meritPts + ' ⭐</strong>';
  b.appendChild(sumBox);

  if (pcts.length >= 2) {
    const spDiv = document.createElement('div');
    spDiv.innerHTML = buildSparklineSvg(pcts);
    b.appendChild(spDiv);
  }

  // Editable Student Profile Meta Card (Gender + Parent Phone + Parent Name + Teacher Note)
  const prof = appState.studentProfiles[norm] || {};
  const metaCard = document.createElement('div');
  metaCard.className = 'q-card';
  metaCard.style.marginBottom = '10px';
  metaCard.innerHTML =
    '<div style="font-weight:900;font-size:0.82rem;margin-bottom:8px;color:var(--accent);">👤 بطاقة بيانات الطالب وولي الأمر</div>' +
    '<div class="grid-2">' +
    '<div class="field"><label>الجنس (لضبط صيغة الشهادات)</label><select id="sp-gender" class="select"><option value="m"' + (prof.gender !== 'f' ? ' selected' : '') + '>طالب (مذكر)</option><option value="f"' + (prof.gender === 'f' ? ' selected' : '') + '>طالبة (مؤنث)</option></select></div>' +
    '<div class="field"><label>رقم واتساب ولي الأمر</label><input id="sp-phone" class="input ltr" dir="ltr" inputmode="tel" type="text" placeholder="09xxxxxxxx أو +963..." value="' + esc(prof.parentPhone || '') + '" /></div>' +
    '</div>' +
    '<div class="grid-2">' +
    '<div class="field"><label>اسم ولي الأمر (للتحية)</label><input id="sp-pname" class="input" type="text" placeholder="مثال: أبو خالد" value="' + esc(prof.parentName || '') + '" /></div>' +
    '<div class="field"><label>ملاحظة تربوية للمعلم</label><input id="sp-note" class="input" type="text" placeholder="ملاحظة سرية..." value="' + esc(prof.note || '') + '" /></div>' +
    '</div>';
  const saveMetaRow = document.createElement('div');
  saveMetaRow.className = 'btn-row';
  saveMetaRow.appendChild(makeBtn('💾 حفظ بيانات الطالب', 'btn-primary btn-xs', () => {
    const g = ($<HTMLSelectElement>('sp-gender')?.value === 'f' ? 'f' : 'm') as 'm' | 'f';
    const ph = ($<HTMLInputElement>('sp-phone')?.value || '').trim();
    const pn = ($<HTMLInputElement>('sp-pname')?.value || '').trim();
    const nt = ($<HTMLInputElement>('sp-note')?.value || '').trim();
    appState.studentProfiles[norm] = { ...prof, gender: g, parentPhone: ph, parentName: pn, note: nt };
    saveStudentProfilesOnly();
    toast('✅ تم حفظ بيانات الطالب (' + (g === 'f' ? 'طالبة' : 'طالب') + (ph ? ' + رقم واتساب' : '') + ').');
  }));
  const cleanPh = cleanWhatsAppPhone(prof.parentPhone);
  if (cleanPh && hist.length) {
    saveMetaRow.appendChild(makeBtn('📲 واتساب مباشر لولي الأمر', 'btn-success btn-xs', () => shareParentReport(hist[0])));
  }
  metaCard.appendChild(saveMetaRow);
  b.appendChild(metaCard);

  const rowBtns = document.createElement('div'); rowBtns.className = 'btn-row'; rowBtns.style.marginBottom = '10px';
  rowBtns.append(
    makeBtn('مسار التطور', 'btn-gold btn-xs', () => { closeModal('modal-sheet'); openVisualJourneyCard(studentName); }),
    makeBtn('تعديل / دمج الاسم', 'btn-primary btn-xs', () => openRenameStudentModal(studentName)),
    makeBtn('🎯 تقوية من أخطائه', 'btn-danger btn-xs', () => { closeModal('modal-sheet'); buildStudentPersonalRemedialExam(studentName); }),
    makeBtn('📜 المحصّلة 8K', 'btn-gold btn-xs', () => { closeModal('modal-sheet'); void AppFacade.exportStudentTranscript8K(studentName); }),
    makeBtn('+1 تميّز ⭐', 'btn-success btn-xs', () => { recordMeritPoint('general', studentName, 1); openStudentProfile(studentName); })
  );
  if (hist.length) {
    rowBtns.append(
      makeBtn('تقرير مصوّر لولي الأمر', 'btn-outline btn-xs', () => { closeModal('modal-sheet'); void shareParentVisualReport(hist[0]); }),
      makeBtn('📌 بطاقة الأخطاء PNG', 'btn-outline btn-xs', () => { closeModal('modal-sheet'); void shareStudentMistakesCard(hist[0]); })
    );
  }
  b.appendChild(rowBtns);

  if (!hist.length) {
    const emp = document.createElement('div'); emp.className = 'empty'; emp.textContent = 'لا توجد اختبارات مسجلة لهذا الطالب بعد.';
    b.appendChild(emp);
  } else {
    hist.forEach((h) => {
      const row = document.createElement('div'); row.className = 'st-row'; row.style.cursor = 'pointer';
      row.innerHTML = '<span>' + esc(h.examTitle) + '</span><span class="badge b-primary">' + h.score + '/' + h.totalPoints + ' (' + h.percentage + '%)</span>';
      row.onclick = () => openPaperModal(h);
      b.appendChild(row);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

function buildStudentPersonalRemedialExam(studentName: string): void {
  const norm = normAr(studentName);
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm);
  const seenQ = new Set<string>();
  const wrongs: Array<{ text: string; correctAnswer: string; explanation: string }> = [];
  hist.forEach((r) => {
    (Array.isArray(r.review) ? r.review : []).forEach((it) => {
      if (!it.isCorrect && it.text) {
        const k = normAr(it.text);
        if (!seenQ.has(k)) {
          seenQ.add(k);
          wrongs.push({ text: it.text, correctAnswer: it.correctAnswer || '', explanation: it.explanation || '' });
        }
      }
    });
  });
  if (!wrongs.length) { toast('🌟 هذا الطالب لا توجد لديه أخطاء مسجلة لبناء اختبار تقوية.'); return; }
  appState.isMultiLevel = false;
  appState.editingExamId = null;
  appState.draftQuestions = wrongs.slice(0, 15).map((w, i) => normalizeQuestion({
    type: 'short',
    text: w.text,
    correctAnswer: w.correctAnswer,
    explanation: w.explanation || 'سؤال تقوية مخصّص من أخطاء الطالب السابقة.',
    points: 1
  }, i, 'REM'));
  goTab('exams'); AppFacade.setExamsView('create'); AppFacade.setExamStep(2);
  const tit = $<HTMLInputElement>('ex-title');
  if (tit) tit.value = 'تقوية فردية: ' + studentName;
  const prac = $<HTMLInputElement>('ac-practice');
  if (prac) prac.checked = true;
  renderQuestionsEditor();
  toast('🎯 تم بناء اختبار تقوية مخصّص من ' + appState.draftQuestions.length + ' سؤالاً أخطأ بها ' + studentName + '!');
}

function openRenameStudentModal(oldName: string, suggestedTarget = ''): void {
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  const allRows = buildCumulativeDirectory(appState.results, 'name', '');
  const curRow = allRows.find((r) => normAr(r.displayName) === normAr(oldName));
  const subCount = curRow ? curRow.submissions.length : 0;

  t.textContent = 'تعديل وتوحيد اسم الطالب في قاعدة البيانات';
  b.innerHTML =
    '<div class="alert alert-ok" style="margin-bottom:10px;">' +
    'الاسم الحالي: <strong>' + esc(oldName) + '</strong> (' + subCount + ' اختبار مسجّل)<br>' +
    '<span class="muted">عند التصحيح أو اختيار اسم موجود، ستندمج جميع اختبارات وعلامات الطالب تلقائياً في قاعدة البيانات السحابية والمحلية.</span>' +
    '</div>';

  const f1 = document.createElement('div'); f1.className = 'field';
  f1.innerHTML = '<label>الاسم الصحيح الجديد (تعديل الحرف الخطأ)</label>';
  const inp = document.createElement('input'); inp.className = 'input'; inp.type = 'text';
  inp.value = suggestedTarget || oldName;
  inp.placeholder = 'اكتب الاسم الصحيح كاملاً...';
  f1.appendChild(inp);

  const others = allRows.filter((r) => normAr(r.displayName) !== normAr(oldName));
  const f2 = document.createElement('div'); f2.className = 'field';
  f2.innerHTML = '<label>أو اختر اسماً موجوداً لدمج السجل معه مباشرة</label>';
  const sel = document.createElement('select'); sel.className = 'select';
  sel.innerHTML = '<option value="">— إبقاء ما كتبته أعلاه —</option>';
  others.forEach((o) => {
    const opt = document.createElement('option');
    opt.value = o.displayName;
    opt.textContent = o.displayName + ' (' + o.examCount + ' اختبار • ' + o.avgPct + '%)';
    if (suggestedTarget && normAr(o.displayName) === normAr(suggestedTarget)) opt.selected = true;
    sel.appendChild(opt);
  });
  sel.onchange = () => { if (sel.value) inp.value = sel.value; };
  f2.appendChild(sel);

  const saveBtn = makeBtn('حفظ وتوحيد الاسم في قاعدة البيانات ✓', 'btn-primary btn-block', async () => {
    const newName = inp.value.trim();
    if (!newName || newName.length < 2) { toast('اكتب اسماً صحيحاً أولاً.'); return; }
    closeModal('modal-sheet');
    await renameAndMergeStudent(oldName, newName);
  });
  saveBtn.style.marginTop = '10px';
  b.append(f1, f2, saveBtn);
  $('modal-sheet')?.classList.remove('hidden');
}

async function renameAndMergeStudent(oldName: string, newName: string): Promise<void> {
  const oldNorm = normAr(oldName);
  const newNorm = normAr(newName);
  if (!oldNorm || !newNorm) return;

  setBusy(true, 'جارٍ تعديل وتوحيد اسم الطالب في قاعدة البيانات...');
  let cloudSynced = false;
  try {
    if (navigator.onLine !== false && String(appState.settings.adminKey || '').trim()) {
      await cloudPost({ action: 'renameStudent', oldName, newName }, 25000);
      cloudSynced = true;
    }
  } catch (err) {
    recordAppError('renameStudent', err);
    appState.offlineQueue.push({ id: 'rn_' + Date.now(), payload: { action: 'renameStudent', oldName, newName }, createdAt: Date.now() });
    saveQueueOnly();
    toast('تم التحديث والدمج محلياً وسيتم إرساله للسحابة تلقائياً فور توفر الإنترنت.');
  }

  let localUpdated = 0;
  appState.results.forEach((r) => {
    if (normAr(r.studentName) === oldNorm) {
      r.studentName = newName;
      localUpdated++;
    }
  });
  if (appState.levelOverrides[oldNorm]) {
    appState.levelOverrides[newNorm] = appState.levelOverrides[oldNorm];
    if (oldNorm !== newNorm) delete appState.levelOverrides[oldNorm];
    saveLevelOverridesOnly();
  }
  appState.rosters.forEach((ros) => {
    let changed = false;
    ros.names = ros.names.map((nm) => {
      if (normAr(nm) === oldNorm) { changed = true; return newName; }
      return nm;
    });
    if (changed) {
      const seen = new Set<string>();
      ros.names = ros.names.filter((nm) => { const k = normAr(nm); if (seen.has(k)) return false; seen.add(k); return true; });
    }
  });

  // Merge attendance records & merits too!
  let attChanged = false;
  appState.attendance.forEach((rec) => {
    const swapList = (arr?: string[]) => {
      if (!Array.isArray(arr)) return arr;
      let ch = false;
      const mapped = arr.map((nm) => { if (normAr(nm) === oldNorm) { ch = true; return newName; } return nm; });
      if (ch) {
        attChanged = true;
        const s = new Set<string>();
        return mapped.filter((nm) => { const k = normAr(nm); if (s.has(k)) return false; s.add(k); return true; });
      }
      return arr;
    };
    rec.present = swapList(rec.present) || [];
    rec.absent = swapList(rec.absent) || [];
    rec.late = swapList(rec.late) || [];
    if (rec.merits) {
      Object.keys(rec.merits).forEach((k) => {
        if (normAr(k) === oldNorm && k !== newName) {
          rec.merits[newName] = (rec.merits[newName] || 0) + (Number(rec.merits[k]) || 0);
          delete rec.merits[k];
          attChanged = true;
        }
      });
    }
  });
  if (attChanged) saveAttendanceOnly();

  // Merge studentProfiles & record oldName in aliases
  if (appState.studentProfiles[oldNorm] || oldNorm !== newNorm) {
    const oldP = appState.studentProfiles[oldNorm] || {};
    const newP = appState.studentProfiles[newNorm] || {};
    const aliases = Array.from(new Set([...(newP.aliases || []), ...(oldP.aliases || []), oldName]));
    appState.studentProfiles[newNorm] = {
      gender: newP.gender || oldP.gender,
      parentPhone: newP.parentPhone || oldP.parentPhone,
      parentName: newP.parentName || oldP.parentName,
      note: newP.note || oldP.note,
      aliases
    };
    if (oldNorm !== newNorm) delete appState.studentProfiles[oldNorm];
    saveStudentProfilesOnly();
  }

  saveResultsCache();
  saveRostersOnly();
  renderAllData();
  setBusy(false);
  toast(
    (cloudSynced ? '✅ تم التعديل والدمج في السحابة والهاتف (' : '✅ تم التعديل والدمج محلياً (') +
    localUpdated + ' سجل): «' + newName + '»'
  );
}

function renderAutoClasses(): void {
  const sortBy = (($<HTMLSelectElement>('cls-sort')?.value) as 'name' | 'avg' | 'count') || 'name';
  const searchQ = ($<HTMLInputElement>('cls-search')?.value || '').trim();
  const allUnfiltered = buildCumulativeDirectory(appState.results, sortBy, '');
  const all = searchQ ? buildCumulativeDirectory(appState.results, sortBy, searchQ) : allUnfiltered;

  const ub = $('uni-badge'); if (ub) ub.textContent = allUnfiltered.length + ' طالب فريد';

  // Smart Fuzzy Typo Detector Banner
  const typoBox = $('cls-typo-banner');
  if (typoBox) {
    const typos = detectNearDuplicateStudents(allUnfiltered);
    if (typos.length) {
      const top = typos[0];
      typoBox.innerHTML = '';
      const txt = document.createElement('div');
      txt.style.cssText = 'font-weight:800;font-size:0.8rem;margin-bottom:6px;';
      txt.innerHTML = '⚠️ اشتباه خطأ إملائي (' + esc(top.reason) + '): <strong>' + esc(top.a.displayName) + '</strong> ⇄ <strong>' + esc(top.b.displayName) + '</strong>' +
        (typos.length > 1 ? (' (+ ' + (typos.length - 1) + ' تشابه آخر)') : '');
      const actRow = document.createElement('div'); actRow.className = 'btn-row';
      actRow.append(
        makeBtn('دمج في «' + top.a.displayName.slice(0, 18) + '»', 'btn-primary btn-xs', () => openRenameStudentModal(top.b.displayName, top.a.displayName)),
        makeBtn('دمج في «' + top.b.displayName.slice(0, 18) + '»', 'btn-outline btn-xs', () => openRenameStudentModal(top.a.displayName, top.b.displayName)),
        makeBtn('كل التشابهات (' + typos.length + ')', 'btn-gold btn-xs', () => AppFacade.openBatchMergeModal())
      );
      typoBox.append(txt, actRow);
      typoBox.classList.remove('hidden');
    } else {
      typoBox.classList.add('hidden');
    }
  }

  const body = $('cls-body'); if (!body) return; body.innerHTML = '';
  if (!all.length) { body.innerHTML = '<div class="empty">سيتم فرز وترتيب الطلاب تلقائياً فور وصول نتائجهم.</div>'; return; }

  const buildRowEl = (s: typeof all[number], idx: number, withLevelSelect: boolean) => {
    const r = document.createElement('div'); r.className = 'st-row';
    r.style.cssText = 'flex-wrap:wrap;gap:6px;';
    const left = document.createElement('div');
    left.style.cssText = 'flex:1;min-width:150px;cursor:pointer;';
    left.innerHTML =
      '<div style="font-weight:900;font-size:0.85rem;">' + (idx + 1) + '. ' + esc(s.displayName) + '</div>' +
      '<div class="muted" style="font-size:0.74rem;">' + s.examCount + ' اختبار • المحصلة: ' + s.totalScore + '/' + s.totalMax + '</div>';
    left.onclick = () => openStudentProfile(s.displayName);

    const right = document.createElement('div');
    right.style.cssText = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;';
    const bdg = document.createElement('span');
    bdg.className = 'badge ' + (s.avgPct >= 85 ? 'b-ok' : (s.avgPct >= 60 ? 'b-accent' : 'b-bad'));
    bdg.textContent = s.avgPct + '%';
    right.appendChild(bdg);

    if (withLevelSelect) {
      const sel = document.createElement('select'); sel.className = 'select'; sel.style.cssText = 'width:auto;padding:3px 6px;font-size:0.7rem;';
      sel.innerHTML = getActiveLevelMeta().map((m) => '<option value="' + m.id + '">' + esc(m.label) + '</option>').join('');
      sel.value = s.levelId;
      sel.onchange = () => {
        appState.levelOverrides[s.norm] = sel.value as LevelId;
        saveLevelOverridesOnly();
        renderAutoClasses(); toast('تم نقل الطالب للمستوى المختار.');
      };
      right.appendChild(sel);
    }

    right.appendChild(makeBtn('تعديل / دمج', 'btn-outline btn-xs', () => openRenameStudentModal(s.displayName)));
    r.append(left, right);
    return r;
  };

  if (appState.classMode === 'unified') {
    const g = document.createElement('div'); g.className = 'class-group';
    g.innerHTML = '<div style="font-weight:900;margin-bottom:8px;">الترتيب الشامل الموحّد (' + all.length + ' طالب)</div>';
    all.forEach((s, i) => g.appendChild(buildRowEl(s, i, false)));
    body.appendChild(g);
  } else {
    getActiveLevelMeta().map((m) => [m.id, m.label + ' (' + m.ageRange + ')'] as [LevelId, string]).forEach(([lid, tit]) => {
      const sub = all.filter((s) => s.levelId === lid);
      const g = document.createElement('div'); g.className = 'class-group';
      g.innerHTML = '<div style="font-weight:900;margin-bottom:8px;">' + esc(tit) + ' (' + sub.length + ')</div>';
      if (!sub.length) g.innerHTML += '<div class="muted">لا يوجد طلاب في هذا المستوى.</div>';
      else sub.forEach((s, i) => g.appendChild(buildRowEl(s, i, true)));
      body.appendChild(g);
    });
  }
}

function renderAnalyticsView(): void {
  const list = getFilteredResults(), n = list.length;
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
  setT('an-cnt', String(n));
  setT('an-avg', (n ? Math.round(list.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / n) : 0) + '%');
  setT('an-pass', (n ? Math.round((list.filter((r) => r.percentage >= 60).length / n) * 100) : 0) + '%');
  setT('an-clean', (n ? Math.round((list.filter((r) => (Number(r.violations) || 0) === 0).length / n) * 100) : 0) + '%');

  const cv = $<HTMLCanvasElement>('an-canvas');
  if (cv) {
    const ctx = cv.getContext('2d')!, W = cv.width, H = cv.height;
    ctx.fillStyle = '#0A1326'; ctx.fillRect(0, 0, W, H);
    const buckets = [
      { lbl: 'ممتاز 85%+', col: '#10B981', v: list.filter((r) => r.percentage >= 85).length },
      { lbl: 'جيد جداً',   col: '#38BDF8', v: list.filter((r) => r.percentage >= 75 && r.percentage < 85).length },
      { lbl: 'جيد 60%+',   col: '#F5C451', v: list.filter((r) => r.percentage >= 60 && r.percentage < 75).length },
      { lbl: 'متابعة',     col: '#F43F5E', v: list.filter((r) => r.percentage < 60).length }
    ];
    const maxV = Math.max(1, ...buckets.map((b) => b.v));
    ctx.direction = 'rtl'; ctx.textAlign = 'center';
    ctx.fillStyle = '#F8FAFC'; ctx.font = '900 24px Cairo, sans-serif';
    ctx.fillText('توزيع درجات الطلاب', W / 2, 42);
    buckets.forEach((b, i) => {
      const bw = 130, gap = 64, x = 90 + i * (bw + gap), bh = Math.round((b.v / maxV) * 210), y = 300 - bh;
      ctx.fillStyle = b.col; roundRect(ctx, x, y, bw, Math.max(12, bh), 14); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 24px Cairo, sans-serif'; ctx.fillText(String(b.v), x + bw / 2, y - 12);
      ctx.fillStyle = '#94A3B8'; ctx.font = '700 18px Cairo, sans-serif'; ctx.fillText(b.lbl, x + bw / 2, 340);
    });
  }

  const items = computePsychometrics(list);
  const weak = items.filter((it) => it.difficultyP < 0.6).map((it) => ({ text: it.text, pct: Math.round(it.difficultyP * 100) }));
  appState.lastWeakQuestions = weak;
  const rem = $('an-remedial');
  if (rem) {
    if (weak.length) {
      rem.innerHTML = '<strong>توصية علاجية:</strong> أكثر من 40% أخطأوا في «' + esc(weak[0].text.slice(0, 65)) + '» (' + weak[0].pct + '%).<div class="btn-row mt-8"><button class="btn btn-primary btn-xs" type="button" onclick="App.buildRemedialExam()">🎯 بناء اختبار علاجي للأخطاء</button></div>';
      rem.classList.remove('hidden');
    } else rem.classList.add('hidden');
  }

  const alertsEl = $('psycho-alerts'), tblEl = $('psycho-table');
  const coll = detectCollusionPairs(list);
  if (alertsEl) {
    alertsEl.innerHTML = coll.length
      ? '<div class="alert alert-bad">رصد تشابه أخطاء متزامن: ' + esc(coll[0].studentA) + ' و' + esc(coll[0].studentB) + ' (' + coll[0].sharedErrors + ' أخطاء متطابقة خلال ' + coll[0].timeDiffSec + ' ث).</div>'
      : '';
  }
  const hmEl = $('psycho-heatmap');
  if (hmEl) {
    const hm = buildSkillsHeatmap(list);
    if (hm.skills.length && hm.rows.length) {
      hmEl.innerHTML =
        '<div style="font-weight:900;font-size:0.84rem;margin-bottom:6px;">الخريطة الحرارية لإتقان المهارات (طلاب × مهارات)</div>' +
        '<div class="heatmap-wrap"><table class="hm-table"><thead><tr><th>الطالب</th>' +
        hm.skills.map((s) => '<th>' + esc(s) + '</th>').join('') +
        '</tr></thead><tbody>' +
        hm.rows.map((row) =>
          '<tr><td class="hm-name">' + esc(row.studentName.slice(0, 18)) + '</td>' +
          row.scores.map((sc) => sc === null ? '<td>—</td>' : ('<td class="' + (sc >= 80 ? 'hm-ok' : (sc >= 50 ? 'hm-mid' : 'hm-bad')) + '">' + sc + '%</td>')).join('') +
          '</tr>'
        ).join('') + '</tbody></table></div>';
    } else hmEl.innerHTML = '';
  }

  if (tblEl) {
    tblEl.innerHTML = items.length
      ? items.slice(0, 10).map((it) =>
          '<div class="q-card"><div style="font-weight:900;margin-bottom:4px;">' + esc(it.text.slice(0, 82)) + '</div>' +
          '<div class="muted mb-6">' + esc(describePsychometricForTeacher(it)) + '</div>' +
          '<div class="meta-row" style="margin:0;"><span class="meta-pill">الإتقان ' + Math.round(it.difficultyP * 100) + '%</span><span class="meta-pill">التمييز D=' + it.discriminationD + '</span><span class="meta-pill">الخطأ الأشيع: ' + esc(it.topWrongAnswer) + '</span><span class="badge ' + (it.verdict === 'ممتاز' ? 'b-ok' : (it.verdict === 'مقبول' ? 'b-primary' : 'b-bad')) + '">' + it.verdict + '</span></div></div>'
        ).join('')
      : '<div class="empty">ستظهر الخريطة الحرارية والتوصيات التربوية فور وصول نتائج.</div>';
  }
}

// ================= Bank, QBank, Live Radar & QR =================
function renderBank(): void {
  const q = ($<HTMLInputElement>('bank-search')?.value || '').trim().toLowerCase();
  const flt = $<HTMLSelectElement>('bank-filter')?.value || 'all';
  const wrap = $('bank-list'); if (!wrap) return; wrap.innerHTML = '';
  const list = appState.exams.filter((ex) => (flt === 'all' ? ex.status !== 'archived' : ex.status === flt) && (!q || String(ex.title).toLowerCase().includes(q)));
  if (!list.length) { wrap.innerHTML = '<div class="card empty">لا توجد اختبارات منشورة مطابقة.</div>'; return; }
  list.forEach((ex) => {
    const card = document.createElement('div'); card.className = 'item-card';
    const isAct = ex.status === 'active', url = buildExamLink(ex.examId);
    card.innerHTML = '<div class="item-top"><h4 class="item-t">' + esc(ex.title) + '</h4><span class="badge ' + (isAct ? 'b-ok' : 'b-bad') + '">' + (isAct ? 'نشط' : (ex.status === 'archived' ? 'مؤرشف' : 'مغلق')) + '</span></div>' +
      '<div class="meta-row"><span class="meta-pill">' + (ex.isMultiLevel ? '3 مستويات' : (ex.questionCount + ' سؤال')) + '</span><span class="meta-pill">' + esc(ex.subject || 'عام') + '</span><span class="meta-pill">' + (ex.durationMin || 15) + ' د</span><span class="meta-pill">' + (ex.submissionsCount || 0) + ' طالب</span></div>';
    const row = document.createElement('div'); row.className = 'btn-row';
    row.append(
      makeBtn('دعوة واتساب', 'btn-success btn-xs', () => void sharePlainText(ex.title, buildInviteMsg(ex))),
      makeBtn('تجربة كطالب', 'btn-primary btn-xs', () => window.open(url + '&preview=teacher', '_blank', 'noopener,noreferrer')),
      makeBtn('النتائج', 'btn-gold btn-xs', () => { const s = $<HTMLSelectElement>('res-exam-sel'); if (s) s.value = ex.examId; goTab('results'); renderResults(); }),
      makeBtn('تعديل', 'btn-outline btn-xs', () => loadExamForEdit(ex, false))
    );
    const det = document.createElement('details'); det.className = 'more-actions-drawer';
    det.innerHTML = '<summary><span>المزيد من أدوات الإدارة (معاينة، QR، رادار، نسخ، حذف)</span><span>▾</span></summary>';
    const rowMore = document.createElement('div'); rowMore.className = 'btn-row';
    rowMore.append(
      makeBtn('معاينة الأسئلة', 'btn-outline btn-xs', () => {
        const secs = ex.isMultiLevel && Array.isArray(ex.levels) && ex.levels.length
          ? ex.levels.map((lv) => ({ heading: lv.label + (lv.ageRange ? ' (' + lv.ageRange + ')' : ''), list: lv.questions || [] }))
          : [{ heading: ex.title, list: ex.questions || [] }];
        renderExamOverviewSheet('مراجعة: ' + ex.title, secs, url + '&preview=teacher');
      }),
      makeBtn('QR', 'btn-outline btn-xs', () => openQrModal(ex.title, url, ex)),
      makeBtn('رادار حي', 'btn-primary btn-xs', () => openLiveRadar(ex.examId, ex.title)),
      makeBtn(isAct ? 'إغلاق' : 'فتح', 'btn-outline btn-xs', () => void toggleExam(ex)),
      makeBtn('نسخ', 'btn-outline btn-xs', () => loadExamForEdit(ex, true)),
      makeBtn(ex.status === 'archived' ? 'إلغاء أرشفة' : 'أرشفة', 'btn-outline btn-xs', () => void archiveExam(ex)),
      makeBtn('فك جلسة', 'btn-outline btn-xs', () => clearExamSessionsPrompt(ex)),
      makeBtn('حذف', 'btn-danger btn-xs', () => deleteExam(ex))
    );
    det.appendChild(rowMore);
    card.append(row, det); wrap.appendChild(card);
  });
}
const renderBankDebounced = debounce(renderBank, 140);

async function toggleExam(ex: ExamRecord): Promise<void> {
  setBusy(true, 'جارٍ التحديث...');
  try {
    const next: 'active' | 'closed' = ex.status === 'active' ? 'closed' : 'active';
    await cloudPost({ action: 'toggleExam', examId: ex.examId, status: next });
    ex.status = next; saveExamsCache(); renderBank(); toast(next === 'active' ? 'تم فتح الاختبار.' : 'تم إغلاق الاختبار.');
  } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
}

function deleteExam(ex: ExamRecord): void {
  askConfirm('حذف الاختبار', 'سيُحذف «' + ex.title + '» مع جلساته ونتائجه. متابعة؟', 'حذف نهائي', async () => {
    setBusy(true, 'جارٍ الحذف...');
    try {
      await cloudPost({ action: 'deleteExam', examId: ex.examId, deleteResults: true });
      appState.exams = appState.exams.filter((x) => x.examId !== ex.examId);
      appState.results = appState.results.filter((r) => r.examId !== ex.examId);
      saveExamsCache(); saveResultsCache(); renderAllData(); toast('تم الحذف.');
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  });
}

function clearExamSessionsPrompt(ex: ExamRecord): void {
  askConfirm('فك الجلسات العالقة', 'فك الجلسات العالقة في «' + ex.title + '» لتمكين الطلاب المنقطعين من الدخول؟', 'فك الجلسات', async () => {
    setBusy(true, 'جارٍ فك الجلسات...');
    try {
      const res = await cloudPost({ action: 'clearSessions', examId: ex.examId, studentName: '' });
      toast('تم فك ' + Number(res.clearedCount || 0) + ' جلسة عالقة.');
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  });
}

async function archiveExam(ex: ExamRecord): Promise<void> {
  setBusy(true, 'جارٍ تحديث الحالة...');
  try {
    const next: 'archived' | 'closed' = ex.status === 'archived' ? 'closed' : 'archived';
    await cloudPost({ action: 'toggleExam', examId: ex.examId, status: next });
    ex.status = next; saveExamsCache(); renderBank(); toast(next === 'archived' ? 'تمت أرشفة الاختبار.' : 'تم استرجاع الاختبار من الأرشيف.');
  } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
}

function loadExamForEdit(ex: ExamRecord, dup = false): void {
  appState.editingExamId = dup ? null : ex.examId;
  appState.isMultiLevel = ex.isMultiLevel === true && Array.isArray(ex.levels) && ex.levels.length > 0;
  const em = $<HTMLInputElement>('ex-multi'); if (em) em.checked = appState.isMultiLevel;
  if (appState.isMultiLevel && ex.levels) {
    appState.draftLevels = { L1: [], L2: [], L3: [] };
    ex.levels.forEach((lv) => {
      if (appState.draftLevels[lv.id]) appState.draftLevels[lv.id] = JSON.parse(JSON.stringify(lv.questions || []));
      if (appState.settings.customLevels && appState.settings.customLevels[lv.id] && lv.label) {
        appState.settings.customLevels[lv.id] = { label: lv.label, ageRange: lv.ageRange || '' };
      }
    });
    syncLevelTabsUI();
  } else appState.draftQuestions = JSON.parse(JSON.stringify(ex.questions || []));
  const setV = (id: string, v: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = v; };
  setV('ex-title', dup ? (ex.title + ' (نسخة)') : (ex.title || '')); setV('ex-subject', ex.subject || ''); setV('ex-grade', ex.grade || '');
  setV('ex-duration', String(ex.durationMin || 15)); setV('ex-passage', ex.passage || '');
  const ac = ex.antiCheat;
  const setC = (id: string, v: boolean) => { const el = $<HTMLInputElement>(id); if (el) el.checked = v; };
  setV('ac-max-dev', String(ac?.maxStudentsPerDevice !== undefined ? ac.maxStudentsPerDevice : (ac?.allowSharedDevice === false ? 1 : 10)));
  setV('ac-draw-count', String(ac?.drawCount || 0));
  setV('ac-reject-over', String(ac?.rejectOvertimeMin || 0));
  setC('ac-warmup', Boolean(ac?.showWarmup));
  setC('ac-ask-sec', Boolean(ac?.askSection));
  setC('ac-fast-guess', ac?.detectFastGuess !== false);
  setC('ac-kids-audio', ac?.enableAudioRead !== false);
  setC('ac-triple', ac?.requireTripleName !== false);
  setC('ac-noretry', ac?.allowRetake !== true);
  setC('ac-show-score', ac?.showScoreToStudent !== false);
  setC('ac-show-card', ac?.showCardToStudent !== false);
  setC('ac-allow-back', Boolean(ac?.allowBackNav));
  setC('ac-shuffle', ac?.shuffleQuestions !== false);
  setC('ac-shuffle-opts', ac?.shuffleOptions !== false);
  setC('ac-show-timer', ac?.showTimer !== false);
  setC('ac-show-points', ac?.showPoints !== false);
  setC('ac-show-exp', ac?.showExplanation !== false);
  setC('ac-feedback', ac?.showFeedbackAfterSubmit !== false);
  setC('ac-practice', Boolean(ac?.practiceMode));
  setC('ac-pledge', Boolean(ac?.honorPledge));
  setC('ac-watermark', Boolean(ac?.screenWatermark));
  setC('ac-delay-fb', Boolean(ac?.delayFeedbackUntilClose));
  setC('ac-lock-stu-lv', Boolean(ac?.lockStudentLevelFromRoster));
  setV('ac-pass-mark', String(ac?.passMark || 60));
  setV('ac-per-q-sec', String(ac?.perQuestionSec || 0));
  setV('ac-maxwarn', String(ac?.maxWarnings !== undefined ? ac.maxWarnings : 2));
  setV('ac-pin', ac?.examPin || '');
  setV('ac-open', ac?.openAt || '');
  setV('ac-close', ac?.closeAt || '');
  setV('ac-end-msg', ac?.customEndMessage || '');
  setV('ac-allowed', Array.isArray(ac?.allowedNames) ? ac.allowedNames.join('\n') : '');
  const eb = $('ex-edit-banner'), eid = $('ex-edit-id'), bpt = $('btn-pub-txt');
  eb?.classList.toggle('hidden', dup); if (!dup && eid) eid.textContent = ex.examId;
  if (bpt) bpt.textContent = dup ? 'نشر النسخة الجديدة' : 'حفظ التعديلات على نفس الرابط';
  AppFacade.onToggleMultiLevel(); AppFacade.setExamsView('create'); AppFacade.setExamStep(2);
}

function getFilteredQBank() {
  const q = normAr($<HTMLInputElement>('qb-search')?.value || '');
  const subj = $<HTMLSelectElement>('qb-subj-sel')?.value || '';
  const qtype = $<HTMLSelectElement>('qb-type-sel')?.value || 'all';
  return appState.qBank.filter((it) => {
    if (subj && (it.subject || 'عام') !== subj) return false;
    if (qtype !== 'all' && it.type !== qtype) return false;
    if (q && !normAr(it.text + ' ' + (it.subject || '') + ' ' + (it.unit || '')).includes(q)) return false;
    return true;
  });
}

function renderQBank(): void {
  const subjSel = $<HTMLSelectElement>('qb-subj-sel');
  if (subjSel) {
    const prev = subjSel.value;
    const subjs = Array.from(new Set(appState.qBank.map((x) => (x.subject || 'عام').trim()).filter(Boolean))).sort();
    subjSel.innerHTML = '<option value="">جميع المواد (' + appState.qBank.length + ')</option>';
    subjs.forEach((s) => {
      const o = document.createElement('option');
      o.value = s;
      o.textContent = s + ' (' + appState.qBank.filter((x) => (x.subject || 'عام').trim() === s).length + ')';
      subjSel.appendChild(o);
    });
    if (subjs.includes(prev)) subjSel.value = prev;
  }

  const wrap = $('qb-list'); if (!wrap) return; wrap.innerHTML = '';
  const list = getFilteredQBank();
  if (!list.length) { wrap.innerHTML = '<div class="card empty">لا توجد أسئلة مطابقة في بنك الأسئلة — اضغط «للبنك» فوق أي سؤال لحفظه.</div>'; return; }
  const typeNames: Record<string, string> = { mcq: 'اختيار', tf: 'صح/خطأ', short: 'قصير', order: 'ترتيب', match: 'مطابقة' };
  list.slice(0, 60).forEach((it) => {
    const d = document.createElement('div'); d.className = 'item-card';
    d.innerHTML =
      '<div class="meta-row" style="margin-bottom:6px;">' +
      '<span class="meta-pill">' + esc(it.subject || 'عام') + '</span>' +
      '<span class="meta-pill">' + esc(typeNames[it.type] || it.type) + '</span>' +
      (it.unit ? '<span class="meta-pill">' + esc(it.unit.slice(0, 22)) + '</span>' : '') +
      '<span class="meta-pill">' + (it.points || 1) + ' د</span>' +
      '</div>' +
      '<div style="font-weight:800;margin-bottom:8px;font-size:0.84rem;">' + esc(it.text) + '</div>';
    const r = document.createElement('div'); r.className = 'btn-row';
    r.append(
      makeBtn('إدراج في الصانع', 'btn-primary btn-xs', () => { activeQRef().push(normalizeQuestion(it, activeQRef().length, 'QB')); AppFacade.setExamsView('create'); AppFacade.setExamStep(2); renderQuestionsEditor(); toast('تم الإدراج.'); }),
      makeBtn('حذف', 'btn-danger btn-xs', () => {
        const realIdx = appState.qBank.indexOf(it);
        if (realIdx >= 0) appState.qBank.splice(realIdx, 1);
        saveQBankOnly(); renderQBank();
        const c = $('qb-cnt'); if (c) c.textContent = String(appState.qBank.length);
      })
    );
    d.appendChild(r); wrap.appendChild(d);
  });
}

function openQrModal(title: string, url: string, exObj: ExamRecord): void {
  appState.qrExamObj = exObj;
  const qt = $('qr-title'), ql = $<HTMLInputElement>('qr-link');
  if (qt) qt.textContent = title || 'رمز QR للاختبار';
  if (ql) ql.value = url;
  const cv = $<HTMLCanvasElement>('qr-canvas');
  if (cv) {
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cv.width, cv.height);
    try {
      const mat = buildQrMatrix(url), N = mat.length, cell = Math.floor(cv.width / (N + 4));
      const off = Math.floor((cv.width - cell * N) / 2);
      ctx.fillStyle = '#060B16';
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (mat[r][c]) ctx.fillRect(off + c * cell, off + r * cell, cell, cell);
    } catch (_) {}
  }
  $('modal-qr')?.classList.remove('hidden');
}

function openLiveRadar(examId: string, title: string): void {
  appState.radarExamId = examId;
  const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
  t.textContent = 'رادار القاعة الحي — ' + (title || examId);
  b.innerHTML = '<div class="empty">جارٍ الاتصال بالخادم...</div>';
  $('modal-sheet')?.classList.remove('hidden');
  void refreshLiveRadar();
  stopLiveRadar();
  appState.radarTimer = window.setInterval(() => { void refreshLiveRadar(); }, 12000);
}

async function refreshLiveRadar(): Promise<void> {
  if (!appState.radarExamId) return;
  const b = $('ms-body'); if (!b) return;
  try {
    const d = await cloudPost({ action: 'liveMonitor', examId: appState.radarExamId }, 18000);
    const active = (Array.isArray(d.activeSessions) ? d.activeSessions : []) as Array<{ normName: string; expired: boolean; remainingSec: number }>;
    const subs = (Array.isArray(d.latestSubmissions) ? d.latestSubmissions : []) as Array<{ studentName: string; percentage: number }>;
    b.innerHTML = '<div class="alert alert-ok">آخر تحديث: ' + esc(d.serverTime || '') + ' • النشطون: ' + Number(d.activeCount || 0) + ' • المسلّمون: ' + Number(d.submittedCount || 0) + ' • المتوسط: ' + Number(d.avgPct || 0) + '%</div>' +
      '<h4 style="margin:8px 0 6px;font-size:0.86rem;">قيد الحل الآن (' + active.length + ')</h4>' +
      (active.length ? active.map((s) => '<div class="st-row"><span>' + esc(s.normName) + '</span><span class="badge ' + (s.expired ? 'b-bad' : 'b-ok') + '">' + (s.expired ? 'منتهٍ' : (Math.floor(s.remainingSec / 60) + 'د')) + '</span></div>').join('') : '<div class="muted" style="margin-bottom:10px;">لا توجد جلسات نشطة حالياً.</div>') +
      '<h4 style="margin:10px 0 6px;font-size:0.86rem;">أحدث التسليمات</h4>' +
      (subs.map((x) => '<div class="st-row"><span>' + esc(x.studentName) + '</span><span class="badge b-primary">' + x.percentage + '%</span></div>').join('') || '<div class="muted">لا توجد تسليمات بعد.</div>');
  } catch (err) { b.innerHTML = '<div class="alert alert-bad">' + esc((err as Error).message) + '</div>'; }
}

// ================= Rosters & All Data Render =================
function renderRosters(): void {
  const rc = $('ros-cnt'); if (rc) rc.textContent = String(appState.rosters.length);
  const sel = $<HTMLSelectElement>('ac-roster-sel');
  if (sel) {
    sel.innerHTML = '<option value="">— مفتوح للجميع بالاسم الثلاثي —</option>';
    appState.rosters.forEach((r) => { const o = document.createElement('option'); o.value = r.id; o.textContent = r.name + ' (' + r.names.length + ' طالب)'; sel.appendChild(o); });
  }
  const wrap = $('ros-list'); if (!wrap) return; wrap.innerHTML = '';
  if (!appState.rosters.length) { wrap.innerHTML = '<div class="muted">لا توجد صفوف محفوظة بعد.</div>'; return; }
  appState.rosters.forEach((ros) => {
    const d = document.createElement('div'); d.className = 'st-row';
    d.innerHTML = '<span><strong>' + esc(ros.name) + '</strong> (' + ros.names.length + ' طالب)</span>';
    const acts = document.createElement('div'); acts.style.cssText = 'display:flex;gap:5px;';
    acts.append(
      makeBtn('تعديل', 'btn-outline btn-xs', () => {
        appState.editingRosterId = ros.id;
        const rn = $<HTMLInputElement>('ros-name'), rns = $<HTMLTextAreaElement>('ros-names'), bs = $('btn-save-ros');
        if (rn) rn.value = ros.name; if (rns) rns.value = ros.names.join('\n'); if (bs) bs.textContent = 'حفظ التعديل';
      }),
      makeBtn('حذف', 'btn-danger btn-xs', () => { appState.rosters = appState.rosters.filter((x) => x.id !== ros.id); saveRostersOnly(); renderRosters(); })
    );
    d.appendChild(acts); wrap.appendChild(d);
  });
}


function getLmsRosterContext(): { dateStr: string; rosterId: string; rosterName: string; names: string[] } {
  const dateEl = $<HTMLInputElement>('lms-date');
  const today = new Date().toISOString().slice(0, 10);
  if (dateEl && !dateEl.value) dateEl.value = today;
  const dateStr = (dateEl?.value || '').trim() || today;

  const sel = $<HTMLSelectElement>('lms-roster-sel');
  const rosterId = sel?.value || '__auto__';
  if (rosterId !== '__auto__') {
    const ros = appState.rosters.find((r) => r.id === rosterId);
    if (ros) return { dateStr, rosterId: ros.id, rosterName: ros.name, names: ros.names.slice() };
  }
  const dir = buildCumulativeDirectory(appState.results, 'name', '');
  return {
    dateStr,
    rosterId: '__auto__',
    rosterName: 'جميع طلاب قاعدة البيانات',
    names: dir.map((d) => d.displayName)
  };
}

function renderAttendanceLms(): void {
  const sel = $<HTMLSelectElement>('lms-roster-sel');
  if (sel) {
    const prev = sel.value || '__auto__';
    sel.innerHTML = '<option value="__auto__">جميع طلاب قاعدة البيانات</option>';
    appState.rosters.forEach((r) => {
      const o = document.createElement('option');
      o.value = r.id;
      o.textContent = r.name + ' (' + r.names.length + ' طالب)';
      sel.appendChild(o);
    });
    if (prev === '__auto__' || appState.rosters.some((r) => r.id === prev)) sel.value = prev;
  }

  const { dateStr, rosterId, names } = getLmsRosterContext();
  const rec = getOrCreateAttendance(dateStr, rosterId);
  const badge = $('lms-summary-badge');
  const pCount = names.filter((n) => rec.present.includes(n)).length;
  const aCount = names.filter((n) => (rec.absent || []).includes(n)).length;
  const lCount = names.filter((n) => (rec.late || []).includes(n)).length;
  if (badge) badge.textContent = pCount + ' حاضر • ' + lCount + ' متأخر • ' + aCount + ' غائب';

  const wrap = $('lms-list');
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!names.length) {
    wrap.innerHTML = '<div class="empty">لا يوجد طلاب بعد — أضف صفاً من الإعدادات ← الصفوف، أو انتظر وصول نتائج الطلاب لتظهر تلقائياً هنا.</div>';
    return;
  }

  names.forEach((nm, idx) => {
    const status = getStudentAttendanceStatus(rec, nm);
    const stars = rec.merits[nm] || 0;
    const row = document.createElement('div');
    row.className = 'st-row';
    row.style.cssText = 'flex-wrap:wrap;gap:6px;';

    const left = document.createElement('div');
    left.style.cssText = 'flex:1;min-width:130px;font-weight:800;font-size:0.84rem;cursor:pointer;';
    left.textContent = (idx + 1) + '. ' + nm;
    left.onclick = () => openStudentProfile(nm);

    const ctrls = document.createElement('div');
    ctrls.className = 'att-pill-grp';

    const mkAtt = (lbl: string, stVal: AttendanceStatus, cls: string) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'att-btn' + (status === stVal ? (' ' + cls) : '');
      b.textContent = lbl;
      b.onclick = () => {
        haptic();
        setStudentAttendanceStatus(dateStr, rosterId, nm, stVal);
        renderAttendanceLms();
      };
      return b;
    };

    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = 'att-star-btn';
    starBtn.textContent = '⭐ ' + stars + ' +1';
    starBtn.onclick = () => {
      haptic();
      recordMeritPoint(rosterId, nm, 1, dateStr);
      renderAttendanceLms();
    };

    ctrls.append(
      mkAtt('حاضر', 'present', 'st-present'),
      mkAtt('متأخر', 'late', 'st-late'),
      mkAtt('غائب', 'absent', 'st-absent'),
      starBtn
    );
    row.append(left, ctrls);
    wrap.appendChild(row);
  });
}


async function refreshStorageMeter(): Promise<void> {
  const stInfo = $('set-storage-info');
  if (!stInfo) return;
  const m = await getStorageUsageSummary();
  stInfo.textContent =
    'قاعدة IndexedDB' + (m.persisted ? ' (دائمة ✓)' : '') + ': ' + m.idbEstKB + ' KB (' + m.idbKeys + ' سجل) • ذاكرة AI: ' + m.docCacheCount +
    ' ملف • احتياطي: ' + m.lsEstKB + ' KB';
}

function renderAllData(): void {
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
  setT('kpi-exams', String(appState.exams.length));
  setT('bank-cnt', String(appState.exams.length));
  setT('qb-cnt', String(appState.qBank.length));
  setT('kpi-subs', String(appState.results.length));
  const avg = appState.results.length ? Math.round(appState.results.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / appState.results.length) : 0;
  setT('kpi-avg', avg + '%');
  setT('kpi-top', String(appState.results.filter((r) => r.percentage >= 85).length));
  setT('home-ring-val', avg + '%');
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const passPct = appState.results.length
    ? Math.round((appState.results.filter((r) => (Number(r.percentage) || 0) >= passMark).length / appState.results.length) * 100)
    : 0;
  setT('home-pass-badge', 'نسبة النجاح: ' + passPct + '%');
  const ringFg = $('home-ring-fg');
  if (ringFg) {
    const circ = 251.3;
    ringFg.setAttribute('stroke-dashoffset', (circ - (circ * Math.min(100, avg)) / 100).toFixed(1));
  }
  const topWrap = $('home-top3-wrap');
  if (topWrap) {
    const topDir = buildCumulativeDirectory(appState.results, 'avg', '').slice(0, 3);
    topWrap.innerHTML = '';
    topWrap.classList.toggle('hidden', topDir.length === 0);
    const medals = ['🥇', '🥈', '🥉'];
    topDir.forEach((stRow, idx) => {
      const card = document.createElement('div');
      card.className = 'podium-mini-item' + (idx === 0 ? ' rank-1' : '');
      card.innerHTML =
        '<div class="podium-mini-medal">' + medals[idx] + '</div>' +
        '<div class="podium-mini-name">' + esc(stRow.displayName) + '</div>' +
        '<div class="podium-mini-pct">' + stRow.avgPct + '%</div>';
      card.onclick = () => openStudentProfile(stRow.displayName);
      topWrap.appendChild(card);
    });
  }

  const risks = detectAtRiskStudents(appState.results);
  const riskBox = $('home-at-risk');
  if (riskBox) {
    if (risks.length) {
      riskBox.innerHTML = '<strong>تنبيه متابعة مبكّر:</strong> ' + esc(risks[0].studentName) + ' تراجع من ' + risks[0].prevPct + '% إلى ' + risks[0].latestPct + '%.';
      riskBox.classList.remove('hidden');
    } else riskBox.classList.add('hidden');
  }

  const rec = $('home-recent');
  if (rec) {
    rec.innerHTML = appState.results.length ? '' : '<div class="empty">لا توجد أوراق طلاب بعد — اضغط أيقونة المزامنة بالأعلى أو افتح الإعدادات للتحقق من رابط Apps Script وكلمة المرور.</div>';
    appState.results.slice(0, 4).forEach((r) => rec.appendChild(buildResultCard(r, true)));
  }
  populateResultsExamFilter();
  renderResults();
  renderAutoClasses();
  renderAttendanceLms();
  renderBank();
  renderQBank();
  renderRosters();
  void refreshStorageMeter();
}

// ================= Questions Editor =================
function renderQuestionsEditor(): void {
  saveExamDraftLocal();
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
  setT('cnt-L1', String(appState.draftLevels.L1.length));
  setT('cnt-L2', String(appState.draftLevels.L2.length));
  setT('cnt-L3', String(appState.draftLevels.L3.length));
  const tot = appState.isMultiLevel ? (appState.draftLevels.L1.length + appState.draftLevels.L2.length + appState.draftLevels.L3.length) : appState.draftQuestions.length;
  setT('draft-cnt', String(tot));
  const arr = activeQRef();
  const totalPts = arr.reduce((s, q) => s + (Number(q.points) || 1), 0);
  setT('draft-pts', String(totalPts));
  const bpSum = $('ex-bp-summary');
  if (bpSum) {
    const idealMin = estimateIdealExamMinutes(arr, appState.activeLevel === 'L1');
    bpSum.textContent = arr.length + ' سؤال • ' + totalPts + ' درجة • الزمن المقترح ' + idealMin + ' د';
  }
  const bpMix = $('ex-bp-mix');
  if (bpMix) {
    const mcqs = arr.filter((q) => q.type === 'mcq').length;
    const tfs = arr.filter((q) => q.type === 'tf').length;
    const others = arr.length - mcqs - tfs;
    bpMix.textContent = arr.length ? ('اختيار ' + mcqs + ' • صح/خطأ ' + tfs + (others ? ' • متنوّع ' + others : '')) : 'جاهز للبناء';
  }
  $('btn-ex-undo')?.classList.toggle('hidden', !lastDeletedQuestion);

  const contentObj = appState.isMultiLevel
    ? { multiLevel: true, passage: $<HTMLTextAreaElement>('ex-passage')?.value || '', levels: getActiveLevelMeta().map((m) => ({ ...m, questions: appState.draftLevels[m.id] })) }
    : { passage: $<HTMLTextAreaElement>('ex-passage')?.value || '', questions: appState.draftQuestions };
  const sz = JSON.stringify(contentObj).length;
  setT('ex-size-bar', 'الحجم السحابي: ' + sz.toLocaleString('en-US') + ' / 48,000 حرف' + (sz > 44000 ? ' (سيُحفظ تلقائياً كملف Drive JSON!)' : ''));
  syncLevelTabsUI();
  const auditBar = $('ex-audit-bar');
  if (auditBar) {
    const mcqs = arr.filter((q) => q.type === 'mcq');
    const dist = [0, 0, 0, 0, 0];
    mcqs.forEach((q) => { if (q.correctIndex >= 0 && q.correctIndex < 5) dist[q.correctIndex]++; });
    const srcCtx = ($<HTMLTextAreaElement>('ex-source')?.value || '') + '\n' + ($<HTMLTextAreaElement>('ex-passage')?.value || '');
    const wList = auditQuestionsQuality(arr, appState.isMultiLevel ? appState.activeLevel : undefined, srcCtx);
    const maxOpt = mcqs.reduce((mx, q) => Math.max(mx, q.options.length), 4);
    const distTxt = ['أ', 'ب', 'ج', 'د', 'هـ'].slice(0, maxOpt).map((l, i) => l + ':' + dist[i]).join(' | ');
    auditBar.className = 'alert ' + (wList.length ? 'alert-warn' : 'alert-ok');
    auditBar.textContent = 'توزيع الإجابات (' + distTxt + ') • ' + (wList.length ? (wList.length + ' تنبيه جودة') : 'الجودة متوازنة ✓');
  }

  const wrap = $('ex-q-list'); if (!wrap) return; wrap.innerHTML = '';
  if (!arr.length) { wrap.innerHTML = '<div class="empty">لا توجد أسئلة بعد — ولّد بـ Gemini أو أضف سؤالاً يدوياً.</div>'; return; }

  arr.forEach((q, idx) => {
    const card = document.createElement('div'); card.className = 'q-card'; card.setAttribute('data-qtype', q.type); card.setAttribute('data-qtext', normAr(q.text + ' ' + (q.options || []).join(' ')));
    if (q.sourceQuote) {
      const qp = document.createElement('div'); qp.className = 'quote-pill';
      qp.textContent = 'الدليل من نص الدرس: ' + q.sourceQuote;
      card.appendChild(qp);
    }
    const hd = document.createElement('div'); hd.className = 'card-hd'; hd.style.marginBottom = '8px';
    hd.innerHTML = '<span class="badge b-primary">سؤال ' + (idx + 1) + ' • ' + esc(q.bloom) + '</span>';
    const ops = document.createElement('div'); ops.style.cssText = 'display:flex;gap:4px;flex-wrap:wrap;';
    ops.append(
      makeBtn('▲', 'btn-outline btn-xs', () => { if (idx > 0) { const t = arr[idx - 1]; arr[idx - 1] = arr[idx]; arr[idx] = t; renderQuestionsEditor(); } }),
      makeBtn('▼', 'btn-outline btn-xs', () => { if (idx < arr.length - 1) { const t = arr[idx + 1]; arr[idx + 1] = arr[idx]; arr[idx] = t; renderQuestionsEditor(); } }),
      makeBtn('🔊', 'btn-outline btn-xs', () => speakQuestionPreview(q)),
      makeBtn('نسخ', 'btn-outline btn-xs', () => {
        const clone = normalizeQuestion(JSON.parse(JSON.stringify(q)), arr.length, q.id.split('_')[0] || 'Q', q.options?.length || 4);
        arr.splice(idx + 1, 0, clone);
        renderQuestionsEditor();
        toast('تم نسخ السؤال بنجاح.');
      }),
      makeBtn('✂️ مباشر', 'btn-gold btn-xs', () => void runTransformQ(idx, 'directify')),
      makeBtn('تشكيل', 'btn-outline btn-xs', () => void runTransformQ(idx, 'diacritize')),
      makeBtn('استبدال', 'btn-outline btn-xs', () => void runTransformQ(idx, 'replace')),
      makeBtn('للبنك', 'btn-outline btn-xs', () => { appState.qBank.unshift({ ...JSON.parse(JSON.stringify(q)), subject: ($<HTMLInputElement>('ex-subject')?.value || '').trim() || 'عام', unit: ($<HTMLInputElement>('ex-title')?.value || '').trim(), levelTag: appState.isMultiLevel ? appState.activeLevel : '' }); saveQBankOnly(); const c = $('qb-cnt'); if (c) c.textContent = String(appState.qBank.length); toast('حُفظ السؤال في بنك الأسئلة.'); }),
      makeBtn('صورة', 'btn-outline btn-xs', () => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = async () => { if (inp.files?.[0]) { q.imageUrl = sanitizeMediaUrl(await uploadQuestionImageToDrive(inp.files[0])); renderQuestionsEditor(); } };
        inp.click();
      }),
      makeBtn(q.audioUrl ? 'صوت ✓' : 'تسجيل صوت', 'btn-outline btn-xs', () => void toggleTeacherVoiceRecording((u) => { q.audioUrl = u; renderQuestionsEditor(); })),
      makeBtn('حذف', 'btn-danger btn-xs', () => {
        lastDeletedQuestion = { q: JSON.parse(JSON.stringify(q)), idx, level: appState.isMultiLevel ? appState.activeLevel : null };
        arr.splice(idx, 1); renderQuestionsEditor(); toast('تم حذف السؤال (يمكنك التراجع).');
      })
    );
    hd.appendChild(ops); card.appendChild(hd);

    // Restored Question Type Selector & Points Input!
    const metaRow = document.createElement('div'); metaRow.className = 'grid-2'; metaRow.style.marginBottom = '8px';
    const typeSel = document.createElement('select'); typeSel.className = 'select';
    typeSel.innerHTML = '<option value="mcq">اختيار من متعدد</option><option value="tf">صح أو خطأ</option><option value="short">إجابة قصيرة</option><option value="order">ترتيب تسلسلي</option><option value="match">مطابقة أزواج</option>';
    typeSel.value = q.type;
    typeSel.onchange = () => {
      q.type = typeSel.value as typeof q.type;
      if (q.type === 'tf') { q.options = ['صح', 'خطأ']; q.correctIndex = 0; }
      else if (q.type === 'mcq' && q.options.length < 4) { q.options = ['', '', '', '']; q.correctIndex = 0; }
      else if (q.type === 'order' && !q.items.length) { q.items = ['الخطوة 1', 'الخطوة 2', 'الخطوة 3']; q.options = []; }
      else if (q.type === 'match' && !q.pairs.length) { q.pairs = [{ left: '', right: '' }, { left: '', right: '' }]; q.options = []; }
      renderQuestionsEditor();
    };
    const ptsIn = document.createElement('input'); ptsIn.className = 'input'; ptsIn.type = 'number'; ptsIn.min = '1'; ptsIn.max = '20'; ptsIn.value = String(q.points || 1);
    ptsIn.oninput = () => { q.points = Math.max(1, Number(ptsIn.value) || 1); saveExamDraftLocal(); setT('draft-pts', String(arr.reduce((s, x) => s + (Number(x.points) || 1), 0))); };
    metaRow.append(typeSel, ptsIn); card.appendChild(metaRow);

    const mbar = document.createElement('div'); mbar.className = 'math-bar';
    [['كسر', 'frac(1,2)'], ['جذر', 'sqrt(16)'], ['تربيع', '^2'], ['×', ' × '], ['÷', ' ÷ '], ['π', 'π']].forEach(([l, tok]) => {
      const k = document.createElement('button'); k.type = 'button'; k.className = 'math-key'; k.textContent = l;
      k.onclick = () => { q.text = (q.text || '') + ' ' + tok; renderQuestionsEditor(); };
      mbar.appendChild(k);
    });
    card.appendChild(mbar);

    const ta = document.createElement('textarea'); ta.className = 'textarea'; ta.style.cssText = 'min-height:54px;margin-bottom:6px;'; ta.value = q.text;
    const mathPrev = document.createElement('div'); mathPrev.className = 'muted'; mathPrev.style.cssText = 'font-size:0.82rem;margin-bottom:7px;color:var(--primary);';
    const updateMathPrev = () => {
      const hasMath = /(frac\(|sqrt\(|\^\d)/i.test(q.text);
      mathPrev.classList.toggle('hidden', !hasMath);
      if (hasMath) mathPrev.innerHTML = 'معاينة المعادلة: ' + formatMathPreviewHtml(q.text);
    };
    updateMathPrev();
    ta.oninput = () => { q.text = ta.value; updateMathPrev(); saveExamDraftLocal(); };
    card.append(ta, mathPrev);

    if (q.type === 'short') {
      const ans = document.createElement('input'); ans.className = 'input'; ans.style.marginBottom = '6px'; ans.placeholder = 'الإجابة الصحيحة'; ans.value = q.correctAnswer;
      ans.oninput = () => { q.correctAnswer = ans.value; saveExamDraftLocal(); };
      const acc = document.createElement('input'); acc.className = 'input'; acc.style.marginBottom = '6px'; acc.placeholder = 'إجابات بديلة مقبولة (مفصولة بفاصلة)'; acc.value = (q.acceptedAnswers || []).join(', ');
      acc.oninput = () => { q.acceptedAnswers = acc.value.split(/[,،]/).map((s) => s.trim()).filter(Boolean); saveExamDraftLocal(); };
      card.append(ans, acc);
    } else if (q.type === 'order') {
      (q.items || []).forEach((it, ii) => {
        const row = document.createElement('div'); row.className = 'opt-row';
        const inp = document.createElement('input'); inp.className = 'input'; inp.value = it; inp.placeholder = 'الخطوة ' + (ii + 1);
        inp.oninput = () => { q.items[ii] = inp.value; saveExamDraftLocal(); };
        row.append(inp, makeBtn('×', 'btn-danger btn-xs', () => { q.items.splice(ii, 1); renderQuestionsEditor(); }));
        card.appendChild(row);
      });
      card.appendChild(makeBtn('+ إضافة خطوة ترتيب', 'btn-outline btn-xs', () => { q.items.push(''); renderQuestionsEditor(); }));
    } else if (q.type === 'match') {
      (q.pairs || []).forEach((pr, pi) => {
        const g = document.createElement('div'); g.className = 'grid-2'; g.style.marginBottom = '6px';
        const l = document.createElement('input'); l.className = 'input'; l.value = pr.left || ''; l.placeholder = 'العمود أ #' + (pi + 1); l.oninput = () => { pr.left = l.value; saveExamDraftLocal(); };
        const r = document.createElement('input'); r.className = 'input'; r.value = pr.right || ''; r.placeholder = 'المقابل الصحيح'; r.oninput = () => { pr.right = r.value; saveExamDraftLocal(); };
        g.append(l, r); card.appendChild(g);
      });
      card.appendChild(makeBtn('+ إضافة زوج مطابقة', 'btn-outline btn-xs', () => { q.pairs.push({ left: '', right: '' }); renderQuestionsEditor(); }));
    } else {
      (q.options || []).forEach((o, oi) => {
        const row = document.createElement('div'); row.className = 'opt-row';
        const rad = document.createElement('input'); rad.type = 'radio'; rad.name = 'qc_' + q.id; rad.className = 'opt-radio'; rad.checked = q.correctIndex === oi;
        rad.onchange = () => { q.correctIndex = oi; saveExamDraftLocal(); };
        const inp = document.createElement('input'); inp.className = 'input'; inp.value = o;
        inp.oninput = () => { q.options[oi] = inp.value; saveExamDraftLocal(); };
        row.append(rad, inp); card.appendChild(row);
      });
    }

    const exp = document.createElement('input'); exp.className = 'input'; exp.style.marginTop = '6px'; exp.placeholder = 'الشرح التربوي للإجابة (يظهر في المراجعة)'; exp.value = q.explanation || '';
    exp.oninput = () => { q.explanation = exp.value; saveExamDraftLocal(); }; card.appendChild(exp);
    wrap.appendChild(card);
  });
}

async function runTransformQ(idx: number, mode: 'diacritize' | 'deeper' | 'simpler' | 'replace' | 'directify'): Promise<void> {
  const arr = activeQRef(), q = arr[idx]; if (!q) return;
  setBusy(true, 'جارٍ تحسين السؤال...');
  try {
    arr[idx] = await transformSingleQuestion(q, mode, ($<HTMLTextAreaElement>('ex-source')?.value) || '');
    renderQuestionsEditor(); toast('تم تحديث السؤال.');
  } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
}

// ================= Award Studio (Single + Podium 3D + Visual Journey) =================

let activeAwardToolTab: 'designs' | 'ai' | 'data' | 'export' | '' = 'designs';
let activeAwardDesignFam: AwardDesignFamily = 'all';
let awardDesignSearchQ = '';
let activeAwardColorCat: CardPaletteCat = 'all';
let awardColorSearchQ = '';
let lastAwDesignKey = '';
let lastAwColorKey = '';

interface HonorUndoSnap {
  designId: string;
  paletteId: string;
  mascotId: string;
  font: string;
  fontScale: number;
  signMode: HonorSignMode;
  note: string;
  customTitle: string;
  customSub: string;
}

const honorUndoStack: HonorUndoSnap[] = [];
let honorFavsCache: HonorFavoriteCombo[] = [];

function pushHonorUndo(): void {
  honorUndoStack.push({
    designId: appState.awardDesignId,
    paletteId: appState.awardPaletteId,
    mascotId: appState.awardMascotId,
    font: appState.awardFont || 'Cairo',
    fontScale: appState.awardFontScale || 1,
    signMode: appState.awardSignMode || 'school',
    note: $<HTMLInputElement>('aw-note')?.value || '',
    customTitle: (document.getElementById('aw-custom-title') as HTMLInputElement | null)?.value || '',
    customSub: (document.getElementById('aw-custom-sub') as HTMLInputElement | null)?.value || ''
  });
  if (honorUndoStack.length > 20) honorUndoStack.shift();
}

function undoHonorEdit(): void {
  const prev = honorUndoStack.pop();
  if (!prev) { toast('لا توجد خطوة سابقة للتراجع.', 'info'); return; }
  haptic();
  appState.awardDesignId = prev.designId;
  appState.awardPaletteId = prev.paletteId;
  appState.awardMascotId = prev.mascotId;
  appState.awardFont = prev.font;
  appState.awardFontScale = prev.fontScale;
  appState.awardSignMode = prev.signMode;
  const nEl = $<HTMLInputElement>('aw-note'); if (nEl) nEl.value = prev.note;
  const tEl = (document.getElementById('aw-custom-title') as HTMLInputElement | null); if (tEl) tEl.value = prev.customTitle;
  const sEl = (document.getElementById('aw-custom-sub') as HTMLInputElement | null); if (sEl) sEl.value = prev.customSub;
  syncHonorDesignControlsUI();
  renderAward100DesignsGrid();
  renderAwardMascotsStrip();
  renderAward100ColorsGrid();
  renderAwardNow();
  toast('↩ تم التراجع عن آخر تعديل.', 'ok');
}

function syncHonorDesignControlsUI(): void {
  const fSel = (document.getElementById('aw-font') as HTMLSelectElement | null); if (fSel) fSel.value = appState.awardFont || 'Cairo';
  const fsIn = (document.getElementById('aw-fscale') as HTMLInputElement | null); if (fsIn) fsIn.value = String(appState.awardFontScale || 1);
  const fsLbl = document.getElementById('aw-fscale-lbl'); if (fsLbl) fsLbl.textContent = Math.round((appState.awardFontScale || 1) * 100) + '%';
  const smSel = (document.getElementById('aw-sign-mode') as HTMLSelectElement | null); if (smSel) smSel.value = appState.awardSignMode || 'school';
  const v = appState.awardVisibility || { showMeter: true, showStars: true, showMascot: true, showDelta: true, showCorrectWrong: true, showQr: true };
  const setChk = (id: string, val: boolean) => { const el = $<HTMLInputElement>(id); if (el) el.checked = val; };
  setChk('aw-show-meter', v.showMeter !== false);
  setChk('aw-show-stars', v.showStars !== false);
  setChk('aw-show-mascot', v.showMascot !== false);
  setChk('aw-show-delta', v.showDelta !== false);
  setChk('aw-show-cw', v.showCorrectWrong !== false);
  setChk('aw-show-qr', v.showQr !== false);
}

function onHonorDesignChange(field: 'ratio' | 'font' | 'fontScale' | 'signMode', val: string): void {
  pushHonorUndo();
  if (field === 'font') appState.awardFont = val || 'Cairo';
  else if (field === 'fontScale') {
    appState.awardFontScale = Math.max(0.8, Math.min(1.3, Number(val) || 1));
    const lbl = document.getElementById('aw-fscale-lbl'); if (lbl) lbl.textContent = Math.round(appState.awardFontScale * 100) + '%';
  } else if (field === 'signMode') {
    appState.awardSignMode = (val as HonorSignMode) || 'school';
  }
  renderAwardNow();
}

function nudgeHonorFontScale(delta: number): void {
  const cur = Number(appState.awardFontScale) || 1;
  const next = Math.max(0.8, Math.min(1.3, Number((cur + delta).toFixed(2))));
  appState.awardFontScale = next;
  const fsIn = (document.getElementById('aw-fscale') as HTMLInputElement | null); if (fsIn) fsIn.value = String(next);
  const lbl = document.getElementById('aw-fscale-lbl'); if (lbl) lbl.textContent = Math.round(next * 100) + '%';
  renderAwardNow();
}

function onHonorVisToggle(key: keyof HonorVisibilityFlags, checked: boolean): void {
  haptic();
  appState.awardVisibility = { ...appState.awardVisibility, [key]: Boolean(checked) };
  renderAwardNow();
}

function renderHonorFavoritesBar(): void {
  const bar = document.getElementById('aw-fav-bar');
  if (!bar) return;
  if (!honorFavsCache.length) { bar.classList.add('hidden'); bar.innerHTML = ''; return; }
  bar.classList.remove('hidden');
  bar.innerHTML = '';
  honorFavsCache.forEach((fav) => {
    const ch = document.createElement('button');
    ch.type = 'button';
    ch.className = 'cs-fav-chip';
    ch.textContent = '⭐ ' + fav.label;
    ch.onclick = () => {
      pushHonorUndo();
      appState.awardDesignId = fav.designId;
      appState.awardPaletteId = fav.paletteId;
      appState.awardMascotId = fav.mascotId;
      appState.awardFont = fav.font || 'Cairo';
      syncHonorDesignControlsUI();
      renderAward100DesignsGrid();
      renderAwardMascotsStrip();
      renderAward100ColorsGrid();
      renderAwardNow();
    };
    bar.appendChild(ch);
  });
}

async function toggleHonorFavorite(): Promise<void> {
  haptic();
  const key = appState.awardDesignId + '|' + appState.awardPaletteId + '|' + appState.awardMascotId;
  const idx = honorFavsCache.findIndex((f) => (f.designId + '|' + f.paletteId + '|' + f.mascotId) === key);
  if (idx >= 0) {
    honorFavsCache.splice(idx, 1);
    toast('تمت إزالة التوليفة من المفضلة.', 'info');
  } else {
    const dName = AWARD_DESIGNS_100.find((d) => d.id === appState.awardDesignId)?.name || 'بطاقة';
    honorFavsCache.unshift({
      id: 'HFAV_' + Date.now().toString(36),
      designId: appState.awardDesignId,
      paletteId: appState.awardPaletteId,
      mascotId: (appState.awardMascotId || 'auto') as AwardMascotId,
      font: appState.awardFont || 'Cairo',
      label: dName.slice(0, 18)
    });
    honorFavsCache = honorFavsCache.slice(0, 12);
    toast('⭐ تم حفظ توليفة بطاقة التكريم في المفضلة!', 'ok');
  }
  await saveHonorFavorites(honorFavsCache);
  renderHonorFavoritesBar();
}

async function aiAutoDesignHonorCard(): Promise<void> {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || '',
    grade: (document.getElementById('aw-grade') as HTMLInputElement | null)?.value || ''
  });
  const tone = ((document.getElementById('aw-ai-tone') as HTMLSelectElement | null)?.value || 'warm') as HonorAiTone;
  pushHonorUndo();
  setBusy(true, '✨ جارٍ تصميم بطاقة التكريم كاملة بالذكاء الاصطناعي...');
  try {
    const res = await aiAutoDesignHonorCardWithAI(ctx, tone, (m) => setBusy(true, m));
    appState.awardDesignId = res.designId;
    appState.awardPaletteId = res.paletteId;
    appState.awardMascotId = res.mascotId;
    const tEl = (document.getElementById('aw-custom-title') as HTMLInputElement | null); if (tEl && res.customTitle) tEl.value = res.customTitle;
    const nEl = $<HTMLInputElement>('aw-note'); if (nEl) nEl.value = res.phrase;
    activeAwardDesignFam = 'all';
    renderAward100DesignsGrid();
    renderAwardMascotsStrip();
    renderAward100ColorsGrid();
    renderAwardNow();
    toast('✅ ' + res.summary, 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

function setAwardToolTab(tab: 'designs' | 'ai' | 'data' | 'export' | ''): void {
  haptic();
  activeAwardToolTab = activeAwardToolTab === tab && tab !== '' ? '' : tab;
  if (!document.getElementById('aw-tbtn-designs')) {
    $('aw-pane-designs')?.classList.toggle('hidden', appState.awardMode !== 'single');
    $('aw-pane-data')?.classList.remove('hidden');
    if (appState.awardMode === 'single') renderAwardFullArtStylesGrid();
    return;
  }
  (['designs', 'ai', 'data', 'export'] as const).forEach((t) => {
    $('aw-pane-' + t)?.classList.toggle('hidden', t !== activeAwardToolTab);
    $('aw-tbtn-' + t)?.classList.toggle('active', t === activeAwardToolTab);
  });
  if (activeAwardToolTab === 'designs') {
    renderAward20DirectionsStrip();
    renderAward100DesignsGrid();
    renderAwardMascotsStrip();
    renderAward100ColorsGrid();
    renderHonorFavoritesBar();
    syncHonorDesignControlsUI();
  }
}

function renderAward100DesignsGrid(): void {
  const cats = document.getElementById('aw-design-cats');
  const grid = document.getElementById('aw-designs-grid');
  if (!grid) return;
  const key = activeAwardDesignFam + '|' + awardDesignSearchQ;
  if (lastAwDesignKey !== key || !grid.childElementCount) {
    lastAwDesignKey = key;
    if (cats) {
      cats.innerHTML = '';
      AWARD_DESIGN_FAMILIES.forEach((f) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-cat-pill' + (activeAwardDesignFam === f.id ? ' active' : '');
        b.textContent = f.icon + ' ' + f.name;
        b.onclick = () => { activeAwardDesignFam = f.id; renderAward100DesignsGrid(); };
        cats.appendChild(b);
      });
    }
    const list = AWARD_DESIGNS_100.filter((d) => {
      if (activeAwardDesignFam !== 'all' && d.family !== activeAwardDesignFam) return false;
      if (awardDesignSearchQ && !d.name.toLowerCase().includes(awardDesignSearchQ)) return false;
      return true;
    });
    const cnt = document.getElementById('aw-design-count');
    if (cnt) cnt.textContent = list.length + ' / 100 بطاقة';
    grid.innerHTML = '';
    const frag = document.createDocumentFragment();
    list.forEach((d) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.awd = d.id;
      b.className = 'cs-fmt-btn' + (appState.awardDesignId === d.id ? ' active' : '');
      b.innerHTML = '<span style="font-size:1.08rem;flex-shrink:0;">' + d.icon + '</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(d.name) + '</span>';
      b.onclick = () => {
        haptic();
        appState.awardDesignId = d.id;
        appState.awardPaletteId = d.defaultPalette;
        appState.awardMascotId = d.defaultMascot;
        renderAward100DesignsGrid();
        renderAwardNow();
      };
      frag.appendChild(b);
    });
    grid.appendChild(frag);
  } else {
    grid.querySelectorAll<HTMLButtonElement>('.cs-fmt-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.awd === appState.awardDesignId);
    });
  }
}

function renderAwardMascotsStrip(): void {
  const strip = document.getElementById('aw-mascots-strip');
  if (!strip) return;
  strip.innerHTML = '';
  AWARD_MASCOTS_16.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'aw-mascot-pill' + (appState.awardMascotId === m.id ? ' active' : '');
    b.textContent = m.emoji + ' ' + m.name;
    b.onclick = () => {
      haptic();
      appState.awardMascotId = m.id;
      appState.awardAiMascotDataUrl = '';
  appState.awardFullArtDataUrl = '';
      if (!appState.awardDesignId || !appState.awardDesignId.startsWith('aw_')) appState.awardDesignId = 'aw_011';
      renderAwardMascotsStrip();
      renderAwardNow();
    };
    strip.appendChild(b);
  });
}

function renderAward100ColorsGrid(): void {
  const cats = document.getElementById('aw-color-cats');
  const grid = document.getElementById('aw-colors-grid');
  if (!grid) return;
  const key = activeAwardColorCat + '|' + awardColorSearchQ;
  if (lastAwColorKey !== key || !grid.childElementCount) {
    lastAwColorKey = key;
    if (cats) {
      cats.innerHTML = '';
      CARD_PALETTE_CATS.forEach((c) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cs-cat-pill' + (activeAwardColorCat === c.id ? ' active' : '');
        b.textContent = c.name;
        b.onclick = () => { activeAwardColorCat = c.id; renderAward100ColorsGrid(); };
        cats.appendChild(b);
      });
    }
    const list = CARD_PALETTES_100.filter((p) => {
      if (activeAwardColorCat !== 'all' && p.cat !== activeAwardColorCat) return false;
      if (awardColorSearchQ && !p.name.toLowerCase().includes(awardColorSearchQ)) return false;
      return true;
    });
    const cnt = document.getElementById('aw-color-count');
    if (cnt) cnt.textContent = list.length + ' / 100 لون';
    grid.innerHTML = '';
    const frag = document.createDocumentFragment();
    list.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.awc = p.id;
      b.className = 'cs-theme-btn' + (appState.awardPaletteId === p.id ? ' active' : '');
      b.innerHTML = '<span class="cs-swatch" style="background:' + p.swatch + ';"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(p.name) + '</span>';
      b.onclick = () => {
        haptic();
        appState.awardPaletteId = p.id;
        if (!appState.awardDesignId || !appState.awardDesignId.startsWith('aw_')) appState.awardDesignId = 'aw_001';
        renderAward100ColorsGrid();
        renderAwardNow();
      };
      frag.appendChild(b);
    });
    grid.appendChild(frag);
  } else {
    grid.querySelectorAll<HTMLButtonElement>('.cs-theme-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.awc === appState.awardPaletteId);
    });
  }
}

function searchAwardDesigns100(q: string): void {
  awardDesignSearchQ = String(q || '').trim().toLowerCase();
  renderAward100DesignsGrid();
}

function searchAwardColors100(q: string): void {
  awardColorSearchQ = String(q || '').trim().toLowerCase();
  renderAward100ColorsGrid();
}

function stepAwardStudent(delta: number): void {
  const sel = $<HTMLSelectElement>('aw-student-pick');
  if (!sel || sel.options.length <= 1) return;
  const curIdx = Math.max(0, sel.selectedIndex);
  const maxIdx = sel.options.length - 1;
  const nextIdx = curIdx === 0 ? 1 : Math.max(1, Math.min(maxIdx, curIdx + delta));
  sel.selectedIndex = nextIdx;
  onAwardStudentPick(sel.value);
}

function randomizeAward100x100(): void {
  haptic();
  let pool = AWARD_DESIGNS_100;
  if (appState.awardMode === 'single' && appState.awardTarget) {
    const ctx = buildExamCardContext(appState.awardTarget as StudentResult, appState.results, appState.exams);
    const sameCat = AWARD_DESIGNS_100.filter((x) => x.family === ctx.recommendedCategory || x.family === 'completion');
    if (sameCat.length) pool = sameCat;
  }
  const d = pool[Math.floor(Math.random() * pool.length)];
  const p = CARD_PALETTES_100[Math.floor(Math.random() * CARD_PALETTES_100.length)];
  const mascots = AWARD_MASCOTS_16.slice(1);
  const m = mascots[Math.floor(Math.random() * mascots.length)];
  appState.awardDesignId = d.id;
  appState.awardPaletteId = p.id;
  appState.awardMascotId = m.id;
  appState.awardAiMascotDataUrl = '';
  renderAward100DesignsGrid();
  renderAwardMascotsStrip();
  renderAward100ColorsGrid();
  renderAwardNow();
  toast('🎲 ' + d.name + ' • ' + p.name + ' • ' + m.emoji, 'ok');
}

function updateAwardExamContextBar(r: StudentResult): void {
  const bar = $('aw-exam-ctx-bar');
  if (!bar) return;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || '',
    grade: (document.getElementById('aw-grade') as HTMLInputElement | null)?.value || '',
    examDate: (document.getElementById('aw-date') as HTMLInputElement | null)?.value || ''
  });
  const parts: string[] = [
    'التصنيف: ' + ctx.tier.labelAr + ' (' + ctx.percentage + '%)',
    'الدرجة: ' + ctx.score + '/' + ctx.totalPoints
  ];
  if (ctx.correctCount !== null && ctx.wrongCount !== null) {
    parts.push('صحيحة ' + ctx.correctCount + ' • خاطئة ' + ctx.wrongCount);
  }
  if (ctx.previousResult && ctx.deltaPct !== null) {
    parts.push(
      ctx.comparable
        ? (ctx.deltaPct >= 0 ? 'تحسّن +' + ctx.deltaPct + '% عن السابق' : 'فرق ' + ctx.deltaPct + '% عن السابق')
        : 'السابق: ' + ctx.previousResult.percentage + '% (مادة/مستوى مختلف)'
    );
  }
  bar.textContent = '📊 ' + parts.join('  •  ');
}

function checkTeacherAwardApprovalGate(): boolean {
  if (appState.awardMode !== 'single') return true;
  if (appState.settings.requireAwardApproval === false) return true;
  const approved = Boolean($<HTMLInputElement>('aw-teacher-approved')?.checked);
  if (!approved) {
    activeAwardToolTab = '';
    setAwardToolTab('export');
    toast('⚠️ فعّل خيار «اعتماد المعلم للبطاقة» قبل إرسالها أو مشاركتها.', 'warn');
    return false;
  }
  return true;
}

async function saveCurrentAwardRecord(): Promise<void> {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || '',
    grade: (document.getElementById('aw-grade') as HTMLInputElement | null)?.value || '',
    examDate: (document.getElementById('aw-date') as HTMLInputElement | null)?.value || ''
  });
  const approved = Boolean($<HTMLInputElement>('aw-teacher-approved')?.checked);
  const noteVal = ($<HTMLInputElement>('aw-note')?.value || '').trim();
  await saveAwardToAchievementLog({
    submissionId: r.submissionId || '',
    studentName: ctx.studentName,
    examId: ctx.examId,
    examTitle: ctx.examTitle,
    subject: ctx.subject,
    grade: ctx.grade,
    score: ctx.score,
    totalPoints: ctx.totalPoints,
    percentage: ctx.percentage,
    deltaPct: ctx.comparable ? ctx.deltaPct : null,
    category: ctx.recommendedCategory,
    designId: appState.awardDesignId || 'aw_001',
    paletteId: appState.awardPaletteId || 'emerald_andalus',
    mascotId: appState.awardMascotId || 'auto',
    phrase: noteVal || ctx.tier.labelAr,
    approvedByTeacher: approved
  });
  toast('✅ تم حفظ بطاقة النتيجة في سجل إنجازات ' + ctx.studentName + '!', 'ok');
}

async function openAwardAchievementHistory(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '📜 سجل بطاقات إنجازات الاختبارات المحفوظة';
  b.innerHTML = '<div class="muted">جارٍ تحميل السجل...</div>';
  $('modal-sheet')?.classList.remove('hidden');

  const list = await listStudentAchievementLog();
  b.innerHTML = '';
  if (!list.length) {
    b.innerHTML = '<div class="empty">لا توجد بطاقات محفوظة بعد — اختر بطاقة نتيجة اختبار واضغط «💾 حفظ بسجل إنجازات الطالب».</div>';
    return;
  }
  list.slice(0, 60).forEach((item) => {
    const row = document.createElement('div');
    row.className = 'snap-card';
    row.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
        '<strong>' + esc(item.studentName) + '</strong>' +
        '<span class="badge ' + (item.approvedByTeacher ? 'b-ok' : 'b-warn') + '">' +
          item.percentage + '% (' + item.score + '/' + item.totalPoints + ')' + (item.approvedByTeacher ? ' • معتمدة ✓' : ' • مسودة') +
        '</span>' +
      '</div>' +
      '<div class="muted" style="font-size:0.73rem;">' + esc(item.examTitle) + ' • ' + esc(item.subject) +
        (typeof item.deltaPct === 'number' && item.deltaPct > 0 ? ' • تحسّن +' + item.deltaPct + '%' : '') +
      '</div>';
    b.appendChild(row);
  });
}


function convertCardsToExam(): void {
  const conv = getConvertedQuizFromCardDeck();
  if (!conv.questions.length) {
    toast('لا توجد نقاط كافية في البطاقات لتحويلها لأسئلة — أضف نقاطاً أو ولّد بطاقات أولاً.', 'warn');
    return;
  }
  appState.isMultiLevel = false;
  appState.draftQuestions = conv.questions;
  const tEl = $<HTMLInputElement>('ex-title'); if (tEl) tEl.value = conv.title;
  const sEl = $<HTMLInputElement>('ex-subject'); if (sEl) sEl.value = conv.subject;
  goTab('exams');
  AppFacade.setExamsView('create');
  AppFacade.setExamStep(2);
  renderQuestionsEditor();
  toast('✅ تم تحويل البطاقات إلى ' + conv.questions.length + ' سؤال جاهز للمراجعة والنشر!', 'ok');
}

function runActiveAwardQualityAudit(): void {
  if (appState.awardMode !== 'single' || !appState.awardTarget) {
    toast('فحص الجودة متاح لبطاقات نتائج الاختبارات الفردية.', 'info');
    return;
  }
  const r = appState.awardTarget as StudentResult;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || '',
    grade: (document.getElementById('aw-grade') as HTMLInputElement | null)?.value || '',
    examDate: (document.getElementById('aw-date') as HTMLInputElement | null)?.value || ''
  });
  const rep = auditExamAwardCardQuality(
    ctx,
    (document.getElementById('aw-custom-title') as HTMLInputElement | null)?.value || '',
    $<HTMLInputElement>('aw-note')?.value || '',
    appState.awardPaletteId || 'emerald_andalus'
  );
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🩺 فحص جودة بطاقة نتيجة الاختبار (' + rep.score + '%)';
  b.innerHTML =
    '<div class="alert ' + (rep.passed ? 'alert-ok' : 'alert-warn') + '" style="margin-bottom:10px;">' +
      '<strong>' + (rep.passed ? '✅ البطاقة جاهزة للاعتماد والتصدير' : '⚠️ يرجى معالجة الملاحظات قبل الإرسال') + '</strong>' +
      ' • التباين: ' + rep.contrastTitle + ':1 / ' + rep.contrastBody + ':1' +
    '</div>' +
    rep.checks.map((c) =>
      '<div class="snap-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '<div><strong>' + (c.passed ? '✅ ' : '⚠️ ') + esc(c.label) + '</strong><div class="muted" style="font-size:0.72rem;">' + esc(c.detail) + '</div></div>' +
        '<span class="badge ' + (c.passed ? 'b-ok' : 'b-warn') + '">' + (c.passed ? 'سليم' : 'مراجعة') + '</span>' +
      '</div>'
    ).join('');
  $('modal-sheet')?.classList.remove('hidden');
}

function openBatchAwardsStudioModal(): void {
  const list = getFilteredResults();
  const val = validateBatchExamResultsForAwards(list);
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '📦 استوديو التكريم الجماعي المدقّق (' + val.validResults.length + ' طالب)';
  b.innerHTML = '';

  const top = document.createElement('div');
  top.className = 'alert ' + (val.validResults.length ? 'alert-ok' : 'alert-warn');
  top.style.marginBottom = '10px';
  const catsHtml = Object.entries(val.categoryCounts).map(([k, v]) => esc(k) + ': ' + v).join(' • ');
  top.innerHTML =
    '<strong>نتائج صالحة للتكريم: ' + val.validResults.length + ' من ' + val.total + '</strong>' +
    (catsHtml ? '<div style="font-size:0.74rem;margin-top:4px;">' + catsHtml + '</div>' : '');
  b.appendChild(top);

  if (val.issues.length) {
    const warn = document.createElement('div');
    warn.className = 'alert alert-warn';
    warn.style.marginBottom = '10px';
    warn.innerHTML = '<strong>⚠️ سجلات مُستبعدة/مُعلّمة لحماية دقة الأسماء:</strong><br/>' + val.issues.slice(0, 8).map((x) => '• ' + esc(x)).join('<br/>');
    b.appendChild(warn);
  }

  const acts = document.createElement('div');
  acts.className = 'grid-2';
  acts.style.marginBottom = '10px';
  acts.append(
    makeBtn('📦 تصدير كل البطاقات PNG ZIP', 'btn-primary btn-sm', () => { closeModal('modal-sheet'); void AppFacade.exportPassingCardsIndividualPngZip(); }),
    makeBtn('🖨️ طباعة جماعية 4 بطاقات/A4', 'btn-gold btn-sm', () => { closeModal('modal-sheet'); void AppFacade.export4UpA4CardsPrint(); })
  );
  b.appendChild(acts);

  val.validResults.slice(0, 20).forEach((r) => {
    const row = document.createElement('div');
    row.className = 'snap-card';
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;';
    row.innerHTML =
      '<div><strong>' + esc(r.studentName) + '</strong><div class="muted" style="font-size:0.72rem;">' + esc(r.examTitle) + ' • ' + r.score + '/' + r.totalPoints + '</div></div>' +
      '<span class="badge b-primary">' + r.percentage + '%</span>';
    row.onclick = () => { closeModal('modal-sheet'); openAwardModal(r); };
    b.appendChild(row);
  });

  $('modal-sheet')?.classList.remove('hidden');
}

function applySmartAwardAI(): void {
  haptic();
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || '',
    grade: (document.getElementById('aw-grade') as HTMLInputElement | null)?.value || ''
  });
  const pick = smartSelectExamCard(ctx);
  appState.awardDesignId = pick.designId;
  appState.awardPaletteId = pick.paletteId;
  appState.awardMascotId = pick.mascotId;
  activeAwardDesignFam = pick.category;
  const noteEl = $<HTMLInputElement>('aw-note');
  if (noteEl) noteEl.value = pick.phrase;
  renderAward100DesignsGrid();
  renderAwardMascotsStrip();
  renderAward100ColorsGrid();
  renderAwardNow();
  toast('✨ ' + pick.summary, 'ok');
}

async function generateAwardPraiseAI(): Promise<void> {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || ''
  });
  setBusy(true, '✍️ جارٍ صياغة رسالة تشجيعية لنتيجة الاختبار بالذكاء...');
  try {
    const txt = await generateAwardPraiseWithAI({
      studentName: ctx.studentName,
      examTitle: ctx.examTitle,
      subject: ctx.subject,
      score: ctx.score,
      totalPoints: ctx.totalPoints,
      percentage: ctx.percentage,
      deltaPct: ctx.comparable ? ctx.deltaPct : null,
      tone: ((document.getElementById('aw-ai-tone') as HTMLSelectElement | null)?.value || 'warm') as HonorAiTone,
      onProgress: (m) => setBusy(true, m)
    });
    const noteEl = $<HTMLInputElement>('aw-note');
    if (noteEl) noteEl.value = txt;
    renderAwardNow();
    toast('✅ تم توليد العبارة التشجيعية وتطبيقها على البطاقة!', 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

async function generateAwardMascotAI(): Promise<void> {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  setBusy(true, '🎨 جارٍ توليد شخصية كرتونية 3D مخصّصة بالذكاء الاصطناعي...');
  try {
    const out = await generateAwardMascotWithAI({
      mascotId: (appState.awardMascotId || 'auto') as AwardMascotId,
      percentage: Number(r.percentage) || 0,
      examTitle: r.examTitle || '',
      artStyle: ((document.getElementById('aw-ai-style') as HTMLSelectElement | null)?.value || 'pixar3d') as HonorAiArtStyle,
      onProgress: (m) => setBusy(true, m)
    });
    appState.awardAiMascotDataUrl = out.dataUrl;
    if (!appState.awardDesignId || !appState.awardDesignId.startsWith('aw_')) appState.awardDesignId = 'aw_001';
    renderAwardNow();
    toast('✅ تم توليد ودمج الشخصية الكرتونية 3D (' + out.provider + ') بنجاح!', 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

let activeAwardArchCat: AwardArchCat = 'all';

function filterAwardArchCat(cat: AwardArchCat): void {
  haptic();
  activeAwardArchCat = cat;
  (['all', 'encourage', 'honor', 'badges'] as const).forEach((c) => {
    $('aw-cat-' + c)?.classList.toggle('active', c === cat);
  });
  renderAwardArchStrip();
}

function populateAwardStudentPicker(current: StudentResult): void {
  const sel = $<HTMLSelectElement>('aw-student-pick');
  if (sel) {
    sel.innerHTML = '<option value="__manual__">✍️ إدخال اسم الطالب والعلامة يدوياً</option>';
    const validRes = (appState.results || []).filter((x) => x.studentName && String(x.studentName).trim());
    validRes.slice(0, 120).forEach((res, idx) => {
      const o = document.createElement('option');
      o.value = String(idx);
      const frac = Number(res.totalPoints) > 0 ? (res.score + '/' + res.totalPoints) : '';
      o.textContent = res.studentName + ' — ' + res.percentage + '%' + (frac ? ' (' + frac + ')' : '') + ' • ' + (res.examTitle || '').slice(0, 22);
      sel.appendChild(o);
    });
    const matchIdx = validRes.findIndex((x) => x.submissionId && x.submissionId === current.submissionId);
    sel.value = matchIdx >= 0 ? String(matchIdx) : '__manual__';
  }
  const setV = (id: string, val: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = val; };
  setV('aw-st-name', current.studentName || '');
  setV('aw-exam-title', current.examTitle || '');
  setV('aw-score-val', String(Number.isFinite(Number(current.score)) ? current.score : 10));
  setV('aw-score-max', String(Number(current.totalPoints) > 0 ? current.totalPoints : 10));
  setV('aw-score-pct', String(Math.max(0, Math.min(100, Math.round(Number(current.percentage) || 0)))));
  const ctx = buildExamCardContext(current, appState.results, appState.exams);
  setV('aw-subject', ctx.subject);
  setV('aw-grade', ctx.grade);
  setV('aw-date', ctx.examDate);
  updateAwardExamContextBar(current);
}


function resetAwardTransientOverrides(): void {
  const clearVal = (id: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = ''; };
  clearVal('aw-note');
  clearVal('aw-custom-title');
  clearVal('aw-custom-sub');
  const ps = (document.getElementById('aw-praise-sel') as HTMLSelectElement | null);
  if (ps) ps.value = '';
  const ap = $<HTMLInputElement>('aw-teacher-approved');
  if (ap) ap.checked = false;
  appState.awardAiMascotDataUrl = '';
}

function toggleAwardPreviewZoom(): void {
  haptic();
  requestAnimationFrame(() => renderAwardNow());
}

function onAwardStudentPick(val: string): void {
  if (val === '__manual__') {
    $<HTMLInputElement>('aw-st-name')?.focus();
    return;
  }
  const validRes = (appState.results || []).filter((x) => x.studentName && String(x.studentName).trim());
  const picked = validRes[Number(val)];
  if (!picked) return;
  const copy: StudentResult = { ...picked };
  resetAwardTransientOverrides();
  appState.awardMode = 'single';
  appState.awardTarget = copy;
  populateAwardStudentPicker(copy);
  const tit = $('aw-title'); if (tit) tit.textContent = 'بطاقة تكريم: ' + copy.studentName;
  renderAwardNow();
}

function onAwardDataInput(changed: 'name' | 'exam' | 'score' | 'max' | 'pct'): void {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  const nameIn = $<HTMLInputElement>('aw-st-name');
  const examIn = $<HTMLInputElement>('aw-exam-title');
  const scIn = $<HTMLInputElement>('aw-score-val');
  const mxIn = $<HTMLInputElement>('aw-score-max');
  const pctIn = $<HTMLInputElement>('aw-score-pct');

  r.studentName = (nameIn?.value || '').trim() || 'الطالب المتميّز';
  r.examTitle = (examIn?.value || '').trim() || 'اختبار التميّز';

  if (changed === 'score' || changed === 'max') {
    const sc = Math.max(0, Number(scIn?.value || 0));
    const mx = Math.max(1, Number(mxIn?.value || 10));
    const pct = Math.max(0, Math.min(100, Math.round((sc / mx) * 100)));
    r.score = sc;
    r.totalPoints = mx;
    r.percentage = pct;
    r.gradeLabel = resolveGradeLabel(pct);
    if (pctIn) pctIn.value = String(pct);
  } else if (changed === 'pct') {
    const pct = Math.max(0, Math.min(100, Math.round(Number(pctIn?.value || 0))));
    const mx = Math.max(1, Number(mxIn?.value || 10));
    const sc = Number(((pct / 100) * mx).toFixed(1));
    r.percentage = pct;
    r.score = sc;
    r.totalPoints = mx;
    r.gradeLabel = resolveGradeLabel(pct);
    if (scIn) scIn.value = String(sc);
  }
  const tit = $('aw-title'); if (tit) tit.textContent = 'بطاقة نتيجة: ' + r.studentName;
  updateAwardExamContextBar(r);
  renderAwardNow();
}

function renderAwardArchStrip(): void {
  const strip = document.getElementById('aw-arch-strip'); if (!strip) return; strip.innerHTML = '';
  AWARD_ARCHS.forEach((a) => {
    if (appState.awardMode === 'group' && a.id !== 'podium_honor') return;
    if (appState.awardMode === 'single' && a.id === 'podium_honor') return;
    if (appState.awardMode === 'single' && activeAwardArchCat !== 'all' && a.cat !== activeAwardArchCat) return;
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'chip-btn' + (appState.awardArch === a.id ? ' active' : ''); b.textContent = a.name;
    b.onclick = () => { haptic(); appState.awardDesignId = ''; appState.awardArch = a.id as AwardArchId; renderAwardArchStrip(); renderAwardNow(); };
    strip.appendChild(b);
  });
}


function syncAwardModalModeChrome(mode: 'single' | 'group' | 'journey'): void {
  const isSingle = mode === 'single';
  document.getElementById('aw-launch-hub')?.classList.toggle('hidden', !isSingle);
  $('aw-student-nav')?.classList.toggle('hidden', !isSingle);
  $('aw-exam-ctx-bar')?.classList.toggle('hidden', !isSingle);
  document.getElementById('aw-tbtn-ai')?.classList.toggle('hidden', !isSingle);
  document.getElementById('aw-tbtn-designs')?.classList.toggle('hidden', !isSingle);
  document.getElementById('aw-tbtn-data')?.classList.toggle('hidden', !isSingle);
  if (!isSingle) {
    activeAwardToolTab = '';
    setAwardToolTab('export');
  }
}



let activeAwardTpl20Cat: AwardTpl20Cat = 'all';

function filterAwardTpl20Cat(cat: AwardTpl20Cat): void {
  haptic();
  activeAwardTpl20Cat = cat;
  renderAwardTemplates20Grid();
}

function renderAwardTemplates20Grid(): void {
  const catsEl = document.getElementById('aw-tpl20-cats');
  const gridEl = document.getElementById('aw-tpl20-grid');
  if (catsEl) {
    catsEl.innerHTML = '';
    AWARD_TPL20_CATS.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-cat-pill' + (activeAwardTpl20Cat === c.id ? ' active' : '');
      b.textContent = c.name;
      b.onclick = () => filterAwardTpl20Cat(c.id);
      catsEl.appendChild(b);
    });
  }
  if (gridEl) {
    const list = AWARD_DIRECTIONS_20.filter((d) => activeAwardTpl20Cat === 'all' || d.cat === activeAwardTpl20Cat);
    const cntEl = document.getElementById('aw-tpl20-count');
    if (cntEl) cntEl.textContent = list.length + ' قالب';
    gridEl.innerHTML = '';
    const frag = document.createDocumentFragment();
    list.forEach((d) => {
      const pal = getCardPaletteById(d.paletteId);
      const isAct = appState.awardDesignId === d.designId && appState.awardPaletteId === d.paletteId;
      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.adId = d.id;
      card.className = 'tpl20-card' + (isAct ? ' active' : '');
      card.innerHTML =
        '<div class="tpl20-preview" style="background:linear-gradient(135deg,' + pal.bg + ' 0%,' + pal.bg2 + ' 100%);border-color:' + pal.accent + ';">' +
          '<span class="tpl20-ico">' + d.icon + '</span>' +
          '<span class="tpl20-dots">' +
            '<span class="tpl20-dot" style="background:' + pal.accent + ';"></span>' +
            '<span class="tpl20-dot" style="background:' + pal.accent2 + ';"></span>' +
            '<span class="tpl20-dot" style="background:' + pal.cardBg + ';"></span>' +
          '</span>' +
        '</div>' +
        '<div class="tpl20-name">' + esc(d.name) + '</div>' +
        '<div class="tpl20-sub">' + esc(d.desc) + '</div>';
      card.onclick = () => applyAwardDirectionById(d.id);
      frag.appendChild(card);
    });
    gridEl.appendChild(frag);
  }
}

function renderAward20DirectionsStrip(): void {
  renderAwardTemplates20Grid();
  const strip = document.getElementById('aw-directions-strip');
  if (!strip) return;
  strip.innerHTML = '';
  AWARD_DIRECTIONS_20.forEach((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cs-dir-chip' + (appState.awardDesignId === d.designId && appState.awardPaletteId === d.paletteId ? ' active' : '');
    b.title = d.desc;
    b.textContent = d.icon + ' ' + d.name;
    b.onclick = () => applyAwardDirectionById(d.id);
    strip.appendChild(b);
  });
}

function applyAwardDirectionById(dirId: string): void {
  const d = AWARD_DIRECTIONS_20.find((x) => x.id === dirId);
  if (!d) return;
  haptic();
  pushHonorUndo();
  appState.awardDesignId = d.designId;
  appState.awardPaletteId = d.paletteId;
  appState.awardFont = d.font;
  appState.awardVisibility = { ...appState.awardVisibility, showMascot: d.showMascot };
  const rat = $<HTMLSelectElement>('aw-ratio');
  if (rat) rat.value = d.ratio;
  syncHonorDesignControlsUI();
  renderAward20DirectionsStrip();
  renderAward100DesignsGrid();
  renderAward100ColorsGrid();
  renderAwardNow();
  toast('🏛️ تم تطبيق اتجاه «' + d.name + '» بنجاح!', 'ok');
}

function awardHubFocusCategory(cat: AwardDesignFamily): void {
  haptic();
  activeAwardDesignFam = cat;
  activeAwardToolTab = '';
  setAwardToolTab('designs');
  renderAward100DesignsGrid();
}

function openStructuredAwardOrchestrationModal(): void {
  if (appState.awardMode !== 'single' || !appState.awardTarget) {
    toast('التوجيه المنظّم متاح لبطاقات نتائج الاختبارات الفردية.', 'info');
    return;
  }
  const r = appState.awardTarget as StudentResult;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || '',
    grade: (document.getElementById('aw-grade') as HTMLInputElement | null)?.value || ''
  });
  const plan = runStructuredAwardOrchestration(ctx, $<HTMLInputElement>('aw-note')?.value || '');
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '✨ خطة التوجيه التصميمي المنظّمة (Phase 4 Pipeline)';
  b.innerHTML =
    '<div class="alert alert-ok" style="margin-bottom:8px;">' +
      '<strong>الاتجاه الموصى به: ' + plan.recommendedDirection.icon + ' ' + esc(plan.recommendedDirection.name) + '</strong>' +
      ' • الملاءمة: ' + plan.suitabilityScore + '%' +
    '</div>' +
    '<div class="snap-card"><strong>الجمهور المستهدف:</strong> ' + esc(plan.audienceLabel) + '<br/><strong>الهدف التصميمي:</strong> ' + esc(plan.designIntent) + '</div>' +
    '<div class="snap-card"><strong>مراحل التحقق المنفّذة:</strong><br/>' + plan.stagesCompleted.map((s) => '✓ ' + esc(s)).join('<br/>') + '</div>' +
    '<div class="snap-card"><strong>العبارة المقترحة:</strong><br/>' + esc(plan.phrase) + '</div>';

  const row = document.createElement('div');
  row.className = 'grid-2';
  row.style.marginTop = '10px';
  row.append(
    makeBtn('✓ اعتماد وتطبيق الخطة', 'btn-primary btn-sm', () => {
      closeModal('modal-sheet');
      applyAwardDirectionById(plan.recommendedDirection.id);
      const nEl = $<HTMLInputElement>('aw-note');
      if (nEl) nEl.value = plan.phrase;
      renderAwardNow();
    }),
    makeBtn('إبقاء تصميمي الحالي', 'btn-outline btn-sm', () => closeModal('modal-sheet'))
  );
  b.appendChild(row);
  $('modal-sheet')?.classList.remove('hidden');
}

async function saveCurrentAwardAsPersonalTemplate(): Promise<void> {
  const name = await askPrompt({
    title: 'حفظ كقالب تكريم شخصي',
    message: 'أدخل اسماً لقالب شهادة الاختبار الشخصي لاستخدامه في أي وقت:',
    defaultValue: 'قالبي الملكي للاختبارات',
    okText: 'حفظ القالب'
  });
  if (!name || !name.trim()) return;
  const saved = await saveAwardPersonalTemplate({
    name: name.trim().slice(0, 32),
    designId: appState.awardDesignId || 'aw_001',
    paletteId: appState.awardPaletteId || 'emerald_andalus',
    mascotId: (appState.awardMascotId || 'auto') as AwardMascotId,
    font: appState.awardFont || 'Cairo',
    fontScale: appState.awardFontScale || 1,
    signMode: appState.awardSignMode || 'school',
    ratio: $<HTMLSelectElement>('aw-ratio')?.value || '1:1'
  });
  toast('⭐ تم حفظ القالب الشخصي «' + saved.name + '» بنجاح!', 'ok');
}

async function openAwardPersonalTemplatesModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '⭐ قوالب التكريم الشخصية المحفوظة';
  const list = await listAwardPersonalTemplates();
  b.innerHTML = '';
  if (!list.length) {
    b.innerHTML = '<div class="empty">لا توجد قوالب شخصية بعد — افتح تبويب «تصدير وسجل» واضغط «⭐ حفظ كقالب شخصي».</div>';
  } else {
    list.forEach((tpl) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;';
      row.innerHTML = '<div><strong>⭐ ' + esc(tpl.name) + '</strong><div class="muted" style="font-size:0.72rem;">' + esc(tpl.font) + ' • ' + esc(tpl.ratio) + '</div></div>';
      row.appendChild(makeBtn('تطبيق', 'btn-primary btn-xs', () => {
        pushHonorUndo();
        appState.awardDesignId = tpl.designId;
        appState.awardPaletteId = tpl.paletteId;
        appState.awardMascotId = tpl.mascotId;
        appState.awardFont = tpl.font;
        appState.awardFontScale = tpl.fontScale;
        appState.awardSignMode = tpl.signMode;
        const rat = $<HTMLSelectElement>('aw-ratio');
        if (rat) rat.value = tpl.ratio;
        syncHonorDesignControlsUI();
        renderAward20DirectionsStrip();
        renderAward100DesignsGrid();
        renderAward100ColorsGrid();
        renderAwardNow();
        closeModal('modal-sheet');
        toast('✅ تم تطبيق قالبك الشخصي «' + tpl.name + '»!', 'ok');
      }));
      b.appendChild(row);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

async function downloadAwardJpeg(): Promise<void> {
  if (!appState.awardTarget) return;
  const q = getPreferredExportQuality('aw-export-res');
  const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
  const { W, H } = dimsForRatio(ratio);
  const pr = Math.min(resolveExportPixelRatio(W, H, q), 3.5);
  setBusy(true, 'جارٍ حفظ البطاقة بصيغة JPEG...');
  try {
    const o = await captureOpticalCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage, 'image/jpeg', pr);
    triggerBlobDownload(new Blob([dataUrlToUint8(o.dataUrl) as BlobPart], { type: 'image/jpeg' }), 'Tawhid_Honor_' + o.W + 'x' + o.H + '.jpg');
    toast('✅ تم حفظ بطاقة التكريم بصيغة JPEG (' + o.W + '×' + o.H + ')!', 'ok');
  } finally {
    setBusy(false);
  }
}



function convertEnterpriseToExam(): void {
  const conv = getEnterpriseFlashcardQuizPayload();
  if (!conv.questions.length) {
    toast('اكتب السؤال والإجابة في البطاقة التعليمية أولاً.', 'warn');
    return;
  }
  appState.isMultiLevel = false;
  appState.draftQuestions = conv.questions;
  const tEl = $<HTMLInputElement>('ex-title'); if (tEl) tEl.value = conv.title;
  const sEl = $<HTMLInputElement>('ex-subject'); if (sEl) sEl.value = conv.subject;
  goTab('exams');
  AppFacade.setExamsView('create');
  AppFacade.setExamStep(2);
  renderQuestionsEditor();
  toast('✅ تم تحويل البطاقة إلى سؤال جاهز في صانع الاختبارات!', 'ok');
}

function openCurrentStudentInEnterpriseStudio(): void {
  const r = appState.awardMode === 'single' ? (appState.awardTarget as StudentResult | null) : null;
  closeModal('modal-award');
  goTab('studio');
  if (r) {
    loadStudentIntoEnterpriseStudio({
      studentName: r.studentName,
      examTitle: r.examTitle,
      score: r.score,
      totalPoints: r.totalPoints,
      subject: $<HTMLInputElement>('aw-subject')?.value || r.examTitle
    });
  }
}

function convertFullArtToExam(): void {
  const conv = getFullArtQuizPayload();
  if (!conv.questions.length) {
    toast('اكتب نقاط البوستر أولاً لتحويلها إلى أسئلة اختبار.', 'warn');
    return;
  }
  appState.isMultiLevel = false;
  appState.draftQuestions = conv.questions;
  const tEl = $<HTMLInputElement>('ex-title'); if (tEl) tEl.value = conv.title;
  const sEl = $<HTMLInputElement>('ex-subject'); if (sEl) sEl.value = conv.subject;
  goTab('exams');
  AppFacade.setExamsView('create');
  AppFacade.setExamStep(2);
  renderQuestionsEditor();
  toast('✅ تم تحويل نقاط البوستر إلى ' + conv.questions.length + ' سؤال جاهز للنشر!', 'ok');
}

function renderAwardFullArtStylesGrid(): void {
  const grid = $('aw-art-styles-grid');
  if (!grid) return;
  const curId = appState.awardArtStyleId || 'aw_pixar_hero';
  grid.innerHTML = '';
  const frag = document.createDocumentFragment();
  AWARD_FULL_ART_STYLES_10.forEach((st) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.awArt = st.id;
    b.className = 'ap-style-card' + (curId === st.id ? ' active' : '');
    b.innerHTML =
      '<div class="ap-style-banner" style="background:linear-gradient(135deg,' + st.swatchA + ' 0%,' + st.swatchB + ' 100%);border-color:' + st.accent + ';">' +
        '<span style="font-size:1.2rem;line-height:1;">' + st.icon + '</span>' +
        '<span style="width:12px;height:12px;border-radius:50%;background:' + st.accent + ';"></span>' +
      '</div>' +
      '<div class="ap-style-name">' + esc(st.name) + '</div>' +
      '<div class="ap-style-sub">' + esc(st.subtitle) + '</div>';
    b.onclick = () => {
      haptic();
      appState.awardArtStyleId = st.id;
      const rSel = $<HTMLSelectElement>('aw-ratio');
      if (rSel) rSel.value = st.defaultRatio;
      renderAwardFullArtStylesGrid();
    };
    frag.appendChild(b);
  });
  grid.appendChild(frag);
}

async function generateFullArtAwardNow(): Promise<void> {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || ''
  });
  const ratio = ($<HTMLSelectElement>('aw-ratio')?.value || '4:5') as '4:5' | '1:1' | '9:16';
  setBusy(true, '🎨 جارٍ رسم بطاقة التكريم المصوّرة بالذكاء (Nano Banana Pro)...');
  try {
    const res = await generateFullArtAwardPosterAI({
      ctx,
      styleId: appState.awardArtStyleId || 'aw_pixar_hero',
      ratio,
      customNote: $<HTMLInputElement>('aw-note')?.value || '',
      hideScore: appState.awardHideScore,
      onProgress: (m) => setBusy(true, m)
    });
    appState.awardFullArtDataUrl = res.dataUrl;
    renderAwardNow();
    toast('✅ تم توليد بطاقة التكريم المصوّرة بنجاح (' + res.provider + ')!', 'ok');
  } catch (err) {
    toast((err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
}

async function copyFullArtAwardPrompt(): Promise<void> {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  const ctx = buildExamCardContext(r, appState.results, appState.exams, {
    subject: $<HTMLInputElement>('aw-subject')?.value || ''
  });
  const prompt = buildFullArtAwardPrompt({
    ctx,
    styleId: appState.awardArtStyleId || 'aw_pixar_hero',
    ratio: $<HTMLSelectElement>('aw-ratio')?.value || '4:5',
    customNote: $<HTMLInputElement>('aw-note')?.value || '',
    hideScore: appState.awardHideScore
  });
  await copyText(prompt, '📋 تم نسخ الأمر الاحترافي لبطاقة التكريم — الصقه في Gemini ثم أدرج الصورة هنا!');
}

async function importFullArtAwardFromPhone(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(new Error('تعذّرت قراءة الصورة.'));
    fr.readAsDataURL(file);
  });
  appState.awardFullArtDataUrl = dataUrl;
  renderAwardNow();
  toast('✅ تم إدراج بطاقة التكريم المصوّرة — جاهزة للمشاركة والحفظ!', 'ok');
}

function openAwardModal(r: StudentResult): void {
  const copy: StudentResult = { ...r };
  resetAwardTransientOverrides();
  appState.awardMode = 'single'; appState.awardTarget = copy; appState.awardPage = 0;
  appState.awardArch =
    copy.levelId === 'L1'
      ? (appState.settings.defaultCertL1 || 'sprout_garden')
      : copy.levelId === 'L2'
        ? (appState.settings.defaultCertL2 || 'crystal_slab')
        : (appState.settings.defaultCertL3 || 'royal_laurel');
  const tit = $('aw-title'); if (tit) tit.textContent = 'بطاقة تكريم: ' + copy.studentName;
  $('aw-student-editor')?.classList.remove('hidden');
  document.getElementById('aw-cat-strip')?.classList.remove('hidden');
  document.getElementById('aw-note-wrap')?.classList.remove('hidden'); $('aw-pager')?.classList.add('hidden');
  const smartPick = smartMatchAwardCombo(copy.percentage, copy.examTitle, copy.levelId, copy);
  appState.awardDesignId = smartPick.designId;
  appState.awardPaletteId = smartPick.paletteId;
  appState.awardMascotId = smartPick.mascotId;
  activeAwardDesignFam = 'all';
  activeAwardArchCat = 'all';
  (['all', 'encourage', 'honor', 'badges'] as const).forEach((c) => $('aw-cat-' + c)?.classList.toggle('active', c === 'all'));
  syncAwardModalModeChrome('single');
  populateAwardStudentPicker(copy);
  renderAwardFullArtStylesGrid();
  syncHonorDesignControlsUI();
  void listHonorFavorites().then((list) => { honorFavsCache = list; renderHonorFavoritesBar(); });
  activeAwardToolTab = '';
  setAwardToolTab('designs');
  renderAwardArchStrip(); renderAwardNow();
  $('modal-award')?.classList.remove('hidden');
}

function openPodiumHonorRoll(): void {
  const list = getFilteredResults();
  if (!list.length) { toast('لا توجد نتائج طلاب بعد.'); return; }
  const ranked = list.slice().sort((a, b) => (b.percentage - a.percentage) || ((a.timeSpentSec || 9999) - (b.timeSpentSec || 9999)));
  const ex = appState.exams.find((e) => e.examId === ($<HTMLSelectElement>('res-exam-sel')?.value || ''));
  appState.awardMode = 'group'; appState.awardArch = 'podium_honor'; appState.awardPage = 0;
  appState.awardTarget = { title: ex ? ex.title : ('أوائل اختبارات ' + appState.settings.schoolName), list: ranked };
  const tit = $('aw-title'); if (tit) tit.textContent = 'منصة الشرف ثلاثية الأبعاد (' + ranked.length + ' طالب)';
  $('aw-student-editor')?.classList.add('hidden'); document.getElementById('aw-cat-strip')?.classList.add('hidden'); document.getElementById('aw-note-wrap')?.classList.add('hidden');
  const rat = $<HTMLSelectElement>('aw-ratio'); if (rat) rat.value = '4:5';
  syncAwardModalModeChrome('group');
  renderAwardArchStrip(); renderAwardNow();
  $('modal-award')?.classList.remove('hidden');
}

function openVisualJourneyCard(studentName: string): void {
  const norm = normAr(studentName);
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm).slice(0, 6).reverse();
  if (!hist.length) { toast('لا توجد سجلات لهذا الطالب.'); return; }
  appState.awardMode = 'journey'; appState.awardTarget = { studentName, history: hist };
  const tit = $('aw-title'); if (tit) tit.textContent = 'مسار تطور الطالب: ' + studentName;
  document.getElementById('aw-note-wrap')?.classList.add('hidden'); $('aw-pager')?.classList.add('hidden');
  syncAwardModalModeChrome('journey');
  renderAwardArchStrip(); renderAwardNow();
  $('modal-award')?.classList.remove('hidden');
}

function renderAwardNow(): void {
  if (!appState.awardTarget) return;
  const ratio = ($<HTMLSelectElement>('aw-ratio')?.value) || '1:1';
  document.getElementById('aw-skill-wrap')?.classList.toggle('hidden', appState.awardArch !== 'skill_badge');
  const { totalPages } = mountLiveCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage);
  $('aw-pager')?.classList.toggle('hidden', appState.awardMode !== 'group' || totalPages <= 1);
  const pt = $('aw-pager-txt'); if (pt) pt.textContent = 'صفحة ' + (appState.awardPage + 1) + ' من ' + totalPages;
  document.getElementById('aw-bg-clr')?.classList.toggle('hidden', !appState.awardBgImg && !appState.awardBgDataUrl && !appState.awardAiMascotDataUrl);
}

// ================= Cloud Sync (NEVER swallows errors invisibly!) =================
async function syncAll(showMsg: boolean): Promise<void> {
  const errBanner = $('warn-sync-err');
  if (navigator.onLine === false) { if (showMsg) toast('الهاتف غير متصل بالإنترنت.'); return; }
  await flushOfflineQueue();
  if (!String(appState.settings.adminKey || '').trim()) {
    if (showMsg) { toast('أدخل كلمة مرور المعلم السرية في الإعدادات أولاً.'); goTab('settings'); }
    return;
  }
  $('btn-sync')?.classList.add('spinning');
  setTopProgress(true);
  if (!appState.results.length) renderHomeSkeleton();
  try {
    const dash = await cloudPost({ action: 'syncDashboard' }, 24000);
    const prevResCnt = appState.results.length;
    const cloudExams = Array.isArray(dash.exams) ? (dash.exams as ExamRecord[]) : [];
    const cloudResults = Array.isArray(dash.results) ? (dash.results as StudentResult[]) : [];
    if (cloudExams.length > 0 || appState.exams.length === 0) appState.exams = cloudExams;
    if (cloudResults.length > 0 || appState.results.length === 0) appState.results = cloudResults;
    recordLastSuccessfulSync();
    saveExamsCache(); saveResultsCache(); renderAllData();
    errBanner?.classList.add('hidden');
    const addedRes = appState.results.length - prevResCnt;
    if (addedRes > 0) {
      void dispatchSmartNotification({
        category: 'exam_results',
        title: 'وصول نتائج اختبارات جديدة (' + addedRes + ')',
        body: 'الإجمالي الآن ' + appState.results.length + ' نتيجة — اضغط لفتح النتائج وبطاقات التكريم.',
        targetTab: 'results',
        onNavigate: (tab) => goTab(tab)
      });
    } else if (showMsg) {
      void dispatchSmartNotification({
        category: 'sync_status',
        title: 'اكتملت المزامنة السحابية ✓',
        body: appState.exams.length + ' اختبار • ' + appState.results.length + ' نتيجة.',
        targetTab: 'home',
        onNavigate: (tab) => goTab(tab)
      });
    }
  } catch (err) {
    const msg = (err as Error).message || 'تعذّر الاتصال بالسحابة';
    if (errBanner) {
      errBanner.innerHTML = '<strong>تعذّرت مزامنة بياناتك السحابية:</strong> ' + esc(msg) +
        '<div class="btn-row" style="margin-top:8px;"><button class="btn btn-outline btn-xs" type="button" onclick="App.goTab(\'settings\')">فتح الإعدادات والروابط</button><button class="btn btn-primary btn-xs" type="button" onclick="App.syncAll(true)">إعادة المحاولة</button></div>';
      errBanner.classList.remove('hidden');
    }
    if (showMsg) toast('خطأ المزامنة: ' + msg);
  } finally { $('btn-sync')?.classList.remove('spinning'); setTopProgress(false); }
}

async function handleFilesToTarget(files: FileList | null, target: UploadedFile[], onDone: () => void): Promise<void> {
  const list = Array.from(files || []); if (!list.length) return;
  setBusy(true, 'جارٍ ضغط وتجهيز المرفقات...');
  try {
    for (const f of list) {
      if (f.type === 'application/pdf') {
        const b64 = await new Promise<string>((res, rej) => {
          const r = new FileReader(); r.onload = () => res(String(r.result || '').split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(f);
        });
        target.push({ name: f.name, mimeType: 'application/pdf', data: b64, sizeKB: Math.round(f.size / 1024) });
      } else {
        const b64 = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = (ev) => {
            const im = new Image();
            im.onload = () => {
              const maxD = 1600;
              let w = im.width, h = im.height;
              if (w > maxD || h > maxD) { const k = Math.min(maxD / w, maxD / h); w = Math.round(w * k); h = Math.round(h * k); }
              const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
              try {
                const cx = cv.getContext('2d');
                if (!cx) { rej(new Error('تعذّر تهيئة لوحة ضغط الصورة.')); return; }
                cx.fillStyle = '#FFFFFF'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h);
                res(cv.toDataURL('image/jpeg', 0.86).split(',')[1]);
              } finally {
                cv.width = 0; cv.height = 0;
              }
            };
            im.onerror = rej; im.src = String(ev.target?.result || '');
          };
          r.onerror = rej; r.readAsDataURL(f);
        });
        target.push({ name: f.name, mimeType: 'image/jpeg', data: b64, sizeKB: Math.round((b64.length * 0.75) / 1024) });
      }
    }
    onDone(); toast('تم ضغط وتجهيز ' + target.length + ' ملف.');
  } finally { setBusy(false); }
}

function renderExamFileChips(): void {
  const box = $('ex-files-chips'); if (!box) return; box.innerHTML = '';
  appState.examFiles.forEach((f, idx) => {
    const d = document.createElement('div'); d.className = 'file-chip';
    d.innerHTML = '<span>' + esc(f.name) + ' (' + f.sizeKB + ' KB)</span>';
    d.appendChild(makeBtn('حذف', 'btn-danger btn-xs', () => { appState.examFiles.splice(idx, 1); renderExamFileChips(); }));
    box.appendChild(d);
  });
}



const AppFacade = {
  goTab, closeModal, closeSheetModal, syncAll, renderBank, renderBankDebounced, renderQBank, renderResults, renderResultsDebounced, renderAutoClasses,
  onChangeExportQuality: (val: string) => {
    const q: '2k' | '4k' | '8k' = (val === '2k' || val === '4k' || val === '8k') ? val : '8k';
    appState.settings.exportQuality = q;
    ['aw-export-res', 'set-export-res'].forEach((id) => { const el = $<HTMLSelectElement>(id); if (el) el.value = q; });
    saveSettingsOnly();
    toast('تم ضبط دقة التصدير إلى ' + q.toUpperCase() + '.');
  },
  openWhatsAppDispatchQueue: () => openWhatsAppDispatchQueue(getFilteredResults()),
  pushStudentMetaCloud: async () => {
    setBusy(true, 'جارٍ مزامنة بيانات الطلاب والمستويات والحضور مع السحابة...');
    try {
      await cloudPost({ action: 'syncTeacherMeta', mode: 'set', key: 'levelOverrides', value: appState.levelOverrides }, 20000);
      await cloudPost({ action: 'syncTeacherMeta', mode: 'set', key: 'studentProfiles', value: appState.studentProfiles }, 20000);
      await cloudPost({ action: 'syncTeacherMeta', mode: 'set', key: 'attendance', value: appState.attendance }, 20000);
      toast('✅ تم حفظ المستويات وبيانات أولياء الأمور وسجل الحضور في Google Sheets بنجاح!');
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  },
  openLevelPromotionRadar: () => {
    const rows = buildCumulativeDirectory(appState.results, 'avg', '');
    const moves = buildLevelPromotionSuggestions(rows);
    const lvStats = computeLevelComparisonStats(getFilteredResults());
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = '📊 رادار المستويات وتوصيات الترقية (' + moves.length + ')';
    b.innerHTML = '';

    // Per-level comparative summary cards (L1 vs L2 vs L3)
    const cmpCard = document.createElement('div');
    cmpCard.className = 'q-card';
    cmpCard.innerHTML = '<div style="font-weight:900;font-size:0.84rem;margin-bottom:6px;color:var(--accent);">مقارنة أداء المستويات الثلاثة (L1 ↔ L2 ↔ L3)</div>' +
      lvStats.map((s) =>
        '<div class="st-row"><span><strong>' + esc(s.label) + '</strong> (' + s.uniqueStudents + ' طالب)</span>' +
        '<span class="badge ' + (s.avgPct >= 75 ? 'b-ok' : s.avgPct >= 60 ? 'b-primary' : 'b-warn') + '">معدل ' + s.avgPct + '% • نجاح ' + s.passRate + '%</span></div>'
      ).join('');
    b.appendChild(cmpCard);

    if (!moves.length) {
      const ok = document.createElement('div');
      ok.className = 'alert alert-ok';
      ok.textContent = '✅ توزيع الطلاب على المستويات متوازن حالياً (تظهر التوصيات تلقائياً بعد اختبارين فأكثر لكل طالب).';
      b.appendChild(ok);
    } else {
      moves.forEach((m) => {
        const card = document.createElement('div');
        card.className = 'q-card';
        card.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
          '<strong>' + esc(m.studentName) + '</strong>' +
          '<span class="badge ' + (m.direction === 'promote' ? 'b-ok' : 'b-warn') + '">' + m.currentLevel + ' ➔ ' + m.suggestedLevel + '</span></div>' +
          '<div class="muted" style="font-size:0.76rem;margin-bottom:8px;">' + esc(m.reason) + '</div>';
        const br = document.createElement('div'); br.className = 'btn-row';
        br.appendChild(makeBtn(m.direction === 'promote' ? '🚀 ترقية الآن + بطاقة تهنئة' : '🤝 نقل لمستوى الدعم', m.direction === 'promote' ? 'btn-success btn-xs' : 'btn-outline btn-xs', () => {
          appState.levelOverrides[m.norm] = m.suggestedLevel;
          saveLevelOverridesOnly();
          renderAllData();
          if (m.direction === 'promote') {
            closeModal('modal-sheet');
            const latest = appState.results.find((r) => normAr(r.studentName) === m.norm);
            if (latest) {
              openAwardModal({ ...latest, levelId: m.suggestedLevel, examTitle: 'ترقية مستحقة إلى المستوى ' + m.suggestedLevel });
              const cTit = (document.getElementById('aw-custom-title') as HTMLInputElement | null);
              if (cTit) cTit.value = 'شهادة ترقية للمستوى الأعلى 🚀';
              renderAwardNow();
            }
          } else {
            AppFacade.openLevelPromotionRadar();
          }
          toast('✅ تم تحديث مستوى ' + m.studentName + ' إلى ' + m.suggestedLevel + '.');
        }));
        card.appendChild(br);
        b.appendChild(card);
      });
    }
    const syncBtn = makeBtn('☁️ حفظ المستويات وبيانات الطلاب في السحابة', 'btn-primary btn-block btn-xs', () => void AppFacade.pushStudentMetaCloud());
    syncBtn.style.marginTop = '8px';
    b.appendChild(syncBtn);
    $('modal-sheet')?.classList.remove('hidden');
  },
  openGradeByQuestionModal: () => {
    const list = getFilteredResults();
    if (!list.length) { toast('لا توجد أوراق طلاب في التصفية الحالية.'); return; }
    const qMap: Record<string, { text: string; entries: Array<{ r: StudentResult; qIdx: number; ans: string; ok: boolean; pp: number }> }> = {};
    list.forEach((r) => {
      (Array.isArray(r.review) ? r.review : []).forEach((it, qIdx) => {
        const key = normAr(it.text || '');
        if (!key) return;
        if (!qMap[key]) qMap[key] = { text: it.text, entries: [] };
        qMap[key].entries.push({ r, qIdx, ans: String(it.studentAnswer || 'لم يُجب'), ok: Boolean(it.isCorrect), pp: Number(it.pointsPossible) || 1 });
      });
    });
    const qKeys = Object.keys(qMap);
    if (!qKeys.length) { toast('لا توجد تفاصيل أسئلة للمراجعة في الأوراق الحالية.'); return; }

    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = '⚡ التصحيح الأفقي بالسؤال (' + qKeys.length + ' سؤالاً)';
    b.innerHTML = '';

    const sel = document.createElement('select'); sel.className = 'select'; sel.style.marginBottom = '10px';
    qKeys.forEach((k, i) => {
      const o = document.createElement('option');
      const wrongs = qMap[k].entries.filter((e) => !e.ok).length;
      o.value = k;
      o.textContent = (i + 1) + '. ' + qMap[k].text.slice(0, 56) + ' (أخطاء: ' + wrongs + '/' + qMap[k].entries.length + ')';
      sel.appendChild(o);
    });
    const host = document.createElement('div');
    const drawQ = () => {
      host.innerHTML = '';
      const qObj = qMap[sel.value];
      if (!qObj) return;
      const qHead = document.createElement('div');
      qHead.className = 'alert alert-ok';
      qHead.textContent = qObj.text;
      host.appendChild(qHead);

      qObj.entries.forEach((en) => {
        const card = document.createElement('div'); card.className = 'q-card';
        card.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
          '<strong>' + esc(en.r.studentName) + '</strong>' +
          '<span class="badge ' + (en.ok ? 'b-ok' : 'b-bad') + '">' + (en.ok ? 'صحيح ✓' : 'خطأ ✗') + '</span></div>' +
          '<div class="muted" style="font-size:0.8rem;margin-bottom:6px;">الإجابة: <strong>' + esc(en.ans) + '</strong></div>';
        card.appendChild(makeBtn(en.ok ? 'تغيير لخطأ ✗' : 'احتساب كصحيح ✓', en.ok ? 'btn-outline btn-xs' : 'btn-success btn-xs', async () => {
          setBusy(true, 'جارٍ تحديث درجة ' + en.r.studentName + '...');
          try {
            const res = await cloudPost({ action: 'regradeResult', submissionId: en.r.submissionId, questionIndex: en.qIdx, isCorrect: !en.ok });
            Object.assign(en.r, { score: res.score, totalPoints: res.totalPoints, percentage: res.percentage, gradeLabel: res.gradeLabel, review: res.review });
            en.ok = !en.ok;
            saveResultsCache(); renderAllData(); drawQ();
            toast('✅ تم تحديث درجة ' + en.r.studentName);
          } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
        }));
        host.appendChild(card);
      });
    };
    sel.onchange = drawQ;
    drawQ();
    b.append(sel, host);
    $('modal-sheet')?.classList.remove('hidden');
  },
  exportPassingCardsIndividualPngZip: async () => {
    const passMark = Number(appState.settings.defaultPassMark || 60);
    const passed = getFilteredResults().filter((r) => (Number(r.percentage) || 0) >= passMark).slice(0, 35);
    if (!passed.length) { toast('لا يوجد ناجحون (' + passMark + '%+) في التصفية الحالية.'); return; }
    setBusy(true, 'جارٍ توليد ' + passed.length + ' صورة PNG منفردة داخل ملف ZIP...');
    try {
      const files: Array<{ name: string; bytes: Uint8Array }> = [];
      for (let i = 0; i < passed.length; i++) {
        const r = passed[i];
        setBusy(true, 'جارٍ تصيير بطاقة (' + (i + 1) + ' / ' + passed.length + '): ' + r.studentName + '...');
        const arch = r.levelId === 'L1' ? (appState.settings.defaultCertL1 || 'sprout_garden') : r.levelId === 'L2' ? (appState.settings.defaultCertL2 || 'crystal_slab') : (appState.settings.defaultCertL3 || 'royal_laurel');
        const o = await captureOpticalCertificate('single', r, arch, '1:1', 0, 'image/png', 2);
        const safeNm = String(r.studentName || 'student').replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g, '_').slice(0, 26);
        files.push({ name: String(i + 1).padStart(2, '0') + '_' + safeNm + '.png', bytes: dataUrlToUint8(o.dataUrl) });
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 18)));
      }
      const zipBytes = buildZipUint8(files);
      const fname = 'Tawhid_Cards_PNG_' + passed.length + '_' + Date.now() + '.zip';
      setBusy(false);
      const shared = await shareBase64File(fname, uint8ToBase64Chunked(zipBytes), 'application/zip', 'بطاقات الطلاب PNG', 'بطاقات فردية (' + passed.length + ' صورة PNG)');
      if (!shared) triggerBlobDownload(new Blob([zipBytes as BlobPart], { type: 'application/zip' }), fname);
      toast('✅ تم تجهيز ' + passed.length + ' صورة بطاقة منفردة داخل ملف ZIP!');
    } catch (err) { setBusy(false); toast('تعذّر التصدير: ' + (err as Error).message); }
  },
  export4UpA4CardsPrint: async () => {
    const passMark = Number(appState.settings.defaultPassMark || 60);
    const passed = getFilteredResults().filter((r) => (Number(r.percentage) || 0) >= passMark).slice(0, 24);
    if (!passed.length) { toast('لا يوجد طلاب في التصفية الحالية للطباعة.'); return; }
    setBusy(true, 'جارٍ تجهيز صفحات الطباعة (4 بطاقات في كل ورقة A4)...');
    try {
      const imgs: string[] = [];
      for (let i = 0; i < passed.length; i++) {
        const r = passed[i];
        setBusy(true, 'تجهيز البطاقة (' + (i + 1) + ' / ' + passed.length + ')...');
        const arch = r.levelId === 'L1' ? (appState.settings.defaultCertL1 || 'sprout_garden') : r.levelId === 'L2' ? (appState.settings.defaultCertL2 || 'crystal_slab') : (appState.settings.defaultCertL3 || 'royal_laurel');
        const o = await captureOpticalCertificate('single', r, arch, '1:1', 0, 'image/jpeg', 1.6);
        imgs.push(o.dataUrl);
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 16)));
      }
      const pagesHtml: string[] = [];
      for (let p = 0; p < imgs.length; p += 4) {
        const chunk = imgs.slice(p, p + 4);
        pagesHtml.push(
          '<div class="a4-sheet">' +
          chunk.map((src) => '<div class="cell"><img src="' + src + '" alt="" /></div>').join('') +
          '</div>'
        );
      }
      const html =
        '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>طباعة 4 بطاقات في صفحة A4 — ' + esc(appState.settings.schoolName) + '</title><style>' +
        '@page{size:A4 portrait;margin:8mm;}body{margin:0;background:#E2E8F0;font-family:Cairo,Tahoma,sans-serif;}' +
        '.bar{position:sticky;top:0;background:#0F2942;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;}' +
        '.bar button{background:#F5C451;color:#090F1E;border:none;border-radius:10px;padding:8px 16px;font-weight:900;font-family:inherit;cursor:pointer;}' +
        '.a4-sheet{width:194mm;min-height:278mm;margin:10px auto;background:#fff;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:4mm;padding:4mm;box-sizing:border-box;page-break-after:always;}' +
        '.cell{border:1px dashed #94A3B8;display:flex;align-items:center;justify-content:center;padding:2mm;overflow:hidden;}' +
        '.cell img{width:100%;height:100%;object-fit:contain;display:block;}' +
        '@media print{.bar{display:none!important;}body{background:#fff;}.a4-sheet{margin:0;}}' +
        '</style></head><body>' +
        '<div class="bar"><span>🖨️ طباعة ' + imgs.length + ' بطاقة (4 في كل ورقة A4 مع خطوط قص)</span><button type="button" onclick="window.print()">طباعة / حفظ PDF</button></div>' +
        pagesHtml.join('') +
        '</body></html>';
      setBusy(false);
      triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'Tawhid_4Up_A4_Cards_' + imgs.length + '.html');
      toast('✅ تم تجهيز ملف الطباعة (4 بطاقات في كل A4) — افتحه واضغط طباعة!');
    } catch (err) { setBusy(false); toast('تعذّر التجهيز: ' + (err as Error).message); }
  },
  openPerLevelPodiums: () => {
    const all = getFilteredResults();
    if (!all.length) { toast('لا توجد نتائج طلاب بعد.'); return; }
    const metas = getActiveLevelMeta();
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = '🏆 منصات الشرف المنفصلة حسب المستوى (L1 / L2 / L3)';
    b.innerHTML = '<p class="muted" style="margin-bottom:10px;">اختر المستوى لعرض منصة شرف عادلة خاصة بأوائل هذا المستوى وحده:</p>';
    (['L1', 'L2', 'L3'] as LevelId[]).forEach((lvId) => {
      const sub = all.filter((r) => (appState.levelOverrides[normAr(r.studentName)] || r.levelId || 'L2') === lvId)
        .sort((a, b2) => (b2.percentage - a.percentage) || ((a.timeSpentSec || 9999) - (b2.timeSpentSec || 9999)));
      const label = metas.find((m) => m.id === lvId)?.label || lvId;
      const card = document.createElement('div'); card.className = 'q-card';
      card.innerHTML = '<div style="font-weight:900;margin-bottom:4px;">' + esc(label) + ' (' + sub.length + ' طالب)</div>' +
        '<div class="muted" style="font-size:0.76rem;margin-bottom:8px;">' + (sub.length ? ('الأول: ' + esc(sub[0].studentName) + ' (' + sub[0].percentage + '%)') : 'لا توجد نتائج لهذا المستوى') + '</div>';
      if (sub.length) {
        card.appendChild(makeBtn('🏆 فتح منصة شرف ' + label, 'btn-gold btn-xs', () => {
          closeModal('modal-sheet');
          appState.awardMode = 'group'; appState.awardArch = 'podium_honor'; appState.awardPage = 0;
          appState.awardTarget = { title: 'أوائل ' + label + ' — ' + appState.settings.schoolName, list: sub };
          const tit = $('aw-title'); if (tit) tit.textContent = 'منصة شرف ' + label + ' (' + sub.length + ' طالب)';
          document.getElementById('aw-note-wrap')?.classList.add('hidden');
          const rat = $<HTMLSelectElement>('aw-ratio'); if (rat) rat.value = '4:5';
          syncAwardModalModeChrome('group');
          renderAwardArchStrip(); renderAwardNow();
          $('modal-award')?.classList.remove('hidden');
        }));
      }
      b.appendChild(card);
    });
    $('modal-sheet')?.classList.remove('hidden');
  },
  applyIdealExamDuration: () => {
    const arr = activeQRef();
    if (!arr.length) { toast('أضف أسئلة أولاً لحساب المدة المثالية.'); return; }
    const isKids = appState.isMultiLevel && appState.activeLevel === 'L1';
    const mins = estimateIdealExamMinutes(arr, isKids);
    const durIn = $<HTMLInputElement>('ex-duration');
    if (durIn) durIn.value = String(mins);
    toast('⏱ المدة المثالية المقترحة لـ ' + arr.length + ' سؤالاً: ' + mins + ' دقيقة (تم ضبطها تلقائياً ✓).');
  },
  openInstantStudentPreview: () => {
    const arr = activeQRef();
    if (!arr.length) { toast('أضف أسئلة أولاً للمعاينة.'); return; }
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    const title = ($<HTMLInputElement>('ex-title')?.value || 'اختبار').trim();
    const subj = ($<HTMLInputElement>('ex-subject')?.value || 'عام').trim();
    let idx = 0;
    t.textContent = '👁️ معاينة فورية كطالب (قبل النشر): ' + title.slice(0, 26);

    const drawQ = () => {
      const q = arr[idx];
      if (!q) return;
      b.innerHTML = '';
      const hdr = document.createElement('div');
      hdr.className = 'alert alert-ok';
      hdr.innerHTML = '<strong>' + esc(subj) + '</strong> • سؤال ' + (idx + 1) + ' من ' + arr.length + ' • (' + (q.points || 1) + ' درجة)' +
        (q.sourceQuote ? '<div class="muted" style="margin-top:4px;font-size:0.74rem;">📖 الدليل من الكتاب: ' + esc(q.sourceQuote) + '</div>' : '');
      b.appendChild(hdr);

      const card = document.createElement('div');
      card.className = 'q-card';
      card.style.padding = '16px';
      const stem = document.createElement('div');
      stem.style.cssText = 'font-size:1.06rem;font-weight:900;line-height:1.6;margin-bottom:12px;';
      stem.textContent = q.text || '(نص السؤال فارغ)';
      card.appendChild(stem);

      if (q.type === 'mcq' || q.type === 'tf') {
        const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
        (q.options || []).forEach((opt, oi) => {
          const optDiv = document.createElement('div');
          optDiv.style.cssText = 'padding:10px 12px;border-radius:12px;margin-bottom:6px;font-weight:800;border:2px solid ' +
            (oi === q.correctIndex ? 'var(--success)' : 'var(--border)') + ';background:' +
            (oi === q.correctIndex ? 'rgba(16,185,129,0.12)' : 'var(--surface-1)') + ';';
          optDiv.textContent = (letters[oi] || String(oi + 1)) + ') ' + opt + (oi === q.correctIndex ? '  ✓ (الصحيح)' : '');
          card.appendChild(optDiv);
        });
      } else if (q.type === 'short') {
        const ans = document.createElement('div');
        ans.className = 'alert alert-ok';
        ans.textContent = 'الإجابة النموذجية: ' + (q.correctAnswer || '—') + (q.acceptedAnswers?.length > 1 ? (' | بدائل: ' + q.acceptedAnswers.join('، ')) : '');
        card.appendChild(ans);
      } else if (q.type === 'order') {
        const ol = document.createElement('div');
        ol.innerHTML = (q.items || []).map((it, k) => '<div class="st-row"><span>' + (k + 1) + '. ' + esc(it) + '</span></div>').join('');
        card.appendChild(ol);
      } else if (q.type === 'match') {
        const ml = document.createElement('div');
        ml.innerHTML = (q.pairs || []).map((p, k) => '<div class="st-row"><span>' + (k + 1) + '. ' + esc(p.left) + '</span><span class="badge b-primary">' + esc(p.right) + '</span></div>').join('');
        card.appendChild(ml);
      }

      if (q.explanation) {
        const exDiv = document.createElement('div');
        exDiv.className = 'muted';
        exDiv.style.cssText = 'margin-top:8px;font-size:0.8rem;padding:8px 10px;border-radius:10px;background:var(--surface-1);';
        exDiv.textContent = '💡 التعليل للطالب: ' + q.explanation;
        card.appendChild(exDiv);
      }
      b.appendChild(card);

      const nav = document.createElement('div');
      nav.className = 'btn-row';
      if (idx > 0) nav.appendChild(makeBtn('▶ السابق', 'btn-outline btn-xs', () => { idx--; drawQ(); }));
      if (idx < arr.length - 1) nav.appendChild(makeBtn('التالي ◀', 'btn-primary btn-xs', () => { idx++; drawQ(); }));
      nav.appendChild(makeBtn('✂️ جعله مباشراً بلا فلسفة', 'btn-gold btn-xs', async () => {
        closeModal('modal-sheet');
        await runTransformQ(idx, 'directify');
      }));
      b.appendChild(nav);
    };
    drawQ();
    $('modal-sheet')?.classList.remove('hidden');
  },
  openBatchMergeModal: () => {
    const rows = buildCumulativeDirectory(appState.results, 'name', '');
    const typos = detectNearDuplicateStudents(rows);
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = '🔍 مراجعة ودمج الأسماء المتشابهة (' + typos.length + ')';
    b.innerHTML = '';
    if (!typos.length) {
      b.innerHTML = '<div class="alert alert-ok">✅ ممتاز! لا توجد أي أخطاء إملائية أو أسماء مكررة مشتبه بها حالياً في قاعدة البيانات.</div>';
      $('modal-sheet')?.classList.remove('hidden');
      return;
    }
    const hint = document.createElement('div');
    hint.className = 'alert alert-warn';
    hint.textContent = 'اختر الاسم الصحيح لكل زوج متشابه ليتم دمج جميع اختباراته وعلاماته فوراً في الهاتف وGoogle Sheets:';
    b.appendChild(hint);
    typos.slice(0, 30).forEach((tp) => {
      const card = document.createElement('div'); card.className = 'q-card';
      card.innerHTML =
        '<div style="font-weight:900;font-size:0.84rem;margin-bottom:4px;">' + esc(tp.a.displayName) + ' (' + tp.a.examCount + ' اختبار) ⇄ ' + esc(tp.b.displayName) + ' (' + tp.b.examCount + ' اختبار)</div>' +
        '<div class="muted" style="font-size:0.74rem;margin-bottom:8px;">سبب الاشتباه: ' + esc(tp.reason) + '</div>';
      const br = document.createElement('div'); br.className = 'btn-row';
      br.append(
        makeBtn('اعتماد «' + tp.a.displayName.slice(0, 18) + '»', 'btn-primary btn-xs', () => { closeModal('modal-sheet'); openRenameStudentModal(tp.b.displayName, tp.a.displayName); }),
        makeBtn('اعتماد «' + tp.b.displayName.slice(0, 18) + '»', 'btn-outline btn-xs', () => { closeModal('modal-sheet'); openRenameStudentModal(tp.a.displayName, tp.b.displayName); })
      );
      card.appendChild(br);
      b.appendChild(card);
    });
    $('modal-sheet')?.classList.remove('hidden');
  },
  enableFeedbackAllExams: async () => {
    const ok = await askConfirmAsync(
      'تفعيل عرض الأخطاء لجميع الاختبارات',
      'سيتم تفعيل خيار «إظهار الأسئلة التي أخطأ فيها الطالب مع الإجابة الصحيحة والتعليل» على جميع الاختبارات السابقة والمنشورة في Google Sheets دفعة واحدة. هل تريد المتابعة؟',
      'تفعيل للجميع الآن ✓'
    );
    if (!ok) return;
    setBusy(true, 'جارٍ تفعيل عرض الأخطاء لجميع الاختبارات في السحابة...');
    try {
      const out = await cloudPost({ action: 'enableFeedbackAllExams' }, 30000);
      appState.exams.forEach((ex) => {
        if (ex.antiCheat) {
          ex.antiCheat.showFeedbackAfterSubmit = true;
          ex.antiCheat.showExplanation = true;
        }
      });
      saveExamsCache();
      renderAllData();
      setBusy(false);
      toast('✅ تم تفعيل عرض الأخطاء بنجاح لـ ' + (Number(out.updated) || appState.exams.length) + ' اختبار في السحابة!');
    } catch (err) {
      setBusy(false);
      toast('تعذّر التحديث في السحابة (تأكد من تحديث Code_v300_2027.gs بـ New version): ' + (err as Error).message);
    }
  },
  exportCumulativePdf: () => {
    const sortBy = (($<HTMLSelectElement>('cls-sort')?.value) as 'name' | 'avg' | 'count') || 'name';
    const rows = buildCumulativeDirectory(appState.results, sortBy, ($<HTMLInputElement>('cls-search')?.value || '').trim());
    exportCumulativeGradebookPdf(rows, appState.exams, appState.results);
  },
  exportCumulativeImage: async (mode: 'share' | 'download' = 'share') => {
    const sortBy = (($<HTMLSelectElement>('cls-sort')?.value) as 'name' | 'avg' | 'count') || 'name';
    const rows = buildCumulativeDirectory(appState.results, sortBy, ($<HTMLInputElement>('cls-search')?.value || '').trim());
    if (!rows.length) { toast('لا توجد بيانات طلاب للتصدير.'); return; }
    const q = getPreferredExportQuality();
    setBusy(true, 'جارٍ رسم كشف العلامات الشامل بدقة ' + q.toUpperCase() + '...');
    try {
      await exportCumulativeGradebookImage(rows, appState.exams, appState.results, q, mode);
    } finally {
      setBusy(false);
    }
  },
  recoverPinWithCloudKey: () => {
    const entered = ($<HTMLInputElement>('lock-pin-in')?.value || '').trim();
    if (appState.settings.adminKey && entered === appState.settings.adminKey) {
      appState.settings.appPinHash = ''; saveSettingsOnly(); $('app-lock')?.classList.add('hidden');
      toast('تم فتح التطبيق وإلغاء القفل عبر كلمة مرور السحابة.');
    } else {
      toast('اكتب كلمة مرور المعلم السرية (Admin Key) في الخانة أعلاه ثم اضغط هذا الزر.');
    }
  },
  extractExamConcepts: async () => {
    const src = ($<HTMLTextAreaElement>('ex-source')?.value || '').trim();
    if (!appState.examFiles.length && src.length < 10) { toast('أرفق ملفاً أو اكتب نص الدرس أولاً.'); return; }
    setBusy(true, 'جارٍ استخراج خريطة مفاهيم الدرس...');
    try {
      const concepts = await extractLessonConceptMap($<HTMLInputElement>('ex-title')?.value || '', src, appState.examFiles);
      if (concepts.length) {
        const box = $<HTMLTextAreaElement>('ex-source');
        const summary = '\n\nالمحاور والمفاهيم المعتمدة للأسئلة:\n- ' + concepts.join('\n- ');
        if (box) box.value = (box.value.trim() + summary).trim();
        showAlert('ex-alert', 'ok', 'تم استخراج ' + concepts.length + ' مفاهيم أساسية وإضافتها لتوجيه التوليد — يمكنك حذف أي مفهوم لا تريده قبل التوليد.');
      }
    } catch (err) { showAlert('ex-alert', 'bad', (err as Error).message); } finally { setBusy(false); }
  },
  batchDiacritizeLevel: async () => {
    const arr = activeQRef(); if (!arr.length) { toast('لا توجد أسئلة لتشكيلها.'); return; }
    setBusy(true, 'جارٍ تشكيل جميع أسئلة المستوى دفعة واحدة...');
    try {
      const updated = await batchDiacritizeQuestions(arr);
      if (appState.isMultiLevel) appState.draftLevels[appState.activeLevel] = updated;
      else appState.draftQuestions = updated;
      renderQuestionsEditor(); toast('تم تشكيل جميع الأسئلة (' + updated.length + ') بنجاح.');
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  },
  undoDeletedQuestion: () => {
    if (!lastDeletedQuestion) return;
    const { q, idx, level } = lastDeletedQuestion;
    const target = level ? appState.draftLevels[level] : appState.draftQuestions;
    target.splice(Math.min(idx, target.length), 0, q);
    lastDeletedQuestion = null; renderQuestionsEditor(); toast('تمت استعادة السؤال المحذوف.');
  },
  pullRostersCloud: async () => {
    setBusy(true, 'جارٍ جلب الصفوف وبنك الأسئلة من السحابة...');
    try {
      const res = await cloudPost({ action: 'syncTeacherMeta', mode: 'get' }, 20000);
      const meta = (res.meta as Record<string, unknown>) || {};
      if (Array.isArray(meta.rosters)) { appState.rosters = meta.rosters as typeof appState.rosters; saveRostersOnly(); }
      if (Array.isArray(meta.qBank)) { appState.qBank = meta.qBank as typeof appState.qBank; saveQBankOnly(); }
      if (meta.levelOverrides && typeof meta.levelOverrides === 'object') { appState.levelOverrides = meta.levelOverrides as typeof appState.levelOverrides; saveLevelOverridesOnly(); }
      if (meta.studentProfiles && typeof meta.studentProfiles === 'object') { appState.studentProfiles = meta.studentProfiles as typeof appState.studentProfiles; saveStudentProfilesOnly(); }
      if (Array.isArray(meta.attendance)) { appState.attendance = meta.attendance as typeof appState.attendance; saveAttendanceOnly(); }
      renderAllData(); toast('✅ تمت استعادة الصفوف والبنك والمستويات وبيانات الطلاب والحضور من السحابة.');
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  },

  unlockApp: async () => {
    const now = Date.now();
    const lockUntil = Number(sessionStorage.getItem('tawhid_pin_lock_until') || '0');
    if (lockUntil > now) {
      toast('تم إيقاف المحاولات مؤقتاً — انتظر ' + Math.ceil((lockUntil - now) / 1000) + ' ثانية.');
      return;
    }
    const rawPin = ($<HTMLInputElement>('lock-pin-in')?.value || '').trim();
    const res = await verifyPinHash(rawPin, appState.settings.appPinHash);
    if (res.ok) {
      sessionStorage.removeItem('tawhid_pin_fails');
      sessionStorage.removeItem('tawhid_pin_lock_until');
      if (res.needsUpgrade && rawPin) {
        appState.settings.appPinHash = await hashPin(rawPin);
        saveSettingsOnly();
      }
      $('app-lock')?.classList.add('hidden');
      toast('أهلاً بك.');
    } else {
      const fails = Number(sessionStorage.getItem('tawhid_pin_fails') || '0') + 1;
      sessionStorage.setItem('tawhid_pin_fails', String(fails));
      if (fails >= 5) {
        sessionStorage.setItem('tawhid_pin_lock_until', String(now + 60000));
        sessionStorage.setItem('tawhid_pin_fails', '0');
        toast('5 محاولات خاطئة — تم قفل الإدخال لمدة 60 ثانية حمايةً لبياناتك.');
      } else {
        toast('رمز القفل غير صحيح (' + fails + ' / 5).');
      }
    }
  },
  disableAppPin: () => { appState.settings.appPinHash = ''; saveSettingsOnly(); toast('تم إلغاء القفل.'); },
  openGlobalSearch: () => openCommandPalette({
    goTab,
    openAwardDemo: () => AppFacade.openDemoAwardStudio(),
    openPodium: () => openPodiumHonorRoll(),
    openDiagnostics: () => void AppFacade.openDiagnosticsModal(),
    openStudentDirectory: () => { goTab('results'); AppFacade.setResultsView('classes'); },
    exportCumulative8K: () => void AppFacade.exportCumulativeImage('share'),
    toggleUiMode: () => AppFacade.toggleUiMode(),
    openStudentProfile: (nm: string) => openStudentProfile(nm),
    openExamResults: (eid: string) => { const s = $<HTMLSelectElement>('res-exam-sel'); if (s) s.value = eid; goTab('results'); AppFacade.setResultsView('papers'); renderResults(); },
    openWebResearch: (q?: string) => openWebResearchModal(q || ''),
    openBackupHistory: () => void openBackupHistoryModal(),
    openQuickModes: () => openQuickModes()
  }),
  openOnboardingWizard: () => openOnboardingWizard(() => goTab('settings')),
  openClassroomProjector: (_src: 'award' = 'award') => void openClassroomProjector('award'),
  setBrandMood: (p: string, a: string) => { appState.customBrandPrimary = p; appState.customBrandAccent = a; if (appState.awardTarget) renderAwardNow(); },
  openDiagnosticsModal: async () => {
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = 'تشخيص صحة المنظومة والـ Latency';
    b.innerHTML = '<div class="muted">جارٍ قياس زمن استجابة السحابة...</div>';
    $('modal-sheet')?.classList.remove('hidden');
    const p = await pingCloudLatency();
    b.innerHTML =
      '<div class="st-row"><span>اتصال الخادم السحابي</span><span class="badge ' + (p.ok ? 'b-ok' : 'b-bad') + '">' + (p.ok ? (p.latencyMs + ' ms • v' + p.version) : 'غير متصل') + '</span></div>' +
      '<div class="st-row"><span>كلمة مرور المعلم السرية</span><span class="badge ' + (appState.settings.adminKey ? 'b-ok' : 'b-bad') + '">' + (appState.settings.adminKey ? 'مضبوطة' : 'مفقودة') + '</span></div>' +
      '<div class="st-row"><span>مفتاح Gemini API</span><span class="badge ' + (appState.settings.geminiKey || appState.settings.useServerGeminiKey ? 'b-ok' : 'b-warn') + '">' + (appState.settings.geminiKey ? 'مضبوط' : 'مفقود') + '</span></div>' +
      '<div class="st-row"><span>قاعدة IndexedDB</span><span class="badge ' + (isIDBReady() ? 'b-ok' : 'b-warn') + '">' + (isIDBReady() ? 'نشطة' : 'متاحة') + '</span></div>' +
      '<div class="st-row"><span>أخطاء وقت التشغيل (Telemetry)</span><span class="badge ' + ((appState.runtimeErrors.length + getRecentErrors().length) === 0 ? 'b-ok' : 'b-warn') + '">' + (appState.runtimeErrors.length + getRecentErrors().length) + '</span></div>';
    const errs = getRecentErrors();
    if (errs.length) {
      const box = document.createElement('div');
      box.className = 'q-card';
      box.style.marginTop = '8px';
      box.innerHTML = errs.slice(0, 6).map((e) => '<div class="muted" style="font-size:0.72rem;direction:ltr;text-align:left;">[' + esc(e.ts) + '] ' + esc(e.source) + ': ' + esc(e.message) + '</div>').join('');
      b.appendChild(box);
    }
    const copyDiag = makeBtn('📋 نسخ تقرير التشخيص كاملاً', 'btn-outline btn-block btn-xs', () => void copyText(formatErrorReportText('93.0'), 'تم نسخ تقرير التشخيص.'));
    copyDiag.style.marginTop = '10px';
    b.appendChild(copyDiag);
  },
  addCardItem, addCardSlide, applySmartCardMatch, buildCardInstantOffline, clearCardHeroImage, clearSelectedSegments, deleteCardSlide,
  downloadCardDeckZip, downloadCardPng, exportCardVectorPdf, extractCardFileOutline, filterCardPaletteCat, filterCardStyleFamily,
  generateCardHeroAI, generateCardsFromAI, generateScopedCardsFromStudio, loadCardDemoPreset, onCardDesignChange, onCardFieldEdit,
  openCardGalleryModal, randomizeCardStyleAndColor, rewriteActiveCardAI, saveCurrentCardDeck, searchCardPalettes, searchCardStyles,
  duplicateCardSlide, moveCardSlide, shareCardDeckPdf, shareCardPng, stepCardSlide, toggleCardPanel, toggleCurrentCardFavorite, undoCardEdit, updateCardScopeField,
  openQuickModes, toggleDarkLightQuick, toggleUi3dCards, togglePerfMode, cycleUiTransition, toggleSwipeTabs, scrollToTopSmooth,
  openAppearanceAndIcons, openWebResearchModal, openBackupHistoryModal, openDataIntegrityModal, toggleDashboardSection, setAutoBackupFreq, triggerPendingSyncNow,
  filterAwardArchCat, onAwardStudentPick, onAwardDataInput, toggleFocusMode, clearSettingsSearch,
  setAwardToolTab, searchAwardDesigns100, searchAwardColors100, stepAwardStudent, randomizeAward100x100, applySmartAwardAI, generateAwardPraiseAI, generateAwardMascotAI, toggleAwardPreviewZoom, saveCurrentAwardRecord, openAwardAchievementHistory,
  undoHonorEdit, onHonorDesignChange, nudgeHonorFontScale, onHonorVisToggle, toggleHonorFavorite, aiAutoDesignHonorCard,
  updateExperienceFromUI, testExperienceSound, testExperienceVibration, testExperienceNotification, requestAppNotificationPermission, openNotificationInboxModal, onCustomAudioUpload, clearCustomAudioFile, onCustomIconUpload, restoreDefaultLauncherIcon, saveCustomThemePresetPrompt, resetExperienceAll, scheduleAppReminder, cancelAppReminder, convertCardsToExam, runActiveAwardQualityAudit, openBatchAwardsStudioModal, downloadCardJpeg, exportCardPrintPdf, onCardContentKindChange, onCardDifficultyChange, redoCardEdit, runCardDeckQualityAudit, toggleCardStageZoom, copyCardDesignStyle, openCreativeDirectorBriefModal, openDeckVersionsModal, openDesignVariationsModal, pasteCardDesignStyle, resetCardOverrides, runCardAiDesignAction, saveCurrentAsBrandIdentity, saveDeckVersionSnapshot, setHybridCreationMode, updateCardOverride, applyStudyDirectionById, applyEduTemplate20, filterEduTpl20Cat, filterAwardTpl20Cat, copyFullArtPromptForGemini, downloadFullArtPosterPng, extractFullArtPointsFromFiles, generateFullArtPosterNow, importFullArtPosterFromPhone, onFullArtFieldChange, openFullArtGalleryModal, saveFullArtPosterToGallery, selectFullArtEduStyle, shareFullArtPosterPng, convertFullArtToExam, generateFullArtAwardNow, copyFullArtAwardPrompt, importFullArtAwardFromPhone, convertEnterpriseToExam, openCurrentStudentInEnterpriseStudio, applyEnterpriseTemplate, exportEnterprisePdf, exportEnterprisePng, exportEnterpriseProjectJson, extractToEnterpriseFlashcardAI, filterEnterpriseTemplates, getEnterpriseFlashcardQuizPayload, importEnterpriseProjectJson, initEnterpriseStudio, loadStudentIntoEnterpriseStudio, mutateEnterpriseLayer, onEnterpriseContentInput, onEnterpriseDesignControl, onEnterpriseImageUpload, openEnterpriseBatchModal, openEnterpriseProjectsModal, openEnterpriseTemplateZoomPreview, pickEnterpriseLocalPraise, printEnterpriseCardSheet, redoEnterpriseStudio, renderEnterpriseStudioUI, resetEnterpriseDesignOnly, saveEnterpriseProject, selectEnterpriseLayer, setEnterpriseStudioMode, setEnterpriseStudioTab, toggleEnterpriseFlashcardFlip, toggleEnterpriseFlashcardHint, toggleEnterpriseTemplateFav, toggleEnterpriseUiComplexity, undoEnterpriseStudio, updateEnterpriseImageControl, openFlashcardStudyModeModal, studioStartFrom, applyAwardDirectionById, awardHubFocusCategory, openStructuredAwardOrchestrationModal, saveCurrentAwardAsPersonalTemplate, openAwardPersonalTemplatesModal, downloadAwardJpeg,
  quickLaunchExam: () => {
    const topic = ($<HTMLInputElement>('home-topic')?.value || '').trim();
    goTab('exams'); AppFacade.setExamsView('create'); AppFacade.setExamStep(1);
    if (topic) { const et = $<HTMLInputElement>('ex-title'); if (et) et.value = topic; }
  },
  quickLaunchCards: () => {
    const topic = ($<HTMLInputElement>('home-topic')?.value || '').trim();
    goTab('studio');
    if (topic) {
      const ct = (document.getElementById('cs-ai-title') as HTMLInputElement | null); if (ct) ct.value = topic;
      const cl = (document.getElementById('cs-sc-lesson') as HTMLInputElement | null); if (cl) cl.value = topic;
      updateCardScopeField('lessonOrTopic', topic);
      toggleCardPanel('ai');
    }
  },
  convertExamToReviewCards: () => {
    const arr = activeQRef();
    if (!arr.length) { toast('أضف أسئلة أولاً ثم حوّلها لبطاقات مراجعة.', 'warn'); return; }
    const title = ($<HTMLInputElement>('ex-title')?.value || 'بطاقات مراجعة').trim();
    const subj = ($<HTMLInputElement>('ex-subject')?.value || 'مراجعة تعليمية').trim();
    const pairs = arr.map((q) => {
      let ans = '';
      if (q.type === 'mcq' && Array.isArray(q.options)) {
        ans = String(q.options[Number(q.correctIndex) || 0] || '');
      } else if (q.type === 'tf') {
        ans = q.correctIndex === 0 ? 'صح' : 'خطأ';
      } else if (q.type === 'match' && Array.isArray(q.pairs) && q.pairs.length) {
        ans = q.pairs.map((p) => p.left + ' ⇄ ' + p.right).join(' • ');
      } else if (q.type === 'order' && Array.isArray(q.items) && q.items.length) {
        ans = q.items.join(' ← ');
      } else if (q.correctAnswer) {
        ans = String(q.correctAnswer);
      } else if (Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.length) {
        ans = String(q.acceptedAnswers[0]);
      }
      const exp = q.explanation ? (' — ' + q.explanation) : '';
      return { q: q.text, a: (ans ? 'الإجابة: ' + ans : '') + exp };
    });
    goTab('studio');
    loadReviewDeckFromQuestions(title, subj, pairs);
  },
  copyExamAsPlainText: () => {
    const arr = activeQRef();
    if (!arr.length) { toast('لا توجد أسئلة للنسخ.'); return; }
    const title = ($<HTMLInputElement>('ex-title')?.value || 'اختبار').trim();
    const letters = ['أ', 'ب', 'ج', 'د', 'هـ'];
    const lines = ['*' + appState.settings.schoolName + '* — ' + title, '━━━━━━━━━━━━'];
    arr.forEach((q, i) => {
      lines.push((i + 1) + '. ' + q.text + ' (' + (q.points || 1) + ' د)');
      if (q.type === 'mcq' || q.type === 'tf') {
        (q.options || []).forEach((o, k) => lines.push('   ' + (letters[k] || String(k + 1)) + ') ' + o));
      } else if (q.type === 'order') {
        lines.push('   [رتّب]: ' + (q.items || []).join(' | '));
      } else if (q.type === 'match') {
        (q.pairs || []).forEach((p) => lines.push('   ' + p.left + ' ⇄ ' + p.right));
      }
    });
    lines.push('', '🔑 *مفتاح الإجابات للمعلم:*');
    arr.forEach((q, i) => {
      const ans = q.type === 'short' ? (q.correctAnswer || '') : q.type === 'order' ? (q.items || []).join(' ← ') : q.type === 'match' ? (q.pairs || []).map((p) => p.left + '=' + p.right).join(' | ') : (q.options?.[q.correctIndex] || '');
      lines.push((i + 1) + ': ' + ans);
    });
    void copyText(lines.join('\n'), 'تم نسخ كامل الاختبار مع مفتاح الحل بنجاح 📋');
  },
  exportStudentTranscript8K: async (studentName: string) => {
    const q = getPreferredExportQuality();
    setBusy(true, 'جارٍ تصميم بطاقة محصّلة الطالب الشاملة بدقة ' + q.toUpperCase() + '...');
    try {
      await exportStudentTranscriptImage(studentName, appState.results, q, 'share');
    } finally {
      setBusy(false);
    }
  },
  renderAttendanceLms,
  markAllAttendancePresent: () => {
    const { dateStr, rosterId, names } = getLmsRosterContext();
    if (!names.length) { toast('لا يوجد طلاب في القائمة.'); return; }
    names.forEach((nm) => setStudentAttendanceStatus(dateStr, rosterId, nm, 'present'));
    renderAttendanceLms();
    toast('تم تحضير جميع الطلاب (' + names.length + ') بنجاح ✓');
  },
  shareAttendanceWhatsApp: () => {
    const { dateStr, rosterId, rosterName, names } = getLmsRosterContext();
    if (!names.length) { toast('لا يوجد طلاب في القائمة.'); return; }
    shareAttendanceReportWhatsApp(dateStr, rosterName, rosterId, names);
  },
  exportAttendanceCSV: () => {
    const { dateStr, rosterId, rosterName, names } = getLmsRosterContext();
    if (!names.length) { toast('لا يوجد طلاب في القائمة.'); return; }
    exportAttendanceCsvFile(dateStr, rosterName, rosterId, names);
  },
  openDemoAwardStudio: () => {
    const firstReal = (appState.results || []).find((x) => x.studentName && String(x.studentName).trim());
    openAwardModal(firstReal ? { ...firstReal } : {
      submissionId: 'TW27DEMO', examId: 'DEMO', examTitle: 'مسابقة معالم العقيدة والتوحيد',
      studentName: 'خالد جمال قطريب', levelId: 'L1', score: 20, totalPoints: 20, percentage: 100,
      gradeLabel: 'متفوق بامتياز', violations: 0, timeSpentSec: 185, submittedAt: '2026-12-20', review: []
    });
  },
  toggleJudgeDemoMode: () => {
    if (!appState.judgeDemoActive) {
      appState.realSnapshot = { exams: JSON.parse(JSON.stringify(appState.exams)), results: JSON.parse(JSON.stringify(appState.results)) };
      appState.judgeDemoActive = true;
      appState.exams = [{ examId: 'DEMO1', title: 'مسابقة اجتنبوا السبع الموبقات', subject: 'التربية الإسلامية', grade: 'جميع المستويات', durationMin: 15, status: 'active', isMultiLevel: true, questionCount: 15, submissionsCount: 4, antiCheat: {} }];
      appState.results = [
        { submissionId: 'D1', examId: 'DEMO1', examTitle: 'مسابقة اجتنبوا السبع الموبقات', studentName: 'خالد جمال قطريب', levelId: 'L1', score: 10, totalPoints: 10, percentage: 100, gradeLabel: 'متفوق بامتياز', violations: 0, timeSpentSec: 170, submittedAt: '2026-12-20 10:00:00', review: [{ text: 'ما أول السبع الموبقات؟', isCorrect: true, studentAnswer: 'الشرك بالله', timeSec: 12 }] },
        { submissionId: 'D2', examId: 'DEMO1', examTitle: 'مسابقة اجتنبوا السبع الموبقات', studentName: 'إبراهيم جمال قطريب', levelId: 'L2', score: 9, totalPoints: 10, percentage: 90, gradeLabel: 'ممتاز', violations: 0, timeSpentSec: 210, submittedAt: '2026-12-20 10:02:00', review: [{ text: 'ما أول السبع الموبقات؟', isCorrect: true, studentAnswer: 'الشرك بالله', timeSec: 15 }] },
        { submissionId: 'D3', examId: 'DEMO1', examTitle: 'مسابقة اجتنبوا السبع الموبقات', studentName: 'سارة محمود العلي', levelId: 'L3', score: 8.5, totalPoints: 10, percentage: 85, gradeLabel: 'ممتاز', violations: 0, timeSpentSec: 225, submittedAt: '2026-12-20 10:03:00', review: [{ text: 'ما أول السبع الموبقات؟', isCorrect: true, studentAnswer: 'الشرك بالله', timeSec: 14 }] },
        { submissionId: 'D4', examId: 'DEMO1', examTitle: 'مسابقة اجتنبوا السبع الموبقات', studentName: 'عمر محمد السالم', levelId: 'L1', score: 6, totalPoints: 10, percentage: 60, gradeLabel: 'جيد', violations: 0, timeSpentSec: 250, submittedAt: '2026-12-20 10:04:00', review: [{ text: 'ما أول السبع الموبقات؟', isCorrect: false, studentAnswer: 'السحر', timeSec: 18 }] }
      ];
      $('judge-banner')?.classList.remove('hidden');
      renderAllData(); toast('تم تفعيل وضع التحكيم.');
    } else {
      appState.judgeDemoActive = false;
      if (appState.realSnapshot) { appState.exams = appState.realSnapshot.exams; appState.results = appState.realSnapshot.results; appState.realSnapshot = null; }
      $('judge-banner')?.classList.add('hidden');
      renderAllData(); toast('تمت استعادة بياناتك.');
    }
  },
  runSystemHealthCheck: async () => {
    await AppFacade.saveSettings();
    setBusy(true, 'جارٍ فحص صحة المنظومة بالكامل...');
    const report: string[] = [];
    try {
      const hasKey = !!cleanApiKey(appState.settings.geminiKey) || appState.settings.useServerGeminiKey;
      if (!hasKey) {
        report.push('❌ مفتاح Gemini: غير مُدخل.');
      } else {
        try {
          const g = await callGeminiSmart([{ text: 'أجب بكلمة: سليم' }], { isJson: false, maxTokens: 32, timeoutMs: 20000 });
          report.push('✅ محرك الذكاء Gemini: يعمل بكفاءة (' + g.model + ').');
        } catch (e) {
          report.push('⚠️ محرك الذكاء Gemini: ' + (e as Error).message);
        }
      }
      try {
        const p = await pingCloudLatency();
        report.push(p.ok ? ('✅ خادم Google Sheets: متصل (' + p.latencyMs + ' ms • v' + p.version + ').') : '⚠️ خادم Google Sheets: تعذّر الاتصال بالخادم.');
      } catch (e) {
        report.push('⚠️ خادم Google Sheets: تعذّر الاتصال (' + (e as Error).message + ').');
      }
      const pUrl = String(appState.settings.portalUrl || '').trim();
      report.push(/^https?:\/\//.test(pUrl) ? '✅ رابط بوابة الطلاب: مضبوط (' + pUrl + ').' : '❌ رابط بوابة الطلاب: غير صالح.');
      report.push(isIDBReady() ? '✅ التخزين المحلي IndexedDB: جاهز وسليم.' : '⚠️ التخزين المحلي: وضع الاحتياط.');
      report.push('ℹ️ عدد الاختبارات: ' + appState.exams.length + ' | النتائج: ' + appState.results.length + ' | بنك الأسئلة: ' + appState.qBank.length);
      const hasFail = report.some((r) => r.startsWith('❌') || r.startsWith('⚠️'));
      showAlert('ai-diag', hasFail ? 'warn' : 'ok', report.join('\n'));
      toast(hasFail ? 'اكتمل الفحص مع وجود ملاحظات.' : 'المنظومة سليمة 100%!');
    } finally {
      setBusy(false);
    }
  },
  exportVectorAwardPdf: () => exportVectorAwardPrintPdf(),
  clearAiDocumentCache: async () => {
    const removed = await clearAllAiDocCache();
    void refreshStorageMeter();
    toast(removed ? ('تم مسح ' + removed + ' ملف من ذاكرة الذكاء المؤقتة ✓') : 'ذاكرة الملفات المؤقتة فارغة بالفعل.');
  },
  // Exams
  setExamsView: (v: 'create' | 'bank' | 'qbank') => {
    appState.examsView = v;
    (['create', 'bank', 'qbank'] as const).forEach((k) => { $('ex-tab-' + k)?.classList.toggle('active', k === v); $('ex-view-' + k)?.classList.toggle('hidden', k !== v); });
    if (v === 'bank') renderBank();
    if (v === 'qbank') renderQBank();
    updateContextCrumb('exams');
  },
  setExamStep: (n: number) => {
    appState.examStep = Math.max(1, Math.min(3, n));
    [1, 2, 3].forEach((k) => { $('ex-step-' + k)?.classList.toggle('hidden', k !== appState.examStep); $('ex-s' + k + '-btn')?.classList.toggle('active', k === appState.examStep); });
    updateContextCrumb('exams');
  },
  applyExamPreset: (key: string) => {
    haptic();
    const setV = (id: string, v: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = v; };
    if (key === 'multi3') { const m = $<HTMLInputElement>('ex-multi'); if (m) m.checked = true; setV('ex-qcount', '8'); setV('ex-duration', '20'); }
    else if (key === 'islamic') setV('ex-subject', 'التربية الإسلامية');
    else if (key === 'arabic') setV('ex-subject', 'اللغة العربية');
    else if (key === 'math') setV('ex-subject', 'الرياضيات');
    else if (key === 'science') setV('ex-subject', 'العلوم');
    else if (key === 'strict') { setV('ac-max-dev', '1'); setV('ac-maxwarn', '1'); }
    AppFacade.onToggleMultiLevel(); toast('تم تطبيق القالب السريع.');
  },
  onToggleMultiLevel: () => { appState.isMultiLevel = Boolean($<HTMLInputElement>('ex-multi')?.checked); $('ex-lv-tabs')?.classList.toggle('hidden', !appState.isMultiLevel); $('btn-regen-lv')?.classList.toggle('hidden', !appState.isMultiLevel); renderQuestionsEditor(); },
  switchExamLevel: (lv: LevelId) => { appState.activeLevel = lv; document.querySelectorAll('.lv-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-lv') === lv)); renderQuestionsEditor(); },
  addManualQuestion: () => { activeQRef().push(normalizeQuestion({ type: 'mcq', text: '', options: ['', '', '', ''] }, activeQRef().length, 'Q', Number($<HTMLSelectElement>('ex-opt-count')?.value || 4))); renderQuestionsEditor(); },
  regenerateActiveLevel: () => void AppFacade.generateExamQuestions(appState.activeLevel),
  runQualityAudit: () => {
    const w = auditQuestionsQuality(activeQRef(), appState.isMultiLevel ? appState.activeLevel : undefined);
    showAlert('ex-alert', w.length ? 'warn' : 'ok', w.length ? w.join('\n') : 'جميع الأسئلة اجتازت فحص الصياغة والتشكيل بنجاح 100%.');
  },
  openBulkPasteModal: () => { const b = $<HTMLTextAreaElement>('bulk-txt'); if (b) b.value = ''; $('modal-bulk')?.classList.remove('hidden'); },
  importBulkQuestions: () => {
    const raw = ($<HTMLTextAreaElement>('bulk-txt')?.value || '').trim(); if (!raw) return;
    const blocks = raw.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
    const arr = activeQRef(); let n = 0;
    blocks.forEach((blk) => {
      const lines = blk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return;
      const qT = lines[0].replace(/^\d+[\.\-\)]\s*/, '');
      let ci = 0;
      const opts = lines.slice(1).map((o, i) => { if (/^[\*✓]/.test(o)) { ci = i; return o.replace(/^[\*✓]\s*/, ''); } return o; });
      const type: 'tf' | 'mcq' = opts.length === 2 && (opts[0].includes('صح') || opts[1].includes('خطأ')) ? 'tf' : 'mcq';
      arr.push(normalizeQuestion({ type, text: qT, options: opts, correctIndex: ci }, arr.length, 'P')); n++;
    });
    closeModal('modal-bulk'); renderQuestionsEditor(); AppFacade.setExamStep(2); toast('تم استيراد ' + n + ' سؤال.');
  },
  openCsvImportModal: () => openCsvImportModal(() => activeQRef(), () => { renderQuestionsEditor(); AppFacade.setExamStep(2); }),
  openCloneAdaptLevelModal: () => {
    if (!appState.isMultiLevel) { toast('فعّل خيار «3 مستويات عمرية» أولاً لاستخدام النسخ بين المستويات.'); return; }
    const srcQs = activeQRef();
    if (!srcQs.length) { toast('المستوى الحالي فارغ — أضف أو ولّد أسئلة أولاً.'); return; }
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    const metas = getActiveLevelMeta();
    const curMeta = metas.find((m) => m.id === appState.activeLevel);
    t.textContent = 'نسخ وتكييف أسئلة المستوى';
    b.innerHTML = '<div class="alert alert-ok" style="margin-bottom:10px;">المصدر: <strong>' + esc(curMeta?.label || appState.activeLevel) + '</strong> (' + srcQs.length + ' سؤال)</div>';

    const targetWrap = document.createElement('div'); targetWrap.className = 'field';
    targetWrap.innerHTML = '<label>اختر المستوى الهدف</label>';
    const targetSel = document.createElement('select'); targetSel.className = 'select';
    metas.filter((m) => m.id !== appState.activeLevel).forEach((m) => {
      const o = document.createElement('option'); o.value = m.id; o.textContent = m.label + ' (' + m.ageRange + ')'; targetSel.appendChild(o);
    });
    targetWrap.appendChild(targetSel);

    const modeWrap = document.createElement('div'); modeWrap.className = 'field';
    modeWrap.innerHTML = '<label>طريقة النسخ والتكييف</label>';
    const modeSel = document.createElement('select'); modeSel.className = 'select';
    modeSel.innerHTML =
      '<option value="direct">نسخ مباشر كما هي (فوري بلا إنترنت)</option>' +
      '<option value="simplify">تكييف وتبسيط بالذكاء الاصطناعي (للصغار بتشكيل كامل)</option>' +
      '<option value="deepen">تكييف وتعميق بالذكاء الاصطناعي (للكبار بمواقف واقعية)</option>' +
      '<option value="rephrase">إعادة صياغة مختلفة بالذكاء (منع تطابق الأسئلة)</option>';
    modeWrap.appendChild(modeSel);

    const goBtn = makeBtn('تنفيذ النسخ والتكييف الآن ✨', 'btn-gold btn-block', async () => {
      const dstId = targetSel.value as LevelId;
      const dstMeta = metas.find((m) => m.id === dstId) || { id: dstId, label: dstId, ageRange: '' };
      const mode = modeSel.value as 'direct' | 'simplify' | 'deepen' | 'rephrase';
      closeModal('modal-sheet');
      if (mode === 'direct') {
        appState.draftLevels[dstId] = srcQs.map((q, k) => normalizeQuestion(JSON.parse(JSON.stringify(q)), k, dstId, q.options?.length || 4));
        AppFacade.switchExamLevel(dstId);
        toast('تم نسخ ' + srcQs.length + ' سؤالاً إلى ' + dstMeta.label + '.');
        return;
      }
      setBusy(true, 'جارٍ تكييف ' + srcQs.length + ' سؤالاً إلى ' + dstMeta.label + '...');
      try {
        const adapted = await adaptLevelQuestions(
          srcQs,
          dstId,
          dstMeta.label,
          dstMeta.ageRange,
          mode,
          ($<HTMLTextAreaElement>('ex-source')?.value || ''),
          (m) => setBusy(true, m)
        );
        appState.draftLevels[dstId] = adapted;
        AppFacade.switchExamLevel(dstId);
        toast('تم تكييف ' + adapted.length + ' سؤالاً بنجاح لـ ' + dstMeta.label + '!');
      } catch (err) {
        toast((err as Error).message);
      } finally {
        setBusy(false);
      }
    });
    goBtn.style.marginTop = '10px';
    b.append(targetWrap, modeWrap, goBtn);
    $('modal-sheet')?.classList.remove('hidden');
  },
  setQuickQCount: (n: number) => {
    haptic();
    const el = $<HTMLInputElement>('ex-qcount');
    if (el) el.value = String(Math.max(1, Math.min(100, n)));
    toast('تم ضبط العدد إلى ' + n + ' سؤالاً.');
  },
  toggleUiMode: () => {
    haptic();
    appState.settings.uiMode = appState.settings.uiMode === 'expert' ? 'simple' : 'expert';
    saveSettingsOnly();
    applyThemeAndHeader();
    toast(appState.settings.uiMode === 'expert' ? 'تم تفعيل الوضع الاحترافي الشامل.' : 'تم تفعيل الوضع البسيط الواضح.');
  },
  setUiMode: (m: string) => {
    appState.settings.uiMode = m === 'expert' ? 'expert' : 'simple';
    saveSettingsOnly();
    applyThemeAndHeader();
    toast(appState.settings.uiMode === 'expert' ? 'الوضع الاحترافي الشامل' : 'الوضع البسيط الواضح');
  },
  filterSettingsCards: (rawQ: string) => {
    $('set-search-clr')?.classList.toggle('hidden', !String(rawQ || '').trim());
    const q = normAr(rawQ);
    const panes = document.querySelectorAll<HTMLElement>('#page-settings .set-pane');
    const cards = document.querySelectorAll<HTMLElement>('#page-settings .set-card');
    if (!q) {
      cards.forEach((c) => c.classList.remove('hidden'));
      AppFacade.setSettingsView(appState.settingsView);
      return;
    }
    panes.forEach((p) => p.classList.remove('hidden'));
    cards.forEach((c) => {
      const hit = normAr(c.textContent || '').includes(q);
      c.classList.toggle('hidden', !hit);
    });
  },
  applyLevelPreset: (presetId: string) => {
    haptic();
    const found = LEVEL_NAMING_PRESETS.find((p) => p.id === presetId) || LEVEL_NAMING_PRESETS[0];
    appState.settings.customLevels = JSON.parse(JSON.stringify(found.levels));
    const s1 = $<HTMLSelectElement>('ex-lv-preset'); if (s1) s1.value = found.id;
    const s2 = $<HTMLSelectElement>('set-lv-preset'); if (s2) s2.value = found.id;
    saveSettingsOnly();
    syncLevelTabsUI();
    toast('تم تطبيق حزمة المستويات: ' + found.name);
  },
  syncLevelLabelsFromExam: () => {
    appState.settings.customLevels = readCustomLevelsFromExamInputs();
    saveSettingsOnly();
    syncLevelTabsUI();
  },
  rebalanceActiveLevel: () => {
    haptic();
    const arr = activeQRef();
    if (!arr.length) { toast('لا توجد أسئلة للخلط.'); return; }
    const balanced = balanceAndShuffleMcqList(arr);
    if (appState.isMultiLevel) appState.draftLevels[appState.activeLevel] = balanced;
    else appState.draftQuestions = balanced;
    renderQuestionsEditor();
    toast('تم خلط وتوزيع الإجابات الصحيحة بالتساوي على جميع الخيارات.');
  },
  bulkSetQuestionPoints: async () => {
    const raw = await askPrompt({
      title: 'توحيد درجة الأسئلة',
      message: 'أدخل الدرجة الموحّدة لجميع أسئلة هذا المستوى (مثال: 1 أو 2 أو 5):',
      defaultValue: '1',
      placeholder: '1',
      inputType: 'number',
      okText: 'تطبيق الدرجة'
    });
    if (raw === null) return;
    const normNum = raw.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    const pts = Math.max(1, Math.min(100, Number(normNum) || 1));
    activeQRef().forEach((q) => { q.points = pts; });
    renderQuestionsEditor();
    toast('تم توحيد درجة كل سؤال إلى ' + pts + '.');
  },
  generateMoreQuestions: async (extraCount = 5) => {
    showAlert('ex-alert', '', '');
    const src = ($<HTMLTextAreaElement>('ex-source')?.value || '').trim();
    if (!appState.examFiles.length && src.length < 10) { toast('أرفق ملفاً أو اكتب نص الدرس أولاً.'); return; }
    const curArr = activeQRef();
    const lvTarget = appState.isMultiLevel ? appState.activeLevel : undefined;
    setBusy(true, 'جارٍ توليد ' + extraCount + ' أسئلة إضافية بدون تكرار...');
    try {
      const existingTexts = appState.isMultiLevel
        ? (['L1', 'L2', 'L3'] as LevelId[]).flatMap((l) => appState.draftLevels[l].map((q) => q.text.slice(0, 80)))
        : curArr.map((q) => q.text.slice(0, 80));
      const out = await generateGroundedExam({
        title: ($<HTMLInputElement>('ex-title')?.value || '').trim(),
        subject: ($<HTMLInputElement>('ex-subject')?.value || '').trim(),
        grade: ($<HTMLInputElement>('ex-grade')?.value || '').trim(),
        sourceText: src,
        passage: ($<HTMLTextAreaElement>('ex-passage')?.value || '').trim(),
        files: appState.examFiles,
        isMultiLevel: appState.isMultiLevel,
        singleLevel: lvTarget,
        existingOtherQuestions: existingTexts,
        qCount: extraCount,
        qTypes: $<HTMLSelectElement>('ex-qtypes')?.value || 'mixed',
        optionCount: Number($<HTMLSelectElement>('ex-opt-count')?.value || 4),
        questionStyle: $<HTMLSelectElement>('ex-qstyle')?.value || 'direct',
        questionLength: ($<HTMLSelectElement>('ex-qlen')?.value as 'short' | 'medium' | 'detailed') || 'short',
        difficulty: ($<HTMLSelectElement>('ex-qdiff')?.value as 'easy' | 'balanced' | 'challenging') || 'balanced',
        vocalizeL1: Boolean($<HTMLInputElement>('ex-voc-l1')?.checked ?? true),
        perLevelCounts: Boolean($<HTMLInputElement>('ex-per-lv-en')?.checked) ? {
          L1: Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcnt-l1')?.value || 8))),
          L2: Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcnt-l2')?.value || 10))),
          L3: Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcnt-l3')?.value || 12)))
        } : undefined,
        customLevels: readCustomLevelsFromExamInputs(),
        strictGrounding: Boolean($<HTMLInputElement>('ex-strict')?.checked),
        onProgress: (m) => setBusy(true, m)
      });
      const added = lvTarget ? (out.levels?.[lvTarget] || []) : (out.questions || []);
      if (added.length) {
        const merged = balanceAndShuffleMcqList([...curArr, ...added]);
        if (appState.isMultiLevel) appState.draftLevels[appState.activeLevel] = merged;
        else appState.draftQuestions = merged;
        renderQuestionsEditor();
        toast('تمت إضافة ' + added.length + ' أسئلة جديدة (المجموع الآن: ' + merged.length + ').');
      }
    } catch (err) {
      showAlert('ex-alert', 'bad', (err as Error).message);
    } finally {
      setBusy(false);
    }
  },
  openStudentPreviewModal: () => {
    const metas = getActiveLevelMeta();
    const sections = appState.isMultiLevel
      ? metas.map((m) => ({ heading: m.label + ' (' + m.ageRange + ')', list: appState.draftLevels[m.id] || [] }))
      : [{ heading: ($<HTMLInputElement>('ex-title')?.value || 'الاختبار الموحد').trim(), list: appState.draftQuestions }];
    const liveUrl = appState.editingExamId ? buildExamLink(appState.editingExamId) + '&preview=teacher' : undefined;
    renderExamOverviewSheet('استعراض كامل الأسئلة ومفتاح الحل', sections, liveUrl);
  },
  confirmClearExamDraft: () => askConfirm('مسح المسودة', 'مسح مسودة الاختبار الحالية؟', 'مسح', () => {
    appState.editingExamId = null; appState.draftQuestions = []; appState.draftLevels = { L1: [], L2: [], L3: [] }; appState.examFiles = [];
    $('ex-edit-banner')?.classList.add('hidden');
    ['ex-title', 'ex-source', 'ex-subject', 'ex-grade', 'ex-passage'].forEach((id) => { const e = $<HTMLInputElement>(id); if (e) e.value = ''; });
    renderExamFileChips(); renderQuestionsEditor(); AppFacade.setExamStep(1); toast('تم مسح المسودة.');
  }),
  cancelEditExam: () => { appState.editingExamId = null; $('ex-edit-banner')?.classList.add('hidden'); const b = $('btn-pub-txt'); if (b) b.textContent = 'اعتماد ونشر الاختبار وتوليد الرابط والـ QR'; toast('تم إلغاء التعديل.'); },
  applyRosterToExam: () => { const r = appState.rosters.find((x) => x.id === ($<HTMLSelectElement>('ac-roster-sel')?.value || '')); const al = $<HTMLTextAreaElement>('ac-allowed'); if (r && al) al.value = r.names.join('\n'); },
  generateExamQuestions: async (singleLv?: LevelId) => {
    showAlert('ex-alert', '', '');
    const src = ($<HTMLTextAreaElement>('ex-source')?.value || '').trim();
    if (!appState.examFiles.length && src.length < 10) { toast('أرفق ملفاً أو اكتب نص الدرس أولاً.'); return; }
    setBusy(true, 'جارٍ توليد أسئلة ملتزمة بصلب الدرس (دقة 8192 توكن)...');
    void acquireScreenWakeLock();
    try {
      const out = await generateGroundedExam({
        title: ($<HTMLInputElement>('ex-title')?.value || '').trim(),
        subject: ($<HTMLInputElement>('ex-subject')?.value || '').trim(),
        grade: ($<HTMLInputElement>('ex-grade')?.value || '').trim(),
        sourceText: src,
        passage: ($<HTMLTextAreaElement>('ex-passage')?.value || '').trim(),
        files: appState.examFiles,
        isMultiLevel: appState.isMultiLevel,
        singleLevel: singleLv,
        existingOtherQuestions: singleLv ? (['L1', 'L2', 'L3'] as LevelId[]).filter((l) => l !== singleLv).flatMap((l) => appState.draftLevels[l].map((q) => q.text.slice(0, 80))) : [],
        qCount: Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcount')?.value || 10))),
        qTypes: $<HTMLSelectElement>('ex-qtypes')?.value || 'mixed',
        optionCount: Number($<HTMLSelectElement>('ex-opt-count')?.value || 4),
        questionStyle: $<HTMLSelectElement>('ex-qstyle')?.value || 'direct',
        questionLength: ($<HTMLSelectElement>('ex-qlen')?.value as 'short' | 'medium' | 'detailed') || 'short',
        difficulty: ($<HTMLSelectElement>('ex-qdiff')?.value as 'easy' | 'balanced' | 'challenging') || 'balanced',
        vocalizeL1: Boolean($<HTMLInputElement>('ex-voc-l1')?.checked ?? true),
        perLevelCounts: Boolean($<HTMLInputElement>('ex-per-lv-en')?.checked) ? {
          L1: Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcnt-l1')?.value || 8))),
          L2: Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcnt-l2')?.value || 10))),
          L3: Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcnt-l3')?.value || 12)))
        } : undefined,
        customLevels: readCustomLevelsFromExamInputs(),
        strictGrounding: Boolean($<HTMLInputElement>('ex-strict')?.checked),
        onProgress: (m) => setBusy(true, m)
      });
      if (out.levels) {
        if (singleLv) appState.draftLevels[singleLv] = out.levels[singleLv];
        else appState.draftLevels = out.levels;
      }
      if (out.questions) appState.draftQuestions = out.questions;
      const et = $<HTMLInputElement>('ex-title'); if (et && !et.value.trim() && out.suggestedTitle) et.value = out.suggestedTitle;
      const es = $<HTMLInputElement>('ex-subject'); if (es && !es.value.trim() && out.suggestedSubject) es.value = out.suggestedSubject;
      renderQuestionsEditor();
      AppFacade.setExamStep(2);
      showAlert('ex-alert', 'ok', 'تم التوليد بالتزام كامل بنص الدرس عبر (' + out.model + ') مع إرفاق الدليل النصي لكل سؤال.');
    } catch (err) { showAlert('ex-alert', 'bad', (err as Error).message); } finally { releaseScreenWakeLock(); setBusy(false); }
  },
  exportPaperExam: (mode: 'both' | 'student' | 'teacher' = 'both', paperStyle: ExamPaperStyle = 'royal_official') =>
    exportPrintablePaperExam($<HTMLInputElement>('ex-title')?.value || 'اختبار', $<HTMLInputElement>('ex-subject')?.value || 'عام', Number($<HTMLInputElement>('ex-duration')?.value || 15), activeQRef(), mode, paperStyle),
  openPaperExportMenu: () => {
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = '🖨️ استوديو طباعة الاختبارات الاحترافية A4';
    b.innerHTML =
      '<p class="muted" style="margin-bottom:8px;">اختر التصميم الأكاديمي للورقة ثم نوع النسخة المطلوبة:</p>' +
      '<div class="field" style="margin-bottom:10px;"><label for="pe-style-sel">قالب تصميم ورقة الاختبار A4</label>' +
      '<select id="pe-style-sel" class="select">' +
      '<option value="royal_official" selected>🏛️ الرسمية الملكية (شعار + بسملة + صندوق درجات + دوائر تظليل)</option>' +
      '<option value="modern_exec">📰 العصرية بعمودين (تنظيم سويسري يوفر الورق)</option>' +
      '<option value="kids_friendly">🌟 ورقة البراعم الميسّرة (خط كبير وبطاقات مريحة)</option>' +
      '<option value="bubble_omr">⭕ الاختبار + ورقة التظليل المنفصلة (OMR للتصحيح السريع)</option>' +
      '</select></div>';
    const getSt = () => (($<HTMLSelectElement>('pe-style-sel')?.value || 'royal_official') as ExamPaperStyle);
    const col = document.createElement('div'); col.style.cssText = 'display:flex;flex-direction:column;gap:8px;';
    col.append(
      makeBtn('📄 نسخة الطالب فقط (بدون حل)', 'btn-primary btn-block', () => { const st = getSt(); closeModal('modal-sheet'); AppFacade.exportPaperExam('student', st); }),
      makeBtn('🔑 نموذج الإجابة الرسمي للمعلم (مع الحل والتعليل)', 'btn-gold btn-block', () => { const st = getSt(); closeModal('modal-sheet'); AppFacade.exportPaperExam('teacher', st); }),
      makeBtn('📚 الحزمة الكاملة (نموذج أ + نموذج ب + نموذج المعلم)', 'btn-outline btn-block', () => { const st = getSt(); closeModal('modal-sheet'); AppFacade.exportPaperExam('both', st); })
    );
    b.appendChild(col);
    $('modal-sheet')?.classList.remove('hidden');
  },
  filterEditorQuestions: () => {
    const q = normAr($<HTMLInputElement>('ex-q-search')?.value || '');
    const tf = $<HTMLSelectElement>('ex-q-type-flt')?.value || 'all';
    document.querySelectorAll<HTMLElement>('#ex-q-list .q-card').forEach((card) => {
      const cType = card.getAttribute('data-qtype') || '';
      const cTxt = card.getAttribute('data-qtext') || '';
      const matchType = tf === 'all' || cType === tf;
      const matchTxt = !q || cTxt.includes(q);
      card.classList.toggle('hidden', !(matchType && matchTxt));
    });
  },
  openPreFlightModal: () => {
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = '🔍 تقرير الجاهزية الشامل قبل النشر';
    b.innerHTML = '';
    const title = ($<HTMLInputElement>('ex-title')?.value || '').trim();
    const metas = getActiveLevelMeta();
    const sections = appState.isMultiLevel
      ? metas.map((m) => ({ id: m.id, label: m.label, qs: appState.draftLevels[m.id] || [] }))
      : [{ id: undefined as LevelId | undefined, label: title || 'الاختبار الموحد', qs: appState.draftQuestions }];

    const rows: string[] = [];
    rows.push('<div class="st-row"><span>عنوان الاختبار</span><span class="badge ' + (title ? 'b-ok' : 'b-bad') + '">' + (title ? esc(title) : 'مفقود!') + '</span></div>');
    let totalAllQ = 0, totalWarns = 0;
    sections.forEach((sec) => {
      totalAllQ += sec.qs.length;
      const pts = sec.qs.reduce((s, q) => s + (Number(q.points) || 1), 0);
      const warns = auditQuestionsQuality(sec.qs, sec.id);
      totalWarns += warns.length;
      rows.push(
        '<div class="st-row"><span>' + esc(sec.label) + '</span><span class="badge ' +
        (sec.qs.length === 0 ? 'b-bad' : warns.length ? 'b-warn' : 'b-ok') + '">' +
        sec.qs.length + ' سؤال • ' + pts + ' درجة' + (warns.length ? (' • ' + warns.length + ' تنبيه') : ' ✓') + '</span></div>'
      );
    });
    const showFb = Boolean($<HTMLInputElement>('ac-feedback')?.checked);
    const allowBk = Boolean($<HTMLInputElement>('ac-allow-back')?.checked);
    rows.push('<div class="st-row"><span>إظهار أخطاء الطالب فور التسليم</span><span class="badge ' + (showFb ? 'b-ok' : 'b-warn') + '">' + (showFb ? 'مُفعّل ✓' : 'مُطفأ') + '</span></div>');
    rows.push('<div class="st-row"><span>السماح بالرجوع للسؤال السابق</span><span class="badge b-primary">' + (allowBk ? 'مسموح' : 'للأمام فقط') + '</span></div>');

    const statusHtml = '<div class="alert ' + (totalAllQ === 0 || !title ? 'alert-bad' : totalWarns ? 'alert-warn' : 'alert-ok') + '">' +
      (totalAllQ === 0 || !title ? '⚠️ الاختبار غير جاهز بعد — أكمل العنوان والأسئلة.' : totalWarns ? ('ℹ️ الاختبار جاهز مع ' + totalWarns + ' ملاحظة جودة اختيارية.') : '✅ الاختبار جاهز 100% ومطابق لمعايير الجودة!') +
      '</div>';
    b.innerHTML = statusHtml + rows.join('');
    if (totalAllQ > 0 && title) {
      const pubBtn = makeBtn('اعتماد ونشر الاختبار الآن 🚀', 'btn-primary btn-block', () => { closeModal('modal-sheet'); void AppFacade.publishExam(); });
      pubBtn.style.marginTop = '12px';
      b.appendChild(pubBtn);
    }
    $('modal-sheet')?.classList.remove('hidden');
  },
  publishExam: async () => {
    const title = ($<HTMLInputElement>('ex-title')?.value || '').trim();
    if (!title) { toast('اكتب عنوان الاختبار.'); return; }
    const rawAl = ($<HTMLTextAreaElement>('ac-allowed')?.value || '').trim();
    const ac = {
      maxStudentsPerDevice: Number($<HTMLSelectElement>('ac-max-dev')?.value || 10),
      allowSharedDevice: Number($<HTMLSelectElement>('ac-max-dev')?.value || 10) !== 1,
      drawCount: Number($<HTMLInputElement>('ac-draw-count')?.value || 0),
      rejectOvertimeMin: Number($<HTMLInputElement>('ac-reject-over')?.value || 0),
      showWarmup: Boolean($<HTMLInputElement>('ac-warmup')?.checked),
      askSection: Boolean($<HTMLInputElement>('ac-ask-sec')?.checked),
      detectFastGuess: Boolean($<HTMLInputElement>('ac-fast-guess')?.checked),
      perOptionAudio: Boolean($<HTMLInputElement>('ac-kids-audio')?.checked),
      highlightSpoken: Boolean($<HTMLInputElement>('ac-kids-audio')?.checked),
      slowSpeechForKids: Boolean($<HTMLInputElement>('ac-kids-audio')?.checked),
      enableAudioRead: Boolean($<HTMLInputElement>('ac-kids-audio')?.checked),
      autoKidsFont: true, colorKidsBadges: true, sanitizeMathSpeech: true, warnInAppBrowser: true, enableSfx: true,
      lockSessionLevel: true, countActiveSessions: true,
      showTimer: Boolean($<HTMLInputElement>('ac-show-timer')?.checked ?? true),
      showPoints: Boolean($<HTMLInputElement>('ac-show-points')?.checked ?? true),
      showExplanation: Boolean($<HTMLInputElement>('ac-show-exp')?.checked ?? true),
      requireTripleName: Boolean($<HTMLInputElement>('ac-triple')?.checked),
      allowRetake: !Boolean($<HTMLInputElement>('ac-noretry')?.checked),
      shuffleQuestions: Boolean($<HTMLInputElement>('ac-shuffle')?.checked),
      shuffleOptions: Boolean($<HTMLInputElement>('ac-shuffle-opts')?.checked ?? true),
      showScoreToStudent: Boolean($<HTMLInputElement>('ac-show-score')?.checked),
      showCardToStudent: Boolean($<HTMLInputElement>('ac-show-card')?.checked),
      showFeedbackAfterSubmit: Boolean($<HTMLInputElement>('ac-feedback')?.checked),
      practiceMode: Boolean($<HTMLInputElement>('ac-practice')?.checked),
      honorPledge: Boolean($<HTMLInputElement>('ac-pledge')?.checked),
      screenWatermark: Boolean($<HTMLInputElement>('ac-watermark')?.checked),
      delayFeedbackUntilClose: Boolean($<HTMLInputElement>('ac-delay-fb')?.checked),
      lockStudentLevelFromRoster: Boolean($<HTMLInputElement>('ac-lock-stu-lv')?.checked),
      examPin: ($<HTMLInputElement>('ac-pin')?.value || '').trim(),
      openAt: $<HTMLInputElement>('ac-open')?.value || '',
      closeAt: $<HTMLInputElement>('ac-close')?.value || '',
      customEndMessage: ($<HTMLInputElement>('ac-end-msg')?.value || '').trim(),
      allowedNames: rawAl ? rawAl.split(/\r?\n/).map((s) => s.trim()).filter(Boolean) : [],
      maxWarnings: Number($<HTMLSelectElement>('ac-maxwarn')?.value || 2),
      allowBackNav: Boolean($<HTMLInputElement>('ac-allow-back')?.checked),
      passMark: Number($<HTMLSelectElement>('ac-pass-mark')?.value || 60),
      perQuestionSec: Number($<HTMLSelectElement>('ac-per-q-sec')?.value || 0)
    };
    const activeMetas = getActiveLevelMeta();
    const reqCnt = Math.max(1, Number($<HTMLInputElement>('ex-qcount')?.value || 8));
    if (appState.isMultiLevel) {
      const counts = activeMetas.map((m) => ({ name: m.label, n: (appState.draftLevels[m.id] || []).length }));
      const totalAll = counts.reduce((s, x) => s + x.n, 0);
      if (totalAll === 0) { toast('أضف أسئلة أولاً قبل النشر.'); return; }
      const shortLvs = counts.filter((x) => x.n > 0 && x.n < Math.min(3, reqCnt));
      const emptyLvs = counts.filter((x) => x.n === 0);
      if (emptyLvs.length || shortLvs.length) {
        const msg =
          (emptyLvs.length ? 'تنبيه: توجد مستويات فارغة (' + emptyLvs.map((x) => x.name).join('، ') + ').\n' : '') +
          (shortLvs.length ? 'تنبيه: توجد مستويات بعدد أسئلة قليل جداً (' + shortLvs.map((x) => x.name + ': ' + x.n).join('، ') + ').\n' : '') +
          'هل تريد المتابعة والنشر رغم ذلك؟ (اختر إلغاء لإكمال النقص أولاً)';
        const okCont = await askConfirmAsync('تنبيه قبل النشر', msg, 'متابعة النشر');
        if (!okCont) return;
      }
    } else if (!appState.draftQuestions.length) {
      toast('أضف أسئلة أولاً قبل النشر.'); return;
    }
    // v67.0 Hard Pre-Flight Zero-Error Gate: catch fatal errors ([خطأ]) before publishing!
    const allQsCheck = appState.isMultiLevel
      ? [...appState.draftLevels.L1, ...appState.draftLevels.L2, ...appState.draftLevels.L3]
      : appState.draftQuestions;
    const fatalIssues = auditQuestionsQuality(allQsCheck).filter((w) => w.includes('[خطأ]'));
    if (fatalIssues.length) {
      const okForce = await askConfirmAsync(
        '🛑 تم رصد ' + fatalIssues.length + ' أخطاء حرجة قبل النشر',
        fatalIssues.slice(0, 6).join('\n') + (fatalIssues.length > 6 ? '\n... والمزيد' : '') + '\n\nننصح بالعودة للأسئلة وإصلاحها أولاً لتفادي أي خطأ أمام الطلاب.',
        'نشر على مسؤوليتي'
      );
      if (!okForce) { AppFacade.setExamStep(2); return; }
    }
    const payload = {
      action: appState.editingExamId ? 'updateExam' : 'createExam',
      examId: appState.editingExamId || undefined,
      title, subject: $<HTMLInputElement>('ex-subject')?.value || 'عام',
      grade: $<HTMLInputElement>('ex-grade')?.value || '', durationMin: Number($<HTMLInputElement>('ex-duration')?.value || 15),
      passage: $<HTMLTextAreaElement>('ex-passage')?.value || '', antiCheat: ac,
      isMultiLevel: appState.isMultiLevel,
      levels: appState.isMultiLevel ? activeMetas.map((m) => ({ ...m, questions: appState.draftLevels[m.id] })).filter((l) => l.questions.length > 0) : [],
      questions: appState.isMultiLevel ? [] : appState.draftQuestions
    };
    setBusy(true, 'جارٍ النشر وتوليد الرابط والـ QR...');
    try {
      const res = await cloudPost(payload, 30000);
      const eid = String(res.examId || '');
      appState.editingExamId = null; $('ex-edit-banner')?.classList.add('hidden');
      await syncAll(false);
      openQrModal(title, buildExamLink(eid), { examId: eid, title, subject: payload.subject, grade: payload.grade, durationMin: payload.durationMin, status: 'active' as const, isMultiLevel: payload.isMultiLevel, questionCount: 0, submissionsCount: 0, antiCheat: ac });
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  },
  copyQrLink: () => void copyText($<HTMLInputElement>('qr-link')?.value || '', 'تم نسخ الرابط القصير.'),
  shareQrInvite: () => { const ex = appState.qrExamObj; void sharePlainText(ex ? ex.title : 'اختبار', ex ? buildInviteMsg(ex) : ($<HTMLInputElement>('qr-link')?.value || '')); },
  // Results & Tools
  setResultsView: (v: 'papers' | 'classes' | 'analytics' | 'lms') => {
    appState.resultsView = v;
    (['papers', 'classes', 'analytics', 'lms'] as const).forEach((k) => { $('res-t-' + k)?.classList.toggle('active', k === v); $('res-view-' + k)?.classList.toggle('hidden', k !== v); });
    $('res-filter-card')?.classList.toggle('hidden', v === 'classes' || v === 'lms');
    if (v === 'classes') renderAutoClasses();
    if (v === 'lms') renderAttendanceLms();
    if (v === 'analytics') requestAnimationFrame(() => renderAnalyticsView());
  },
  setClassMode: (m: 'levels' | 'unified') => { appState.classMode = m; $('cls-m-lv')?.classList.toggle('active', m === 'levels'); $('cls-m-uni')?.classList.toggle('active', m === 'unified'); renderAutoClasses(); },
  openPodiumHonorRoll, openVisualJourneyCard,
  shareResultsWhatsApp: () => openCustomWhatsAppReportModal(getFilteredResults()),
  openAbsentModal: () => {
    const eid = $<HTMLSelectElement>('res-exam-sel')?.value || '';
    if (!eid) { toast('اختر اختباراً محدداً من القائمة أعلاه أولاً.'); return; }
    if (!appState.rosters.length) { toast('أضف صفّك في الإعدادات ← الصفوف أولاً.'); goTab('settings'); AppFacade.setSettingsView('rosters'); return; }
    const ex = appState.exams.find((e) => e.examId === eid);
    const done = new Set(appState.results.filter((r) => r.examId === eid).map((r) => normAr(r.studentName)));
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = 'كشف الغائبين — ' + (ex ? ex.title : eid);
    b.innerHTML = '';
    const sel = document.createElement('select'); sel.className = 'select'; sel.style.marginBottom = '10px';
    appState.rosters.forEach((r, idx) => { const o = document.createElement('option'); o.value = String(idx); o.textContent = r.name + ' (' + r.names.length + ' طالب)'; sel.appendChild(o); });
    const listBox = document.createElement('div');
    const drawAbsent = () => {
      const ros = appState.rosters[Number(sel.value) || 0];
      const absent = ros.names.filter((nm) => !done.has(normAr(nm)));
      listBox.innerHTML = '<div class="alert ' + (absent.length ? 'alert-warn' : 'alert-ok') + '">' + (absent.length ? ('عدد المتغيبين في ' + esc(ros.name) + ': ' + absent.length + ' من ' + ros.names.length) : 'جميع طلاب ' + esc(ros.name) + ' أتمّوا الاختبار!') + '</div>';
      absent.forEach((nm, i) => { listBox.innerHTML += '<div class="st-row"><span>' + (i + 1) + '. ' + esc(nm) + '</span><span class="badge b-bad">لم يقدّم</span></div>'; });
      if (absent.length) {
        const sh = makeBtn('إرسال تذكير الغائبين على واتساب', 'btn-success btn-block btn-sm', () => void sharePlainText('تذكير', 'تذكير باختبار: ' + (ex ? ex.title : eid) + '\n' + absent.map((x, i) => (i + 1) + '. ' + x).join('\n') + '\n' + buildExamLink(eid)));
        sh.style.marginTop = '10px'; listBox.appendChild(sh);
      }
    };
    sel.onchange = drawAbsent;
    drawAbsent();
    b.append(sel, listBox);
    $('modal-sheet')?.classList.remove('hidden');
  },
  openLiveRadarFromResults: () => {
    const eid = $<HTMLSelectElement>('res-exam-sel')?.value || (appState.exams[0]?.examId || '');
    if (!eid) { toast('لا يوجد اختبار منشور.'); return; }
    const ex = appState.exams.find((e) => e.examId === eid);
    openLiveRadar(eid, ex ? ex.title : eid);
  },
  buildRemedialExam: () => {
    if (!appState.lastWeakQuestions.length) return;
    goTab('exams'); AppFacade.setExamsView('create'); AppFacade.setExamStep(1);
    const et = $<HTMLInputElement>('ex-title'), ex = $<HTMLTextAreaElement>('ex-source');
    if (et) et.value = 'اختبار علاجي للمراجعة';
    if (ex) ex.value = 'أسئلة علاجية مركّزة حول المفاهيم التي أخطأ بها الطلاب:\n' + appState.lastWeakQuestions.slice(0, 5).map((w, i) => (i + 1) + '. ' + w.text).join('\n');
    toast('تم تجهيز الاختبار العلاجي.');
  },
  openOfflineImportModal: () => { const t = $<HTMLTextAreaElement>('offline-txt'); if (t) t.value = ''; showAlert('offline-log', '', ''); $('modal-offline')?.classList.remove('hidden'); },
  processOfflineImport: async () => {
    const raw = ($<HTMLTextAreaElement>('offline-txt')?.value || '').trim();
    const matches = raw.match(/TAWHID_OFFLINE_V1:[A-Za-z0-9+/=]+/g) || [];
    if (!matches.length) { showAlert('offline-log', 'bad', 'لم يُعثر على كود TAWHID_OFFLINE_V1 صالح.'); return; }
    setBusy(true, 'جارٍ التحقق والتصحيح على الخادم...');
    let ok = 0, fail = 0;
    for (const m of matches) {
      try {
        const b64 = m.split(':')[1];
        const jsonStr = new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
        const env = JSON.parse(jsonStr);
        await cloudPost({ action: 'importOfflineSubmission', submission: env.p || env });
        ok++;
      } catch (_) { fail++; }
    }
    setBusy(false);
    showAlert('offline-log', ok ? 'ok' : 'bad', 'نجح استيراد ' + ok + ' كود' + (fail ? (' • فشل ' + fail) : ''));
    if (ok) await syncAll(false);
  },
  shareTopStudentsBatchCards: async () => {
    const tops = getFilteredResults().filter((r) => (Number(r.percentage) || 0) >= 85).slice(0, 20);
    if (!tops.length) { toast('لا يوجد متفوقون (85%+) في التصفية الحالية.'); return; }
    setBusy(true, 'جارٍ إصدار ' + tops.length + ' بطاقة تفوّق في ملف PDF واحد...');
    try {
      const pages: Array<{ bytes: Uint8Array; w: number; h: number }> = [];
      for (let ti = 0; ti < tops.length; ti++) {
        const r = tops[ti];
        setBusy(true, 'جارٍ تصدير شهادة المتفوق (' + (ti + 1) + ' / ' + tops.length + ')...');
        const arch = r.levelId === 'L1' ? (appState.settings.defaultCertL1 || 'sprout_garden') : r.levelId === 'L2' ? (appState.settings.defaultCertL2 || 'crystal_slab') : (appState.settings.defaultCertL3 || 'royal_laurel');
        const o = await captureOpticalCertificate('single', r, arch, '1:1', 0, 'image/jpeg', 2);
        pages.push({ bytes: dataUrlToUint8(o.dataUrl), w: o.W, h: o.H });
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 16)));
      }
      const pdf = buildPdfUint8FromJpegPages(pages);
      setBusy(false);
      await shareBase64File('Tawhid_Top_Students.pdf', uint8ToBase64Chunked(pdf), 'application/pdf', 'بطاقات المتفوقين', 'بطاقات المتفوقين (' + tops.length + ')');
    } catch (_) { setBusy(false); toast('تعذّر التصدير.'); }
  },
  sharePassingStudentsBatchCards: async () => {
    const passMark = Number(appState.settings.defaultPassMark || 60);
    const passed = getFilteredResults().filter((r) => (Number(r.percentage) || 0) >= passMark).slice(0, 25);
    if (!passed.length) { toast('لا يوجد ناجحون (' + passMark + '%+) في التصفية الحالية.'); return; }
    setBusy(true, 'جارٍ إصدار ' + passed.length + ' بطاقة لجميع الناجحين في ملف PDF واحد...');
    try {
      const pages: Array<{ bytes: Uint8Array; w: number; h: number }> = [];
      for (let pi = 0; pi < passed.length; pi++) {
        const r = passed[pi];
        setBusy(true, 'جارٍ تصدير شهادة الناجح (' + (pi + 1) + ' / ' + passed.length + ')...');
        const arch = r.levelId === 'L1' ? (appState.settings.defaultCertL1 || 'sprout_garden') : r.levelId === 'L2' ? (appState.settings.defaultCertL2 || 'crystal_slab') : (appState.settings.defaultCertL3 || 'royal_laurel');
        const o = await captureOpticalCertificate('single', r, arch, '1:1', 0, 'image/jpeg', 2);
        pages.push({ bytes: dataUrlToUint8(o.dataUrl), w: o.W, h: o.H });
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 16)));
      }
      const pdf = buildPdfUint8FromJpegPages(pages);
      setBusy(false);
      await shareBase64File('Tawhid_Passing_Students.pdf', uint8ToBase64Chunked(pdf), 'application/pdf', 'بطاقات الناجحين', 'بطاقات جميع الناجحين (' + passed.length + ')');
    } catch (_) { setBusy(false); toast('تعذّر التصدير.'); }
  },
  // Awards (Unified Optical DOM/SVG Engine v5.0)
  renderAwardNow,
  onAwardSkillChange: () => { appState.awardSkillBadge = (document.getElementById('aw-skill-sel') as HTMLSelectElement | null)?.value || 'نجم التحسّن والتفوّق'; renderAwardNow(); },
  applyAwardPraisePreset: () => { const v = (document.getElementById('aw-praise-sel') as HTMLSelectElement | null)?.value || ''; const n = $<HTMLInputElement>('aw-note'); if (v && n) { n.value = v; renderAwardNow(); } },
  stepAwardPage: (d: number) => {
    const gt = appState.awardTarget as { list?: StudentResult[] } | null;
    const pages = Math.max(1, Math.ceil(((gt?.list) || []).length / 8));
    const nx = appState.awardPage + d;
    if (nx >= 0 && nx < pages) { appState.awardPage = nx; renderAwardNow(); }
  },
  toggleAwardHideScore: () => { appState.awardHideScore = Boolean($<HTMLInputElement>('aw-hide-score')?.checked); renderAwardNow(); },
  clearAwardBackdrop: async () => { appState.awardBgImg = null; appState.awardBgDataUrl = ''; await idbDelete('kv', 'award_bg'); renderAwardNow(); toast('تمت إزالة الخلفية.'); },
  copyNeonAwardPrompt: () => void copyText('Create a luxury award certificate 3D background: midnight-cobalt velvet and brushed 24K gold framing around outer edges, dramatic spotlight, wide clean center for Arabic typography, ZERO text, ZERO letters, ZERO numbers. Aspect ratio: ' + ($<HTMLSelectElement>('aw-ratio')?.value || '1:1'), 'تم نسخ وصف خلفية التكريم لـ Gemini Neon!'),
  shareAwardPng: async () => {
    if (!appState.awardTarget) return;
    if (!checkTeacherAwardApprovalGate()) return;
    if (appState.awardMode === 'single' && appState.awardFullArtDataUrl) {
      const b64 = appState.awardFullArtDataUrl.split(',')[1] || '';
      const mime = appState.awardFullArtDataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png';
      const r = appState.awardTarget as StudentResult;
      await shareBase64File('Tawhid_Award_' + Date.now() + (mime === 'image/jpeg' ? '.jpg' : '.png'), b64, mime, 'بطاقة تكريم — ' + (r.studentName || ''), 'بطاقة تكريم نتيجة اختبار — ' + (r.studentName || ''));
      return;
    }
    const q = getPreferredExportQuality('aw-export-res');
    const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
    const { W, H } = dimsForRatio(ratio);
    const pr = resolveExportPixelRatio(W, H, q);
    setBusy(true, 'جارٍ تصدير الشهادة بدقة ' + q.toUpperCase() + ' فائقة...');
    try {
      const o = await captureOpticalCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage, 'image/png', pr);
      setBusy(false);
      toast('الشهادة جاهزة بدقة ' + o.W + '×' + o.H + ' (' + q.toUpperCase() + ')');
      await shareBase64File('Tawhid_Cert_' + q.toUpperCase() + '_' + o.W + 'x' + o.H + '.png', o.dataUrl.split(',')[1], 'image/png', appState.settings.schoolName, 'شهادة تقدير');
    } catch (_) { setBusy(false); toast('تعذّرت المشاركة.'); }
  },
  downloadAwardPng: async () => {
    if (!appState.awardTarget) return;
    if (appState.awardMode === 'single' && appState.awardFullArtDataUrl) {
      const mime = appState.awardFullArtDataUrl.startsWith('data:image/jpeg') ? 'image/jpeg' : 'image/png';
      triggerBlobDownload(new Blob([dataUrlToUint8(appState.awardFullArtDataUrl) as BlobPart], { type: mime }), 'Tawhid_Award_' + Date.now() + (mime === 'image/jpeg' ? '.jpg' : '.png'));
      toast('💾 تم حفظ بطاقة التكريم المصوّرة بأعلى جودة!', 'ok');
      return;
    }
    const q = getPreferredExportQuality('aw-export-res');
    const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
    const { W, H } = dimsForRatio(ratio);
    const pr = resolveExportPixelRatio(W, H, q);
    setBusy(true, 'جارٍ حفظ الشهادة بدقة ' + q.toUpperCase() + ' فائقة...');
    try {
      const o = await captureOpticalCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage, 'image/png', pr);
      triggerBlobDownload(new Blob([dataUrlToUint8(o.dataUrl) as BlobPart], { type: 'image/png' }), 'Tawhid_Cert_' + q.toUpperCase() + '_' + o.W + 'x' + o.H + '.png');
      toast('تم حفظ الشهادة بدقة حقيقية: ' + o.W + '×' + o.H + ' (' + q.toUpperCase() + ') ✓');
    } finally { setBusy(false); }
  },
  shareAwardPdf: async () => {
    if (!appState.awardTarget) return;
    if (!checkTeacherAwardApprovalGate()) return;
    const q = getPreferredExportQuality('aw-export-res');
    const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
    const { W, H } = dimsForRatio(ratio);
    const pr = Math.min(resolveExportPixelRatio(W, H, q), 4.5);
    setBusy(true, 'جارٍ بناء شهادة PDF بلا ضغط (' + q.toUpperCase() + ')...');
    try {
      const o = await captureOpticalCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage, 'image/jpeg', pr);
      const pdf = buildPdfUint8FromJpegPages([{ bytes: dataUrlToUint8(o.dataUrl), w: o.W, h: o.H }]);
      setBusy(false);
      await shareBase64File('Tawhid_Cert_2027.pdf', uint8ToBase64Chunked(pdf), 'application/pdf', appState.settings.schoolName, 'شهادة PDF بلا ضغط');
    } catch (_) { setBusy(false); toast('تعذّر التصدير.'); }
  },
  exportAwardReel: async () => {
    if (!appState.awardTarget) return;
    const o = await captureOpticalCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, $<HTMLSelectElement>('aw-ratio')?.value || '4:5', appState.awardPage, 'image/jpeg', 1.2);
    await exportAnimatedStoryReel([o.dataUrl], 'Tawhid_Honor_Reel');
  },
  // Settings, Rosters, Signature, Backups & Audit Log
  setSettingsView: (v: 'ai' | 'exams' | 'studio' | 'rosters' | 'look') => {
    appState.settingsView = v;
    const sIn = $<HTMLInputElement>('set-search-in');
    if (sIn && sIn.value) {
      sIn.value = '';
      document.querySelectorAll<HTMLElement>('#page-settings .set-card').forEach((c) => c.classList.remove('hidden'));
    }
    (['ai', 'exams', 'studio', 'rosters', 'look'] as const).forEach((k) => {
      $('set-t-' + k)?.classList.toggle('active', k === v);
      $('set-v-' + k)?.classList.toggle('hidden', k !== v);
    });
  },
  saveSettings: async () => {
    appState.settings.geminiKey = cleanApiKey($<HTMLInputElement>('set-gemini-key')?.value || '');
    appState.settings.useServerGeminiKey = Boolean($<HTMLInputElement>('set-use-srv-key')?.checked);
    appState.settings.connectionMode = (($<HTMLSelectElement>('set-conn')?.value) === 'direct' ? 'direct' : 'relay');
    appState.settings.geminiModel = $<HTMLSelectElement>('set-model')?.value || DEFAULTS.geminiModel;
    appState.settings.lastWorkingModel = '';
    appState.settings.schoolName = ($<HTMLInputElement>('set-school')?.value || '').trim() || DEFAULTS.schoolName;
    appState.settings.signature = ($<HTMLInputElement>('set-sign')?.value || '').trim() || DEFAULTS.signature;
    appState.settings.adminKey = ($<HTMLInputElement>('set-admin-key')?.value || '').trim();
    appState.settings.scriptUrl = ($<HTMLInputElement>('set-script-url')?.value || '').trim() || DEFAULTS.scriptUrl;
    appState.settings.portalUrl = ($<HTMLInputElement>('set-portal-url')?.value || '').trim() || DEFAULTS.portalUrl;
    appState.settings.teacherStyleNotes = ($<HTMLTextAreaElement>('set-style-notes')?.value || '').trim();
    appState.settings.fontSize = (($<HTMLSelectElement>('set-font-sz')?.value) as 'sm' | 'md' | 'lg') || 'md';
    appState.settings.awardTierThresholds = {
      perfect: Math.max(95, Math.min(100, Number($<HTMLInputElement>('set-th-perfect')?.value || 100))),
      excellence: Math.max(80, Math.min(99, Number($<HTMLInputElement>('set-th-excellence')?.value || 90))),
      excellent: Math.max(70, Math.min(95, Number($<HTMLInputElement>('set-th-excellent')?.value || 80))),
      veryGood: Math.max(60, Math.min(89, Number($<HTMLInputElement>('set-th-verygood')?.value || 70))),
      good: Math.max(50, Math.min(79, Number($<HTMLInputElement>('set-th-good')?.value || 60))),
      goodStart: Math.max(30, Math.min(69, Number($<HTMLInputElement>('set-th-goodstart')?.value || 50))),
      improvementDelta: Math.max(2, Math.min(30, Number($<HTMLInputElement>('set-th-delta')?.value || 5)))
    };
    appState.settings.requireAwardApproval = Boolean($<HTMLInputElement>('set-aw-require-approval')?.checked ?? true);
    appState.settings.dualHijriDate = Boolean($<HTMLInputElement>('set-hijri')?.checked);
    appState.settings.showQrVerifyOnCert = Boolean($<HTMLInputElement>('set-qr-cert')?.checked);
    appState.settings.defaultDurationMin = Math.max(3, Number($<HTMLInputElement>('set-def-dur')?.value || 15));
    appState.settings.defaultQTypes = $<HTMLSelectElement>('set-def-qtypes')?.value || 'mixed';
    appState.settings.defaultShowCard = Boolean($<HTMLInputElement>('set-def-show-card')?.checked);
    appState.settings.strictGroundingDefault = Boolean($<HTMLInputElement>('set-def-strict')?.checked);
    appState.settings.defaultOptionCount = Math.max(3, Math.min(5, Number($<HTMLSelectElement>('set-def-optcount')?.value || 4)));
    appState.settings.defaultQuestionStyle = $<HTMLSelectElement>('set-def-qstyle')?.value || 'direct';
    appState.settings.defaultAllowBackNav = Boolean($<HTMLInputElement>('set-def-back')?.checked);
    appState.settings.defaultQCount = Math.max(1, Math.min(100, Number($<HTMLInputElement>('set-def-qcount')?.value || 10)));
    const curL = getActiveLevelMeta();
    const rdS = (id: string, fb: string) => ($<HTMLInputElement>(id)?.value || '').trim() || fb;
    appState.settings.customLevels = {
      L1: { label: rdS('set-lv1-name', curL[0].label), ageRange: rdS('set-lv1-age', curL[0].ageRange) },
      L2: { label: rdS('set-lv2-name', curL[1].label), ageRange: rdS('set-lv2-age', curL[1].ageRange) },
      L3: { label: rdS('set-lv3-name', curL[2].label), ageRange: rdS('set-lv3-age', curL[2].ageRange) }
    };
    appState.settings.defaultPassMark = Number($<HTMLSelectElement>('set-def-pass')?.value || 60);
    appState.settings.defaultQuestionLength = ($<HTMLSelectElement>('set-def-qlen')?.value as 'short' | 'medium' | 'detailed') || 'short';
    appState.settings.defaultDifficulty = ($<HTMLSelectElement>('set-def-qdiff')?.value as 'easy' | 'balanced' | 'challenging') || 'balanced';
    appState.settings.defaultVocalizeL1 = Boolean($<HTMLInputElement>('set-def-vocl1')?.checked ?? true);
    appState.settings.defaultShuffleQuestions = Boolean($<HTMLInputElement>('set-def-shufq')?.checked ?? true);
    appState.settings.defaultShuffleOptions = Boolean($<HTMLInputElement>('set-def-shufo')?.checked ?? true);
    appState.settings.defaultShowTimer = Boolean($<HTMLInputElement>('set-def-timer')?.checked ?? true);
    appState.settings.defaultShowPoints = Boolean($<HTMLInputElement>('set-def-pts')?.checked ?? true);
    appState.settings.defaultShowExplanation = Boolean($<HTMLInputElement>('set-def-pts')?.checked ?? true);
    appState.settings.defaultShowFeedback = Boolean($<HTMLInputElement>('set-def-feedback')?.checked ?? true);
    const eqVal = $<HTMLSelectElement>('set-export-res')?.value || appState.settings.exportQuality || '8k';
    appState.settings.exportQuality = (eqVal === '2k' || eqVal === '4k' || eqVal === '8k') ? eqVal : '8k';
    ['aw-export-res'].forEach((id) => { const el = $<HTMLSelectElement>(id); if (el) el.value = appState.settings.exportQuality || '8k'; });
    appState.settings.defaultCertL1 = ($<HTMLSelectElement>('set-cert-l1')?.value as AwardArchId) || 'sprout_garden';
    appState.settings.defaultCertL2 = ($<HTMLSelectElement>('set-cert-l2')?.value as AwardArchId) || 'crystal_slab';
    appState.settings.defaultCertL3 = ($<HTMLSelectElement>('set-cert-l3')?.value as AwardArchId) || 'royal_laurel';
    appState.settings.customGradeLabels = {
      g90: ($<HTMLInputElement>('set-gr-90')?.value || '').trim() || 'ممتاز بامتياز',
      g80: ($<HTMLInputElement>('set-gr-80')?.value || '').trim() || 'ممتاز',
      g70: ($<HTMLInputElement>('set-gr-70')?.value || '').trim() || 'جيد جداً',
      g60: ($<HTMLInputElement>('set-gr-60')?.value || '').trim() || 'جيد',
      gLow: ($<HTMLInputElement>('set-gr-low')?.value || '').trim() || 'يحتاج متابعة'
    };
    appState.settings.uiMode = ($<HTMLSelectElement>('set-ui-mode')?.value === 'expert' ? 'expert' : 'simple');
    syncLevelTabsUI();
    const p = ($<HTMLInputElement>('set-pin')?.value || '').trim();
    if (p) appState.settings.appPinHash = await hashPin(p);
    saveSettingsOnly(); applyThemeAndHeader(); toast('تم حفظ الإعدادات بنجاح.');
  },
  applyDisplayLive: () => { appState.settings.fontSize = (($<HTMLSelectElement>('set-font-sz')?.value) as 'sm' | 'md' | 'lg') || 'md'; saveSettingsOnly(); applyThemeAndHeader(); },
  testGeminiKey: async () => {
    await AppFacade.saveSettings();
    setBusy(true, 'جارٍ فحص مفتاح Gemini...');
    try {
      const r = await callGeminiSmart([{ text: 'أجب بكلمة: جاهز' }], { isJson: false, maxTokens: 64, timeoutMs: 25000 });
      appState.settings.geminiModel = r.model; saveSettingsOnly(); populateModelDropdown(); applyThemeAndHeader();
      showAlert('ai-diag', 'ok', 'المفتاح يعمل بكفاءة مع (' + r.model + ').');
    } catch (err) { showAlert('ai-diag', 'bad', (err as Error).message); } finally { setBusy(false); }
  },
  discoverModels: async () => {
    await AppFacade.saveSettings();
    const key = cleanApiKey(appState.settings.geminiKey);
    if (!key && !appState.settings.useServerGeminiKey) { showAlert('ai-diag', 'warn', 'أدخل مفتاح Gemini API أولاً.'); return; }
    setBusy(true, 'جارٍ جلب جميع النماذج المتاحة لمفتاحك...');
    try {
      let data: Record<string, unknown> = {};
      try {
        const r = await cloudPost({ action: 'aiListModels', geminiKey: appState.settings.useServerGeminiKey ? '' : key }, 22000);
        data = parseJsonSafe(String(r.rawText || ''), Number(r.httpStatus || 200));
      } catch (_) {
        const res = await fetchTimeout('https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(key), {}, 18000);
        data = parseJsonSafe(await res.text(), res.status);
      }
      const list = (Array.isArray(data.models) ? data.models : []) as Array<{ name?: string; displayName?: string; supportedGenerationMethods?: string[] }>;
      appState.discoveredModels = list
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => { const id = String(m.name || '').replace(/^models\//, ''); return { id, label: (m.displayName || id) + ' (' + id + ')' }; })
        .filter((m) => /^gemini-/i.test(m.id) && !/(embedding|aqa|robotics)/i.test(m.id));
      saveModelsOnly(); populateModelDropdown();
      showAlert('ai-diag', 'ok', 'تم جلب ' + appState.discoveredModels.length + ' نموذج متاح لمفتاحك.');
    } catch (err) { showAlert('ai-diag', 'bad', (err as Error).message); } finally { setBusy(false); }
  },
  testCloudConnection: async () => {
    await AppFacade.saveSettings();
    setBusy(true, 'جارٍ فحص الخادم السحابي وجلب نتائجك...');
    try {
      const r = await cloudPost({ action: 'verifyAdmin' }, 18000);
      showAlert('ai-diag', 'ok', 'متصل بالسحابة بنجاح: ' + String(r.school || '') + ' (v' + String(r.version || '') + ')');
      await syncAll(true);
    } catch (err) { showAlert('ai-diag', 'bad', (err as Error).message); } finally { setBusy(false); }
  },
  saveRoster: () => {
    const name = ($<HTMLInputElement>('ros-name')?.value || '').trim();
    const names = ($<HTMLTextAreaElement>('ros-names')?.value || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (!name || !names.length) { toast('أدخل اسم الصف وأسماء الطلاب.'); return; }
    if (appState.editingRosterId) { const t = appState.rosters.find((r) => r.id === appState.editingRosterId); if (t) { t.name = name; t.names = names; } }
    else appState.rosters.unshift({ id: 'R_' + Date.now().toString(36), name, names });
    saveRostersOnly(); AppFacade.resetRosterForm(); renderRosters(); toast('تم حفظ الصف.');
  },
  resetRosterForm: () => { appState.editingRosterId = null; const rn = $<HTMLInputElement>('ros-name'), rns = $<HTMLTextAreaElement>('ros-names'), b = $('btn-save-ros'); if (rn) rn.value = ''; if (rns) rns.value = ''; if (b) b.textContent = 'حفظ الصف'; },
  syncRostersCloud: async () => {
    setBusy(true, 'جارٍ مزامنة الصفوف وبنك الأسئلة سحابياً...');
    try {
      await cloudPost({ action: 'syncTeacherMeta', mode: 'set', key: 'rosters', value: appState.rosters });
      await cloudPost({ action: 'syncTeacherMeta', mode: 'set', key: 'qBank', value: appState.qBank });
      toast('تمت مزامنة الصفوف وبنك الأسئلة في Google Sheets.');
    } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
  },
  openAuditLogModal: async () => {
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = 'سجل التدقيق الإداري السحابي'; b.innerHTML = '<div class="muted">جارٍ الجلب...</div>';
    $('modal-sheet')?.classList.remove('hidden');
    try {
      const res = await cloudPost({ action: 'getAuditLog', limit: 30 }, 18000);
      const logs = (Array.isArray(res.logs) ? res.logs : []) as Array<{ time: string; action: string; target: string; details: string }>;
      b.innerHTML = logs.length ? logs.map((l) => '<div class="st-row"><span><strong>' + esc(l.action) + '</strong> (' + esc(l.target) + ')</span><span class="muted">' + esc(l.time) + '</span></div>').join('') : '<div class="empty">سجل التدقيق فارغ.</div>';
    } catch (err) { b.innerHTML = '<div class="alert alert-bad">' + esc((err as Error).message) + '</div>'; }
  },
  clearSchoolLogo: () => { appState.settings.schoolLogoDataUrl = ''; appState.cachedLogoImg = null; saveSettingsOnly(); toast('تم حذف الشعار.'); },
  saveSignaturePad: () => saveSignatureFromPad(),
  clearSignaturePad: () => clearSignaturePad(),
  clearSavedSignature: () => clearSavedSignature(),
  exportGradebookA4: () => {
    const list = getFilteredResults();
    const exId = $<HTMLSelectElement>('res-exam-sel')?.value || '';
    const exObj = appState.exams.find((e) => e.examId === exId);
    exportGradebookSheet(exObj ? exObj.title : 'كشف العلامات الشامل', list);
  },
  insertFilteredQBank: (limit = 5) => {
    const list = getFilteredQBank().slice(0, limit);
    if (!list.length) { toast('لا توجد أسئلة مطابقة للإدراج.'); return; }
    const arr = activeQRef();
    list.forEach((it) => arr.push(normalizeQuestion(JSON.parse(JSON.stringify(it)), arr.length, 'QB')));
    AppFacade.setExamsView('create');
    AppFacade.setExamStep(2);
    renderQuestionsEditor();
    toast('تم إدراج ' + list.length + ' سؤالاً من بنك الأسئلة المصنّف.');
  },
  exportResultsCSV: async () => {
    const list = getFilteredResults(); if (!list.length) { toast('لا توجد نتائج.'); return; }
    const safe = csvSafeCell;
    const rows = [['الاسم', 'المستوى', 'الاختبار', 'العلامة', 'من', 'النسبة %', 'التقدير', 'الخروج', 'الزمن', 'الوقت'].join(',')];
    list.forEach((r) => rows.push([r.studentName, r.studentCode || '', r.examTitle, r.score, r.totalPoints, r.percentage, r.gradeLabel, r.violations || 0, r.timeSpentSec || 0, r.submittedAt || ''].map(safe).join(',')));
    const csv = '\uFEFF' + rows.join('\n');
    await shareBase64File('Tawhid_Results_' + Date.now() + '.csv', utf8ToBase64(csv), 'text/csv;charset=utf-8;', 'نتائج ' + appState.settings.schoolName, 'كشف Excel CSV');
  },
  resetResultsFilters: () => {
    const setV = (id: string, v: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = v; };
    setV('res-exam-sel', '');
    setV('res-lv-sel', '');
    setV('res-grade-sel', 'all');
    setV('res-speed-sel', 'all');
    setV('res-sort-sel', 'latest');
    setV('res-search', '');
    renderResults();
    toast('تم مسح جميع الفلاتر.');
  },
  resetPreferencesSafe: () => askConfirm(
    'إعادة ضبط التفضيلات',
    'إرجاع تفضيلات الواجهة والاختبارات والشهادات إلى الوضع الافتراضي؟ (سيتم الاحتفاظ بمفتاح Gemini وكلمة المرور والروابط وجميع اختباراتك ونتائجك بأمان)',
    'إعادة ضبط آمنة',
    () => {
      const keep = {
        geminiKey: appState.settings.geminiKey,
        adminKey: appState.settings.adminKey,
        scriptUrl: appState.settings.scriptUrl,
        portalUrl: appState.settings.portalUrl,
        schoolName: appState.settings.schoolName,
        signature: appState.settings.signature,
        signatureDataUrl: appState.settings.signatureDataUrl,
        schoolLogoDataUrl: appState.settings.schoolLogoDataUrl,
        appPinHash: appState.settings.appPinHash
      };
      appState.settings = { ...DEFAULTS, ...keep };
      saveSettingsOnly();
      applyThemeAndHeader();
      populateSettingsForm();
      renderAllData();
      toast('تمت إعادة ضبط التفضيلات بأمان دون مساس ببياناتك أو روابطك ✓');
    }
  ),
  exportBackupJSON: async (scope: BackupScopeMode = 'full') => {
    const cardsSnap = await getFullPersonalBackupSnap();
    const payload = buildVerifiedBackupPayload(scope, cardsSnap);
    downloadVerifiedBackupFile(payload);
  }
};

(window as unknown as { App: typeof AppFacade }).App = AppFacade;

async function boot(): Promise<void> {
  installGlobalErrorLogger();
  window.addEventListener('pagehide', () => flushExamDraftNow());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stopLiveRadar();
      suspendAudioEngineForBackground();
      flushExamDraftNow();
      flushCardDraftNow();
    } else if (document.visibilityState === 'visible') {
      const proj = $('modal-projector');
      if (proj && !proj.classList.contains('hidden')) void acquireScreenWakeLock();
    }
  });
  const root = $('app-root');
  if (root) root.innerHTML = buildShellMarkup();

  window.addEventListener('error', (e) => appState.runtimeErrors.push(String(e.message || e)));
  installKeyboardViewportGuard();
  window.addEventListener('pagehide', () => { flushExamDraftNow(); flushCardDraftNow(); });
  window.addEventListener('online', () => {
    updateOfflineStatusUI();
    if (appState.offlineQueue.length > 0) {
      void flushOfflineQueue().then((n) => {
        if (n > 0) toast('✅ تمت مزامنة ' + n + ' عملية معلّقة تلقائياً فور عودة الإنترنت.');
      });
    }
  });
  window.addEventListener('offline', () => updateOfflineStatusUI());

  loadAllLocal();
  await hydrateAllFromIDB();
  await loadExamDraftLocal();
  void purgeExpiredAiCache();
  void hydrateDeadModels();
  ['modal-quick-modes', 'modal-sheet', 'modal-award', 'modal-qr', 'modal-bulk', 'modal-offline'].forEach((mid) => {
    const mEl = $(mid);
    if (mEl) {
      mEl.addEventListener('click', (ev) => {
        if (ev.target === mEl) {
          closeModal(mid);
          if (mid === 'modal-sheet') stopLiveRadar();
        }
      });
    }
  });
  applyThemeAndHeader();
  populateSettingsForm();
  if (navigator.onLine === false) $('net-dot')?.classList.add('off');

  if (appState.settings.schoolLogoDataUrl) { const im = new Image(); im.onload = () => { appState.cachedLogoImg = im; }; im.src = appState.settings.schoolLogoDataUrl; }
  if (appState.settings.signatureDataUrl) { const im = new Image(); im.onload = () => { appState.cachedSigImg = im; }; im.src = appState.settings.signatureDataUrl; }
  if (appState.settings.appPinHash) $('app-lock')?.classList.remove('hidden');

  initSignaturePad();
  renderAllData();
  registerToastFeedbackHook((resolvedTone) => {
    if (resolvedTone === 'ok') playAppSound('success');
    else if (resolvedTone === 'err') { playAppSound('error'); triggerHapticPattern('alert'); }
    else if (resolvedTone === 'warn') { playAppSound('alert'); triggerHapticPattern('alert'); }
  });
  void hydrateCustomAlertAudio();
  populateExperienceCenterUI();
  refreshHomeWidgets();
  void initCardStudio();
  void initFullArtPosterStudio();
  void initEnterpriseStudio();
  installInteractiveShellGestures();
  applyDashboardPrefsUI();
  updateOfflineStatusUI();
  registerTeacherServiceWorker();
  void maybeRunAutoBackupSnapshot(getFullPersonalBackupSnap);

  const ab = await idbGet<{ key: string; dataUrl: string }>('kv', 'award_bg');
  if (ab?.dataUrl) {
    appState.awardBgDataUrl = ab.dataUrl;
    const im = new Image(); im.onload = () => { appState.awardBgImg = im; }; im.src = ab.dataUrl;
  }

  // Bind ALL file pickers cleanly
  $<HTMLInputElement>('home-file')?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    void handleFilesToTarget(inp.files, appState.examFiles, () => { renderExamFileChips(); goTab('exams'); AppFacade.setExamsView('create'); AppFacade.setExamStep(1); });
    inp.value = '';
  });
  $<HTMLInputElement>('ex-file')?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    void handleFilesToTarget(inp.files, appState.examFiles, renderExamFileChips);
    inp.value = '';
  });
  (document.getElementById('cs-ai-file') as HTMLInputElement | null)?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    const ref = getCardFilesRef();
    void handleFilesToTarget(inp.files, ref, () => setCardFiles(ref));
    inp.value = '';
  });
  (document.getElementById('cs-hero-upload') as HTMLInputElement | null)?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    const f = inp.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setCardHeroImageDataUrl(String(r.result || ''));
    r.readAsDataURL(f);
    inp.value = '';
  });
  $<HTMLInputElement>('aw-bg-picker')?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement; const f = inp.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = async () => {
      const d = String(r.result || ''); appState.awardBgDataUrl = d;
      await idbPut('kv', { key: 'award_bg', dataUrl: d });
      const im = new Image(); im.onload = () => { appState.awardBgImg = im; renderAwardNow(); toast('تم دمج خلفية التكريم.'); }; im.src = d;
    };
    r.readAsDataURL(f); inp.value = '';
  });
  $<HTMLInputElement>('logo-file')?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement; const f = inp.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const d = String(r.result || ''); appState.settings.schoolLogoDataUrl = d; saveSettingsOnly();
      const im = new Image(); im.onload = () => { appState.cachedLogoImg = im; }; im.src = d;
      toast('تم حفظ شعار المدرسة.');
    };
    r.readAsDataURL(f); inp.value = '';
  });
  $<HTMLInputElement>('restore-file')?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement; const f = inp.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const parsed = JSON.parse(String(r.result || '{}'));
        void inspectAndConfirmBackupRestore(parsed);
      } catch (_) {
        toast('❌ تعذّرت قراءة الملف — تأكد أنه ملف JSON سليم.', 'err');
      }
    };
    r.readAsText(f); inp.value = '';
  });

  bindAndroidBackButton(() => {
    const open = Array.from(document.querySelectorAll('.modal-bg:not(.hidden)'));
    if (open.length) { open[open.length - 1].classList.add('hidden'); stopLiveRadar(); return; }
    if (!$('page-home')?.classList.contains('active')) { goTab('home'); return; }
    exitAndroidApp();
  });


  bindKeyboardShortcuts({
    onSearch: () => AppFacade.openGlobalSearch(),
    onUndo: () => {
      if ($('page-studio')?.classList.contains('active')) undoEnterpriseStudio();
      else if ($('page-exams')?.classList.contains('active') && lastDeletedQuestion) AppFacade.undoDeletedQuestion();
    },
    onSwitchTab: (tabId: string) => goTab(tabId),
    onQuickSave: () => {
      const act = document.querySelector('.page.active')?.id || '';
      if (act === 'page-studio') void saveEnterpriseProject(false);
      else if (act === 'page-settings') void AppFacade.saveSettings();
      else toast('💾 جميع بياناتك محفوظة تلقائياً محلياً.', 'ok');
    },
    onCloseTopModal: () => {
      const order = ['modal-prompt', 'modal-confirm', 'modal-quick-modes', 'modal-projector', 'modal-sheet', 'modal-award'];
      for (const id of order) {
        const el = $(id);
        if (el && !el.classList.contains('hidden')) {
          closeModal(id);
          if (id === 'modal-sheet') stopLiveRadar();
          return;
        }
      }
    }
  });

  // Pillar 5: Silent Auto-Save on Settings inputs with gentle visual indicator
  const triggerAutoSave = debounce(() => {
    void AppFacade.saveSettings().then(() => {
      const pill = $('autosave-pill');
      if (pill) { pill.classList.add('show'); setTimeout(() => pill.classList.remove('show'), 2200); }
    });
  }, 900);
  ['set-school', 'set-sign', 'set-style-notes', 'set-script-url', 'set-portal-url', 'set-def-dur', 'set-def-qcount', 'set-def-qtypes', 'set-def-optcount', 'set-def-qstyle', 'set-export-res'].forEach((id) => {
    $(id)?.addEventListener('change', triggerAutoSave);
  });

  void syncAll(false);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { void boot(); });
else void boot().catch((err) => {
  recordAppError('boot.fatal', err);
  const root = $('app-root');
  if (root && !root.querySelector('.topbar')) {
    root.innerHTML =
      '<div style="max-width:440px;margin:48px auto;padding:22px;background:#0F1C36;color:#F8FAFC;border:1px solid #F5C451;border-radius:20px;text-align:center;font-family:Cairo,sans-serif;">' +
      '<h2 style="margin:0 0 8px;color:#F5C451;">⚠️ وضع الاسترداد الآمن</h2>' +
      '<p style="font-size:0.86rem;color:#CBD5E1;margin:0 0 16px;">حدث خلل مؤقت أثناء تهيئة الكاش المحلي. بياناتك على Google Sheets آمنة تماماً.</p>' +
      '<button type="button" onclick="location.reload()" style="width:100%;padding:12px;border-radius:12px;border:none;background:#2563EB;color:#fff;font-weight:900;font-family:inherit;margin-bottom:8px;cursor:pointer;">🔄 إعادة تشغيل التطبيق</button>' +
      '<button type="button" onclick="try{localStorage.removeItem(\'tawhid_exam_draft_v4\');}catch(_){}location.reload()" style="width:100%;padding:11px;border-radius:12px;border:1px solid #475569;background:transparent;color:#F8FAFC;font-weight:800;font-family:inherit;cursor:pointer;">🧹 مسح المسوّدة المؤقتة وإعادة المحاولة</button>' +
      '</div>';
  }
});
