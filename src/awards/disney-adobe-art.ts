import { esc } from '../core/state';

let svgUidSeq = 0;
function nextSvgUid(): string {
  svgUidSeq = (svgUidSeq + 1) % 999999;
  return 'u' + svgUidSeq;
}


/**
 * 3D Sculpted Golden Trophy Cup (Disney / Pixar warm lighting style)
 */
export function buildGoldenTrophySvg(size = 148): string {
  const u = nextSvgUid();
  return (
    '<svg width="' + size + '" height="' + size + '" viewBox="0 0 180 180" style="display:block;margin:0 auto;filter:drop-shadow(0 12px 22px rgba(180,115,10,0.34));">' +
    '<defs>' +
    '<linearGradient id="trGold_' + u + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
    '<stop offset="0%" stop-color="#FFF5B8"/><stop offset="38%" stop-color="#F5C451"/><stop offset="78%" stop-color="#D98B16"/><stop offset="100%" stop-color="#9A5B06"/>' +
    '</linearGradient>' +
    '<linearGradient id="trShine_' + u + '" x1="0%" y1="0%" x2="0%" y2="100%">' +
    '<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.85"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>' +
    '</linearGradient>' +
    '<radialGradient id="trAura_' + u + '" cx="50%" cy="45%" r="50%">' +
    '<stop offset="0%" stop-color="#FDE047" stop-opacity="0.45"/><stop offset="100%" stop-color="#FDE047" stop-opacity="0"/>' +
    '</radialGradient>' +
    '</defs>' +
    '<circle cx="90" cy="82" r="78" fill="url(#trAura_' + u + ')"/>' +
    // Flowing curved handles
    '<path d="M48 48 C18 48, 18 96, 52 98" fill="none" stroke="url(#trGold_' + u + ')" stroke-width="11" stroke-linecap="round"/>' +
    '<path d="M132 48 C162 48, 162 96, 128 98" fill="none" stroke="url(#trGold_' + u + ')" stroke-width="11" stroke-linecap="round"/>' +
    // Main sculpted cup body
    '<path d="M46 34 C46 28, 134 28, 134 34 L128 84 C124 114, 108 126, 90 128 C72 126, 56 114, 52 84 Z" fill="url(#trGold_' + u + ')"/>' +
    // Glossy Pixar highlight
    '<path d="M62 44 C64 76, 70 100, 78 112 C72 104, 60 84, 58 46 Z" fill="url(#trShine_' + u + ')"/>' +
    // Rim
    '<ellipse cx="90" cy="34" rx="45" ry="9" fill="#FFF3B0" stroke="#D98B16" stroke-width="2.5"/>' +
    // Stem & sculpted pedestal
    '<path d="M78 126 L102 126 L98 148 L82 148 Z" fill="url(#trGold_' + u + ')"/>' +
    '<rect x="58" y="146" width="64" height="14" rx="7" fill="url(#trGold_' + u + ')"/>' +
    '<rect x="46" y="158" width="88" height="14" rx="7" fill="#7C4706"/>' +
    // Center star on cup
    '<polygon points="90,54 95,68 110,68 98,77 103,91 90,82 77,91 82,77 70,68 85,68" fill="#FFFBEB"/>' +
    // Floating magic sparkles
    '<path d="M28 28 L31 36 L39 39 L31 42 L28 50 L25 42 L17 39 L25 36 Z" fill="#FDE047"/>' +
    '<path d="M150 22 L152 28 L158 30 L152 32 L150 38 L148 32 L142 30 L148 28 Z" fill="#FFFFFF"/>' +
    '<circle cx="154" cy="112" r="4.5" fill="#FDE047"/>' +
    '</svg>'
  );
}

/**
 * Curved Celebratory Ribbon Banner (Disney / Adobe vector ribbon with folded tails)
 */
export function buildCurvedRibbonSvg(text: string, gradStart: string, gradEnd: string, txtCol = '#FFFFFF', width = 680): string {
  const u = nextSvgUid();
  return (
    '<svg width="' + width + '" height="96" viewBox="0 0 680 96" style="display:block;margin:0 auto;max-width:100%;filter:drop-shadow(0 8px 18px rgba(0,0,0,0.22));">' +
    '<defs><linearGradient id="ribG_' + u + '" x1="0%" y1="0%" x2="100%" y2="0%">' +
    '<stop offset="0%" stop-color="' + gradStart + '"/><stop offset="50%" stop-color="' + gradEnd + '"/><stop offset="100%" stop-color="' + gradStart + '"/>' +
    '</linearGradient></defs>' +
    // Left & right folded ribbon tails
    '<path d="M22 36 L112 36 L112 80 L22 80 L44 58 Z" fill="' + gradStart + '" opacity="0.86"/>' +
    '<path d="M658 36 L568 36 L568 80 L658 80 L636 58 Z" fill="' + gradStart + '" opacity="0.86"/>' +
    // Fold shadows
    '<polygon points="88,72 112,80 112,64" fill="rgba(0,0,0,0.28)"/>' +
    '<polygon points="592,72 568,80 568,64" fill="rgba(0,0,0,0.28)"/>' +
    // Main gently arched ribbon body
    '<path d="M84 22 Q340 4 596 22 L588 74 Q340 56 92 74 Z" fill="url(#ribG_' + u + ')" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>' +
    '<text x="340" y="48" text-anchor="middle" dominant-baseline="middle" fill="' + txtCol + '" font-family="Cairo,sans-serif" font-size="24" font-weight="900">' +
    esc(text.slice(0, 46)) + '</text>' +
    '</svg>'
  );
}

/**
 * Lush Golden Laurel Wreath Framing a Score Medallion (Royal Palace style)
 */
export function buildLaurelMedallionSvg(mainText: string, subText: string, goldCol = '#F5C451', bgCol = '#06261D'): string {
  const u = nextSvgUid();
  const leafPair = (angle: number, side: 1 | -1) => {
    const rad = (angle * Math.PI) / 180;
    const cx = 140 + side * Math.cos(rad) * 104;
    const cy = 122 + Math.sin(rad) * 96;
    const rot = side === 1 ? angle + 40 : -angle - 40;
    return (
      '<ellipse cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="18" ry="8" ' +
      'transform="rotate(' + rot.toFixed(1) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')" ' +
      'fill="' + goldCol + '" opacity="0.92"/>'
    );
  };
  const angles = [-68, -44, -20, 4, 28, 52, 74];
  const leaves = angles.map((a) => leafPair(a, 1) + leafPair(a, -1)).join('');
  return (
    '<svg width="280" height="236" viewBox="0 0 280 236" style="display:block;margin:0 auto;filter:drop-shadow(0 14px 26px rgba(0,0,0,0.34));">' +
    '<defs><linearGradient id="lmG_' + u + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
    '<stop offset="0%" stop-color="#FFF4B8"/><stop offset="50%" stop-color="' + goldCol + '"/><stop offset="100%" stop-color="#A16207"/>' +
    '</linearGradient></defs>' +
    // Curved laurel stems
    '<path d="M140 218 C64 208, 28 150, 46 66" fill="none" stroke="url(#lmG_' + u + ')" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M140 218 C216 208, 252 150, 234 66" fill="none" stroke="url(#lmG_' + u + ')" stroke-width="5" stroke-linecap="round"/>' +
    leaves +
    // Sculpted inner medal
    '<circle cx="140" cy="118" r="76" fill="url(#lmG_' + u + ')"/>' +
    '<circle cx="140" cy="118" r="66" fill="' + bgCol + '" stroke="#FFF4B8" stroke-width="2.5" stroke-dasharray="6 4"/>' +
    '<text x="140" y="114" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-family="Cairo,sans-serif" font-size="40" font-weight="900">' + esc(mainText) + '</text>' +
    (subText
      ? '<text x="140" y="148" text-anchor="middle" dominant-baseline="middle" fill="#FDE68A" font-family="Cairo,sans-serif" font-size="16" font-weight="800">' + esc(subText.slice(0, 16)) + '</text>'
      : '') +
    // Crown at top
    '<path d="M114 34 L122 14 L134 26 L140 8 L146 26 L158 14 L166 34 Z" fill="url(#lmG_' + u + ')"/>' +
    '</svg>'
  );
}

/**
 * Scalloped Adobe Rosette Award Ribbon Badge with Flowing Twin Tails
 */
export function buildRosetteBadgeSvg(mainText: string, subText: string, c1 = '#EC4899', c2 = '#8B5CF6'): string {
  const u = nextSvgUid();
  const pts: string[] = [];
  const N = 24;
  for (let i = 0; i < N; i++) {
    const a = (i * 2 * Math.PI) / N;
    const r = i % 2 === 0 ? 78 : 66;
    pts.push((120 + Math.cos(a) * r).toFixed(1) + ',' + (94 + Math.sin(a) * r).toFixed(1));
  }
  return (
    '<svg width="240" height="236" viewBox="0 0 240 236" style="display:block;margin:0 auto;filter:drop-shadow(0 14px 24px rgba(139,92,246,0.34));">' +
    '<defs><linearGradient id="rosG_' + u + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
    '<stop offset="0%" stop-color="' + c1 + '"/><stop offset="100%" stop-color="' + c2 + '"/>' +
    '</linearGradient></defs>' +
    // Flowing twin silk tails
    '<path d="M84 148 L64 228 L94 210 L114 232 L116 154 Z" fill="' + c2 + '"/>' +
    '<path d="M156 148 L176 228 L146 210 L126 232 L124 154 Z" fill="' + c1 + '"/>' +
    // Scalloped rosette burst
    '<polygon points="' + pts.join(' ') + '" fill="url(#rosG_' + u + ')" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>' +
    '<circle cx="120" cy="94" r="56" fill="#FFFFFF"/>' +
    '<circle cx="120" cy="94" r="50" fill="none" stroke="' + c1 + '" stroke-width="2.5" stroke-dasharray="5 4"/>' +
    '<text x="120" y="88" text-anchor="middle" dominant-baseline="middle" fill="#0F172A" font-family="Cairo,sans-serif" font-size="36" font-weight="900">' + esc(mainText) + '</text>' +
    (subText
      ? '<text x="120" y="118" text-anchor="middle" dominant-baseline="middle" fill="' + c2 + '" font-family="Cairo,sans-serif" font-size="14" font-weight="900">' + esc(subText.slice(0, 14)) + '</text>'
      : '') +
    '</svg>'
  );
}

/**
 * Disney/Pixar Storybook Pastel Scene Background (Rolling Hills + Clouds + Smiling Golden Sun + Sparkles)
 */
export function buildDisneyStorybookBgSvg(W: number, H: number): string {
  const u = nextSvgUid();
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
    '<defs>' +
    '<linearGradient id="dsSky_' + u + '" x1="0%" y1="0%" x2="0%" y2="100%">' +
    '<stop offset="0%" stop-color="#BAE6FD"/><stop offset="45%" stop-color="#FEF9C3"/><stop offset="100%" stop-color="#D1FAE5"/>' +
    '</linearGradient>' +
    '<radialGradient id="dsSun_' + u + '" cx="50%" cy="50%" r="50%">' +
    '<stop offset="0%" stop-color="#FEF08A"/><stop offset="55%" stop-color="#FACC15"/><stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>' +
    '</radialGradient>' +
    '<linearGradient id="dsHill1_' + u + '" x1="0%" y1="0%" x2="0%" y2="100%">' +
    '<stop offset="0%" stop-color="#34D399"/><stop offset="100%" stop-color="#059669"/>' +
    '</linearGradient>' +
    '<linearGradient id="dsHill2_' + u + '" x1="0%" y1="0%" x2="0%" y2="100%">' +
    '<stop offset="0%" stop-color="#6EE7B7"/><stop offset="100%" stop-color="#10B981"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#dsSky_' + u + ')"/>' +
    // Soft glowing sun top-left
    '<circle cx="155" cy="145" r="145" fill="url(#dsSun_' + u + ')" opacity="0.65"/>' +
    '<circle cx="155" cy="145" r="56" fill="#FDE047"/>' +
    // Fluffy Pixar clouds
    '<g fill="#FFFFFF" opacity="0.88">' +
    '<circle cx="' + (W - 140) + '" cy="128" r="46"/><circle cx="' + (W - 95) + '" cy="118" r="56"/><circle cx="' + (W - 45) + '" cy="132" r="40"/><rect x="' + (W - 155) + '" y="132" width="130" height="42" rx="21"/>' +
    '<circle cx="290" cy="96" r="30"/><circle cx="326" cy="88" r="38"/><circle cx="362" cy="98" r="28"/><rect x="280" y="98" width="94" height="28" rx="14"/>' +
    '</g>' +
    // Pastel rainbow arc behind top
    '<path d="M-40 ' + Math.round(H * 0.42) + ' Q' + (W / 2) + ' ' + Math.round(H * 0.04) + ' ' + (W + 40) + ' ' + Math.round(H * 0.42) + '" fill="none" stroke="#F472B6" stroke-opacity="0.22" stroke-width="26"/>' +
    '<path d="M-40 ' + Math.round(H * 0.445) + ' Q' + (W / 2) + ' ' + Math.round(H * 0.065) + ' ' + (W + 40) + ' ' + Math.round(H * 0.445) + '" fill="none" stroke="#FBBF24" stroke-opacity="0.24" stroke-width="24"/>' +
    '<path d="M-40 ' + Math.round(H * 0.47) + ' Q' + (W / 2) + ' ' + Math.round(H * 0.09) + ' ' + (W + 40) + ' ' + Math.round(H * 0.47) + '" fill="none" stroke="#38BDF8" stroke-opacity="0.22" stroke-width="24"/>' +
    // Organic rolling hills at bottom
    '<path d="M0 ' + (H - 190) + ' Q' + Math.round(W * 0.28) + ' ' + (H - 280) + ' ' + Math.round(W * 0.6) + ' ' + (H - 180) + ' T' + W + ' ' + (H - 210) + ' L' + W + ' ' + H + ' L0 ' + H + ' Z" fill="url(#dsHill2_' + u + ')" opacity="0.58"/>' +
    '<path d="M0 ' + (H - 125) + ' Q' + Math.round(W * 0.35) + ' ' + (H - 205) + ' ' + Math.round(W * 0.72) + ' ' + (H - 120) + ' T' + W + ' ' + (H - 150) + ' L' + W + ' ' + H + ' L0 ' + H + ' Z" fill="url(#dsHill1_' + u + ')" opacity="0.82"/>' +
    // Magic sparkles
    '<g fill="#F59E0B" opacity="0.8">' +
    '<path d="M96 340 L101 352 L113 357 L101 362 L96 374 L91 362 L79 357 L91 352 Z"/>' +
    '<path d="M' + (W - 92) + ' 310 L' + (W - 88) + ' 320 L' + (W - 78) + ' 324 L' + (W - 88) + ' 328 L' + (W - 92) + ' 338 L' + (W - 96) + ' 328 L' + (W - 106) + ' 324 L' + (W - 96) + ' 320 Z"/>' +
    '<circle cx="132" cy="' + (H - 250) + '" r="8" fill="#EC4899" opacity="0.6"/>' +
    '<circle cx="' + (W - 130) + '" cy="' + (H - 270) + '" r="10" fill="#38BDF8" opacity="0.6"/>' +
    '</g></svg>'
  );
}

/**
 * Adobe Fluid Aurora Organic Waves Background (Flowing Silk Curves — ZERO Sharp Lines!)
 */
export function buildAdobeFluidWavesBgSvg(W: number, H: number, c1: string, c2: string, c3: string): string {
  const u = nextSvgUid();
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
    '<defs>' +
    '<linearGradient id="afW1_' + u + '" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="' + c1 + '" stop-opacity="0.45"/><stop offset="100%" stop-color="' + c2 + '" stop-opacity="0.08"/></linearGradient>' +
    '<linearGradient id="afW2_' + u + '" x1="100%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="' + c3 + '" stop-opacity="0.42"/><stop offset="100%" stop-color="' + c1 + '" stop-opacity="0.06"/></linearGradient>' +
    '<radialGradient id="afOrb_' + u + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + c2 + '" stop-opacity="0.34"/><stop offset="100%" stop-color="' + c2 + '" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    // Top flowing organic silk ribbon wave
    '<path d="M0 0 L' + W + ' 0 L' + W + ' ' + Math.round(H * 0.28) + ' C' + Math.round(W * 0.72) + ' ' + Math.round(H * 0.38) + ', ' + Math.round(W * 0.34) + ' ' + Math.round(H * 0.14) + ', 0 ' + Math.round(H * 0.3) + ' Z" fill="url(#afW1_' + u + ')"/>' +
    // Bottom flowing organic wave
    '<path d="M0 ' + H + ' L' + W + ' ' + H + ' L' + W + ' ' + Math.round(H * 0.74) + ' C' + Math.round(W * 0.68) + ' ' + Math.round(H * 0.62) + ', ' + Math.round(W * 0.28) + ' ' + Math.round(H * 0.88) + ', 0 ' + Math.round(H * 0.72) + ' Z" fill="url(#afW2_' + u + ')"/>' +
    // Flowing stroke ribbons
    '<path d="M-40 ' + Math.round(H * 0.26) + ' C' + Math.round(W * 0.32) + ' ' + Math.round(H * 0.12) + ', ' + Math.round(W * 0.68) + ' ' + Math.round(H * 0.38) + ', ' + (W + 40) + ' ' + Math.round(H * 0.22) + '" fill="none" stroke="' + c2 + '" stroke-opacity="0.45" stroke-width="3.5"/>' +
    '<path d="M-40 ' + Math.round(H * 0.78) + ' C' + Math.round(W * 0.3) + ' ' + Math.round(H * 0.92) + ', ' + Math.round(W * 0.7) + ' ' + Math.round(H * 0.64) + ', ' + (W + 40) + ' ' + Math.round(H * 0.76) + '" fill="none" stroke="' + c3 + '" stroke-opacity="0.4" stroke-width="3"/>' +
    // Glowing soft orbs
    '<circle cx="' + Math.round(W * 0.16) + '" cy="' + Math.round(H * 0.2) + '" r="180" fill="url(#afOrb_' + u + ')"/>' +
    '<circle cx="' + Math.round(W * 0.86) + '" cy="' + Math.round(H * 0.8) + '" r="220" fill="url(#afOrb_' + u + ')"/>' +
    '</svg>'
  );
}

/**
 * Royal Palace Pointed Arch + Flowing Silk Gold Filigree (NO 90-degree square corners!)
 */
export function buildRoyalArchBgSvg(W: number, H: number, goldCol = '#F5C451'): string {
  const u = nextSvgUid();
  const m = 34;
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
    '<defs>' +
    '<radialGradient id="raGlow_' + u + '" cx="50%" cy="22%" r="60%"><stop offset="0%" stop-color="' + goldCol + '" stop-opacity="0.24"/><stop offset="100%" stop-color="' + goldCol + '" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#raGlow_' + u + ')"/>' +
    // Graceful pointed palace arch frame
    '<path d="M' + m + ' ' + (H - 86) + ' Q' + m + ' ' + (H - m) + ' ' + (m + 54) + ' ' + (H - m) +
    ' L' + (W - m - 54) + ' ' + (H - m) + ' Q' + (W - m) + ' ' + (H - m) + ' ' + (W - m) + ' ' + (H - 86) +
    ' L' + (W - m) + ' 210 C' + (W - m) + ' 92, ' + Math.round(W * 0.68) + ' 58, ' + (W / 2) + ' 28' +
    ' C' + Math.round(W * 0.32) + ' 58, ' + m + ' 92, ' + m + ' 210 Z" ' +
    'fill="none" stroke="' + goldCol + '" stroke-opacity="0.62" stroke-width="3.5"/>' +
    // Inner scalloped companion arch
    '<path d="M' + (m + 14) + ' ' + (H - 92) + ' Q' + (m + 14) + ' ' + (H - m - 14) + ' ' + (m + 62) + ' ' + (H - m - 14) +
    ' L' + (W - m - 62) + ' ' + (H - m - 14) + ' Q' + (W - m - 14) + ' ' + (H - m - 14) + ' ' + (W - m - 14) + ' ' + (H - 92) +
    ' L' + (W - m - 14) + ' 216 C' + (W - m - 14) + ' 108, ' + Math.round(W * 0.66) + ' 74, ' + (W / 2) + ' 46' +
    ' C' + Math.round(W * 0.34) + ' 74, ' + (m + 14) + ' 108, ' + (m + 14) + ' 216 Z" ' +
    'fill="none" stroke="' + goldCol + '" stroke-opacity="0.28" stroke-width="1.8" stroke-dasharray="8 6"/>' +
    // Flowing golden wave at bottom
    '<path d="M0 ' + (H - 110) + ' Q' + (W / 2) + ' ' + (H - 165) + ' ' + W + ' ' + (H - 110) + ' L' + W + ' ' + H + ' L0 ' + H + ' Z" fill="' + goldCol + '" opacity="0.1"/>' +
    '</svg>'
  );
}

/**
 * Pixar Space Explorer Background (Crescent Moon + Curved Orbits + Rocket + Stars)
 */
export function buildPixarSpaceBgSvg(W: number, H: number): string {
  const u = nextSvgUid();
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
    '<defs>' +
    '<radialGradient id="spNeb1_' + u + '" cx="20%" cy="22%" r="48%"><stop offset="0%" stop-color="#8B5CF6" stop-opacity="0.38"/><stop offset="100%" stop-color="#0F172A" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="spNeb2_' + u + '" cx="84%" cy="76%" r="50%"><stop offset="0%" stop-color="#06B6D4" stop-opacity="0.32"/><stop offset="100%" stop-color="#0F172A" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#spNeb1_' + u + ')"/>' +
    '<rect width="' + W + '" height="' + H + '" fill="url(#spNeb2_' + u + ')"/>' +
    // Curved orbital trails
    '<ellipse cx="' + (W / 2) + '" cy="' + (H / 2) + '" rx="' + Math.round(W * 0.46) + '" ry="' + Math.round(H * 0.24) + '" transform="rotate(-18 ' + (W / 2) + ' ' + (H / 2) + ')" fill="none" stroke="#38BDF8" stroke-opacity="0.22" stroke-width="2.5" stroke-dasharray="10 8"/>' +
    '<ellipse cx="' + (W / 2) + '" cy="' + (H / 2) + '" rx="' + Math.round(W * 0.38) + '" ry="' + Math.round(H * 0.42) + '" transform="rotate(24 ' + (W / 2) + ' ' + (H / 2) + ')" fill="none" stroke="#F5C451" stroke-opacity="0.18" stroke-width="2"/>' +
    // Glowing golden crescent moon top-left
    '<path d="M135 90 A48 48 0 1 0 185 154 A36 36 0 1 1 135 90 Z" fill="#FDE047" opacity="0.9"/>' +
    // Ringed planet bottom-right
    '<circle cx="' + (W - 120) + '" cy="' + (H - 140) + '" r="36" fill="#38BDF8" opacity="0.65"/>' +
    '<ellipse cx="' + (W - 120) + '" cy="' + (H - 140) + '" rx="66" ry="16" transform="rotate(-20 ' + (W - 120) + ' ' + (H - 140) + ')" fill="none" stroke="#F5C451" stroke-width="4" opacity="0.75"/>' +
    // Twinkling stars
    '<g fill="#FFFFFF" opacity="0.8">' +
    '<circle cx="240" cy="88" r="3"/><circle cx="810" cy="112" r="4"/><circle cx="940" cy="240" r="3"/><circle cx="110" cy="480" r="3.5"/><circle cx="980" cy="610" r="4"/><circle cx="190" cy="' + (H - 220) + '" r="3.5"/>' +
    '<path d="M880 155 L884 166 L895 170 L884 174 L880 185 L876 174 L865 170 L876 166 Z" fill="#FDE047"/>' +
    '<path d="M160 660 L163 669 L172 672 L163 675 L160 684 L157 675 L148 672 L157 669 Z" fill="#38BDF8"/>' +
    '</g></svg>'
  );
}

/**
 * Nordic Organic Botanical Blobs & Olive Branch Background (Soft Terracotta & Sage)
 */
export function buildNordicOrganicBgSvg(W: number, H: number): string {
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
    // Soft organic pebble blobs
    '<path d="M-30 -20 C160 -40, 290 60, 240 200 C190 340, -20 310, -40 160 Z" fill="#FDE68A" opacity="0.34"/>' +
    '<path d="M' + (W + 40) + ' ' + (H + 30) + ' C' + (W - 220) + ' ' + (H + 20) + ', ' + (W - 340) + ' ' + (H - 160) + ', ' + (W - 220) + ' ' + (H - 290) + ' C' + (W - 100) + ' ' + (H - 420) + ', ' + (W + 50) + ' ' + (H - 240) + ', ' + (W + 40) + ' ' + (H + 30) + ' Z" fill="#A7F3D0" opacity="0.38"/>' +
    '<path d="M' + (W + 20) + ' 80 C' + (W - 140) + ' 40, ' + (W - 210) + ' 170, ' + (W - 110) + ' 260 C' + (W - 10) + ' 350, ' + (W + 40) + ' 220, ' + (W + 20) + ' 80 Z" fill="#FECACA" opacity="0.3"/>' +
    // Botanical olive branch curve bottom-left
    '<path d="M54 ' + (H - 96) + ' Q150 ' + (H - 180) + ' 268 ' + (H - 134) + '" fill="none" stroke="#15803D" stroke-opacity="0.45" stroke-width="3.5" stroke-linecap="round"/>' +
    '<ellipse cx="122" cy="' + (H - 162) + '" rx="22" ry="9" transform="rotate(-35 122 ' + (H - 162) + ')" fill="#15803D" opacity="0.36"/>' +
    '<ellipse cx="176" cy="' + (H - 168) + '" rx="22" ry="9" transform="rotate(18 176 ' + (H - 168) + ')" fill="#15803D" opacity="0.36"/>' +
    '<ellipse cx="228" cy="' + (H - 150) + '" rx="20" ry="8" transform="rotate(-22 228 ' + (H - 150) + ')" fill="#15803D" opacity="0.36"/>' +
    '</svg>'
  );
}

/**
 * Flowing Baroque Wax Seal & Curved Scroll Filigree for Harvard Diploma
 */
export function buildHarvardOrganicBgSvg(W: number, H: number): string {
  return (
    '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;">' +
    // Soft curved parchment wave frame (rounded corners r=56, double elliptical curves)
    '<rect x="28" y="28" width="' + (W - 56) + '" height="' + (H - 56) + '" rx="56" fill="none" stroke="#9A6B16" stroke-opacity="0.52" stroke-width="3.5"/>' +
    '<rect x="44" y="44" width="' + (W - 88) + '" height="' + (H - 88) + '" rx="44" fill="none" stroke="#7A1220" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="10 6"/>' +
    // Curved top & bottom ornamental arches
    '<path d="M' + Math.round(W * 0.22) + ' 28 Q' + (W / 2) + ' 82 ' + Math.round(W * 0.78) + ' 28" fill="#7A1220" opacity="0.08"/>' +
    '<path d="M' + Math.round(W * 0.22) + ' ' + (H - 28) + ' Q' + (W / 2) + ' ' + (H - 82) + ' ' + Math.round(W * 0.78) + ' ' + (H - 28) + '" fill="#9A6B16" opacity="0.1"/>' +
    '</svg>'
  );
}

/**
 * Glowing 3D Faceted Crystal Starburst for Neon Champion
 */
export function buildCrystalShieldSvg(mainText: string, subText: string): string {
  const u = nextSvgUid();
  return (
    '<svg width="240" height="230" viewBox="0 0 240 230" style="display:block;margin:0 auto;filter:drop-shadow(0 0 26px rgba(34,211,238,0.45));">' +
    '<defs>' +
    '<linearGradient id="csG_' + u + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
    '<stop offset="0%" stop-color="#22D3EE"/><stop offset="50%" stop-color="#818CF8"/><stop offset="100%" stop-color="#EC4899"/>' +
    '</linearGradient>' +
    '</defs>' +
    // Outer soft curved hex shield
    '<path d="M120 14 C156 14, 194 34, 206 54 C214 96, 204 166, 120 214 C36 166, 26 96, 34 54 C46 34, 84 14, 120 14 Z" fill="url(#csG_' + u + ')" opacity="0.22" stroke="url(#csG_' + u + ')" stroke-width="5"/>' +
    '<path d="M120 30 C150 30, 180 46, 190 64 C196 98, 188 156, 120 196 C52 156, 44 98, 50 64 C60 46, 90 30, 120 30 Z" fill="#0B102B" stroke="#22D3EE" stroke-width="2.5"/>' +
    '<text x="120" y="106" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-family="Cairo,sans-serif" font-size="44" font-weight="900">' + esc(mainText) + '</text>' +
    (subText
      ? '<text x="120" y="144" text-anchor="middle" dominant-baseline="middle" fill="#67E8F9" font-family="Cairo,sans-serif" font-size="16" font-weight="800">' + esc(subText.slice(0, 15)) + '</text>'
      : '') +
    '</svg>'
  );
}
