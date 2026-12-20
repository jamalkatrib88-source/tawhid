import type { PosterArchId, PosterBlock, PosterSlide } from '../core/types';

export interface CardRect {
  x: number;
  y: number;
  w: number;
  h: number;
  hero?: boolean;
  side?: 'right' | 'left';
  pinX?: number;
  pinY?: number;
}

export function dimsForRatio(r: string): { W: number; H: number } {
  if (r === '4:5') return { W: 1080, H: 1350 };
  if (r === '2:3') return { W: 1080, H: 1620 };
  if (r === '9:16') return { W: 1080, H: 1920 };
  if (r === '16:9') return { W: 1600, H: 900 };
  return { W: 1080, H: 1080 };
}

export function parseTextToSinglePoster(raw: string, title: string, subject: string): PosterSlide {
  const cleanRaw = String(raw || '').trim();
  const blocks: PosterBlock[] = [];
  const paras = cleanRaw.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const allLines = cleanRaw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const numberedLines = allLines.filter((l) => /^(\d+|[١٢٣٤٥٦٧٨٩٠]+|[\-\*•▪◆])\s*[\.\-\):،]?\s+/.test(l));
  const useLineMode = paras.length <= 2 && allLines.length >= 3 && (numberedLines.length >= 3 || allLines.every((l) => l.length <= 140));

  if (useLineMode) {
    allLines.forEach((ln) => {
      const stripped = ln.replace(/^(\d+|[١٢٣٤٥٦٧٨٩٠]+|[\-\*•▪◆])\s*[\.\-\):]?\s*/, '').trim();
      if (!stripped) return;
      const parts = stripped.split(/[:：—]/);
      if (parts.length > 1 && parts[0].trim().length <= 42) {
        blocks.push({ title: parts[0].trim(), text: parts.slice(1).join(' — ').trim() });
      } else {
        const words = stripped.split(/\s+/);
        if (words.length <= 5) blocks.push({ title: stripped, text: '' });
        else blocks.push({ title: words.slice(0, 3).join(' '), text: stripped });
      }
    });
  } else {
    paras.forEach((p, idx) => {
      const lines = p.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) return;
      if (lines.length === 1) {
        const stripped = lines[0].replace(/^(\d+|[١٢٣٤٥٦٧٨٩٠]+|[\-\*•▪◆])\s*[\.\-\):]?\s*/, '').trim();
        const parts = stripped.split(/[:：—]/);
        if (parts.length > 1 && parts[0].trim().length <= 42) blocks.push({ title: parts[0].trim(), text: parts.slice(1).join(' — ').trim() });
        else blocks.push({ title: 'المحور ' + (idx + 1), text: stripped });
      } else {
        blocks.push({ title: lines[0].replace(/^([#\-\*•\d١٢٣٤٥٦٧٨٩٠]+[\.\-\):]?\s*)+/, '').slice(0, 48), text: lines.slice(1).join(' • ') });
      }
    });
  }

  if (!blocks.length) blocks.push({ title: title || 'الفكرة الرئيسية', text: cleanRaw || 'ملخّص بصري تعليمي منظّم' });
  const finalBlocks = blocks.slice(0, 10);
  return {
    layout: 'single',
    tag: subject || 'مرجع بصري تعليمي',
    heading: title || 'ملخّص الدرس',
    subtitle: 'إصدار بصري تحريري منظّم يجمع كامل الأصول بوضوح وإتقان.',
    heroStat: finalBlocks.length + ' محاور',
    blocks: finalBlocks,
    takeaway: 'الوضوح البصري وحفظ الأصول بدقة هما مفتاح الفهم والعمل.'
  };
}

export function parseTextToSmartCarousel(
  raw: string,
  title: string,
  subject: string,
  desiredPages: string = 'auto'
): PosterSlide[] {
  const parsed = parseTextToSinglePoster(raw, title, subject);
  const items = parsed.blocks;
  const baseTitle = title || parsed.heading;
  const baseTag = subject || 'سلسلة تعليمية';

  const slides: PosterSlide[] = [{
    layout: 'cover',
    tag: baseTag,
    heading: baseTitle,
    subtitle: 'سلسلة بصرية شاملة ومنظّمة في ' + items.length + ' محاور رئيسية',
    heroStat: '2027',
    blocks: [],
    takeaway: ''
  }];

  if (desiredPages === 'per_item') {
    items.forEach((it, idx) => {
      slides.push({
        layout: 'slide',
        tag: baseTag + ' • المحور ' + (idx + 1),
        heading: it.title || (baseTitle + ' (' + (idx + 1) + ')'),
        subtitle: '',
        heroStat: (idx + 1) + ' / ' + items.length,
        blocks: [it],
        takeaway: idx === items.length - 1 ? parsed.takeaway : ''
      });
    });
    return slides;
  }

  let perSlide = items.length <= 4 ? 2 : 3;
  const targetNum = Number(desiredPages);
  if (!isNaN(targetNum) && targetNum >= 3) {
    const contentSlots = Math.max(1, targetNum - 1);
    perSlide = Math.max(1, Math.ceil(items.length / contentSlots));
  }

  for (let i = 0; i < items.length; i += perSlide) {
    const chunk = items.slice(i, i + perSlide);
    slides.push({
      layout: 'slide',
      tag: baseTag,
      heading:
        chunk.length === 1 && chunk[0].title
          ? chunk[0].title
          : baseTitle + ' (' + (i + 1) + ' – ' + (i + chunk.length) + ')',
      subtitle: '',
      heroStat: chunk.length === 1 ? (i + 1) + ' / ' + items.length : chunk.length + ' نقاط',
      blocks: chunk,
      takeaway: i + perSlide >= items.length ? parsed.takeaway : ''
    });
  }
  return slides;
}

export function computeAdaptiveGrid(
  count: number,
  padX: number,
  topY: number,
  inW: number,
  availH: number,
  arch: PosterArchId
): CardRect[] {
  const rects: CardRect[] = [];
  if (count <= 0) return rects;
  const gap = count >= 7 ? 14 : 18;

  // 1. RADIAL MINDMAP (Central node + curved left/right perimeter nodes)
  if (arch === 'visual_explainer' && count >= 3) {
    const centerGap = 196;
    const colW = Math.floor((inW - centerGap) / 2);
    const rightCount = Math.ceil(count / 2);
    const leftCount = count - rightCount;
    const rH = Math.min(182, Math.floor((availH - Math.max(0, rightCount - 1) * gap) / Math.max(1, rightCount)));
    const lH = Math.min(182, Math.floor((availH - Math.max(0, leftCount - 1) * gap) / Math.max(1, leftCount)));
    const rStart = topY + Math.max(0, Math.round((availH - (rightCount * rH + Math.max(0, rightCount - 1) * gap)) / 2));
    const lStart = topY + Math.max(0, Math.round((availH - (leftCount * lH + Math.max(0, leftCount - 1) * gap)) / 2));
    for (let i = 0; i < rightCount; i++) {
      rects.push({ x: padX + inW - colW, y: rStart + i * (rH + gap), w: colW, h: rH, hero: i === 0, side: 'right' });
    }
    for (let j = 0; j < leftCount; j++) {
      rects.push({ x: padX, y: lStart + j * (lH + gap), w: colW, h: lH, hero: false, side: 'left' });
    }
    return rects;
  }

  // 2. SNAKE ROADMAP (Alternating right/left milestones along a sweeping S-curve)
  if (arch === 'visual_roadmap' && count >= 2) {
    const rh = Math.floor((availH - (count - 1) * 10) / count);
    const cardW = Math.round(inW * 0.66);
    for (let i = 0; i < count; i++) {
      const isRight = i % 2 === 0;
      const y = topY + i * (rh + 10);
      const pinX = isRight ? (padX + inW - 46) : (padX + 46);
      const x = isRight ? (padX + inW - 96 - cardW) : (padX + 96);
      rects.push({ x, y, w: cardW, h: rh, hero: i === 0, side: isRight ? 'right' : 'left', pinX, pinY: y + rh / 2 });
    }
    return rects;
  }

  // 3. COMPARISON PRO (Two contrasting columns)
  if (arch === 'arabic_editorial' && count >= 2) {
    const rows = Math.ceil(count / 2);
    const cw = Math.floor((inW - 48) / 2);
    const ch = Math.floor((availH - (rows - 1) * gap) / rows);
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / 2), isRight = i % 2 === 0;
      rects.push({ x: isRight ? (padX + inW - cw) : padX, y: topY + r * (ch + gap), w: cw, h: ch, hero: r === 0, side: isRight ? 'right' : 'left' });
    }
    return rects;
  }

  // 4. EDITORIAL / CINEMATIC / CALLIGRAPHY ADAPTIVE MULTI-COLUMN (1..10 items!)
  if (count <= 2) {
    const rh = Math.min(260, Math.floor((availH - gap) / count));
    const sy = topY + Math.round((availH - (rh * count + (count - 1) * gap)) / 2);
    for (let i = 0; i < count; i++) rects.push({ x: padX, y: sy + i * (rh + gap), w: inW, h: rh, hero: i === 0 });
    return rects;
  }
  if (count === 3) {
    const rh = Math.floor((availH - gap * 2) / 3);
    for (let i = 0; i < 3; i++) rects.push({ x: padX, y: topY + i * (rh + gap), w: inW, h: rh, hero: i === 0 });
    return rects;
  }
  if (count % 2 === 1) {
    // 5, 7, 9 items -> Monumental full-width #1 on top + balanced 2-column magazine grid below
    const pairRows = (count - 1) / 2;
    const totalRows = 1 + pairRows;
    const baseRh = Math.floor((availH - (totalRows - 1) * gap) / totalRows);
    const heroH = Math.min(Math.round(baseRh * 1.1), availH - pairRows * (Math.max(84, baseRh - 10) + gap));
    const pairH = Math.floor((availH - heroH - pairRows * gap) / pairRows);
    const cw = Math.floor((inW - gap * 1.5) / 2);
    rects.push({ x: padX, y: topY, w: inW, h: heroH, hero: true });
    for (let i = 1; i < count; i++) {
      const idx = i - 1, r = Math.floor(idx / 2), isRight = idx % 2 === 0;
      rects.push({ x: isRight ? (padX + inW - cw) : padX, y: topY + heroH + gap + r * (pairH + gap), w: cw, h: pairH, hero: false, side: isRight ? 'right' : 'left' });
    }
    return rects;
  }
  const rows = count / 2;
  const cw = Math.floor((inW - gap * 1.5) / 2);
  const ch = Math.floor((availH - (rows - 1) * gap) / rows);
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / 2), isRight = i % 2 === 0;
    rects.push({ x: isRight ? (padX + inW - cw) : padX, y: topY + r * (ch + gap), w: cw, h: ch, hero: i < 2, side: isRight ? 'right' : 'left' });
  }
  return rects;
}
