export type LevelId = 'L1' | 'L2' | 'L3';
export type QuestionType = 'mcq' | 'tf' | 'short' | 'order' | 'match';
export type PosterArchId =
  | 'keynote_3d'
  | 'swiss_editorial'
  | 'visual_explainer'
  | 'arabic_editorial'
  | 'heritage_gold'
  | 'visual_roadmap'
  | 'bento_modern'
  | 'minimal_pastel'
  | 'bold_typo'
  | 'dark_neon_pro'
  | 'infographic_ribbon'
  | 'chalkboard_pro'
  | 'disney_story'
  | 'adobe_fluid'
  | 'carousel_smart';

export type AwardArchId =
  | 'crystal_slab'
  | 'harvard_diploma'
  | 'harvard_a4_landscape'
  | 'titanium_medallion'
  | 'sprout_garden'
  | 'skill_badge'
  | 'royal_laurel'
  | 'neon_champion'
  | 'minimal_nordic'
  | 'podium_honor'
  | 'exam_perfect_100'
  | 'exam_excellence_90'
  | 'exam_excellent_80'
  | 'exam_very_good_70'
  | 'exam_good_60'
  | 'exam_good_start_50'
  | 'exam_encourage_low'
  | 'exam_improvement_up'
  | 'exam_perseverance'
  | 'exam_completion'
  | 'cert_andalus_gold'
  | 'cert_damascus_silk'
  | 'cert_oxford_crest'
  | 'cert_emerald_diploma';

export interface AwardTierThresholds {
  perfect: number;
  excellence: number;
  excellent: number;
  veryGood: number;
  good: number;
  goodStart: number;
  improvementDelta: number;
}

export interface QuestionPair {
  left: string;
  right: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options: string[];
  correctIndex: number;
  correctAnswer: string;
  acceptedAnswers: string[];
  items: string[];
  pairs: QuestionPair[];
  points: number;
  bloom: string;
  skill: string;
  explanation: string;
  sourceQuote: string;
  imageUrl?: string;
  audioUrl?: string;
  subject?: string;
  unit?: string;
  levelTag?: string;
}

export interface ExamLevel {
  id: LevelId;
  label: string;
  ageRange: string;
  questions: Question[];
}

export interface AntiCheatConfig {
  maxStudentsPerDevice: number;
  allowSharedDevice: boolean;
  requireTripleName: boolean;
  allowRetake: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showTimer: boolean;
  showPoints: boolean;
  enableAudioRead: boolean;
  showScoreToStudent: boolean;
  showCardToStudent: boolean;
  showFeedbackAfterSubmit: boolean;
  showExplanation: boolean;
  practiceMode: boolean;
  maxWarnings: number;
  examPin: string;
  openAt: string;
  closeAt: string;
  customEndMessage: string;
  allowedNames: string[];
  // All 16 restored advanced backend/portal flags
  drawCount: number;
  rejectOvertimeMin: number;
  showWarmup: boolean;
  askSection: boolean;
  detectFastGuess: boolean;
  lockSessionLevel: boolean;
  countActiveSessions: boolean;
  sanitizeMathSpeech: boolean;
  perOptionAudio: boolean;
  highlightSpoken: boolean;
  slowSpeechForKids: boolean;
  autoKidsFont: boolean;
  colorKidsBadges: boolean;
  warnInAppBrowser: boolean;
  enableSfx: boolean;
  allowBackNav?: boolean;
  passMark?: number;
  perQuestionSec?: number;
  honorPledge?: boolean;
  screenWatermark?: boolean;
  delayFeedbackUntilClose?: boolean;
  lockStudentLevelFromRoster?: boolean;
}

export interface ExamRecord {
  examId: string;
  title: string;
  subject: string;
  grade: string;
  durationMin: number;
  status: 'active' | 'closed' | 'archived';
  isMultiLevel: boolean;
  passage?: string;
  levels?: ExamLevel[];
  questions?: Question[];
  questionCount: number;
  submissionsCount: number;
  activeSessions?: number;
  averagePercentage?: number;
  createdAt?: string;
  antiCheat: Partial<AntiCheatConfig>;
}

export interface ReviewItem {
  qId?: string;
  text: string;
  skill?: string;
  isCorrect: boolean;
  pointsEarned?: number;
  pointsPossible?: number;
  timeSec?: number;
  studentAnswer: string;
  correctAnswer?: string;
  explanation?: string;
  teacherNote?: string;
}

export interface StudentResult {
  submissionId: string;
  examId: string;
  examTitle: string;
  studentName: string;
  studentCode?: string;
  levelId?: string;
  score: number;
  totalPoints: number;
  percentage: number;
  gradeLabel: string;
  violations: number;
  timeSpentSec: number;
  submittedAt: string;
  review: ReviewItem[];
}

export interface Roster {
  id: string;
  name: string;
  names: string[];
}

export interface UploadedFile {
  name: string;
  mimeType: string;
  data: string;
  sizeKB: number;
}

export type DiagramType =
  | 'auto'
  | 'flow_arrows'
  | 'compare_vs'
  | 'mind_map'
  | 'cause_effect'
  | 'hierarchy_steps'
  | 'visual_cards';

export type VisualSchematicId =
  | 'auto'
  | 'none'
  | 'cycle'
  | 'balance'
  | 'pyramid'
  | 'tree'
  | 'timeline'
  | 'process'
  | 'spotlight'
  | 'shield_warn';

export interface DetectedLessonItem {
  title: string;
  scope: string;
  summary: string;
  selected: boolean;
}

export interface PosterBlock {
  title: string;
  text: string;
  example?: string;
  metric?: string;
  icon?: string;
  col?: 'right' | 'left';
}

export type PosterTextFx = 'none' | 'gold3d' | 'chrome' | 'neon' | 'glass' | 'extrude' | 'mural' | 'outline';
export type PosterLightingFx = 'none' | 'rim' | 'godrays' | 'bokeh' | 'aurora' | 'gold_dust' | 'grain';
export type PosterCardMaterial = 'default' | 'glass' | 'clay' | 'paper' | 'metal' | 'outline' | 'borderless';
export type PosterPhotoLut = 'none' | 'warm_gold' | 'crimson_luxe' | 'cinema_teal' | 'bright_pop' | 'pastel_soft' | 'noir_gold';
export type PosterScrimMode = 'smart_local' | 'full' | 'vignette' | 'none';
export type PosterBrandSigMode = 'school' | 'fb_gold' | 'camera_gold';
export type CreativeDirectorMode = 'abstract' | 'story_modest' | 'mural_3d' | 'quote_editorial';

export interface PosterFreeLayer {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
  bg?: string;
  rotate?: number;
}

export interface PosterSlide {
  layout: 'single' | 'cover' | 'slide';
  diagramType?: DiagramType;
  visualId?: VisualSchematicId;
  tag: string;
  heading: string;
  subtitle: string;
  heroStat: string;
  blocks: PosterBlock[];
  takeaway: string;
  offsetX?: number;
  offsetY?: number;
  fontScale?: number;
  bgDataUrl?: string;
  titleFont?: string;
  textFx?: PosterTextFx;
  lightingFx?: PosterLightingFx;
  cardMaterial?: PosterCardMaterial;
  photoLut?: PosterPhotoLut;
  scrimMode?: PosterScrimMode;
  bgFocusY?: 'top' | 'center' | 'bottom';
  brandSignatureMode?: PosterBrandSigMode;
  customLayers?: PosterFreeLayer[];
}

export interface BrandKit {
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  signatureDataUrl: string;
  schoolLogoDataUrl: string;
}

export interface StudioProject {
  id: string;
  title: string;
  subject: string;
  arch: PosterArchId;
  ratio: string;
  outMode: 'single' | 'carousel';
  slides: PosterSlide[];
  bgDataUrl: string;
  thumb: string;
  savedAt: string;
}

export interface AttendanceRecord {
  date: string;
  rosterId: string;
  present: string[];
  absent?: string[];
  late?: string[];
  merits: Record<string, number>;
}

export interface Settings {
  schoolName: string;
  signature: string;
  scriptUrl: string;
  portalUrl: string;
  adminKey: string;
  geminiKey: string;
  useServerGeminiKey: boolean;
  connectionMode: 'relay' | 'direct';
  geminiModel: string;
  imageModel: string;
  lastWorkingModel: string;
  theme: string;
  fontSize: 'sm' | 'md' | 'lg';
  appPinHash: string;
  schoolLogoDataUrl: string;
  signatureDataUrl: string;
  teacherStyleNotes: string;
  strictGroundingDefault: boolean;
  dualHijriDate: boolean;
  showQrVerifyOnCert: boolean;
  defaultDurationMin?: number;
  defaultQCount?: number;
  defaultQTypes?: string;
  defaultShowCard?: boolean;
  defaultSlideCount?: string;
  defaultPosterArch?: PosterArchId;
  defaultOptionCount?: number;
  defaultQuestionStyle?: string;
  defaultAllowBackNav?: boolean;
  defaultPassMark?: number;
  customLevels?: Record<LevelId, { label: string; ageRange: string }>;
  uiMode?: 'simple' | 'expert';
  ui3dCards?: boolean;
  uiTransition?: 'slide3d' | 'fade' | 'spring' | 'instant';
  uiPerfMode?: boolean;
  uiSwipeTabs?: boolean;
  autoBackupFreq?: 'off' | 'daily' | 'weekly';
  dashboardPrefs?: { quickLaunch: boolean; bento: boolean; pulse: boolean; recent: boolean };
  defaultQuestionLength?: 'short' | 'medium' | 'detailed';
  defaultDifficulty?: 'easy' | 'balanced' | 'challenging';
  defaultVocalizeL1?: boolean;
  defaultShowTimer?: boolean;
  defaultShowPoints?: boolean;
  defaultShowExplanation?: boolean;
  defaultShowFeedback?: boolean;
  defaultShuffleQuestions?: boolean;
  defaultShuffleOptions?: boolean;
  defaultCertL1?: AwardArchId;
  defaultCertL2?: AwardArchId;
  defaultCertL3?: AwardArchId;
  defaultRatio?: string;
  defaultFont?: string;
  defaultScrim?: string;
  perLevelCounts?: Record<LevelId, number>;
  customGradeLabels?: { g90: string; g80: string; g70: string; g60: string; gLow: string };
  studioPresets?: StudioBrandPreset[];
  exportQuality?: '2k' | '4k' | '8k';
  awardTierThresholds?: AwardTierThresholds;
  requireAwardApproval?: boolean;
  experience?: ExperienceSettings;
  customLauncherIconDataUrl?: string;
}

export type SoundTonePack = 'crystal' | 'marimba' | 'classic' | 'soft_chime' | 'digital' | 'oud_warm';
export type SoundEventKind = 'click' | 'success' | 'alert' | 'error' | 'nav';
export type NotificationCategory = 'exam_results' | 'sync_status' | 'backup_alerts' | 'reminders';
export type VibrationPatternId = 'short' | 'double' | 'triple' | 'long' | 'gentle' | 'strong' | 'custom';
export type WidgetStyleMode = 'compact' | 'medium' | 'detailed' | 'minimal' | 'transparent' | 'dark' | 'light';
export type WidgetCardId = 'exams' | 'results' | 'honor' | 'cards' | 'sync' | 'backup';
export type MotionStyleId = 'slide_rtl' | 'fade' | 'scale' | 'vertical' | 'none';
export type MotionSpeedId = 'fast' | 'normal' | 'relaxed';
export type SurfaceStyleId = 'classic' | 'minimal' | 'elevated3d' | 'neumorphic';
export type Depth3dLevel = 'off' | 'soft' | 'rich' | 'ultra';

export interface CustomThemePreset {
  id: string;
  name: string;
  primary: string;
  accent: string;
  radiusPx: number;
  surfaceStyle: SurfaceStyleId;
  depth3d: Depth3dLevel;
}

export interface ExperienceSettings {
  audio: {
    enabled: boolean;
    volume: number;
    tonePack: SoundTonePack;
    clicks: boolean;
    success: boolean;
    alerts: boolean;
    errors: boolean;
    navigation: boolean;
    hasCustomAudio?: boolean;
    customAudioName?: string;
  };
  notifications: {
    enabled: boolean;
    displayMode: 'banner' | 'toast' | 'system';
    categories: Record<NotificationCategory, { enabled: boolean; sound: boolean; vibrate: boolean }>;
  };
  vibration: {
    enabled: boolean;
    interactions: boolean;
    notifications: boolean;
    alerts: boolean;
    pattern: VibrationPatternId;
    customPatternStr: string;
  };
  widgets: {
    enabled: boolean;
    style: WidgetStyleMode;
    radiusPx: number;
    showExamQuick: boolean;
    showResultsPulse: boolean;
    showSyncStatus: boolean;
    showHonorQuick: boolean;
    showCardsQuick: boolean;
    showBackupStatus: boolean;
    order?: WidgetCardId[];
  };
  design: {
    customColorsEnabled: boolean;
    primaryHex: string;
    accentHex: string;
    radiusPx: number;
    surfaceStyle: SurfaceStyleId;
    depth3d: Depth3dLevel;
    customPresets: CustomThemePreset[];
  };
  motion: {
    enabled: boolean;
    style: MotionStyleId;
    speed: MotionSpeedId;
    reducedMotion: boolean;
  };
}


export interface StudioBrandPreset {
  id: string;
  name: string;
  arch: PosterArchId;
  primary: string;
  accent: string;
  font: string;
  ratio: string;
  scrim: string;
}

export interface StudentProfileMeta {
  gender?: 'm' | 'f';
  parentPhone?: string;
  parentName?: string;
  note?: string;
  aliases?: string[];
}
