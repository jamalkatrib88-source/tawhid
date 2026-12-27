function toHex(buf: ArrayBuffer | Uint8Array): string {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(u8).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function legacySha256Pin(pinStr: string): Promise<string> {
  const raw = 'TAWHID_PIN_2027|' + String(pinStr || '').trim();
  try {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      return toHex(buf);
    }
  } catch (_) {}
  let h = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return 'FNV_' + (h >>> 0).toString(16);
}

export async function hashPin(pinStr: string, customSaltHex?: string): Promise<string> {
  const clean = String(pinStr || '').trim();
  try {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      const saltBytes = customSaltHex
        ? new Uint8Array((customSaltHex.match(/.{1,2}/g) || []).map((b) => parseInt(b, 16)))
        : window.crypto.getRandomValues(new Uint8Array(16));
      const saltHex = customSaltHex || toHex(saltBytes);
      const baseKey = await window.crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode('TAWHID_PBKDF2_2027|' + clean),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
      );
      const bits = await window.crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: saltBytes as BufferSource, iterations: 100000, hash: 'SHA-256' },
        baseKey,
        256
      );
      return 'PBKDF2$' + saltHex + '$' + toHex(bits);
    }
  } catch (_) {}
  return legacySha256Pin(clean);
}

export async function verifyPinHash(pinStr: string, storedHash: string): Promise<{ ok: boolean; needsUpgrade: boolean }> {
  const stored = String(storedHash || '').trim();
  if (!stored) return { ok: true, needsUpgrade: false };
  if (stored.startsWith('PBKDF2$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return { ok: false, needsUpgrade: false };
    const candidate = await hashPin(pinStr, parts[1]);
    return { ok: candidate === stored, needsUpgrade: false };
  }
  const legacy = await legacySha256Pin(pinStr);
  return { ok: legacy === stored, needsUpgrade: legacy === stored };
}

export function csvSafeCell(v: unknown): string {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  if (/^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

export function sanitizeMediaUrl(url: string): string {
  const u = String(url || '').trim();
  if (!u) return '';
  if (/^(https?:\/\/|data:image\/|data:audio\/)/i.test(u)) return u;
  return '';
}

export function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...Array.from(bytes.subarray(i, i + 0x8000)));
  }
  return btoa(bin);
}

export function dataUrlToUint8(dataUrl: string): Uint8Array {
  const b64 = String(dataUrl || '').includes(',') ? (dataUrl.split(',')[1] || '') : String(dataUrl || '');
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

export function uint8ToBase64Chunked(u8: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < u8.length; i += 0x8000) {
    bin += String.fromCharCode(...Array.from(u8.subarray(i, i + 0x8000)));
  }
  return btoa(bin);
}

const QR_EXP = new Uint8Array(512);
const QR_LOG = new Uint8Array(256);
(function initQrGalois() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_EXP[i] = x; QR_LOG[x] = i;
    x <<= 1; if (x & 0x100) x ^= 0x11D;
  }
  for (let i = 255; i < 512; i++) QR_EXP[i] = QR_EXP[i - 255];
})();

function qrGfMul(a: number, b: number): number {
  return (a === 0 || b === 0) ? 0 : QR_EXP[QR_LOG[a] + QR_LOG[b]];
}

function qrRsEncode(data: number[], ecLen: number): number[] {
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const ng = new Array<number>(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      ng[j] ^= gen[j];
      ng[j + 1] ^= qrGfMul(gen[j], QR_EXP[i]);
    }
    gen = ng;
  }
  const rem = data.slice().concat(new Array<number>(ecLen).fill(0));
  for (let i = 0; i < data.length; i++) {
    const coef = rem[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j++) rem[i + j] ^= qrGfMul(gen[j], coef);
    }
  }
  return rem.slice(data.length);
}

export function buildQrMatrix(text: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(String(text || '')));
  const SPECS: Array<[number, number, number, number, number, number]> = [
    [1, 21, 19, 7, 1, 0],
    [2, 25, 34, 10, 1, 18],
    [3, 29, 55, 15, 1, 22],
    [4, 33, 80, 20, 1, 26],
    [5, 37, 108, 26, 1, 30],
    [6, 41, 136, 18, 2, 34]
  ];
  let spec = SPECS[SPECS.length - 1];
  for (const s of SPECS) { if (bytes.length <= s[2] - 2) { spec = s; break; } }
  const [, N, dataCw, ecPerBlk, numBlocks, align] = spec;
  const safeBytes = bytes.slice(0, dataCw - 2);

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  pushBits(4, 4);
  pushBits(safeBytes.length, 8);
  safeBytes.forEach((b) => pushBits(b, 8));
  const termLen = Math.min(4, dataCw * 8 - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    codewords.push(v);
  }
  let padIdx = 0;
  while (codewords.length < dataCw) { codewords.push(padIdx % 2 === 0 ? 0xEC : 0x11); padIdx++; }

  let allCw: number[] = [];
  if (numBlocks === 1) {
    allCw = codewords.concat(qrRsEncode(codewords, ecPerBlk));
  } else {
    const blkLen = Math.floor(dataCw / numBlocks);
    const dataBlks: number[][] = [], ecBlks: number[][] = [];
    for (let b = 0; b < numBlocks; b++) {
      const slice = codewords.slice(b * blkLen, (b + 1) * blkLen);
      dataBlks.push(slice);
      ecBlks.push(qrRsEncode(slice, ecPerBlk));
    }
    for (let k = 0; k < blkLen; k++) for (let b = 0; b < numBlocks; b++) allCw.push(dataBlks[b][k]);
    for (let k = 0; k < ecPerBlk; k++) for (let b = 0; b < numBlocks; b++) allCw.push(ecBlks[b][k]);
  }
  const allBits: number[] = [];
  allCw.forEach((b) => { for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1); });

  const mat = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  const func = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  const setF = (r: number, c: number, dark: boolean) => { if (r >= 0 && r < N && c >= 0 && c < N) { mat[r][c] = dark; func[r][c] = true; } };

  const placeFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
      const r = r0 + dr, c = c0 + dc;
      if (r < 0 || r >= N || c < 0 || c >= N) continue;
      const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
      setF(r, c, inside && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)));
    }
  };
  placeFinder(0, 0); placeFinder(0, N - 7); placeFinder(N - 7, 0);
  for (let i = 8; i < N - 8; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
  if (align > 0) {
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const m = Math.max(Math.abs(dr), Math.abs(dc));
      setF(align + dr, align + dc, m === 0 || m === 2);
    }
  }
  setF(N - 8, 8, true);
  for (let i = 0; i < 9; i++) { if (i !== 6) { func[8][i] = true; func[i][8] = true; } }
  for (let i = N - 8; i < N; i++) func[8][i] = true;
  for (let i = N - 7; i < N; i++) func[i][8] = true;

  let bi = 0, up = true;
  for (let col = N - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < N; step++) {
      const r = up ? (N - 1 - step) : step;
      for (let dc = 0; dc >= -1; dc--) {
        const c = col + dc;
        if (!func[r][c]) {
          const bit = bi < allBits.length ? allBits[bi++] : 0;
          mat[r][c] = Boolean(bit ^ (((r + c) % 2 === 0) ? 1 : 0));
        }
      }
    }
    up = !up;
  }

  const fmt = 0x77C4;
  const c1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
  const c2 = [[N-1,8],[N-2,8],[N-3,8],[N-4,8],[N-5,8],[N-6,8],[N-7,8],[8,N-8],[8,N-7],[8,N-6],[8,N-5],[8,N-4],[8,N-3],[8,N-2],[8,N-1]];
  for (let i = 0; i < 15; i++) {
    const b = Boolean((fmt >> (14 - i)) & 1);
    mat[c1[i][0]][c1[i][1]] = b;
    mat[c2[i][0]][c2[i][1]] = b;
  }
  return mat;
}

export function buildPdfUint8FromJpegPages(pages: Array<{ bytes: Uint8Array; w: number; h: number }>): Uint8Array {
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let pos = 0;
  const pushStr = (s: string) => {
    const arr = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i) & 0xFF;
    chunks.push(arr); pos += arr.length;
  };
  const pushBytes = (u8: Uint8Array) => { chunks.push(u8); pos += u8.length; };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const n = pages.length, totalObjs = 2 + n * 3;
  offsets.push(pos); pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  const kids = pages.map((_, i) => (3 + i * 3) + ' 0 R');
  offsets.push(pos); pushStr('2 0 obj\n<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>\nendobj\n');

  for (let i = 0; i < n; i++) {
    const pg = pages[i], pId = 3 + i * 3, cId = 4 + i * 3, imId = 5 + i * 3;
    const sc = 842.0 / Math.max(pg.w, pg.h);
    const ptW = (pg.w * sc).toFixed(2), ptH = (pg.h * sc).toFixed(2);
    offsets.push(pos);
    pushStr(pId + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + ptW + ' ' + ptH + '] /Resources << /XObject << /Im0 ' + imId + ' 0 R >> >> /Contents ' + cId + ' 0 R >>\nendobj\n');
    const st = 'q\n' + ptW + ' 0 0 ' + ptH + ' 0 0 cm\n/Im0 Do\nQ\n';
    offsets.push(pos);
    pushStr(cId + ' 0 obj\n<< /Length ' + st.length + ' >>\nstream\n' + st + 'endstream\nendobj\n');
    offsets.push(pos);
    pushStr(imId + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + pg.w + ' /Height ' + pg.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + pg.bytes.length + ' >>\nstream\n');
    pushBytes(pg.bytes);
    pushStr('\nendstream\nendobj\n');
  }

  const xrefPos = pos;
  pushStr('xref\n0 ' + (totalObjs + 1) + '\n0000000000 65535 f \n');
  for (const off of offsets) {
    const s = String(off);
    pushStr('0'.repeat(Math.max(0, 10 - s.length)) + s + ' 00000 n \n');
  }
  pushStr('trailer\n<< /Size ' + (totalObjs + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n');

  const out = new Uint8Array(pos);
  let p = 0;
  for (const c of chunks) { out.set(c, p); p += c.length; }
  return out;
}

const ZIP_CRC_TBL = (function () {
  const tbl = new Array<number>(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    tbl[i] = c >>> 0;
  }
  return tbl;
})();

function zipCrc32(bytes: Uint8Array): number {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) crc = ZIP_CRC_TBL[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function zipSet16(arr: Uint8Array, off: number, v: number): void { arr[off] = v & 0xFF; arr[off + 1] = (v >>> 8) & 0xFF; }
function zipSet32(arr: Uint8Array, off: number, v: number): void { arr[off] = v & 0xFF; arr[off + 1] = (v >>> 8) & 0xFF; arr[off + 2] = (v >>> 16) & 0xFF; arr[off + 3] = (v >>> 24) & 0xFF; }

export function buildZipUint8(filesArr: Array<{ name: string; bytes: Uint8Array }>): Uint8Array {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [], centrals: Uint8Array[] = [];
  let offset = 0;
  filesArr.forEach((f) => {
    const nameB = enc.encode(f.name), dataB = f.bytes, crc = zipCrc32(dataB);
    const lh = new Uint8Array(30 + nameB.length);
    zipSet32(lh, 0, 0x04034B50); zipSet16(lh, 4, 20); zipSet32(lh, 14, crc);
    zipSet32(lh, 18, dataB.length); zipSet32(lh, 22, dataB.length); zipSet16(lh, 26, nameB.length);
    lh.set(nameB, 30); locals.push(lh, dataB);

    const ch = new Uint8Array(46 + nameB.length);
    zipSet32(ch, 0, 0x02014B50); zipSet16(ch, 4, 20); zipSet16(ch, 6, 20); zipSet32(ch, 16, crc);
    zipSet32(ch, 20, dataB.length); zipSet32(ch, 24, dataB.length); zipSet16(ch, 28, nameB.length); zipSet32(ch, 42, offset);
    ch.set(nameB, 46); centrals.push(ch);
    offset += lh.length + dataB.length;
  });
  let cSize = 0; centrals.forEach((c) => { cSize += c.length; });
  const eocd = new Uint8Array(22);
  zipSet32(eocd, 0, 0x06054B50); zipSet16(eocd, 8, filesArr.length); zipSet16(eocd, 10, filesArr.length);
  zipSet32(eocd, 12, cSize); zipSet32(eocd, 16, offset);

  const out = new Uint8Array(offset + cSize + 22);
  let pos = 0;
  locals.forEach((b) => { out.set(b, pos); pos += b.length; });
  centrals.forEach((b) => { out.set(b, pos); pos += b.length; });
  out.set(eocd, pos);
  return out;
}
