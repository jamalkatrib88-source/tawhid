import { recordAppError } from '../core/error-log';

export interface ExtractedPalette {
  primary: string;
  accent: string;
  bgDark: string;
  glow?: string;
  cardTint?: string;
  contrastText?: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}

/**
 * Extracts a 6-color visual harmony system from any uploaded or AI-generated backdrop
 */
export function extractPaletteFromImage(img: HTMLImageElement): ExtractedPalette {
  const cv = document.createElement('canvas');
  try {
    cv.width = 48; cv.height = 48;
    const ctx = cv.getContext('2d');
    if (!ctx) {
      return { primary: '#38BDF8', accent: '#F5C451', bgDark: '#081226', glow: '#FDE047', cardTint: 'rgba(15,23,42,0.72)', contrastText: '#F8FAFC' };
    }
    ctx.drawImage(img, 0, 0, 48, 48);
    const data = ctx.getImageData(0, 0, 48, 48).data;

    let bestSat = -1, accR = 245, accG = 196, accB = 81;
    let warmSat = -1, glowR = 251, glowG = 191, glowB = 36;
    let sumR = 0, sumG = 0, sumB = 0, cnt = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      sumR += r; sumG += g; sumB += b; cnt++;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const sat = mx === 0 ? 0 : (mx - mn) / mx;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (lum > 0.32 && lum < 0.88 && sat > bestSat) {
        bestSat = sat;
        accR = r; accG = g; accB = b;
      }
      if (r > b + 25 && lum > 0.45 && sat > warmSat) {
        warmSat = sat;
        glowR = r; glowG = g; glowB = b;
      }
    }
    const avgR = sumR / Math.max(1, cnt), avgG = sumG / Math.max(1, cnt), avgB = sumB / Math.max(1, cnt);
    const avgLum = (0.299 * avgR + 0.587 * avgG + 0.114 * avgB) / 255;
    return {
      primary: rgbToHex(Math.min(255, accR * 1.15), Math.min(255, accG * 1.15), Math.min(255, accB * 1.15)),
      accent: rgbToHex(Math.min(255, glowR * 1.05), Math.min(255, glowG * 1.05), Math.min(255, glowB * 1.05)),
      bgDark: rgbToHex(avgR * 0.22, avgG * 0.24, avgB * 0.32),
      glow: rgbToHex(Math.min(255, glowR + 28), Math.min(255, glowG + 24), Math.min(255, glowB + 18)),
      cardTint: 'rgba(' + Math.round(avgR * 0.18) + ',' + Math.round(avgG * 0.2) + ',' + Math.round(avgB * 0.28) + ',0.74)',
      contrastText: avgLum > 0.68 ? '#0F172A' : '#F8FAFC'
    };
  } catch (err) {
    recordAppError('studio.palette', err);
    return { primary: '#38BDF8', accent: '#F5C451', bgDark: '#081226', glow: '#FDE047', cardTint: 'rgba(15,23,42,0.72)', contrastText: '#F8FAFC' };
  } finally {
    cv.width = 0; cv.height = 0;
  }
}
