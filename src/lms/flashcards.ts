import { appState, esc } from '../core/state';
import { triggerBlobDownload, toast } from '../core/native-bridge';
import type { PosterSlide } from '../core/types';

export function exportSpacedFlashcardsHtml(title: string, slides: PosterSlide[]): void {
  const cards: Array<{ front: string; back: string }> = [];
  slides.forEach((s) => (s.blocks || []).forEach((b) => {
    if (b.title) cards.push({ front: b.title, back: b.text || s.heading });
  }));
  if (!cards.length) { toast('لا توجد بطاقات لتحويلها إلى بطاقات استذكار.'); return; }

  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>بطاقات استذكار — ' + esc(title) + '</title><style>' +
    'body{font-family:Cairo,Tahoma,sans-serif;background:#060B16;color:#F8FAFC;margin:0;padding:24px;display:flex;flex-direction:column;align-items:center;min-height:100vh;}' +
    '.card{width:100%;max-width:460px;min-height:260px;background:#0F1C36;border:2px solid #F5C451;border-radius:24px;padding:28px 22px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:1.35rem;font-weight:900;cursor:pointer;box-shadow:0 18px 40px rgba(0,0,0,0.45);}' +
    '.row{display:flex;gap:10px;margin-top:16px;width:100%;max-width:460px;}button{flex:1;padding:12px;border-radius:14px;border:none;font-family:inherit;font-weight:900;font-size:0.95rem;cursor:pointer;}' +
    '.ok{background:#10B981;color:#fff;}.rev{background:#F59E0B;color:#090F1E;}' +
    '</style></head><body><h2 style="color:#F5C451;margin-bottom:4px;">' + esc(appState.settings.schoolName) + '</h2>' +
    '<p style="color:#94A3B8;margin-top:0;">بطاقات الاستذكار الذكي: ' + esc(title) + '</p>' +
    '<div id="fc" class="card" onclick="flip()"></div>' +
    '<div class="row"><button class="rev" onclick="rate(false)">أحتاج مراجعتها</button><button class="ok" onclick="rate(true)">أتقنتها ✓</button></div>' +
    '<p id="st" style="color:#94A3B8;margin-top:14px;font-weight:700;"></p>' +
    '<script>const Q=' + JSON.stringify(cards) + ';let i=0,back=false,done=0;' +
    'function draw(){if(!Q.length){document.getElementById("fc").textContent="أحسنت! أتقنت جميع البطاقات 🎉";return;}' +
    'document.getElementById("fc").textContent=back?Q[i].back:Q[i].front;' +
    'document.getElementById("st").textContent=(back?"الإجابة / الشرح":"اضغط على البطاقة لكشف الشرح")+" • متبقٍ "+Q.length;}' +
    'function flip(){back=!back;draw();}' +
    'function rate(ok){if(!Q.length)return;const c=Q.splice(i,1)[0];if(!ok)Q.push(c);else done++;back=false;i=0;draw();}draw();</script></body></html>';

  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'بطاقات_استذكار_' + title.slice(0, 22).replace(/\s+/g, '_') + '.html');
  toast('تم توليد ملف بطاقات الاستذكار التفاعلي (يعمل على هواتف الطلاب بلا إنترنت).');
}
