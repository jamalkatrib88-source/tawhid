export function sanitizeDiagnosticText(raw: string): string {
  return String(raw || '')
    .replace(/AIza[0-9A-Za-z_\-]{20,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/(adminKey["']?\s*[:=]\s*["']?)[^"',\s}&]+/gi, '$1[REDACTED]')
    .replace(/(pinHash["']?\s*[:=]\s*["']?)[^"',\s}&]+/gi, '$1[REDACTED_PIN]')
    .replace(/(\/macros\/s\/)[A-Za-z0-9_\-]{18,}(\/exec)/gi, '$1[REDACTED_SCRIPT_ID]$2')
    .replace(/(Bearer\s+)[A-Za-z0-9._\-]+/gi, '$1[REDACTED]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]');
}

export interface AppErrorEntry {
  ts: string;
  source: string;
  message: string;
}

const MAX_ERRORS = 40;
const errorBuffer: AppErrorEntry[] = [];
let installed = false;

export function recordAppError(source: string, err: unknown): void {
  const msg = sanitizeDiagnosticText(err instanceof Error ? err.message : String(err || 'Unknown error'));
  errorBuffer.unshift({
    ts: new Date().toISOString().slice(11, 19),
    source: String(source || 'app').slice(0, 32),
    message: msg.slice(0, 240)
  });
  if (errorBuffer.length > MAX_ERRORS) errorBuffer.length = MAX_ERRORS;
}

export function getRecentErrors(): AppErrorEntry[] {
  return errorBuffer.slice();
}

export function clearRecentErrors(): void {
  errorBuffer.length = 0;
}

export function installGlobalErrorLogger(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('error', (ev) => {
    recordAppError('window.error', ev.error || ev.message || 'Runtime error');
  });
  window.addEventListener('unhandledrejection', (ev) => {
    recordAppError('promise', ev.reason || 'Unhandled rejection');
  });
}

export function formatErrorReportText(appVersion: string): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
  const lines = [
    'Tawhid OS Diagnostic Report — v' + appVersion,
    'Time: ' + new Date().toISOString(),
    'Agent: ' + ua,
    'Errors captured: ' + errorBuffer.length,
    '----------------------------'
  ];
  if (!errorBuffer.length) {
    lines.push('No runtime errors recorded.');
  } else {
    errorBuffer.forEach((e, i) => {
      lines.push((i + 1) + '. [' + e.ts + '] (' + e.source + ') ' + e.message);
    });
  }
  return lines.join('\n');
}

export function buildRedactedErrorLogBlob(appVersion: string): Blob {
  return new Blob([formatErrorReportText(appVersion)], { type: 'text/plain;charset=utf-8' });
}
