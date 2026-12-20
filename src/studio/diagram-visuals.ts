import type { DiagramType, PosterSlide, VisualSchematicId } from '../core/types';

export const DIAGRAM_MODES: Array<{ id: DiagramType; label: string }> = [
  { id: 'auto',            label: '✨ تلقائي ذكي' },
  { id: 'flow_arrows',     label: '➔ مسار بأسهم' },
  { id: 'compare_vs',      label: '⇄ مقارنة VS' },
  { id: 'mind_map',        label: '🕸️ خريطة مفاهيم' },
  { id: 'cause_effect',    label: '⇐ قاعدة ومثال' },
  { id: 'hierarchy_steps', label: '📶 سلم متدرج' },
  { id: 'visual_cards',    label: '🎴 بطاقات بصرية' }
];

export const VISUAL_SCHEMATICS: Array<{ id: VisualSchematicId; label: string }> = [
  { id: 'auto',        label: 'رسم توضيحي تلقائي للدرس' },
  { id: 'process',     label: 'سلسلة خطوات بأسهم ➔' },
  { id: 'cycle',       label: 'دورة دائرية متصلة ↻' },
  { id: 'balance',     label: 'ميزان مقارنة وتوازن ⚖' },
  { id: 'pyramid',     label: 'هرم مراتب وتصنيف ▲' },
  { id: 'tree',        label: 'شجرة تفرّع وأقسام 🌿' },
  { id: 'timeline',    label: 'خط زمني متسلسل ⏳' },
  { id: 'spotlight',   label: 'مفهوم محوري وإشعاع 💡' },
  { id: 'shield_warn', label: 'درع وقاية وتحذير 🛡' },
  { id: 'none',        label: 'بدون رسم علوي (تكبير النص أكثر)' }
];

export function resolveDiagramType(slide: PosterSlide): Exclude<DiagramType, 'auto'> {
  if (slide.diagramType && slide.diagramType !== 'auto') return slide.diagramType;
  const full = (slide.heading + ' ' + slide.subtitle + ' ' + (slide.blocks || []).map((b) => b.title).join(' ')).trim();
  const n = (slide.blocks || []).length;
  if (/(مقارن|الفرق بين|مقابل|ضد|التمييز بين|وإيجابيات|وسلبيات)/.test(full) && n >= 2 && n <= 6) {
    return 'compare_vs';
  }
  if (/(خطوات|مراحل|طريقة|كيف |ترتيب|مسار|دورة|تاريخ|تسلسل|أولاً)/.test(full) && n >= 2 && n <= 6) {
    return 'flow_arrows';
  }
  if (/(أسباب|نتائج|لماذا|تأثير|حكم|قاعدة|مثال|تطبيق)/.test(full) && n >= 2 && n <= 5) {
    return 'cause_effect';
  }
  if (/(أنواع|أقسام|فروع|مكونات|عناصر|أركان|شروط)/.test(full) && n >= 3 && n <= 6) {
    return 'mind_map';
  }
  if (/(مراتب|درجات|مستويات|هرم|أولويات)/.test(full) && n >= 3 && n <= 6) {
    return 'hierarchy_steps';
  }
  return n <= 4 ? 'flow_arrows' : 'visual_cards';
}

export function resolveVisualSchematic(slide: PosterSlide): Exclude<VisualSchematicId, 'auto'> {
  if (slide.visualId && slide.visualId !== 'auto') return slide.visualId;
  const n = (slide.blocks || []).length;
  // For dense 7+ cards, hide the top schematic automatically so text gets maximum room!
  if (n >= 7) return 'none';
  const full = (slide.heading + ' ' + slide.subtitle + ' ' + slide.tag).trim();
  if (/(دورة|تدوير|ماء|حياة|تنفس|تركيب ضوئي|فصول)/.test(full)) return 'cycle';
  if (/(مقارن|فرق|ميزان|عدل|معادل|كسر|نسب|حلال|حرام)/.test(full)) return 'balance';
  if (/(هرم|مراتب|درجات|أولوي|طبقات|تصنيف)/.test(full)) return 'pyramid';
  if (/(أنواع|أقسام|فروع|أركان|شروط|مكونات)/.test(full)) return 'tree';
  if (/(تاريخ|غزو|سيرة|عصر|تطور|زمن|مراحل)/.test(full)) return 'timeline';
  if (/(اجتنب|تحذير|خطر|موبق|نهي|وقاي|حماي|أمان|توحيد)/.test(full)) return 'shield_warn';
  if (/(خطوات|طريقة|كيف|حل|مسار|عملية)/.test(full)) return 'process';
  return 'spotlight';
}

export function buildExplanatorySchematicSvg(
  id: Exclude<VisualSchematicId, 'auto'>,
  pCol: string,
  aCol: string,
  itemCount: number
): string {
  if (id === 'none') return '';
  const n = Math.max(2, Math.min(5, itemCount || 3));

  if (id === 'cycle') {
    return (
      '<svg viewBox="0 0 640 130" class="ab-schematic-svg" aria-hidden="true">' +
      '<defs><marker id="arrC" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="' + aCol + '"/></marker></defs>' +
      '<ellipse cx="320" cy="65" rx="210" ry="44" fill="none" stroke="' + pCol + '" stroke-opacity="0.28" stroke-width="4" stroke-dasharray="9 7"/>' +
      '<path d="M 155 44 A 200 46 0 0 1 485 44" fill="none" stroke="' + aCol + '" stroke-width="4.5" marker-end="url(#arrC)"/>' +
      '<path d="M 485 86 A 200 46 0 0 1 155 86" fill="none" stroke="' + pCol + '" stroke-width="4.5" marker-end="url(#arrC)"/>' +
      '<circle cx="135" cy="65" r="22" fill="' + pCol + '"/><circle cx="320" cy="21" r="20" fill="' + aCol + '"/><circle cx="505" cy="65" r="22" fill="' + pCol + '"/><circle cx="320" cy="109" r="18" fill="' + aCol + '" opacity="0.88"/>' +
      '<circle cx="135" cy="65" r="8" fill="#FFF"/><circle cx="320" cy="21" r="7" fill="#0F172A"/><circle cx="505" cy="65" r="8" fill="#FFF"/><circle cx="320" cy="109" r="6" fill="#0F172A"/>' +
      '</svg>'
    );
  }

  if (id === 'balance') {
    return (
      '<svg viewBox="0 0 640 130" class="ab-schematic-svg" aria-hidden="true">' +
      '<line x1="320" y1="18" x2="320" y2="112" stroke="' + aCol + '" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="255" y="108" width="130" height="12" rx="6" fill="' + aCol + '"/>' +
      '<line x1="130" y1="36" x2="510" y2="36" stroke="' + pCol + '" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="320" cy="36" r="12" fill="' + aCol + '"/>' +
      '<path d="M 160 36 L 122 86 L 198 86 Z" fill="none" stroke="' + pCol + '" stroke-width="3"/>' +
      '<path d="M 110 86 Q 160 112 210 86 Z" fill="' + pCol + '" opacity="0.9"/>' +
      '<path d="M 480 36 L 442 86 L 518 86 Z" fill="none" stroke="' + aCol + '" stroke-width="3"/>' +
      '<path d="M 430 86 Q 480 112 530 86 Z" fill="' + aCol + '" opacity="0.9"/>' +
      '</svg>'
    );
  }

  if (id === 'pyramid') {
    return (
      '<svg viewBox="0 0 640 130" class="ab-schematic-svg" aria-hidden="true">' +
      '<polygon points="320,10 265,46 375,46" fill="' + aCol + '"/>' +
      '<polygon points="256,52 204,86 436,86 384,52" fill="' + pCol + '" opacity="0.9"/>' +
      '<polygon points="195,92 145,122 495,122 445,92" fill="' + pCol + '" opacity="0.52"/>' +
      '<path d="M 118 114 L 118 22" stroke="' + aCol + '" stroke-width="4" stroke-linecap="round"/>' +
      '<polygon points="118,12 108,28 128,28" fill="' + aCol + '"/>' +
      '</svg>'
    );
  }

  if (id === 'tree') {
    const xs = n === 2 ? [200, 440] : n === 3 ? [150, 320, 490] : n === 4 ? [115, 250, 390, 525] : [90, 205, 320, 435, 550];
    const branches = xs
      .map(
        (x) =>
          '<path d="M 320 38 C 320 74, ' + x + ' 58, ' + x + ' 96" fill="none" stroke="' + pCol + '" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="' + x + '" cy="104" r="15" fill="' + pCol + '"/><circle cx="' + x + '" cy="104" r="6" fill="#FFF"/>'
      )
      .join('');
    return (
      '<svg viewBox="0 0 640 130" class="ab-schematic-svg" aria-hidden="true">' +
      branches +
      '<rect x="245" y="10" width="150" height="34" rx="17" fill="' + aCol + '"/>' +
      '<circle cx="320" cy="27" r="7" fill="#0F172A"/>' +
      '</svg>'
    );
  }

  if (id === 'timeline') {
    const xs = [540, 395, 250, 105];
    const nodes = xs
      .map(
        (x, i) =>
          '<circle cx="' + x + '" cy="65" r="' + (i === 0 ? 18 : 14) + '" fill="' + (i % 2 === 0 ? aCol : pCol) + '"/>' +
          '<circle cx="' + x + '" cy="65" r="6" fill="#FFF"/>'
      )
      .join('');
    return (
      '<svg viewBox="0 0 640 130" class="ab-schematic-svg" aria-hidden="true">' +
      '<defs><marker id="arrTL" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="' + aCol + '"/></marker></defs>' +
      '<line x1="565" y1="65" x2="72" y2="65" stroke="' + pCol + '" stroke-width="5" marker-end="url(#arrTL)"/>' +
      nodes +
      '</svg>'
    );
  }

  if (id === 'shield_warn') {
    return (
      '<svg viewBox="0 0 640 130" class="ab-schematic-svg" aria-hidden="true">' +
      '<line x1="90" y1="65" x2="255" y2="65" stroke="' + aCol + '" stroke-opacity="0.45" stroke-width="3" stroke-dasharray="6 6"/>' +
      '<line x1="385" y1="65" x2="550" y2="65" stroke="' + aCol + '" stroke-opacity="0.45" stroke-width="3" stroke-dasharray="6 6"/>' +
      '<path d="M 320 12 L 265 32 L 265 68 C 265 96 290 114 320 122 C 350 114 375 96 375 68 L 375 32 Z" fill="' + pCol + '" fill-opacity="0.18" stroke="' + aCol + '" stroke-width="4.5"/>' +
      '<path d="M 300 66 L 314 80 L 344 50" fill="none" stroke="' + aCol + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="140" cy="65" r="14" fill="' + pCol + '"/><circle cx="500" cy="65" r="14" fill="' + pCol + '"/>' +
      '</svg>'
    );
  }

  if (id === 'spotlight') {
    return (
      '<svg viewBox="0 0 640 130" class="ab-schematic-svg" aria-hidden="true">' +
      '<circle cx="320" cy="65" r="52" fill="' + pCol + '" opacity="0.14"/>' +
      '<circle cx="320" cy="65" r="34" fill="' + aCol + '" opacity="0.26"/>' +
      '<circle cx="320" cy="65" r="18" fill="' + aCol + '"/>' +
      '<path d="M 140 65 L 250 65 M 390 65 L 500 65" stroke="' + pCol + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="8 6"/>' +
      '<polygon points="256,65 242,57 242,73" fill="' + pCol + '"/>' +
      '<polygon points="384,65 398,57 398,73" fill="' + pCol + '"/>' +
      '<circle cx="122" cy="65" r="13" fill="' + pCol + '"/><circle cx="518" cy="65" r="13" fill="' + pCol + '"/>' +
      '</svg>'
    );
  }

  // Default: 'process' — RTL connected directional arrows
  return (
    '<svg viewBox="0 0 640 130" class="ab-schematic-svg" aria-hidden="true">' +
    '<defs><marker id="arrP" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="' + aCol + '"/></marker></defs>' +
    '<rect x="462" y="34" width="124" height="62" rx="18" fill="' + pCol + '" opacity="0.9"/>' +
    '<line x1="454" y1="65" x2="394" y2="65" stroke="' + aCol + '" stroke-width="5" marker-end="url(#arrP)"/>' +
    '<rect x="258" y="34" width="124" height="62" rx="18" fill="' + aCol + '" opacity="0.92"/>' +
    '<line x1="250" y1="65" x2="190" y2="65" stroke="' + aCol + '" stroke-width="5" marker-end="url(#arrP)"/>' +
    '<rect x="54" y="34" width="124" height="62" rx="18" fill="' + pCol + '" opacity="0.9"/>' +
    '<circle cx="524" cy="65" r="11" fill="#FFF"/><circle cx="320" cy="65" r="11" fill="#0F172A"/><circle cx="116" cy="65" r="11" fill="#FFF"/>' +
    '</svg>'
  );
}

export function buildDownArrowConnector(color: string): string {
  return (
    '<div class="ab-flow-arrow" aria-hidden="true">' +
    '<svg width="42" height="32" viewBox="0 0 42 32" fill="none">' +
    '<path d="M21 2 L21 24" stroke="' + color + '" stroke-width="4.5" stroke-linecap="round"/>' +
    '<path d="M11 16 L21 27 L31 16" stroke="' + color + '" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg></div>'
  );
}

export function buildInlineArrowBadge(color: string): string {
  return (
    '<span class="ab-cause-arrow" aria-hidden="true">' +
    '<svg width="26" height="20" viewBox="0 0 26 20" fill="none">' +
    '<path d="M24 10 L4 10" stroke="' + color + '" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M10 4 L3 10 L10 16" stroke="' + color + '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg></span>'
  );
}
