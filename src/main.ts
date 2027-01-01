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

import {
  appState, AWARD_ARCHS, type AwardCategoryId, DEFAULTS, LEVEL_NAMING_PRESETS, getActiveLevelMeta, getPreferredExportQuality, resolveExportPixelRatio, resolveGradeLabel, THEMES, $, esc, normAr, debounce,
  hydrateAllFromIDB, loadAllLocal, saveAttendanceOnly, saveExamsCache, saveLevelOverridesOnly, saveModelsOnly, saveQBankOnly, saveQueueOnly, saveResultsCache, saveRostersOnly, saveSettingsOnly, saveStudentProfilesOnly
} from './core/state';
import { getStorageUsageSummary, loadCollectionWithMigration, persistCollectionAsync, purgeExpiredAiCache } from './core/storage-idb';
import { buildRedactedErrorLogBlob, formatErrorReportText, getRecentErrors, installGlobalErrorLogger, recordAppError } from './core/error-log';
import { clearAllAiDocCache } from './ai/doc-cache';
import { askConfirm, askConfirmAsync, askPrompt } from './ui/dialogs';
import { cleanWhatsAppPhone, openCustomWhatsAppReportModal, openWhatsAppDispatchQueue, shareParentLongitudinalLink, shareParentReport, shareParentVisualReport, shareStudentMistakesCard } from './analytics/parent-report';
import { exportFullPrintableReportsBooklet, exportReportsExcelCsv, openVisualReportsStudioModal, renderAttendanceHonorCard, renderSubjectsBreakdownCard, renderTermExecutiveSummaryCard, renderWeeklyTeacherDigestCard, type ReportStudioTab } from './analytics/reports-studio';
import { openCsvImportModal } from './exams/csv-importer';
import { exportVectorAwardPrintPdf } from './studio/vector-pdf-exporter';
import {
  csvSafeCell, hashPin, verifyPinHash, sanitizeMediaUrl, buildQrMatrix, buildPdfUint8FromJpegPages, buildZipUint8, dataUrlToUint8, uint8ToBase64Chunked, utf8ToBase64
} from './core/crypto-qr';
import { idbDelete, idbGet, idbPut, isIDBReady } from './core/idb';
import { clearDeadLetterMutations, cloudPost, explainSyncErrorAr, fetchTimeout, flushOfflineQueue, parseJsonSafe, pingCloudLatency, removeOfflineQueueItem, retryDeadLetterMutations, retrySingleOfflineQueueItem } from './core/cloud-adapter';
import { registerToastFeedbackHook,
  acquireScreenWakeLock, bindAndroidBackButton, copyText, exitAndroidApp, installKeyboardViewportGuard, purgeOldShareCacheFiles, releaseScreenWakeLock, haptic, setBusy, shareBase64File,
  sharePlainText, showAlert, syncStatusBar, toast, triggerBlobDownload
} from './core/native-bridge';
import { callGeminiSmart, cleanApiKey, hydrateDeadModels, generateImageWithGemini } from './ai/gemini-engine';
import { adaptLevelQuestions, auditQuestionsQuality, batchDiacritizeQuestions, computeArabicDiacritizationPct, detectExamSourceMismatch, estimateIdealExamMinutes, extractLessonConceptMap, extractRawAttachmentText, balanceAndShuffleMcqList, generateGroundedExam, generateParallelFormB, normalizeQuestion, parseQuestionsFromExamPhotos, transformSingleQuestion, type QuestionTransformMode } from './ai/exam-generator';
import { roundRect } from './studio/renderer';
import { AWARD_HYBRID_SCENES, formatDualDate } from './awards/certificate-engine';
import { clearSavedSignature, clearSignaturePad, initSignaturePad, saveSignatureFromPad } from './awards/signature-pad';
import { buildAwardSerialId, captureOpticalCertificate, disconnectCertObserver, mountLiveCertificate } from './awards/optical-certificate';
import { exportAwardDirectCanvasPng, openInteractiveAwardCanvasStudio } from './awards/interactive-canvas-studio';
import { AWARD_PRAISE_LIBRARY, buildCleanAwardFilename, isLikelyFemaleArabicName, listIssuedAwardsArchive, pickDiverseAwardPraise, recordIssuedAwardToArchive } from './awards/certificate-layout-engine';
import { toggleTeacherVoiceRecording, uploadQuestionImageToDrive } from './exams/media-uploader';
import { exportAnnotatedStudyBooklet, exportExamAsWordDoc, exportGradebookSheet, exportPrintablePaperExam, type ExamPaperStyle } from './exams/paper-exporter';
import { buildSkillsHeatmap, computePsychometrics, computeStudentStabilityIndex, computeTestReliabilityStats, computeTimeAccuracyQuadrants, describePsychometricForTeacher, detectAtRiskStudents, detectCollusionPairs } from './analytics/psychometrics';
import { buildCumulativeDirectory, buildLevelPromotionSuggestions, computeLevelComparisonStats, detectNearDuplicateStudents, exportCumulativeGradebookImage, exportCumulativeGradebookPdf, exportStudentTranscriptImage } from './analytics/student-directory';
import { dimsForRatio } from './studio/layout-engine';
import { exportAttendanceCsvFile, getOrCreateAttendance, getStudentAttendanceStatus, recordMeritPoint, setStudentAttendanceStatus, shareAttendanceReportWhatsApp, type AttendanceStatus } from './lms/attendance';
import { buildShellMarkup } from './ui/shell-markup';
import {
  applyMergeBackupRestore, applyValidatedBackupRestore, archiveDeletedExamToTrash,
  computeBackupDiffSummary, decryptBackupEnvelope, downloadEncryptedBackupFile,
  downloadVerifiedBackupFile, getAutoBackupFreq, isEncryptedBackupEnvelope,
  isMonthlyBackupReminderDue, listDeletedExamsTrash, listLocalBackupSnapshots,
  maybeRunDailyAutoSnapshot, restoreDeletedExamFromTrash, saveLocalBackupSnapshot,
  setAutoBackupFreq, validateBackupObject, type AutoBackupFreq, type BackupExportMode
} from './core/backup-vault';
import {
  auditRelationalIntegrity, computeUnifiedAttemptScore, emitAppEvent,
  ensureRelationalStudentIds, ensureStorageSchemaVersion, onAppEvent,
  revokeAllTrackedObjectUrls, runBootStorageSelfHeal, safeRunBoundary, STORAGE_KEYS
} from './core/architecture';
import {
  checkConnectivityBeforeHeavyUpload, getCloudTelemetrySummary, getLastSyncIso,
  initOfflineFirstManager, isEffectivelyOffline, recordSuccessfulSyncTimestamp,
  setExplicitOfflineMode, updateOfflineStatusBarUI
} from './core/offline-manager';
import { runGroundedWebResearch } from './ai/web-research';
import { computeExamCoverageMatrix, computeRequiredNextExamScore, computeScoreTierDistribution, detectMasteryStreakStudents, findSimilarDraftQuestions, generateLocalClassInsights } from './analytics/smart-insights';
import { runDataIntegrityHealthAudit, safeDeduplicateLocalRecords } from './core/integrity-health';
import {
  applyCustomThemePreset, cancelQuickReminder, clearCustomAlertAudio, clearNotificationInbox,
  computeHexContrast, deleteCustomThemePreset, dispatchSmartNotification, duplicateCustomThemePreset,
  exportExperienceSettingsJson, flushExperienceSettingsNow, getExperienceSettings, getSystemNotificationStatus,
  getVibrationCapabilities, importCustomAlertAudioFile, importCustomAppIconFile,
  importExperienceSettingsJson, initExperienceEngine, LAUNCHER_ICON_GALLERY,
  listActiveReminders, listCustomThemePresets, listNotificationInbox, moveWidgetOrder,
  openNativeNotificationSettings, playAppSound, registerExperienceNavigator, renameCustomThemePreset, renderHomeLiveWidgets,
  requestSystemNotificationPermission, resetExperienceDefaults, saveCustomThemePreset,
  scheduleQuickReminder, selectAppLauncherIcon, suspendAudioEngineForBackground,
  triggerHapticPattern, updateExperienceConfig,
  type MotionSpeedId, type MotionStyleId, type SoundTonePackId, type SurfaceStyleId, type VibrationPatternId,
  type WidgetSlotId, type WidgetStyleId
} from './core/experience-engine';
import {
  exportPortableSettingsCode, importPortableSettingsCode, initNeonTitan3DTilt,
  renderHardwareDiagnosticsPanel, renderPerCategoryNotifMatrix, runLocalSearchBenchmark
} from './core/neon-titan-pro';
import {
  addCardItem, duplicateCardSlide, exportCard4UpA4Print, extractCardFileOutline, flushCardDraftNow, getActiveCardDeck, hideStickySourceBar, loadReviewDeckFromQuestions, openCardStudyFlipModal, redoCardEdit, rewriteActiveCardAI, updateCardScopeField, addCardSlide, buildCardInstantOffline, clearCardHeroImage, deleteCardSlide,
  downloadCardDeckZip, downloadCardPng, exportCardVectorPdf, generateCardHeroAI, generateCardsFromAI,
  getCardFilesRef, initCardStudio, loadCardDemoPreset, onCardDesignChange, onCardFieldEdit,
  openCardGalleryModal, renderCardStudioUI, saveCurrentCardDeck, setCardFiles, setCardHeroImageDataUrl,
  applySubjectCardTemplate, autoSplitCrowdedSlide, batchVocalizeAllSlides, buildMistakesCardFromResults, checkCardContextGuard, clearCardSourceTextOnly, generateCardArtisticBackdropAI, generateHybridEditorialCardAI, resetCustomCardColors, toggleHybridEditorialMode, copyDeckAsSocialPost, exportCardDeckJson, exportCardWorksheetPrint, moveCardSlide, onCardSourceInput, previewCardCanvasExport, setCardSourceMode, shareCardDeckBatchImages, smartPasteToCards, shareCardDeckPdf, shareCardPng, startCleanNewCardDeck, stepCardSlide, toggleCardPanel, togglePureWhiteCardPrint, undoCardEdit
} from './cards/card-studio';

import { bindKeyboardShortcuts, openClassroomProjector, openCommandPalette, openOnboardingWizard, renderHomeSkeleton, setTopProgress } from './ui/modals';
import { exportAnimatedStoryReel } from './studio/reel-exporter';
import type { AwardArchId, ExamRecord, LevelId, StudentResult, UploadedFile } from './core/types';

import {
  bindPersistentCollapsibles, buildCompactStudentMetaHtml, computeStudentTrend,
  formatSyncFreshnessAr, getParentReportSentStamp, getPinnedDefaultAwardArch,
  importParentPhonesBulk, loadWorkspacePrefs, pinDefaultAwardArch,
  saveWorkspacePrefs, type StudentQuickFilter
} from './core/forty-master-ux';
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


let bootDurationMs = 0;
let lastDeletedQuestion: { q: ReturnType<typeof normalizeQuestion>; idx: number; level: LevelId | null } | null = null;
const examUndoStack: string[] = [];
const examRedoStack: string[] = [];
let examEditorCompact = false;

function captureExamDraftSnapshot(): string {
  return JSON.stringify({
    isMultiLevel: appState.isMultiLevel,
    draftQuestions: appState.draftQuestions,
    draftLevels: appState.draftLevels
  });
}

function pushExamUndoSnapshot(): void {
  const snap = captureExamDraftSnapshot();
  if (examUndoStack[examUndoStack.length - 1] !== snap) {
    examUndoStack.push(snap);
    if (examUndoStack.length > 15) examUndoStack.shift();
    examRedoStack.length = 0;
  }
}

function restoreExamSnapshot(raw: string): void {
  try {
    const obj = JSON.parse(raw) as { isMultiLevel?: boolean; draftQuestions?: typeof appState.draftQuestions; draftLevels?: typeof appState.draftLevels };
    if (typeof obj.isMultiLevel === 'boolean') appState.isMultiLevel = obj.isMultiLevel;
    if (Array.isArray(obj.draftQuestions)) appState.draftQuestions = obj.draftQuestions;
    if (obj.draftLevels) appState.draftLevels = obj.draftLevels;
    renderQuestionsEditor();
  } catch (_) {}
}
let resultsVisibleLimit = 60;
let activeStudentQuickFilter: StudentQuickFilter = 'all';
let analyticsLevelScope: '' | LevelId = '';
let activePsychoFilter: 'all' | 'weak' | 'strong' = 'all';
const dirtyTabs: Record<'home' | 'results_papers' | 'results_classes' | 'results_lms' | 'results_analytics' | 'exams_bank' | 'exams_qbank' | 'settings_rosters', boolean> = {
  home: true, results_papers: true, results_classes: true, results_lms: true,
  results_analytics: true, exams_bank: true, exams_qbank: true, settings_rosters: true
};
let cachedTypoSig = '';
let cachedTypos: ReturnType<typeof detectNearDuplicateStudents> = [];
let lastAutoSyncAtMs = 0;
let homeNextActionFn: () => void = () => AppFacade.quickLaunchExam();

function renderHomeNextActionCard(): void {
  const card = $('home-next-action-card');
  const txt = $('home-next-action-txt');
  const btn = $('home-next-action-btn');
  if (!card || !txt || !btn) return;

  const passMark = Number(appState.settings.defaultPassMark || 60);
  const qLen = (appState.offlineQueue || []).length;
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  const needHelp = allDir.filter((s) => s.avgPct < passMark);
  const risks = detectAtRiskStudents(appState.results);
  const activeEx = appState.exams.find((e) => e.status === 'active');
  const topCnt = allDir.filter((s) => s.avgPct >= 85).length;

  card.classList.remove('tone-ok', 'tone-warn', 'tone-bad');

  if (qLen > 0) {
    card.classList.add('tone-warn');
    txt.textContent = 'لديك ' + qLen + ' عملية محلية بانتظار المزامنة السحابية — اضغط لحفظها الآن.';
    btn.textContent = 'مزامنة الآن';
    homeNextActionFn = () => void syncAll(true);
    return;
  }
  if (needHelp.length > 0 || risks.length > 0) {
    card.classList.add('tone-bad');
    txt.textContent = 'رُصد ' + Math.max(needHelp.length, risks.length) + ' طالب يحتاج متابعة ومراجعة مركّزة (دون ' + passMark + '% أو متراجع).';
    btn.textContent = 'خطة المتابعة';
    homeNextActionFn = () => openVisualReportsStudioModal({ tab: 'compare' });
    return;
  }
  if (activeEx && allDir.length >= 2) {
    const subCnt = new Set(appState.results.filter((r) => r.examId === activeEx.examId).map((r) => normAr(r.studentName))).size;
    const rem = Math.max(0, allDir.length - subCnt);
    if (rem > 0) {
      card.classList.add('tone-warn');
      txt.textContent = 'الاختبار النشط «' + activeEx.title.slice(0, 26) + '»: قدّم ' + subCnt + ' وبقي ' + rem + ' طالباً لم يقدّموا بعد.';
      btn.textContent = 'كشف الغياب';
      homeNextActionFn = () => openVisualReportsStudioModal({ tab: 'exam', examId: activeEx.examId });
      return;
    }
  }
  if (topCnt > 0) {
    card.classList.add('tone-ok');
    txt.textContent = 'تألّق ' + topCnt + ' متفوّقاً بمعدل 85%+ — يمكنك عرض سبورة الشرف أو إصدار شهاداتهم فوراً.';
    btn.textContent = 'سبورة الشرف';
    homeNextActionFn = () => openClassroomLeaderboardModal();
    return;
  }
  card.classList.add('tone-ok');
  txt.textContent = 'المنظومة جاهزة ومستقرة — اكتب عنوان درس لإنشاء اختبار 3 مستويات بضغطة واحدة.';
  btn.textContent = 'اختبار جديد';
  homeNextActionFn = () => AppFacade.quickLaunchExam();
}

function buildSubjectRadarSvg(studentName: string): string {
  const norm = normAr(studentName);
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm);
  if (hist.length < 3) return '';
  const examById = new Map(appState.exams.map((e) => [e.examId, e]));
  const subjMap = new Map<string, { sSum: number; sCnt: number }>();
  hist.forEach((h) => {
    const eo = examById.get(h.examId);
    const key = (eo?.subject && eo.subject !== 'عام' ? eo.subject : (h.examTitle || 'اختبار')).slice(0, 14);
    const cur = subjMap.get(key) || { sSum: 0, sCnt: 0 };
    cur.sSum += Number(h.percentage) || 0;
    cur.sCnt += 1;
    subjMap.set(key, cur);
  });
  if (subjMap.size < 3) return '';
  const axes: Array<{ label: string; stu: number; cls: number }> = [];
  subjMap.forEach((v, k) => {
    const peers = appState.results.filter((r) => {
      const eo = examById.get(r.examId);
      const rk = (eo?.subject && eo.subject !== 'عام' ? eo.subject : (r.examTitle || 'اختبار')).slice(0, 14);
      return rk === k;
    });
    const cAvg = peers.length ? Math.round(peers.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / peers.length) : 70;
    axes.push({ label: k, stu: Math.round(v.sSum / Math.max(1, v.sCnt)), cls: cAvg });
  });
  const topAxes = axes.slice(0, 5);
  const n = topAxes.length;
  const cx = 160, cy = 104, R = 64;
  const polyPts = (getVal: (a: typeof topAxes[number]) => number) => topAxes.map((a, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
    const rr = R * (Math.max(8, Math.min(100, getVal(a))) / 100);
    return (cx + Math.cos(ang) * rr).toFixed(1) + ',' + (cy + Math.sin(ang) * rr).toFixed(1);
  }).join(' ');
  const webs = [0.33, 0.66, 1].map((f) => {
    const pts = topAxes.map((_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
      return (cx + Math.cos(ang) * R * f).toFixed(1) + ',' + (cy + Math.sin(ang) * R * f).toFixed(1);
    }).join(' ');
    return '<polygon points="' + pts + '" fill="none" stroke="rgba(180,114,42,0.22)" stroke-width="1"/>';
  }).join('');
  const labels = topAxes.map((a, i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / n;
    const lx = (cx + Math.cos(ang) * (R + 24)).toFixed(1);
    const ly = (cy + Math.sin(ang) * (R + 18)).toFixed(1);
    return '<text x="' + lx + '" y="' + ly + '" text-anchor="middle" dominant-baseline="middle" font-size="10" font-weight="800" fill="var(--muted)">' + esc(a.label) + '</text>';
  }).join('');
  return (
    '<div class="radar-card">' +
      '<div class="radar-card-ttl">🕸️ رادار إتقان المحاور (الأخضر: الطالب • البرتقالي المتقطّع: متوسط الصف)</div>' +
      '<svg viewBox="0 0 320 212" style="width:100%;max-width:310px;height:auto;display:block;margin:0 auto;" aria-hidden="true">' +
        webs +
        '<polygon points="' + polyPts((a) => a.cls) + '" fill="none" stroke="#D97706" stroke-width="1.8" stroke-dasharray="4 3"/>' +
        '<polygon points="' + polyPts((a) => a.stu) + '" fill="rgba(22,163,74,0.22)" stroke="#16A34A" stroke-width="2.4"/>' +
        labels +
      '</svg>' +
    '</div>'
  );
}

function buildSpacedReviewExam(): void {
  const psycho = computePsychometrics(appState.results);
  const weakItems = psycho
    .filter((it) => it.difficultyP < 0.65 && it.attempts >= 1)
    .sort((a, b) => a.difficultyP - b.difficultyP)
    .slice(0, 12);
  if (!weakItems.length) {
    toast('🌟 ممتاز! لا توجد أسئلة متعثرة (<65% إتقان) للمراجعة المتباعدة حالياً.', 'ok');
    return;
  }
  // Try to match full original question from published exams or qBank for richer MCQ options!
  const allSavedQs = [
    ...appState.qBank,
    ...appState.exams.flatMap((e) => [
      ...(e.questions || []),
      ...((e.levels || []).flatMap((lv) => lv.questions || []))
    ])
  ];
  const byNorm = new Map<string, typeof allSavedQs[number]>();
  allSavedQs.forEach((q) => { const k = normAr(q.text); if (k && !byNorm.has(k)) byNorm.set(k, q); });

  appState.isMultiLevel = false;
  appState.editingExamId = null;
  appState.draftQuestions = weakItems.map((wi, idx) => {
    const orig = byNorm.get(normAr(wi.text));
    if (orig) return normalizeQuestion(JSON.parse(JSON.stringify(orig)), idx, 'LTN');
    return normalizeQuestion({
      type: 'short',
      text: wi.text,
      correctAnswer: '',
      explanation: 'سؤال مراجعة متباعدة (Leitner) — نسبة الإتقان السابقة: ' + Math.round(wi.difficultyP * 100) + '%',
      points: 1
    }, idx, 'LTN');
  });
  goTab('exams');
  AppFacade.setExamsView('create');
  AppFacade.setExamStep(2);
  const tit = $<HTMLInputElement>('ex-title');
  if (tit) tit.value = 'مراجعة متباعدة للأخطاء (Leitner) — ' + new Date().toLocaleDateString('ar-SY');
  const prac = $<HTMLInputElement>('ac-practice');
  if (prac) prac.checked = true;
  renderQuestionsEditor();
  toast('🔁 تم بناء اختبار مراجعة متباعدة من أصعب ' + appState.draftQuestions.length + ' سؤالاً في الصف!', 'ok');
}


function updateStep1Estimator(): void {
  const el = $('ex-step1-est');
  if (!el) return;
  const isMulti = Boolean($<HTMLInputElement>('ex-multi')?.checked);
  const qCnt = Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcount')?.value || 8)));
  const dur = Math.max(3, Number($<HTMLInputElement>('ex-duration')?.value || 15));
  const totalEst = isMulti ? (qCnt * 3) : qCnt;
  const secPerQ = Math.round((dur * 60) / Math.max(1, qCnt));
  el.innerHTML =
    '<span>⏱ المخطّط: <strong>' + totalEst + '</strong> سؤال (' + (isMulti ? '3 مستويات' : 'مستوى موحّد') + ') • ' + dur + ' د (~' + secPerQ + ' ث/سؤال)</span>' +
    '<span class="badge ' + (secPerQ < 35 ? 'b-warn' : 'b-ok') + '">' + (secPerQ < 35 ? 'زمن سريع' : 'متوازن ✓') + '</span>';
}

function openExamFlashcardsStudy(ex: ExamRecord): void {
  const qs = (ex.isMultiLevel && Array.isArray(ex.levels) && ex.levels.length)
    ? ex.levels.flatMap((lv) => lv.questions || [])
    : (ex.questions || []);
  if (!qs.length) {
    toast('لا توجد أسئلة داخل هذا الاختبار للمراجعة.', 'warn');
    return;
  }
  const pairs = qs.slice(0, 20).map((q) => {
    const ans = q.type === 'short' ? (q.correctAnswer || '')
      : q.type === 'tf' ? (q.correctIndex === 0 ? 'صح' : 'خطأ')
      : q.type === 'order' ? (q.items || []).join(' ← ')
      : q.type === 'match' ? (q.pairs || []).map((p) => p.left + ' ⇄ ' + p.right).join(' • ')
      : String(q.options?.[Number(q.correctIndex) || 0] || '');
    return { q: q.text, a: ans + (q.explanation ? (' — ' + q.explanation) : '') };
  });
  goTab('studio');
  loadReviewDeckFromQuestions(ex.title || 'مراجعة الاختبار', ex.subject || 'مراجعة', pairs);
  openCardStudyFlipModal();
}

function shareWeeklyExecutiveDigest(): void {
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  if (!allDir.length) {
    toast('لا توجد نتائج طلاب بعد لتوليد الملخص التنفيذي.', 'warn');
    return;
  }
  const overallAvg = Math.round(allDir.reduce((s, x) => s + x.avgPct, 0) / allDir.length);
  const passRate = Math.round((allDir.filter((x) => x.avgPct >= passMark).length / allDir.length) * 100);
  const streaks = detectMasteryStreakStudents(appState.results, 90);
  const needHelp = allDir.filter((x) => x.avgPct < passMark);
  const top3 = allDir.slice(0, 3);
  const medals = ['🥇', '🥈', '🥉'];
  const lines = [
    '📊 *الملخص التنفيذي الأسبوعي — ' + (appState.settings.schoolName || DEFAULTS.schoolName) + '*',
    '📅 ' + formatDualDate(),
    '━━━━━━━━━━━━',
    '👥 عدد الطلاب: ' + allDir.length + ' | 📝 الاختبارات: ' + appState.exams.length + ' | 📄 الأوراق: ' + appState.results.length,
    '📈 المتوسط العام: *' + overallAvg + '%* | ✅ نسبة النجاح: *' + passRate + '%*',
    streaks.length ? ('🔥 فرسان الإتقان المتواصل (90%+): ' + streaks.slice(0, 3).map((s) => s.studentName + ' (' + s.streakCount + '×)').join('، ')) : '',
    '',
    '🏆 *الأوائل على المدرسة:*',
    ...top3.map((s, i) => medals[i] + ' ' + s.displayName + ' — ' + s.avgPct + '% (' + s.examCount + ' اختبارات)'),
    '',
    needHelp.length
      ? ('⚠️ *خطة المتابعة:* ' + needHelp.length + ' طالب دون ' + passMark + '% يُنصح بمراجعتهم باختبار Leitner.')
      : '🌟 *الحالة العامة:* جميع الطلاب فوق درجة النجاح وبأداء مستقر.',
    'إشراف: ' + (appState.settings.signature || DEFAULTS.signature)
  ].filter((l) => l !== '');
  void sharePlainText('الملخص التنفيذي — ' + appState.settings.schoolName, lines.join('\n'));
}

async function shareWeeklyDigestCard(): Promise<void> {
  setBusy(true, 'جارٍ تصميم بطاقة الملخص التنفيذي للمدرسة (HD)...');
  try {
    const card = await renderWeeklyTeacherDigestCard({ scale: 1.5, ratio: '4:5', theme: 'light' });
    setBusy(false);
    await shareBase64File(card.filename, card.b64Data, card.mime, card.title, card.title + ' — ' + appState.settings.schoolName);
  } catch (_) {
    setBusy(false);
    toast('تعذّر تجهيز بطاقة الملخص التنفيذي.', 'err');
  }
}

function openClassroomLeaderboardModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const allDir = buildCumulativeDirectory(appState.results, 'avg', '');
  // Dignity-preserving filter: ONLY show top students who passed (>= passMark)!
  const top5 = allDir.filter((s) => s.avgPct >= passMark).slice(0, 5);
  const overallAvg = allDir.length ? Math.round(allDir.reduce((s, x) => s + x.avgPct, 0) / allDir.length) : 0;

  t.textContent = '🏆 سبورة الشرف الصفّية (عرض تحفيزي آمن)';
  b.innerHTML = '';

  const stage = document.createElement('div');
  stage.id = 'classroom-lb-stage';
  stage.className = 'lb-stage';
  const medals = ['🥇', '🥈', '🥉', '🌟', '⭐'];
  stage.innerHTML =
    '<div class="lb-hero-top">' +
      '<div><div style="font-size:1.02rem;font-weight:900;color:#FEF3C7;">' + esc(appState.settings.schoolName || 'مدرسة التوحيد') + '</div>' +
      '<div style="font-size:0.74rem;color:#CBD5E1;">فرسان التميّز والإتقان • ' + esc(formatDualDate()) + '</div></div>' +
      '<span class="lb-score">متوسط الصف <bdi dir="ltr">' + overallAvg + '%</bdi></span>' +
    '</div>' +
    (top5.length
      ? top5.map((s, idx) => {
          const tr = computeStudentTrend(s.displayName, appState.results);
          const trStr = tr.direction === 'up' ? (' • ' + tr.symbol + ' ' + tr.label) : '';
          return '<div class="lb-podium-row' + (idx === 0 ? ' rank-1' : '') + '">' +
            '<span class="lb-rank-badge">' + medals[idx] + '</span>' +
            '<div class="lb-name">' + esc(s.displayName) + '<div style="font-size:0.70rem;color:#E2E8F0;font-weight:700;">' + s.levelId + ' • ' + s.examCount + ' اختبارات' + esc(trStr) + '</div></div>' +
            '<span class="lb-score"><bdi dir="ltr">' + s.avgPct + '%</bdi></span>' +
          '</div>';
        }).join('')
      : '<div style="text-align:center;padding:24px 8px;color:#E2E8F0;font-weight:800;">ستتألّق سبورة الأوائل فور وصول نتائج الطلاب الناجحين!</div>') +
    '<div style="margin-top:10px;font-size:0.70rem;color:#CBD5E1;text-align:center;">🛡️ حماية تربوية: تُعرض أسماء المتفوّقين فقط وتُخفى تلقائياً أي درجات متعثّرة حفظاً لمشاعر الطلاب.</div>';

  b.appendChild(stage);
  const actRow = document.createElement('div');
  actRow.className = 'grid-2';
  actRow.append(
    makeBtn('🚀 بطاقة منصة الشرف HD', 'btn-gold btn-sm', () => { closeModal('modal-sheet'); openPodiumHonorRoll(); }),
    makeBtn('📊 تقارير المستويات', 'btn-primary btn-sm', () => openVisualReportsStudioModal({ tab: 'level' }))
  );
  b.appendChild(actRow);
  $('modal-sheet')?.classList.remove('hidden');
}

function flushActiveViewIfDirty(): void {
  if (lastActiveTabId === 'home' && dirtyTabs.home) {
    dirtyTabs.home = false;
    renderHomeSectionCore();
  } else if (lastActiveTabId === 'results') {
    if (appState.resultsView === 'papers' && dirtyTabs.results_papers) {
      dirtyTabs.results_papers = false;
      safeRunBoundary('res-list', 'أوراق النتائج', () => renderResults());
    } else if (appState.resultsView === 'classes' && dirtyTabs.results_classes) {
      dirtyTabs.results_classes = false;
      safeRunBoundary('cls-body', 'قاعدة بيانات الطلاب', () => renderAutoClasses());
    } else if (appState.resultsView === 'lms' && dirtyTabs.results_lms) {
      dirtyTabs.results_lms = false;
      safeRunBoundary('lms-list', 'الحضور والنجوم', () => renderAttendanceLms());
    } else if (appState.resultsView === 'analytics' && dirtyTabs.results_analytics) {
      dirtyTabs.results_analytics = false;
      renderAnalyticsView();
    }
  } else if (lastActiveTabId === 'exams') {
    if (appState.examsView === 'bank' && dirtyTabs.exams_bank) {
      dirtyTabs.exams_bank = false;
      safeRunBoundary('bank-list', 'الاختبارات المنشورة', () => renderBank());
    } else if (appState.examsView === 'qbank' && dirtyTabs.exams_qbank) {
      dirtyTabs.exams_qbank = false;
      safeRunBoundary('qb-list', 'بنك الأسئلة', () => renderQBank());
    }
  } else if (lastActiveTabId === 'settings' && appState.settingsView === 'rosters' && dirtyTabs.settings_rosters) {
    dirtyTabs.settings_rosters = false;
    safeRunBoundary('ros-list', 'دفتر الصفوف', () => renderRosters());
  }
}

function sortResultsNewestFirst(list: StudentResult[]): StudentResult[] {
  return list.slice().sort((a, b) => {
    const ta = Date.parse(String(a.submittedAt || '')) || 0;
    const tb = Date.parse(String(b.submittedAt || '')) || 0;
    if (tb !== ta) return tb - ta;
    return String(b.submissionId || '').localeCompare(String(a.submissionId || ''));
  });
}

function updateSyncFreshnessBadge(): void {
  const el = $('res-sync-age');
  if (el) el.textContent = formatSyncFreshnessAr(getLastSyncIso(), isEffectivelyOffline());
  refreshSyncLiveCard();
}

function refreshSyncLiveCard(): void {
  const bdg = $('sync-live-badge');
  const meta = $('sync-live-meta');
  const off = isEffectivelyOffline();
  const qLen = (appState.offlineQueue || []).length;
  if (bdg) {
    bdg.className = 'badge ' + (off ? 'b-warn' : (qLen > 0 ? 'b-accent' : 'b-ok'));
    bdg.textContent = off ? 'أوفلاين' : (qLen > 0 ? (qLen + ' معلّق') : 'متصل ✓');
  }
  if (meta) {
    meta.textContent = formatSyncFreshnessAr(getLastSyncIso(), off) + ' • ' + getCloudTelemetrySummary().labelAr;
  }
}

function installPullToRefresh(): void {
  let startY = 0;
  let pulling = false;
  let ready = false;
  const ind = $('ptr-indicator');
  document.addEventListener('touchstart', (e) => {
    if (window.scrollY > 4 || e.touches.length !== 1) { pulling = false; return; }
    if (lastActiveTabId !== 'home' && lastActiveTabId !== 'results') { pulling = false; return; }
    if (document.querySelector('.modal-bg:not(.hidden)')) { pulling = false; return; }
    startY = e.touches[0].clientY;
    pulling = true;
    ready = false;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!pulling || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - startY;
    if (dy > 38 && window.scrollY <= 4) {
      ready = dy > 86;
      if (ind) {
        ind.textContent = ready ? '🔄 اترك للتحديث الفوري الآن' : '↓ اسحب للأسفل للتحديث الفوري...';
        ind.classList.remove('hidden');
      }
    } else if (dy < 10 && ind) {
      ind.classList.add('hidden');
      ready = false;
    }
  }, { passive: true });
  const finish = () => {
    if (ind) ind.classList.add('hidden');
    if (pulling && ready && !isSyncingCloud) {
      haptic();
      void syncAll(true);
    }
    pulling = false;
    ready = false;
  };
  document.addEventListener('touchend', finish, { passive: true });
  document.addEventListener('touchcancel', finish, { passive: true });
}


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

function applyThemeAndHeader(): void {
  const th = THEMES.find((t) => t.id === appState.settings.theme) || THEMES[0];
  // Apply to BOTH <html> and <body> so light themes NEVER show a dark bottom band!
  document.documentElement.setAttribute('data-theme', th.id);
  document.documentElement.setAttribute('data-font', appState.settings.fontSize || 'md');
  document.body.setAttribute('data-theme', th.id);
  document.body.setAttribute('data-font', appState.settings.fontSize || 'md');

  const hs = $('hdr-school'); if (hs) hs.textContent = appState.settings.schoolName || DEFAULTS.schoolName;
  const ht = $('hdr-teacher'); if (ht) ht.textContent = 'مرحباً يا ' + (appState.settings.signature || DEFAULTS.signature);
  const hd = $('hdr-dual-date'); if (hd) hd.textContent = '📅 ' + formatDualDate();
  const hm = $('home-model-badge'); if (hm) hm.textContent = appState.settings.lastWorkingModel || appState.settings.geminiModel;
  const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', th.status);
  syncStatusBar(th.status, ['daylight-pure', 'sage-academic', 'warm-sand', 'damascus-rose', 'azure-clarity', 'silk-alabaster', 'desert-ivory', 'nordic-mint', 'royal-burgundy', 'olive-parchment'].includes(th.id));

  $('warn-api')?.classList.toggle('hidden', !!String(appState.settings.geminiKey || '').trim() || appState.settings.useServerGeminiKey);
  $('warn-admin')?.classList.toggle('hidden', !!String(appState.settings.adminKey || '').trim());
  $('btn-quick-lock')?.classList.toggle('hidden', !appState.settings.appPinHash);
  const isExp = appState.settings.uiMode === 'expert';
  document.body.classList.toggle('expert-mode', isExp);
  document.body.classList.toggle('simple-mode', !isExp);
  const mb = $('btn-ui-mode');
  if (mb) mb.textContent = isExp ? 'الوضع الاحترافي ✓' : 'الوضع البسيط';
  const sm = $<HTMLSelectElement>('set-ui-mode');
  if (sm) sm.value = isExp ? 'expert' : 'simple';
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

function renderThemeGrid(): void {
  const g = $('theme-grid'); if (!g) return; g.innerHTML = '';
  THEMES.forEach((t) => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'theme-opt' + (appState.settings.theme === t.id ? ' active' : '');
    b.innerHTML = '<span class="t-dot" style="background:' + t.dot + ';"></span><span>' + t.name + '</span>';
    b.onclick = () => { haptic(); appState.settings.theme = t.id; saveSettingsOnly(); applyThemeAndHeader(); toast('السمة: ' + t.name); };
    g.appendChild(b);
  });
}

function populateModelDropdown(): void {
  const sel = $<HTMLSelectElement>('set-model'); if (!sel) return;
  const cur = appState.settings.geminiModel || DEFAULTS.geminiModel;
  const base = [
    { id: 'gemini-2.5-flash',      label: 'Gemini 2.5 Flash — سريع ودقيق جداً (موصى به للمدفوع)' },
    { id: 'gemini-2.5-pro',        label: 'Gemini 2.5 Pro — أعمق دقة أكاديمية (مدفوع)' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite — الأسرع والأوفر' },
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
  setV('set-pin', '');
  const setC = (id: string, v: boolean) => { const el = $<HTMLInputElement>(id); if (el) el.checked = v; };
  setC('set-use-srv-key', Boolean(appState.settings.useServerGeminiKey));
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
  setV('set-cert-l1', appState.settings.defaultCertL1 || 'growth_sprout');
  setV('set-cert-l2', appState.settings.defaultCertL2 || 'royal_marble_gold');
  setV('set-cert-l3', appState.settings.defaultCertL3 || 'andalus_emerald_gold');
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
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active', 'nt-enter-next', 'nt-enter-prev'));
  const target = $('page-' + tabId);
  if (target) target.classList.add('active', enterCls);
  document.querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tabId));
  flushActiveViewIfDirty();
  if (tabId === 'studio') renderCardStudioUI();
  if (tabId === 'settings' && appState.settingsView === 'look') void refreshStorageMeter();
  playAppSound('nav');
  updateContextCrumb(tabId);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeModal(id: string): void {
  $(id)?.classList.add('hidden');
  if (id === 'modal-projector') releaseScreenWakeLock();
  if (id === 'modal-award') disconnectCertObserver();
}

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
  const sentStamp = getParentReportSentStamp(r.studentName, r.examId);
  if (sentStamp) {
    const sentRow = document.createElement('div');
    sentRow.innerHTML = buildCompactStudentMetaHtml('', sentStamp);
    card.appendChild(sentRow);
  }
  const row = document.createElement('div'); row.className = 'btn-row';
  row.appendChild(makeBtn('بطاقة تكريم 2027', 'btn-gold btn-xs', () => openAwardModal(r)));
  if (!compact) {
    row.append(
      makeBtn('الورقة', 'btn-outline btn-xs', () => openPaperModal(r)),
      makeBtn(sentStamp ? 'ولي الأمر ✓' : 'تقرير ولي الأمر', 'btn-success btn-xs', () => { shareParentReport(r); renderResults(); })
    );
    card.appendChild(row);
    const moreDet = document.createElement('details');
    moreDet.className = 'more-actions-drawer';
    moreDet.innerHTML = '<summary><span>المزيد (تقرير مصوّر، تعديل الاسم، السماح بالإعادة)</span><span>▾</span></summary>';
    const moreRow = document.createElement('div'); moreRow.className = 'btn-row';
    moreRow.append(
      makeBtn('تقرير مصوّر', 'btn-primary btn-xs', () => void shareParentVisualReport(r)),
      makeBtn('تعديل الاسم', 'btn-outline btn-xs', () => openRenameStudentModal(r.studentName)),
      makeBtn('إعادة', 'btn-danger btn-xs', () => deleteResult(r))
    );
    moreDet.appendChild(moreRow);
    card.appendChild(moreDet);
  } else {
    card.appendChild(row);
  }
  return card;
}


type ResultsDisplayMode = 'cards' | 'table' | 'timeline';
const RES_VIEW_MODE_KEY = 'tawhid_res_view_mode_v1';
let resultsDisplayMode: ResultsDisplayMode = (() => {
  try {
    const v = localStorage.getItem(RES_VIEW_MODE_KEY);
    if (v === 'table' || v === 'timeline') return v;
  } catch (_) {}
  return 'cards';
})();

function setResultsDisplayMode(mode: ResultsDisplayMode): void {
  resultsDisplayMode = mode;
  try { localStorage.setItem(RES_VIEW_MODE_KEY, mode); } catch (_) {}
  (['cards', 'table', 'timeline'] as const).forEach((m) => {
    $('res-vm-' + m)?.classList.toggle('active', m === mode);
  });
  renderResults();
}

function renderHomeVisualIntelligence(): void {
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const dist = computeScoreTierDistribution(appState.results || [], passMark);
  const distBox = $('home-tier-dist');
  if (distBox) {
    if (dist.total > 0) {
      distBox.innerHTML =
        '<div class="tier-dist-bar" role="img" aria-label="توزيع مستويات الدرجات">' +
          (dist.excellentPct > 0 ? '<div class="tier-seg-ok" style="width:' + dist.excellentPct + '%;"></div>' : '') +
          (dist.proficientPct > 0 ? '<div class="tier-seg-mid" style="width:' + dist.proficientPct + '%;"></div>' : '') +
          (dist.needsSupportPct > 0 ? '<div class="tier-seg-low" style="width:' + dist.needsSupportPct + '%;"></div>' : '') +
        '</div>' +
        '<div class="tier-dist-legend">' +
          '<span><i class="tier-dot" style="background:var(--success);"></i>امتياز 85%+: ' + dist.excellent + '</span>' +
          '<span><i class="tier-dot" style="background:var(--primary);"></i>متقن: ' + dist.proficient + '</span>' +
          '<span><i class="tier-dot" style="background:var(--warn);"></i>متابعة: ' + dist.needsSupport + '</span>' +
        '</div>';
      distBox.classList.remove('hidden');
    } else {
      distBox.classList.add('hidden');
    }
  }

  const insList = $('home-insights-list');
  if (insList) {
    const insights = generateLocalClassInsights(appState.exams || [], appState.results || [], passMark);
    insList.innerHTML = '';
    insights.forEach((ins) => {
      const card = document.createElement('div');
      card.className = 'insight-card tone-' + ins.tone;
      const hd = document.createElement('div');
      hd.className = 'insight-card-hd';
      const ttl = document.createElement('span');
      ttl.textContent = ins.title;
      const act = makeBtn(ins.actionLabel, 'btn-outline btn-xs', () => {
        if (ins.actionType === 'student' && ins.payload) openStudentProfile(ins.payload);
        else if (ins.actionType === 'exam' && ins.payload) {
          const sel = $<HTMLSelectElement>('res-exam-sel');
          if (sel) sel.value = ins.payload;
          goTab('results'); AppFacade.setResultsView('papers'); renderResults();
        } else if (ins.actionType === 'filter_low') {
          const gSel = $<HTMLSelectElement>('res-grade-sel');
          if (gSel) gSel.value = 'low';
          goTab('results'); AppFacade.setResultsView('papers'); renderResults();
        } else if (ins.actionType === 'podium') openPodiumHonorRoll();
        else goTab('exams');
      });
      hd.append(ttl, act);
      const rsn = document.createElement('div');
      rsn.className = 'insight-card-reason';
      rsn.textContent = ins.reason;
      card.append(hd, rsn);
      insList.appendChild(card);
    });
  }
}

function renderResults(): void {
  const list = getFilteredResults();
  const resAvgEl = $('res-kpi-avg');
  const resLowEl = $('res-kpi-low');
  const resTopEl = $('res-kpi-top');
  const pmKpi = Number(appState.settings.defaultPassMark || 60);
  if (resAvgEl) {
    const avgKpi = list.length ? Math.round(list.reduce((acc, x) => acc + (Number(x.percentage) || 0), 0) / list.length) : 0;
    resAvgEl.textContent = avgKpi + '%';
  }
  if (resLowEl) resLowEl.textContent = String(list.filter((x) => (Number(x.percentage) || 0) < pmKpi).length);
  if (resTopEl) resTopEl.textContent = String(list.filter((x) => (Number(x.percentage) || 0) >= 85).length);
  const cntLbl = $('res-count-lbl');
  if (cntLbl) cntLbl.textContent = 'يعرض ' + list.length + ' من أصل ' + appState.results.length + ' ورقة';
  updateSyncFreshnessBadge();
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
  (['cards', 'table', 'timeline'] as const).forEach((m) => {
    $('res-vm-' + m)?.classList.toggle('active', m === resultsDisplayMode);
  });
  const visible = list.slice(0, resultsVisibleLimit);
  const passMark = Number(appState.settings.defaultPassMark || 60);
  if (resultsDisplayMode === 'table') {
    const tWrap = document.createElement('div');
    tWrap.className = 'res-exec-table-wrap';
    const tbl = document.createElement('table');
    tbl.className = 'res-exec-table';
    tbl.innerHTML = '<thead><tr><th>الطالب</th><th>الاختبار</th><th>النسبة</th><th>النزاهة</th><th>إجراء</th></tr></thead><tbody></tbody>';
    const tb = tbl.querySelector('tbody');
    visible.forEach((r) => {
      const tr = document.createElement('tr');
      const pct = Number(r.percentage) || 0;
      const badgeCls = pct >= 85 ? 'b-ok' : (pct >= passMark ? 'b-primary' : 'b-warn');
      tr.innerHTML =
        '<td><strong>' + esc(r.studentName) + '</strong></td>' +
        '<td>' + esc(r.examTitle) + '</td>' +
        '<td><span class="badge ' + badgeCls + '"><bdi dir="ltr">' + pct + '%</bdi></span></td>' +
        '<td>' + ((Number(r.violations) || 0) === 0 ? 'نزيه' : (r.violations + ' خروج')) + '</td>' +
        '<td></td>';
      const tdAct = tr.lastElementChild;
      if (tdAct) {
        const bAw = makeBtn('شهادة', 'btn-gold btn-xs', () => openAwardModal(r));
        tdAct.appendChild(bAw);
      }
      tr.onclick = (ev) => {
        if ((ev.target as HTMLElement)?.tagName === 'BUTTON') return;
        openStudentProfile(r.studentName);
      };
      tb?.appendChild(tr);
    });
    tWrap.appendChild(tbl);
    wrap.appendChild(tWrap);
  } else if (resultsDisplayMode === 'timeline') {
    const tl = document.createElement('div');
    tl.className = 'res-timeline';
    visible.forEach((r) => {
      const pct = Number(r.percentage) || 0;
      const item = document.createElement('div');
      item.className = 'res-tl-item';
      item.innerHTML =
        '<span class="res-tl-dot ' + (pct >= 85 ? 'dot-ok' : (pct < passMark ? 'dot-low' : '')) + '"></span>' +
        '<div style="min-width:0;flex:1;">' +
          '<div style="font-weight:900;font-size:0.84rem;">' + esc(r.studentName) + '</div>' +
          '<div class="muted" style="font-size:0.73rem;">' + esc(r.examTitle) + (r.submittedAt ? (' • ' + esc(r.submittedAt)) : '') + '</div>' +
        '</div>' +
        '<span class="badge ' + (pct >= 85 ? 'b-ok' : (pct >= passMark ? 'b-primary' : 'b-warn')) + '"><bdi dir="ltr">' + pct + '%</bdi></span>';
      item.onclick = () => openAwardModal(r);
      tl.appendChild(item);
    });
    wrap.appendChild(tl);
  } else {
    visible.forEach((r) => wrap.appendChild(buildResultCard(r, false)));
  }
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

  const allDirProf = buildCumulativeDirectory(appState.results, 'avg', '');
  const gRank = allDirProf.findIndex((x) => x.norm === norm);
  const myLvId = (gRank >= 0 ? allDirProf[gRank].levelId : (appState.levelOverrides[norm] || 'L2')) as LevelId;
  const lvPeers = allDirProf.filter((x) => x.levelId === myLvId);
  const lvRank = lvPeers.findIndex((x) => x.norm === norm);
  const sortedHist = hist.slice().sort((a, c) => (Number(c.percentage) || 0) - (Number(a.percentage) || 0));
  const bestEx = sortedHist[0];
  const worstEx = sortedHist[sortedHist.length - 1];
  let wrongCountProf = 0;
  hist.forEach((h) => (h.review || []).forEach((it) => { if (!it.isCorrect) wrongCountProf++; }));
  const trProf = computeStudentTrend(studentName, appState.results);

  const kpiGrid = document.createElement('div');
  kpiGrid.className = 'stu-dossier-grid';
  kpiGrid.innerHTML =
    '<div class="stu-dossier-kpi"><span>المعدل التراكمي</span><strong><bdi dir="ltr">' + avg + '%</bdi> (' + esc(resolveGradeLabel(avg)) + ')</strong></div>' +
    '<div class="stu-dossier-kpi"><span>الترتيب العام / المستوى</span><strong>' + (gRank >= 0 ? ('#' + (gRank + 1)) : '—') + ' / ' + (lvRank >= 0 ? (myLvId + ' #' + (lvRank + 1)) : myLvId) + '</strong></div>' +
    '<div class="stu-dossier-kpi"><span>الاختبارات والاتجاه</span><strong>' + hist.length + ' • ' + trProf.symbol + ' ' + esc(trProf.label) + '</strong></div>' +
    '<div class="stu-dossier-kpi"><span>الحضور / الغياب / النجوم</span><strong>' + presDays + ' / ' + absDays + ' • ' + meritPts + ' ⭐</strong></div>';
  b.appendChild(kpiGrid);

  const diagBox = document.createElement('div');
  diagBox.className = 'stu-diag-box';
  diagBox.innerHTML =
    '<div><strong>💪 أقوى اختبار:</strong> ' + (bestEx ? (esc(bestEx.examTitle) + ' (<bdi dir="ltr">' + Math.round(bestEx.percentage) + '%</bdi>)') : '—') + '</div>' +
    '<div><strong>🎯 يحتاج مراجعة:</strong> ' + (worstEx ? (esc(worstEx.examTitle) + ' (<bdi dir="ltr">' + Math.round(worstEx.percentage) + '%</bdi>)') : '—') + '</div>' +
    '<div><strong>📌 الأخطاء المسجّلة:</strong> ' + wrongCountProf + ' سؤال • الأعلى: <bdi dir="ltr">' + best + '%</bdi> • الأدنى: <bdi dir="ltr">' + low + '%</bdi></div>' +
    (() => { const stIdx = computeStudentStabilityIndex(studentName, appState.results); return '<div><strong>📐 مؤشر الثبات والاستقرار:</strong> <span class="badge ' + (stIdx.tone === 'ok' ? 'b-ok' : 'b-warn') + '" style="font-size:0.68rem;">' + esc(stIdx.labelAr) + '</span> <span class="muted">(استقرار <bdi dir="ltr">' + stIdx.stabilityPct + '%</bdi> • SD=<bdi dir="ltr">' + stIdx.stdDev + '</bdi>)</span></div>'; })() +
    (() => { const sim = computeRequiredNextExamScore(pcts, Number(appState.settings.defaultPassMark || 60)); return '<div><strong>🚀 محاكي الهدف القادم:</strong> ' + sim.summaryAr + '</div>'; })();
  b.appendChild(diagBox);

  if (pcts.length >= 2) {
    const spDiv = document.createElement('div');
    spDiv.innerHTML = buildSparklineSvg(pcts);
    b.appendChild(spDiv);
  }
  const radarSvg = buildSubjectRadarSvg(studentName);
  if (radarSvg) {
    const rdDiv = document.createElement('div');
    rdDiv.innerHTML = radarSvg;
    b.appendChild(rdDiv);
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
    makeBtn('📈 بطاقة تطور HD', 'btn-gold btn-xs', () => openVisualReportsStudioModal({ tab: 'student', studentName })),
    makeBtn('+1 تميّز ⭐', 'btn-success btn-xs', () => { recordMeritPoint('general', studentName, 1); openStudentProfile(studentName); }),
    makeBtn('🔗 رابط ولي الأمر', 'btn-primary btn-xs', () => shareParentLongitudinalLink(studentName, 'share')),
    makeBtn('📋 نسخ رابط المتابعة', 'btn-outline btn-xs', () => shareParentLongitudinalLink(studentName, 'copy'))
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
  const attLogs: Array<{ date: string; status: string; cls: string; stars: number }> = [];
  (appState.attendance || []).forEach((rec) => {
    const isP = rec.present?.some((x) => normAr(x) === norm);
    const isL = rec.late?.some((x) => normAr(x) === norm);
    const isA = rec.absent?.some((x) => normAr(x) === norm);
    let stStars = 0;
    Object.entries(rec.merits || {}).forEach(([k, v]) => { if (normAr(k) === norm) stStars += Number(v) || 0; });
    if (isP || isL || isA || stStars > 0) {
      attLogs.push({
        date: rec.date || '—',
        status: isP ? 'حاضر ✓' : (isL ? 'متأخر ⏱' : (isA ? 'غائب ✗' : 'نجوم تميّز')),
        cls: isP ? 'b-ok' : (isL ? 'b-warn' : (isA ? 'b-bad' : 'b-accent')),
        stars: stStars
      });
    }
  });
  if (attLogs.length) {
    const attDet = document.createElement('details');
    attDet.className = 'more-actions-drawer';
    attDet.innerHTML = '<summary><span>📅 سجل الحضور والنجوم الزمني (' + attLogs.length + ' يوم)</span><span>▾</span></summary>';
    const box = document.createElement('div');
    box.style.marginTop = '6px';
    attLogs.slice(0, 12).forEach((lg) => {
      box.innerHTML += '<div class="st-row"><span>' + esc(lg.date) + '</span><span style="display:flex;gap:5px;align-items:center;">' + (lg.stars ? '<span class="badge b-accent">+' + lg.stars + ' ⭐</span>' : '') + '<span class="badge ' + lg.cls + '">' + lg.status + '</span></span></div>';
    });
    attDet.appendChild(box);
    b.appendChild(attDet);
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
  const sortBy = (($<HTMLSelectElement>('cls-sort')?.value) as 'name' | 'avg' | 'count') || 'avg';
  const searchQ = ($<HTMLInputElement>('cls-search')?.value || '').trim();
  const allUnfiltered = buildCumulativeDirectory(appState.results, sortBy, '');
  const baseList = searchQ ? buildCumulativeDirectory(appState.results, sortBy, searchQ) : allUnfiltered;
  const passMarkCls = Number(appState.settings.defaultPassMark || 60);
  const all = baseList.filter((s) => {
    if (activeStudentQuickFilter === 'top85') return s.avgPct >= 85;
    if (activeStudentQuickFilter === 'needs_help') return s.avgPct < passMarkCls;
    if (activeStudentQuickFilter === 'no_phone') return !cleanWhatsAppPhone(appState.studentProfiles[s.norm]?.parentPhone);
    return true;
  });
  document.querySelectorAll<HTMLButtonElement>('#cls-quick-flt .chip-btn').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-sqf') === activeStudentQuickFilter);
  });

  const ub = $('uni-badge'); if (ub) ub.textContent = allUnfiltered.length + ' طالب فريد';
  const fc = $('cls-filtered-cnt');
  if (fc) fc.textContent = (all.length !== allUnfiltered.length) ? ('يعرض ' + all.length + ' من ' + allUnfiltered.length) : '';

  // Smart Fuzzy Typo Detector Banner
  const typoBox = $('cls-typo-banner');
  if (typoBox) {
    const sig = allUnfiltered.length + ':' + allUnfiltered.slice(0, 40).map((x) => x.norm).join('|');
    if (sig !== cachedTypoSig) {
      cachedTypoSig = sig;
      cachedTypos = detectNearDuplicateStudents(allUnfiltered);
    }
    const typos = cachedTypos;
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
    const r = document.createElement('div');
    r.className = 'stu-card-pro';

    const top = document.createElement('div');
    top.className = 'stu-card-top';
    top.onclick = () => openStudentProfile(s.displayName);

    const trend = computeStudentTrend(s.displayName, appState.results);
    const trendCls = trend.direction === 'up' ? 'b-ok' : (trend.direction === 'down' ? 'b-bad' : 'b-primary');
    const trendHtml = trend.direction === 'single' ? '' : (' <span class="badge ' + trendCls + '" style="font-size:0.65rem;padding:1px 6px;">' + trend.symbol + ' ' + esc(trend.label) + '</span>');
    const stuPhone = cleanWhatsAppPhone(appState.studentProfiles[s.norm]?.parentPhone);
    const stuSent = getParentReportSentStamp(s.displayName);
    const scoreCls = s.avgPct >= 85 ? 'b-ok' : (s.avgPct >= 60 ? 'b-accent' : 'b-bad');

    const ringStroke = s.avgPct >= 85 ? '#16A34A' : (s.avgPct >= 60 ? '#D97706' : '#DC2626');
    const ringCirc = 125.66;
    const ringOff = (ringCirc - (ringCirc * Math.max(0, Math.min(100, s.avgPct))) / 100).toFixed(1);
    const examDotsHtml = (s.submissions || []).slice(0, 8).map((sub) => {
      const sp = Number(sub.percentage) || 0;
      const dc = sp >= 85 ? 'd-ok' : (sp >= 60 ? 'd-mid' : 'd-low');
      return '<span class="stu-edot ' + dc + '" title="' + esc(sub.examTitle || '') + ': ' + Math.round(sp) + '%"></span>';
    }).join('');
    top.innerHTML =
      '<div class="stu-card-info">' +
        '<div class="stu-card-name">' + (idx + 1) + '. ' + esc(s.displayName) + trendHtml + '</div>' +
        '<div class="stu-card-sub">' + s.examCount + ' اختبارات • المحصلة <bdi dir="ltr">' + s.totalScore + '/' + s.totalMax + '</bdi></div>' +
        (examDotsHtml ? '<div class="stu-exam-dots">' + examDotsHtml + '</div>' : '') +
        buildCompactStudentMetaHtml(stuPhone, stuSent) +
      '</div>' +
      '<div class="stu-ring-wrap ' + scoreCls + '" aria-label="المعدل ' + s.avgPct + '%">' +
        '<svg class="stu-ring-svg" viewBox="0 0 48 48" aria-hidden="true">' +
          '<circle class="stu-ring-bg" cx="24" cy="24" r="20" />' +
          '<circle class="stu-ring-fg" cx="24" cy="24" r="20" stroke="' + ringStroke + '" stroke-dasharray="125.66" stroke-dashoffset="' + ringOff + '" />' +
        '</svg>' +
        '<span class="stu-ring-val"><bdi dir="ltr">' + s.avgPct + '%</bdi></span>' +
      '</div>';

    const act = document.createElement('div');
    act.className = 'stu-card-acts';
    if (withLevelSelect) {
      const sel = document.createElement('select');
      sel.className = 'select stu-lv-sel';
      sel.innerHTML = getActiveLevelMeta().map((m) => '<option value="' + m.id + '">' + esc(m.label) + '</option>').join('');
      sel.value = s.levelId;
      sel.onchange = () => {
        appState.levelOverrides[s.norm] = sel.value as LevelId;
        saveLevelOverridesOnly();
        renderAutoClasses();
        toast('تم نقل الطالب للمستوى المختار.');
      };
      act.appendChild(sel);
    }
    act.appendChild(makeBtn('📊 تقرير', 'btn-primary btn-xs', () => openVisualReportsStudioModal({ tab: 'student', studentName: s.displayName })));
    act.appendChild(makeBtn('تعديل', 'btn-outline btn-xs', () => openRenameStudentModal(s.displayName)));
    r.append(top, act);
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
  const baseList = getFilteredResults();
  const list = analyticsLevelScope
    ? baseList.filter((r) => (appState.levelOverrides[normAr(r.studentName)] || r.levelId || 'L2') === analyticsLevelScope)
    : baseList;
  const n = list.length;
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
  setT('an-cnt', String(n));
  setT('an-avg', (n ? Math.round(list.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / n) : 0) + '%');
  setT('an-pass', (n ? Math.round((list.filter((r) => (Number(r.percentage) || 0) >= passMark).length / n) * 100) : 0) + '%');
  setT('an-clean', (n ? Math.round((list.filter((r) => (Number(r.violations) || 0) === 0).length / n) * 100) : 0) + '%');

  document.querySelectorAll<HTMLButtonElement>('#an-lv-pills .exec-lv-btn').forEach((b) => {
    b.classList.toggle('active', (b.getAttribute('data-an-lv') || '') === analyticsLevelScope);
  });

  // Chart 1: Warm Cream Executive Line Progression Chart Across Exams (203915 Style!)
  const trCv = $<HTMLCanvasElement>('an-trend-canvas');
  if (trCv) {
    const ctx = trCv.getContext('2d')!, W = trCv.width, H = trCv.height;
    ctx.fillStyle = '#FFFDF9'; ctx.fillRect(0, 0, W, H);
    const byExam = new Map<string, { title: string; sum: number; cnt: number; ts: number }>();
    list.forEach((r) => {
      const cur = byExam.get(r.examId) || { title: r.examTitle || r.examId, sum: 0, cnt: 0, ts: Date.parse(String(r.submittedAt || '')) || 0 };
      cur.sum += Number(r.percentage) || 0;
      cur.cnt += 1;
      byExam.set(r.examId, cur);
    });
    const pts = Array.from(byExam.values())
      .sort((a, b) => a.ts - b.ts)
      .slice(-7)
      .map((x, idx) => ({ label: x.title.slice(0, 14) || ('اختبار ' + (idx + 1)), avg: Math.round(x.sum / Math.max(1, x.cnt)) }));

    const padL = 70, padR = 54, padT = 56, padB = 72;
    const gx1 = padL, gx2 = W - padR, gy1 = padT, gy2 = H - padB;

    // Subtle horizontal grid
    [100, 75, 50, 25].forEach((val) => {
      const yy = gy2 - ((val / 100) * (gy2 - gy1));
      ctx.strokeStyle = 'rgba(180, 114, 42, 0.14)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(gx1, yy); ctx.lineTo(gx2, yy); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillStyle = '#7C5C3E'; ctx.font = '700 15px Cairo, sans-serif';
      ctx.fillText(val + '%', gx1 - 12, yy + 5);
    });

    // 85% Dashed Target Reference Line (exact 203915 look!)
    const targetY = gy2 - (0.85 * (gy2 - gy1));
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gx1, targetY); ctx.lineTo(gx2, targetY); ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'left'; ctx.fillStyle = '#DC2626'; ctx.font = '800 14px Cairo, sans-serif';
    ctx.fillText('هدف 85%', gx2 - 66, targetY - 8);

    if (!pts.length) {
      ctx.textAlign = 'center'; ctx.fillStyle = '#7C5C3E'; ctx.font = '800 20px Cairo, sans-serif';
      ctx.fillText('ستظهر منحنيات تطور الاختبارات تلقائياً فور وصول النتائج.', W / 2, H / 2);
    } else {
      const coords = pts.map((p, i) => ({
        x: pts.length === 1 ? (gx1 + gx2) / 2 : gx1 + (i * (gx2 - gx1)) / (pts.length - 1),
        y: gy2 - (Math.max(0, Math.min(100, p.avg)) / 100) * (gy2 - gy1),
        avg: p.avg,
        label: p.label
      }));
      if (coords.length >= 2) {
        const areaG = ctx.createLinearGradient(0, gy1, 0, gy2);
        areaG.addColorStop(0, 'rgba(184, 90, 20, 0.22)');
        areaG.addColorStop(1, 'rgba(184, 90, 20, 0.01)');
        ctx.fillStyle = areaG;
        ctx.beginPath(); ctx.moveTo(coords[0].x, gy2);
        coords.forEach((c) => ctx.lineTo(c.x, c.y));
        ctx.lineTo(coords[coords.length - 1].x, gy2);
        ctx.closePath(); ctx.fill();

        ctx.strokeStyle = '#B85A14'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.beginPath();
        coords.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
        ctx.stroke();
      }
      coords.forEach((c) => {
        ctx.fillStyle = c.avg >= 85 ? '#16A34A' : '#B85A14';
        ctx.strokeStyle = '#FFFDF9'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(c.x, c.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#2A180B'; ctx.font = '900 18px Cairo, sans-serif';
        ctx.fillText(c.avg + '%', c.x, c.y - 18);
        ctx.fillStyle = '#7C5C3E'; ctx.font = '700 14px Cairo, sans-serif';
        ctx.fillText(c.label, c.x, gy2 + 28, 120);
      });
    }
  }

  // Chart 2: Warm Cream Executive Distribution & Levels Bar Chart (203915 Style!)
  const cv = $<HTMLCanvasElement>('an-canvas');
  if (cv) {
    const ctx = cv.getContext('2d')!, W = cv.width, H = cv.height;
    ctx.fillStyle = '#FFFDF9'; ctx.fillRect(0, 0, W, H);
    const buckets = [
      { lbl: 'ممتاز 85%+', col: '#16A34A', v: list.filter((r) => (Number(r.percentage) || 0) >= 85).length },
      { lbl: 'جيد جداً',   col: '#2563EB', v: list.filter((r) => { const p = Number(r.percentage) || 0; return p >= 75 && p < 85; }).length },
      { lbl: 'جيد ' + passMark + '%+', col: '#C96A1B', v: list.filter((r) => { const p = Number(r.percentage) || 0; return p >= passMark && p < 75; }).length },
      { lbl: 'متابعة',     col: '#DC2626', v: list.filter((r) => (Number(r.percentage) || 0) < passMark).length }
    ];
    const maxV = Math.max(1, ...buckets.map((b) => b.v));
    ctx.direction = 'rtl'; ctx.textAlign = 'center';
    ctx.fillStyle = '#2A180B'; ctx.font = '900 22px Cairo, sans-serif';
    ctx.fillText('توزيع درجات الطلاب (' + (analyticsLevelScope || 'جميع المستويات') + ')', W / 2, 38);

    [0.25, 0.5, 0.75, 1].forEach((f) => {
      const gy = 304 - Math.round(f * 206);
      ctx.strokeStyle = 'rgba(180, 114, 42, 0.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(64, gy); ctx.lineTo(W - 64, gy); ctx.stroke();
    });

    buckets.forEach((b, i) => {
      const bw = 132, gap = 64, x = 90 + i * (bw + gap), bh = Math.round((b.v / maxV) * 206), y = 304 - bh;
      ctx.fillStyle = b.col; roundRect(ctx, x, y, bw, Math.max(14, bh), 14); ctx.fill();
      ctx.fillStyle = '#2A180B'; ctx.font = '900 24px Cairo, sans-serif'; ctx.fillText(String(b.v), x + bw / 2, y - 12);
      ctx.fillStyle = '#7C5C3E'; ctx.font = '800 17px Cairo, sans-serif'; ctx.fillText(b.lbl, x + bw / 2, 342);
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

  const rigorBox = $('an-stats-rigor');
  if (rigorBox) {
    const rel = computeTestReliabilityStats(list);
    if (rel.count > 0) {
      rigorBox.innerHTML =
        '<div class="rigor-pills">' +
          '<span class="rigor-pill">الوسيط: <bdi dir="ltr">' + rel.median + '%</bdi></span>' +
          '<span class="rigor-pill">الانحراف SD: <bdi dir="ltr">' + rel.stdDev + '</bdi></span>' +
          '<span class="rigor-pill">المدى: <bdi dir="ltr">' + rel.minPct + '%–' + rel.maxPct + '%</bdi></span>' +
          (rel.kr20 !== null ? ('<span class="rigor-pill">الثبات KR-20: <bdi dir="ltr">' + rel.kr20 + '</bdi></span>') : '') +
        '</div>' +
        '<span class="badge b-primary" style="font-size:0.68rem;">' + esc(rel.verdictAr) + '</span>';
      rigorBox.classList.remove('hidden');
    } else {
      rigorBox.classList.add('hidden');
    }
  }

  const quadBox = $('an-quadrant-strip');
  if (quadBox) {
    const qd = computeTimeAccuracyQuadrants(list, passMark);
    if (qd.totalWithTime > 0) {
      quadBox.innerHTML =
        '<div class="quad-tile q-ok"><span>⚡ سريع ومتقن</span><strong>' + qd.fastHigh + '</strong></div>' +
        '<div class="quad-tile q-blue"><span>🎯 متأنٍ ومتقن</span><strong>' + qd.steadyHigh + '</strong></div>' +
        '<div class="quad-tile q-warn"><span>🏃 متسرّع</span><strong>' + qd.rushedLow + '</strong></div>' +
        '<div class="quad-tile q-bad"><span>🧩 يحتاج دعماً</span><strong>' + qd.slowLow + '</strong></div>';
      quadBox.classList.remove('hidden');
    } else {
      quadBox.classList.add('hidden');
    }
  }

  const streakBox = $('exec-streak-banner');
  if (streakBox) {
    const streaks = detectMasteryStreakStudents(list, 90);
    if (streaks.length) {
      const topS = streaks[0];
      streakBox.innerHTML =
        '<span>🔥 <strong>سلسلة إتقان 90%+:</strong> ' + esc(topS.studentName) + ' (' + topS.streakCount + ' اختبارات متتالية' + (streaks.length > 1 ? (' +' + (streaks.length - 1) + ' آخرون') : '') + ')</span>';
      streakBox.appendChild(makeBtn('🏆 شهادة إتقان', 'btn-success btn-xs', () => {
        const hit = appState.results.find((r) => normAr(r.studentName) === normAr(topS.studentName));
        if (hit) openAwardModal({ ...hit, examTitle: 'شهادة الإتقان المتواصل (' + topS.streakCount + ' اختبارات 90%+)' });
      }));
      streakBox.classList.remove('hidden');
    } else {
      streakBox.classList.add('hidden');
    }
  }

  document.querySelectorAll<HTMLButtonElement>('#psycho-filter-bar .chip-btn').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-pf') === activePsychoFilter);
  });

  if (tblEl) {
    const shownItems = items.filter((it) => {
      if (activePsychoFilter === 'weak') return it.verdict !== 'ممتاز' || it.difficultyP < 0.65;
      if (activePsychoFilter === 'strong') return it.verdict === 'ممتاز' && it.difficultyP >= 0.7;
      return true;
    });
    tblEl.innerHTML = shownItems.length
      ? shownItems.slice(0, 10).map((it) =>
          '<div class="q-card"><div style="font-weight:900;margin-bottom:4px;">' + esc(it.text.slice(0, 82)) + '</div>' +
          '<div class="muted mb-6">' + esc(describePsychometricForTeacher(it)) + '</div>' +
          '<div class="meta-row" style="margin:0;"><span class="meta-pill">الإتقان ' + Math.round(it.difficultyP * 100) + '%</span><span class="meta-pill">التمييز D=' + it.discriminationD + '</span><span class="meta-pill">الخطأ الأشيع: ' + esc(it.topWrongAnswer) + '</span><span class="badge ' + (it.verdict === 'ممتاز' ? 'b-ok' : (it.verdict === 'مقبول' ? 'b-primary' : 'b-bad')) + '">' + it.verdict + '</span></div></div>'
        ).join('')
      : '<div class="empty">ستظهر الخريطة الحرارية والتوصيات التربوية فور وصول نتائج.</div>';
  }
}

// ================= Bank, QBank, Live Radar & QR =================
function renderBank(): void {
  const bkAll = $('bank-kpi-all');
  const bkAct = $('bank-kpi-act');
  const bkSubs = $('bank-kpi-subs');
  const nonArch = appState.exams.filter((e) => e.status !== 'archived');
  if (bkAll) bkAll.textContent = String(nonArch.length);
  if (bkAct) bkAct.textContent = String(nonArch.filter((e) => e.status === 'active').length);
  if (bkSubs) bkSubs.textContent = String(appState.results.length);
  const q = ($<HTMLInputElement>('bank-search')?.value || '').trim().toLowerCase();
  const flt = $<HTMLSelectElement>('bank-filter')?.value || 'all';
  const wrap = $('bank-list'); if (!wrap) return; wrap.innerHTML = '';
  const list = appState.exams.filter((ex) => (flt === 'all' ? ex.status !== 'archived' : ex.status === flt) && (!q || String(ex.title).toLowerCase().includes(q)));
  const pmBank = Number(appState.settings.defaultPassMark || 60);
  const bkCntLbl = $('bank-count-lbl');
  if (bkCntLbl) bkCntLbl.textContent = 'يعرض ' + list.length + ' من أصل ' + appState.exams.length + ' اختبار';
  if (!list.length) { wrap.innerHTML = '<div class="card empty">لا توجد اختبارات منشورة مطابقة.</div>'; return; }
  const knownTotalStu = Math.max(
    buildCumulativeDirectory(appState.results, 'name', '').length,
    appState.rosters.reduce((mx, r) => Math.max(mx, (r.names || []).length), 0)
  );
  list.forEach((ex) => {
    const isAct = ex.status === 'active', url = buildExamLink(ex.examId);
    const stCls = isAct ? 'exam-st-active' : (ex.status === 'archived' ? 'exam-st-archived' : 'exam-st-closed');
    const card = document.createElement('div'); card.className = 'item-card ' + stCls;
    const exRes = appState.results.filter((r) => r.examId === ex.examId);
    const subCnt = Math.max(exRes.length, ex.submissionsCount || 0);
    const exAvg = exRes.length ? Math.round(exRes.reduce((s, r) => s + (Number(r.percentage) || 0), 0) / exRes.length) : 0;
    const exPass = exRes.length ? Math.round((exRes.filter((r) => (Number(r.percentage) || 0) >= pmBank).length / exRes.length) * 100) : 0;
    const statsPill = exRes.length ? ('<span class="meta-pill">المتوسط <bdi dir="ltr">' + exAvg + '%</bdi> • نجاح <bdi dir="ltr">' + exPass + '%</bdi></span>') : '';
    const compDenom = Math.max(subCnt, knownTotalStu);
    const compPct = compDenom > 0 ? Math.min(100, Math.round((subCnt / compDenom) * 100)) : 0;
    const progHtml = compDenom > 0
      ? '<div class="exam-prog-wrap"><div class="exam-prog-lbl"><span>نسبة إنجاز الصف</span><span><bdi dir="ltr">' + subCnt + ' / ' + compDenom + ' (' + compPct + '%)</bdi></span></div><div class="exam-prog-track"><div class="exam-prog-fill" style="width:' + compPct + '%;"></div></div></div>'
      : '';
    card.innerHTML = '<div class="item-top"><h4 class="item-t">' + esc(ex.title) + '</h4><span class="badge ' + (isAct ? 'b-ok' : 'b-bad') + '">' + (isAct ? 'نشط' : (ex.status === 'archived' ? 'مؤرشف' : 'مغلق')) + '</span></div>' +
      '<div class="meta-row"><span class="meta-pill">' + (ex.isMultiLevel ? '3 مستويات' : (ex.questionCount + ' سؤال')) + '</span><span class="meta-pill">' + esc(ex.subject || 'عام') + '</span><span class="meta-pill">' + (ex.durationMin || 15) + ' د</span><span class="meta-pill">' + subCnt + ' طالب</span>' + statsPill + '</div>' + progHtml;
    const row = document.createElement('div'); row.className = 'btn-row';
    row.append(
      makeBtn('دعوة واتساب', 'btn-success btn-xs', () => void sharePlainText(ex.title, buildInviteMsg(ex))),
      makeBtn('📊 تقرير', 'btn-primary btn-xs', () => openVisualReportsStudioModal({ tab: 'exam', examId: ex.examId })),
      makeBtn('النتائج', 'btn-gold btn-xs', () => { const s = $<HTMLSelectElement>('res-exam-sel'); if (s) s.value = ex.examId; goTab('results'); renderResults(); }),
      makeBtn('تعديل', 'btn-outline btn-xs', () => loadExamForEdit(ex, false))
    );
    const det = document.createElement('details'); det.className = 'more-actions-drawer';
    det.innerHTML = '<summary><span>المزيد من أدوات الإدارة (معاينة، QR، رادار، نسخ، حذف)</span><span>▾</span></summary>';
    const rowMore = document.createElement('div'); rowMore.className = 'btn-row';
    rowMore.append(
      makeBtn('تجربة كطالب', 'btn-primary btn-xs', () => window.open(url + '&preview=teacher', '_blank', 'noopener,noreferrer')),
      makeBtn('معاينة الأسئلة', 'btn-outline btn-xs', () => {
        const secs = ex.isMultiLevel && Array.isArray(ex.levels) && ex.levels.length
          ? ex.levels.map((lv) => ({ heading: lv.label + (lv.ageRange ? ' (' + lv.ageRange + ')' : ''), list: lv.questions || [] }))
          : [{ heading: ex.title, list: ex.questions || [] }];
        renderExamOverviewSheet('مراجعة: ' + ex.title, secs, url + '&preview=teacher');
      }),
      makeBtn('QR', 'btn-outline btn-xs', () => openQrModal(ex.title, url, ex)),
      makeBtn('رادار حي', 'btn-primary btn-xs', () => openLiveRadar(ex.examId, ex.title)),
      makeBtn(isAct ? 'إغلاق' : 'فتح', 'btn-outline btn-xs', () => void toggleExam(ex)),
      makeBtn('🧠 بطاقات مراجعة', 'btn-primary btn-xs', () => openExamFlashcardsStudy(ex)),
            makeBtn('🎚️ معايرة لمستوى آخر', 'btn-gold btn-xs', () => openCalibrateExamLevelModal(ex)),
      makeBtn('نسخ', 'btn-outline btn-xs', () => loadExamForEdit(ex, true)),
      makeBtn(ex.status === 'archived' ? 'إلغاء أرشفة' : 'أرشفة', 'btn-outline btn-xs', () => void archiveExam(ex)),
      makeBtn('🎯 إعادة للغائبين فقط', 'btn-primary btn-xs', () => AppFacade.openReopenForAbsenteesModal(ex)),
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
      const relRes = appState.results.filter((r) => r.examId === ex.examId);
      await archiveDeletedExamToTrash(ex, relRes);
      await cloudPost({ action: 'deleteExam', examId: ex.examId, deleteResults: true });
      appState.exams = appState.exams.filter((x) => x.examId !== ex.examId);
      appState.results = appState.results.filter((r) => r.examId !== ex.examId);
      saveExamsCache(); saveResultsCache(); renderAllData();
      logPersonalActivity('حذف اختبار (محفوظ في سلة الاستعادة): ' + ex.title);
      toast('تم الحذف — يمكنك استعادته محلياً من سلة المحذوفات في خزنة الأمان.', 'ok');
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

function openCalibrateExamLevelModal(ex: ExamRecord): void {
  const srcQs = (ex.isMultiLevel && Array.isArray(ex.levels) && ex.levels.length)
    ? (ex.levels.find((l) => l.questions && l.questions.length)?.questions || [])
    : (ex.questions || []);
  if (!srcQs.length) {
    toast('لا توجد أسئلة داخل هذا الاختبار للمعايرة.', 'warn');
    return;
  }
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  const metas = getActiveLevelMeta();
  t.textContent = '🎚️ استنساخ ومعايرة الاختبار لمستوى آخر';
  b.innerHTML =
    '<div class="alert alert-ok" style="margin-bottom:10px;">المصدر: <strong>' + esc(ex.title) + '</strong> (' + srcQs.length + ' سؤالاً)</div>' +
    '<div class="field"><label for="cal-target-lv">المستوى الهدف</label><select id="cal-target-lv" class="select">' +
      metas.map((m) => '<option value="' + m.id + '">' + esc(m.label) + (m.ageRange ? (' (' + esc(m.ageRange) + ')') : '') + '</option>').join('') +
    '</select></div>' +
    '<div class="field"><label for="cal-mode-sel">نمط المعايرة</label><select id="cal-mode-sel" class="select">' +
      '<option value="simplify">🌟 تبسيط وتشكيل كامل للبراعم (L1 — بالذكاء)</option>' +
      '<option value="deepen">🧠 تعميق وتطبيق ومواقف واقعية (L3 — بالذكاء)</option>' +
      '<option value="rephrase">🔄 إعادة صياغة متوازنة لنموذج رديف (L2 — بالذكاء)</option>' +
      '<option value="offline">⚡ استنساخ فوري أوفلاين (بدون إنترنت)</option>' +
    '</select></div>';

  b.appendChild(makeBtn('🚀 إنشاء النسخة المعايَرة وفتحها للمراجعة', 'btn-gold btn-block btn-sm', async () => {
    const dstId = (($<HTMLSelectElement>('cal-target-lv')?.value) || 'L1') as LevelId;
    const dstMeta = metas.find((m) => m.id === dstId) || { id: dstId, label: dstId, ageRange: '' };
    const mode = ($<HTMLSelectElement>('cal-mode-sel')?.value || 'simplify') as 'simplify' | 'deepen' | 'rephrase' | 'offline';
    closeModal('modal-sheet');

    let calibrated = srcQs.map((q, k) => normalizeQuestion(JSON.parse(JSON.stringify(q)), k, dstId, q.options?.length || 4));
    if (mode !== 'offline') {
      setBusy(true, 'جارٍ معايرة ' + srcQs.length + ' سؤالاً لـ ' + dstMeta.label + '...');
      try {
        calibrated = await adaptLevelQuestions(srcQs, dstId, dstMeta.label, dstMeta.ageRange, mode, ex.passage || '', (m) => setBusy(true, m));
      } catch (err) {
        setBusy(false);
        toast('تعذّرت المعايرة الذكية: ' + (err as Error).message, 'err');
        return;
      } finally {
        setBusy(false);
      }
    }

    appState.editingExamId = null;
    appState.isMultiLevel = false;
    const em = $<HTMLInputElement>('ex-multi'); if (em) em.checked = false;
    appState.draftQuestions = calibrated;
    const setV = (id: string, v: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = v; };
    setV('ex-title', ex.title + ' — ' + dstMeta.label);
    setV('ex-subject', ex.subject || 'عام');
    setV('ex-grade', dstMeta.label);
    setV('ex-duration', String(estimateIdealExamMinutes(calibrated, dstId === 'L1')));
    goTab('exams');
    AppFacade.setExamsView('create');
    AppFacade.setExamStep(2);
    AppFacade.onToggleMultiLevel();
    toast('✅ تم إنشاء نسخة معايَرة لـ ' + dstMeta.label + ' (' + calibrated.length + ' سؤالاً)!', 'ok');
  }));
  $('modal-sheet')?.classList.remove('hidden');
}

async function autoBalanceBloomQuestions(): Promise<void> {
  const arr = activeQRef();
  if (!arr.length) { toast('أضف أسئلة أولاً لموازنة مستويات بلوم.', 'warn'); return; }
  const memIdxs = arr
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => !/فهم|استيعاب|تطبيق|تحليل|تقويم|ابتكار|تركيب|عليا/.test(String(q.bloom || '')))
    .map((x) => x.idx)
    .slice(0, 2);
  const targets = memIdxs.length ? memIdxs : [0];
  setBusy(true, 'جارٍ تعميق ' + targets.length + ' سؤالاً نحو الفهم والتطبيق...');
  try {
    const src = ($<HTMLTextAreaElement>('ex-source')?.value) || '';
    for (let i = 0; i < targets.length; i++) {
      const idx = targets[i];
      setBusy(true, 'جارٍ تعميق السؤال #' + (idx + 1) + ' (' + (i + 1) + '/' + targets.length + ')...');
      arr[idx] = await transformSingleQuestion(arr[idx], 'deeper', src);
    }
    renderQuestionsEditor();
    toast('✅ تم تعميق ' + targets.length + ' سؤالاً وتحسين توازن مصفوفة بلوم!', 'ok');
  } catch (err) {
    toast('❌ ' + (err as Error).message, 'err');
  } finally {
    setBusy(false);
  }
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
  const psychoMap = new Map(computePsychometrics(appState.results).map((p) => [normAr(p.text), p]));
  list.slice(0, 60).forEach((it) => {
    const d = document.createElement('div'); d.className = 'item-card';
    const cal = psychoMap.get(normAr(it.text));
    const calPct = cal ? Math.round(cal.difficultyP * 100) : null;
    const calBadge = calPct !== null
      ? ('<span class="badge ' + (calPct < 55 ? 'b-bad' : (calPct < 80 ? 'b-accent' : 'b-ok')) + '" style="font-size:0.68rem;">إتقان فعلي ' + calPct + '% • ' + (calPct < 55 ? 'صعب' : (calPct < 80 ? 'متوسط' : 'سهل')) + '</span>')
      : '';
    d.innerHTML =
      '<div class="meta-row" style="margin-bottom:6px;">' +
      '<span class="meta-pill">' + esc(it.subject || 'عام') + '</span>' +
      '<span class="meta-pill">' + esc(typeNames[it.type] || it.type) + '</span>' +
      (it.unit ? '<span class="meta-pill">' + esc(it.unit.slice(0, 22)) + '</span>' : '') +
      '<span class="meta-pill">' + (it.points || 1) + ' د</span>' +
      calBadge +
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

  const topStarsBox = $('lms-top-stars');
  if (topStarsBox) {
    const totals = new Map<string, { name: string; stars: number; pres: number }>();
    (appState.attendance || []).forEach((ar) => {
      (ar.present || []).forEach((nm) => {
        const k = normAr(nm);
        if (!k) return;
        const cur = totals.get(k) || { name: nm, stars: 0, pres: 0 };
        cur.pres++;
        totals.set(k, cur);
      });
      Object.entries(ar.merits || {}).forEach(([nm, v]) => {
        const k = normAr(nm);
        if (!k) return;
        const cur = totals.get(k) || { name: nm, stars: 0, pres: 0 };
        cur.stars += Number(v) || 0;
        totals.set(k, cur);
      });
    });
    const rankedStars = Array.from(totals.values())
      .filter((x) => x.stars > 0 || x.pres > 0)
      .sort((a, b) => (b.stars - a.stars) || (b.pres - a.pres))
      .slice(0, 3);
    topStarsBox.innerHTML = '';
    topStarsBox.classList.toggle('hidden', rankedStars.length === 0);
    const sMedals = ['🥇', '🥈', '🥉'];
    rankedStars.forEach((st, idx) => {
      const c = document.createElement('div');
      c.className = 'lms-star-card' + (idx === 0 ? ' star-1' : '');
      c.innerHTML =
        '<div class="lms-star-medal">' + sMedals[idx] + '</div>' +
        '<div class="lms-star-name">' + esc(st.name) + '</div>' +
        '<div class="lms-star-pts">' + st.stars + ' ⭐ • ' + st.pres + ' حضور</div>';
      c.onclick = () => openStudentProfile(st.name);
      topStarsBox.appendChild(c);
    });
  }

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

function renderHomeSectionCore(): void {
  renderHomeNextActionCard();
  renderHomeLiveWidgets();
  renderHomeSmartBrief();
  renderHomeVisualIntelligence();
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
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
  const goalBar = $('home-goal-bar');
  if (goalBar) {
    if (appState.results.length > 0) {
      const target = 85;
      const gap = avg - target;
      const gapBadge = gap >= 0
        ? ('<span class="badge gold-3d-badge">تجاوزت هدف 85% بـ <bdi dir="ltr">+' + gap + '%</bdi> ✓</span>')
        : ('<span class="badge b-accent">متبقي <bdi dir="ltr">' + Math.abs(gap) + '%</bdi> لهدف الامتياز</span>');
      goalBar.innerHTML =
        '<div class="goal-3d-hd"><span>🎯 مؤشر هدف الامتياز الصفي (85%)</span>' + gapBadge + '</div>' +
        '<div class="goal-3d-track"><div class="goal-3d-fill" style="width:' + Math.min(100, avg) + '%;"></div><span class="goal-3d-mark" title="هدف 85%"></span></div>';
      goalBar.classList.remove('hidden');
    } else {
      goalBar.classList.add('hidden');
    }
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
    rec.innerHTML = appState.results.length ? '' : '<div class="empty">لا توجد أوراق طلاب بعد — يمكنك مزامنة السحابة أو إنشاء اختبارك الأول.<div class="empty-act"><button class="btn btn-primary btn-xs" type="button" onclick="App.syncAll(true)">🔄 مزامنة الآن</button><button class="btn btn-outline btn-xs" type="button" onclick="App.goTab(\'exams\')">+ إنشاء اختبار</button></div></div>';
    appState.results.slice(0, 4).forEach((r) => rec.appendChild(buildResultCard(r, true)));
  }
}

function renderAllData(): void {
  const setT = (id: string, v: string) => { const el = $(id); if (el) el.textContent = v; };
  setT('kpi-exams', String(appState.exams.length));
  setT('bank-cnt', String(appState.exams.length));
  setT('qb-cnt', String(appState.qBank.length));
  setT('kpi-subs', String(appState.results.length));
  setT('hdr-live-pill', appState.exams.length + ' اختبار • ' + appState.results.length + ' ورقة • v110.0');
  const dEx = $('dock-cnt-exams');
  if (dEx) { dEx.textContent = String(appState.exams.length); dEx.classList.toggle('hidden', appState.exams.length === 0); }
  const dRs = $('dock-cnt-results');
  if (dRs) { dRs.textContent = String(appState.results.length); dRs.classList.toggle('hidden', appState.results.length === 0); }

  ensureRelationalStudentIds(appState.results, appState.studentProfiles);
  populateResultsExamFilter();

  // Turbo Lazy Rendering: mark all tabs dirty & render ONLY the currently visible screen!
  dirtyTabs.home = true;
  dirtyTabs.results_papers = true;
  dirtyTabs.results_classes = true;
  dirtyTabs.results_lms = true;
  dirtyTabs.results_analytics = true;
  dirtyTabs.exams_bank = true;
  dirtyTabs.exams_qbank = true;
  dirtyTabs.settings_rosters = true;

  flushActiveViewIfDirty();
  emitAppEvent('results', { count: appState.results.length });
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
    const oth = arr.length - mcqs - tfs;
    bpMix.textContent = arr.length ? ('اختيار ' + mcqs + ' • صح/خطأ ' + tfs + (oth ? ' • متنوّع ' + oth : '')) : 'جاهز للبناء';
  }
  $('btn-ex-undo')?.classList.toggle('hidden', !lastDeletedQuestion);

  const contentObj = appState.isMultiLevel
    ? { multiLevel: true, passage: $<HTMLTextAreaElement>('ex-passage')?.value || '', levels: getActiveLevelMeta().map((m) => ({ ...m, questions: appState.draftLevels[m.id] })) }
    : { passage: $<HTMLTextAreaElement>('ex-passage')?.value || '', questions: appState.draftQuestions };
  const sz = JSON.stringify(contentObj).length;
  setT('ex-size-bar', 'الحجم السحابي: ' + sz.toLocaleString('en-US') + ' / 48,000 حرف' + (sz > 44000 ? ' (سيُحفظ تلقائياً كملف Drive JSON!)' : ''));
  syncLevelTabsUI();
  const bloomBar = $('ex-bloom-bar');
  if (bloomBar) {
    bloomBar.classList.toggle('hidden', arr.length === 0);
    if (arr.length > 0) {
      let cRem = 0, cUnd = 0, cApp = 0, cHi = 0;
      arr.forEach((q) => {
        const b = String(q.bloom || '');
        if (/تحليل|تقويم|ابتكار|تركيب|عليا/.test(b)) cHi++;
        else if (/تطبيق/.test(b)) cApp++;
        else if (/فهم|استيعاب/.test(b)) cUnd++;
        else cRem++;
      });
      const pRem = Math.round((cRem / arr.length) * 100);
      const pUnd = Math.round((cUnd / arr.length) * 100);
      const pApp = Math.round((cApp / arr.length) * 100);
      const pHi = Math.max(0, 100 - pRem - pUnd - pApp);
      const bStack = $('ex-bloom-stack');
      if (bStack) {
        bStack.innerHTML =
          (pRem ? '<div class="bloom-seg-rem" style="width:' + pRem + '%;"></div>' : '') +
          (pUnd ? '<div class="bloom-seg-und" style="width:' + pUnd + '%;"></div>' : '') +
          (pApp ? '<div class="bloom-seg-app" style="width:' + pApp + '%;"></div>' : '') +
          (pHi  ? '<div class="bloom-seg-hi" style="width:' + pHi + '%;"></div>' : '');
      }
      const bLeg = $('ex-bloom-legend');
      if (bLeg) {
        bLeg.innerHTML =
          '<span>تذكّر: ' + pRem + '%</span><span>فهم: ' + pUnd + '%</span><span>تطبيق: ' + pApp + '%</span><span>عليا: ' + pHi + '%</span>';
      }
      const bVerd = $('ex-bloom-verdict');
      if (bVerd) {
        const heavyMem = pRem >= 70 && arr.length >= 4;
        bVerd.className = 'badge ' + (heavyMem ? 'b-warn' : 'b-ok');
        bVerd.textContent = heavyMem ? 'يميل للحفظ — يُنصح بتعميق سؤالَين' : 'متوازن تربوياً ✓';
      }
    }
  }
  const auditBar = $('ex-audit-bar');
  if (auditBar) {
    const mcqs = arr.filter((q) => q.type === 'mcq');
    const dist = [0, 0, 0, 0, 0];
    mcqs.forEach((q) => { if (q.correctIndex >= 0 && q.correctIndex < 5) dist[q.correctIndex]++; });
    const srcCtx = ($<HTMLTextAreaElement>('ex-source')?.value || '') + '\n' + ($<HTMLTextAreaElement>('ex-passage')?.value || '');
    const wList = auditQuestionsQuality(arr, appState.isMultiLevel ? appState.activeLevel : undefined, srcCtx);
    const maxOpt = mcqs.reduce((mx, q) => Math.max(mx, q.options.length), 4);
    const distTxt = ['أ', 'ب', 'ج', 'د', 'هـ'].slice(0, maxOpt).map((l, i) => l + ':' + dist[i]).join(' | ');
    const simPairs = findSimilarDraftQuestions(arr);
    const simNote = simPairs.length ? (' • ⚠️ تشابه سؤال #' + (simPairs[0].idxA + 1) + ' و#' + (simPairs[0].idxB + 1) + ' (' + simPairs[0].similarityPct + '%)') : '';
    const l1VocNote = (appState.isMultiLevel && appState.activeLevel === 'L1' && arr.length)
      ? (' • تشكيل L1: ' + computeArabicDiacritizationPct(arr) + '%')
      : '';
    auditBar.className = 'alert ' + ((wList.length || simPairs.length) ? 'alert-warn' : 'alert-ok');
    auditBar.textContent = 'توزيع الإجابات (' + distTxt + ') • ' + (wList.length ? (wList.length + ' تنبيه جودة') : 'الجودة متوازنة ✓') + l1VocNote + simNote;
  }

  const typeChips = $('ex-q-type-chips');
  if (typeChips) {
    typeChips.classList.toggle('hidden', arr.length === 0);
    if (arr.length > 0) {
      const curTf = $<HTMLSelectElement>('ex-q-type-flt')?.value || 'all';
      const cnts: Record<string, number> = {
        all: arr.length,
        mcq: arr.filter((q) => q.type === 'mcq').length,
        tf: arr.filter((q) => q.type === 'tf').length,
        short: arr.filter((q) => q.type === 'short').length,
        order: arr.filter((q) => q.type === 'order').length,
        match: arr.filter((q) => q.type === 'match').length
      };
      const chipDefs: Array<[string, string]> = [
        ['all', 'الكل'], ['mcq', 'اختيار'], ['tf', 'صح/خطأ'], ['short', 'قصير'], ['order', 'ترتيب'], ['match', 'مطابقة']
      ];
      typeChips.innerHTML = '';
      chipDefs.forEach(([k, lbl]) => {
        if (k !== 'all' && cnts[k] === 0) return;
        const cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'chip-btn' + (curTf === k ? ' active' : '');
        cb.textContent = lbl + ' (' + cnts[k] + ')';
        cb.onclick = () => {
          const sel = $<HTMLSelectElement>('ex-q-type-flt');
          if (sel) sel.value = k;
          AppFacade.filterEditorQuestions();
          typeChips.querySelectorAll('.chip-btn').forEach((x) => x.classList.toggle('active', x === cb));
        };
        typeChips.appendChild(cb);
      });
    }
  }
  const wrap = $('ex-q-list'); if (!wrap) return; wrap.innerHTML = '';
  wrap.setAttribute('data-active-lv', appState.isMultiLevel ? appState.activeLevel : 'L2');
  wrap.classList.toggle('ex-compact-mode', examEditorCompact);
  if (!arr.length) { wrap.innerHTML = '<div class="empty">لا توجد أسئلة بعد — ولّد بـ Gemini أو أضف سؤالاً يدوياً.</div>'; return; }

  let dragSrcIdx = -1;
  arr.forEach((q, idx) => {
    const card = document.createElement('div'); card.className = 'q-card'; card.draggable = true; card.setAttribute('data-qtype', q.type); card.setAttribute('data-qtext', normAr(q.text + ' ' + (q.options || []).join(' ')));
    card.addEventListener('dragstart', () => { dragSrcIdx = idx; card.classList.add('q-dragging'); });
    card.addEventListener('dragend', () => { dragSrcIdx = -1; card.classList.remove('q-dragging'); });
    card.addEventListener('dragover', (ev) => { ev.preventDefault(); });
    card.addEventListener('drop', (ev) => {
      ev.preventDefault();
      if (dragSrcIdx < 0 || dragSrcIdx === idx) return;
      const moved = arr.splice(dragSrcIdx, 1)[0];
      if (moved) arr.splice(idx, 0, moved);
      dragSrcIdx = -1;
      renderQuestionsEditor();
      toast('تم إعادة ترتيب السؤال بنجاح ✓', 'ok');
    });
    if (q.sourceQuote) {
      const qp = document.createElement('div'); qp.className = 'quote-pill';
      qp.textContent = 'الدليل من نص الدرس: ' + q.sourceQuote;
      card.appendChild(qp);
    }
    const hd = document.createElement('div'); hd.className = 'card-hd'; hd.style.marginBottom = '8px';
    hd.innerHTML = '<div style="display:flex;align-items:center;gap:6px;"><span class="q-drag-handle" title="اسحب لإعادة الترتيب">⋮⋮</span><span class="badge b-primary">سؤال ' + (idx + 1) + ' • ' + esc(q.bloom) + '</span></div>';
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
      makeBtn('🎯 مشتتات', 'btn-outline btn-xs', () => void runTransformQ(idx, 'stronger_distractors')),
      makeBtn('✓✗ صح/خطأ', 'btn-outline btn-xs', () => void runTransformQ(idx, 'to_tf')),
      makeBtn('📖 تعليل', 'btn-outline btn-xs', () => void runTransformQ(idx, 'add_evidence')),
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
        pushExamUndoSnapshot();
        lastDeletedQuestion = { q: JSON.parse(JSON.stringify(q)), idx, level: appState.isMultiLevel ? appState.activeLevel : null };
        arr.splice(idx, 1); renderQuestionsEditor(); toast('تم حذف السؤال (يمكنك التراجع).');
      })
    );
    hd.appendChild(ops); card.appendChild(hd);
    const cPrev = document.createElement('div');
    cPrev.className = 'q-compact-preview';
    cPrev.textContent = (q.text || '(سؤال بدون نص)').slice(0, 95);
    card.appendChild(cPrev);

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

async function runTransformQ(idx: number, mode: QuestionTransformMode): Promise<void> {
  const arr = activeQRef(), q = arr[idx]; if (!q) return;
  setBusy(true, 'جارٍ تحسين السؤال...');
  try {
    arr[idx] = await transformSingleQuestion(q, mode, ($<HTMLTextAreaElement>('ex-source')?.value) || '');
    renderQuestionsEditor(); toast('تم تحديث السؤال.');
  } catch (err) { toast((err as Error).message); } finally { setBusy(false); }
}

// ================= Award Studio (Single + Podium 3D + Visual Journey) =================
function renderAwardArchStrip(): void {
  const catStrip = $('aw-cat-strip');
  if (catStrip) {
    catStrip.innerHTML = '';
    const isSingle = appState.awardMode === 'single';
    catStrip.classList.toggle('hidden', !isSingle);
    if (isSingle) {
      const cats: Array<{ id: AwardCategoryId; label: string }> = [
        { id: 'all', label: 'الكل (27)' },
        { id: 'royal', label: '👑 ملكي ورسمي' },
        { id: 'heritage', label: '🕌 قرآن وتراث' },
        { id: 'kids', label: '🎈 براعم' },
        { id: 'girly', label: '🌸 بناتي' },
        { id: 'boyish', label: '🛡️ صبياني' },
        { id: 'modern', label: '✨ حديث' }
      ];
      cats.forEach((c) => {
        const cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'chip-btn' + (appState.awardCategory === c.id ? ' active' : '');
        cb.style.fontSize = '0.7rem';
        cb.textContent = c.label;
        cb.onclick = () => { haptic(); appState.awardCategory = c.id; renderAwardArchStrip(); };
        catStrip.appendChild(cb);
      });
    }
  }
  const strip = $('aw-arch-strip'); if (!strip) return; strip.innerHTML = '';
  AWARD_ARCHS.forEach((a) => {
    if (appState.awardMode === 'group' && a.id !== 'podium_honor') return;
    if (appState.awardMode === 'single' && a.id === 'podium_honor') return;
    if (appState.awardMode === 'single' && appState.awardCategory !== 'all' && a.cat !== appState.awardCategory) return;
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'chip-btn' + (appState.awardArch === a.id ? ' active' : ''); b.textContent = a.name;
    b.onclick = () => { haptic(); appState.awardArch = a.id as AwardArchId; renderAwardArchStrip(); renderAwardNow(); };
    strip.appendChild(b);
  });
}


// ==================== v110.0 STAGES 2-6 HELPERS: FOCUS, SCROLL-TOP, SAFE SWIPE, AWARD PICKER, EXAM<->CARDS, VAULT & HEALTH ====================

// ==================== v110.0 50-PHASE ENGINEERING: AWARD STUDIO 100-STANDARDS, PRIVACY, LOCK, START TAB ====================
type StartTabId = 'home' | 'studio' | 'exams' | 'results';

function populateAwardPraiseLibrarySelect(studentName = ''): void {
  const sel = $<HTMLSelectElement>('aw-praise-sel');
  if (!sel) return;
  const fem = isLikelyFemaleArabicName(studentName);
  const prev = sel.value;
  sel.innerHTML = '<option value="">عبارة تربوية ذكية تلقائية (تمدح الجهد وتراعي التذكير والتأنيث)</option>';
  const groups = new Map<string, typeof AWARD_PRAISE_LIBRARY>();
  AWARD_PRAISE_LIBRARY.forEach((item) => {
    const arr = groups.get(item.category) || [];
    arr.push(item);
    groups.set(item.category, arr);
  });
  groups.forEach((items, cat) => {
    const og = document.createElement('optgroup');
    og.label = cat;
    items.forEach((it) => {
      const o = document.createElement('option');
      o.value = fem ? it.female : it.male;
      o.textContent = it.label;
      og.appendChild(o);
    });
    sel.appendChild(og);
  });
  if (prev) sel.value = prev;
}

function toggleAwardEcoPrint(): void {
  appState.awardEcoPrint = Boolean($<HTMLInputElement>('aw-eco-print')?.checked);
  renderAwardNow();
  toast(appState.awardEcoPrint ? '🖨️ وضع توفير الحبر مفعّل (خلفية بيضاء نظيفة للطباعة).' : 'تمت العودة للألوان الكاملة.', 'info');
}

function toggleAwardHideMeta(): void {
  appState.awardHideMeta = Boolean($<HTMLInputElement>('aw-hide-meta')?.checked);
  renderAwardNow();
}

function applyAwardQuickTemplate(kind: 'quran' | 'attendance'): void {
  const ct = $<HTMLInputElement>('aw-custom-title');
  const cs = $<HTMLInputElement>('aw-custom-sub');
  const nt = $<HTMLInputElement>('aw-note');
  const ex = $<HTMLInputElement>('aw-exam-title');
  if (kind === 'quran') {
    appState.awardArch = 'andalus_emerald_gold';
    if (ct) ct.value = 'شهادة إتمام وإتقان حفظ القرآن الكريم';
    if (cs) cs.value = 'تُمنح هذه الشهادة المباركة تقديراً لإتقان الحفظ وحسن التلاوة إلى:';
    if (ex) ex.value = 'حفظ جزء عمّ كاملاً بتقدير ممتاز';
    if (nt) nt.value = 'بارك الله في حفظك المتقن وتلاوتك الطيبة؛ جعلك الله من أهل القرآن وخاصته.';
    if (appState.awardMode === 'single' && appState.awardTarget) {
      (appState.awardTarget as StudentResult).examTitle = ex?.value || 'حفظ جزء عمّ';
    }
  } else {
    appState.awardArch = 'academic_ivory_seal';
    if (ct) ct.value = 'شهادة المواظبة والانضباط المشرّف';
    if (cs) cs.value = 'تُمنح هذه الشهادة تقديراً للالتزام التام وحسن الأدب والمواظبة إلى:';
    if (ex) ex.value = 'مواظبة 100% خلال الشهر الدراسي';
    if (nt) nt.value = 'التزامك بالحضور وحسن أدبك داخل الصف قدوة جميلة لزملائك؛ بارك الله فيك.';
    if (appState.awardMode === 'single' && appState.awardTarget) {
      (appState.awardTarget as StudentResult).examTitle = ex?.value || 'الحضور والمواظبة';
    }
  }
  renderAwardArchStrip();
  renderAwardNow();
  toast('✅ تم تطبيق القالب الجاهز — عدّل أي نص مباشرةً.', 'ok');
}

function runAwardLongNameStressTest(): void {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const stu = appState.awardTarget as StudentResult;
  const longName = 'عبد الرحمن محمّد نور الدّين خالد القُطريب الحسيني';
  stu.studentName = longName;
  const sn = $<HTMLInputElement>('aw-st-name');
  if (sn) sn.value = longName;
  renderAwardNow();
  toast('🧪 تم تطبيق اختبار الإجهاد باسم من 48 حرفاً بالتشكيل — راقب شارة صفر تداخل بالأعلى!', 'info');
}


function openFreeAwardStudio(): void {
  if (appState.awardMode !== 'single' || !appState.awardTarget) {
    toast('افتح بطاقة طالب فردية أولاً لتعديلها في محرك التصميم الحر.', 'info');
    return;
  }
  const ratio = ($<HTMLSelectElement>('aw-ratio')?.value) || '1:1';
  void openInteractiveAwardCanvasStudio(appState.awardTarget as StudentResult, appState.awardArch, ratio);
}

function exportAwardDirectCanvas(): void {
  if (appState.awardMode !== 'single' || !appState.awardTarget) {
    toast('افتح بطاقة طالب فردية أولاً للتصدير المباشر عبر Canvas.', 'info');
    return;
  }
  const ratio = ($<HTMLSelectElement>('aw-ratio')?.value) || '1:1';
  void exportAwardDirectCanvasPng(appState.awardTarget as StudentResult, appState.awardArch, ratio, false);
}

function openBatchPastedAwardsModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '📦 التوليد الجماعي للبطاقات من قائمة أسماء (ZIP)';
  b.innerHTML =
    '<p class="muted" style="font-size:0.78rem;margin-bottom:8px;">الصق أسماء الطلاب (اسم في كل سطر — حتى 35 اسماً). سيُنوّع المحرك العبارات التربوية تلقائياً ويحفظ كل بطاقة باسم ملف نظيف داخل ملف ZIP واحد.</p>' +
    '<div class="field"><label for="batch-aw-exam">اسم الاختبار / المناسبة</label><input id="batch-aw-exam" class="input" type="text" value="' + esc(($<HTMLInputElement>('aw-exam-title')?.value || 'تفوّق ومثابرة').trim()) + '" /></div>' +
    '<div class="field"><label for="batch-aw-names">قائمة الأسماء (اسم في كل سطر)</label><textarea id="batch-aw-names" class="textarea" style="min-height:140px;" placeholder="أحمد خالد علي&#10;مريم سعيد حسن&#10;إبراهيم جمال قطريب"></textarea></div>';
  b.appendChild(makeBtn('🚀 توليد وتنزيل حزمة ZIP الآن', 'btn-gold btn-block btn-sm', async () => {
    const raw = ($<HTMLTextAreaElement>('batch-aw-names')?.value || '').trim();
    const examTitle = ($<HTMLInputElement>('batch-aw-exam')?.value || 'شهادة تكريم').trim();
    const names = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 35);
    if (!names.length) { toast('أدخل اسماً واحداً على الأقل.', 'warn'); return; }
    closeModal('modal-sheet');
    const ratio = ($<HTMLSelectElement>('aw-ratio')?.value) || '1:1';
    setBusy(true, 'جارٍ توليد ' + names.length + ' شهادة بتنوّع تربوي ذكي...');
    try {
      const files: Array<{ name: string; bytes: Uint8Array }> = [];
      await runWithCleanAwardInputs(async () => {
        for (let i = 0; i < names.length; i++) {
          const nm = names[i];
          setBusy(true, 'تصيير شهادة (' + (i + 1) + ' / ' + names.length + '): ' + nm);
          const stu: StudentResult = {
            submissionId: 'BATCH_' + Date.now() + '_' + i,
            examId: 'BATCH',
            examTitle,
            studentName: nm,
            score: 10,
            totalPoints: 10,
            percentage: 100,
            gradeLabel: 'امتياز',
            violations: 0,
            timeSpentSec: 0,
            submittedAt: new Date().toISOString(),
            review: []
          };
          const noteEl = $<HTMLInputElement>('aw-note');
          if (noteEl) noteEl.value = pickDiverseAwardPraise(100, nm, i);
          const o = await captureOpticalCertificate('single', stu, appState.awardArch, ratio, 0, 'image/png', 2);
          files.push({ name: String(i + 1).padStart(2, '0') + '_' + buildCleanAwardFilename(nm, 'png'), bytes: dataUrlToUint8(o.dataUrl) });
          await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 16)));
        }
      });
      const zipBytes = buildZipUint8(files);
      setBusy(false);
      triggerBlobDownload(new Blob([zipBytes as BlobPart], { type: 'application/zip' }), 'Tawhid_Batch_Awards_' + names.length + '.zip');
      toast('✅ تم توليد ' + names.length + ' بطاقة تكريم متنوّعة العبارات داخل ملف ZIP!', 'ok');
    } catch (err) {
      setBusy(false);
      toast('تعذّر التوليد الجماعي: ' + (err as Error).message, 'err');
    }
  }));
  $('modal-sheet')?.classList.remove('hidden');
}

async function openAwardArchiveModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '📜 أرشيف آخر 20 شهادة تكريم صادرة';
  const list = await listIssuedAwardsArchive();
  b.innerHTML = '';
  if (!list.length) {
    b.innerHTML = '<div class="empty">لم تُصدر أي شهادة محفوظة بعد — عند حفظ أو مشاركة أي شهادة ستُؤرشف هنا تلقائياً لإعادة إرسالها في أي وقت.</div>';
  } else {
    list.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'snap-card';
      card.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;';
      card.innerHTML =
        '<div><strong>' + esc(item.studentName) + '</strong>' +
        '<div class="muted" style="font-size:0.72rem;">' + esc(item.examTitle) + ' • <bdi dir="ltr">' + item.percentage + '%</bdi> • <bdi dir="ltr">' + esc(item.serialId) + '</bdi></div></div>';
      card.appendChild(makeBtn('فتح الشهادة', 'btn-primary btn-xs', () => {
        closeModal('modal-sheet');
        openAwardModal({
          submissionId: item.id,
          examId: 'ARCHIVE',
          examTitle: item.examTitle,
          studentName: item.studentName,
          score: item.score,
          totalPoints: item.totalPoints,
          percentage: item.percentage,
          gradeLabel: resolveGradeLabel(item.percentage),
          violations: 0,
          timeSpentSec: 0,
          submittedAt: item.issuedAtIso || new Date().toISOString(),
          review: []
        });
        appState.awardArch = item.arch;
        renderAwardArchStrip();
        renderAwardNow();
      }));
      b.appendChild(card);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

function getStartTabPref(): StartTabId {
  try {
    const v = localStorage.getItem(STORAGE_KEYS.startTab);
    if (v === 'studio' || v === 'exams' || v === 'results') return v;
  } catch (_) {}
  return 'home';
}

function applyStartTabPillsUI(): void {
  const cur = getStartTabPref();
  document.querySelectorAll<HTMLButtonElement>('#set-start-tab-pills .pill-card-btn').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-start-tab') === cur);
  });
}

function setStartTabPref(tab: string): void {
  const safe: StartTabId = tab === 'studio' || tab === 'exams' || tab === 'results' ? tab : 'home';
  try { localStorage.setItem(STORAGE_KEYS.startTab, safe); } catch (_) {}
  applyStartTabPillsUI();
  toast('✅ تم تعيين صفحة البداية المفضّلة بنجاح.', 'ok');
}

function togglePrivacyBlur(): void {
  haptic();
  const on = document.body.classList.toggle('privacy-blur');
  $('btn-privacy-blur')?.classList.toggle('active', on);
  toast(on ? '👁️ تم إخفاء أسماء الطلاب بأمان للتصوير والمشاركة.' : 'تم إظهار أسماء الطلاب.', 'info');
}

function lockAppNow(): void {
  if (!appState.settings.appPinHash) {
    toast('اضبط رمز PIN من الإعدادات ← الصفوف والأمان أولاً.', 'warn');
    return;
  }
  const inp = $<HTMLInputElement>('lock-pin-in');
  if (inp) inp.value = '';
  $('app-lock')?.classList.remove('hidden');
  toast('🔒 تم قفل التطبيق لحماية بياناتك.', 'info');
}

let idleLockTimer: ReturnType<typeof setTimeout> | null = null;
function installIdleAutoLock(): void {
  const bump = () => {
    if (idleLockTimer) clearTimeout(idleLockTimer);
    if (!appState.settings.appPinHash) return;
    idleLockTimer = setTimeout(() => {
      if (appState.settings.appPinHash && $('app-lock')?.classList.contains('hidden')) {
        lockAppNow();
      }
    }, 5 * 60000);
  };
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, bump, { passive: true }));
  bump();
}


function exportPortableSettingsUI(): void {
  void exportPortableSettingsCode();
}

function importPortableSettingsUI(): void {
  void importPortableSettingsCode(() => {
    applyThemeAndHeader();
    populateSettingsForm();
    renderExperienceCenterUI();
    renderAllData();
  });
}

async function exportEncryptedBackupUI(): Promise<void> {
  const pass = await askPrompt({
    title: '🔐 تشفير النسخة الاحتياطية (AES-256-GCM)',
    message: 'أدخل كلمة مرور قوية (4 أحرف على الأقل) — ستحتاجها لاحقاً لفك تشفير الملف:',
    placeholder: 'كلمة مرور التشفير...',
    inputType: 'password',
    okText: 'تشفير وتنزيل'
  });
  if (!pass || !pass.trim()) return;
  try {
    await downloadEncryptedBackupFile(pass.trim());
    logPersonalActivity('تنزيل نسخة احتياطية مشفّرة AES-256-GCM');
  } catch (err) {
    toast('❌ ' + (err as Error).message, 'err');
  }
}

function toggleFocusMode(): void {
  haptic();
  const on = document.body.classList.toggle('focus-mode');
  $('btn-exit-focus')?.classList.toggle('hidden', !on);
  toast(on ? '🎯 تم تفعيل وضع التركيز الصافي.' : 'تمت العودة للعرض العادي.', 'info');
}

function scrollToTopSmooth(): void {
  haptic();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function installSafeMobileNavigation(): void {
  const fab = $('btn-scroll-top');
  if (fab) {
    window.addEventListener('scroll', () => {
      fab.classList.toggle('hidden', window.scrollY < 280);
    }, { passive: true });
  }
  const isInsideHorizontalArea = (el: HTMLElement | null): boolean => {
    if (!el) return true;
    if (document.querySelector('.modal-bg:not(.hidden), .projector-bg:not(.hidden)')) return true;
    if (el.closest('input,textarea,select,canvas,button,[contenteditable="true"],.h-strip,.cs-stage-frame,.artboard-viewport,#page-studio')) return true;
    let cur: HTMLElement | null = el;
    while (cur && cur !== document.body) {
      if (cur.scrollWidth > cur.clientWidth + 4) {
        const ox = window.getComputedStyle(cur).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      cur = cur.parentElement;
    }
    return false;
  };
  let sx = 0, sy = 0, tracking = false;
  const tabSeq = ['home', 'studio', 'exams', 'results'];
  document.addEventListener('touchstart', (ev) => {
    if (ev.touches.length !== 1) { tracking = false; return; }
    if (isInsideHorizontalArea(ev.target as HTMLElement | null)) { tracking = false; return; }
    sx = ev.touches[0].clientX; sy = ev.touches[0].clientY; tracking = true;
  }, { passive: true });
  document.addEventListener('touchmove', (ev) => {
    if (!tracking || ev.touches.length !== 1) { tracking = false; return; }
    if (Math.abs(ev.touches[0].clientY - sy) > 28) tracking = false;
  }, { passive: true });
  document.addEventListener('touchend', (ev) => {
    if (!tracking) return;
    tracking = false;
    if (document.querySelector('.modal-bg:not(.hidden), .projector-bg:not(.hidden)')) return;
    const dx = ev.changedTouches[0].clientX - sx;
    const dy = ev.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 110 || Math.abs(dx) < Math.abs(dy) * 2.2) return;
    const act = document.querySelector('.page.active')?.id?.replace('page-', '') || '';
    const idx = tabSeq.indexOf(act);
    if (idx < 0) return;
    const nx = dx > 0 ? idx + 1 : idx - 1;
    if (nx >= 0 && nx < tabSeq.length) goTab(tabSeq[nx]);
  }, { passive: true });
}

function populateAwardStudentPicker(current: StudentResult): void {
  const sel = $<HTMLSelectElement>('aw-student-pick');
  if (sel) {
    sel.innerHTML = '<option value="__manual__">✍️ إدخال اسم الطالب والدرجة يدوياً</option>';
    const valid = (appState.results || []).filter((x) => x.studentName && String(x.studentName).trim());
    valid.slice(0, 120).forEach((res, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = res.studentName + ' — ' + res.percentage + '% (' + res.score + '/' + res.totalPoints + ')';
      sel.appendChild(o);
    });
    const mIdx = valid.findIndex((x) => x.submissionId && x.submissionId === current.submissionId);
    sel.value = mIdx >= 0 ? String(mIdx) : '__manual__';
  }
  const setV = (id: string, val: string) => { const el = $<HTMLInputElement>(id); if (el) el.value = val; };
  setV('aw-st-name', current.studentName || '');
  setV('aw-exam-title', current.examTitle || '');
  setV('aw-score-val', String(Number.isFinite(Number(current.score)) ? current.score : 10));
  setV('aw-score-max', String(Number(current.totalPoints) > 0 ? current.totalPoints : 10));
  setV('aw-score-pct', String(Math.max(0, Math.min(100, Math.round(Number(current.percentage) || 0)))));
}

function onAwardStudentPick(val: string): void {
  if (val === '__manual__') { $<HTMLInputElement>('aw-st-name')?.focus(); return; }
  const valid = (appState.results || []).filter((x) => x.studentName && String(x.studentName).trim());
  const picked = valid[Number(val)];
  if (!picked) return;
  const copy: StudentResult = { ...picked };
  const nEl = $<HTMLInputElement>('aw-note'); if (nEl) nEl.value = '';
  const tEl = $<HTMLInputElement>('aw-custom-title'); if (tEl) tEl.value = '';
  const sEl = $<HTMLInputElement>('aw-custom-sub'); if (sEl) sEl.value = '';
  appState.awardMode = 'single';
  appState.awardTarget = copy;
  populateAwardStudentPicker(copy);
  const tit = $('aw-title'); if (tit) tit.textContent = 'بطاقة تكريم: ' + copy.studentName;
  renderAwardNow();
}

function stepAwardStudent(delta: number): void {
  const sel = $<HTMLSelectElement>('aw-student-pick');
  if (!sel || sel.options.length <= 1) return;
  const cur = Math.max(0, sel.selectedIndex);
  const nx = cur === 0 ? 1 : Math.max(1, Math.min(sel.options.length - 1, cur + delta));
  sel.selectedIndex = nx;
  onAwardStudentPick(sel.value);
}

function onAwardDataInput(changed: 'name' | 'exam' | 'score' | 'max' | 'pct'): void {
  if (appState.awardMode !== 'single' || !appState.awardTarget) return;
  const r = appState.awardTarget as StudentResult;
  r.studentName = ($<HTMLInputElement>('aw-st-name')?.value || '').trim() || 'الطالب المتميّز';
  r.examTitle = ($<HTMLInputElement>('aw-exam-title')?.value || '').trim() || 'اختبار التميّز';
  const scIn = $<HTMLInputElement>('aw-score-val');
  const mxIn = $<HTMLInputElement>('aw-score-max');
  const pctIn = $<HTMLInputElement>('aw-score-pct');
  if (changed === 'score' || changed === 'max') {
    const sc = Math.max(0, Number(scIn?.value || 0));
    const mx = Math.max(1, Number(mxIn?.value || 10));
    const pct = Math.max(0, Math.min(100, Math.round((sc / mx) * 100)));
    r.score = sc; r.totalPoints = mx; r.percentage = pct; r.gradeLabel = resolveGradeLabel(pct);
    if (pctIn) pctIn.value = String(pct);
  } else if (changed === 'pct') {
    const pct = Math.max(0, Math.min(100, Math.round(Number(pctIn?.value || 0))));
    const mx = Math.max(1, Number(mxIn?.value || 10));
    const sc = Number(((pct / 100) * mx).toFixed(1));
    r.percentage = pct; r.score = sc; r.totalPoints = mx; r.gradeLabel = resolveGradeLabel(pct);
    if (scIn) scIn.value = String(sc);
  }
  const tit = $('aw-title'); if (tit) tit.textContent = 'بطاقة تكريم: ' + r.studentName;
  renderAwardNow();
}

function convertExamToReviewCards(): void {
  const arr = activeQRef();
  if (!arr.length) { toast('أضف أسئلة أولاً ثم حوّلها لبطاقات مراجعة.', 'warn'); return; }
  const title = ($<HTMLInputElement>('ex-title')?.value || 'بطاقات مراجعة').trim();
  const subj = ($<HTMLInputElement>('ex-subject')?.value || 'مراجعة').trim();
  const pairs = arr.map((q) => {
    const ans = q.type === 'short' ? (q.correctAnswer || '')
      : q.type === 'tf' ? (q.correctIndex === 0 ? 'صح' : 'خطأ')
      : q.type === 'order' ? (q.items || []).join(' ← ')
      : q.type === 'match' ? (q.pairs || []).map((p) => p.left + ' ⇄ ' + p.right).join(' • ')
      : String(q.options?.[Number(q.correctIndex) || 0] || '');
    return { q: q.text, a: ans + (q.explanation ? (' — ' + q.explanation) : '') };
  });
  goTab('studio');
  loadReviewDeckFromQuestions(title, subj, pairs);
}

function convertCardsToExam(): void {
  const dk = getActiveCardDeck();
  const qs = (dk.slides || []).flatMap((sl) =>
    (sl.items || []).map((it, idx) => normalizeQuestion({
      type: 'short',
      text: String(it.title || sl.heading).replace(/\*/g, ''),
      correctAnswer: String(it.text || sl.takeaway || '').replace(/\*/g, ''),
      explanation: String(sl.takeaway || '').replace(/\*/g, ''),
      points: 1
    }, idx, 'CRD'))
  ).filter((q) => q.text.trim().length > 2);
  if (!qs.length) { toast('أضف نقاطاً في البطاقة أولاً لتحويلها إلى اختبار.', 'warn'); return; }
  appState.isMultiLevel = false;
  appState.draftQuestions = qs.slice(0, 20);
  const et = $<HTMLInputElement>('ex-title'); if (et) et.value = dk.title || 'اختبار من البطاقات';
  const es = $<HTMLInputElement>('ex-subject'); if (es) es.value = dk.subject || 'عام';
  goTab('exams');
  AppFacade.setExamsView('create');
  AppFacade.setExamStep(2);
  renderQuestionsEditor();
  toast('✅ تم تحويل البطاقات إلى ' + appState.draftQuestions.length + ' سؤال جاهز للنشر!', 'ok');
}

async function openBackupHistoryModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🕒 خزنة نقاط الأمان المحلية (5 نقاط)';
  const snaps = await listLocalBackupSnapshots();
  b.innerHTML = '';
  const top = document.createElement('div');
  top.className = 'btn-row'; top.style.marginBottom = '10px';
  top.appendChild(makeBtn('+ حفظ نقطة أمان الآن', 'btn-primary btn-xs', async () => {
    await saveLocalBackupSnapshot('نقطة أمان يدوية');
    toast('✅ تم حفظ نقطة أمان جديدة في IndexedDB.', 'ok');
    void openBackupHistoryModal();
  }));
  b.appendChild(top);
  if (!snaps.length) {
    b.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: 'لا توجد نقاط أمان محفوظة بعد — اضغط «+ حفظ نقطة أمان الآن».' }));
  } else {
    snaps.forEach((sn) => {
      const card = document.createElement('div'); card.className = 'snap-card';
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;"><strong>' + esc(sn.reason) + '</strong><span class="badge b-ok">' + new Date(sn.createdAt).toLocaleString('ar-SY') + '</span></div>' +
        '<div class="muted" style="font-size:0.73rem;margin-bottom:8px;">اختبارات: ' + sn.counts.exams + ' • نتائج: ' + sn.counts.results + ' • صفوف: ' + sn.counts.rosters + '</div>';
      const br = document.createElement('div'); br.className = 'btn-row';
      br.append(
        makeBtn('↩ استعادة آمنة', 'btn-gold btn-xs', async () => {
          const ok = await askConfirmAsync('استعادة نقطة الأمان؟', 'سيتم حفظ نسخة أمان لحالتك الحالية أولاً قبل استعادة «' + sn.reason + '».', 'استعادة');
          if (!ok) return;
          await saveLocalBackupSnapshot('أمان تلقائي قبل الاستعادة');
          await applyValidatedBackupRestore(sn.payload as unknown as Record<string, unknown>);
          applyThemeAndHeader(); populateSettingsForm(); renderAllData();
          closeModal('modal-sheet');
          toast('✅ تمت الاستعادة بأمان!', 'ok');
        }),
        makeBtn('💾 تنزيل JSON', 'btn-outline btn-xs', () => downloadVerifiedBackupFile(sn.payload))
      );
      card.appendChild(br);
      b.appendChild(card);
    });
  }
  const trashed = await listDeletedExamsTrash();
  const trHd = document.createElement('div');
  trHd.style.cssText = 'font-weight:900;font-size:0.8rem;margin:12px 0 6px;';
  trHd.textContent = '🗑️ سلة المحذوفات القابلة للاستعادة (' + trashed.length + '):';
  b.appendChild(trHd);
  if (!trashed.length) {
    b.appendChild(Object.assign(document.createElement('div'), { className: 'muted', style: 'font-size:0.74rem;', textContent: 'لا توجد اختبارات محذوفة حالياً.' }));
  } else {
    trashed.forEach((tr) => {
      const card = document.createElement('div'); card.className = 'snap-card';
      card.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;';
      card.innerHTML = '<div><strong>' + esc(tr.exam.title) + '</strong><div class="muted" style="font-size:0.71rem;">نتائج مرافقة: ' + tr.relatedResults.length + '</div></div>';
      card.appendChild(makeBtn('↩ استعادة', 'btn-success btn-xs', async () => {
        const rest = await restoreDeletedExamFromTrash(tr.id);
        if (rest) {
          renderAllData();
          logPersonalActivity('استعادة اختبار من سلة المحذوفات: ' + rest.exam.title);
          toast('✅ تمت استعادة «' + rest.exam.title + '» محلياً!', 'ok');
          void openBackupHistoryModal();
        }
      }));
      b.appendChild(card);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

async function openDataIntegrityModal(): Promise<void> {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🩺 فحص سلامة البيانات والتشخيص الذاتي';
  b.innerHTML = '<div class="muted">جارٍ تشغيل الفحص الشامل والاختبار الذاتي المعزول للخزنة...</div>';
  $('modal-sheet')?.classList.remove('hidden');
  const rep = await runDataIntegrityHealthAudit();
  const rows: Array<[string, string]> = [
    ['الحالة العامة', rep.healthy ? 'سليمة ومتّسقة ✓' : 'توجد ملاحظات للمراجعة'],
    ['اختبار خزنة النسخ الذاتي (معزول)', rep.backupSelfTestOk ? 'اجتاز ✓ (بصمة + عزل أسرار)' : 'يحتاج مراجعة'],
    ['الاختبارات المحفوظة', rep.examsCount + ' (مكررات: ' + rep.duplicateExamIds + ')'],
    ['نتائج الطلاب', rep.resultsCount + ' (مكررات: ' + rep.duplicateSubmissionIds + ' • غير قياسية: ' + rep.invalidScoresCount + ')'],
    ['العمليات المعلّقة / الحجر (DLQ)', rep.pendingSyncMutations + ' معلّقة • ' + rep.dlqCount + ' في الحجر الآمن'],
    ['نقاط الأمان المحلية', rep.localSnapshotsCount + ' نقطة محفوظة'],
    ['أخطاء الجلسة (منقّحة بلا أسرار)', String(rep.recentErrorsCount)],
    ['آخر مزامنة سحابية', getLastSyncIso() ? new Date(getLastSyncIso()).toLocaleString('ar-SY') : 'لم تتم مزامنة بعد'],
    ['سلامة العلاقات (طالب ← محاولة ← اختبار)', (() => { const rel = auditRelationalIntegrity(appState.exams, appState.results, appState.studentProfiles); return rel.integrityPct + '% (' + rel.linkedResultsCount + '/' + rel.totalResults + ' مرتبط • ' + rel.orphanExamResults + ' يتيم)'; })()],
    ['سرعة إقلاع المنظومة (Boot)', (bootDurationMs ? (bootDurationMs + ' ms ✓') : 'قيد القياس')],
    ['معيار دقة البحث العربي الهجين', runLocalSearchBenchmark().labelAr],
    ['حركة الشبكة والـ Latency', getCloudTelemetrySummary().labelAr],
    ['الضوابط الشرعية وأصول الدين', 'مُفعّلة 100% ✓ (ميثاق التوحيد • صفر ذوات أرواح • صامت شرعياً)'],
        ['التخزين المحلي', rep.storageSummary]
  ];
  const actHtml = sessionActivityLog.length
    ? '<div style="font-weight:900;font-size:0.78rem;margin:10px 0 6px;">📋 سجل نشاط الجلسة:</div>' +
      sessionActivityLog.slice(0, 6).map((a) => '<div class="activity-row"><span>' + esc(a.msg) + '</span><span class="muted">' + esc(a.ts) + '</span></div>').join('')
    : '';
  b.innerHTML =
    '<div class="alert ' + (rep.healthy ? 'alert-ok' : 'alert-warn') + '" style="margin-bottom:10px;">' + rep.notes.map((n) => '• ' + esc(n)).join('<br/>') + '</div>' +
    rows.map(([k, v]) => '<div class="snap-card" style="display:flex;justify-content:space-between;gap:8px;"><span class="muted" style="font-size:0.76rem;font-weight:800;">' + esc(k) + '</span><strong style="font-size:0.78rem;">' + esc(v) + '</strong></div>').join('') +
    actHtml;

  const actBar = document.createElement('div');
  actBar.className = 'btn-row';
  actBar.style.marginTop = '10px';
  actBar.appendChild(makeBtn('📋 نسخ التقرير المنقّح', 'btn-outline btn-xs', () => {
    void copyText(formatErrorReportText('110.0'), '✅ تم نسخ التقرير التشخيصي المنقّح (خالٍ من المفاتيح).');
  }));
  actBar.appendChild(makeBtn('📄 تصدير سجل الأخطاء TXT', 'btn-outline btn-xs', () => {
    triggerBlobDownload(buildRedactedErrorLogBlob('83.0'), 'Tawhid_Diagnostics_v83_' + Date.now() + '.txt');
    toast('✅ تم تصدير سجل الأخطاء المنقّح كملف TXT.', 'ok');
  }));
  if (rep.duplicateExamIds > 0 || rep.duplicateSubmissionIds > 0) {
    actBar.appendChild(makeBtn('🧹 إزالة التكرارات بأمان', 'btn-gold btn-xs', async () => {
      const res = await safeDeduplicateLocalRecords();
      renderAllData();
      logPersonalActivity('تنظيف تكرارات آمن (' + res.removedExams + '/' + res.removedResults + ')');
      toast('✅ تم تنظيف ' + (res.removedExams + res.removedResults) + ' سجل مكرر (مع نقطة أمان).', 'ok');
      void openDataIntegrityModal();
    }));
  }
  if (rep.dlqCount > 0) {
    actBar.appendChild(makeBtn('🔄 إعادة محاولة الحجر (' + rep.dlqCount + ')', 'btn-primary btn-xs', async () => {
      const ok = await retryDeadLetterMutations();
      toast('تمت إعادة محاولة العمليات المتعثرة (نجح: ' + ok + ').', ok > 0 ? 'ok' : 'warn');
      void openDataIntegrityModal();
    }));
    actBar.appendChild(makeBtn('مسح الحجر', 'btn-danger btn-xs', async () => {
      const ok = await askConfirmAsync('مسح عمليات الحجر المتعثرة', 'هل تريد مسح العمليات المتعثرة في الحجر المحلي نهائياً؟', 'مسح');
      if (ok) { await clearDeadLetterMutations(); void openDataIntegrityModal(); }
    }));
  }
  b.appendChild(actBar);
}


// ==================== v110.0 NEON TITAN v4.0 EXPERIENCE CENTER UI CONTROLLERS ====================
function renderExperienceCenterUI(): void {
  const cfg = getExperienceSettings();
  const setC = (id: string, v: boolean) => { const el = $<HTMLInputElement>(id); if (el) el.checked = v; };
  const setV = (id: string, v: string) => { const el = $<HTMLInputElement | HTMLSelectElement>(id); if (el && document.activeElement !== el) el.value = v; };

  setC('exp-aud-en', cfg.audioEnabled);
  setV('exp-aud-pack', cfg.audioPack);
  setV('exp-aud-vol', String(cfg.audioVolume));
  const vl = $('exp-aud-vol-lbl'); if (vl) vl.textContent = Math.round(cfg.audioVolume * 100) + '%';
  setC('exp-ac-nav', cfg.audioCats.nav);
  setC('exp-ac-click', cfg.audioCats.click);
  setC('exp-ac-success', cfg.audioCats.success);
  setC('exp-ac-warn', cfg.audioCats.warn);
  setC('exp-ac-error', cfg.audioCats.error);
  setC('exp-ac-notif', cfg.audioCats.notif);
  const caLbl = $('exp-custom-audio-lbl');
  if (caLbl) caLbl.textContent = cfg.customAudioName ? ('🔊 المخصّصة: ' + cfg.customAudioName) : 'الافتراضي: المولّد الصوتي المحلي';

  setC('exp-ntf-en', cfg.notifEnabled);
  setC('exp-ntf-ban', cfg.notifBannerEnabled);
  setC('exp-qh-en', Boolean(cfg.quietHoursEnabled));
  setV('exp-qh-start', String(cfg.quietStartHour ?? 22));
  setV('exp-qh-end', String(cfg.quietEndHour ?? 7));
  const ns = $('exp-ntf-status'); if (ns) ns.textContent = getSystemNotificationStatus().labelAr;
  const ic = $('exp-inbox-cnt'); if (ic) ic.textContent = String(listNotificationInbox().length);

  setC('exp-vib-en', cfg.vibEnabled);
  setC('exp-vib-int', cfg.vibInteractions);
  setC('exp-vib-ntf', cfg.vibNotifications);
  setV('exp-vib-pat', cfg.vibPattern);
  setV('exp-vib-custom', cfg.vibCustomPattern);
  setV('exp-vib-amp', String(cfg.vibIntensity || 180));
  const ampLbl = $('exp-vib-amp-lbl'); if (ampLbl) ampLbl.textContent = Math.round(((cfg.vibIntensity || 180) / 255) * 100) + '%';
  const vibCaps = getVibrationCapabilities();
  const vc = $('exp-vib-cap'); if (vc) vc.textContent = vibCaps.summaryAr;
  const ampWrap = $('exp-vib-amp-wrap');
  if (ampWrap) ampWrap.style.opacity = vibCaps.supportsAmplitude ? '1' : '0.65';

  setC('exp-wid-en', cfg.widgetsEnabled);
  setV('exp-wid-style', cfg.widgetStyle);
  setV('exp-wid-rad', String(cfg.widgetRadiusPx));

  setV('exp-depth-3d', String(cfg.depth3d));
  setV('exp-surf-style', cfg.surfaceStyle || 'modern');
  setV('exp-rad-px', String(cfg.radiusPx));
  renderPerCategoryNotifMatrix(() => renderHardwareDiagnosticsPanel());
  renderHardwareDiagnosticsPanel();
  setV('exp-mot-style', cfg.motionStyle);
  setV('exp-mot-speed', cfg.motionSpeed);
  setC('exp-red-mot', cfg.reducedMotion);
  setC('exp-lite-perf', Boolean(cfg.litePerfMode));
  setC('exp-col-en', cfg.customColorsEnabled);
  setV('exp-col-pri', cfg.colPrimary);
  setV('exp-col-acc', cfg.colAccent);
  setV('exp-col-bg', cfg.colBg);
  setV('exp-col-surf', cfg.colSurface);

  // Contrast check warning for custom colors
  const cw = $('exp-contrast-warn');
  if (cw) {
    if (cfg.customColorsEnabled) {
      const ratio = computeHexContrast(cfg.colPrimary, cfg.colSurface);
      if (ratio < 4.5) {
        cw.textContent = '⚠️ تنبيه تباين (' + ratio + ':1) — اللون الرئيسي قريب من لون البطاقات، يُنصح بتباين >= 4.5:1.';
        cw.classList.remove('hidden');
      } else {
        cw.classList.add('hidden');
      }
    } else {
      cw.classList.add('hidden');
    }
  }

  // Render Widget Order & Visibility Controls
  const wo = $('exp-wid-order');
  if (wo) {
    const names: Record<WidgetSlotId, string> = {
      pulse_kpi: '📊 الإحصاء السريع',
      quick_actions: '⚡ الوصول الفوري',
      top_students: '🏆 متصدّر الصف',
      reminders_card: '🔔 التذكيرات'
    };
    wo.innerHTML = '';
    cfg.widgetOrder.forEach((slot) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 10px;margin-bottom:5px;';
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:0.76rem;font-weight:800;';
      const chk = document.createElement('input');
      chk.type = 'checkbox'; chk.checked = Boolean(cfg.widgetVisible[slot]);
      chk.onchange = () => void updateExperienceConfig({ widgetVisible: { ...cfg.widgetVisible, [slot]: chk.checked } }).then(() => renderExperienceCenterUI());
      lbl.append(chk, document.createTextNode(names[slot]));
      const grp = document.createElement('div');
      grp.style.cssText = 'display:flex;gap:4px;';
      grp.append(
        makeBtn('↑', 'btn-outline btn-xs', () => void moveWidgetOrder(slot, -1).then(() => renderExperienceCenterUI())),
        makeBtn('↓', 'btn-outline btn-xs', () => void moveWidgetOrder(slot, 1).then(() => renderExperienceCenterUI()))
      );
      row.append(lbl, grp);
      wo.appendChild(row);
    });
  }

  // Render 20 Launcher Icons Gallery (memoized once — zero <img> thrashing on slider drags!)
  const ig = $('exp-icon-gallery');
  if (ig) {
    if (ig.dataset.built !== '1') {
      ig.innerHTML = '';
      const frag = document.createDocumentFragment();
      LAUNCHER_ICON_GALLERY.forEach((ic) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.iconId = ic.id;
        b.className = 'icon-gal-btn';
        b.innerHTML = '<img src="' + ic.path + '" alt="' + esc(ic.name) + '" loading="lazy"/><span>' + esc(ic.name) + '</span>';
        b.onclick = () => void selectAppIconUI(ic.id);
        frag.appendChild(b);
      });
      ig.appendChild(frag);
      ig.dataset.built = '1';
    }
    ig.querySelectorAll<HTMLButtonElement>('.icon-gal-btn').forEach((b) => {
      b.classList.toggle('active', !cfg.customIconDataUrl && cfg.activeLauncherIconId === b.dataset.iconId);
    });
  }

  // Render Active Reminders
  const rl = $('exp-rem-list');
  if (rl) {
    const list = listActiveReminders();
    rl.innerHTML = '';
    list.forEach((rem) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 10px;margin-bottom:4px;font-size:0.74rem;';
      row.innerHTML = '<span>⏰ ' + esc(rem.title) + '</span>';
      row.appendChild(makeBtn('إلغاء', 'btn-danger btn-xs', () => void cancelQuickReminder(rem.id).then(() => { renderExperienceCenterUI(); renderHomeLiveWidgets(); })));
      rl.appendChild(row);
    });
  }

  // Render Saved Custom Theme Presets CRUD
  const pl = $('exp-presets-list');
  if (pl) {
    const presets = listCustomThemePresets();
    pl.innerHTML = '';
    presets.forEach((pr) => {
      const row = document.createElement('div');
      row.className = 'snap-card';
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:7px 10px;margin-bottom:5px;';
      row.innerHTML = '<strong style="font-size:0.76rem;">🎨 ' + esc(pr.name) + '</strong>';
      const br = document.createElement('div'); br.className = 'btn-row';
      br.append(
        makeBtn('تطبيق', 'btn-primary btn-xs', () => void applyCustomThemePreset(pr.id).then(() => { renderExperienceCenterUI(); toast('✅ تم تطبيق السمة: ' + pr.name, 'ok'); })),
        makeBtn('⧉', 'btn-outline btn-xs', () => void duplicateCustomThemePreset(pr.id).then(() => renderExperienceCenterUI())),
        makeBtn('✏️', 'btn-outline btn-xs', async () => {
          const nn = await askPrompt({ title: 'إعادة تسمية السمة', message: 'أدخل الاسم الجديد:', defaultValue: pr.name, okText: 'حفظ' });
          if (nn && nn.trim()) { await renameCustomThemePreset(pr.id, nn); renderExperienceCenterUI(); }
        }),
        makeBtn('🗑️', 'btn-danger btn-xs', async () => {
          const ok = await askConfirmAsync('حذف السمة المخصّصة', 'هل تريد حذف «' + pr.name + '»؟', 'حذف');
          if (ok) { await deleteCustomThemePreset(pr.id); renderExperienceCenterUI(); }
        })
      );
      row.appendChild(br);
      pl.appendChild(row);
    });
  }
}

function onExpControlChange(): void {
  const gc = (id: string) => Boolean($<HTMLInputElement>(id)?.checked);
  const gv = (id: string) => $<HTMLInputElement | HTMLSelectElement>(id)?.value || '';
  const cur = getExperienceSettings();
  void updateExperienceConfig({
    audioEnabled: gc('exp-aud-en'),
    audioPack: (gv('exp-aud-pack') || cur.audioPack) as SoundTonePackId,
    audioVolume: Math.max(0.05, Math.min(1, Number(gv('exp-aud-vol')) || 0.45)),
    audioCats: {
      ...cur.audioCats,
      nav: gc('exp-ac-nav'),
      click: gc('exp-ac-click'),
      success: gc('exp-ac-success'),
      warn: gc('exp-ac-warn'),
      error: gc('exp-ac-error'),
      notif: gc('exp-ac-notif')
    },
    notifEnabled: gc('exp-ntf-en'),
    notifBannerEnabled: gc('exp-ntf-ban'),
    quietHoursEnabled: gc('exp-qh-en'),
    quietStartHour: Math.max(0, Math.min(23, Number(gv('exp-qh-start')) || 22)),
    quietEndHour: Math.max(0, Math.min(23, Number(gv('exp-qh-end')) || 7)),
    vibEnabled: gc('exp-vib-en'),
    vibInteractions: gc('exp-vib-int'),
    vibNotifications: gc('exp-vib-ntf'),
    vibPattern: (gv('exp-vib-pat') || cur.vibPattern) as VibrationPatternId,
    vibCustomPattern: gv('exp-vib-custom') || '35,55,35',
    vibIntensity: Math.max(40, Math.min(255, Number(gv('exp-vib-amp')) || 180)),
    widgetsEnabled: gc('exp-wid-en'),
    widgetStyle: (gv('exp-wid-style') || cur.widgetStyle) as WidgetStyleId,
    widgetRadiusPx: Math.max(8, Math.min(28, Number(gv('exp-wid-rad')) || 18)),
    depth3d: Math.max(0, Math.min(3, Number(gv('exp-depth-3d')) || 0)) as 0 | 1 | 2 | 3,
    surfaceStyle: (gv('exp-surf-style') || cur.surfaceStyle || 'modern') as SurfaceStyleId,
    radiusPx: Math.max(8, Math.min(26, Number(gv('exp-rad-px')) || 16)),
    motionStyle: (gv('exp-mot-style') || 'slide') as MotionStyleId,
    motionSpeed: (gv('exp-mot-speed') || 'normal') as MotionSpeedId,
    reducedMotion: gc('exp-red-mot'),
    litePerfMode: gc('exp-lite-perf'),
    customColorsEnabled: gc('exp-col-en'),
    colPrimary: gv('exp-col-pri') || cur.colPrimary,
    colAccent: gv('exp-col-acc') || cur.colAccent,
    colBg: gv('exp-col-bg') || cur.colBg,
    colSurface: gv('exp-col-surf') || cur.colSurface
  }).then(() => renderExperienceCenterUI());
}

function testExperienceSound(): void {
  const ok = playAppSound('success', true);
  toast(ok ? '🔊 تم تشغيل نغمة الاختبار بنجاح!' : '⚠️ المتصفح يمنع الصوت قبل التفاعل أو الجهاز صامت.', ok ? 'ok' : 'warn');
}

function testExperienceVibration(): void {
  const ok = triggerHapticPattern(undefined, 'interactions', true);
  toast(ok ? '📳 تم تشغيل نمط الاهتزاز المحدد!' : 'ℹ️ محرك الاهتزاز غير متاح في هذا المتصفح (يعمل على هاتف Android).', ok ? 'ok' : 'info');
}

function previewExperienceNotification(): void {
  dispatchSmartNotification({
    category: 'system_alerts',
    title: '✨ معاينة الإشعار الذكي — NEON TITAN v4.0',
    body: 'اضغط على الإشعار للانتقال مباشرةً إلى صفحة النتائج.',
    targetTab: 'results',
    forcePreview: true
  });
  renderExperienceCenterUI();
}

function openOsNotifSettingsUI(): void {
  const ok = openNativeNotificationSettings();
  if (!ok) toast('ℹ️ إعدادات القنوات الأصلية متاحة داخل تطبيق Android APK على الهاتف.', 'info');
}

async function requestNotifPermissionUI(): Promise<void> {
  const res = await requestSystemNotificationPermission();
  renderExperienceCenterUI();
  toast(res === 'granted' ? '✅ تم منح إذن الإشعارات بنجاح!' : 'ℹ️ حالة إذن النظام: ' + res, res === 'granted' ? 'ok' : 'info');
}

function openNotifInboxModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  const list = listNotificationInbox();
  t.textContent = '📥 صندوق الإشعارات (' + list.length + ')';
  b.innerHTML = '';
  if (list.length) {
    const clrRow = document.createElement('div'); clrRow.className = 'btn-row'; clrRow.style.marginBottom = '8px';
    clrRow.appendChild(makeBtn('مسح الصندوق', 'btn-danger btn-xs', () => void clearNotificationInbox().then(() => { renderExperienceCenterUI(); openNotifInboxModal(); })));
    b.appendChild(clrRow);
  }
  if (!list.length) {
    b.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: 'صندوق الإشعارات فارغ حالياً.' }));
  } else {
    list.forEach((it) => {
      const card = document.createElement('div'); card.className = 'snap-card'; card.style.cursor = 'pointer';
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;gap:6px;"><strong>' + esc(it.title) + '</strong><span class="muted" style="font-size:0.7rem;">' + new Date(it.ts).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' }) + '</span></div>' +
        '<div class="muted" style="font-size:0.74rem;margin-top:3px;">' + esc(it.body) + '</div>';
      card.onclick = () => { closeModal('modal-sheet'); goTab(it.targetTab); };
      b.appendChild(card);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

async function scheduleAppReminder(): Promise<void> {
  const title = ($<HTMLInputElement>('exp-rem-title')?.value || '').trim() || 'مراجعة اختبارات اليوم';
  const mins = Number($<HTMLSelectElement>('exp-rem-mins')?.value || 15);
  await scheduleQuickReminder(title, mins, 'exams');
  const inp = $<HTMLInputElement>('exp-rem-title'); if (inp) inp.value = '';
  renderExperienceCenterUI();
  renderHomeLiveWidgets();
  toast('✅ تم جدولة التذكير بعد ' + mins + ' دقيقة!', 'ok');
}

async function onUploadCustomAudio(input: HTMLInputElement): Promise<void> {
  const f = input.files?.[0]; input.value = ''; if (!f) return;
  try {
    const nm = await importCustomAlertAudioFile(f);
    renderExperienceCenterUI();
    toast('✅ تم حفظ النغمة المخصّصة: ' + nm, 'ok');
  } catch (err) {
    toast('❌ ' + (err as Error).message, 'err');
  }
}

async function clearCustomAudio(): Promise<void> {
  await clearCustomAlertAudio();
  renderExperienceCenterUI();
  toast('تمت استعادة المولّد الصوتي الافتراضي.', 'info');
}

async function selectAppIconUI(iconId: string): Promise<void> {
  const res = await selectAppLauncherIcon(iconId);
  renderExperienceCenterUI();
  toast(res.nativeSwitched
    ? '✅ تم تبديل الأيقونة داخل التطبيق وفي Launcher إلى: ' + res.label
    : '✅ تم اعتماد الأيقونة «' + res.label + '» داخل التطبيق (والأيقونة الذهبية 3D مدمجة في الـ APK الخارجي).', 'ok');
}

async function onUploadCustomAppIcon(input: HTMLInputElement): Promise<void> {
  const f = input.files?.[0]; input.value = ''; if (!f) return;
  try {
    await importCustomAppIconFile(f);
    renderExperienceCenterUI();
    toast('✅ تم استيراد وتفعيل أيقونتك الخاصة بنجاح!', 'ok');
  } catch (err) {
    toast('❌ ' + (err as Error).message, 'err');
  }
}

async function saveCustomThemeUI(): Promise<void> {
  const nm = await askPrompt({ title: 'حفظ السمة المخصّصة', message: 'أدخل اسماً للسمة الجديدة:', defaultValue: 'سمتي الذهبية 3D', okText: 'حفظ السمة' });
  if (!nm || !nm.trim()) return;
  await saveCustomThemePreset(nm);
  renderExperienceCenterUI();
  toast('✅ تم حفظ السمة المخصّصة في IndexedDB!', 'ok');
}

function exportExperienceJsonUI(): void {
  exportExperienceSettingsJson();
}

async function importExperienceJsonUI(input: HTMLInputElement): Promise<void> {
  const f = input.files?.[0]; input.value = ''; if (!f) return;
  try {
    await importExperienceSettingsJson(await f.text());
    renderExperienceCenterUI();
    toast('✅ تم استيراد إعدادات التجربة والسمات بنجاح!', 'ok');
  } catch (err) {
    toast('❌ ' + (err as Error).message, 'err');
  }
}

async function resetExperienceUI(): Promise<void> {
  const ok = await askConfirmAsync('استعادة افتراضيات الصوت والتجربة 3D', 'هل تريد إعادة الصوت والإشعارات والاهتزاز والودجات والألوان 3D للإعدادات الافتراضية؟', 'استعادة');
  if (!ok) return;
  await resetExperienceDefaults();
  renderExperienceCenterUI();
  toast('✅ تمت استعادة إعدادات التجربة الافتراضية.', 'ok');
}


// ==================== v110.0 ULTIMATE PERSONAL OPTIMIZATIONS: CLEAN BATCH AWARDS, SMART DAILY BRIEF & QUICK CLEAR ====================
async function runWithCleanAwardInputs<T>(fn: () => Promise<T>): Promise<T> {
  const ids = ['aw-note', 'aw-custom-title', 'aw-custom-sub'];
  const saved: Record<string, string> = {};
  ids.forEach((id) => {
    const el = $<HTMLInputElement>(id);
    if (el) { saved[id] = el.value; el.value = ''; }
  });
  try {
    return await fn();
  } finally {
    ids.forEach((id) => {
      const el = $<HTMLInputElement>(id);
      if (el && id in saved) el.value = saved[id];
    });
  }
}

const sessionActivityLog: Array<{ ts: string; msg: string }> = [];
function logPersonalActivity(msg: string): void {
  sessionActivityLog.unshift({ ts: new Date().toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' }), msg: String(msg || '').slice(0, 90) });
  if (sessionActivityLog.length > 20) sessionActivityLog.length = 20;
}

function renderHomeSmartBrief(): void {
  const box = $('home-smart-brief');
  if (!box) return;
  const pendingSync = (appState.offlineQueue || []).length;
  const passMark = Number(appState.settings.defaultPassMark || 60);
  const lowCount = (appState.results || []).filter((r) => (Number(r.percentage) || 0) < passMark).length;
  const topCount = (appState.results || []).filter((r) => (Number(r.percentage) || 0) >= 85).length;

  let msg = '';
  let btnTxt = '';
  let onAct: (() => void) | null = null;

  if (pendingSync > 0) {
    msg = 'لديك ' + pendingSync + ' عملية محلية بانتظار المزامنة السحابية.';
    btnTxt = 'مزامنة الآن';
    onAct = () => void AppFacade.syncAll(true);
  } else if (lowCount > 0) {
    msg = 'تنبيه متابعة: ' + lowCount + ' ورقة تحت ' + passMark + '% تحتاج مراجعة وتشجيعاً (' + topCount + ' متفوّق).';
    btnTxt = 'عرض للمتابعة';
    onAct = () => { const g = $<HTMLSelectElement>('res-grade-sel'); if (g) g.value = 'low'; goTab('results'); AppFacade.setResultsView('papers'); renderResults(); };
  } else {
    box.classList.add('hidden');
    return;
  }

  box.innerHTML = '<span>' + esc(msg) + '</span>';
  if (onAct) {
    box.appendChild(makeBtn(btnTxt, 'btn-primary btn-xs', onAct));
  }
  box.classList.toggle('hidden', !dashPrefs.brief);
}

function clearSettingsSearch(): void {
  const inp = $<HTMLInputElement>('set-search-in');
  if (inp) inp.value = '';
  AppFacade.filterSettingsCards('');
  inp?.focus();
}


// ==================== v110.0 LEVEL 3 CONTROLLERS: GROUNDED WEB RESEARCH, CUSTOMIZABLE DASHBOARD & 3-MODE BACKUP ====================
const DASH_PREFS_KEY = 'tawhid_dash_prefs_v1';
type DashSectionKey = 'brief' | 'bento' | 'widgets' | 'pulse' | 'recent';
let dashPrefs: Record<DashSectionKey, boolean> = { brief: true, bento: true, widgets: true, pulse: true, recent: true };

async function initDashboardPrefs(): Promise<void> {
  try {
    const rec = await idbGet<{ key: string; prefs?: Partial<Record<DashSectionKey, boolean>> }>('kv', DASH_PREFS_KEY);
    if (rec?.prefs) dashPrefs = { ...dashPrefs, ...rec.prefs };
  } catch (_) {}
  applyDashboardPrefsUI();
  const f = await getAutoBackupFreq();
  const sel = $<HTMLSelectElement>('set-auto-bk-freq');
  if (sel) sel.value = f;
}

function applyDashboardPrefsUI(): void {
  const map: Record<DashSectionKey, string> = {
    brief: 'home-smart-brief',
    bento: 'home-bento-card',
    widgets: 'home-widgets-rack',
    pulse: 'home-pulse-card',
    recent: 'home-recent-card'
  };
  (Object.keys(map) as DashSectionKey[]).forEach((k) => {
    const el = $(map[k]);
    if (!el) return;
    if (!dashPrefs[k]) el.classList.add('hidden');
    else if (k !== 'brief' && k !== 'widgets') el.classList.remove('hidden');
  });
}

async function toggleDashboardSection(key: DashSectionKey): Promise<void> {
  dashPrefs[key] = !dashPrefs[key];
  await idbPut('kv', { key: DASH_PREFS_KEY, prefs: dashPrefs, updatedAt: Date.now() }).catch(() => {});
  applyDashboardPrefsUI();
  if (key === 'brief' && dashPrefs.brief) renderHomeSmartBrief();
  if (key === 'widgets' && dashPrefs.widgets) renderHomeLiveWidgets();
}

function openDashboardCustomizerModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🎛️ تخصيص أقسام الشاشة الرئيسية';
  b.innerHTML = '<div class="muted" style="font-size:0.74rem;margin-bottom:10px;">أظهر أو أخفِ أقسام الشاشة الرئيسية حسب أسلوب عملك الشخصي (تُحفظ تلقائياً في IndexedDB):</div>';
  const labels: Array<[DashSectionKey, string]> = [
    ['brief',   '✨ شريط ملخص اليوم الذكي'],
    ['bento',   '📚 أزرار الإطلاق السريع الأربعة'],
    ['widgets', '🧩 شريط الودجات التفاعلية'],
    ['pulse',   '📊 بطاقة نبض الصف وأوائل الطلاب'],
    ['recent',  '🏆 قائمة أحدث النتائج الواصلة']
  ];
  labels.forEach(([k, lbl]) => {
    const row = document.createElement('div');
    row.className = 'toggle-row';
    const sp = document.createElement('span'); sp.className = 't-lbl'; sp.textContent = lbl;
    const sw = document.createElement('label'); sw.className = 'switch';
    const inp = document.createElement('input'); inp.type = 'checkbox'; inp.id = 'dash-tog-' + k; inp.checked = Boolean(dashPrefs[k]);
    inp.onchange = () => void toggleDashboardSection(k);
    const sl = document.createElement('span'); sl.className = 'slider';
    sw.append(inp, sl);
    row.append(sp, sw);
    b.appendChild(row);
  });
  $('modal-sheet')?.classList.remove('hidden');
}

function openWebResearchModal(initialQuery = ''): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  t.textContent = '🌐 بحث معرفي موثّق بالمصادر (اختياري عبر Google Search)';
  b.innerHTML =
    '<div class="muted" style="font-size:0.74rem;margin-bottom:8px;line-height:1.5;">ميزة اختيارية لا تُرسل أي بيانات طلاب أو إعدادات؛ تُرسل سؤال البحث فقط إلى Gemini مع البحث الحي وتعرض روابط المصادر الموثّقة.</div>' +
    '<div style="display:flex;gap:6px;margin-bottom:10px;">' +
      '<input id="web-research-q" class="input" type="search" placeholder="مثال: أحكام المد الفرعي، الفرق بين النعت والحال..." />' +
      '<button id="web-research-go" class="btn btn-primary btn-sm" type="button" style="flex-shrink:0;">🔍 بحث</button>' +
    '</div>' +
    '<div id="web-research-out" class="empty">اكتب سؤالك المعرفي واضغط «بحث» للحصول على خلاصة موثّقة بروابط المصادر.</div>';

  const runSearch = async () => {
    const q = ($<HTMLInputElement>('web-research-q')?.value || '').trim();
    const outBox = $('web-research-out');
    if (!outBox) return;
    if (!q) { toast('اكتب موضوع البحث أولاً.', 'warn'); return; }
    outBox.className = 'snap-card';
    outBox.textContent = '🌐 جارٍ البحث الحي واستخراج المصادر...';
    try {
      const res = await runGroundedWebResearch(q, (m) => { outBox.textContent = m; });
      const srcHtml = res.sources.length
        ? '<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;"><strong style="font-size:0.76rem;">🔗 المصادر الموثّقة (' + res.sources.length + '):</strong>' +
          res.sources.map((s) =>
            '<div style="margin-top:4px;"><a href="' + esc(s.uri) + '" target="_blank" rel="noopener noreferrer" style="color:var(--primary);font-size:0.75rem;font-weight:800;text-decoration:underline;">' + esc(s.title || s.uri) + '</a></div>'
          ).join('') + '</div>'
        : '<div class="muted" style="font-size:0.72rem;margin-top:8px;">ℹ️ لم يُرفق النموذج روابط ويب مباشرة لهذه الإجابة — يُنصح بالتحقق من المراجع المعتمدة.</div>';
      outBox.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><span class="badge ' + (res.verifiedByLiveSearch ? 'b-ok' : 'b-warn') + '">' + (res.verifiedByLiveSearch ? 'موثّق ببحث حي ✓' : 'خلاصة ذكاء (تحقق يدوياً)') + '</span><span class="muted" style="font-size:0.7rem;">' + esc(res.model) + '</span></div>' +
        '<div style="white-space:pre-wrap;font-size:0.82rem;line-height:1.65;">' + esc(res.summary) + '</div>' +
        srcHtml;
      logPersonalActivity('بحث معرفي موثّق: ' + q.slice(0, 32));
    } catch (err) {
      outBox.className = 'alert alert-warn';
      outBox.textContent = (err as Error).message;
    }
  };

  $('web-research-go')?.addEventListener('click', () => void runSearch());
  $('web-research-q')?.addEventListener('keydown', (ev) => {
    if ((ev as KeyboardEvent).key === 'Enter') void runSearch();
  });
  $('modal-sheet')?.classList.remove('hidden');
  const qEl = $<HTMLInputElement>('web-research-q');
  if (qEl) { if (initialQuery) qEl.value = initialQuery; qEl.focus(); }
}

function exportBackupMode(mode: BackupExportMode): void {
  void downloadVerifiedBackupFile(undefined, mode);
}

async function onChangeAutoBackupFreq(val: string): Promise<void> {
  const f = (val === 'off' || val === 'weekly' ? val : 'daily') as AutoBackupFreq;
  await setAutoBackupFreq(f);
  toast('✅ تم تحديث تكرار النسخ التلقائي إلى: ' + (f === 'off' ? 'يدوي فقط' : (f === 'weekly' ? 'أسبوعي' : 'يومي')), 'ok');
}

function openAwardModal(r: StudentResult): void {
  const awHybSel = $<HTMLSelectElement>('aw-hybrid-scene');
  if (awHybSel && !awHybSel.options.length) {
    AWARD_HYBRID_SCENES.forEach((sc) => {
      const o = document.createElement('option');
      o.value = sc.id; o.textContent = sc.name;
      awHybSel.appendChild(o);
    });
  }
  appState.awardMode = 'single'; appState.awardTarget = r; appState.awardPage = 0; appState.awardCategory = 'all';
  const pinnedArch = getPinnedDefaultAwardArch();
  appState.awardArch = pinnedArch || (
    r.levelId === 'L1'
      ? (appState.settings.defaultCertL1 || 'growth_sprout')
      : r.levelId === 'L2'
        ? (appState.settings.defaultCertL2 || 'royal_marble_gold')
        : (appState.settings.defaultCertL3 || 'andalus_emerald_gold')
  );
  const tit = $('aw-title'); if (tit) tit.textContent = 'بطاقة تكريم: ' + r.studentName;
  $('aw-student-nav')?.classList.remove('hidden'); $('aw-student-editor')?.classList.remove('hidden');
  $('aw-note-wrap')?.classList.remove('hidden'); $('aw-pager')?.classList.add('hidden');
  populateAwardPraiseLibrarySelect(r.studentName);
  populateAwardStudentPicker(r);
  renderAwardArchStrip();
  $('modal-award')?.classList.remove('hidden');
  renderAwardNow();
}

function openPodiumHonorRoll(): void {
  const list = getFilteredResults();
  if (!list.length) { toast('لا توجد نتائج طلاب بعد.'); return; }
  const ranked = list.slice().sort((a, b) => (b.percentage - a.percentage) || ((a.timeSpentSec || 9999) - (b.timeSpentSec || 9999)));
  const ex = appState.exams.find((e) => e.examId === ($<HTMLSelectElement>('res-exam-sel')?.value || ''));
  appState.awardMode = 'group'; appState.awardArch = 'podium_honor'; appState.awardPage = 0;
  appState.awardTarget = { title: ex ? ex.title : ('أوائل اختبارات ' + appState.settings.schoolName), list: ranked };
  const tit = $('aw-title'); if (tit) tit.textContent = 'منصة الشرف ثلاثية الأبعاد (' + ranked.length + ' طالب)';
  $('aw-student-nav')?.classList.add('hidden'); $('aw-student-editor')?.classList.add('hidden');
  $('aw-note-wrap')?.classList.add('hidden');
  const rat = $<HTMLSelectElement>('aw-ratio'); if (rat) rat.value = '4:5';
  renderAwardArchStrip();
  $('modal-award')?.classList.remove('hidden');
  renderAwardNow();
}

function openVisualJourneyCard(studentName: string): void {
  const norm = normAr(studentName);
  const hist = appState.results.filter((r) => normAr(r.studentName) === norm).slice(0, 6).reverse();
  if (!hist.length) { toast('لا توجد سجلات لهذا الطالب.'); return; }
  appState.awardMode = 'journey'; appState.awardTarget = { studentName, history: hist };
  const tit = $('aw-title'); if (tit) tit.textContent = 'مسار تطور الطالب: ' + studentName;
  $('aw-student-nav')?.classList.add('hidden'); $('aw-student-editor')?.classList.add('hidden');
  $('aw-note-wrap')?.classList.add('hidden'); $('aw-pager')?.classList.add('hidden');
  renderAwardArchStrip();
  $('modal-award')?.classList.remove('hidden');
  renderAwardNow();
}

function renderAwardNow(): void {
  if (!appState.awardTarget) return;
  const ratio = ($<HTMLSelectElement>('aw-ratio')?.value) || '1:1';
  $('aw-skill-wrap')?.classList.toggle('hidden', appState.awardArch !== 'skill_badge');
  const { totalPages } = mountLiveCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage);
  $('aw-pager')?.classList.toggle('hidden', appState.awardMode !== 'group' || totalPages <= 1);
  const pt = $('aw-pager-txt'); if (pt) pt.textContent = 'صفحة ' + (appState.awardPage + 1) + ' من ' + totalPages;
  $('aw-bg-clr')?.classList.toggle('hidden', !appState.awardBgImg && !appState.awardBgDataUrl);
}

// ================= Cloud Sync (NEVER swallows errors invisibly!) =================
let isSyncingCloud = false;
async function syncAll(showMsg: boolean, opts: { resultsOnly?: boolean; forceFull?: boolean } = {}): Promise<void> {
  if (isSyncingCloud) { if (showMsg) toast('المزامنة قيد التنفيذ بالفعل...', 'info'); return; }
  const errBanner = $('warn-sync-err');
  const netCheck = checkConnectivityBeforeHeavyUpload();
  if (!netCheck.ok) { if (showMsg) toast(netCheck.reasonAr, 'warn'); return; }
  await flushOfflineQueue();
  if (!String(appState.settings.adminKey || '').trim()) {
    if (showMsg) { toast('أدخل كلمة مرور المعلم السرية في الإعدادات أولاً.', 'warn'); goTab('settings'); }
    return;
  }
  isSyncingCloud = true;
  lastAutoSyncAtMs = Date.now();
  $('btn-sync')?.classList.add('spinning');
  setTopProgress(true);
  if (!appState.results.length) renderHomeSkeleton();
  try {
    const prevCount = appState.results.length;
    const prevIds = new Set(appState.results.map((r) => r.submissionId));
    // Manual refresh ALWAYS runs a clean full sync unless explicitly disabled, preventing clock-skew or missed deletions!
    const useFull = Boolean(opts.forceFull) || (showMsg && !opts.resultsOnly);
    const sinceTs = (!useFull && appState.results.length > 0 && getLastSyncIso()) ? getLastSyncIso() : '';
    const reqPayload: Record<string, unknown> = { action: 'syncDashboard' };
    if (sinceTs) reqPayload.sinceTimestamp = sinceTs;
    if (opts.resultsOnly) reqPayload.mode = 'results_only';

    let dash: Awaited<ReturnType<typeof cloudPost>>;
    try {
      dash = await cloudPost(reqPayload, 28000);
    } catch (firstErr) {
      // One fast auto-retry handles Google Apps Script cold-start wake-up cleanly!
      if (navigator.onLine !== false) {
        await new Promise((r) => setTimeout(r, 900));
        dash = await cloudPost(reqPayload, 28000);
      } else {
        throw firstErr;
      }
    }

    const cloudExams = Array.isArray(dash.exams) ? (dash.exams as ExamRecord[]) : [];
    const cloudResults = Array.isArray(dash.results) ? (dash.results as StudentResult[]) : [];
    const isDelta = Boolean(dash.delta);
    const isResOnly = Boolean(dash.resultsOnly || opts.resultsOnly);

    let conflictNote = '';
    if (!isResOnly && appState.editingExamId && cloudExams.length) {
      const remoteEdit = cloudExams.find((e) => e.examId === appState.editingExamId);
      const localTitle = ($<HTMLInputElement>('ex-title')?.value || '').trim();
      if (remoteEdit && localTitle && remoteEdit.title && remoteEdit.title !== localTitle) {
        conflictNote = '⚠️ تنبيه تعارض: تم تعديل الاختبار «' + remoteEdit.title + '» من جهاز آخر أثناء تحريرك له — تم الحفاظ على مسودتك المحلية.';
      }
    }

    if (!isResOnly && (cloudExams.length > 0 || appState.exams.length === 0)) {
      const localOnlyExams = appState.exams.filter((e) => String(e.examId || '').startsWith('LOCAL_'));
      appState.exams = [...localOnlyExams, ...cloudExams];
    }
    if (isDelta && appState.results.length > 0) {
      const byId = new Map<string, StudentResult>();
      cloudResults.forEach((r) => byId.set(r.submissionId, r));
      appState.results.forEach((r) => { if (!byId.has(r.submissionId)) byId.set(r.submissionId, r); });
      appState.results = sortResultsNewestFirst(Array.from(byId.values()));
    } else if (cloudResults.length > 0 || appState.results.length === 0) {
      appState.results = sortResultsNewestFirst(cloudResults);
    }

    // Re-verify relational links & unified grading integrity non-destructively
    appState.results.forEach((r) => {
      if (Array.isArray(r.review) && r.review.length && (!Number.isFinite(r.percentage) || r.totalPoints <= 0)) {
        const g = computeUnifiedAttemptScore(r.review, r.score, r.totalPoints);
        r.score = g.score; r.totalPoints = g.totalPoints; r.percentage = g.percentage;
      }
    });
    const newlyArrived = appState.results.filter((r) => !prevIds.has(r.submissionId)).length;
    saveExamsCache(); saveResultsCache(); renderAllData();
    await recordSuccessfulSyncTimestamp(typeof dash.serverTimeIso === 'string' ? dash.serverTimeIso : undefined);
    if (conflictNote && errBanner) { errBanner.textContent = conflictNote; errBanner.classList.remove('hidden'); }
    else { errBanner?.classList.add('hidden'); }
    const modeLbl = isResOnly ? 'مزامنة النتائج السريعة' : (isDelta ? 'مزامنة تفاضلية سريعة' : 'مزامنة سحابية كاملة');
    logPersonalActivity(modeLbl + ' (' + appState.exams.length + ' اختبار، ' + appState.results.length + ' نتيجة)');
    if (showMsg) {
      toast('✅ ' + modeLbl + ' (' + appState.exams.length + ' اختبار، ' + appState.results.length + ' نتيجة' + (newlyArrived > 0 ? (' • +' + newlyArrived + ' جديد') : '') + ')', 'ok');
    } else if (prevCount > 0 && newlyArrived > 0) {
      toast('🎉 وصلت ' + newlyArrived + ' نتيجة اختبار جديدة الآن!', 'ok');
    }
  } catch (err) {
    const msg = explainSyncErrorAr(err);
    if (errBanner) {
      errBanner.innerHTML = '<strong>تعذّرت مزامنة بياناتك السحابية:</strong> ' + esc(msg) +
        '<div class="btn-row" style="margin-top:8px;"><button class="btn btn-outline btn-xs" type="button" onclick="App.goTab(\'settings\')">فتح الإعدادات والروابط</button><button class="btn btn-primary btn-xs" type="button" onclick="App.syncAll(true)">إعادة المحاولة</button></div>';
      errBanner.classList.remove('hidden');
    }
    if (showMsg) toast('خطأ المزامنة: ' + msg, 'err');
  } finally {
    isSyncingCloud = false;
    $('btn-sync')?.classList.remove('spinning');
    setTopProgress(false);
    updateOfflineStatusBarUI();
    updateSyncFreshnessBadge();
  }
}
function openSyncQueueManagerModal(): void {
  const t = $('ms-title'), b = $('ms-body');
  if (!t || !b) return;
  const q = appState.offlineQueue || [];
  t.textContent = '📋 إدارة طابور المزامنة المحلي (' + q.length + ')';
  b.innerHTML = '';
  const tel = document.createElement('div');
  tel.className = 'snap-card';
  tel.style.cssText = 'font-size:0.74rem;margin-bottom:8px;';
  tel.innerHTML = '<strong>📡 حالة الشبكة:</strong> ' + esc(getCloudTelemetrySummary().labelAr);
  b.appendChild(tel);
  const topRow = document.createElement('div');
  topRow.className = 'btn-row'; topRow.style.marginBottom = '10px';
  topRow.append(
    makeBtn('⚡ مزامنة النتائج فقط', 'btn-primary btn-xs', () => { closeModal('modal-sheet'); void syncAll(true, { resultsOnly: true }); }),
    makeBtn('🔄 مزامنة كاملة', 'btn-outline btn-xs', () => { closeModal('modal-sheet'); void syncAll(true, { forceFull: true }); })
  );
  b.appendChild(topRow);
  if (!q.length) {
    b.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: '✅ طابور المزامنة فارغ — جميع عملياتك محدّثة.' }));
  } else {
    q.forEach((item) => {
      const card = document.createElement('div'); card.className = 'snap-card';
      const act = String(item.payload?.action || 'عملية محلية');
      card.innerHTML = '<div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:6px;"><strong>' + esc(act) + '</strong><span class="muted" style="font-size:0.7rem;">' + new Date(item.createdAt).toLocaleTimeString('ar-SY') + ' • محاولات: ' + (item.attempts || 0) + '</span></div>';
      const br = document.createElement('div'); br.className = 'btn-row';
      br.append(
        makeBtn('إرسال الآن', 'btn-success btn-xs', async () => {
          try { await retrySingleOfflineQueueItem(item.id); toast('✅ تم إرسال العملية بنجاح!', 'ok'); openSyncQueueManagerModal(); }
          catch (e) { toast('❌ ' + explainSyncErrorAr(e), 'err'); }
        }),
        makeBtn('إلغاء وحذف', 'btn-danger btn-xs', () => { removeOfflineQueueItem(item.id); toast('تمت إزالة العملية من الطابور.', 'info'); openSyncQueueManagerModal(); })
      );
      card.appendChild(br);
      b.appendChild(card);
    });
  }
  $('modal-sheet')?.classList.remove('hidden');
}

async function onToggleExplicitOffline(on: boolean): Promise<void> {
  await setExplicitOfflineMode(on);
  toast(on ? '✈️ تم تفعيل وضع الأوفلاين الصريح (0 شبكة لتوفير البطارية).' : '🌐 تم إيقاف وضع الأوفلاين — المزامنة متاحة الآن.', 'info');
}

function syncResultsOnly(): void {
  void syncAll(true, { resultsOnly: true });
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
                res((cv.toDataURL('image/jpeg', 0.86).split(',')[1] || ''));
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
    const isImg = String(f.mimeType || '').startsWith('image/') && f.data;
    const thumbHtml = isImg ? ('<img class="ex-file-thumb" src="data:' + esc(f.mimeType) + ';base64,' + f.data + '" alt="" />') : '<span style="font-size:1.1rem;">📄</span>';
    d.innerHTML = '<div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">' + thumbHtml + '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(f.name) + ' (' + f.sizeKB + ' KB)</span></div>';
    d.appendChild(makeBtn('حذف', 'btn-danger btn-xs', () => {
      appState.examFiles.splice(idx, 1);
      renderExamFileChips();
      checkExamContextGuard();
    }));
    box.appendChild(d);
  });
  checkExamContextGuard();
}

const EXAM_RECIPES_KEY = 'tawhid_exam_recipes_v1';
interface SavedExamRecipe {
  id: string;
  name: string;
  subject: string;
  isMulti: boolean;
  qCount: number;
  qTypes: string;
  optCount: number;
  qStyle: string;
  qDiff: string;
  critic: boolean;
}

function loadCustomExamRecipes(): SavedExamRecipe[] {
  try {
    const raw = localStorage.getItem(EXAM_RECIPES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr) ? (arr as SavedExamRecipe[]).slice(0, 8) : [];
  } catch (_) {
    return [];
  }
}

function renderCustomExamRecipes(): void {
  const host = $('ex-custom-recipes');
  if (!host) return;
  const list = loadCustomExamRecipes();
  host.innerHTML = '';
  host.classList.toggle('hidden', list.length === 0);
  list.forEach((rec) => {
    const pill = document.createElement('div');
    pill.className = 'ex-recipe-pill';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ex-recipe-apply';
    b.textContent = '⭐ ' + rec.name;
    b.onclick = () => {
      haptic();
      const setV = (id: string, v: string) => { const e = $<HTMLInputElement | HTMLSelectElement>(id); if (e) e.value = v; };
      const setC = (id: string, v: boolean) => { const e = $<HTMLInputElement>(id); if (e) e.checked = v; };
      if (rec.subject) setV('ex-subject', rec.subject);
      setC('ex-multi', rec.isMulti);
      setV('ex-qcount', String(rec.qCount));
      setV('ex-qtypes', rec.qTypes);
      setV('ex-opt-count', String(rec.optCount));
      setV('ex-qstyle', rec.qStyle);
      setV('ex-qdiff', rec.qDiff);
      setC('ex-critic-pass', rec.critic);
      AppFacade.onToggleMultiLevel();
      toast('✅ تم تطبيق وصفة «' + rec.name + '»!', 'ok');
    };
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'ex-recipe-del';
    del.textContent = '✕';
    del.setAttribute('aria-label', 'حذف الوصفة ' + rec.name);
    del.onclick = () => deleteCustomExamRecipe(rec.id);
    pill.append(b, del);
    host.appendChild(pill);
  });
}

function deleteCustomExamRecipe(id: string): void {
  const next = loadCustomExamRecipes().filter((r) => r.id !== id);
  try { localStorage.setItem(EXAM_RECIPES_KEY, JSON.stringify(next)); } catch (_) {}
  renderCustomExamRecipes();
  toast('🗑️ تم حذف الوصفة المحفوظة.', 'info');
}

function setExamSourceMode(mode: 'files_only' | 'text_only' | 'both'): void {
  const hid = $<HTMLInputElement>('ex-src-mode');
  if (hid) hid.value = mode;
  document.querySelectorAll<HTMLButtonElement>('#ex-src-mode-bar .ex-src-btn').forEach((b) => {
    b.classList.toggle('active', b.getAttribute('data-smode') === mode);
  });
  const gl = $('btn-ex-generate-lbl');
  if (gl) {
    gl.textContent =
      mode === 'files_only' ? 'توليد أسئلة من المرفق فقط (عزل تام)'
      : mode === 'text_only' ? 'توليد أسئلة من النص المكتوب فقط'
      : 'توليد أسئلة في صلب الدرس بـ Gemini';
  }
  checkExamContextGuard();
}

function checkExamContextGuard(): void {
  const box = $('ex-ctx-guard');
  if (!box) return;
  const title = ($<HTMLInputElement>('ex-title')?.value || '').trim();
  const src = ($<HTMLTextAreaElement>('ex-source')?.value || '').trim();
  const mode = (($<HTMLInputElement>('ex-src-mode')?.value) || 'both') as 'files_only' | 'text_only' | 'both';
  const fCnt = appState.examFiles.length;

  if (mode === 'files_only') {
    box.classList.add('hidden');
    return;
  }

  const rep = detectExamSourceMismatch(title, src, fCnt);
  if (!rep.mismatch && !(fCnt > 0 && src.length >= 25)) {
    box.classList.add('hidden');
    return;
  }

  box.innerHTML = '';
  const msgDiv = document.createElement('div');
  msgDiv.style.marginBottom = '7px';
  msgDiv.textContent = rep.mismatch
    ? ('⚠️ تعارض محتوى مرصود: ' + rep.reasonAr + ' حتى لا تخرج أسئلة من درس قديم، اختر أحد الحلين:')
    : ('💡 أرفقت صورة/ملفاً جديداً مع وجود نص سابق في خانة الدرس — هل تريد التوليد من الصورة المرفقة فقط؟');

  const row = document.createElement('div');
  row.className = 'btn-row';
  row.append(
    makeBtn('🧹 مسح النص القديم واعتماد الصورة', 'btn-danger btn-xs', () => {
      const s = $<HTMLTextAreaElement>('ex-source'); if (s) s.value = '';
      if (fCnt > 0) setExamSourceMode('files_only');
      flushExamDraftNow();
      checkExamContextGuard();
      toast('✅ تم مسح النص القديم — التوليد الآن من المرفق الجديد حصراً!', 'ok');
    }),
    makeBtn('📷 توليد من المرفق فقط', 'btn-primary btn-xs', () => {
      setExamSourceMode('files_only');
      toast('✅ تم عزل المصدر: التوليد من الصورة/الملف المرفق فقط.', 'ok');
    })
  );
  box.append(msgDiv, row);
  box.classList.remove('hidden');
}

function resetExamBuilderClean(silent = false): void {
  appState.editingExamId = null;
  appState.draftQuestions = [];
  appState.draftLevels = { L1: [], L2: [], L3: [] };
  appState.examFiles = [];
  $('ex-edit-banner')?.classList.add('hidden');
  $('ex-ocr-preview-wrap')?.classList.add('hidden');
  const bpt = $('btn-pub-txt');
  if (bpt) bpt.textContent = 'اعتماد ونشر الاختبار وتوليد الرابط والـ QR';
  ['ex-title', 'ex-source', 'ex-subject', 'ex-grade', 'ex-passage', 'ex-ocr-preview'].forEach((id) => {
    const e = $<HTMLInputElement | HTMLTextAreaElement>(id);
    if (e) e.value = '';
  });
  setExamSourceMode('both');
  renderExamFileChips();
  renderQuestionsEditor();
  flushExamDraftNow();
  AppFacade.setExamStep(1);
  if (!silent) toast('✨ تم فتح اختبار جديد نظيف (صفر بقايا قديمة).', 'ok');
}



let isPublishingExam = false;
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
              const cTit = $<HTMLInputElement>('aw-custom-title');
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
      await runWithCleanAwardInputs(async () => {
      for (let i = 0; i < passed.length; i++) {
        const r = passed[i];
        setBusy(true, 'جارٍ تصيير بطاقة (' + (i + 1) + ' / ' + passed.length + '): ' + r.studentName + '...');
        const arch = r.levelId === 'L1' ? (appState.settings.defaultCertL1 || 'growth_sprout') : r.levelId === 'L2' ? (appState.settings.defaultCertL2 || 'royal_marble_gold') : (appState.settings.defaultCertL3 || 'andalus_emerald_gold');
        const o = await captureOpticalCertificate('single', r, arch, '1:1', 0, 'image/png', 2);
        const safeNm = String(r.studentName || 'student').replace(/[^\u0600-\u06FFa-zA-Z0-9]+/g, '_').slice(0, 26);
        files.push({ name: String(i + 1).padStart(2, '0') + '_' + safeNm + '.png', bytes: dataUrlToUint8(o.dataUrl) });
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 18)));
      }
      });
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
      await runWithCleanAwardInputs(async () => {
      for (let i = 0; i < passed.length; i++) {
        const r = passed[i];
        setBusy(true, 'تجهيز البطاقة (' + (i + 1) + ' / ' + passed.length + ')...');
        const arch = r.levelId === 'L1' ? (appState.settings.defaultCertL1 || 'growth_sprout') : r.levelId === 'L2' ? (appState.settings.defaultCertL2 || 'royal_marble_gold') : (appState.settings.defaultCertL3 || 'andalus_emerald_gold');
        const o = await captureOpticalCertificate('single', r, arch, '1:1', 0, 'image/jpeg', 1.6);
        imgs.push(o.dataUrl);
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 16)));
      }
      });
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
          $('aw-note-wrap')?.classList.add('hidden');
          const rat = $<HTMLSelectElement>('aw-ratio'); if (rat) rat.value = '4:5';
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
    const srcMode = (($<HTMLInputElement>('ex-src-mode')?.value) || 'both') as 'files_only' | 'text_only' | 'both';
    if (!appState.examFiles.length && src.length < 10) { toast('أرفق ملفاً أو اكتب نص الدرس أولاً.'); return; }
    setBusy(true, 'جارٍ استخراج خريطة مفاهيم الدرس...');
    try {
      const concepts = await extractLessonConceptMap($<HTMLInputElement>('ex-title')?.value || '', src, appState.examFiles, srcMode);
      if (concepts.length) {
        const box = $<HTMLTextAreaElement>('ex-source');
        const summary = 'المحاور والمفاهيم المعتمدة للأسئلة:\n- ' + concepts.join('\n- ');
        if (box) {
          const curVal = box.value.trim();
          if (curVal.length >= 20) {
            const replaceOld = await askConfirmAsync(
              'استبدال النص القديم بالمفاهيم الجديدة؟',
              'يوجد نص سابق في خانة الدرس. اختر «استبدال النص القديم» لمنع تداخل الدروس، أو «إلغاء» للإضافة أسفله.',
              'استبدال النص القديم ✓'
            );
            box.value = replaceOld ? summary : (curVal + '\n\n' + summary);
          } else {
            box.value = summary;
          }
          flushExamDraftNow();
          checkExamContextGuard();
        }
        showAlert('ex-alert', 'ok', 'تم استخراج ' + concepts.length + ' مفاهيم أساسية نظيفة — راجعها قبل التوليد.');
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
  undoExamEdit: () => {
    if (!examUndoStack.length) {
      if (lastDeletedQuestion) { AppFacade.undoDeletedQuestion(); return; }
      toast('لا توجد خطوات سابقة للتراجع.', 'info');
      return;
    }
    examRedoStack.push(captureExamDraftSnapshot());
    const prev = examUndoStack.pop();
    if (prev) restoreExamSnapshot(prev);
    toast('↩ تم التراجع خطوة.', 'info');
  },
  redoExamEdit: () => {
    if (!examRedoStack.length) { toast('لا توجد خطوات للإعادة.', 'info'); return; }
    examUndoStack.push(captureExamDraftSnapshot());
    const next = examRedoStack.pop();
    if (next) restoreExamSnapshot(next);
    toast('↪ تم تنفيذ الإعادة.', 'info');
  },
  toggleCompactExamEditor: () => {
    haptic();
    examEditorCompact = !examEditorCompact;
    const btn = $('btn-ex-compact-toggle');
    if (btn) btn.textContent = examEditorCompact ? '↕️ موسّع' : '↕️ مضغوط';
    renderQuestionsEditor();
  },
  generateParallelFormBUI: async () => {
    const arr = activeQRef();
    if (!arr.length) { toast('أضف أو ولّد أسئلة نموذج (أ) أولاً.', 'warn'); return; }
    const ok = await askConfirmAsync(
      '🧬 توليد نموذج (ب) متكافئ ضد الغش',
      'سيُعيد الذكاء بناء أسئلة جديدة مكافئة في الصعوبة بزاوية مختلفة لـ ' + arr.length + ' سؤالاً (مع حفظ نسخة تراجع Undo). هل تريد المتابعة؟',
      'توليد نموذج (ب) الآن'
    );
    if (!ok) return;
    pushExamUndoSnapshot();
    setBusy(true, 'جارٍ توليد نموذج (ب) متكافئ بصياغات مختلفة...');
    try {
      const out = await generateParallelFormB(
        arr,
        ($<HTMLInputElement>('ex-title')?.value || 'اختبار').trim(),
        ($<HTMLInputElement>('ex-subject')?.value || 'عام').trim(),
        (m) => setBusy(true, m)
      );
      if (appState.isMultiLevel) appState.draftLevels[appState.activeLevel] = out.questions;
      else appState.draftQuestions = out.questions;
      const tit = $<HTMLInputElement>('ex-title');
      if (tit && tit.value && !tit.value.includes('نموذج ب')) tit.value = tit.value.trim() + ' (نموذج ب)';
      renderQuestionsEditor();
      toast('🧬 تم توليد نموذج (ب) المتكافئ بنجاح (' + out.questions.length + ' سؤالاً عبر ' + out.model + ')!', 'ok');
    } catch (err) {
      toast('❌ ' + (err as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  },
  openImportFromPublishedExamModal: () => {
    const t = $('ms-title'), b = $('ms-body');
    if (!t || !b) return;
    t.textContent = '📚 سحب أسئلة من الاختبارات السابقة (تركيب اختبار تراكمي)';
    b.innerHTML = '';
    const examsWithQs = appState.exams.filter((e) => {
      const cnt = (e.questions?.length || 0) + (e.levels || []).reduce((s, l) => s + (l.questions?.length || 0), 0);
      return cnt > 0;
    });
    if (!examsWithQs.length) {
      b.innerHTML = '<div class="empty">لا توجد اختبارات منشورة تحتوي على أسئلة محفوظة محلياً بعد — زامن السحابة أولاً.</div>';
      $('modal-sheet')?.classList.remove('hidden');
      return;
    }
    const selBox = document.createElement('div');
    selBox.className = 'muted';
    selBox.style.cssText = 'font-size:0.75rem;margin-bottom:8px;font-weight:800;';
    selBox.textContent = 'اختر من أي اختبار سابق لإدراج أسئلته في مسوّدة الاختبار التراكمي الحالية:';
    b.appendChild(selBox);
    examsWithQs.slice(0, 20).forEach((ex) => {
      const allQs = ex.isMultiLevel && Array.isArray(ex.levels)
        ? ex.levels.flatMap((lv) => lv.questions || [])
        : (ex.questions || []);
      const card = document.createElement('div');
      card.className = 'q-card';
      card.innerHTML = '<div style="font-weight:900;font-size:0.84rem;margin-bottom:4px;">' + esc(ex.title) + '</div><div class="muted" style="font-size:0.73rem;margin-bottom:7px;">' + esc(ex.subject || 'عام') + ' • ' + allQs.length + ' سؤالاً متاحاً</div>';
      const br = document.createElement('div');
      br.className = 'btn-row';
      const addN = (cnt: number) => {
        pushExamUndoSnapshot();
        const picked = allQs.slice(0, cnt).map((q, k) => normalizeQuestion(JSON.parse(JSON.stringify(q)), activeQRef().length + k, 'CUM', q.options?.length || 4));
        activeQRef().push(...picked);
        closeModal('modal-sheet');
        goTab('exams'); AppFacade.setExamsView('create'); AppFacade.setExamStep(2);
        renderQuestionsEditor();
        toast('✅ تم إدراج ' + picked.length + ' سؤالاً من «' + ex.title + '»!', 'ok');
      };
      br.append(
        makeBtn('+ سحب 3 أسئلة', 'btn-outline btn-xs', () => addN(3)),
        makeBtn('+ سحب 5 أسئلة', 'btn-primary btn-xs', () => addN(5)),
        makeBtn('+ سحب الكل (' + allQs.length + ')', 'btn-gold btn-xs', () => addN(allQs.length))
      );
      card.appendChild(br);
      b.appendChild(card);
    });
    $('modal-sheet')?.classList.remove('hidden');
  },
  openReopenForAbsenteesModal: (ex: ExamRecord) => {
    const done = new Set(appState.results.filter((r) => r.examId === ex.examId).map((r) => normAr(r.studentName)));
    const allKnown = appState.rosters.length
      ? appState.rosters.flatMap((r) => r.names || [])
      : buildCumulativeDirectory(appState.results, 'name', '').map((d) => d.displayName);
    const seen = new Set<string>();
    const absents = allKnown.filter((nm) => {
      const k = normAr(nm);
      if (!k || seen.has(k) || done.has(k)) return false;
      seen.add(k);
      return true;
    });
    if (!absents.length) {
      toast('🌟 ممتاز! جميع الطلاب المعروفين قدّموا «' + ex.title + '» ولا يوجد غائبون.', 'ok');
      return;
    }
    loadExamForEdit(ex, true);
    const et = $<HTMLInputElement>('ex-title');
    if (et) et.value = ex.title + ' (للغائبين فقط)';
    const al = $<HTMLTextAreaElement>('ac-allowed');
    if (al) al.value = absents.join('\n');
    AppFacade.setExamStep(3);
    toast('🎯 تم تجهيز نسخة مقيّدة بـ ' + absents.length + ' طالباً غائباً — اضغط «نشر» لإصدار رابطهم!', 'ok');
  },
  exportQBankJson: () => {
    if (!appState.qBank.length) { toast('بنك الأسئلة فارغ حالياً.', 'warn'); return; }
    const payload = { schema: 'tawhid-qbank-v1', exportedAt: new Date().toISOString(), count: appState.qBank.length, questions: appState.qBank };
    triggerBlobDownload(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' }), 'Tawhid_QBank_' + appState.qBank.length + '.json');
    toast('📦 تم تصدير بنك الأسئلة (' + appState.qBank.length + ' سؤالاً) كملف JSON!', 'ok');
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
    openExperienceCenter: () => { goTab('settings'); AppFacade.setSettingsView('exp'); },
    openBackupVault: () => { void openBackupHistoryModal(); },
    toggleFocus: () => toggleFocusMode(),
    openWebResearch: (q?: string) => openWebResearchModal(q || ''),
    openDashCustomizer: () => openDashboardCustomizerModal()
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
    const copyDiag = makeBtn('📋 نسخ تقرير التشخيص كاملاً', 'btn-outline btn-block btn-xs', () => void copyText(formatErrorReportText('110.0'), 'تم نسخ تقرير التشخيص.'));
    copyDiag.style.marginTop = '10px';
    b.appendChild(copyDiag);
  },
  addCardItem, addCardSlide, buildCardInstantOffline, clearCardHeroImage, deleteCardSlide,
  downloadCardDeckZip, downloadCardPng, exportCardVectorPdf, generateCardHeroAI, generateCardsFromAI,
  loadCardDemoPreset, onCardDesignChange, onCardFieldEdit, openCardGalleryModal, saveCurrentCardDeck,
  applySubjectCardTemplate, autoSplitCrowdedSlide, batchVocalizeAllSlides, buildMistakesCardFromResults, checkCardContextGuard, clearCardSourceTextOnly, generateCardArtisticBackdropAI, generateHybridEditorialCardAI, resetCustomCardColors, toggleHybridEditorialMode, copyDeckAsSocialPost, exportCardDeckJson, exportCardWorksheetPrint, moveCardSlide, onCardSourceInput, previewCardCanvasExport, setCardSourceMode, shareCardDeckBatchImages, smartPasteToCards, shareCardDeckPdf, shareCardPng, startCleanNewCardDeck, stepCardSlide, toggleCardPanel, togglePureWhiteCardPrint, undoCardEdit, redoCardEdit, duplicateCardSlide, openCardStudyFlipModal, exportCard4UpA4Print, extractCardFileOutline, hideStickySourceBar, rewriteActiveCardAI, updateCardScopeField, toggleFocusMode, scrollToTopSmooth, onAwardStudentPick, stepAwardStudent, onAwardDataInput, convertExamToReviewCards, convertCardsToExam, openBackupHistoryModal, openDataIntegrityModal, onExpControlChange, testExperienceSound, testExperienceVibration, previewExperienceNotification, requestNotifPermissionUI, openOsNotifSettingsUI, openNotifInboxModal, scheduleAppReminder, onUploadCustomAudio, clearCustomAudio, selectAppIconUI, onUploadCustomAppIcon, saveCustomThemeUI, exportExperienceJsonUI, importExperienceJsonUI, resetExperienceUI, clearSettingsSearch, openWebResearchModal, openDashboardCustomizerModal, toggleDashboardSection, exportBackupMode, onChangeAutoBackupFreq, setResultsDisplayMode, togglePrivacyBlur, lockAppNow, exportEncryptedBackupUI, exportPortableSettingsUI, importPortableSettingsUI, openSyncQueueManagerModal, onToggleExplicitOffline, syncResultsOnly, setStartTabPref, toggleAwardEcoPrint, toggleAwardHideMeta, applyAwardQuickTemplate, runAwardLongNameStressTest, openBatchPastedAwardsModal, openAwardArchiveModal, openFreeAwardStudio, exportAwardDirectCanvas,
  createLessonBundleFromCardStudio: () => {
    const dk = getActiveCardDeck();
    const textLines = (dk.slides || []).flatMap((sl, si) => [
      'الشريحة ' + (si + 1) + ': ' + String(sl.heading || '').replace(/\*/g, ''),
      sl.subtitle ? String(sl.subtitle).replace(/\*/g, '') : '',
      ...(sl.items || []).map((it) => '- ' + String(it.title || '').replace(/\*/g, '') + ': ' + String(it.text || '').replace(/\*/g, '')),
      sl.takeaway ? ('الخلاصة: ' + String(sl.takeaway).replace(/\*/g, '')) : ''
    ]).filter(Boolean);
    if (!textLines.length) { toast('أنشئ بطاقة أولاً لبناء حزمة الدرس.', 'warn'); return; }
    resetExamBuilderClean(true);
    const setV = (id: string, v: string) => { const e = $<HTMLInputElement | HTMLTextAreaElement>(id); if (e) e.value = v; };
    setV('ex-title', dk.title || 'اختبار الدرس');
    setV('ex-subject', dk.subject || 'عام');
    setV('ex-source', textLines.join('\n'));
    setExamSourceMode('text_only');
    goTab('exams');
    AppFacade.setExamsView('create');
    AppFacade.setExamStep(1);
    updateStep1Estimator();
    toast('📦 تم نقل محتوى البطاقات نظيفاً إلى صانع الاختبار — اضغط «توليد أسئلة» لإكمال حزمة الدرس!', 'ok');
  },
  quickLaunchExam: () => {
    const topic = ($<HTMLInputElement>('home-topic')?.value || '').trim();
    const curTitle = ($<HTMLInputElement>('ex-title')?.value || '').trim();
    if (topic && curTitle && normAr(topic) !== normAr(curTitle)) {
      resetExamBuilderClean(true);
    }
    goTab('exams'); AppFacade.setExamsView('create'); AppFacade.setExamStep(1);
    if (topic) {
      const et = $<HTMLInputElement>('ex-title');
      if (et) et.value = topic;
      checkExamContextGuard();
    }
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
  openDemoAwardStudio: () => openAwardModal({
    submissionId: 'TW27DEMO', examId: 'DEMO', examTitle: 'مسابقة معالم العقيدة والتوحيد',
    studentName: 'خالد جمال قطريب', levelId: 'L1', score: 10, totalPoints: 10, percentage: 100,
    gradeLabel: 'متفوق بامتياز', violations: 0, timeSpentSec: 185, submittedAt: '2026-12-20', review: []
  }),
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
    if (key === 'quick5') { const m = $<HTMLInputElement>('ex-multi'); if (m) m.checked = false; setV('ex-qcount', '5'); setV('ex-duration', '10'); }
    else if (key === 'full10') { const m = $<HTMLInputElement>('ex-multi'); if (m) m.checked = false; setV('ex-qcount', '10'); setV('ex-duration', '20'); }
    else if (key === 'multi3') { const m = $<HTMLInputElement>('ex-multi'); if (m) m.checked = true; setV('ex-qcount', '8'); setV('ex-duration', '20'); }
    else if (key === 'aqeedah') {
      const m = $<HTMLInputElement>('ex-multi'); if (m) m.checked = true;
      const st = $<HTMLInputElement>('ex-strict'); if (st) st.checked = true;
      const pl = $<HTMLInputElement>('ac-pledge'); if (pl) pl.checked = true;
      setV('ex-subject', 'أصول الدين والتوحيد');
      setV('ex-qstyle', 'evidence');
      setV('ex-qcount', '10');
      setV('ex-duration', '15');
    }
    else if (key === 'islamic') setV('ex-subject', 'التربية الإسلامية');
    else if (key === 'arabic') setV('ex-subject', 'اللغة العربية');
    else if (key === 'math') setV('ex-subject', 'الرياضيات');
    else if (key === 'science') setV('ex-subject', 'العلوم');
    else if (key === 'strict') { setV('ac-max-dev', '1'); setV('ac-maxwarn', '1'); }
    AppFacade.onToggleMultiLevel(); toast('تم تطبيق القالب السريع.');
  },
  onToggleMultiLevel: () => { appState.isMultiLevel = Boolean($<HTMLInputElement>('ex-multi')?.checked); $('ex-lv-tabs')?.classList.toggle('hidden', !appState.isMultiLevel); $('btn-regen-lv')?.classList.toggle('hidden', !appState.isMultiLevel); updateStep1Estimator(); renderQuestionsEditor(); },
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
    updateStep1Estimator();
  renderCustomExamRecipes();
  checkExamContextGuard();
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
    const q = normAr(rawQ);
    $('set-search-clr')?.classList.toggle('hidden', !q);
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
      const srcMode = (($<HTMLInputElement>('ex-src-mode')?.value) || 'both') as 'files_only' | 'text_only' | 'both';
      const useCritic = Boolean($<HTMLInputElement>('ex-critic-pass')?.checked);
      const out = await generateGroundedExam({
        title: ($<HTMLInputElement>('ex-title')?.value || '').trim(),
        subject: ($<HTMLInputElement>('ex-subject')?.value || '').trim(),
        grade: ($<HTMLInputElement>('ex-grade')?.value || '').trim(),
        sourceText: src,
        passage: ($<HTMLTextAreaElement>('ex-passage')?.value || '').trim(),
        files: appState.examFiles,
        sourceMode: srcMode,
        enableCriticPass: useCritic,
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
  startCleanNewExam: () => {
    haptic();
    const hasData = Boolean(
      ($<HTMLInputElement>('ex-title')?.value || '').trim() ||
      ($<HTMLTextAreaElement>('ex-source')?.value || '').trim() ||
      appState.examFiles.length ||
      appState.draftQuestions.length ||
      appState.draftLevels.L1.length || appState.draftLevels.L2.length || appState.draftLevels.L3.length
    );
    if (!hasData) { resetExamBuilderClean(false); return; }
    askConfirm('✨ بدء اختبار جديد نظيف', 'سيتم تصفير العنوان والنص القديم والمرفقات والمسوّدة لبدء اختبار جديد بلا أي تداخل. متابعة؟', 'بدء نظيف', () => resetExamBuilderClean(false));
  },
  clearExamSourceTextOnly: () => {
    haptic();
    const s = $<HTMLTextAreaElement>('ex-source'); if (s) s.value = '';
    const p = $<HTMLTextAreaElement>('ex-passage'); if (p) p.value = '';
    flushExamDraftNow();
    checkExamContextGuard();
    toast('🧹 تم مسح نص الدرس القديم بنجاح.', 'ok');
  },
  setExamSourceMode,
  checkExamContextGuard,
  previewExtractedAttachmentText: async () => {
    if (!appState.examFiles.length) { toast('أرفق صورة صفحة الدرس أو ملف PDF أولاً.', 'warn'); return; }
    setBusy(true, 'جارٍ استخراج النص الذي يقرأه الذكاء من المرفق...');
    try {
      const out = await extractRawAttachmentText(appState.examFiles, (m) => setBusy(true, m));
      const box = $<HTMLTextAreaElement>('ex-ocr-preview');
      if (box) box.value = out.text;
      $('ex-ocr-preview-wrap')?.classList.remove('hidden');
      toast(out.fromCache ? '⚡ تم عرض النص المستخرج من الذاكرة المحلية!' : ('✅ تم استخراج النص بنجاح عبر ' + out.model), 'ok');
    } catch (err) {
      toast('❌ ' + (err as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  },
  applyOcrTextAsLessonSource: () => {
    const txt = ($<HTMLTextAreaElement>('ex-ocr-preview')?.value || '').trim();
    if (!txt) { toast('لا يوجد نص مستخرج للاعتماد.', 'warn'); return; }
    const s = $<HTMLTextAreaElement>('ex-source'); if (s) s.value = txt;
    setExamSourceMode('text_only');
    $('ex-ocr-preview-wrap')?.classList.add('hidden');
    flushExamDraftNow();
    toast('✅ تم اعتماد النص المستخرج المنقّح في خانة الدرس (التوليد منه حصراً).', 'ok');
  },
  importQuestionsFromExamPhoto: async () => {
    if (!appState.examFiles.length) {
      toast('أرفق صورة ورقة الاختبار المطبوعة في المربع أدناه أولاً، ثم اضغط هذا الزر.', 'info');
      $('ex-file')?.click();
      return;
    }
    setBusy(true, 'جارٍ قراءة وتحويل أسئلة الورقة المصوّرة إلى اختبار تفاعلي...');
    try {
      const out = await parseQuestionsFromExamPhotos(appState.examFiles, (m) => setBusy(true, m));
      appState.isMultiLevel = false;
      const em = $<HTMLInputElement>('ex-multi'); if (em) em.checked = false;
      appState.draftQuestions = out.questions;
      const et = $<HTMLInputElement>('ex-title'); if (et && !et.value.trim()) et.value = out.title;
      const es = $<HTMLInputElement>('ex-subject'); if (es && !es.value.trim()) es.value = out.subject;
      AppFacade.onToggleMultiLevel();
      AppFacade.setExamStep(2);
      toast('✅ تم استيراد ' + out.questions.length + ' سؤالاً من الورقة المصوّرة بنجاح!', 'ok');
    } catch (err) {
      toast('❌ ' + (err as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  },
  saveCustomExamRecipe: async () => {
    const nm = await askPrompt({
      title: '💾 حفظ وصفة اختبار سريعة',
      message: 'أدخل اسماً قصيراً لهذه الوصفة (مثال: عقيدة 3 مستويات):',
      defaultValue: (($<HTMLInputElement>('ex-subject')?.value || 'وصفتي').trim() + ' ' + ($<HTMLInputElement>('ex-qcount')?.value || '10')),
      okText: 'حفظ الوصفة'
    });
    if (!nm || !nm.trim()) return;
    const list = loadCustomExamRecipes();
    list.unshift({
      id: 'RCP_' + Date.now().toString(36),
      name: nm.trim().slice(0, 26),
      subject: ($<HTMLInputElement>('ex-subject')?.value || '').trim(),
      isMulti: Boolean($<HTMLInputElement>('ex-multi')?.checked),
      qCount: Math.max(1, Math.min(100, Number($<HTMLInputElement>('ex-qcount')?.value || 10))),
      qTypes: $<HTMLSelectElement>('ex-qtypes')?.value || 'mixed',
      optCount: Number($<HTMLSelectElement>('ex-opt-count')?.value || 4),
      qStyle: $<HTMLSelectElement>('ex-qstyle')?.value || 'direct',
      qDiff: $<HTMLSelectElement>('ex-qdiff')?.value || 'balanced',
      critic: Boolean($<HTMLInputElement>('ex-critic-pass')?.checked)
    });
    try { localStorage.setItem(EXAM_RECIPES_KEY, JSON.stringify(list.slice(0, 8))); } catch (_) {}
    renderCustomExamRecipes();
    toast('✅ تم حفظ الوصفة «' + nm.trim() + '» بنجاح!', 'ok');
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
    const titleVal = ($<HTMLInputElement>('ex-title')?.value || '').trim();
    let src = ($<HTMLTextAreaElement>('ex-source')?.value || '').trim();
    let srcMode = (($<HTMLInputElement>('ex-src-mode')?.value) || 'both') as 'files_only' | 'text_only' | 'both';
    const hasFiles = appState.examFiles.length > 0;
    if (srcMode === 'files_only' && !hasFiles) { toast('أرفق صورة أو ملف PDF أولاً، أو غيّر المصدر إلى «من النص فقط».', 'warn'); return; }
    if (srcMode === 'text_only' && src.length < 10) { toast('اكتب نص الدرس أولاً، أو غيّر المصدر إلى «من المرفق فقط».', 'warn'); return; }
    if (!hasFiles && src.length < 10) { toast('أرفق ملفاً أو اكتب نص الدرس أولاً.', 'warn'); return; }

    // HARD ANTI-POLLUTION GATE: Never let stale old text overwrite a newly attached lesson image!
    if (srcMode !== 'files_only' && src.length >= 24) {
      const mm = detectExamSourceMismatch(titleVal, src, appState.examFiles.length);
      if (mm.mismatch) {
        const ignoreOld = await askConfirmAsync(
          '⚠️ تعارض محتوى قبل التوليد',
          mm.reasonAr + '\n\nهل تريد تجاهل النص القديم ومسحه، والتوليد حصراً من المرفق/العنوان الجديد؟',
          'نعم، تجاهل القديم وولّد من الجديد ✓'
        );
        if (ignoreOld) {
          src = '';
          const sEl = $<HTMLTextAreaElement>('ex-source'); if (sEl) sEl.value = '';
          if (hasFiles) { srcMode = 'files_only'; setExamSourceMode('files_only'); }
          flushExamDraftNow();
        }
      }
    }

    const useCritic = Boolean($<HTMLInputElement>('ex-critic-pass')?.checked);
    setBusy(true, useCritic ? 'جارٍ التوليد + مراجعة التحرير الذكي ثنائية المرور...' : 'جارٍ توليد أسئلة ملتزمة بصلب الدرس (دقة 8192 توكن)...');
    void acquireScreenWakeLock();
    try {
      const out = await generateGroundedExam({
        title: titleVal,
        subject: ($<HTMLInputElement>('ex-subject')?.value || '').trim(),
        grade: ($<HTMLInputElement>('ex-grade')?.value || '').trim(),
        sourceText: src,
        passage: ($<HTMLTextAreaElement>('ex-passage')?.value || '').trim(),
        files: appState.examFiles,
        sourceMode: srcMode,
        enableCriticPass: useCritic,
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
  exportPaperExam: (mode: 'both' | 'student' | 'teacher' = 'both', paperStyle: ExamPaperStyle = 'royal_official') => exportPrintablePaperExam($<HTMLInputElement>('ex-title')?.value || 'اختبار', $<HTMLInputElement>('ex-subject')?.value || 'عام', Number($<HTMLInputElement>('ex-duration')?.value || 15), activeQRef(), mode, paperStyle),
  openPaperExportMenu: () => {
    const t = $('ms-title'), b = $('ms-body'); if (!t || !b) return;
    t.textContent = '🖨️ استوديو طباعة الاختبار الورقي A4 (4 قوالب)';
    b.innerHTML =
      '<div class="field" style="margin-bottom:10px;"><label for="pe-style-sel">قالب الورقة A4</label>' +
      '<select id="pe-style-sel" class="select">' +
        '<option value="royal_official" selected>🏛️ الرسمية الملكية (بسملة + ترويسة + جدول درجات)</option>' +
        '<option value="modern_exec">📰 العصرية بعمودين (توفير الورق)</option>' +
        '<option value="kids_friendly">🌟 ورقة البراعم الميسّرة (خط كبير وواضح)</option>' +
        '<option value="bubble_omr">⭕ الاختبار + ورقة التظليل الضوئي (OMR)</option>' +
        '<option value="two_up_compact">✂️ نسختان في ورقة A4 واحدة (2-Up توفير 50% ورق)</option>' +
      '</select></div>';
    const getSt = () => (($<HTMLSelectElement>('pe-style-sel')?.value || 'royal_official') as ExamPaperStyle);
    const col = document.createElement('div'); col.style.cssText = 'display:flex;flex-direction:column;gap:8px;';
    col.append(
      makeBtn('📄 نسخة الطالب فقط (بدون حل)', 'btn-primary btn-block', () => { const st = getSt(); closeModal('modal-sheet'); AppFacade.exportPaperExam('student', st); }),
      makeBtn('🔑 نموذج الإجابة الرسمي للمعلم (مع الحل والتعليل)', 'btn-gold btn-block', () => { const st = getSt(); closeModal('modal-sheet'); AppFacade.exportPaperExam('teacher', st); }),
      makeBtn('📚 الحزمة الكاملة (نموذج أ + نموذج ب + نموذج المعلم)', 'btn-outline btn-block', () => { const st = getSt(); closeModal('modal-sheet'); AppFacade.exportPaperExam('both', st); }),
      makeBtn('📘 تصدير ملف Word (.doc) قابل للتعديل', 'btn-outline btn-block', () => { closeModal('modal-sheet'); exportExamAsWordDoc($<HTMLInputElement>('ex-title')?.value || 'اختبار', $<HTMLInputElement>('ex-subject')?.value || 'عام', Number($<HTMLInputElement>('ex-duration')?.value || 15), activeQRef()); }),
      makeBtn('📖 كتيّب المراجعة المشروح للطلاب (PDF)', 'btn-success btn-block', () => { closeModal('modal-sheet'); exportAnnotatedStudyBooklet($<HTMLInputElement>('ex-title')?.value || 'مراجعة', $<HTMLInputElement>('ex-subject')?.value || 'عام', activeQRef()); })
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
    const allPfQs = sections.flatMap((s) => s.qs);
    const cov = computeExamCoverageMatrix(allPfQs);
    const covHtml = cov.rows.length
      ? '<div style="margin-top:10px;"><div style="font-weight:900;font-size:0.80rem;margin-bottom:5px;">📊 مصفوفة تغطية الاختبار (التوازن: <bdi dir="ltr">' + cov.balanceScore + '%</bdi>)</div>' +
        '<div class="res-exec-table-wrap"><table class="res-exec-table"><thead><tr><th>النمط</th><th>تذكّر</th><th>فهم</th><th>تطبيق</th><th>عليا</th><th>النقاط</th></tr></thead><tbody>' +
        cov.rows.map((cr) => '<tr><td><strong>' + esc(cr.typeLabel) + '</strong></td><td>' + cr.remember + '</td><td>' + cr.understand + '</td><td>' + cr.apply + '</td><td>' + cr.higher + '</td><td>' + cr.points + '</td></tr>').join('') +
        '</tbody></table></div><div class="muted" style="font-size:0.74rem;margin-top:5px;">' + esc(cov.adviceAr) + '</div></div>'
      : '';
    b.innerHTML = statusHtml + rows.join('') + covHtml;
    if (totalAllQ > 0 && title) {
      const pubBtn = makeBtn('اعتماد ونشر الاختبار الآن 🚀', 'btn-primary btn-block', () => { closeModal('modal-sheet'); void AppFacade.publishExam(); });
      pubBtn.style.marginTop = '12px';
      b.appendChild(pubBtn);
    }
    $('modal-sheet')?.classList.remove('hidden');
  },
  publishExam: async () => {
    if (isPublishingExam) { toast('جارٍ نشر الاختبار بالفعل — انتظر لحظة...', 'info'); return; }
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
    const preNet = checkConnectivityBeforeHeavyUpload();
    if (!preNet.ok || isEffectivelyOffline()) {
      const saveLoc = await askConfirmAsync(
        '✈️ حفظ الاختبار محلياً للعمل أوفلاين',
        preNet.reasonAr + '\n\nهل تريد حفظ هذا الاختبار محلياً الآن لطباعته A4 أوفلاين بدون إنترنت؟',
        'حفظ محلياً أوفلاين'
      );
      if (saveLoc) {
        const localId = 'LOCAL_' + Date.now().toString(36).toUpperCase();
        const totalQs = appState.isMultiLevel
          ? (appState.draftLevels.L1.length + appState.draftLevels.L2.length + appState.draftLevels.L3.length)
          : appState.draftQuestions.length;
        appState.exams.unshift({
          examId: localId, title, subject: payload.subject, grade: payload.grade,
          durationMin: payload.durationMin, status: 'active', isMultiLevel: payload.isMultiLevel,
          levels: payload.levels, questions: payload.questions, questionCount: totalQs,
          submissionsCount: 0, antiCheat: ac
        });
        saveExamsCache(); renderAllData();
        logPersonalActivity('حفظ اختبار محلي أوفلاين: ' + title);
        toast('✅ تم حفظ الاختبار محلياً أوفلاين — يمكنك طباعته A4 من بنك الاختبارات!', 'ok');
      }
      isPublishingExam = false;
      return;
    }
    isPublishingExam = true;
    setBusy(true, 'جارٍ النشر وتوليد الرابط والـ QR...');
    try {
      const res = await cloudPost(payload, 30000);
      const eid = String(res.examId || '');
      resetExamBuilderClean(true);
      await syncAll(false);
      openQrModal(title, buildExamLink(eid), { examId: eid, title, subject: payload.subject, grade: payload.grade, durationMin: payload.durationMin, status: 'active' as const, isMultiLevel: payload.isMultiLevel, questionCount: 0, submissionsCount: 0, antiCheat: ac });
    } catch (err) { toast((err as Error).message); } finally { isPublishingExam = false; setBusy(false); }
  },
  copyQrLink: () => void copyText($<HTMLInputElement>('qr-link')?.value || '', 'تم نسخ الرابط القصير.'),
  shareQrInvite: () => { const ex = appState.qrExamObj; void sharePlainText(ex ? ex.title : 'اختبار', ex ? buildInviteMsg(ex) : ($<HTMLInputElement>('qr-link')?.value || '')); },
  // Results & Tools
  setResultsView: (v: 'papers' | 'classes' | 'analytics' | 'lms') => {
    appState.resultsView = v;
    saveWorkspacePrefs({ lastResultsView: v });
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
        const b64 = (m.split(':')[1] || '').split('.')[0];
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
      await runWithCleanAwardInputs(async () => {
      for (let ti = 0; ti < tops.length; ti++) {
        const r = tops[ti];
        setBusy(true, 'جارٍ تصدير شهادة المتفوق (' + (ti + 1) + ' / ' + tops.length + ')...');
        const arch = r.levelId === 'L1' ? (appState.settings.defaultCertL1 || 'growth_sprout') : r.levelId === 'L2' ? (appState.settings.defaultCertL2 || 'royal_marble_gold') : (appState.settings.defaultCertL3 || 'andalus_emerald_gold');
        const o = await captureOpticalCertificate('single', r, arch, '1:1', 0, 'image/jpeg', 2);
        pages.push({ bytes: dataUrlToUint8(o.dataUrl), w: o.W, h: o.H });
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 16)));
      }
      });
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
      await runWithCleanAwardInputs(async () => {
      for (let pi = 0; pi < passed.length; pi++) {
        const r = passed[pi];
        setBusy(true, 'جارٍ تصدير شهادة الناجح (' + (pi + 1) + ' / ' + passed.length + ')...');
        const arch = r.levelId === 'L1' ? (appState.settings.defaultCertL1 || 'growth_sprout') : r.levelId === 'L2' ? (appState.settings.defaultCertL2 || 'royal_marble_gold') : (appState.settings.defaultCertL3 || 'andalus_emerald_gold');
        const o = await captureOpticalCertificate('single', r, arch, '1:1', 0, 'image/jpeg', 2);
        pages.push({ bytes: dataUrlToUint8(o.dataUrl), w: o.W, h: o.H });
        await new Promise((res) => requestAnimationFrame(() => setTimeout(res, 16)));
      }
      });
      const pdf = buildPdfUint8FromJpegPages(pages);
      setBusy(false);
      await shareBase64File('Tawhid_Passing_Students.pdf', uint8ToBase64Chunked(pdf), 'application/pdf', 'بطاقات الناجحين', 'بطاقات جميع الناجحين (' + passed.length + ')');
    } catch (_) { setBusy(false); toast('تعذّر التصدير.'); }
  },
  // Awards (Unified Optical DOM/SVG Engine v5.0)
  renderAwardNow,
  onAwardSkillChange: () => { appState.awardSkillBadge = $<HTMLSelectElement>('aw-skill-sel')?.value || 'نجم التحسّن والتفوّق'; renderAwardNow(); },
  applyAwardPraisePreset: () => { const v = $<HTMLSelectElement>('aw-praise-sel')?.value || ''; const n = $<HTMLInputElement>('aw-note'); if (v && n) { n.value = v; renderAwardNow(); } },
  stepAwardPage: (d: number) => {
    const gt = appState.awardTarget as { list?: StudentResult[] } | null;
    const pages = Math.max(1, Math.ceil(((gt?.list) || []).length / 8));
    const nx = appState.awardPage + d;
    if (nx >= 0 && nx < pages) { appState.awardPage = nx; renderAwardNow(); }
  },
  toggleAwardHideScore: () => { appState.awardHideScore = Boolean($<HTMLInputElement>('aw-hide-score')?.checked); renderAwardNow(); },
  generateHybridAwardSceneAI: async () => {
    const scId = $<HTMLSelectElement>('aw-hybrid-scene')?.value || 'cinematic_gold';
    const sc = AWARD_HYBRID_SCENES.find((s) => s.id === scId) || AWARD_HYBRID_SCENES[0];
    const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
    const ar = ratio === '4:5' ? '3:4' : (ratio === 'a4_land' ? '4:3' : '1:1');
    const examT = ($<HTMLInputElement>('aw-exam-title')?.value || 'التوحيد وأصول الدين').trim();
    const prompt =
      sc.prompt +
      ', honoring academic excellence in "' + examT +
      '", STRICTLY ZERO humans, ZERO faces, ZERO women, ZERO living creatures, ZERO animals, ZERO statues, ZERO text, ZERO letters, ZERO numbers, ZERO watermarks, 8k luxury masterwork';
    setBusy(true, '🎬 المحرّك الهجين: الذكاء يرسم خلفية تكريم 3D فاخرة...');
    try {
      const out = await generateImageWithGemini(prompt, (m) => setBusy(true, m), ar);
      appState.awardBgDataUrl = out.dataUrl;
      await idbPut('kv', { key: 'award_bg', dataUrl: out.dataUrl, updatedAt: Date.now() });
      const im = new Image();
      im.onload = () => {
        appState.awardBgImg = im;
        renderAwardNow();
        toast('✨ تم دمج خلفية التكريم 3D بالذكاء (' + out.provider + ') — خط عربي نقي 100%!', 'ok');
      };
      im.src = out.dataUrl;
    } catch (err) {
      toast('❌ ' + (err as Error).message, 'err');
    } finally {
      setBusy(false);
    }
  },
    clearAwardBackdrop: async () => { appState.awardBgImg = null; appState.awardBgDataUrl = ''; await idbDelete('kv', 'award_bg'); renderAwardNow(); toast('تمت إزالة الخلفية.'); },
  copyNeonAwardPrompt: () => void copyText('Create a luxury award certificate 3D background: midnight-cobalt velvet and brushed 24K gold framing around outer edges, dramatic spotlight, wide clean center for Arabic typography, STRICTLY ZERO humans, ZERO faces, ZERO women, ZERO living creatures, ZERO text, ZERO letters, ZERO numbers. Aspect ratio: ' + ($<HTMLSelectElement>('aw-ratio')?.value || '1:1'), 'تم نسخ وصف خلفية التكريم لـ Gemini Neon!'),
  shareAwardPng: async () => {
    if (!appState.awardTarget) return;
    const q = getPreferredExportQuality('aw-export-res');
    const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
    const { W, H } = dimsForRatio(ratio);
    const pr = resolveExportPixelRatio(W, H, q);
    setBusy(true, 'جارٍ تصدير الشهادة بدقة ' + q.toUpperCase() + ' فائقة...');
    try {
      const o = await captureOpticalCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage, 'image/png', pr);
      setBusy(false);
      const isJpg = o.dataUrl.startsWith('data:image/jpeg');
      const outMime = isJpg ? 'image/jpeg' : 'image/png';
      const outExt = isJpg ? 'jpg' : 'png';
      const stuRef = appState.awardMode === 'single' ? (appState.awardTarget as StudentResult) : null;
      const fname = stuRef ? buildCleanAwardFilename(stuRef.studentName, outExt) : ('Tawhid_Cert_' + o.W + 'x' + o.H + '.' + outExt);
      if (stuRef) void recordIssuedAwardToArchive(stuRef, appState.awardArch, buildAwardSerialId(stuRef));
      toast('الشهادة جاهزة بدقة ' + o.W + '×' + o.H);
      await shareBase64File(fname, (o.dataUrl.split(',')[1] || ''), outMime, appState.settings.schoolName, appState.awardMode === 'journey' ? 'مسار تطور الطالب' : 'شهادة تقدير');
    } catch (_) { setBusy(false); toast('تعذّرت المشاركة.'); }
  },
  downloadAwardPng: async () => {
    if (!appState.awardTarget) return;
    const q = getPreferredExportQuality('aw-export-res');
    const ratio = $<HTMLSelectElement>('aw-ratio')?.value || '1:1';
    const { W, H } = dimsForRatio(ratio);
    const pr = resolveExportPixelRatio(W, H, q);
    setBusy(true, 'جارٍ حفظ الشهادة بدقة ' + q.toUpperCase() + ' فائقة...');
    try {
      const o = await captureOpticalCertificate(appState.awardMode, appState.awardTarget, appState.awardArch, ratio, appState.awardPage, 'image/png', pr);
      const stuRef = appState.awardMode === 'single' ? (appState.awardTarget as StudentResult) : null;
      const fname = stuRef ? buildCleanAwardFilename(stuRef.studentName, 'png') : ('Tawhid_Cert_' + q.toUpperCase() + '_' + o.W + 'x' + o.H + '.png');
      if (stuRef) void recordIssuedAwardToArchive(stuRef, appState.awardArch, buildAwardSerialId(stuRef));
      triggerBlobDownload(new Blob([dataUrlToUint8(o.dataUrl) as BlobPart], { type: 'image/png' }), fname);
      toast('تم حفظ الشهادة بدقة حقيقية: ' + o.W + '×' + o.H + ' (' + q.toUpperCase() + ') ✓');
    } finally { setBusy(false); }
  },
  shareAwardPdf: async () => {
    if (!appState.awardTarget) return;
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
  setSettingsView: (v: 'ai' | 'exams' | 'studio' | 'rosters' | 'look' | 'exp') => {
    appState.settingsView = v;
    const sIn = $<HTMLInputElement>('set-search-in');
    if (sIn && sIn.value) {
      sIn.value = '';
      document.querySelectorAll<HTMLElement>('#page-settings .set-card').forEach((c) => c.classList.remove('hidden'));
    }
    (['ai', 'exams', 'studio', 'rosters', 'look', 'exp'] as const).forEach((k) => {
      $('set-t-' + k)?.classList.toggle('active', k === v);
      $('set-v-' + k)?.classList.toggle('hidden', k !== v);
    });
    const grp = v === 'rosters' ? 'exams' : (v === 'studio' ? 'ai' : v);
    document.querySelectorAll<HTMLButtonElement>('#set-admin-cards .set-admin-card').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-ac-group') === grp);
    });
    if (v === 'ai' || v === 'look') refreshSyncLiveCard();
    if (v === 'look') { void refreshStorageMeter(); }
    if (v === 'rosters') { dirtyTabs.settings_rosters = false; renderRosters(); }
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
    appState.settings.fontSize = (($<HTMLSelectElement>('set-font-sz')?.value) as 'sm' | 'md' | 'lg' | 'comfort') || 'md';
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
  applyDisplayLive: () => { appState.settings.fontSize = (($<HTMLSelectElement>('set-font-sz')?.value) as 'sm' | 'md' | 'lg' | 'comfort') || 'md'; saveSettingsOnly(); applyThemeAndHeader(); },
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
  pinDefaultAwardArch: (archId: AwardArchId) => pinDefaultAwardArch(archId),
  getPinnedDefaultAwardArch: () => getPinnedDefaultAwardArch(),
  openVisualReportsStudio: (tab?: ReportStudioTab, studentName?: string, levelId?: LevelId, examId?: string) => {
    openVisualReportsStudioModal({ tab, studentName, levelId, examId });
  },
  exportReportsExcelCsv: (lv?: LevelId | 'all') => exportReportsExcelCsv(lv || 'all'),
  exportFullReportsBooklet: () => exportFullPrintableReportsBooklet(),
  setAnalyticsLevelScope: (lv: '' | LevelId) => {
    haptic();
    analyticsLevelScope = lv;
    renderAnalyticsView();
  },
  shareAnalyticsChartPng: async (kind: 'trend' | 'dist') => {
    const cv = $<HTMLCanvasElement>(kind === 'trend' ? 'an-trend-canvas' : 'an-canvas');
    if (!cv) { toast('افتح تبويب التقارير أولاً.', 'warn'); return; }
    try {
      const dataUrl = cv.toDataURL('image/jpeg', 0.92);
      const b64 = dataUrl.split(',')[1] || '';
      const fname = kind === 'trend' ? 'مسار_تطور_الاختبارات.jpg' : 'توزيع_الدرجات_والمستويات.jpg';
      const ttl = kind === 'trend' ? 'المسار الزمني لأداء الاختبارات' : 'توزيع الدرجات والمستويات';
      await shareBase64File(fname, b64, 'image/jpeg', ttl, ttl + ' — ' + appState.settings.schoolName);
    } catch (_) {
      toast('تعذّرت مشاركة الرسم البياني.', 'err');
    }
  },
  runHomeNextAction: () => { haptic(); homeNextActionFn(); },
  buildSpacedReviewExam: () => buildSpacedReviewExam(),
  autoBalanceBloomQuestions: () => void autoBalanceBloomQuestions(),
  setPsychoFilter: (f: 'all' | 'weak' | 'strong') => { haptic(); activePsychoFilter = f; renderAnalyticsView(); },
  shareWeeklyExecutiveDigest: () => shareWeeklyExecutiveDigest(),
  shareWeeklyDigestCard: () => void shareWeeklyDigestCard(),
  shareAttendanceHonorCard: async () => {
    setBusy(true, 'جارٍ تصميم لوحة شرف الحضور والنجوم السلوكية (HD)...');
    try {
      const card = await renderAttendanceHonorCard({ scale: 1.5, ratio: '4:5', theme: 'light' });
      setBusy(false);
      await shareBase64File(card.filename, card.b64Data, card.mime, card.title, card.title + ' — ' + appState.settings.schoolName);
    } catch (_) {
      setBusy(false);
      toast('تعذّر تجهيز بطاقة الحضور والنجوم.', 'err');
    }
  },
  markRemainingAbsent: () => {
    const { dateStr, rosterId, names } = getLmsRosterContext();
    if (!names.length) { toast('لا يوجد طلاب في القائمة.', 'warn'); return; }
    const rec = getOrCreateAttendance(dateStr, rosterId);
    let marked = 0;
    names.forEach((nm) => {
      const st = getStudentAttendanceStatus(rec, nm);
      if (st !== 'present' && st !== 'late' && st !== 'absent') {
        setStudentAttendanceStatus(dateStr, rosterId, nm, 'absent');
        marked++;
      }
    });
    renderAttendanceLms();
    toast(marked > 0 ? ('تم تسجيل ' + marked + ' طالباً غير محضّر كغائب ✓') : 'جميع الطلاب تم تسجيل حالتهم بالفعل.', marked > 0 ? 'ok' : 'info');
  },
  shareDailyAbsenceAlert: () => {
    const { dateStr, rosterId, rosterName, names } = getLmsRosterContext();
    if (!names.length) { toast('لا يوجد طلاب في القائمة.', 'warn'); return; }
    const rec = getOrCreateAttendance(dateStr, rosterId);
    const absents = names.filter((nm) => getStudentAttendanceStatus(rec, nm) === 'absent');
    if (!absents.length) { toast('✅ ممتاز! لا يوجد غائبون مسجّلون في تاريخ ' + dateStr + '.', 'ok'); return; }
    const msg = [
      '📢 *تنبيه الغياب اليومي — ' + (appState.settings.schoolName || DEFAULTS.schoolName) + '*',
      '📅 التاريخ: ' + dateStr + ' • القائمة: ' + rosterName,
      'الطلاب الغائبون اليوم (' + absents.length + '):',
      ...absents.map((nm, i) => (i + 1) + '. ' + nm),
      '',
      'نرجو التواصل للاطمئنان على أبنائنا الطلبة.',
      'إشراف: ' + (appState.settings.signature || DEFAULTS.signature)
    ].join('\n');
    void sharePlainText('تنبيه الغياب اليومي — ' + dateStr, msg);
  },
  shareTermExecutiveCard: async () => {
    setBusy(true, 'جارٍ تصميم بطاقة الحصاد الفصلي التنفيذي الشامل (HD)...');
    try {
      const card = await renderTermExecutiveSummaryCard({ scale: 1.5, ratio: '4:5', theme: 'light' });
      setBusy(false);
      await shareBase64File(card.filename, card.b64Data, card.mime, card.title, card.title + ' — ' + appState.settings.schoolName);
    } catch (_) {
      setBusy(false);
      toast('تعذّر تجهيز بطاقة الحصاد الفصلي.', 'err');
    }
  },
  openTeacherCommandGuideModal: () => {
    const t = $('ms-title'), b = $('ms-body');
    if (!t || !b) return;
    t.textContent = '📖 دليل المعلم السريع واختصارات Tawhid OS 2027 (v110.0)';
    const sections: Array<[string, string]> = [
      ['🎨 1. الجمالية والألوان والـ 3D', '24 سمة متوازنة التباين، تبديل فوري من زر ⚡، و23 أيقونة 3D خارجية.'],
      ['🧭 2. الوضوح التام', 'بطاقة «القرار التالي الآن» ومؤشر هدف 85% أعلى الرئيسية + شريط الصرامة الإحصائية KR-20 ومصفوفة السرعة والدقة.'],
      ['⚡ 3. السهولة الكاملة', 'حفظ مزدوج تلقائي لبوابة الطالب + قفز ذكي للأسئلة الناقصة + تحضير/تغييب جماعي + معايرة اختبار لمستوى آخر بضغطة.'],
      ['🧠 4. العمق القياسي', 'مصفوفة بلوم وموازن الفهم الآلي + بنك أسئلة معايَر بالصعوبة الحقيقية + مراجعة متباعدة Leitner + محاكي الهدف القادم للطالب.'],
      ['📊 5. الغنى الواسع (16 محرّك تقارير)', 'بطاقات HD فاتحة/داكنة، مشاركة جماعية أصلية عبر Java FileProvider، سبورة الشرف الآمنة، وبوابة متابعة ولي الأمر الطولية.'],
      ['⌨️ اختصارات لوحة المفاتيح', 'Ctrl+K بحث شامل • Ctrl+S حفظ فوري • Alt+1..4 تنقّل بين التبويبات • Esc إغلاق النوافذ.']
    ];
    b.innerHTML = sections.map(([h, d]) =>
      '<div class="q-card" style="margin-bottom:8px;"><div style="font-weight:900;font-size:0.84rem;color:var(--primary);margin-bottom:3px;">' + esc(h) + '</div><div class="muted" style="font-size:0.76rem;line-height:1.55;">' + esc(d) + '</div></div>'
    ).join('');
    $('modal-sheet')?.classList.remove('hidden');
  },
    shareSubjectsBreakdownCard: async () => {
    setBusy(true, 'جارٍ تصميم مصفوفة أداء المواد الدراسية (HD)...');
    try {
      const card = await renderSubjectsBreakdownCard({ scale: 1.5, ratio: '4:5', theme: 'light' });
      setBusy(false);
      await shareBase64File(card.filename, card.b64Data, card.mime, card.title, card.title + ' — ' + appState.settings.schoolName);
    } catch (_) {
      setBusy(false);
      toast('تعذّر تجهيز مصفوفة أداء المواد.', 'err');
    }
  },
  shareParentLongitudinalLink: (nm: string, mode?: 'share' | 'copy') => shareParentLongitudinalLink(nm, mode || 'share'),
  openClassroomLeaderboardModal: () => openClassroomLeaderboardModal(),
  runQuickSyncPing: async () => {
    const bdg = $('sync-live-badge');
    const meta = $('sync-live-meta');
    if (bdg) { bdg.className = 'badge b-primary'; bdg.textContent = 'جارٍ القياس...'; }
    try {
      const p = await pingCloudLatency();
      if (p.ok) {
        if (bdg) { bdg.className = 'badge b-ok'; bdg.textContent = p.latencyMs + ' ms ✓'; }
        if (meta) meta.textContent = '✅ السحابة مستجيبة (' + p.latencyMs + ' ms • خادم v' + p.version + ') • ' + formatSyncFreshnessAr(getLastSyncIso(), false);
        toast('✅ سرعة اتصال السحابة ممتازة: ' + p.latencyMs + ' ms', 'ok');
      } else {
        if (bdg) { bdg.className = 'badge b-bad'; bdg.textContent = 'غير متصل'; }
        if (meta) meta.textContent = '⚠️ تعذّر الوصول إلى خادم Google Apps Script — تحقق من الرابط والإنترنت.';
        toast('⚠️ تعذّر الاتصال بالخادم السحابي.', 'warn');
      }
    } catch (err) {
      if (bdg) { bdg.className = 'badge b-bad'; bdg.textContent = 'خطأ'; }
      toast('❌ ' + explainSyncErrorAr(err), 'err');
    }
  },
  openQuickBoltMenu: () => {
    haptic();
    const t = $('ms-title'), b = $('ms-body');
    if (!t || !b) return;
    t.textContent = '⚡ إجراءات سريعة بلمسة واحدة';
    b.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'rep-hub-grid';
    const items: Array<[string, string, () => void]> = [
      ['📝 إنشاء اختبار جديد', 'توليد 3 مستويات بالذكاء', () => { closeModal('modal-sheet'); AppFacade.quickLaunchExam(); }],
      ['📊 استوديو التقارير HD', 'مشاركة صور فردية وجماعية', () => { openVisualReportsStudioModal({ tab: 'batch' }); }],
      ['🔄 مزامنة سحابية فورية', 'جلب أحدث نتائج الطلاب الآن', () => { closeModal('modal-sheet'); void syncAll(true); }],
      ['🔍 بحث شامل سريع', 'طالب، اختبار، أو بطاقة', () => { AppFacade.openGlobalSearch(); }],
      ['👥 سجل الطلاب', 'التقييم التراكمي والترتيب', () => { closeModal('modal-sheet'); goTab('results'); AppFacade.setResultsView('classes'); }],
      ['🏆 شهادات التكريم', 'توليد ومشاركة فورية', () => { closeModal('modal-sheet'); AppFacade.openDemoAwardStudio(); }],
      ['🎓 الحصاد الفصلي HD', 'بطاقة تنفيذية شاملة', () => { closeModal('modal-sheet'); void AppFacade.shareTermExecutiveCard(); }],
      ['📖 دليل المعلم والاختصارات', 'خريطة المزايا واختصارات اللوحة', () => { AppFacade.openTeacherCommandGuideModal(); }]
    ];
    items.forEach(([title, sub, fn]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rep-hub-btn';
      btn.innerHTML = '<strong>' + title + '</strong><span>' + sub + '</span>';
      btn.onclick = fn;
      grid.appendChild(btn);
    });
    b.appendChild(grid);
    const thStrip = document.createElement('div');
    thStrip.id = 'bolt-theme-strip';
    thStrip.className = 'bolt-theme-strip';
    const quickThemes: Array<[string, string, string]> = [
      ['royal-sand-3d', 'الكهرماني', '#C96A1B'],
      ['teal-mosque', 'الفيروزي', '#14B8A6'],
      ['royal-burgundy', 'العنّابي', '#9F1239'],
      ['sapphire-studio', 'الياقوتي', '#2563EB']
    ];
    quickThemes.forEach(([tid, tlbl, dot]) => {
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'bolt-th-btn' + (appState.settings.theme === tid ? ' active' : '');
      tb.innerHTML = '<span class="bolt-th-dot" style="background:' + dot + ';"></span><span>' + tlbl + '</span>';
      tb.onclick = () => {
        haptic();
        appState.settings.theme = tid;
        saveSettingsOnly();
        applyThemeAndHeader();
        closeModal('modal-sheet');
        toast('🎨 السمة: ' + tlbl, 'ok');
      };
      thStrip.appendChild(tb);
    });
    b.appendChild(thStrip);
    $('modal-sheet')?.classList.remove('hidden');
  },
  quickFilterBank: (statusVal: 'all' | 'active' | 'closed' | 'archived') => {
    const sel = $<HTMLSelectElement>('bank-filter');
    if (sel) sel.value = statusVal;
    renderBank();
  },
  pinCurrentAwardTemplate: () => {
    if (appState.awardMode !== 'single') { toast('افتح بطاقة فردية لاعتماد قالبها كافتراضي.', 'info'); return; }
    pinDefaultAwardArch(appState.awardArch);
  },
  shareCurrentAwardToParent: () => {
    if (appState.awardMode !== 'single' || !appState.awardTarget) { toast('افتح بطاقة طالب فردية أولاً.', 'info'); return; }
    shareParentReport(appState.awardTarget as StudentResult);
    renderResults();
  },
  quickFilterResultsGrade: (gradeVal: string) => {
    const sel = $<HTMLSelectElement>('res-grade-sel');
    if (sel) sel.value = sel.value === gradeVal ? 'all' : gradeVal;
    renderResults();
  },
  setStudentQuickFilter: (flt: StudentQuickFilter) => {
    activeStudentQuickFilter = flt;
    renderAutoClasses();
  },
  openBulkParentPhonesModal: () => {
    const t = $('ms-title'), b = $('ms-body');
    if (!t || !b) return;
    t.textContent = '📞 استيراد أرقام واتساب أولياء الأمور دفعةً واحدة';
    b.innerHTML =
      '<p class="muted" style="font-size:0.78rem;margin-bottom:8px;">اكتب أو الصق كل طالب في سطر بصيغة: <strong>الاسم - الرقم</strong> (يدعم الأرقام العربية والدولية مثل +963-944-123456):</p>' +
      '<div class="field"><textarea id="bulk-phones-in" class="textarea" style="min-height:150px;" placeholder="خالد جمال قطريب - 0944123456&#10;إبراهيم جمال قطريب - +963944654321"></textarea></div>';
    b.appendChild(makeBtn('💾 حفظ وربط الأرقام بالطلاب', 'btn-success btn-block btn-sm', () => {
      const raw = ($<HTMLTextAreaElement>('bulk-phones-in')?.value || '').trim();
      if (!raw) { toast('الصق سطراً واحداً على الأقل.', 'warn'); return; }
      const out = importParentPhonesBulk(raw);
      closeModal('modal-sheet');
      renderAutoClasses();
      toast('✅ تم ربط ' + out.updated + ' رقم ولي أمر' + (out.skipped ? (' (تخطي ' + out.skipped + ' سطر غير مكتمل)') : '') + '!', out.updated > 0 ? 'ok' : 'warn');
    }));
    $('modal-sheet')?.classList.remove('hidden');
  },
  exportBackupJSON: () => {
    void downloadVerifiedBackupFile();
  }
};

(window as unknown as { App: typeof AppFacade }).App = AppFacade;

async function boot(): Promise<void> {
  const bootT0 = performance.now();
  installGlobalErrorLogger();
  window.addEventListener('pagehide', () => { flushExamDraftNow(); flushCardDraftNow(); flushExperienceSettingsNow(); revokeAllTrackedObjectUrls(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      stopLiveRadar();
      suspendAudioEngineForBackground();
      flushExamDraftNow();
      flushCardDraftNow();
      flushExperienceSettingsNow();
    } else if (document.visibilityState === 'visible') {
      const proj = $('modal-projector');
      if (proj && !proj.classList.contains('hidden')) void acquireScreenWakeLock();
      if (
        Date.now() - lastAutoSyncAtMs > 20000 &&
        !isSyncingCloud &&
        !isEffectivelyOffline() &&
        Boolean(String(appState.settings.adminKey || '').trim())
      ) {
        void syncAll(false, { resultsOnly: true });
      }
    }
  });
  const root = $('app-root');
  if (root) root.innerHTML = buildShellMarkup();

  window.addEventListener('error', (e) => appState.runtimeErrors.push(String(e.message || e)));
  installKeyboardViewportGuard();
  window.addEventListener('online', () => {
    $('net-dot')?.classList.remove('off');
    if (appState.offlineQueue.length > 0) {
      void flushOfflineQueue().then((n) => {
        if (n > 0) toast('✅ تمت مزامنة ' + n + ' عملية معلّقة تلقائياً فور عودة الإنترنت.');
      });
    }
  });
  window.addEventListener('offline', () => $('net-dot')?.classList.add('off'));

  runBootStorageSelfHeal();
  onAppEvent('settings', () => { applyThemeAndHeader(); });
  loadAllLocal();
  await hydrateAllFromIDB();
  void ensureStorageSchemaVersion();
  installIdleAutoLock();
  void isMonthlyBackupReminderDue().then((due) => { if (due) toast('🕒 مرّ أكثر من 30 يوماً على آخر نسخة احتياطية خارجية — يُنصح بحفظ نسخة الآن.', 'warn'); });
  await loadExamDraftLocal();
  void purgeExpiredAiCache();
  void hydrateDeadModels();
  ['modal-sheet', 'modal-award', 'modal-qr', 'modal-bulk', 'modal-offline'].forEach((mid) => {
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
  try {
    if (!localStorage.getItem('tawhid_v94_theme_migrated_v1')) {
      appState.settings.theme = 'royal-sand-3d';
      saveSettingsOnly();
      localStorage.setItem('tawhid_v94_theme_migrated_v1', '1');
    }
  } catch (_) {}
  applyThemeAndHeader();
  populateSettingsForm();
  applyStartTabPillsUI();
  populateAwardPraiseLibrarySelect('');
  if (navigator.onLine === false) $('net-dot')?.classList.add('off');

  if (appState.settings.schoolLogoDataUrl) { const im = new Image(); im.onload = () => { appState.cachedLogoImg = im; }; im.src = appState.settings.schoolLogoDataUrl; }
  if (appState.settings.signatureDataUrl) { const im = new Image(); im.onload = () => { appState.cachedSigImg = im; }; im.src = appState.settings.signatureDataUrl; }
  if (appState.settings.appPinHash) $('app-lock')?.classList.remove('hidden');

  initSignaturePad();
  renderAllData();
  refreshSyncLiveCard();
  updateStep1Estimator();
  ['ex-qcount', 'ex-duration', 'ex-multi'].forEach((id) => $(id)?.addEventListener('input', updateStep1Estimator));
  void initCardStudio();
  installSafeMobileNavigation();
  bindPersistentCollapsibles([
    ['home-insights-drawer', 'home_insights'],
    ['home-tools-drawer', 'home_tools'],
    ['res-adv-filters-drawer', 'res_adv_filters'],
    ['aw-praise-details', 'aw_praise']
  ]);
  installPullToRefresh();
  initNeonTitan3DTilt();
  void purgeOldShareCacheFiles();
  const wsBoot = loadWorkspacePrefs();
  if (wsBoot.lastResultsMode) resultsDisplayMode = wsBoot.lastResultsMode;
  registerExperienceNavigator((tabId) => goTab(tabId));
  registerToastFeedbackHook((tone) => {
    if (tone === 'ok') { playAppSound('success'); triggerHapticPattern('short', 'interactions'); }
    else if (tone === 'warn') { playAppSound('warn'); triggerHapticPattern('double', 'alerts'); }
    else if (tone === 'err') { playAppSound('error'); triggerHapticPattern('strong', 'alerts'); }
  });
  logPersonalActivity('تشغيل التطبيق بنجاح (v110.0)');
  void initOfflineFirstManager(() => void syncAll(false));
  void initDashboardPrefs();
  void initExperienceEngine().then(() => { renderHomeLiveWidgets(); renderHomeSmartBrief(); renderExperienceCenterUI(); void maybeRunDailyAutoSnapshot(); });

  const ab = await idbGet<{ key: string; dataUrl: string }>('kv', 'award_bg');
  if (ab?.dataUrl) {
    appState.awardBgDataUrl = ab.dataUrl;
    const im = new Image(); im.onload = () => { appState.awardBgImg = im; }; im.src = ab.dataUrl;
  }

  // Bind ALL file pickers cleanly
  $<HTMLInputElement>('home-file')?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    void handleFilesToTarget(inp.files, appState.examFiles, () => {
      const oldTxt = ($<HTMLTextAreaElement>('ex-source')?.value || '').trim();
      if (oldTxt.length >= 20) setExamSourceMode('files_only');
      renderExamFileChips();
      goTab('exams'); AppFacade.setExamsView('create'); AppFacade.setExamStep(1);
    });
    inp.value = '';
  });
  $<HTMLInputElement>('ex-file')?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    void handleFilesToTarget(inp.files, appState.examFiles, () => {
      const oldTxt = ($<HTMLTextAreaElement>('ex-source')?.value || '').trim();
      if (oldTxt.length >= 20) {
        setExamSourceMode('files_only');
        toast('📷 تم تفعيل «من المرفق فقط» تلقائياً لمنع تداخل النص القديم!', 'info');
      }
      renderExamFileChips();
    });
    inp.value = '';
  });
  $<HTMLInputElement>('cs-ai-file')?.addEventListener('change', (e) => {
    const inp = e.target as HTMLInputElement;
    const ref = getCardFilesRef();
    void handleFilesToTarget(inp.files, ref, () => setCardFiles(ref));
    inp.value = '';
  });
  $<HTMLInputElement>('cs-hero-upload')?.addEventListener('change', (e) => {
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
      void (async () => {
        try {
          let p = JSON.parse(String(r.result || '{}')) as Record<string, unknown>;
          if (isEncryptedBackupEnvelope(p)) {
            const pass = await askPrompt({
              title: '🔐 ملف نسخة احتياطية مشفّرة (AES-256-GCM)',
              message: 'أدخل كلمة مرور فك التشفير لفتح النسخة:',
              placeholder: 'كلمة المرور...',
              inputType: 'password',
              okText: 'فك التشفير'
            });
            if (!pass) { toast('تم إلغاء فك التشفير.', 'info'); return; }
            p = (await decryptBackupEnvelope(p, pass)) as unknown as Record<string, unknown>;
          }
          const rep = validateBackupObject(p);
          if (!rep.valid) { toast('❌ ' + (rep.error || 'ملف غير صالح.'), 'err'); return; }
          const diff = computeBackupDiffSummary(p);
          const mergeMode = await askConfirmAsync(
            'اختر طريقة الاستعادة (مقارنة البيانات)',
            'النسخة تحتوي (' + rep.counts.exams + ' اختبار • ' + rep.counts.results + ' نتيجة • ' + rep.counts.rosters + ' صف • ' + rep.counts.cards + ' بطاقة).\n' +
            'الجديد غير الموجود لديك: +' + diff.newExams + ' اختبار، +' + diff.newResults + ' نتيجة، +' + diff.newRosters + ' صف.\n\n' +
            'اضغط «دمج آمن» لإضافة الجديد دون مسح بياناتك الحالية، أو «إلغاء» للاستبدال الكامل.',
            'دمج آمن (بدون حذف الحالي)'
          );
          if (mergeMode) {
            await saveLocalBackupSnapshot('أمان تلقائي قبل الدمج');
            const mRes = await applyMergeBackupRestore(p);
            await initCardStudio();
            renderAllData();
            logPersonalActivity('استعادة بالدمج الآمن (+' + mRes.addedExams + ' اختبار، +' + mRes.addedResults + ' نتيجة)');
            toast('✅ تم الدمج الآمن (+' + mRes.addedExams + ' اختبار، +' + mRes.addedResults + ' نتيجة)!', 'ok');
            return;
          }
          const ok = await askConfirmAsync(
            'تأكيد استعادة النسخة الاحتياطية الموثّقة (استبدال كامل)',
            'سيتم استعادة (' + rep.counts.exams + ' اختبار • ' + rep.counts.results + ' نتيجة • ' + rep.counts.rosters + ' صف • ' + rep.counts.cards + ' بطاقة). سيُحفظ أولاً نسخة أمان تلقائية لبياناتك الحالية قبل الاستبدال.',
            'نعم، استعادة آمنة'
          );
          if (!ok) { toast('تم إلغاء الاستعادة — بياناتك الحالية لم تُمس.', 'info'); return; }
          await saveLocalBackupSnapshot('أمان تلقائي قبل الاستعادة');
          await applyValidatedBackupRestore(p);
          await initExperienceEngine(); await initCardStudio();
          applyThemeAndHeader(); populateSettingsForm(); renderAllData();
          logPersonalActivity('استعادة نسخة احتياطية موثّقة');
          toast('✅ تمت الاستعادة الموثّقة بنجاح (مع حفظ نقطة أمان سابقة)!', 'ok');
        } catch (_) { toast('❌ ملف غير صالح.', 'err'); }
      })();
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
      if ($('page-studio')?.classList.contains('active')) undoCardEdit();
      else if ($('page-exams')?.classList.contains('active') && lastDeletedQuestion) AppFacade.undoDeletedQuestion();
    },
    onRedo: () => {
      if ($('page-studio')?.classList.contains('active')) redoCardEdit();
    },
    onQuickSave: () => {
      const act = document.querySelector('.page.active')?.id || '';
      if (act === 'page-studio') void saveCurrentCardDeck();
      else if (act === 'page-settings') AppFacade.saveSettings();
      else if (act === 'page-exams') { flushExamDraftNow(); toast('💾 تم حفظ مسودة الاختبار فوراً.', 'ok'); }
      else { void saveLocalBackupSnapshot('حفظ سريع Ctrl+S').then(() => toast('💾 تم حفظ نقطة أمان سريعة في الخزنة.', 'ok')); }
    },
    onSwitchTab: (tabId: string) => goTab(tabId),
    onCloseTopModal: () => {
      const order = ['modal-prompt', 'modal-confirm', 'modal-projector', 'modal-sheet', 'modal-award'];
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

  const prefTab = getStartTabPref();
  if (prefTab !== 'home') goTab(prefTab);
  bootDurationMs = Math.max(1, Math.round(performance.now() - bootT0));
  window.setInterval(() => {
    if (
      document.visibilityState === 'visible' &&
      lastActiveTabId === 'results' &&
      !isSyncingCloud &&
      !isEffectivelyOffline() &&
      Boolean(String(appState.settings.adminKey || '').trim()) &&
      Date.now() - lastAutoSyncAtMs > 40000
    ) {
      void syncAll(false, { resultsOnly: true });
    }
  }, 45000);
  void syncAll(false, { forceFull: true });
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
