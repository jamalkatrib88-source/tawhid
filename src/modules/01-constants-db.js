// =========================================================================
// 1. EMBEDDED SEED DATA + THEME PALETTES + VECTOR APP ICONS
// =========================================================================
const SEED_DEFAULTS = {"schemaVersion":"1.4","settings":{"habitsWeight":0.7,"tasksWeight":0.3,"streakThreshold":0.8,"officeTarget":0.85,"monthlyExemptQuota":2,"lastGovernanceEdit":"2026-12-15","maxTasksPerDay":3,"reviewDay":5,"currency":"$","backupRemindDays":7},"offices":[{"id":"O01","name":"مكتب التنظيم","axis":"تنظيمي / مالي","weight":0.08,"status":"نشط","shield":"3 دقائق تخطيط للغد + النوم قبل 11:30 والاستيقاظ قبل الفجر","cue":"الساعة 10:45 مساءً ومنبه 4:00 فجراً","minutes":20,"icon":"🧭"},{"id":"O02","name":"مكتب الهدى","axis":"روحي / قلبي","weight":0.12,"status":"نشط","shield":"15 دقيقة قرآن + 10 دقائق استماع","cue":"4:30 فجراً + ركوب الطريق 7:00","minutes":60,"icon":"📖"},{"id":"O03","name":"مكتب السكينة","axis":"روحي / قلبي","weight":0.12,"status":"نشط","shield":"وقفة 30 ثانية: دعاء وذكر، رضا بالموجود، وانغماس باللحظة","cue":"لحظة التشتت أو الخوف أو المقارنة أو الطعام واللباس","minutes":25,"icon":"🕊️"},{"id":"O04","name":"مكتب العفوية","axis":"أسري / اجتماعي","weight":0.05,"status":"نشط","shield":"مغادرة فورية بلا تبرير ولا تكلف","cue":"الوقوف أمام المرآة أو محاولة الإبهار","minutes":5,"icon":"🌿"},{"id":"O05","name":"بيت المال","axis":"تنظيمي / مالي","weight":0.1,"status":"نشط","shield":"استثمار الطريق + قاعدة التأجيل 24 ساعة قبل أي شراء غير ضروري","cue":"طريق العمل 4:00 وقبل أي قرار شراء أو التزام مالي","minutes":25,"icon":"💰"},{"id":"O06","name":"مكتب الحلاوة","axis":"روحي / قلبي","weight":0.1,"status":"نشط","shield":"صرف البصر وإغلاق الشاشة خلال ثانية","cue":"رؤية فتنة في الواقع أو مثير بالإنترنت","minutes":5,"icon":"🛡️"},{"id":"O07","name":"دائرة الأمان","axis":"أسري / اجتماعي","weight":0.1,"status":"نشط","shield":"ثبات وهدوء فوري + السكوت 5 ثوانٍ واختصار الرد وإغلاق الخاص والمجموعات","cue":"أي موقف مفاجئ أو استفزاز أو تجمع بشري أو مجموعة/خاص","minutes":15,"icon":"⚓"},{"id":"O08","name":"مكتب الدراسة","axis":"معرفي / مهني","weight":0.1,"status":"نشط","shield":"15 دقيقة مراجعة مع الأولاد + 15 دقيقة محاسبة","cue":"بعد العصر 4:30 وجلسة الدراسة","minutes":90,"icon":"🎓"},{"id":"O09","name":"مكتب الراحة","axis":"روحي / قلبي","weight":0.12,"status":"نشط","shield":"إيقاف كل عمل عند الأذان والتركيز في الفاتحة","cue":"سماع الأذان وتكبيرة الاستفتاح","minutes":45,"icon":"🕌"},{"id":"O10","name":"مكتب النشر","axis":"معرفي / مهني","weight":0.05,"status":"نشط","shield":"نشر مقطع واحد نافع دون فتح الإحصائيات","cue":"نافذة النشر المسائية","minutes":20,"icon":"📣"},{"id":"O11","name":"مكتب العلاقات","axis":"أسري / اجتماعي","weight":0.06,"status":"نشط","shield":"اتصال أو رسالة رحم + ابتسامة وسلام","cue":"لقاء الأهل أو الجيران أو موقف غضب","minutes":15,"icon":"🤝"}],"habits":[{"id":"H01","officeId":"O01","name":"تعبئة إنجاز العادات والمهام","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H02","officeId":"O01","name":"مراجعة التقدم","weight":0.25,"tier":"أساسي","nature":"بنائي"},{"id":"H03","officeId":"O01","name":"إقرار مهام الغد","weight":0.25,"tier":"معزّز","nature":"بنائي"},{"id":"H04","officeId":"O01","name":"النوم قبل 11 إلا لطارئ","weight":0.5,"tier":"أساسي","nature":"وقائي"},{"id":"H05","officeId":"O01","name":"الاستيقاظ 4","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H06","officeId":"O02","name":"ساعة قرآن","weight":0.75,"tier":"أساسي","nature":"بنائي"},{"id":"H07","officeId":"O02","name":"الاستماع في الطريق","weight":0.75,"tier":"أساسي","nature":"بنائي"},{"id":"H08","officeId":"O02","name":"لا تقف على رؤوس الآي","weight":0.5,"tier":"معزّز","nature":"وقائي"},{"id":"H09","officeId":"O03","name":"علّق قلبك بالله وحده (الدعاء في كل ركعة + الأذكار)","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H10","officeId":"O03","name":"يكفيك (ما يشبعك: لا تطلب مفقوداً، لا تعِب موجوداً | ما يسترك: الواسع المريح المقبول | ما يقضي حاجتك: 500$ شهرياً)","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H11","officeId":"O03","name":"لا تراهم (حظهم، نظرتهم، كلامهم)","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H12","officeId":"O03","name":"لا تبالي (بالمكان ولا الأشخاص ولا المنصب ولا الراتب ولا الشهرة ولا المديح)","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H13","officeId":"O03","name":"منغمساً في هذه اللحظة (هذه اللحظة هي كل حياتك: اشتغل صح، اخشع أكثر، استمتع للأقصى)","weight":0.25,"tier":"معزّز","nature":"بنائي"},{"id":"H14","officeId":"O03","name":"منطرحاً في قبرك (أنت ميت - أنت في قبرك: توسيع بنك المقاطع التي تذكّر بالموت + نشر مقاطع عن الموت)","weight":0.25,"tier":"معزّز","nature":"بنائي"},{"id":"H15","officeId":"O04","name":"لا تراهم حرفياً (لا تبالي بالمكان ولا الأشخاص ولا المنصب ولا الراتب ولا الشهرة ولا المديح)","weight":0.5,"tier":"أساسي","nature":"وقائي"},{"id":"H16","officeId":"O04","name":"حظر المرايا والقبعات تماماً","weight":0.5,"tier":"أساسي","nature":"وقائي"},{"id":"H17","officeId":"O04","name":"في مملكتك وضمن حدودك افرض قوانينك","weight":0.25,"tier":"معزّز","nature":"بنائي"},{"id":"H18","officeId":"O04","name":"تخلص من وهم الأضواء","weight":0.25,"tier":"معزّز","nature":"بنائي"},{"id":"H19","officeId":"O04","name":"أسقط واجب الإبهار","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H20","officeId":"O04","name":"لا تبرر لأحد","weight":0.25,"tier":"أساسي","nature":"بنائي"},{"id":"H21","officeId":"O05","name":"ساعة محاسبة","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H22","officeId":"O05","name":"لا تشتري وأنت محتار","weight":0.5,"tier":"أساسي","nature":"وقائي"},{"id":"H23","officeId":"O05","name":"العائد أضعاف التكلفة","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H24","officeId":"O05","name":"لا ترد سائلاً ولا تطالب معسراً","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H25","officeId":"O05","name":"لا تطلب إلا من الله","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H26","officeId":"O06","name":"إن استطعت ألا ترى ثوبها فافعل","weight":0.75,"tier":"أساسي","nature":"وقائي"},{"id":"H27","officeId":"O06","name":"لا الأغاني ولا الخاص ولا المشاهد المثيرة","weight":0.75,"tier":"أساسي","nature":"وقائي"},{"id":"H28","officeId":"O06","name":"لا العادة","weight":0.5,"tier":"معزّز","nature":"وقائي"},{"id":"H29","officeId":"O07","name":"البارد فلا تجزع (لا خوف ولا هلع)","weight":0.5,"tier":"أساسي","nature":"وقائي"},{"id":"H30","officeId":"O07","name":"الهادئ فلا تُستفز (لا غضب ولا انفعال)","weight":0.5,"tier":"أساسي","nature":"وقائي"},{"id":"H31","officeId":"O07","name":"لا تبادر","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H32","officeId":"O07","name":"لا تشارك","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H33","officeId":"O07","name":"اختصر الرد","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H34","officeId":"O07","name":"لا تشارك في المجموعات ولا تتواصل على الخاص","weight":0.25,"tier":"معزّز","nature":"وقائي"},{"id":"H35","officeId":"O08","name":"متابعة دراسة الأولاد","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H36","officeId":"O08","name":"ساعة محاسبة","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H37","officeId":"O08","name":"درس بعد الصلاة","weight":0.5,"tier":"معزّز","nature":"بنائي"},{"id":"H38","officeId":"O08","name":"ماجستير","weight":0.25,"tier":"إضافي","nature":"بنائي"},{"id":"H39","officeId":"O08","name":"القوة لصالحهم والمزيد منها لفرض هيبة العلم والنظام","weight":0.25,"tier":"معزّز","nature":"بنائي"},{"id":"H40","officeId":"O09","name":"إذا حضرت فلا شغل غيرها (الأذان)","weight":0.75,"tier":"أساسي","nature":"وقائي"},{"id":"H41","officeId":"O09","name":"الوقوف مع كل كلمة (تكبيرة الاستفتاح)","weight":0.75,"tier":"أساسي","nature":"بنائي"},{"id":"H42","officeId":"O09","name":"الدعاء في كل ركعة","weight":0.25,"tier":"معزّز","nature":"بنائي"},{"id":"H43","officeId":"O09","name":"درس بعد الصلاة","weight":0.25,"tier":"معزّز","nature":"بنائي"},{"id":"H44","officeId":"O10","name":"نشر 3 مقاطع","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H45","officeId":"O10","name":"إضافة 10 مقاطع للأرشيف","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H46","officeId":"O10","name":"عدم متابعة مؤشرات التفاعل","weight":0.5,"tier":"معزّز","nature":"وقائي"},{"id":"H47","officeId":"O10","name":"يمنع تمرير مقطع لا تنزله مهما كان","weight":0.5,"tier":"معزّز","nature":"وقائي"},{"id":"H48","officeId":"O11","name":"صلة الرحم","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H49","officeId":"O11","name":"سلام وابتسامة وكلمة طيبة","weight":0.5,"tier":"أساسي","nature":"بنائي"},{"id":"H50","officeId":"O11","name":"لا ترد سائلاً ولا تطالب معسراً","weight":0.5,"tier":"معزّز","nature":"وقائي"},{"id":"H51","officeId":"O11","name":"البارد فلا تجزع الهادئ فلا تستفز","weight":0.5,"tier":"معزّز","nature":"وقائي"}],"rules":[{"id":"R01","officeId":"O01","text":"10 دقائق تخطيط هادئ؛ أقصاها 3 مهام للغد (WIP=3)","cue":"التخطيط المسائي 10:45"},{"id":"R02","officeId":"O01","text":"النوم 11:00 ليلاً والاستيقاظ 4:00 فجراً","cue":"النوم والاستيقاظ"},{"id":"R03","officeId":"O02","text":"ساعة قرآن يومياً بلا انقطاع","cue":"الساعة الرابعة والنصف"},{"id":"R04","officeId":"O02","text":"استماع المقروء واستثمار الطريق","cue":"طريق الشركة"},{"id":"R05","officeId":"O03","text":"علّق قلبك بالله وحده (دعاء وأذكار)؛ لا تراهم، لا تبالي، منغمساً باللحظة، منطرحاً في قبرك","cue":"الخوف والرجاء والغفلة"},{"id":"R06","officeId":"O03","text":"يكفيك ما يشبعك (لا تطلب مفقوداً، لا تعِب موجوداً)، ما يسترك (الواسع المريح المقبول)، ما يقضي حاجتك (500$ شهرياً)","cue":"الأكل واللباس والحاجة (500$)"},{"id":"R07","officeId":"O04","text":"إسقاط وهم الأضواء وواجب الإبهار، وحظر المرايا والقبعات","cue":"التحرر والبساطة"},{"id":"R08","officeId":"O05","text":"التطوير المهني وزيادة القيمة المضافة","cue":"الدخل"},{"id":"R09","officeId":"O05","text":"لا تشتري وأنت محتار","cue":"الإنفاق الذكي"},{"id":"R10","officeId":"O05","text":"العائد أضعاف التكلفة","cue":"الإنفاق الذكي"},{"id":"R11","officeId":"O05","text":"الالتزام بالادخار والجمعية والاستثمار المنضبط","cue":"الادخار والاستثمار"},{"id":"R12","officeId":"O06","text":"ولا نظرة","cue":"الرؤية في الواقع"},{"id":"R13","officeId":"O06","text":"الدرع الفولاذي","cue":"الرؤية في المواقع والإنترنت"},{"id":"R14","officeId":"O07","text":"البارد فلا تجزع (لا خوف ولا هلع)؛ الهادئ فلا تُستفز (لا غضب ولا انفعال)","cue":"المفاجآت والاستفزاز"},{"id":"R15","officeId":"O07","text":"الأخرس: لا تبادر، ولا تشارك، واختصر الرد؛ ولا تشارك في المجموعات ولا تتواصل على الخاص","cue":"التجمعات والمجموعات والخاص"},{"id":"R16","officeId":"O08","text":"استماع ثم استماع ثم استماع وتطوير مهني مستمر","cue":"ساعة محاسبة ومعايير"},{"id":"R17","officeId":"O08","text":"متابعة يومية واستمرار وحسن اختيار — أولى النفقات","cue":"متابعة الأولاد"},{"id":"R18","officeId":"O08","text":"خطوة عملية يومية نحو الرسالة والبحث","cue":"الماجستير"},{"id":"R19","officeId":"O09","text":"إذا حضرت الصلاة فلا شغل غيرها","cue":"الأذان"},{"id":"R20","officeId":"O09","text":"الوقوف والخشوع مع كل كلمة","cue":"تكبيرة الاستفتاح"},{"id":"R21","officeId":"O10","text":"نشر 3 مقاطع وأرشفة 10 دون تتبع مؤشرات التفاعل","cue":"صناعة الأثر"},{"id":"R22","officeId":"O11","text":"ولا كلمة بذيئة؛ سلام وابتسامة وكلمة طيبة","cue":"الكلام"},{"id":"R23","officeId":"O11","text":"لا ترد سائلاً ولا تُطالب معسراً","cue":"المال والمعاملة"},{"id":"R24","officeId":"O11","text":"والكاظمين الغيظ، والعافين عن الناس، والله يحب المحسنين","cue":"حظ النفس"}],"habitLogs":{},"taskLogs":{},"spending":[],"proposals":[],"weeklyReviews":{},"aliasMap":{"الاستيقاظ":"الاستيقاظ 4","اغلق فمك":"لا تبادر","ما بدي من الدنيا أي شي":"يكفيك (ما يشبعك: لا تطلب مفقوداً، لا تعِب موجوداً | ما يسترك: الواسع المريح المقبول | ما يقضي حاجتك: 500$ شهرياً)","التخطيط":"إقرار مهام الغد","البارد الهادئ الأخرس":"البارد فلا تجزع (لا خوف ولا هلع)","علق قلبك بالله وحده لا تراهم":"علّق قلبك بالله وحده (الدعاء في كل ركعة + الأذكار)","ولا نظرة":"إن استطعت ألا ترى ثوبها فافعل","الماجستير":"ماجستير","اسقط واجب الإبهار ولا تبرر لأحد":"أسقط واجب الإبهار","النشر والتفاعل":"نشر 3 مقاطع"},"axesList":["روحي / قلبي","تنظيمي / مالي","أسري / اجتماعي","معرفي / مهني"],"lists":{"seasons":["عادي","رمضان","العشر الأواخر","امتحانات","إجازة","سفر","طارئ"],"blockers":["إنجاز ممتاز بلا عائق","إرهاق / قلة نوم","تشتت وهاتف","ضغط عمل","ظرف عائلي / طارئ","سوء تخطيط مسائي","كسل / تسويف"],"energies":["عالي","متوسط","منخفض"],"weeklyReviewItems":["مراجعة أضعف مكتب وعاداته وإزالة عائق واحد","تدقيق أسباب تعثر المهام (< 75%)","كتابة درس الأسبوع في ملاحظة اليوم","تثبيت تركيز الأسبوع القادم (أولوية واحدة)"]}};
let SEED_DATA = SEED_DEFAULTS;
let _V49_FULL_SEED_PROMISE = null;
function loadFullSeedDataAsync() {
  if (SEED_DATA !== SEED_DEFAULTS && Object.keys(SEED_DATA.habitLogs || {}).length > 0) return Promise.resolve(SEED_DATA);
  if (_V49_FULL_SEED_PROMISE) return _V49_FULL_SEED_PROMISE;
  _V49_FULL_SEED_PROMISE = fetch('assets/seed-data.json').then(r => r.ok ? r.json() : SEED_DEFAULTS).then(d => {
    if (d && Array.isArray(d.offices)) SEED_DATA = d;
    return SEED_DATA;
  }).catch(() => SEED_DEFAULTS);
  return _V49_FULL_SEED_PROMISE;
}

// KEEP EXACT SAME KEYS AS V12 SO ZERO DATA IS EVER LOST ON UPDATE!
const STORAGE_KEY = "jamal_11offices_v12_db";
const PREFS_KEY = "jamal_11offices_v12_prefs";
const APP_VERSION = "V52.0";
const APP_VERSION_SHORT = "V52.0";
const APP_VERSION_NAME = "TITAN COMPLETE v5.2 — 100/100 Roadmap Edition";
const APP_BUILD_DATE = "2026-12-26";
let DB_REV = 1;
const OFF11_CONST = Object.freeze({
  STORAGE_KEY,
  PREFS_KEY,
  APP_VERSION,
  DEBOUNCE_TEXT_MS: 450,
  LRU_CACHE_MAX: 12,
  SVG_MEMO_MAX: 32,
  VIRTUAL_PAGE_SIZE: 35,
  IMAGE_MAX_DIM: 256,
  IMAGE_MAX_BYTES: 40960
});
const ANALYTICS_CACHE = new Map();
function v49LruGet(map, key) {
  if (!map.has(key)) return undefined;
  const val = map.get(key);
  map.delete(key);
  map.set(key, val);
  return val;
}
function v49LruSet(map, key, val, maxEntries = 12) {
  if (map.has(key)) map.delete(key);
  map.set(key, val);
  while (map.size > maxEntries) {
    const oldest = map.keys().next().value;
    map.delete(oldest);
  }
}

const AR_DAYS = ["أحد","إثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"];
const AR_MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const OFFICE_EMOJIS = [
  "🧭","📖","🕊️","🌿","💰","🛡️","⚓","🎓","🕌","📣","🤝","⭐",
  "🔥","💎","⚖️","🧠","💪","🏠","⏰","🎯","📝","🌱","🌙","☀️",
  "🕋","🤲","📿","📚","🧮","💼","📈","🔋","⚡","🩺","🥗","🚶",
  "👨‍👩‍👧‍👦","❤️","🔒","🏆"
];

const THEME_PALETTES = {
  gold: {
    name: "الذهبي والرملي",
    bg: "#FAF4E6", card: "#FFFDF7", cardAlt: "#F6ECDA", border: "#E7D5B8",
    primary: "#4A2C00", primary2: "#7C4D00", accent: "#B45309", gold: "#D97706", goldSoft: "#FEF3C7",
    darkPrimary: "#F59E0B", darkAccent: "#F59E0B", darkGoldSoft: "#3B2B14",
    top1: "#4A2C00", top2: "#7C4D00", darkTop1: "#2B1A06", darkTop2: "#4A2C00"
  },
  emerald: {
    name: "الزمردي والنعناعي",
    bg: "#ECFDF5", card: "#FFFFFF", cardAlt: "#DCFCE7", border: "#A7F3D0",
    primary: "#064E3B", primary2: "#047857", accent: "#059669", gold: "#10B981", goldSoft: "#D1FAE5",
    darkPrimary: "#34D399", darkAccent: "#10B981", darkGoldSoft: "#0B3326",
    top1: "#064E3B", top2: "#047857", darkTop1: "#042F2E", darkTop2: "#065F46"
  },
  navy: {
    name: "الأزرق الكحلي",
    bg: "#EFF6FF", card: "#FFFFFF", cardAlt: "#DBEAFE", border: "#BFDBFE",
    primary: "#1E3A8A", primary2: "#1D4ED8", accent: "#2563EB", gold: "#3B82F6", goldSoft: "#DBEAFE",
    darkPrimary: "#60A5FA", darkAccent: "#3B82F6", darkGoldSoft: "#172554",
    top1: "#0F294A", top2: "#1E40AF", darkTop1: "#0B192C", darkTop2: "#1E3A8A"
  },
  slate: {
    name: "الكربوني والأردوازي",
    bg: "#F1F5F9", card: "#FFFFFF", cardAlt: "#E2E8F0", border: "#CBD5E1",
    primary: "#0F172A", primary2: "#334155", accent: "#0284C7", gold: "#0EA5E9", goldSoft: "#E0F2FE",
    darkPrimary: "#38BDF8", darkAccent: "#0EA5E9", darkGoldSoft: "#0C2B40",
    top1: "#0F172A", top2: "#334155", darkTop1: "#090E17", darkTop2: "#1E293B"
  },
  crimson: {
    name: "القرمزي والعنابي",
    bg: "#FFF1F2", card: "#FFFFFF", cardAlt: "#FFE4E6", border: "#FECDD3",
    primary: "#6B1124", primary2: "#991B1B", accent: "#DC2626", gold: "#EF4444", goldSoft: "#FEE2E2",
    darkPrimary: "#FB7185", darkAccent: "#F43F5E", darkGoldSoft: "#3E101E",
    top1: "#7F1D1D", top2: "#B91C1C", darkTop1: "#2A0610", darkTop2: "#580D23"
  },
  olive: {
    name: "الزيتوني والغابي",
    bg: "#F3F7EC", card: "#FFFFFF", cardAlt: "#E4EED6", border: "#C4D6AE",
    primary: "#2F4823", primary2: "#3F622E", accent: "#4D7C0F", gold: "#84CC16", goldSoft: "#ECFCCB",
    darkPrimary: "#A3E635", darkAccent: "#84CC16", darkGoldSoft: "#223315",
    top1: "#2F4823", top2: "#3F622E", darkTop1: "#16240F", darkTop2: "#2B421E"
  },
  bronze: {
    name: "البرونزي والمشمشي",
    bg: "#FFF7ED", card: "#FFFFFF", cardAlt: "#FFEDD5", border: "#FED7AA",
    primary: "#431407", primary2: "#9A3412", accent: "#C2410C", gold: "#EA580C", goldSoft: "#FFEDD5",
    darkPrimary: "#FB923C", darkAccent: "#F97316", darkGoldSoft: "#3E1B0A",
    top1: "#431407", top2: "#9A3412", darkTop1: "#260B04", darkTop2: "#601E0A"
  },
  teal: {
    name: "الفيروزي الهادئ",
    bg: "#F0FDFA", card: "#FFFFFF", cardAlt: "#CCFBF1", border: "#99F6E4",
    primary: "#134E4A", primary2: "#0F766E", accent: "#0D9488", gold: "#14B8A6", goldSoft: "#CCFBF1",
    darkPrimary: "#2DD4BF", darkAccent: "#14B8A6", darkGoldSoft: "#0B3330",
    top1: "#134E4A", top2: "#0F766E", darkTop1: "#072624", darkTop2: "#115E59"
  },
  indigo: {
    name: "النيلي والليلكي",
    bg: "#EEF2FF", card: "#FFFFFF", cardAlt: "#E0E7FF", border: "#C7D2FE",
    primary: "#312E81", primary2: "#3730A3", accent: "#4F46E5", gold: "#6366F1", goldSoft: "#E0E7FF",
    darkPrimary: "#A5B4FC", darkAccent: "#818CF8", darkGoldSoft: "#1E1B4B",
    top1: "#1E1B4B", top2: "#3730A3", darkTop1: "#0F0D29", darkTop2: "#312E81"
  },
  rosewood: {
    name: "الوردي المطفأ",
    bg: "#FDF2F6", card: "#FFFFFF", cardAlt: "#FCE7EF", border: "#FBCFE8",
    primary: "#6B1D3B", primary2: "#832448", accent: "#A8325D", gold: "#DB5A84", goldSoft: "#FCE7EF",
    darkPrimary: "#F472B6", darkAccent: "#EC4899", darkGoldSoft: "#3B1224",
    top1: "#6B1D3B", top2: "#832448", darkTop1: "#2E0A18", darkTop2: "#591630"
  },
  styleguide_mint: {
    name: "دليل النعناع والتركيز",
    bg: "#F4F7F6", card: "#FFFFFF", cardAlt: "#E9F5F2", border: "#D5E5E0",
    primary: "#184E47", primary2: "#22685F", accent: "#2A9D8F", gold: "#00CFCC", goldSoft: "#9BCEEC",
    darkPrimary: "#6EE7D8", darkAccent: "#2DD4BF", darkGoldSoft: "#12322E",
    top1: "#184E47", top2: "#2A9D8F", darkTop1: "#0B2421", darkTop2: "#184E47"
  },
  sunset_meadow: {
    name: "الغسق والمروج الدافئة",
    bg: "#FAF3E8", card: "#FFFDF9", cardAlt: "#F5E6D3", border: "#E5CEB3",
    primary: "#5A241E", primary2: "#8C352B", accent: "#E05A47", gold: "#F59E0B", goldSoft: "#FDE68A",
    darkPrimary: "#FB923C", darkAccent: "#F43F5E", darkGoldSoft: "#381814",
    top1: "#7F1D1D", top2: "#E05A47", darkTop1: "#2A0B09", darkTop2: "#6B1D16"
  },
  aero_frost: {
    name: "الأزرق الجليدي الناعم",
    bg: "#EEF3FB", card: "#FFFFFF", cardAlt: "#E2EAF7", border: "#C8D6EC",
    primary: "#183052", primary2: "#1E4C8A", accent: "#2563EB", gold: "#38BDF8", goldSoft: "#DBEAFE",
    darkPrimary: "#7DD3FC", darkAccent: "#38BDF8", darkGoldSoft: "#10243E",
    top1: "#1D4ED8", top2: "#38BDF8", darkTop1: "#0B192C", darkTop2: "#1E3A8A"
  },
  cairo_plum: {
    name: "الذهبي والبرقوقي",
    bg: "#FDF5E6", card: "#FFFDF9", cardAlt: "#F7E7C8", border: "#E8CFA4",
    primary: "#4A153B", primary2: "#7A235C", accent: "#D97706", gold: "#FBBF24", goldSoft: "#FEF3C7",
    darkPrimary: "#FBBF24", darkAccent: "#F59E0B", darkGoldSoft: "#36122C",
    top1: "#581C47", top2: "#D97706", darkTop1: "#240A1C", darkTop2: "#581C47"
  },
  cobalt_glass: {
    name: "الأزرق الكوبالتي الزجاجي",
    bg: "#081224", card: "#0E1D38", cardAlt: "#14294D", border: "#24437A",
    primary: "#38BDF8", primary2: "#2563EB", accent: "#3B82F6", gold: "#60A5FA", goldSoft: "#162B52",
    darkPrimary: "#60A5FA", darkAccent: "#3B82F6", darkGoldSoft: "#122444",
    top1: "#0F2952", top2: "#1D4ED8", darkTop1: "#060D1A", darkTop2: "#0F2952"
  },
  coral_teal: {
    name: "المرجاني والتركوازي العميق",
    bg: "#F6F7F8", card: "#FFFFFF", cardAlt: "#FFF3EC", border: "#E5DDD5",
    primary: "#0E3A47", primary2: "#165263", accent: "#F97316", gold: "#FB923C", goldSoft: "#FFEDD5",
    darkPrimary: "#FB923C", darkAccent: "#F97316", darkGoldSoft: "#2E1C10",
    top1: "#0E3A47", top2: "#1B586B", darkTop1: "#081E24", darkTop2: "#0E3A47"
  },
  aaru_amber_blue: {
    name: "آرو الليلي الأزرق والعنبري",
    bg: "#090E1A", card: "#11192B", cardAlt: "#17223B", border: "#263659",
    primary: "#60A5FA", primary2: "#3B82F6", accent: "#F97316", gold: "#FB923C", goldSoft: "#291B12",
    darkPrimary: "#60A5FA", darkAccent: "#F97316", darkGoldSoft: "#291B12",
    top1: "#0E1A33", top2: "#1E3A8A", darkTop1: "#070B14", darkTop2: "#0E1A33"
  },
  mocha_bliss: {
    name: "إسبريسو وكريمة دافئة",
    bg: "#FAF6F0", card: "#FFFFFF", cardAlt: "#F3EAE0", border: "#E2D3C1",
    primary: "#3B2314", primary2: "#5C3720", accent: "#8B5A2B", gold: "#C68B59", goldSoft: "#F5E9DA",
    darkPrimary: "#D4A373", darkAccent: "#C68B59", darkGoldSoft: "#2E1F14",
    top1: "#3B2314", top2: "#6B4226", darkTop1: "#1C1009", darkTop2: "#3B2314"
  },
  terracotta_3d: {
    name: "التراكوتا والكريمي 3D",
    bg: "#EFE6DC", card: "#FBF6F0", cardAlt: "#F2E7DA", border: "rgba(140, 82, 48, 0.22)",
    primary: "#3D2314", primary2: "#6E3F24", accent: "#C86432", gold: "#E07A3E", goldSoft: "#FDE8D7",
    darkPrimary: "#F59E6C", darkAccent: "#E07A3E", darkGoldSoft: "#331D11",
    top1: "#4E2D1A", top2: "#8A4B28", darkTop1: "#1E110A", darkTop2: "#3D2314"
  },
  sapphire_3d: {
    name: "اللازوردي والفضي 3D",
    bg: "#E9EFF8", card: "#FFFFFF", cardAlt: "#DCE6F4", border: "rgba(30, 64, 120, 0.18)",
    primary: "#14284B", primary2: "#1E3F73", accent: "#2563EB", gold: "#38BDF8", goldSoft: "#DBEAFE",
    darkPrimary: "#60A5FA", darkAccent: "#38BDF8", darkGoldSoft: "#11223E",
    top1: "#14284B", top2: "#1D4ED8", darkTop1: "#091224", darkTop2: "#14284B"
  },
  studio_196023_2: {
    name: "استوديو الزمرد والمشمش",
    bg: "#F3F2F0", card: "#FFFFFF", cardAlt: "#F8F6F3", border: "rgba(15, 23, 42, 0.08)",
    primary: "#0B533A", primary2: "#0F7652", accent: "#F59E0B", gold: "#FB923C", goldSoft: "#E3F5EE",
    darkPrimary: "#34D399", darkAccent: "#FB923C", darkGoldSoft: "#0B3326",
    top1: "#FFFFFF", top2: "#F8F6F3", darkTop1: "#111827", darkTop2: "#0B533A"
  }
};

const LAUNCHER_PRESETS = [
  {
    alias: "Launcher1", iconId: "badge11", label: "المكاتب 11", desc: "الشعار الذهبي الرسمي",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6B3F00"/><stop offset="100%" stop-color="#2E1A00"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="url(#lg1)"/><circle cx="256" cy="256" r="184" stroke="#F59E0B" stroke-width="18" stroke-dasharray="48 22"/><circle cx="256" cy="256" r="142" fill="#3B2200" stroke="#FBBF24" stroke-width="8"/><rect x="196" y="198" width="38" height="142" rx="14" fill="#FFFDF7"/><rect x="278" y="198" width="38" height="142" rx="14" fill="#FFFDF7"/><polygon points="256,118 267,146 297,146 273,164 282,192 256,175 230,192 239,164 215,146 245,146" fill="#FBBF24"/></svg>`
  },
  {
    alias: "Launcher2", iconId: "compass", label: "البوصلة", desc: "القيادة والتوجيه",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#784208"/><stop offset="100%" stop-color="#2A1602"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="url(#lg2)"/><circle cx="256" cy="256" r="172" stroke="#FBBF24" stroke-width="16"/><polygon points="256,104 308,256 256,408 204,256" fill="#F59E0B"/><polygon points="256,104 308,256 256,256" fill="#FFFDF7"/><circle cx="256" cy="256" r="24" fill="#2A1602" stroke="#FFFDF7" stroke-width="8"/></svg>`
  },
  {
    alias: "Launcher3", iconId: "shield", label: "الدرع والغصن", desc: "الانضباط والنماء",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2F5E4E"/><stop offset="100%" stop-color="#153329"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="url(#lg3)"/><path d="M256 88 L404 146 V258 C404 352 338 416 256 444 C174 416 108 352 108 258 V146 Z" fill="#1F473A" stroke="#86EFAC" stroke-width="16" stroke-linejoin="round"/><path d="M188 260 L238 310 L334 202" stroke="#FFFDF7" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  },
  {
    alias: "Launcher4", iconId: "crescent", label: "الهدى", desc: "هلال ونجمة ليلية",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg4" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1E3A8A"/><stop offset="100%" stop-color="#0B192C"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="url(#lg4)"/><path d="M312 112 C218 112 142 184 142 276 C142 362 214 424 304 424 C340 424 372 412 396 392 C362 400 326 394 294 378 C232 346 204 274 228 206 C246 156 288 124 342 116 C332 113 322 112 312 112 Z" fill="#FBBF24"/><polygon points="348,148 364,190 408,190 372,216 386,258 348,232 310,258 324,216 288,190 332,190" fill="#FFFDF7"/></svg>`
  },
  {
    alias: "Launcher5", iconId: "scale", label: "الميزان", desc: "التوازن والمحاسبة",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#243342"/><stop offset="100%" stop-color="#0F172A"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="url(#lg5)"/><rect x="242" y="126" width="28" height="252" rx="12" fill="#FBBF24"/><rect x="172" y="366" width="168" height="30" rx="14" fill="#F59E0B"/><rect x="116" y="158" width="280" height="22" rx="11" fill="#FFFDF7"/><circle cx="256" cy="132" r="24" fill="#FBBF24"/></svg>`
  },
  {
    alias: "Launcher6", iconId: "chart", label: "الإنجاز", desc: "صعود الأداء",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg6" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0F766E"/><stop offset="100%" stop-color="#072624"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="url(#lg6)"/><rect x="108" y="294" width="70" height="114" rx="16" fill="#5EEAD4" opacity="0.75"/><rect x="221" y="220" width="70" height="188" rx="16" fill="#2DD4BF"/><rect x="334" y="138" width="70" height="270" rx="16" fill="#FFFDF7"/><path d="M118 232 L242 162 L364 102" stroke="#FBBF24" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  },
  {
    alias: "Launcher7", iconId: "hexagon", label: "الخلية", desc: "هندسة المكاتب",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg7" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9A3412"/><stop offset="100%" stop-color="#431407"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="url(#lg7)"/><polygon points="256,82 406,168 406,344 256,430 106,344 106,168" fill="#7C2D12" stroke="#FDBA74" stroke-width="16" stroke-linejoin="round"/><circle cx="256" cy="256" r="42" fill="#FFFDF7"/></svg>`
  },
  {
    alias: "Launcher8", iconId: "notebook", label: "مفكرتي", desc: "مظهر محايد للخصوصية",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg8" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4D7C0F"/><stop offset="100%" stop-color="#1A2E05"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="url(#lg8)"/><rect x="132" y="102" width="248" height="308" rx="28" fill="#FFFDF7"/><rect x="132" y="102" width="44" height="308" rx="14" fill="#A3E635"/><rect x="208" y="168" width="136" height="20" rx="10" fill="#365314"/><rect x="208" y="222" width="112" height="18" rx="9" fill="#65A30D"/><rect x="208" y="274" width="128" height="18" rx="9" fill="#65A30D"/></svg>`
  },
  {
    alias: "Launcher9", iconId: "bell3d", label: "الجرس 3D", desc: "تنبيهات وإشعارات مجسّمة",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg9" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#B45309"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="#FAF4E6"/><path d="M256 104 C188 104 148 152 148 224 V298 L118 338 V358 H394 V338 L364 298 V224 C364 152 324 104 256 104 Z" fill="url(#lg9)" stroke="#FFFDF7" stroke-width="10"/><circle cx="256" cy="392" r="30" fill="#D97706"/><circle cx="368" cy="142" r="36" fill="#EF4444" stroke="#FFFDF7" stroke-width="8"/></svg>`
  },
  {
    alias: "Launcher10", iconId: "camera3d", label: "العدسة 3D", desc: "توثيق ولقطات مجسّمة",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg10" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#475569"/><stop offset="100%" stop-color="#1E293B"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="#F1F5F9"/><rect x="96" y="156" width="320" height="224" rx="44" fill="url(#lg10)"/><rect x="176" y="116" width="108" height="46" rx="16" fill="#334155"/><circle cx="256" cy="268" r="68" fill="#1E293B" stroke="#9BCEEC" stroke-width="14"/><circle cx="256" cy="268" r="28" fill="#38BDF8"/></svg>`
  },
  {
    alias: "Launcher11", iconId: "flame3d", label: "الشعلة الزرقاء", desc: "نشاط وانطلاقة متجددة",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg11" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#1D4ED8"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="#EEF3FB"/><path d="M268 96 C268 164 176 204 176 286 C176 346 218 396 276 396 C326 396 360 356 360 308 C360 272 336 244 312 224 C320 256 304 282 282 282 C256 282 246 254 256 220 C268 178 286 138 268 96 Z" fill="url(#lg11)"/></svg>`
  },
  {
    alias: "Launcher12", iconId: "pyramid3d", label: "الهرم والشمس", desc: "أثر راسخ وأفق مشرق",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg12" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FBBF24"/><stop offset="100%" stop-color="#D97706"/></linearGradient></defs><rect width="512" height="512" rx="96" fill="#FDF5E6"/><circle cx="352" cy="148" r="52" fill="#F59E0B" opacity="0.45"/><polygon points="236,144 96,388 376,388" fill="url(#lg12)"/><polygon points="236,144 376,388 272,388" fill="#B45309" opacity="0.55"/></svg>`
  },
  {
    alias: "Launcher13", iconId: "hub3d", label: "مركز التحكم 3D", desc: "لوحة تحكم ومؤشرات",
    svg: `<svg viewBox="0 0 512 512" fill="none"><rect width="512" height="512" rx="96" fill="#F3F4F6"/><rect x="104" y="104" width="140" height="140" rx="34" fill="#3B82F6"/><rect x="268" y="104" width="140" height="140" rx="34" fill="#22C55E"/><rect x="104" y="268" width="140" height="140" rx="34" fill="#EF4444"/><rect x="268" y="268" width="140" height="140" rx="34" fill="#F59E0B"/><circle cx="174" cy="174" r="36" fill="#FFFDF7" opacity="0.28"/><circle cx="338" cy="174" r="36" fill="#FFFDF7" opacity="0.28"/></svg>`
  },
  {
    alias: "Launcher14", iconId: "planner3d", label: "المخطط الذكي", desc: "جدولة وإنجاز يومي",
    svg: `<svg viewBox="0 0 512 512" fill="none"><rect width="512" height="512" rx="96" fill="#0E3A47"/><rect x="116" y="128" width="280" height="268" rx="38" fill="#FFFDF7"/><rect x="116" y="128" width="280" height="78" rx="38" fill="#F59E0B"/><circle cx="332" cy="306" r="52" fill="none" stroke="#0E3A47" stroke-width="18" stroke-dasharray="260 330"/></svg>`
  },
  {
    alias: "Launcher15", iconId: "lime_notch", label: "النبض الأخضر", desc: "مؤشر نشط بارز 3D",
    svg: `<svg viewBox="0 0 512 512" fill="none"><rect width="512" height="512" rx="96" fill="#18181B"/><circle cx="256" cy="256" r="146" fill="#65F21D"/><path d="M182 266 L256 202 L330 266 V336 H282 V290 H230 V336 H182 Z" stroke="#18181B" stroke-width="20" stroke-linejoin="round"/></svg>`
  },
  {
    alias: "Launcher16", iconId: "brew_bliss", label: "كوب الصباح", desc: "دفء وبداية هادئة",
    svg: `<svg viewBox="0 0 512 512" fill="none"><rect width="512" height="512" rx="96" fill="#FAF6F0"/><path d="M132 212 H356 V318 C356 364 318 398 272 398 H216 C170 398 132 364 132 318 Z" fill="#5C3720"/><path d="M356 232 H396 C418 232 434 248 434 270 V284 C434 306 418 322 396 322 H356" stroke="#5C3720" stroke-width="22" stroke-linecap="round"/><path d="M204 128 C192 152 216 164 204 188 M256 120 C244 146 268 158 256 184 M308 128 C296 152 320 164 308 188" stroke="#C68B59" stroke-width="16" stroke-linecap="round"/></svg>`
  },
  {
    alias: "Launcher17", iconId: "prism3d", label: "المكعب 3D", desc: "عمق وتوازن هندسي",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg17a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#C86432"/></linearGradient></defs><rect width="512" height="512" rx="108" fill="#FBF6F0"/><polygon points="256,104 396,184 256,264 116,184" fill="url(#lg17a)"/><polygon points="116,184 256,264 256,416 116,336" fill="#8A4B28"/><polygon points="396,184 256,264 256,416 396,336" fill="#4E2D1A"/></svg>`
  },
  {
    alias: "Launcher18", iconId: "orb3d", label: "الدرع الكروي 3D", desc: "حماية وصفاء بصري",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><radialGradient id="lg18" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#7DD3FC"/><stop offset="55%" stop-color="#2563EB"/><stop offset="100%" stop-color="#14284B"/></radialGradient></defs><rect width="512" height="512" rx="108" fill="#E9EFF8"/><circle cx="256" cy="256" r="154" fill="url(#lg18)"/><path d="M188 262 L236 310 L330 206" stroke="#FFFFFF" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  },
  {
    alias: "Launcher19", iconId: "emerald_capsule_3d", label: "الكبسولة الزمردية", desc: "بطاقة زمردية لامعة بكبسولة بيضاء",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg19" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10B981"/><stop offset="55%" stop-color="#065F46"/><stop offset="100%" stop-color="#042F2E"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="#F3F2F0"/><rect x="86" y="86" width="340" height="340" rx="74" fill="url(#lg19)"/><rect x="228" y="196" width="56" height="120" rx="28" fill="#FFFFFF" opacity="0.96"/><circle cx="388" cy="124" r="34" fill="#F59E0B"/></svg>`
  },
  {
    alias: "Launcher20", iconId: "crown3d", label: "التاج الذهبي 3D", desc: "إنجاز وسيادة مجسّمة",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg20" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FDE047"/><stop offset="55%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#B45309"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="#1F1B17"/><polygon points="104,356 132,168 214,256 256,144 298,256 380,168 408,356" fill="url(#lg20)"/><rect x="104" y="366" width="304" height="36" rx="16" fill="#FBBF24"/></svg>`
  },
  {
    alias: "Launcher21", iconId: "gem3d", label: "الجوهرة 3D", desc: "صفاء ودقة عالية",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg21" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38BDF8"/><stop offset="50%" stop-color="#10B981"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="#0F172A"/><polygon points="160,128 352,128 424,224 256,400 88,224" fill="url(#lg21)"/><polygon points="160,128 352,128 256,224" fill="#FFFFFF" opacity="0.35"/></svg>`
  },
  {
    alias: "Launcher22", iconId: "rocket3d", label: "الانطلاقة 3D", desc: "تقدّم وزخم متواصل",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><linearGradient id="lg22" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FB923C"/><stop offset="100%" stop-color="#EA580C"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="#111827"/><path d="M256 96 C324 148 348 232 324 328 L188 328 C164 232 188 148 256 96 Z" fill="url(#lg22)"/><circle cx="256" cy="214" r="34" fill="#FFFFFF"/><path d="M188 268 L136 320 L188 328 Z M324 268 L376 320 L324 328 Z" fill="#FBBF24"/></svg>`
  },
  {
    alias: "Launcher23", iconId: "sunburst3d", label: "الأفق المشرق 3D", desc: "وضوح ونقاء بصري",
    svg: `<svg viewBox="0 0 512 512" fill="none"><defs><radialGradient id="lg23" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="65%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#D97706"/></radialGradient></defs><rect width="512" height="512" rx="112" fill="#FBF6F0"/><circle cx="256" cy="256" r="118" fill="url(#lg23)"/><circle cx="256" cy="256" r="164" stroke="#F59E0B" stroke-width="14" stroke-dasharray="28 24" opacity="0.55"/></svg>`
  }
];


const ICONS_3D_V37 = [
  { id: "i3d_emerald_dome", label: "قبة الزمرد 3D", desc: "تدرج زمردي لامع مع نجمة", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i1" cx="30%" cy="25%" r="75%"><stop offset="0%" stop-color="#6EE7B7"/><stop offset="55%" stop-color="#10B981"/><stop offset="100%" stop-color="#065F46"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i1)"/><rect x="12" y="10" width="96" height="44" rx="22" fill="#FFFFFF" opacity="0.22"/><path d="M34 80 C34 54 46 42 60 32 C74 42 86 54 86 80 Z" fill="#FFFDF7" opacity="0.95"/><rect x="28" y="78" width="64" height="12" rx="6" fill="#FDE68A"/><circle cx="60" cy="24" r="5" fill="#FDE68A"/></svg>` },
  { id: "i3d_gold_compass", label: "البوصلة الملكية 3D", desc: "قرص ذهبي مجسّم وإبرة بيضاء", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i2" cx="30%" cy="25%" r="75%"><stop offset="0%" stop-color="#FEF08A"/><stop offset="55%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#B45309"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i2)"/><circle cx="60" cy="60" r="38" fill="#FFFBEB" opacity="0.25" stroke="#FFFFFF" stroke-width="4"/><polygon points="60,24 74,60 60,96 46,60" fill="#FFFDF7"/><polygon points="60,24 74,60 60,60" fill="#FDE68A"/><circle cx="60" cy="60" r="8" fill="#92400E" stroke="#FFFFFF" stroke-width="3"/></svg>` },
  { id: "i3d_crystal_cube", label: "المكعب البلوري 3D", desc: "أوجه سماوية ثلاثية الأبعاد", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#E0F2FE"/><stop offset="100%" stop-color="#BAE6FD"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i3)"/><polygon points="60,20 96,40 60,60 24,40" fill="#38BDF8"/><polygon points="24,40 60,60 60,100 24,80" fill="#0284C7"/><polygon points="96,40 60,60 60,100 96,80" fill="#0369A1"/><polygon points="60,24 88,40 60,55 32,40" fill="#FFFFFF" opacity="0.35"/></svg>` },
  { id: "i3d_sapphire_shield", label: "الدرع الياقوتي 3D", desc: "حماية زرقاء بعلامة إنجاز", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i4" cx="30%" cy="20%" r="80%"><stop offset="0%" stop-color="#93C5FD"/><stop offset="55%" stop-color="#2563EB"/><stop offset="100%" stop-color="#1E3A8A"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i4)"/><path d="M60 20 L92 33 V60 C92 80 78 94 60 101 C42 94 28 80 28 60 V33 Z" fill="#FFFFFF" opacity="0.22" stroke="#FFFFFF" stroke-width="3.5"/><path d="M44 60 L55 71 L77 48" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>` },
  { id: "i3d_pearl_crescent", label: "الهلال اللؤلؤي 3D", desc: "هلال مشرق بلمعة لؤلؤية", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#C7D2FE"/><stop offset="60%" stop-color="#6366F1"/><stop offset="100%" stop-color="#3730A3"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i5)"/><path d="M72 26 C50 26 32 43 32 64 C32 84 49 98 70 98 C79 98 86 95 92 90 C84 92 75 91 67 87 C53 79 47 63 53 47 C57 36 66 29 79 27 Z" fill="#FEF08A"/><polygon points="82,34 86,44 96,44 88,50 91,60 82,54 73,60 76,50 68,44 78,44" fill="#FFFFFF"/></svg>` },
  { id: "i3d_coral_flame", label: "الشعلة المرجانية 3D", desc: "حماس واستمرارية دافئة", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i6" cx="30%" cy="25%" r="75%"><stop offset="0%" stop-color="#FDBA74"/><stop offset="55%" stop-color="#F97316"/><stop offset="100%" stop-color="#C2410C"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i6)"/><path d="M62 20 C62 39 38 49 38 71 C38 87 49 99 64 99 C77 99 87 89 87 76 C87 66 80 58 74 53 C76 62 72 69 66 69 C59 69 56 61 59 52 C62 41 67 31 62 20 Z" fill="#FFFDF7"/><path d="M62 56 C55 64 52 72 55 80 C58 87 66 89 71 84 C75 79 73 70 67 64 Z" fill="#FDE047"/></svg>` },
  { id: "i3d_mint_leaf", label: "ورقة النماء 3D", desc: "نضارة نعناعية ثلاثية الأبعاد", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i7" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#A7F3D0"/><stop offset="55%" stop-color="#14B8A6"/><stop offset="100%" stop-color="#0F766E"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i7)"/><path d="M30 86 C32 46 56 26 92 26 C92 62 72 86 30 86 Z" fill="#FFFDF7" opacity="0.95"/><path d="M32 88 C46 74 62 58 82 38" stroke="#0F766E" stroke-width="5" stroke-linecap="round"/></svg>` },
  { id: "i3d_amber_crown", label: "التاج العنبري 3D", desc: "تاج الإتقان على خلفية عاجية", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i8" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FEF3C7"/><stop offset="100%" stop-color="#FDE68A"/></linearGradient><linearGradient id="v37i8b" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#B45309"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i8)"/><polygon points="24,84 31,42 50,62 60,34 70,62 89,42 96,84" fill="url(#v37i8b)"/><rect x="24" y="86" width="72" height="10" rx="5" fill="#D97706"/><circle cx="60" cy="28" r="5" fill="#F59E0B"/></svg>` },
  { id: "i3d_sky_prism", label: "المنشور السماوي 3D", desc: "هرم كريستالي بلون السماء", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i9" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7DD3FC"/><stop offset="60%" stop-color="#0EA5E9"/><stop offset="100%" stop-color="#0369A1"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i9)"/><polygon points="60,22 24,90 96,90" fill="#FFFFFF" opacity="0.92"/><polygon points="60,22 96,90 60,76" fill="#BAE6FD"/><polygon points="60,22 24,90 60,76" fill="#FFFFFF"/></svg>` },
  { id: "i3d_rose_gem", label: "الجوهرة الوردية 3D", desc: "جوهرة كوارتز لامعة", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i10" cx="30%" cy="25%" r="75%"><stop offset="0%" stop-color="#FBCFE8"/><stop offset="55%" stop-color="#EC4899"/><stop offset="100%" stop-color="#9D174D"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i10)"/><polygon points="40,30 80,30 96,52 60,94 24,52" fill="#FFFDF7" opacity="0.92"/><polygon points="40,30 80,30 60,52" fill="#FBCFE8"/><polygon points="60,52 96,52 60,94" fill="#F9A8D4"/></svg>` },
  { id: "i3d_teal_book", label: "الكتاب والمصحف 3D", desc: "علم وهداية بتصميم مجسّم", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i11" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5EEAD4"/><stop offset="60%" stop-color="#0D9488"/><stop offset="100%" stop-color="#115E59"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i11)"/><path d="M24 38 C38 32 52 34 60 42 C68 34 82 32 96 38 V84 C82 78 68 80 60 88 C52 80 38 78 24 84 Z" fill="#FFFDF7"/><line x1="60" y1="42" x2="60" y2="88" stroke="#0D9488" stroke-width="4"/></svg>` },
  { id: "i3d_sunset_clock", label: "ساعة الإنجاز 3D", desc: "انضباط الوقت والتركيز", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i12" cx="30%" cy="25%" r="75%"><stop offset="0%" stop-color="#FECACA"/><stop offset="55%" stop-color="#FB7185"/><stop offset="100%" stop-color="#BE123C"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i12)"/><circle cx="60" cy="62" r="34" fill="#FFFDF7"/><circle cx="60" cy="62" r="28" fill="none" stroke="#FDA4AF" stroke-width="3"/><path d="M60 44 V62 L73 70" stroke="#BE123C" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="52" y="18" width="16" height="7" rx="3.5" fill="#FFFDF7"/></svg>` },
  { id: "i3d_violet_star", label: "النجم البنفسجي 3D", desc: "تألق وتميّز يومي", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i13" cx="30%" cy="25%" r="75%"><stop offset="0%" stop-color="#DDD6FE"/><stop offset="55%" stop-color="#8B5CF6"/><stop offset="100%" stop-color="#5B21B6"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i13)"/><polygon points="60,20 71,46 99,48 77,66 84,94 60,79 36,94 43,66 21,48 49,46" fill="#FFFDF7"/><polygon points="60,20 71,46 60,60" fill="#EDE9FE"/></svg>` },
  { id: "i3d_copper_scale", label: "الميزان النحاسي 3D", desc: "توازن المكاتب والمحاسبة", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i14" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FED7AA"/><stop offset="55%" stop-color="#EA580C"/><stop offset="100%" stop-color="#7C2D12"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i14)"/><rect x="56" y="28" width="8" height="58" rx="4" fill="#FFFDF7"/><rect x="34" y="84" width="52" height="10" rx="5" fill="#FDE68A"/><rect x="24" y="38" width="72" height="7" rx="3.5" fill="#FFFDF7"/><circle cx="34" cy="60" r="11" fill="#FFFDF7" opacity="0.9"/><circle cx="86" cy="60" r="11" fill="#FFFDF7" opacity="0.9"/></svg>` },
  { id: "i3d_jade_target", label: "الهدف الدقيق 3D", desc: "حلقات تركيز ثلاثية الأبعاد", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i15" cx="30%" cy="25%" r="75%"><stop offset="0%" stop-color="#BBF7D0"/><stop offset="55%" stop-color="#22C55E"/><stop offset="100%" stop-color="#15803D"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i15)"/><circle cx="60" cy="60" r="36" fill="#FFFFFF" opacity="0.95"/><circle cx="60" cy="60" r="24" fill="#22C55E"/><circle cx="60" cy="60" r="12" fill="#FFFFFF"/><circle cx="60" cy="60" r="5" fill="#15803D"/></svg>` },
  { id: "i3d_peach_trophy", label: "كأس التميز 3D", desc: "إنجاز متواصل بلمسة مشمشية", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i16" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFEDD5"/><stop offset="55%" stop-color="#FB923C"/><stop offset="100%" stop-color="#C2410C"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i16)"/><path d="M36 28 H84 V52 C84 66 73 76 60 76 C47 76 36 66 36 52 Z" fill="#FFFDF7"/><rect x="54" y="74" width="12" height="14" fill="#FDE68A"/><rect x="40" y="86" width="40" height="9" rx="4.5" fill="#FFFDF7"/></svg>` },
  { id: "i3d_azure_rocket", label: "الانطلاقة السماوية 3D", desc: "زخم يومي متصاعد", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i17" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#BAE6FD"/><stop offset="55%" stop-color="#3B82F6"/><stop offset="100%" stop-color="#1D4ED8"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i17)"/><path d="M60 20 C76 34 82 54 76 78 H44 C38 54 44 34 60 20 Z" fill="#FFFDF7"/><circle cx="60" cy="48" r="9" fill="#3B82F6"/><path d="M44 64 L30 78 H44 Z M76 64 L90 78 H76 Z" fill="#FDE047"/><path d="M52 82 L60 98 L68 82 Z" fill="#FB923C"/></svg>` },
  { id: "i3d_olive_lighthouse", label: "المنارة المضيئة 3D", desc: "بصيرة وثبات في الطريق", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i18" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#D9F99D"/><stop offset="55%" stop-color="#65A30D"/><stop offset="100%" stop-color="#3F6212"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i18)"/><polygon points="50,36 70,36 76,92 44,92" fill="#FFFDF7"/><rect x="46" y="24" width="28" height="12" rx="6" fill="#FDE047"/><polygon points="22,24 46,30 22,38" fill="#FEF08A" opacity="0.6"/><polygon points="98,24 74,30 98,38" fill="#FEF08A" opacity="0.6"/></svg>` },
  { id: "i3d_ivory_scroll", label: "الميثاق العاجي 3D", desc: "قواعد ومنظومة راسخة", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><linearGradient id="v37i19" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F5F5F4"/><stop offset="55%" stop-color="#D6D3D1"/><stop offset="100%" stop-color="#78716C"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i19)"/><rect x="30" y="24" width="60" height="72" rx="14" fill="#FFFDF7"/><rect x="42" y="40" width="36" height="6" rx="3" fill="#B45309"/><rect x="42" y="54" width="28" height="6" rx="3" fill="#D97706"/><rect x="42" y="68" width="32" height="6" rx="3" fill="#F59E0B"/></svg>` },
  { id: "i3d_diamond_11", label: "جوهرة الـ 11 الماسية", desc: "شعار رقم 11 بلمعة ماسية 3D", svg: `<svg viewBox="0 0 120 120" fill="none"><defs><radialGradient id="v37i20" cx="30%" cy="22%" r="78%"><stop offset="0%" stop-color="#A5F3FC"/><stop offset="50%" stop-color="#06B6D4"/><stop offset="100%" stop-color="#155E75"/></radialGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#v37i20)"/><polygon points="60,16 102,60 60,104 18,60" fill="#FFFFFF" opacity="0.20" stroke="#FFFFFF" stroke-width="3"/><rect x="44" y="39" width="11" height="42" rx="5.5" fill="#FFFFFF"/><rect x="65" y="39" width="11" height="42" rx="5.5" fill="#FFFFFF"/></svg>` }
];


const LIGHT_THEMES_3D_V37 = {
  lt3d_porcelain_emerald: { title: "خزفي زمردي 3D", desc: "أبيض خزفي نقي ولمسات زمردية بارزة", bg: "radial-gradient(circle at 12% 10%, rgba(16,185,129,0.16), transparent 40%), linear-gradient(180deg, #F3F8F6 0%, #E7F3EE 100%)", card: "#FFFFFF", card2: "#F1F8F5", text: "#0B2920", muted: "#4A6B60", accent: "#059669", accent2: "#10B981", top1: "#065F46", top2: "#059669", topFg: "#FFFFFF", border: "rgba(5,150,105,0.20)", navBg: "rgba(255,255,255,0.94)", dots: ["#E7F3EE","#059669","#10B981"] },
  lt3d_peach_clay: { title: "مشمشي طيني 3D", desc: "طيني ناعم دافئ وأزرار مشمشية", bg: "radial-gradient(circle at 86% 14%, rgba(251,146,60,0.20), transparent 42%), linear-gradient(180deg, #FDF6F0 0%, #F7EAE0 100%)", card: "#FFFBF7", card2: "#F8EDE3", text: "#362016", muted: "#755849", accent: "#EA580C", accent2: "#F97316", top1: "#C2410C", top2: "#EA580C", topFg: "#FFFFFF", border: "rgba(234,88,12,0.18)", navBg: "rgba(255,251,247,0.95)", dots: ["#F7EAE0","#EA580C","#FB923C"] },
  lt3d_sky_glass: { title: "سماوي زجاجي 3D", desc: "أزرق سماوي صافٍ بلمعان زجاجي", bg: "radial-gradient(circle at 18% 12%, rgba(56,189,248,0.22), transparent 44%), linear-gradient(180deg, #EFF7FE 0%, #E1EFFC 100%)", card: "#FFFFFF", card2: "#EEF6FD", text: "#0F2942", muted: "#4D6C8A", accent: "#0284C7", accent2: "#38BDF8", top1: "#0369A1", top2: "#0EA5E9", topFg: "#FFFFFF", border: "rgba(2,132,199,0.20)", navBg: "rgba(255,255,255,0.94)", dots: ["#E1EFFC","#0284C7","#38BDF8"] },
  lt3d_mint_breeze: { title: "نسيم النعناع 3D", desc: "نعناعي هادئ مريح للعين طوال اليوم", bg: "radial-gradient(circle at 80% 18%, rgba(45,212,191,0.20), transparent 44%), linear-gradient(180deg, #EFFCF9 0%, #DDF7F2 100%)", card: "#FFFFFF", card2: "#ECFBF8", text: "#0F312E", muted: "#48706C", accent: "#0D9488", accent2: "#2DD4BF", top1: "#115E59", top2: "#0D9488", topFg: "#FFFFFF", border: "rgba(13,148,136,0.20)", navBg: "rgba(255,255,255,0.95)", dots: ["#DDF7F2","#0D9488","#2DD4BF"] },
  lt3d_sand_gold: { title: "رملي ذهبي ملكي 3D", desc: "الرملي الفاخر والذهبي الدافئ 3D", bg: "radial-gradient(circle at 82% 10%, rgba(245,158,11,0.18), transparent 40%), linear-gradient(180deg, #FCF7EC 0%, #F4E9D2 100%)", card: "#FFFDF8", card2: "#F8EFE0", text: "#2E1C06", muted: "#6F593D", accent: "#B45309", accent2: "#F59E0B", top1: "#78350F", top2: "#B45309", topFg: "#FFFDF7", border: "rgba(180,83,9,0.22)", navBg: "rgba(255,253,248,0.95)", dots: ["#F4E9D2","#B45309","#F59E0B"] },
  lt3d_lavender_silk: { title: "حرير اللافندر 3D", desc: "بنفسجي ناعم وبريق لؤلؤي عصري", bg: "radial-gradient(circle at 16% 16%, rgba(167,139,250,0.22), transparent 44%), linear-gradient(180deg, #F6F3FF 0%, #ECE6FE 100%)", card: "#FFFFFF", card2: "#F4F0FF", text: "#231942", muted: "#5E5184", accent: "#7C3AED", accent2: "#A78BFA", top1: "#5B21B6", top2: "#7C3AED", topFg: "#FFFFFF", border: "rgba(124,58,237,0.19)", navBg: "rgba(255,255,255,0.94)", dots: ["#ECE6FE","#7C3AED","#A78BFA"] },
  lt3d_coral_sunrise: { title: "شروق المرجان 3D", desc: "مرجاني حيوي مع خلفية عاجية صافية", bg: "radial-gradient(circle at 84% 12%, rgba(251,113,133,0.18), transparent 42%), linear-gradient(180deg, #FFF5F5 0%, #FCE8E8 100%)", card: "#FFFFFF", card2: "#FFF1F2", text: "#3B131E", muted: "#7B4A57", accent: "#E11D48", accent2: "#FB7185", top1: "#BE123C", top2: "#F43F5E", topFg: "#FFFFFF", border: "rgba(225,29,72,0.18)", navBg: "rgba(255,255,255,0.95)", dots: ["#FCE8E8","#E11D48","#FB7185"] },
  lt3d_turquoise_aqua: { title: "فيروزي مائي 3D", desc: "صفاء مائي وأزرار سيان بارزة 3D", bg: "radial-gradient(circle at 20% 10%, rgba(6,182,212,0.18), transparent 42%), linear-gradient(180deg, #ECFEFF 0%, #DCF7FB 100%)", card: "#FFFFFF", card2: "#EEFBFC", text: "#0C313B", muted: "#436B75", accent: "#0891B2", accent2: "#22D3EE", top1: "#155E75", top2: "#0891B2", topFg: "#FFFFFF", border: "rgba(8,145,178,0.20)", navBg: "rgba(255,255,255,0.95)", dots: ["#DCF7FB","#0891B2","#22D3EE"] },
  lt3d_pistachio_soft: { title: "فستقي هادئ 3D", desc: "أخضر فستقي مريح للقراءة الطويلة", bg: "radial-gradient(circle at 85% 20%, rgba(132,204,22,0.16), transparent 42%), linear-gradient(180deg, #F5FAEE 0%, #E9F4DC 100%)", card: "#FFFFFF", card2: "#F2F8EA", text: "#1F3310", muted: "#536B3F", accent: "#4D7C0F", accent2: "#84CC16", top1: "#3F6212", top2: "#65A30D", topFg: "#FFFFFF", border: "rgba(77,124,15,0.20)", navBg: "rgba(255,255,255,0.95)", dots: ["#E9F4DC","#4D7C0F","#84CC16"] },
  lt3d_rose_quartz: { title: "كوارتز وردي ناعم 3D", desc: "وردي لؤلؤي ناعم بتباين نصوص واضح", bg: "radial-gradient(circle at 18% 18%, rgba(236,72,153,0.15), transparent 42%), linear-gradient(180deg, #FDF4F8 0%, #F9E6F0 100%)", card: "#FFFFFF", card2: "#FCF0F6", text: "#3B1228", muted: "#794D65", accent: "#DB2777", accent2: "#F472B6", top1: "#9D174D", top2: "#DB2777", topFg: "#FFFFFF", border: "rgba(219,39,119,0.18)", navBg: "rgba(255,255,255,0.95)", dots: ["#F9E6F0","#DB2777","#F472B6"] },
  lt3d_arctic_frost: { title: "ثلجي جليدي 3D", desc: "رمادي ثلجي فاخر وأزرق هندسي دقيق", bg: "radial-gradient(circle at 50% 0%, rgba(148,163,184,0.16), transparent 48%), linear-gradient(180deg, #F4F7FA 0%, #E7EEF5 100%)", card: "#FFFFFF", card2: "#F1F5F9", text: "#0F172A", muted: "#475569", accent: "#334155", accent2: "#0EA5E9", top1: "#1E293B", top2: "#334155", topFg: "#FFFFFF", border: "rgba(51,65,85,0.18)", navBg: "rgba(255,255,255,0.95)", dots: ["#E7EEF5","#334155","#0EA5E9"] },
  lt3d_apricot_cream: { title: "كريمة المشمش 3D", desc: "درجات كريمية مشرقة مع لمسات عنبرية", bg: "radial-gradient(circle at 20% 10%, rgba(251,191,36,0.20), transparent 44%), linear-gradient(180deg, #FFFBF2 0%, #FEF1DC 100%)", card: "#FFFFFF", card2: "#FFF7E8", text: "#3A2208", muted: "#785D3D", accent: "#D97706", accent2: "#FBBF24", top1: "#B45309", top2: "#F59E0B", topFg: "#FFFFFF", border: "rgba(217,119,6,0.20)", navBg: "rgba(255,255,255,0.95)", dots: ["#FEF1DC","#D97706","#FBBF24"] },
  lt3d_sage_ceramic: { title: "ميرمية خزفية 3D", desc: "أخضر ميرمية هادئ بطابع استوديو نقي", bg: "radial-gradient(circle at 80% 12%, rgba(110,168,144,0.18), transparent 42%), linear-gradient(180deg, #F2F6F4 0%, #E3ECE8 100%)", card: "#FFFFFF", card2: "#EDF3F0", text: "#182E26", muted: "#4E695F", accent: "#2F6F5B", accent2: "#529B83", top1: "#235344", top2: "#3A7D68", topFg: "#FFFFFF", border: "rgba(47,111,91,0.20)", navBg: "rgba(255,255,255,0.95)", dots: ["#E3ECE8","#2F6F5B","#529B83"] },
  lt3d_honey_amber: { title: "عسل وعنبر مضيء 3D", desc: "إشراقة عسلية صافية وتباين حاد", bg: "radial-gradient(circle at 12% 14%, rgba(245,158,11,0.22), transparent 44%), linear-gradient(180deg, #FFFBEB 0%, #FDF2CC 100%)", card: "#FFFFFF", card2: "#FEF8E2", text: "#332005", muted: "#73582E", accent: "#CA8A04", accent2: "#F59E0B", top1: "#92400E", top2: "#D97706", topFg: "#FFFFFF", border: "rgba(202,138,4,0.22)", navBg: "rgba(255,255,255,0.95)", dots: ["#FDF2CC","#CA8A04","#F59E0B"] },
  lt3d_cobalt_cloud: { title: "سحابة كوبالتية 3D", desc: "أزرق ملكي فاتح مع بطاقات ناصعة", bg: "radial-gradient(circle at 84% 12%, rgba(59,130,246,0.18), transparent 44%), linear-gradient(180deg, #F1F5FF 0%, #E2EBFE 100%)", card: "#FFFFFF", card2: "#EDF2FF", text: "#14244C", muted: "#4A5F8D", accent: "#2563EB", accent2: "#60A5FA", top1: "#1D4ED8", top2: "#3B82F6", topFg: "#FFFFFF", border: "rgba(37,99,235,0.20)", navBg: "rgba(255,255,255,0.95)", dots: ["#E2EBFE","#2563EB","#60A5FA"] },
  lt3d_berry_blush: { title: "توتي فاتح 3D", desc: "درجات توتية ناعمة ولمعة عصرية", bg: "radial-gradient(circle at 20% 15%, rgba(192,38,211,0.14), transparent 44%), linear-gradient(180deg, #FCF4FF 0%, #F5E6FC 100%)", card: "#FFFFFF", card2: "#F9EEFD", text: "#33123E", muted: "#6F4E7B", accent: "#A21CAF", accent2: "#D946EF", top1: "#86198F", top2: "#C026D3", topFg: "#FFFFFF", border: "rgba(162,28,175,0.18)", navBg: "rgba(255,255,255,0.95)", dots: ["#F5E6FC","#A21CAF","#D946EF"] },
  lt3d_olive_morning: { title: "زيتوني صباحي 3D", desc: "أخضر زيتوني فاتح مستوحى من الطبيعة", bg: "radial-gradient(circle at 80% 16%, rgba(101,163,13,0.14), transparent 44%), linear-gradient(180deg, #F6F8F0 0%, #EBF0DE 100%)", card: "#FFFFFF", card2: "#F2F5E9", text: "#233016", muted: "#59684A", accent: "#557A24", accent2: "#84A942", top1: "#3B5718", top2: "#5E852A", topFg: "#FFFFFF", border: "rgba(85,122,36,0.20)", navBg: "rgba(255,255,255,0.95)", dots: ["#EBF0DE","#557A24","#84A942"] },
  lt3d_vanilla_latte: { title: "فانيلا لاتيه 3D", desc: "كريمي قهوي دافئ ومريح للعين", bg: "radial-gradient(circle at 18% 12%, rgba(180,130,85,0.16), transparent 44%), linear-gradient(180deg, #FAF6F1 0%, #EFE6DB 100%)", card: "#FFFDFB", card2: "#F5EDE4", text: "#2D1C10", muted: "#6F5847", accent: "#8B5A2B", accent2: "#C08552", top1: "#5C3720", top2: "#8B5A2B", topFg: "#FFFDF9", border: "rgba(139,90,43,0.20)", navBg: "rgba(255,253,251,0.95)", dots: ["#EFE6DB","#8B5A2B","#C08552"] },
  lt3d_indigo_mist: { title: "ضباب نيلي فاتح 3D", desc: "نيلي ناعم ببطاقات مشرقة وأزرار بارزة", bg: "radial-gradient(circle at 84% 12%, rgba(99,102,241,0.18), transparent 44%), linear-gradient(180deg, #F2F4FF 0%, #E4E8FE 100%)", card: "#FFFFFF", card2: "#EEF0FF", text: "#1B1E4B", muted: "#53588A", accent: "#4F46E5", accent2: "#818CF8", top1: "#3730A3", top2: "#4F46E5", topFg: "#FFFFFF", border: "rgba(79,70,229,0.20)", navBg: "rgba(255,255,255,0.95)", dots: ["#E4E8FE","#4F46E5","#818CF8"] },
  lt3d_pearl_studio: { title: "استوديو اللؤلؤ النقي 3D", desc: "أبيض لؤلؤي ناصع مع ترويسة فاتحة أنيقة", bg: "radial-gradient(circle at 14% 10%, rgba(255,255,255,0.95), transparent 46%), linear-gradient(180deg, #F7F7F8 0%, #EAECEF 100%)", card: "#FFFFFF", card2: "#F4F5F7", text: "#111827", muted: "#525B6B", accent: "#0F766E", accent2: "#F59E0B", top1: "#FFFFFF", top2: "#F3F4F6", topFg: "#111827", border: "rgba(15,23,42,0.10)", navBg: "rgba(255,255,255,0.96)", dots: ["#EAECEF","#0F766E","#F59E0B"] }
};


const NAV_STYLES_3D_V37 = [
  ["nav3d_floating_pill", "1) كبسولة عائمة 3D"],
  ["nav3d_dock_edge", "2) شريط ملتصق 3D عريض"],
  ["nav3d_clay_puffy", "3) طيني منتفخ 3D"],
  ["nav3d_glass_prism", "4) زجاجي مصنفر لامع"],
  ["nav3d_elevated_orbs", "5) أزرار كروية بارزة"],
  ["nav3d_active_pop", "6) زر نشط مرتفع للأعلى"],
  ["nav3d_top_beam", "7) مؤشر ضوئي علوي"],
  ["nav3d_bottom_glow", "8) خط مضيء سفلي"],
  ["nav3d_split_tiles", "9) بلاطات منفصلة 3D"],
  ["nav3d_capsule_ring", "10) إطار مزدوج نافر"],
  ["nav3d_notch_arch", "11) قوس مركزي ناعم"],
  ["nav3d_accent_bar", "12) شريط كامل بلون السمة"],
  ["nav3d_bevel_slate", "13) حواف مشطوفة هندسية"],
  ["nav3d_minimal_float", "14) عائم رفيع أنيق"],
  ["nav3d_neumorph_in", "15) نافر ومحفور 3D"],
  ["nav3d_pill_tabs", "16) ألسنة تبويب عريضة"],
  ["nav3d_diamond_icon", "17) أيقونات ماسية 3D"],
  ["nav3d_soft_gradient", "18) تدرج لؤلؤي ناعم"],
  ["nav3d_bordered_pro", "19) إطار بارز بظل عميق"],
  ["nav3d_compact_island", "20) جزيرة ذكية مدمجة"]
];


const CARD_STYLES_3D_V37 = [
  ["card3d_soft_clay", "1) طيني 3D منتفخ"],
  ["card3d_neumorph_out", "2) نافر ناعم Neumorphic"],
  ["card3d_glass_gloss", "3) زجاجي لامع مضيء"],
  ["card3d_bevel_pro", "4) حافة مشطوفة 3D"],
  ["card3d_accent_rail", "5) شريط جانبي ملوّن"],
  ["card3d_top_crown", "6) تاج علوي ملوّن 3D"],
  ["card3d_double_frame", "7) إطار مزدوج فاخر"],
  ["card3d_deep_float", "8) بطاقة طافية بظل عميق"],
  ["card3d_arch_pill", "9) زوايا مقوّسة ناعمة"],
  ["card3d_sharp_tech", "10) هندسي حاد 3D"],
  ["card3d_diagonal_cut", "11) زوايا مائلة متناظرة"],
  ["card3d_layered_stack", "12) أوراق متراكبة 3D"],
  ["card3d_porcelain", "13) خزفي ناعم بحد رفيع"],
  ["card3d_inset_frame", "14) إطار داخلي محفور"],
  ["card3d_bottom_ledge", "15) قاعدة سفلية سميكة 3D"],
  ["card3d_glow_aura", "16) هالة ناعمة بلون السمة"],
  ["card3d_notebook_tab", "17) بطاقة دفتر بلسان"],
  ["card3d_split_header", "18) ترويسة بطاقة بارزة"],
  ["card3d_soft_capsule", "19) كبسولة رحبة مريحة"],
  ["card3d_studio_flat3d", "20) استوديو متوازن واقعي"]
];

const APP_ICONS = [...LAUNCHER_PRESETS.map(p => ({ id: p.iconId, label: p.label, svg: p.svg })), ...ICONS_3D_V37.map(p => ({ id: p.id, label: p.label, svg: p.svg }))];

let PREFS = loadPrefs();
let DB = loadDB();
let STATE = {
  tab: "today",
  selectedDate: getTodayISO(),
  emergencyMode: false,
  metricMode: PREFS.defaultMetric || "actual",
  periodFilter: "all",
  chartYearFilter: "ALL",
  dashSubTab: "timeline",
  chartOffice1: "",
  chartOffice2: "NONE",
  officeChartGran: "weekly",
  habitFilter: "all",
  annualCalYear: "",
  reportRange: "7",
  simWeak1: 20,
  simWeak2: 15,
  openOfficeId: null,
  expandAllOffices: false,
  officeShieldMap: {},
  pickerSlotIdx: null,
  rulesSubTab: "offices",
  studioTab: "themes",
  rulesOfficeFilter: "ALL",
  habitsSearch: "",
  rulesSearch: "",
  logSearch: "",
  logYearFilter: "ALL",
  taskHistoryQuery: "",
  timeWindowMode: "auto",
  ceTargetKey: "O:O01",
  ceLagMode: "nextDay",
  showWeeklyReview: null,
  showTomSuggestions: null,
  openSubtaskSlot: -1,
  iconSubTab: "internal",
  fineOpenSec: "fx",
  habitsViewMode: "cards",
  searchDomainFilter: "all",
  searchMode: "hybrid",
  audioHubTab: "audio"
};

let PIN_INPUT = "";

function escHtml(str) {
  return String(str === null || str === undefined ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrency() {
  return (DB.settings && DB.settings.currency) || "$";
}

function getMaxTasks() {
  const n = parseInt(DB.settings && DB.settings.maxTasksPerDay, 10);
  return (!isNaN(n) && n >= 1 && n <= 7) ? n : 3;
}

function getReviewDay() {
  const n = parseInt(DB.settings && DB.settings.reviewDay, 10);
  return (!isNaN(n) && n >= 0 && n <= 6) ? n : 5;
}

function loadPrefs() {
  const def = {
    theme: localStorage.getItem("jamal_v12_theme") || "light",
    palette: "gold", // gold | emerald | navy | slate | burgundy | olive | bronze | teal | custom
    customPrimary: "#4A2C00",
    customAccent: "#B45309",
    fontSize: "medium", // small | medium | large | xlarge
    density: "normal", // normal | compact
    defaultMetric: "actual", // actual | capped
    appTitle: "منظومة المكاتب الـ 11",
    appSub: "متابعة يومية • قيادة • انضباط",
    lastSeenVersion: "",
    appIconId: "badge11",
    customLogoDataUrl: "",
    pinEnabled: false,
    pinHash: "",
    pinLen: 4,
    patternEnabled: false,
    patternHash: "",
    bioEnabled: false,
    lockOnResume: false,
    lastBackupDate: "",
    localUpdatedAt: 0,
    syncEmail: "",
    syncUrl: "",
    syncSecret: "",
    syncDeviceName: "هاتفي الأساسي",
    syncAuto: false,
    lastSyncedAt: 0,
    lastSyncStatus: "",
    activeLauncherAlias: "Launcher1",
    syncInternalWithLauncher: true,
    focusSilent: false,
    hapticsEnabled: true,
    notifEnabled: false,
    notifFajrOn: true,
    notifFajrTime: "04:30",
    notifEveningOn: true,
    notifEveningTime: "22:45",
    notifReviewOn: true,
    notifReviewTime: "15:00",
    notifSpend24hOn: true,
    notifFocusDoneOn: true,
    amoled: false,
    autoTheme: false,
    lockTimeoutSec: 5,
    showHijri: true,
    hijriOffset: 0,
    cloudEncryptEnabled: false,
    cloudEncryptHint: "",
    cardSignature: "",
    uiStylePreset: "studio_196023_2",
    barStylePreset: "nav3d_floating_pill",
    cardStylePreset: "card3d_soft_clay",
    font3dMode: "headings",
    fontFamilyKey: "cairo",
    fontScalePct: 100,
    lineHeightVal: 1.58,
    letterSpacingEm: 0,
    cardRadiusPx: 20,
    glossLevelPct: 35,
    glassOpacityPct: 88,
    depth3dPct: 55,
    borderOpacityPct: 22,
    borderWidthPx: 1,
    cardPadPx: 13,
    topBarOpacityPct: 96,
    navBarOpacityPct: 95,
    blurStrengthPx: 12,
    motionSpeedMs: 180,
    textContrastBoostPct: 100,
    cardSheenAngleDeg: 145,
    shadowSpreadPct: 35,
    showWeekStrip: true,
    showHijriBar: true,
    showTopProgress: true,
    showTopFab: true,
    showQuickDock: true,
    ultraPerfMode: false,
    fajrHabitIds: ["H05", "H06", "H07", "H09", "H40"],
    eveningHabitIds: ["H01", "H02", "H03", "H04"],
    hiddenDashTabs: [],
    swipeEnabled: true,
    swipeScope: "pages",
    swipeDir: "rtl_natural",
    modalStyle3d: "floating_3d",
    pop3dLevel: "strong",
    pageTransitionEffect: "ribbon",
    swipeLoop: true,
    transitionSpeedMs: 260,
    audioMasterOn: true,
    audioUiClicks: false,
    audioConfirmOn: true,
    audioErrorOn: true,
    audioFocusOn: true,
    audioRespectSilent: true,
    audioVolumePct: 85,
    audioRepeatCount: 1,
    audioToneConfirm: "off11_chime_warm",
    audioToneFocus: "off11_alert_focus",
    audioToneFajr: "off11_fajr_melody",
    audioToneEvening: "off11_bell_crystal",
    audioToneFinance: "off11_chime_warm",
    audioToneError: "off11_error_low",
    audioCustomToneDataUrl: "",
    audioCustomToneName: "",
    notifFajrVib: true,
    notifEveningVib: true,
    notifFocusVib: true,
    notifFinanceVib: true,
    notifImportance: 4,
    notifInAppBanner: true,
    vibTouchOn: true,
    vibNotifOn: true,
    vibAlertOn: true,
    vibTouchPattern: "gentle",
    vibConfirmPattern: "double",
    vibAlertPattern: "strong",
    vibCustomTimings: "0,45,60,90",
    vibAmplitude: 180,
    widgetTheme: "dark_amber",
    widgetShowHijri: true,
    widgetShowPriority: true,
    widgetShowButtons: true,
    customTokensEnabled: false,
    customTokens: {},
    savedThemePresets: [],
    reduceMotion: false,
    verticalMotionStyle: "smooth"
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const merged = { ...def, ...JSON.parse(raw) };
      if (/^منظومة المكاتب الـ 11\s*★\s*V(?:1[0-9]|20)/.test(merged.appTitle || "")) {
        merged.appTitle = def.appTitle;
      }
      if (/^(18 رسماً|مؤقت خلفية|واجهة عصرية|إشعارات • اهتزاز|هجري • تشفير)/.test(merged.appSub || "")) {
        merged.appSub = def.appSub;
      }
      return merged;
    }
  } catch (e) {}
  return def;
}

function savePrefs() {
  const prefJson = JSON.stringify(PREFS);
  try {
    localStorage.setItem(PREFS_KEY, prefJson);
    localStorage.setItem("jamal_v12_theme", PREFS.theme);
  } catch (e) {
    logDiag("PREFS_LS_FALLBACK", "localStorage full for prefs — using IndexedDB");
  }
  if (typeof mirrorToOfficesIDB === "function") mirrorToOfficesIDB(PREFS_KEY, prefJson);
  applyPrefs();
}

function shadeHex(hex, percent) {
  let c = (hex || "#4A2C00").replace("#", "");
  if (c.length === 3) c = c.split("").map(x => x + x).join("");
  if (c.length !== 6) return "#4A2C00";
  const num = parseInt(c, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 255) + Math.round(2.55 * percent)));
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function scopeSvgIds(svgStr, scopeKey) {
  if (!svgStr || !scopeKey) return svgStr || "";
  const ids = [];
  svgStr.replace(/\bid="([^"]+)"/g, (_, id) => { ids.push(id); return ""; });
  if (!ids.length) return svgStr;
  let out = svgStr;
  ids.forEach(id => {
    const safe = `${id}_${scopeKey}`;
    out = out.split(`id="${id}"`).join(`id="${safe}"`);
    out = out.split(`url(#${id})`).join(`url(#${safe})`);
  });
  return out;
}

function renderAppLogoMarkup(scopeKey = "hdr") {
  if (PREFS.customLogoDataUrl) {
    return `<img src="${PREFS.customLogoDataUrl}" alt="logo">`;
  }
  const found = APP_ICONS.find(x => x.id === PREFS.appIconId) || APP_ICONS[0];
  return scopeSvgIds(found.svg, scopeKey);
}

function getEffectiveDarkMode() {
  if (PREFS.autoTheme) {
    const hr = new Date().getHours();
    return (hr >= 19 || hr < 5);
  }
  return PREFS.theme === "dark";
}

function applyPrefs() {
  const root = document.documentElement;
  const isDark = getEffectiveDarkMode();
  root.setAttribute("data-theme", isDark ? "dark" : "light");
  root.setAttribute("data-density", PREFS.density === "compact" ? "compact" : "normal");

  // Font size is unified in applyFullDisplayStudioVars() via PREFS.fontScalePct

  // Apply Color Palette
  let p = THEME_PALETTES[PREFS.palette] || THEME_PALETTES.gold;
  if (PREFS.palette === "custom") {
    const cp = PREFS.customPrimary || "#4A2C00";
    const ca = PREFS.customAccent || "#B45309";
    p = {
      bg: "#F8F6F2", card: "#FFFFFF", cardAlt: "#EFECE6", border: "#DDD6CC",
      primary: cp, primary2: shadeHex(cp, 14), accent: ca, gold: shadeHex(ca, 10), goldSoft: "#FEF3C7",
      darkPrimary: shadeHex(ca, 28), darkAccent: shadeHex(ca, 22), darkGoldSoft: "#2C261F",
      top1: cp, top2: shadeHex(cp, 16), darkTop1: shadeHex(cp, -25), darkTop2: cp
    };
  }

  root.style.setProperty("--top-grad-1", p.top1);
  root.style.setProperty("--top-grad-2", p.top2);
  root.style.setProperty("--top-dark-1", p.darkTop1);
  root.style.setProperty("--top-dark-2", p.darkTop2);

  if (isDark) {
    const isAmoled = !!PREFS.amoled;
    root.style.setProperty("--bg", isAmoled ? "#000000" : "#141210");
    root.style.setProperty("--card", isAmoled ? "#0A0A0A" : "#1F1B17");
    root.style.setProperty("--card-alt", isAmoled ? "#141414" : "#29231D");
    root.style.setProperty("--border", isAmoled ? "#262626" : "#3F352B");
    if (isAmoled) {
      root.style.setProperty("--top-dark-1", "#000000");
      root.style.setProperty("--top-dark-2", "#111111");
    }
    root.style.setProperty("--primary", p.darkPrimary);
    root.style.setProperty("--accent", p.darkAccent);
    root.style.setProperty("--gold", p.darkPrimary);
    root.style.setProperty("--gold-soft", p.darkGoldSoft);
  } else {
    root.style.setProperty("--bg", p.bg);
    root.style.setProperty("--card", p.card);
    root.style.setProperty("--card-alt", p.cardAlt);
    root.style.setProperty("--border", p.border);
    root.style.setProperty("--primary", p.primary);
    root.style.setProperty("--accent", p.accent);
    root.style.setProperty("--gold", p.gold);
    root.style.setProperty("--gold-soft", p.goldSoft);
  }

  const topHex = isDark ? (PREFS.amoled ? "#000000" : p.darkTop1) : p.top1;
  const metaTC = document.getElementById("metaThemeColor");
  if (metaTC) metaTC.setAttribute("content", topHex);
  syncNativeStatusBar(topHex);

  updateMenuAlertDot();
  const verPill = document.getElementById("verPill");
  if (verPill) verPill.textContent = APP_VERSION_SHORT;

  const titleEl = document.getElementById("topTitle");
  if (titleEl) titleEl.textContent = PREFS.appTitle || "منظومة المكاتب الـ 11";
  const subEl = document.getElementById("topSub");
  if (subEl) subEl.textContent = PREFS.appSub || "نسخة أندرويد الكاملة";
  const pinTitleEl = document.getElementById("pinTitle");
  if (pinTitleEl) pinTitleEl.textContent = PREFS.appTitle || "منظومة المكاتب الـ 11";

  let uiStyle = PREFS.uiStylePreset || "studio_196023_2";
  if (typeof LEGACY_STYLE_MIGRATION_V39 !== "undefined" && LEGACY_STYLE_MIGRATION_V39[uiStyle]) {
    uiStyle = LEGACY_STYLE_MIGRATION_V39[uiStyle];
    PREFS.uiStylePreset = uiStyle;
  }
  const isLightOnlyPreset = (typeof LIGHT_THEMES_3D_V37 !== "undefined" && !!LIGHT_THEMES_3D_V37[uiStyle]) ||
    ["studio_196023_2", "clay_pastel", "emerald_glass_3d", "aero_cobalt_3d", "terracotta_3d_block"].includes(uiStyle);
  if (isDark && isLightOnlyPreset) {
    root.setAttribute("data-ui-style", "classic_palette");
  } else if (typeof LIGHT_THEMES_3D_V37 !== "undefined" && LIGHT_THEMES_3D_V37[uiStyle]) {
    const lt = LIGHT_THEMES_3D_V37[uiStyle];
    root.setAttribute("data-ui-style", "lt3d_engine");
    root.style.setProperty("--lt-bg", lt.bg);
    root.style.setProperty("--lt-card", lt.card);
    root.style.setProperty("--lt-card2", lt.card2);
    root.style.setProperty("--lt-text", lt.text);
    root.style.setProperty("--lt-muted", lt.muted);
    root.style.setProperty("--lt-accent", lt.accent);
    root.style.setProperty("--lt-accent2", lt.accent2);
    root.style.setProperty("--lt-top1", lt.top1);
    root.style.setProperty("--lt-top2", lt.top2);
    root.style.setProperty("--lt-top-fg", lt.topFg);
    root.style.setProperty("--lt-border", lt.border);
    root.style.setProperty("--lt-nav-bg", lt.navBg);
    root.style.setProperty("--accent", lt.accent);
    root.style.setProperty("--primary", lt.top1 === "#FFFFFF" ? lt.accent : lt.top1);
    root.style.setProperty("--gold", lt.accent2);
    root.style.setProperty("--border", lt.border);
    if (metaTC) metaTC.setAttribute("content", lt.top1);
    syncNativeStatusBar(lt.top1);
  } else {
    root.setAttribute("data-ui-style", uiStyle);
  }
  root.setAttribute("data-bar-style", PREFS.barStylePreset || "nav3d_floating_pill");
  root.setAttribute("data-card-style", PREFS.cardStylePreset || "card3d_soft_clay");
  root.setAttribute("data-font-3d", PREFS.font3dMode || "headings");
  root.setAttribute("data-perf-mode", PREFS.ultraPerfMode ? "ultra" : "normal");
  root.setAttribute("data-modal-style", PREFS.modalStyle3d || "floating_3d");
  root.setAttribute("data-pop3d", PREFS.ultraPerfMode ? "off" : (PREFS.pop3dLevel || "strong"));
  if (typeof ensureGoogleFontLoaded === "function") ensureGoogleFontLoaded(PREFS.fontFamilyKey || "cairo");
  applyFullDisplayStudioVars();
  const sysReduce = (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  root.setAttribute("data-reduce-motion", (PREFS.reduceMotion || sysReduce) ? "on" : "off");
  root.setAttribute("data-vmotion", (PREFS.reduceMotion || PREFS.ultraPerfMode) ? "off" : (PREFS.verticalMotionStyle || "smooth"));
  if (PREFS.customTokensEnabled && PREFS.customTokens && typeof PREFS.customTokens === "object") {
    const tMap = [
      ["primary", "--primary"], ["accent", "--accent"], ["bg", "--bg"],
      ["card", "--card"], ["cardAlt", "--card-alt"], ["text", "--text"],
      ["muted", "--muted"], ["border", "--border"], ["green", "--green"],
      ["red", "--red"], ["blue", "--blue"]
    ];
    tMap.forEach(([k, cssVar]) => {
      const v = PREFS.customTokens[k];
      if (v && /^#[0-9a-fA-F]{6}$/.test(v)) {
        root.style.setProperty(cssVar, v);
        if (k === "primary") root.style.setProperty("--top-grad-1", v);
        if (k === "accent") { root.style.setProperty("--gold", v); root.style.setProperty("--top-grad-2", v); }
      }
    });
  }

  const brandLogo = document.getElementById("brandLogo");
  if (brandLogo) brandLogo.innerHTML = renderAppLogoMarkup("hdr");
  const pinLogo = document.getElementById("pinLogoWrap");
  if (pinLogo) pinLogo.innerHTML = renderAppLogoMarkup("pin");
}

const LEGACY_STYLE_MIGRATION_V39 = {
  aaru_dark: "dark_amber_glass",
  amber_obsidian_3d: "dark_amber_glass",
  neon_cobalt: "navy_glass",
  nex_dark: "dark_amber_glass",
  slate_3d: "navy_glass",
  aero_blue: "lt3d_sky_glass",
  aero_cobalt_3d: "lt3d_sky_glass",
  emerald_glass_3d: "lt3d_porcelain_emerald",
  terracotta_3d_block: "lt3d_peach_clay",
  brew_latte: "lt3d_vanilla_latte",
  coral_studio: "lt3d_coral_sunrise",
  crimson_clean: "lt3d_coral_sunrise",
  lilac_peach: "lt3d_lavender_silk",
  mint_health: "lt3d_mint_breeze",
  planner_teal: "lt3d_turquoise_aqua",
  sapphire_3d_theme: "lt3d_cobalt_cloud",
  veora_lilac: "lt3d_lavender_silk",
  vision_frosted: "lt3d_sage_ceramic",
  warm_clay_3d: "clay_pastel",
  warm_summit: "lt3d_peach_clay"
};

function hashPin(pin) {
  // Legacy FNV-1a verifier retained solely for seamless backward-compatible migration
  let h = 2166136261;
  const s = "off11_salt_" + String(pin);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return "p_" + (h >>> 0).toString(16);
}

function makeRandomSalt() {
  try {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    return Date.now().toString(16) + Math.random().toString(16).slice(2, 10);
  }
}

const PBKDF2_ITERS = 100000;

function hexToBytes(hex) {
  const clean = String(hex || "");
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16) || 0;
  return out;
}

function bytesToHex(bytes) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function hashSha256Raw(raw, salt) {
  const data = new TextEncoder().encode("off11_v19:" + salt + ":" + String(raw));
  const buf = await window.crypto.subtle.digest("SHA-256", data);
  return `s256_${salt}$${bytesToHex(new Uint8Array(buf))}`;
}

async function hashSecretAsync(raw, saltOverride, itersOverride) {
  const salt = saltOverride || makeRandomSalt();
  const iters = itersOverride || PBKDF2_ITERS;
  if (window.crypto && window.crypto.subtle && typeof TextEncoder !== "undefined") {
    try {
      const enc = new TextEncoder();
      const baseKey = await window.crypto.subtle.importKey(
        "raw", enc.encode("off11_v20:" + String(raw)), "PBKDF2", false, ["deriveBits"]
      );
      const bits = await window.crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: hexToBytes(salt), iterations: iters, hash: "SHA-256" },
        baseKey, 256
      );
      return `pbkdf2_${iters}$${salt}$${bytesToHex(new Uint8Array(bits))}`;
    } catch (e) {
      try { return await hashSha256Raw(raw, salt); } catch (e2) {}
    }
  }
  return hashPin(raw);
}

async function verifySecretAsync(raw, storedHash, prefKeyToUpgrade) {
  if (!storedHash) return false;
  const s = String(storedHash);

  if (s.startsWith("pbkdf2_")) {
    const parts = s.slice(7).split("$");
    if (parts.length !== 3) return false;
    const iters = parseInt(parts[0], 10) || PBKDF2_ITERS;
    const salt = parts[1];
    const computed = await hashSecretAsync(raw, salt, iters);
    return computed === s;
  }

  // Legacy V19 salted SHA-256 -> auto-upgrade to PBKDF2
  if (s.startsWith("s256_") && window.crypto && window.crypto.subtle) {
    const rest = s.slice(5);
    const sep = rest.indexOf("$");
    if (sep === -1) return false;
    const salt = rest.slice(0, sep);
    try {
      const computed = await hashSha256Raw(raw, salt);
      if (computed === s) {
        if (prefKeyToUpgrade) {
          try {
            PREFS[prefKeyToUpgrade] = await hashSecretAsync(raw);
            savePrefs();
            logDiag("SEC", "Upgraded s256 -> PBKDF2: " + prefKeyToUpgrade);
          } catch (e) {}
        }
        return true;
      }
      return false;
    } catch (e) { return false; }
  }

  // Legacy V18/earlier FNV-1a -> auto-upgrade to PBKDF2
  if (hashPin(raw) === s) {
    if (prefKeyToUpgrade && window.crypto && window.crypto.subtle) {
      try {
        PREFS[prefKeyToUpgrade] = await hashSecretAsync(raw);
        savePrefs();
        logDiag("SEC", "Upgraded legacy FNV-1a -> PBKDF2: " + prefKeyToUpgrade);
      } catch (e) {}
    }
    return true;
  }
  return false;
}

function getCryptoBadgeLabel() {
  const h = PREFS.pinHash || PREFS.patternHash || "";
  if (String(h).startsWith("pbkdf2_")) return "PBKDF2-HMAC-SHA256 (100k)";
  if (String(h).startsWith("s256_")) return "SHA-256 (سيُرقّى تلقائياً لـ PBKDF2)";
  if (h) return "تشفير قديم (سيُرقّى عند الفتح لـ PBKDF2)";
  return "PBKDF2-HMAC-SHA256 (100k جاهز)";
}

function hydrateDB(parsed) {
  const defSettings = JSON.parse(JSON.stringify(SEED_DATA.settings));
  parsed.settings = { ...defSettings, ...(parsed.settings || {}) };
  if (!Array.isArray(parsed.offices)) parsed.offices = [];
  parsed.offices.forEach(o => {
    if (!o.icon) {
      const seedO = SEED_DATA.offices.find(x => x.id === o.id);
      o.icon = (seedO && seedO.icon) || "📌";
    }
  });
  if (!Array.isArray(parsed.habits)) parsed.habits = [];
  if (!Array.isArray(parsed.rules)) parsed.rules = [];
  if (!Array.isArray(parsed.spending)) parsed.spending = [];
  if (!Array.isArray(parsed.proposals)) parsed.proposals = [];
  if (!parsed.habitLogs || typeof parsed.habitLogs !== "object") parsed.habitLogs = {};
  if (!parsed.taskLogs || typeof parsed.taskLogs !== "object") parsed.taskLogs = {};
  if (!parsed.weeklyReviews || typeof parsed.weeklyReviews !== "object") parsed.weeklyReviews = {};
  if (!parsed.weeklyNotes || typeof parsed.weeklyNotes !== "object") parsed.weeklyNotes = {};
  if (!parsed.aliasMap || typeof parsed.aliasMap !== "object") parsed.aliasMap = {};
  if (!Array.isArray(parsed.focusLogs)) parsed.focusLogs = [];
  if (!Array.isArray(parsed.taskBacklog)) parsed.taskBacklog = [];
  if (typeof parsed.settings.monthlyBudgetCap !== "number" || isNaN(parsed.settings.monthlyBudgetCap)) parsed.settings.monthlyBudgetCap = 500;
  if (typeof parsed.settings.fxRate !== "number" || isNaN(parsed.settings.fxRate) || parsed.settings.fxRate <= 0) parsed.settings.fxRate = 170;
  if (!parsed.settings.fxLabel) parsed.settings.fxLabel = "ل.س";
  if (!Array.isArray(parsed.savingsGoals)) parsed.savingsGoals = [];
  if (!Array.isArray(parsed.taskTemplates) || !parsed.taskTemplates.length) {
    parsed.taskTemplates = [
      { id: "TPL1", name: "يوم عمل قياسي", tasks: ["الاستيقاظ 4", "ساعة محاسبة", "إقرار مهام الغد"] },
      { id: "TPL2", name: "يوم الجمعة والمراجعة", tasks: ["ساعة قرآن", "صلة الرحم", "مراجعة التقدم"] },
      { id: "TPL3", name: "يوم سفر / طوارئ", tasks: ["إذا حضرت فلا شغل غيرها (الأذان)", "الاستماع في الطريق", "علّق قلبك بالله وحده (الدعاء في كل ركعة + الأذكار)"] }
    ];
  }
  if (!Array.isArray(parsed.axesList) || !parsed.axesList.length) {
    const derived = [...new Set([...SEED_DATA.axesList, ...parsed.offices.map(o => o.axis).filter(Boolean)])];
    parsed.axesList = derived;
  }
  const defLists = JSON.parse(JSON.stringify(SEED_DATA.lists));
  parsed.lists = {
    seasons: (parsed.lists && Array.isArray(parsed.lists.seasons) && parsed.lists.seasons.length) ? parsed.lists.seasons : defLists.seasons,
    blockers: (parsed.lists && Array.isArray(parsed.lists.blockers) && parsed.lists.blockers.length) ? parsed.lists.blockers : defLists.blockers,
    energies: (parsed.lists && Array.isArray(parsed.lists.energies) && parsed.lists.energies.length) ? parsed.lists.energies : defLists.energies,
    weeklyReviewItems: (parsed.lists && Array.isArray(parsed.lists.weeklyReviewItems) && parsed.lists.weeklyReviewItems.length) ? parsed.lists.weeklyReviewItems : defLists.weeklyReviewItems
  };
  return parsed;
}

function loadDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.offices) && Array.isArray(parsed.habits)) {
        return hydrateDB(parsed);
      }
    }
  } catch (e) {}
  setTimeout(() => {
    if (!localStorage.getItem(STORAGE_KEY)) {
      loadFullSeedDataAsync().then(full => {
        if (!localStorage.getItem(STORAGE_KEY) && full && full.habitLogs && Object.keys(full.habitLogs).length > 0) {
          DB = hydrateDB(JSON.parse(JSON.stringify(full)));
          saveDB(true);
          if (typeof render === "function") render();
        }
      });
    }
  }, 80);
  return hydrateDB(JSON.parse(JSON.stringify(SEED_DEFAULTS)));
}

let _SAVE_DB_DEBOUNCE_T = null;
let _SAVE_DB_PENDING = false;

function saveDB(skipTimestamp = false) {
  if (_SAVE_DB_DEBOUNCE_T) { clearTimeout(_SAVE_DB_DEBOUNCE_T); _SAVE_DB_DEBOUNCE_T = null; }
  _SAVE_DB_PENDING = false;
  DB_REV++;
  ANALYTICS_CACHE.clear();
  const dbJson = JSON.stringify(DB);
  const nowTs = skipTimestamp ? (PREFS.localUpdatedAt || Date.now()) : Date.now();
  let lsOk = true;
  try {
    localStorage.setItem(STORAGE_KEY, dbJson);
  } catch (e) {
    lsOk = false;
    logDiag("IDB_PRIMARY_FALLBACK", "localStorage quota reached; saving directly to IndexedDB");
  }
  if (!skipTimestamp) {
    PREFS.localUpdatedAt = nowTs;
    const prefJson = JSON.stringify(PREFS);
    try { localStorage.setItem(PREFS_KEY, prefJson); } catch (e2) {}
    if (typeof mirrorToOfficesIDB === "function") mirrorToOfficesIDB(PREFS_KEY, prefJson);
    applyPrefs();
    scheduleAutoCloudSync();
  }
  if (typeof persistPrimaryIDB === "function") {
    persistPrimaryIDB(dbJson, nowTs, !lsOk);
  } else if (!lsOk) {
    showToast("⚠ تعذّر الحفظ المحلي — استخدم النسخ الاحتياطي JSON");
  }
  syncNativeWidgetSummary(false);
}

function saveDBDebounced(delayMs = 450) {
  _SAVE_DB_PENDING = true;
  if (_SAVE_DB_DEBOUNCE_T) clearTimeout(_SAVE_DB_DEBOUNCE_T);
  _SAVE_DB_DEBOUNCE_T = setTimeout(() => { saveDB(false); }, delayMs);
}

window.addEventListener("pagehide", () => { if (_SAVE_DB_PENDING) saveDB(false); });
document.addEventListener("visibilitychange", () => { if (document.hidden && _SAVE_DB_PENDING) saveDB(false); });

const TIMER_STORAGE_KEY = "jamal_11offices_v12_timer";
const DIAG_STORAGE_KEY = "jamal_11offices_v12_diag";
let UNDO_SNAPSHOT = null;
const TAP_GUARD_MAP = {};

function logDiag(tag, msg) {
  try {
    const arr = JSON.parse(localStorage.getItem(DIAG_STORAGE_KEY) || "[]");
    arr.unshift({ t: fmtDateTimeAr(Date.now()), tag: String(tag || "INFO"), msg: String(msg || "").slice(0, 220) });
    if (arr.length > 30) arr.length = 30;
    localStorage.setItem(DIAG_STORAGE_KEY, JSON.stringify(arr));
  } catch (e) {}
}

function getDiagLogs() {
  try { return JSON.parse(localStorage.getItem(DIAG_STORAGE_KEY) || "[]"); } catch (e) { return []; }
}

function clearDiagLogs() {
  try { localStorage.removeItem(DIAG_STORAGE_KEY); } catch (e) {}
  showToast("تم مسح السجل التشخيصي");
  openDiagnosticModal();
}

function openDiagnosticModal() {
  const logs = getDiagLogs();
  openEditorModal("🩺 السجل التشخيصي للنظام (آخر 30 حدثاً)", `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <span class="badge muted">الإصدار: ${APP_VERSION} ${APP_VERSION_NAME} (${APP_BUILD_DATE})</span>
      <button class="btn xs red" onclick="clearDiagLogs()">مسح السجل</button>
    </div>
    ${logs.length ? logs.map(l => `
      <div class="list-item" style="cursor:default;padding:7px 9px;">
        <div style="display:flex;justify-content:space-between;font-size:10.5px;">
          <span class="badge ${l.tag==='ERR'?'red':(l.tag==='WARN'?'amber':'blue')}">${escHtml(l.tag)}</span>
          <span class="small-note" style="direction:ltr;">${escHtml(l.t)}</span>
        </div>
        <div style="font-size:11.5px;margin-top:3px;word-break:break-word;">${escHtml(l.msg)}</div>
      </div>
    `).join("") : `<div class="small-note">السجل التشخيصي نظيف ولا توجد أخطاء مسجّلة.</div>`}
  `);
}

function guardDoubleTap(key, ms = 700) {
  const now = Date.now();
  if (TAP_GUARD_MAP[key] && (now - TAP_GUARD_MAP[key]) < ms) return false;
  TAP_GUARD_MAP[key] = now;
  return true;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.classList.remove("interactive");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function captureUndoSnapshot(label) {
  try {
    UNDO_SNAPSHOT = { label: label || "آخر إجراء", json: JSON.stringify(DB) };
  } catch (e) { UNDO_SNAPSHOT = null; }
}

function showUndoToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.classList.add("interactive");
  el.innerHTML = `<span>${escHtml(msg)}</span><button type="button" class="toast-undo-btn" onclick="executeUndo()">↩️ تراجع</button>`;
  el.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    el.classList.remove("show");
    el.classList.remove("interactive");
  }, 6000);
}

function executeUndo() {
  if (!UNDO_SNAPSHOT || !UNDO_SNAPSHOT.json) return;
  try {
    DB = hydrateDB(JSON.parse(UNDO_SNAPSHOT.json));
    const lbl = UNDO_SNAPSHOT.label;
    UNDO_SNAPSHOT = null;
    saveDB();
    logDiag("UNDO", "Restored snapshot: " + lbl);
    hapticTap("warning");
    showToast("↩️ تم التراجع بنجاح عن: " + lbl);
    render();
  } catch (e) {
    showToast("⚠ تعذّر التراجع");
  }
}

function updateOfflineIndicator() {
  const bar = document.getElementById("offlineBar");
  if (!bar) return;
  const isOff = (typeof navigator !== "undefined" && navigator.onLine === false);
  bar.classList.toggle("show", isOff);
  const dirtyEl = document.getElementById("offlineDirtyBadge");
  if (dirtyEl && isOff) {
    const dirty = isCloudConfigured() && PREFS.localUpdatedAt > (PREFS.lastSyncedAt || 0);
    dirtyEl.textContent = dirty ? "بانتظار الإنترنت للمزامنة" : "";
  }
}

window.addEventListener("online", () => {
  updateOfflineIndicator();
  logDiag("NET", "Connection restored");
  if (PREFS.syncAuto && isCloudConfigured() && PREFS.localUpdatedAt > (PREFS.lastSyncedAt || 0)) {
    scheduleAutoCloudSync();
  }
});
window.addEventListener("offline", () => {
  updateOfflineIndicator();
  logDiag("NET", "Device went offline");
});

window.onerror = function(message, source, lineno) {
  const detail = `${message} (line ${lineno || "?"})`;
  logDiag("ERR", detail);
  const b = document.getElementById("globalErrBanner");
  const m = document.getElementById("globalErrMsg");
  if (b && m) { m.textContent = detail; b.classList.add("show"); }
  return false;
};

window.addEventListener("unhandledrejection", (ev) => {
  const msg = String((ev && ev.reason && ev.reason.message) || (ev && ev.reason) || "Promise rejected");
  logDiag("ERR", "Async: " + msg);
});

function fmtPct(v, dec = 0) {
  if (v === null || v === undefined || isNaN(v)) return "—";
  return (v * 100).toFixed(dec) + "%";
}

function parseISO(ds) {
  const [y, m, d] = ds.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDaysISO(ds, delta) {
  const dt = parseISO(ds);
  dt.setDate(dt.getDate() + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}-${String(dt.getDate()).padStart(2,"0")}`;
}

function daysBetweenISO(d1, d2) {
  return Math.round((parseISO(d2) - parseISO(d1)) / 86400000);
}

function getArDay(ds) {
  return AR_DAYS[parseISO(ds).getDay()];
}

function shortDate(ds) {
  const [, m, d] = ds.split("-");
  return `${d}/${m}`;
}

function shortHabitName(name) {
  if (!name) return "";
  const i = name.indexOf("(");
  const base = i > 6 ? name.slice(0, i).trim() : name;
  return base.length > 36 ? base.slice(0, 35) + "…" : base;
}

function resolveCanonicalHabit(name) {
  if (!name) return "";
  const t = name.trim();
  if (DB.aliasMap && DB.aliasMap[t]) return DB.aliasMap[t];
  return t;
}

function findOfficeForTaskName(name) {
  const canon = resolveCanonicalHabit(name);
  const h = DB.habits.find(x => x.name === canon || x.name === name);
  if (!h) return null;
  return DB.offices.find(o => o.id === h.officeId) || null;
}

