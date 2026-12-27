import { appState, $, resolveGradeLabel } from '../core/state';
import { makeBtn } from '../core/architecture';
import { haptic, shareBase64File, toast, triggerBlobDownload } from '../core/native-bridge';
import { dataUrlToUint8 } from '../core/crypto-qr';
import { ensureFontsLoaded, roundRect } from '../studio/renderer';
import { formatDualDate } from './certificate-engine';
import { buildCleanAwardFilename, pickDiverseAwardPraise, recordIssuedAwardToArchive } from './certificate-layout-engine';
import { buildAwardSerialId, UNIFIED_AWARD_TOKENS } from './optical-certificate';
import type { AwardArchId, StudentResult } from '../core/types';

interface CanvasLayer {
  id: string;
  label: string;
  kind: 'text' | 'pill' | 'score' | 'sticker';
  text: string;
  subText?: string;
  x: number; // logical center X (0..W)
  y: number; // logical center Y (0..H)
  fontSize: number;
  fontFamily: string;
  fontWeight: number;
  color: string;
  bg?: string;
  border?: string;
  scale: number;
  boxW: number;
  boxH: number;
}

const STICKER_PACK = [
  { id: 'star', label: '⭐ نجمة ذهبية', glyph: '⭐' },
  { id: 'crown', label: '👑 تاج', glyph: '👑' },
  { id: 'trophy', label: '🏆 كأس', glyph: '🏆' },
  { id: 'medal', label: '🏅 وسام', glyph: '🏅' },
  { id: 'moon', label: '🌙 هلال', glyph: '🌙' },
  { id: 'spark', label: '✨ بريق', glyph: '✨' }
];

function extractHexPair(bgCss: string, dark: boolean): [string, string] {
  const fallback: [string, string] = dark ? ['#151B30', '#090D1A'] : ['#FAF6EE', '#E8DCC6'];
  const matches = Array.from(String(bgCss || '').matchAll(/#[0-9A-Fa-f]{6}/g), (x) => x[0]);
  const c1 = matches[0];
  const c2 = matches[1];
  if (c1 && c2) return [c1, c2];
  if (c1) return [c1, c1];
  return fallback;
}

function drawFreeCanvasScene(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  arch: AwardArchId,
  layers: CanvasLayer[],
  selectedId: string | null,
  snapCenterX: boolean,
  forExport: boolean
): void {
  const base = UNIFIED_AWARD_TOKENS[arch] || UNIFIED_AWARD_TOKENS.royal_marble_gold;
  const eco = Boolean(appState.awardEcoPrint);
  const [g1, g2] = eco ? ['#FFFFFF', '#FFFFFF'] : extractHexPair(base.bg, base.dark);
  const cardBg = eco ? '#FFFFFF' : base.cardBg;
  const borderCol = eco ? '#1E293B' : base.border;
  const titleInk = eco ? '#0F172A' : base.titleInk;
  const mutedInk = eco ? '#334155' : base.mutedInk;

  ctx.save();
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, g1);
  bgGrad.addColorStop(1, g2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  if (!eco && appState.awardBgImg) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.drawImage(appState.awardBgImg, 0, 0, W, H);
    ctx.restore();
  }

  // Outer artistic card frame
  const pad = 42;
  ctx.fillStyle = cardBg;
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 5;
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
  ctx.fill();
  ctx.stroke();

  // Inner filigree border
  ctx.strokeStyle = borderCol;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  roundRect(ctx, pad + 16, pad + 16, W - (pad + 16) * 2, H - (pad + 16) * 2, 24);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Header divider & Footer divider
  ctx.strokeStyle = borderCol;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pad + 38, pad + 112);
  ctx.lineTo(W - pad - 38, pad + 112);
  ctx.moveTo(pad + 38, H - pad - 88);
  ctx.lineTo(W - pad - 38, H - pad - 88);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Fixed School Header & Date Footer
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = titleInk;
  ctx.font = '700 32px Amiri, Cairo, serif';
  ctx.fillText(appState.settings.schoolName || 'مدرسة التوحيد', W / 2, pad + 56);

  ctx.textAlign = 'right';
  ctx.fillStyle = mutedInk;
  ctx.font = '700 18px Cairo, sans-serif';
  ctx.fillText(formatDualDate(), W - pad - 42, H - pad - 42);

  // Magnetic Center Alignment Guide (interactive preview only)
  if (!forExport && snapCenterX) {
    ctx.save();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(W / 2, pad + 20);
    ctx.lineTo(W / 2, H - pad - 20);
    ctx.stroke();
    ctx.restore();
  }

  // Render interactive layers
  layers.forEach((ly) => {
    const fs = Math.max(14, Math.round(ly.fontSize * ly.scale));
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (ly.kind === 'sticker') {
      ctx.font = '700 ' + fs + 'px Cairo, sans-serif';
      const w = Math.max(64, fs + 18);
      ly.boxW = w;
      ly.boxH = w;
      ctx.fillText(ly.text, ly.x, ly.y);
    } else if (ly.kind === 'pill') {
      ctx.font = ly.fontWeight + ' ' + fs + 'px ' + ly.fontFamily;
      const tw = Math.min(W - 180, ctx.measureText(ly.text).width + 58);
      const th = fs + 28;
      ly.boxW = tw;
      ly.boxH = th;
      ctx.fillStyle = ly.bg || borderCol;
      roundRect(ctx, ly.x - tw / 2, ly.y - th / 2, tw, th, 24);
      ctx.fill();
      if (ly.border) {
        ctx.strokeStyle = ly.border;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = ly.color;
      ctx.fillText(ly.text, ly.x, ly.y + 1, tw - 24);
    } else if (ly.kind === 'score') {
      const bw = Math.min(W - 180, Math.round(680 * ly.scale));
      const bh = Math.round(112 * ly.scale);
      ly.boxW = bw;
      ly.boxH = bh;
      ctx.fillStyle = base.dark && !eco ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.035)';
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2.5;
      roundRect(ctx, ly.x - bw / 2, ly.y - bh / 2, bw, bh, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = titleInk;
      ctx.font = '900 ' + Math.round(42 * ly.scale) + 'px Cairo, sans-serif';
      ctx.fillText(ly.text, ly.x, ly.y - Math.round(14 * ly.scale), bw - 36);
      if (ly.subText) {
        ctx.fillStyle = mutedInk;
        ctx.font = '700 ' + Math.round(20 * ly.scale) + 'px Cairo, sans-serif';
        ctx.fillText(ly.subText, ly.x, ly.y + Math.round(28 * ly.scale), bw - 36);
      }
    } else {
      ctx.font = ly.fontWeight + ' ' + fs + 'px ' + ly.fontFamily;
      const maxW = W - 170;
      const words = ly.text.split(/\s+/).filter(Boolean);
      const lines: string[] = [];
      let cur = '';
      for (const w of words) {
        const test = cur ? (cur + ' ' + w) : w;
        if (ctx.measureText(test).width > maxW && cur) {
          lines.push(cur);
          cur = w;
        } else {
          cur = test;
        }
      }
      if (cur) lines.push(cur);
      const lh = Math.round(fs * 1.42);
      const totalH = Math.max(lh, lines.length * lh);
      const measuredW = Math.min(maxW, Math.max(120, ...lines.map((l) => ctx.measureText(l).width)) + 28);
      ly.boxW = measuredW;
      ly.boxH = totalH + 12;
      ctx.fillStyle = ly.color;
      lines.forEach((ln, li) => {
        const yOff = ly.y - totalH / 2 + lh * (li + 0.5);
        ctx.fillText(ln, ly.x, yOff, maxW);
      });
    }

    // Selection bounding box (interactive preview only)
    if (!forExport && ly.id === selectedId) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      roundRect(ctx, ly.x - ly.boxW / 2 - 6, ly.y - ly.boxH / 2 - 6, ly.boxW + 12, ly.boxH + 12, 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  });

  ctx.restore();
}

function buildInitialLayers(r: StudentResult, arch: AwardArchId, W: number, H: number): CanvasLayer[] {
  const base = UNIFIED_AWARD_TOKENS[arch] || UNIFIED_AWARD_TOKENS.royal_marble_gold;
  const eco = Boolean(appState.awardEcoPrint);
  const titleInk = eco ? '#0F172A' : base.titleInk;
  const ink = eco ? '#0F172A' : base.ink;
  const mutedInk = eco ? '#334155' : base.mutedInk;
  const badgeBg = eco ? '#0F172A' : base.badgeBg;
  const badgeInk = eco ? '#FFFFFF' : base.badgeInk;

  const pct = Math.max(0, Math.min(100, Math.round(Number(r.percentage) || 0)));
  const titleStr = ($<HTMLInputElement>('aw-custom-title')?.value || '').trim() || base.defaultTitle;
  const subStr = ($<HTMLInputElement>('aw-custom-sub')?.value || '').trim() || 'تُمنح هذه الشهادة تقديراً للجهد المخلص والأداء المتميّز إلى:';
  const noteStr = ($<HTMLInputElement>('aw-note')?.value || '').trim() || pickDiverseAwardPraise(pct, r.studentName || '');
  const gradeTxt = resolveGradeLabel(pct, r.gradeLabel);

  return [
    { id: 'emblem', label: 'الوسام', kind: 'sticker', text: '🏅', x: W / 2, y: Math.round(H * 0.22), fontSize: 66, fontFamily: 'Cairo, sans-serif', fontWeight: 700, color: titleInk, scale: 1, boxW: 80, boxH: 80 },
    { id: 'title', label: 'عنوان الشهادة', kind: 'pill', text: titleStr, x: W / 2, y: Math.round(H * 0.31), fontSize: 26, fontFamily: 'Cairo, sans-serif', fontWeight: 900, color: badgeInk, bg: badgeBg, scale: 1, boxW: 400, boxH: 56 },
    { id: 'sub', label: 'الديباجة', kind: 'text', text: subStr, x: W / 2, y: Math.round(H * 0.39), fontSize: 20, fontFamily: 'Cairo, sans-serif', fontWeight: 700, color: mutedInk, scale: 1, boxW: 600, boxH: 40 },
    { id: 'name', label: 'اسم الطالب', kind: 'text', text: r.studentName || 'الطالب المتميّز', x: W / 2, y: Math.round(H * 0.48), fontSize: 56, fontFamily: 'Amiri, Cairo, serif', fontWeight: 700, color: titleInk, scale: 1, boxW: 500, boxH: 80 },
    { id: 'exam', label: 'اسم الاختبار', kind: 'pill', text: r.examTitle || 'الاختبار', x: W / 2, y: Math.round(H * 0.57), fontSize: 22, fontFamily: 'Cairo, sans-serif', fontWeight: 700, color: ink, bg: base.dark && !eco ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.03)', border: eco ? '#1E293B' : base.border, scale: 1, boxW: 360, boxH: 50 },
    { id: 'score', label: 'بطاقة العلامة', kind: 'score', text: appState.awardHideScore ? gradeTxt : (pct + '%   •   ' + r.score + ' / ' + r.totalPoints), subText: gradeTxt + '   ★★★★★', x: W / 2, y: Math.round(H * 0.69), fontSize: 38, fontFamily: 'Cairo, sans-serif', fontWeight: 900, color: titleInk, scale: 1, boxW: 660, boxH: 112 },
    { id: 'praise', label: 'العبارة التربوية', kind: 'text', text: noteStr, x: W / 2, y: Math.round(H * 0.81), fontSize: 22, fontFamily: 'Cairo, sans-serif', fontWeight: 700, color: ink, scale: 1, boxW: 720, boxH: 72 },
    { id: 'sig', label: 'التوقيع', kind: 'text', text: appState.settings.signature || 'المعلم المشرف', x: 185, y: H - 84, fontSize: 26, fontFamily: 'Amiri, Cairo, serif', fontWeight: 700, color: titleInk, scale: 1, boxW: 240, boxH: 42 }
  ];
}

/**
 * Direct Native 2D Canvas High-DPI Certificate Export (ZERO html-to-image distortion!).
 */
export async function exportAwardDirectCanvasPng(r: StudentResult, arch: AwardArchId, ratioStr: string, shareMode = false): Promise<void> {
  await ensureFontsLoaded();
  const isLand = arch === 'harvard_a4_landscape' || ratioStr === 'a4_land';
  const W = isLand ? 1520 : 1080;
  const H = isLand ? 1080 : (ratioStr === '4:5' ? 1350 : 1080);
  const scale = 2;
  const cv = document.createElement('canvas');
  cv.width = W * scale;
  cv.height = H * scale;
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);
  const layers = buildInitialLayers(r, arch, W, H);
  drawFreeCanvasScene(ctx, W, H, arch, layers, null, false, true);
  const dataUrl = cv.toDataURL('image/png');
  cv.width = 0;
  cv.height = 0;
  const fname = buildCleanAwardFilename(r.studentName, 'png');
  void recordIssuedAwardToArchive(r, arch, buildAwardSerialId(r));
  if (shareMode) {
    await shareBase64File(fname, (dataUrl.split(',')[1] || ''), 'image/png', appState.settings.schoolName, 'شهادة تكريم (Canvas مباشر)');
  } else {
    triggerBlobDownload(new Blob([dataUrlToUint8(dataUrl) as BlobPart], { type: 'image/png' }), fname);
  }
  toast('✅ تم التصدير المباشر من محرك Canvas (' + (W * scale) + '×' + (H * scale) + ' — صفر تداخل)!', 'ok');
}

/**
 * Opens the Konva-Style Interactive Drag-and-Drop Free-Design Canvas Studio Modal.
 */
export async function openInteractiveAwardCanvasStudio(r: StudentResult, arch: AwardArchId, ratioStr: string): Promise<void> {
  await ensureFontsLoaded();
  const t = $('ms-title');
  const b = $('ms-body');
  if (!t || !b) return;

  const isLand = arch === 'harvard_a4_landscape' || ratioStr === 'a4_land';
  const W = isLand ? 1520 : 1080;
  const H = isLand ? 1080 : (ratioStr === '4:5' ? 1350 : 1080);
  let layers: CanvasLayer[] = buildInitialLayers(r, arch, W, H);
  let selectedId: string | null = 'name';
  let dragging = false;
  let dragOffX = 0;
  let dragOffY = 0;
  let snapCenter = false;

  t.textContent = '🎨 محرك التصميم الحر (سحب وإفلات + ملصقات + تصدير Canvas مباشر)';
  b.innerHTML = '';

  const info = document.createElement('div');
  info.className = 'muted';
  info.style.cssText = 'font-size:0.74rem;margin-bottom:8px;text-align:center;';
  info.textContent = 'اسحب أي عنصر بإصبعك لتحريكه بحرية • يظهر خط ذهبي عند التوسيط التام • يمكنك التكبير وإضافة الملصقات والتصدير المباشر.';
  b.appendChild(info);

  const canvas = document.createElement('canvas');
  canvas.id = 'free-award-canvas';
  canvas.width = W;
  canvas.height = H;
  canvas.style.cssText = 'width:100%;height:auto;border-radius:16px;border:1.5px solid var(--border);touch-action:none;cursor:grab;display:block;margin-bottom:10px;background:#090D16;';
  b.appendChild(canvas);

  const selLbl = document.createElement('div');
  selLbl.style.cssText = 'font-size:0.76rem;font-weight:800;text-align:center;margin-bottom:8px;color:var(--accent);';
  b.appendChild(selLbl);

  const ctx = canvas.getContext('2d');
  const redraw = () => {
    if (!ctx) return;
    drawFreeCanvasScene(ctx, W, H, arch, layers, selectedId, snapCenter, false);
    const cur = layers.find((l) => l.id === selectedId);
    selLbl.textContent = cur
      ? ('العنصر المحدد: «' + cur.label + '» • الحجم: ' + Math.round(cur.scale * 100) + '%')
      : 'انقر على أي عنصر فوق البطاقة لتحديده وتحريكه';
  };

  const toLogical = (ev: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * W,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * H
    };
  };

  canvas.addEventListener('pointerdown', (ev) => {
    const pt = toLogical(ev);
    let hit: CanvasLayer | null = null;
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      if (Math.abs(pt.x - l.x) <= l.boxW / 2 + 16 && Math.abs(pt.y - l.y) <= l.boxH / 2 + 16) {
        hit = l;
        break;
      }
    }
    if (hit) {
      selectedId = hit.id;
      dragging = true;
      dragOffX = pt.x - hit.x;
      dragOffY = pt.y - hit.y;
      try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
      haptic();
    } else {
      selectedId = null;
    }
    redraw();
  });

  canvas.addEventListener('pointermove', (ev) => {
    if (!dragging || !selectedId) return;
    const ly = layers.find((l) => l.id === selectedId);
    if (!ly) return;
    const pt = toLogical(ev);
    let nx = Math.max(70, Math.min(W - 70, pt.x - dragOffX));
    const ny = Math.max(70, Math.min(H - 60, pt.y - dragOffY));
    if (Math.abs(nx - W / 2) < 22) {
      nx = W / 2;
      snapCenter = true;
    } else {
      snapCenter = false;
    }
    ly.x = Math.round(nx);
    ly.y = Math.round(ny);
    redraw();
  });

  const endDrag = () => {
    dragging = false;
    snapCenter = false;
    redraw();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Layer transform toolbar
  const ctrlRow = document.createElement('div');
  ctrlRow.className = 'btn-row';
  ctrlRow.style.marginBottom = '8px';
  ctrlRow.append(
    makeBtn('➕ تكبير', 'btn-outline btn-xs', () => {
      const ly = layers.find((l) => l.id === selectedId);
      if (ly) { ly.scale = Math.min(2.2, Number((ly.scale + 0.1).toFixed(2))); redraw(); }
    }),
    makeBtn('➖ تصغير', 'btn-outline btn-xs', () => {
      const ly = layers.find((l) => l.id === selectedId);
      if (ly) { ly.scale = Math.max(0.55, Number((ly.scale - 0.1).toFixed(2))); redraw(); }
    }),
    makeBtn('↔️ توسيط', 'btn-outline btn-xs', () => {
      const ly = layers.find((l) => l.id === selectedId);
      if (ly) { ly.x = W / 2; redraw(); }
    }),
    makeBtn('🗑️ حذف ملصق', 'btn-danger btn-xs', () => {
      const idx = layers.findIndex((l) => l.id === selectedId && l.kind === 'sticker');
      if (idx >= 0) { layers.splice(idx, 1); selectedId = null; redraw(); }
      else toast('يمكن حذف الملصقات المضافة فقط (النصوص الأساسية محمية).', 'info');
    }),
    makeBtn('↩ إعادة الترتيب', 'btn-outline btn-xs', () => {
      layers = buildInitialLayers(r, arch, W, H);
      selectedId = 'name';
      redraw();
    })
  );
  b.appendChild(ctrlRow);

  // Sticker Bar
  const stBar = document.createElement('div');
  stBar.className = 'btn-row';
  stBar.style.marginBottom = '10px';
  STICKER_PACK.forEach((stItem) => {
    stBar.appendChild(makeBtn(stItem.label, 'btn-outline btn-xs', () => {
      const nid = 'stk_' + Date.now().toString(36);
      layers.push({
        id: nid,
        label: stItem.label,
        kind: 'sticker',
        text: stItem.glyph,
        x: Math.round(W * 0.25 + Math.random() * W * 0.5),
        y: Math.round(H * 0.25 + Math.random() * H * 0.4),
        fontSize: 64,
        fontFamily: 'Cairo, sans-serif',
        fontWeight: 700,
        color: '#F5C451',
        scale: 1,
        boxW: 76,
        boxH: 76
      });
      selectedId = nid;
      redraw();
    }));
  });
  b.appendChild(stBar);

  // Direct Native High-DPI Export Buttons
  const expRow = document.createElement('div');
  expRow.className = 'grid-2';
  const doExport = async (share: boolean) => {
    const outCv = document.createElement('canvas');
    const pr = 2;
    outCv.width = W * pr;
    outCv.height = H * pr;
    const oCtx = outCv.getContext('2d');
    if (!oCtx) return;
    oCtx.scale(pr, pr);
    drawFreeCanvasScene(oCtx, W, H, arch, layers, null, false, true);
    const dataUrl = outCv.toDataURL('image/png');
    outCv.width = 0;
    outCv.height = 0;
    const fname = buildCleanAwardFilename(r.studentName, 'png');
    void recordIssuedAwardToArchive(r, arch, buildAwardSerialId(r));
    if (share) {
      await shareBase64File(fname, (dataUrl.split(',')[1] || ''), 'image/png', appState.settings.schoolName, 'شهادة تكريم (محرك التصميم الحر)');
    } else {
      triggerBlobDownload(new Blob([dataUrlToUint8(dataUrl) as BlobPart], { type: 'image/png' }), fname);
    }
    toast('✅ تم تصدير الشهادة بدقة عالية مباشرةً من Canvas (' + (W * pr) + '×' + (H * pr) + ')!', 'ok');
  };
  expRow.append(
    makeBtn('📲 مشاركة PNG مباشر (2x)', 'btn-success btn-sm', () => void doExport(true)),
    makeBtn('💾 حفظ PNG مباشر (2x)', 'btn-gold btn-sm', () => void doExport(false))
  );
  b.appendChild(expRow);

  redraw();
  $('modal-sheet')?.classList.remove('hidden');
}
