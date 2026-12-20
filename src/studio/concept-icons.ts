const wrap = (d: string) =>
  '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';

export const CONCEPT_ICONS: Record<string, string> = {
  shield:  wrap('<path d="M12 2L4 5v6c0 5.5 3.4 10.2 8 11 4.6-.8 8-5.5 8-11V5l-8-3z"/><path d="M9 12l2 2 4-4"/>'),
  warning: wrap('<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r="1"/>'),
  spark:   wrap('<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>'),
  book:    wrap('<path d="M2 4h7a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h8z"/>'),
  scale:   wrap('<line x1="12" y1="3" x2="12" y2="21"/><path d="M5 7h14"/><path d="M5 7l-2.5 6a3 3 0 0 0 5 0L5 7z"/><path d="M19 7l-2.5 6a3 3 0 0 0 5 0L19 7z"/>'),
  heart:   wrap('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
  sun:     wrap('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  globe:   wrap('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
  compass: wrap('<circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>'),
  star:    wrap('<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>'),
  flame:   wrap('<path d="M12 2c2 4 6 6.5 6 11a6 6 0 1 1-12 0c0-2.5 1.3-4.7 3-6.5 0 2 1 3 2 3 0-3 1-5.5 1-7.5z"/>'),
  leaf:    wrap('<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5-6"/>'),
  award:   wrap('<circle cx="12" cy="8" r="6"/><path d="M8.5 13.5L7 22l5-3 5 3-1.5-8.5"/>'),
  eye:     wrap('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>'),
  clock:   wrap('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>'),
  target:  wrap('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'),
  coins:   wrap('<circle cx="9" cy="9" r="6"/><path d="M15.1 10.4a6 6 0 1 1-4.7 4.7"/>'),
  sword:   wrap('<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/>'),
  users:   wrap('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>'),
  check:   wrap('<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><polyline points="22 4 12 14.1 9 11.1"/>')
};

const KEYWORDS: Array<[RegExp, string]> = [
  [/(شرك|كفر|وثن|تحذير|خطر|موبق|مهلك|حرام|نهي)/, 'warning'],
  [/(سحر|شعوذ|شيطان|نار|حرار|طاق|وقود)/, 'flame'],
  [/(قتل|نفس|زحف|قتال|معرك|جهاد|حرب|غزو)/, 'sword'],
  [/(ربا|مال|زكاة|صدق|تجارة|اقتصاد|دينار|درهم|يتيم)/, 'coins'],
  [/(قذف|محصن|عرض|لسان|عدل|حق|حكم|قضاء|ميزان)/, 'scale'],
  [/(قرآن|كتاب|علم|تلاو|حديث|درس|قراء|فقه)/, 'book'],
  [/(قلب|حب|إخلاص|رحم|بر|والد|إحسان|أخلاق)/, 'heart'],
  [/(شمس|ضوء|نور|كهرب|فضاء|فلك|كوكب)/, 'sun'],
  [/(أرض|عالم|بيئ|جغراف|مناخ|كون)/, 'globe'],
  [/(نبات|شجر|زراع|طبيع|حيوي|غذاء)/, 'leaf'],
  [/(وقت|زمن|تاريخ|عصر|ساع|صبر)/, 'clock'],
  [/(توحيد|عقيد|إيمان|حفظ|وقاي|أمان|حصن)/, 'shield'],
  [/(أهل|مجتمع|أسر|إخو|تعاون|صاحب|رفق)/, 'users'],
  [/(هدف|تركيز|مهار|تطبيق|نجاح|تفوق)/, 'target'],
  [/(بصر|مراقب|تأمل|رؤي|نظر)/, 'eye']
];

const ROTATION = ['shield', 'spark', 'book', 'scale', 'star', 'compass', 'target', 'award', 'sun', 'check'];

export function pickConceptIconSvg(iconName: string | undefined, text: string, idx: number): string {
  if (iconName && CONCEPT_ICONS[iconName]) return CONCEPT_ICONS[iconName];
  const combined = String(text || '');
  for (const [rx, key] of KEYWORDS) {
    if (rx.test(combined)) return CONCEPT_ICONS[key];
  }
  return CONCEPT_ICONS[ROTATION[idx % ROTATION.length]];
}
