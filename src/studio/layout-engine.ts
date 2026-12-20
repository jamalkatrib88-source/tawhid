import type { PosterArchId, PosterBlock, PosterSlide } from '../core/types';

export interface CardRect {
  x: number;
  y: number;
  w: number;
  h: number;
  hero?: boolean;
  center?: boolean;
  railY?: number;
  branchFrom?: { x: number; y: number };
}

export function dimsForRatio(r: string): { W: number; H: number } {
  if (r === '4:5') return { W: 1080, H: 1350 };
  if (r === '2:3') return { W: 1080, H: 1620 };
  if (r === '9:16') return { W: 1080, H: 1920 };
  if (r === '16:9') return { W: 1600, H: 900 };
  return { W: 1080, H: 1080 };
}

/**
 * Parses raw text/numbered lists into PosterSlide preserving EVERY item (up to 10) without truncation or merging.
 */
export function parseTextToSinglePoster(raw: string, title: string, subject: string): PosterSlide {
  const cleanRaw = String(raw || '').trim();
  const blocks: PosterBlock[] = [];
  const paras = cleanRaw.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const allLines = cleanRaw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const numberedLines = allLines.filter((l) => /^(\d+|[١٢٣٤٥٦٧٨٩٠]+|[\-\*•▪◆])\s*[\.\-\):،]?\s+/.test(l));
  const useLineMode = paras.length <= 2 && allLines.length >= 3 && (numberedLines.length >= 3 || allLines.every((l) => l.length <= 135));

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
    subtitle: 'دليل بصري تحريري منظّم يجمع كامل العناصر بدقة ووضوح.',
    heroStat: finalBlocks.length + ' محاور',
    blocks: finalBlocks,
    takeaway: 'الوضوح البصري وحفظ الأصول بدقة هما مفتاح الفهم والإتقان.'
  };
}

export function parseTextToSmartCarousel(raw: string, title: string, subject: string): PosterSlide[] {
  const parsed = parseTextToSinglePoster(raw, title, subject);
  const items = parsed.blocks;
  const slides: PosterSlide[] = [{
    layout: 'cover',
    tag: subject || 'سلسلة تعليمية',
    heading: title || parsed.heading,
    subtitle: 'سلسلة بصرية مركّزة في ' + items.length + ' محاور رئيسية',
    heroStat: '2027',
    blocks: [],
    takeaway: ''
  }];
  const perSlide = items.length <= 4 ? 2 : 3;
  for (let i = 0; i < items.length; i += perSlide) {
    const chunk = items.slice(i, i + perSlide);
    slides.push({
      layout: 'slide',
      tag: subject || 'شرح مبسّط',
      heading: (title || parsed.heading) + ' (' + (i + 1) + ' – ' + (i + chunk.length) + ')',
      subtitle: '',
      heroStat: chunk.length + ' نقاط',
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
  const gap = count >= 7 ? 12 : 16;

  // 1. TRUE PYRAMID HIERARCHY (Apex -> Wide Base)
  if (arch === 'pyramid_hierarchy' && count >= 3 && count <= 7) {
    const rh = Math.floor((availH - (count - 1) * gap) / count);
    for (let i = 0; i < count; i++) {
      const ratio = 0.56 + (0.44 * i) / Math.max(1, count - 1);
      const w = Math.round(inW * ratio);
      const x = padX + Math.round((inW - w) / 2);
      rects.push({ x, y: topY + i * (rh + gap), w, h: rh, hero: i === 0 });
    }
    return rects;
  }

  // 2. TRUE COMPARISON PRO (Balanced Two-Column Split)
  if (arch === 'comparison_pro' && count >= 2) {
    const rows = Math.ceil(count / 2);
    const cw = Math.floor((inW - gap * 1.4) / 2);
    const ch = Math.floor((availH - (rows - 1) * gap) / rows);
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / 2), c = i % 2;
      const x = c === 0 ? (padX + inW - cw) : padX;
      rects.push({ x, y: topY + r * (ch + gap), w: cw, h: ch, hero: r === 0 });
    }
    return rects;
  }

  // 3. TRUE RADIAL MINDMAP (Central Node + Left/Right Connected Branches)
  if (arch === 'mindmap_radial' && count >= 3) {
    const cx = padX + Math.round(inW / 2);
    const cy = topY + Math.round(availH / 2);
    const centerGap = 152;
    const colW = Math.floor((inW - centerGap) / 2);
    const rightCount = Math.ceil(count / 2);
    const leftCount = count - rightCount;
    const rH = Math.min(176, Math.floor((availH - Math.max(0, rightCount - 1) * gap) / Math.max(1, rightCount)));
    const lH = Math.min(176, Math.floor((availH - Math.max(0, leftCount - 1) * gap) / Math.max(1, leftCount)));
    const rStart = topY + Math.max(0, Math.round((availH - (rightCount * rH + Math.max(0, rightCount - 1) * gap)) / 2));
    const lStart = topY + Math.max(0, Math.round((availH - (leftCount * lH + Math.max(0, leftCount - 1) * gap)) / 2));

    for (let i = 0; i < rightCount; i++) {
      const y = rStart + i * (rH + gap);
      rects.push({ x: padX + inW - colW, y, w: colW, h: rH, hero: i === 0, branchFrom: { x: cx, y: cy } });
    }
    for (let j = 0; j < leftCount; j++) {
      const y = lStart + j * (lH + gap);
      rects.push({ x: padX, y, w: colW, h: lH, hero: false, branchFrom: { x: cx, y: cy } });
    }
    return rects;
  }

  if (count === 1) {
    const ch = Math.min(availH, 420);
    rects.push({ x: padX, y: topY + Math.round((availH - ch) / 2), w: inW, h: ch, hero: true });
    return rects;
  }
  if (count === 2) {
    const rh = Math.min(280, Math.floor((availH - gap) / 2));
    const sy = topY + Math.round((availH - (rh * 2 + gap)) / 2);
    rects.push({ x: padX, y: sy, w: inW, h: rh, hero: true });
    rects.push({ x: padX, y: sy + rh + gap, w: inW, h: rh, hero: false });
    return rects;
  }
  if (count === 3 && arch === 'editorial_bento') {
    const rW = Math.round(inW * 0.47), lW = inW - rW - gap;
    const halfH = Math.floor((availH - gap) / 2);
    rects.push({ x: padX + lW + gap, y: topY, w: rW, h: availH, hero: true });
    rects.push({ x: padX, y: topY, w: lW, h: halfH, hero: false });
    rects.push({ x: padX, y: topY + halfH + gap, w: lW, h: halfH, hero: false });
    return rects;
  }
  if (count === 3 && arch === 'prism_pillars') {
    const cw = Math.floor((inW - gap * 2) / 3);
    for (let i = 0; i < 3; i++) {
      rects.push({ x: padX + inW - (i + 1) * cw - i * gap, y: topY, w: cw, h: availH, hero: i === 0, center: true });
    }
    return rects;
  }
  if (count <= 4 && arch === 'timeline_arc') {
    const rh = Math.min(186, Math.floor((availH - (count - 1) * gap) / count));
    const sy = topY + Math.max(0, Math.round((availH - (rh * count + (count - 1) * gap)) / 2));
    for (let i = 0; i < count; i++) {
      rects.push({ x: padX, y: sy + i * (rh + gap), w: inW - 64, h: rh, hero: i === 0, railY: sy + i * (rh + gap) + rh / 2 });
    }
    return rects;
  }
  if (count === 4) {
    const cw = Math.floor((inW - gap) / 2);
    const ch = Math.min(310, Math.floor((availH - gap) / 2));
    const sy = topY + Math.max(0, Math.round((availH - (ch * 2 + gap)) / 2));
    for (let i = 0; i < 4; i++) {
      const r = Math.floor(i / 2), c = i % 2;
      rects.push({ x: c === 0 ? (padX + cw + gap) : padX, y: sy + r * (ch + gap), w: cw, h: ch, hero: i === 0 });
    }
    return rects;
  }
  if (count % 2 === 1) {
    // 5, 7, 9 items: Hero #1 full width on top + symmetric 2-column grid underneath!
    const pairRows = (count - 1) / 2;
    const totalRows = 1 + pairRows;
    const baseRh = Math.floor((availH - (totalRows - 1) * gap) / totalRows);
    const heroH = Math.min(Math.round(baseRh * 1.12), availH - pairRows * (Math.max(88, baseRh - 10) + gap));
    const pairH = Math.floor((availH - heroH - pairRows * gap) / pairRows);
    const cw = Math.floor((inW - gap) / 2);
    rects.push({ x: padX, y: topY, w: inW, h: heroH, hero: true });
    for (let i = 1; i < count; i++) {
      const idx = i - 1, r = Math.floor(idx / 2), c = idx % 2;
      rects.push({ x: c === 0 ? (padX + cw + gap) : padX, y: topY + heroH + gap + r * (pairH + gap), w: cw, h: pairH, hero: false });
    }
    return rects;
  }
  const rows = count / 2;
  const cw = Math.floor((inW - gap) / 2);
  const ch = Math.floor((availH - (rows - 1) * gap) / rows);
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / 2), c = i % 2;
    rects.push({ x: c === 0 ? (padX + cw + gap) : padX, y: topY + r * (ch + gap), w: cw, h: ch, hero: i < 2 });
  }
  return rects;
}
