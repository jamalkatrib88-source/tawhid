export interface ExtractedPalette {
  primary: string;
  accent: string;
  bgDark: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}

/**
 * Extracts dominant accent & atmospheric colors from any uploaded or AI-generated 3D backdrop
 */
export function extractPaletteFromImage(img: HTMLImageElement): ExtractedPalette {
  try {
    const cv = document.createElement('canvas');
    cv.width = 48; cv.height = 48;
    const ctx = cv.getContext('2d');
    if (!ctx) return { primary: '#38BDF8', accent: '#F5C451', bgDark: '#081226' };
    ctx.drawImage(img, 0, 0, 48, 48);
    const data = ctx.getImageData(0, 0, 48, 48).data;

    let bestSat = -1, accR = 245, accG = 196, accB = 81;
    let sumR = 0, sumG = 0, sumB = 0, cnt = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      sumR += r; sumG += g; sumB += b; cnt++;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const sat = mx === 0 ? 0 : (mx - mn) / mx;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (lum > 0.35 && lum < 0.88 && sat > bestSat) {
        bestSat = sat;
        accR = r; accG = g; accB = b;
      }
    }
    const avgR = sumR / Math.max(1, cnt), avgG = sumG / Math.max(1, cnt), avgB = sumB / Math.max(1, cnt);
    return {
      primary: rgbToHex(Math.min(255, accR * 1.15), Math.min(255, accG * 1.15), Math.min(255, accB * 1.15)),
      accent: rgbToHex(Math.min(255, 255 - accR * 0.2), Math.min(255, 200 + accG * 0.15), Math.min(255, 110 + accB * 0.25)),
      bgDark: rgbToHex(avgR * 0.22, avgG * 0.24, avgB * 0.32)
    };
  } catch (_) {
    return { primary: '#38BDF8', accent: '#F5C451', bgDark: '#081226' };
  }
}
