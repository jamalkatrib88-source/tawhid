import { appState } from '../core/state';
import { setBusy, shareBase64File, toast, triggerBlobDownload } from '../core/native-bridge';
import { uint8ToBase64Chunked } from '../core/crypto-qr';
import { captureArtboardToDataUrl } from './optical-dom-engine';

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = url;
  });
}

/**
 * Exports all Studio slides (or single poster with cinematic Ken Burns zoom + reveal)
 * into a smooth 1080x1350 animated WebM Story Reel video directly in-browser!
 */
export async function exportAnimatedStoryReel(
  customFrameUrls?: string[],
  filePrefix = 'Tawhid_Story_Reel'
): Promise<void> {
  if (typeof MediaRecorder === 'undefined') {
    toast('تصدير الفيديو المتحرك غير مدعوم على هذا المتصفح — يمكنك مشاركة PDF أو صور 4K.');
    return;
  }
  const mime = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')
    ? 'video/mp4;codecs=avc1'
    : MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : (MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '');
  if (!mime) {
    toast('المتصفح لا يدعم ترميز الفيديو — استخدم تصدير PDF أو PNG.');
    return;
  }
  const isMp4 = mime.startsWith('video/mp4');
  const fileExt = isMp4 ? '.mp4' : '.webm';
  const outMime = isMp4 ? 'video/mp4' : 'video/webm';

  setBusy(true, 'جارٍ تجهيز الإطارات وتصوير فيديو Reels السينمائي...');
  try {
    const urls: string[] = [];
    if (customFrameUrls && customFrameUrls.length) {
      urls.push(...customFrameUrls);
    } else {
      const count = Math.max(1, appState.studioSlides.length);
      for (let i = 0; i < count; i++) {
        setBusy(true, 'تجهيز شريحة ' + (i + 1) + ' من ' + count + '...');
        const cap = await captureArtboardToDataUrl(i, 'image/jpeg', 1.0);
        urls.push(cap.dataUrl);
      }
    }

    const imgs = await Promise.all(urls.map(loadImg));
    const W = 720, H = 900;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d')!;
    const stream = cv.captureStream(30);
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3200000 });
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

    const finished = new Promise<Blob>((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: outMime }));
    });

    rec.start();
    const secPerSlide = imgs.length === 1 ? 4.5 : 3.2;
    const fps = 30;
    const framesPerSlide = Math.round(secPerSlide * fps);

    for (let s = 0; s < imgs.length; s++) {
      const cur = imgs[s];
      const next = imgs[s + 1] || null;
      setBusy(true, 'تصوير الحركة السينمائية (' + (s + 1) + '/' + imgs.length + ')...');

      for (let f = 0; f < framesPerSlide; f++) {
        const t = f / framesPerSlide;
        // Smooth ease-out Ken Burns zoom (1.00 -> 1.055)
        const ease = 1 - Math.pow(1 - t, 2.4);
        const zoom = 1.0 + 0.055 * ease;

        ctx.fillStyle = '#050912';
        ctx.fillRect(0, 0, W, H);

        const drawZoomed = (im: HTMLImageElement, z: number, alpha: number) => {
          ctx.save();
          ctx.globalAlpha = alpha;
          const sc = Math.max(W / im.width, H / im.height) * z;
          const dw = im.width * sc, dh = im.height * sc;
          ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
          ctx.restore();
        };

        // Cross-fade in last 12 frames if next slide exists
        if (next && f >= framesPerSlide - 12) {
          const blend = (f - (framesPerSlide - 12)) / 12;
          drawZoomed(cur, zoom, 1 - blend);
          drawZoomed(next, 1.0, blend);
        } else {
          drawZoomed(cur, zoom, f < 10 ? f / 10 : 1);
        }

        // Subtle animated top golden progress bar
        const totalProg = (s * framesPerSlide + f) / (imgs.length * framesPerSlide);
        ctx.fillStyle = 'rgba(245, 196, 81, 0.9)';
        ctx.fillRect(0, 0, W * totalProg, 6);

        await new Promise((r) => setTimeout(r, 1000 / fps));
      }
    }

    rec.stop();
    const videoBlob = await finished;
    stream.getTracks().forEach((tr) => tr.stop());
    cv.width = 0; cv.height = 0;
    const fname = filePrefix + '_' + Date.now() + fileExt;
    setBusy(false);

    const arrBuf = await videoBlob.arrayBuffer();
    const u8 = new Uint8Array(arrBuf);
    const shared = await shareBase64File(fname, uint8ToBase64Chunked(u8), outMime, appState.settings.schoolName, 'فيديو Reels تعليمي متحرك');
    if (!shared) triggerBlobDownload(videoBlob, fname);
    toast('تم إنشاء فيديو Story Reel المتحرك بنجاح!');
  } catch (err) {
    setBusy(false);
    toast('تعذّر تصدير الفيديو: ' + ((err as Error).message || ''));
  }
}
