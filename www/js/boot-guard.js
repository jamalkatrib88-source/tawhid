/* حارس الإقلاع الآمن AL-MIZAN V82.0 (#8 Safe Boot — خارجي بالكامل لسياسة CSP صارمة بلا unsafe-inline) */
(() => {
  'use strict';
  const FAIL_KEY = 'mizan_boot_fails_v82';
  let bootMarkedOk = false;

  window.__mizanMarkBootOk = () => {
    bootMarkedOk = true;
    try { sessionStorage.removeItem(FAIL_KEY); } catch {}
  };

  window.addEventListener('error', (ev) => {
    const box = document.getElementById('bootErrorFallback');
    const txt = document.getElementById('bootErrorText');
    let fails = 0;
    try {
      if (!bootMarkedOk) {
        fails = (Number(sessionStorage.getItem(FAIL_KEY)) || 0) + 1;
        sessionStorage.setItem(FAIL_KEY, String(fails));
      }
    } catch {}
    if (box && txt && ev && ev.message) {
      const file = ev.filename ? ` (${ev.filename.split('/').pop()}:${ev.lineno || 0})` : '';
      const safeHint = fails >= 2 ? ' — تم رصد تعثّر متكرر؛ بياناتك ومكتبتك محفوظة بأمان، اضغط إعادة تشغيل آمنة.' : '';
      txt.textContent = `${ev.message}${file}${safeHint}`;
      box.classList.remove('hidden');
    }
  });
})();
