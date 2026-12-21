import { appState, esc } from '../core/state';
import { triggerBlobDownload, toast } from '../core/native-bridge';
import type { PosterSlide } from '../core/types';

function safeInlineJson(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function exportSpacedFlashcardsHtml(title: string, slides: PosterSlide[]): void {
  const cards: Array<{ front: string; back: string }> = [];
  slides.forEach((s) => (s.blocks || []).forEach((b) => {
    if (b.title) cards.push({ front: b.title, back: b.text || s.heading });
  }));
  if (!cards.length) { toast('لا توجد بطاقات لتحويلها إلى بطاقات استذكار.'); return; }

  const safeCardsJson = safeInlineJson(cards);
  const html =
    '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' \'unsafe-inline\'; base-uri \'self\'; object-src \'none\';" />' +
    '<title>بطاقات استذكار — ' + esc(title) + '</title><style>' +
    ':root{--bg:#060B16;--card:#0F1C36;--txt:#F8FAFC;--mut:#94A3B8;--acc:#F5C451;--bar:#1E293B;}' +
    'body.light{--bg:#F8FAFC;--card:#FFFFFF;--txt:#0F172A;--mut:#475569;--acc:#B45309;--bar:#E2E8F0;}' +
    'body{font-family:Cairo,Tahoma,sans-serif;background:var(--bg);color:var(--txt);margin:0;padding:20px;display:flex;flex-direction:column;align-items:center;min-height:100vh;transition:background .2s,color .2s;}' +
    '.top{width:100%;max-width:460px;display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;}' +
    '.prog-bg{width:100%;max-width:460px;height:10px;background:var(--bar);border-radius:999px;overflow:hidden;margin-bottom:16px;}' +
    '.prog-fg{height:100%;width:0%;background:linear-gradient(90deg,#10B981,#F5C451);transition:width .25s ease;}' +
    '.card{width:100%;max-width:460px;min-height:260px;background:var(--card);border:2px solid var(--acc);border-radius:26px;padding:28px 22px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:1.32rem;font-weight:900;line-height:1.55;cursor:pointer;box-shadow:0 18px 40px rgba(0,0,0,0.22);user-select:none;}' +
    '.row{display:flex;gap:10px;margin-top:16px;width:100%;max-width:460px;}button{flex:1;padding:12px;border-radius:14px;border:none;font-family:inherit;font-weight:900;font-size:0.92rem;cursor:pointer;}' +
    '.mini{flex:0 0 auto;padding:8px 12px;background:var(--bar);color:var(--txt);font-size:0.82rem;border-radius:12px;}' +
    '.ok{background:#10B981;color:#fff;}.rev{background:#F59E0B;color:#090F1E;}' +
    '</style></head><body>' +
    '<div class="top"><button type="button" class="mini" id="btn-theme">☀️ نهاري/ليلي</button><button type="button" class="mini" id="btn-speak">🔊 قراءة صوتية</button></div>' +
    '<h2 style="color:var(--acc);margin:0 0 4px;">' + esc(appState.settings.schoolName) + '</h2>' +
    '<p style="color:var(--mut);margin:0 0 12px;font-weight:700;">بطاقات الاستذكار الذكي: ' + esc(title) + '</p>' +
    '<div class="prog-bg"><div id="pfg" class="prog-fg"></div></div>' +
    '<div id="fc" class="card"></div>' +
    '<div class="row"><button type="button" class="rev" id="btn-rev">أحتاج مراجعتها</button><button type="button" class="ok" id="btn-ok">أتقنتها ✓</button></div>' +
    '<p id="st" style="color:var(--mut);margin-top:14px;font-weight:700;"></p>' +
    '<script>const Q=' + safeCardsJson + ';const TOTAL=Q.length;let back=false,done=0;' +
    'function draw(){const p=TOTAL?Math.round((done/TOTAL)*100):100;document.getElementById("pfg").style.width=p+"%";' +
    'if(!Q.length){document.getElementById("fc").textContent="أحسنت! أتقنت جميع البطاقات 🎉 ("+TOTAL+"/"+TOTAL+")";document.getElementById("st").textContent="اكتملت المراجعة بنسبة 100%";return;}' +
    'document.getElementById("fc").textContent=back?Q[0].back:Q[0].front;' +
    'document.getElementById("st").textContent=(back?"الإجابة / الشرح":"اضغط على البطاقة لكشف الشرح")+" • أتقنت "+done+" من "+TOTAL+" • متبقٍ "+Q.length;}' +
    'document.getElementById("fc").onclick=function(){back=!back;draw();};' +
    'document.getElementById("btn-rev").onclick=function(){if(!Q.length)return;Q.push(Q.shift());back=false;draw();};' +
    'document.getElementById("btn-ok").onclick=function(){if(!Q.length)return;Q.shift();done++;back=false;draw();};' +
    'document.getElementById("btn-theme").onclick=function(){document.body.classList.toggle("light");};' +
    'document.getElementById("btn-speak").onclick=function(){if(!("speechSynthesis" in window)||!Q.length)return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(back?Q[0].back:Q[0].front);u.lang="ar-SA";u.rate=0.9;window.speechSynthesis.speak(u);};' +
    'draw();</script></body></html>';

  triggerBlobDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'بطاقات_استذكار_' + title.slice(0, 22).replace(/\s+/g, '_') + '.html');
  toast('تم توليد بطاقات الاستذكار المحصّنة بالصوت وشريط التقدم (تعمل بلا إنترنت ✓).');
}
