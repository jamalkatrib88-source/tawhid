export interface AppErrorEntry {
  ts: string;
  source: string;
  message: string;
}

const MAX_ERRORS = 40;
const errorBuffer: AppErrorEntry[] = [];
let installed = false;

/**
 * Masks API keys, admin keys, and bearer tokens so diagnostic logs NEVER leak personal secrets.
 */
export function sanitizeDiagnosticText(raw: string): string {
  return String(raw || '')
    .replace(/AIza[0-9A-Za-z_\-]{16,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/([?&](?:key|api_key|adminKey|token)=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/("(?:adminKey|geminiKey|apiKey|password|pin)"\s*:\s*")[^"]*"/gi, '$1[REDACTED]"')
    .replace(/(Bearer\s+)[A-Za-z0-9._\-]{12,}/gi, '$1[REDACTED]')
    .slice(0, 260);
}

export function recordAppError(source: string, err: unknown): void {
  const rawMsg = err instanceof Error ? err.message : String(err || 'Unknown error');
  errorBuffer.unshift({
    ts: new Date().toISOString().slice(11, 19),
    source: String(source || 'app').slice(0, 32),
    message: sanitizeDiagnosticText(rawMsg)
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
    'Online: ' + String(typeof navigator !== 'undefined' ? navigator.onLine : true),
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
