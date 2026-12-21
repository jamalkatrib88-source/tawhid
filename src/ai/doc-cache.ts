import { idbGet, idbPut } from '../core/idb';
import { clearIdbKeysByPrefix } from '../core/storage-idb';
import type { UploadedFile } from '../core/types';

const TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

interface CachedExtractRecord {
  key: string;
  text: string;
  model: string;
  createdAt: number;
}

export interface CachedStudioScanData {
  title?: string;
  subject?: string;
  grade?: string;
  lessons: Array<{ title: string; scope: string; summary: string }>;
}

interface CachedScanRecord {
  key: string;
  data: CachedStudioScanData;
  createdAt: number;
}

function fnv1aHash(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

export function fingerprintFiles(files: UploadedFile[]): string {
  if (!files || !files.length) return '';
  const sig = files
    .map((f) => {
      const d = String(f.data || '');
      const len = d.length;
      const head = d.slice(0, 96);
      const mid = len > 300 ? d.slice(Math.floor(len / 2), Math.floor(len / 2) + 96) : '';
      const tail = len > 192 ? d.slice(-96) : '';
      return [f.name, f.mimeType, len, head, mid, tail].join('|');
    })
    .join('##');
  return fnv1aHash(sig) + '_' + files.length + '_' + files.reduce((s, f) => s + (f.data?.length || 0), 0).toString(36);
}

export async function getCachedDocExtract(files: UploadedFile[]): Promise<{ text: string; model: string } | null> {
  const fp = fingerprintFiles(files);
  if (!fp) return null;
  try {
    const rec = await idbGet<CachedExtractRecord>('kv', 'ai_doc_' + fp);
    if (!rec || !rec.text) return null;
    if (Date.now() - (rec.createdAt || 0) > TTL_MS) return null;
    return { text: rec.text, model: rec.model || 'cache' };
  } catch (_) {
    return null;
  }
}

export async function setCachedDocExtract(files: UploadedFile[], text: string, model: string): Promise<void> {
  const fp = fingerprintFiles(files);
  if (!fp || !text || text.length < 40) return;
  try {
    await idbPut<CachedExtractRecord>('kv', {
      key: 'ai_doc_' + fp,
      text,
      model,
      createdAt: Date.now()
    });
  } catch (_) {}
}

export async function getCachedStudioScan(files: UploadedFile[]): Promise<CachedStudioScanData | null> {
  const fp = fingerprintFiles(files);
  if (!fp) return null;
  try {
    const rec = await idbGet<CachedScanRecord>('kv', 'ai_scan_' + fp);
    if (!rec || !rec.data) return null;
    if (Date.now() - (rec.createdAt || 0) > TTL_MS) return null;
    return rec.data;
  } catch (_) {
    return null;
  }
}

export async function setCachedStudioScan(files: UploadedFile[], data: CachedStudioScanData): Promise<void> {
  const fp = fingerprintFiles(files);
  if (!fp || !data) return;
  try {
    await idbPut<CachedScanRecord>('kv', {
      key: 'ai_scan_' + fp,
      data,
      createdAt: Date.now()
    });
  } catch (_) {}
}

export async function clearAllAiDocCache(): Promise<number> {
  const a = await clearIdbKeysByPrefix('ai_doc_');
  const b = await clearIdbKeysByPrefix('ai_scan_');
  return a + b;
}
