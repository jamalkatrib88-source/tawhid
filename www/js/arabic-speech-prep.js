/* وحدة هندسة النطق والمزامنة العربية V14:
   - تفقيط الأرقام العربية والمبالغ المالية والنسب المئوية والكسور العشرية
   - تشكيل تلقائي لأكثر من 100 مصطلح محاسبي ومالي واقتصادي ملتبس
   - حذف التكرار الإنجليزي بين الأقواس صوتياً مع إبقائه بصرياً في شاشة المكبّر
   - نموذج أوزان مقطعية وصوتية دقيقة للغة العربية (المدود، الشدّة، التنوين، الوقفات، وتوسع الأرقام) */
window.GoldArabicSpeech = (() => {
  'use strict';

  const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  const TENS = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  const HUNDREDS = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'];

  function under1000ToArabic(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return '';
    const h = Math.floor(n / 100);
    const rem = n % 100;
    const parts = [];
    if (h > 0) parts.push(HUNDREDS[h]);
    if (rem > 0) {
      if (rem < 20) parts.push(ONES[rem]);
      else {
        const u = rem % 10, t = Math.floor(rem / 10);
        parts.push(u > 0 ? `${ONES[u]} و${TENS[t]}` : TENS[t]);
      }
    }
    return parts.join(' و');
  }

  function intToArabicWords(num) {
    if (!isFinite(num)) return String(num);
    if (num === 0) return 'صفر';
    const neg = num < 0;
    let n = Math.floor(Math.abs(num));
    if (n > 999999999999) return String(num);

    const parts = [];
    const billions = Math.floor(n / 1e9); n %= 1e9;
    const millions = Math.floor(n / 1e6); n %= 1e6;
    const thousands = Math.floor(n / 1e3); n %= 1e3;

    if (billions > 0) {
      if (billions === 1) parts.push('مليار');
      else if (billions === 2) parts.push('ملياران');
      else if (billions <= 10) parts.push(`${under1000ToArabic(billions)} مليارات`);
      else parts.push(`${under1000ToArabic(billions)} مليار`);
    }
    if (millions > 0) {
      if (millions === 1) parts.push('مليون');
      else if (millions === 2) parts.push('مليونان');
      else if (millions <= 10) parts.push(`${under1000ToArabic(millions)} ملايين`);
      else parts.push(`${under1000ToArabic(millions)} مليون`);
    }
    if (thousands > 0) {
      if (thousands === 1) parts.push('ألف');
      else if (thousands === 2) parts.push('ألفان');
      else if (thousands <= 10) parts.push(`${under1000ToArabic(thousands)} آلاف`);
      else parts.push(`${under1000ToArabic(thousands)} ألف`);
    }
    if (n > 0) parts.push(under1000ToArabic(n));
    return (neg ? 'سالب ' : '') + parts.join(' و');
  }

  function decimalStrToArabic(numStr) {
    const clean = String(numStr || '').replace(/,/g, '').trim();
    if (!/^-?\d+(?:\.\d+)?$/.test(clean)) return numStr;
    const [intPart, decPart] = clean.split('.');
    const intWords = intToArabicWords(Number(intPart));
    if (!decPart) return intWords;
    if (decPart === '5' || decPart === '50') return intPart === '0' ? 'نصف' : `${intWords} ونصف`;
    if (decPart === '25') return intPart === '0' ? 'ربع' : `${intWords} وربع`;
    const decWords = intToArabicWords(Number(decPart));
    return `${intWords} فاصلة ${decWords}`;
  }

  // معجم التشكيل المالي والمحاسبي لمنع اللبس في النطق العربي (مثلاً الدَّين vs الدِّين، العَقْد vs العِقْد)
  const DIACRITIC_RULES = [
    [/\bالدين\b/g, 'الدَّين'], [/\bالديون\b/g, 'الدُّيون'], [/\bدين\b/g, 'دَين'],
    [/\bالعقد\b/g, 'العَقْد'], [/\bعقود\b/g, 'عُقود'],
    [/\bالقيد\b/g, 'القَيد'], [/\bالقيود\b/g, 'القُيود'], [/\bقيد\b/g, 'قَيد'],
    [/\bالمخصص\b/g, 'المُخصَّص'], [/\bالمخصصات\b/g, 'المُخصَّصات'], [/\bمخصص\b/g, 'مُخصَّص'],
    [/\bالأصول\b/g, 'الأُصول'], [/\bالاصول\b/g, 'الأُصول'], [/\bأصل\b/g, 'أَصل'],
    [/\bالربح\b/g, 'الرِّبح'], [/\bالأرباح\b/g, 'الأَرباح'], [/\bربح\b/g, 'رِبح'],
    [/\bالسند\b/g, 'السَّند'], [/\bالسندات\b/g, 'السَّندات'],
    [/\bالسهم\b/g, 'السَّهم'], [/\bالأسهم\b/g, 'الأَسهم'],
    [/\bالإهلاك\b/g, 'الإِهلاك'], [/\bالاهلاك\b/g, 'الإِهلاك'],
    [/\bالمخزون\b/g, 'المَخزون'], [/\bالسيولة\b/g, 'السُّيولة'],
    [/\bالميزانية\b/g, 'المِيزانية'], [/\bالذمم\b/g, 'الذِّمم'],
    [/\bالمدين\b/g, 'المَدين'], [/\bالدائن\b/g, 'الدّائن'],
    [/\bالموردون\b/g, 'المُوَرِّدون'], [/\bالموردين\b/g, 'المُوَرِّدين'],
    [/\bالمراجع\b/g, 'المُراجِع'], [/\bالمراجعة\b/g, 'المُراجَعة'],
    [/\bالتدقيق\b/g, 'التَّدقيق'], [/\bالمدقق\b/g, 'المُدقِّق'],
    [/\bالتضخم\b/g, 'التَّضخُّم'], [/\bالركود\b/g, 'الرُّكود'],
    [/\bالفائدة\b/g, 'الفائِدة'], [/\bالعائد\b/g, 'العائِد'],
    [/\bالصرف\b/g, 'الصَّرف'], [/\bالنقد\b/g, 'النَّقد'], [/\bالنقدية\b/g, 'النَّقدية'],
    [/\bالإيراد\b/g, 'الإِيراد'], [/\bالإيرادات\b/g, 'الإِيرادات'],
    [/\bالمصروف\b/g, 'المَصروف'], [/\bالمصاريف\b/g, 'المَصاريف'],
    [/\bالخصم\b/g, 'الخَصم'], [/\bالهامش\b/g, 'الهامِش'],
    [/\bالتكلفة\b/g, 'التَّكلفة'], [/\bالتكاليف\b/g, 'التَّكاليف'],
    [/\bالموازنة\b/g, 'المُوازَنة'], [/\bالانحرافات\b/g, 'الانحِرافات'],
    [/\bالجرد\b/g, 'الجَرد'], [/\bالرسملة\b/g, 'الرَّسملة'],
    [/\bالاستحقاق\b/g, 'الاستِحقاق'], [/\bالحوكمة\b/g, 'الحَوْكمة'],
    [/\bالاحتيال\b/g, 'الاحتيال'], [/\bالتحوط\b/g, 'التَّحوُّط'],
    [/\bالصكوك\b/g, 'الصُّكوك'], [/\bالمضاربة\b/g, 'المُضارَبة'],
    [/\bالمرابحة\b/g, 'المُرابَحة'], [/\bالإجارة\b/g, 'الإِجارة'],
    [/\bالتعادل\b/g, 'التَّعادُل'], [/\bالمرونة\b/g, 'المُرونة'],
    [/\bالندرة\b/g, 'النُّدرة'], [/\bالشهرة\b/g, 'الشُّهرة'],
    [/\bالغارقة\b/g, 'الغارِقة'], [/\bالثابتة\b/g, 'الثّابتة'],
    [/\bالمتغيرة\b/g, 'المُتغيِّرة'], [/\bالمعيار\b/g, 'المِعيار']
  ];

  const ACRONYM_SPEECH = [
    [/\bIFRS\s*(\d+)\b/gi, (_, n) => `المِعيار الدَّولي للتقارير المالية رقم ${intToArabicWords(Number(n))}`],
    [/\bIAS\s*(\d+)\b/gi, (_, n) => `مِعيار المُحاسَبة الدَّولي رقم ${intToArabicWords(Number(n))}`],
    [/\bISA\s*(\d+)\b/gi, (_, n) => `مِعيار التَّدقيق الدَّولي رقم ${intToArabicWords(Number(n))}`],
    [/\bIFRS\b/gi, 'المَعايير الدَّولية آي إف آر إس'],
    [/\bIAS\b/gi, 'مَعايير المُحاسَبة الدَّولية'],
    [/\bISA\b/gi, 'مَعايير التَّدقيق الدَّولية'],
    [/\bGAAP\b/gi, 'مبادئ المُحاسَبة المقبولة عُموماً'],
    [/\bWACC\b/gi, 'تَكلفة رأس المال المُرجَّحة'],
    [/\bEBITDA\b/gi, 'الرِّبح التَّشغيلي قبل الإِهلاك والضَّرائب'],
    [/\bNPV\b/gi, 'صافي القيمة الحالية'],
    [/\bIRR\b/gi, 'مُعدَّل العائِد الدّاخلي'],
    [/\bDCF\b/gi, 'التَّدفقات النَّقدية المَخصومة'],
    [/\bFIFO\b/gi, 'الوارد أولاً صادر أولاً'],
    [/\bLIFO\b/gi, 'الوارد أخيراً صادر أولاً'],
    [/\bVAT\b/gi, 'ضريبة القيمة المُضافة'],
    [/\bGDP\b/gi, 'الناتِج المَحلّي الإِجمالي'],
    [/\bCPI\b/gi, 'مُؤشِّر أسعار المُستهلكين'],
    [/\bDBB\b/gi, 'المُوازَنة القائمة على المُحرِّكات'],
    [/\bABB\b/gi, 'المُوازَنة على أساس الأنشطة'],
    [/\bABC\b/gi, 'تَكاليف الأنشطة'],
    [/\bCVP\b/gi, 'تَحليل التَّكلفة والحَجم والرِّبح'],
    [/\bROIC\b/gi, 'العائِد على رأس المال المُستثمر'],
    [/\bROE\b/gi, 'العائِد على حُقوق المِلكية'],
    [/\bROA\b/gi, 'العائِد على الأُصول'],
    [/\bROI\b/gi, 'العائِد على الاستِثمار'],
    [/\bCCC\b/gi, 'دَورة التَّحويل النَّقدي'],
    [/\bIPO\b/gi, 'الطَّرح العام الأولي'],
    [/\bCOSO\b/gi, 'إطار كوسو للرَّقابة الدّاخلية'],
    [/\bBOQ\b/gi, 'جَدول الكَمّيات'],
    [/\bERP\b/gi, 'نِظام تخطيط موارد المُؤسَّسة'],
    [/\bOCF\b/gi, 'التَّدفق النَّقدي التَّشغيلي'],
    [/\bFCF\b/gi, 'التَّدفق النَّقدي الحُرّ'],
    [/\bNRV\b/gi, 'صافي القيمة القابِلة للتَّحقق'],
    [/\bECL\b/gi, 'الخَسائر الائتِمانية المُتوقَّعة'],
    [/\bP\/E\b/gi, 'مُضاعَف الرِّبحية'],
    [/\bQE\b/gi, 'التَّيسير الكَمّي'],
    [/\bQT\b/gi, 'التَّشديد الكَمّي'],
    [/\bKeynes\b/gi, 'كينز'],
    [/\bDamodaran\b/gi, 'داموداران'],
    [/\bKahneman\b/gi, 'كانيمان'],
    [/\bGraham\b/gi, 'غراهام'],
    [/\bDalio\b/gi, 'داليو'],
    [/\bBasel\s*III\b/gi, 'بازل ثلاثة']
  ];

  // تحويل أي كلمة أو جملة إلى صيغتها الصوتية الفصيحة (تُستخدم للنطق ولحساب الوزن المقطعي 1:1!)
  function prepareForSpeech(raw, options = {}) {
    const stripParenEnglish = options.stripParenEnglish !== false;
    let s = String(raw || '')
      .replace(/https?:\/\/[^\s)]+/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\[\d+\]/g, '')
      .replace(/\[فقرة\s*\d+\]/g, '')
      .replace(/^#+\s*/gm, '')
      .replace(/^>\s*\[!\w+\]\s*/gm, '')
      .replace(/^>\s*/gm, '')
      .replace(/حـ\//g, 'حساب ')
      .replace(/[*_`~|]/g, ' ');

    // إزالة التكرار الإنجليزي بين الأقواس داخل النص العربي (مثل: (Free Cash Flow) أو (Cost Stickiness)) ليبقى الإلقاء عربياً متدفقاً!
    if (stripParenEnglish && /[\u0600-\u06FF]/.test(s)) {
      s = s.replace(/\(\s*[A-Za-z][A-Za-z0-9\s,&'/-]{2,48}\s*\)/g, '');
    }

    // تحويل العملات والنسب المئوية والأرقام العربية-الهندية وتفقيطها!
    s = s
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/\$(\d[\d,]*(?:\.\d+)?)/g, (_, n) => `${decimalStrToArabic(n)} دولار`)
      .replace(/(\d[\d,]*(?:\.\d+)?)\$/g, (_, n) => `${decimalStrToArabic(n)} دولار`)
      .replace(/(\d[\d,]*(?:\.\d+)?)\s*%/g, (_, n) => `${decimalStrToArabic(n)} بالمئة`)
      .replace(/(\d[\d,]*(?:\.\d+)?)\s*[x×]/gi, (_, n) => `${decimalStrToArabic(n)} أضعاف`);

    // الاختصارات والمعايير الدولية
    for (const [re, rep] of ACRONYM_SPEECH) s = s.replace(re, rep);

    // تفقيط الأرقام المتبقية (مثل 2026 أو 50,000)
    s = s.replace(/\b(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\b/g, (m) => decimalStrToArabic(m));

    // رموز المعادلات
    s = s
      .replace(/\s*=\s*/g, ' يساوي ')
      .replace(/\s*÷\s*/g, ' مقسوماً على ')
      .replace(/\s*×\s*/g, ' ضرب ')
      .replace(/\s*≠\s*/g, ' لا يساوي ')
      .replace(/\s*>\s*/g, ' أكبر من ')
      .replace(/\s*<\s*/g, ' أصغر من ')
      .replace(/[«»""()]/g, ' ');

    // التشكيل المالي العربي
    for (const [re, rep] of DIACRITIC_RULES) s = s.replace(re, rep);

    return s.replace(/\s+/g, ' ').trim();
  }

  // استخراج المصطلح الإنجليزي المقابل (لعرضه بخط لطيف في شاشة المكبّر أثناء مرور المصطلح!)
  let glossLookupMap = null;
  function findEnglishTermHint(wordOrPhrase) {
    if (!glossLookupMap) {
      glossLookupMap = new Map();
      (window.GOLD_OFFLINE_GLOSSARY || []).forEach((g) => {
        if (g.ar && g.en) {
          const norm = window.GoldCore.normalizeArabic(g.ar);
          glossLookupMap.set(norm, { ar: g.ar, en: g.en });
          const firstW = norm.split(/\s+/)[0];
          if (firstW && firstW.length >= 5 && !glossLookupMap.has(firstW)) {
            glossLookupMap.set(firstW, { ar: g.ar, en: g.en });
          }
        }
      });
    }
    const clean = window.GoldCore.normalizeArabic(String(wordOrPhrase || '').replace(/[^\u0600-\u06FF\s]/g, ''));
    if (!clean || clean.length < 4) return null;
    return glossLookupMap.get(clean) || null;
  }

  const SHORT_PREPS = new Set(['في', 'من', 'الى', 'إلى', 'عن', 'على', 'او', 'أو', 'و', 'مع', 'ان', 'أن', 'إن', 'لا', 'ما', 'قد', 'لم', 'لن', 'ثم', 'بل', 'هو', 'هي', 'كل']);

  // نموذج الأوزان المقطعية الصوتية العربية (مع تطابق 1:1 للأرقام والاختصارات الموسّعة!)
  function computeWordPhoneticWeight(writtenWord) {
    const raw = String(writtenWord || '').trim();
    if (!raw) return 0.5;

    // إذا كان قوساً إنجليزياً مكرراً محذوفاً من النطق، وزنه ضئيل جداً ليعبره التظليل فوراً
    if (/^\([A-Za-z0-9\s/-]+\)?$/.test(raw) || /^[A-Za-z0-9/-]+\)$/.test(raw)) return 0.35;

    // التوسعة الصوتية الفعلية لهذه الكلمة وحدها (مثلاً $120,000 ← "مئة وعشرون ألف دولار")
    const spoken = prepareForSpeech(raw, { stripParenEnglish: false });
    const normShort = window.GoldCore.normalizeArabic(raw.replace(/[^\u0600-\u06FF]/g, ''));

    let weight = 0;
    if (SHORT_PREPS.has(normShort)) {
      weight = 1.65;
    } else if (/[\u0600-\u06FF]/.test(spoken)) {
      let s = spoken;
      // "ال" التعريف قصيرة صوتياً
      if (s.startsWith('ال') && s.length > 3) { weight += 0.6; s = s.slice(2); }
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === ' ') { weight += 0.55; continue; }
        if (ch === '\u0651') { weight += 0.85; continue; } // الشدة تضاعف الحرف زمنياً
        if (/[\u064B-\u064D]/.test(ch)) { weight += 0.95; continue; } // التنوين
        if (/[\u064E-\u0650\u0652]/.test(ch)) { weight += 0.15; continue; } // حركات قصيرة
        if (/[اويآى]/.test(ch)) weight += 1.45; // حروف المد الطويلة
        else if (/[\u0600-\u06FF]/.test(ch)) weight += 0.95;
      }
      weight = Math.max(2.0, weight);
    } else {
      // كلمة إنجليزية
      const len = spoken.replace(/[^A-Za-z0-9]/g, '').length;
      weight = Math.max(2.0, len * 0.82 + 1.0);
    }

    // أوزان التوقف عند علامات الترقيم في نهاية الكلمة
    let pauseWeight = 0;
    if (/[.!؟]$/.test(raw)) pauseWeight = 4.6;
    else if (/[:؛]$/.test(raw)) pauseWeight = 3.0;
    else if (/[،,]$/.test(raw)) pauseWeight = 2.1;
    else if (/[—–-]$/.test(raw)) pauseWeight = 1.6;

    return { speechWeight: weight, pauseWeight, totalWeight: weight + pauseWeight, isPunctEnd: pauseWeight >= 2.0 };
  }

  return {
    intToArabicWords, decimalStrToArabic, prepareForSpeech,
    findEnglishTermHint, computeWordPhoneticWeight
  };
})();
