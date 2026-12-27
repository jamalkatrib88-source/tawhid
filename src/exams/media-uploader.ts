import { cloudPost } from '../core/cloud-adapter';
import { sanitizeMediaUrl } from '../core/crypto-qr';
import { recordAppError } from '../core/error-log';
import { setBusy, toast } from '../core/native-bridge';

const MAX_RECORDING_MS = 90_000;

export async function uploadQuestionImageToDrive(file: File): Promise<string> {
  setBusy(true, 'جارٍ ضغط ورفع صورة السؤال إلى Google Drive...');
  try {
    const b64 = await new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = (ev) => {
        const im = new Image();
        im.onload = () => {
          const maxD = 1200;
          let w = im.width, h = im.height;
          if (w > maxD || h > maxD) { const k = Math.min(maxD / w, maxD / h); w = Math.round(w * k); h = Math.round(h * k); }
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          try {
            const ctx = cv.getContext('2d');
            if (!ctx) { rej(new Error('تعذّر تهيئة لوحة ضغط الصورة.')); return; }
            ctx.drawImage(im, 0, 0, w, h);
            res((cv.toDataURL('image/jpeg', 0.85).split(',')[1] || ''));
          } finally {
            cv.width = 0; cv.height = 0;
          }
        };
        im.onerror = rej; im.src = String(ev.target?.result || '');
      };
      r.onerror = rej; r.readAsDataURL(file);
    });
    const out = await cloudPost({ action: 'uploadMedia', base64Data: b64, mimeType: 'image/jpeg' }, 35000);
    const safeUrl = sanitizeMediaUrl(String(out.url || ''));
    if (!safeUrl) {
      throw new Error('لم يُرجع الخادم رابطاً صالحاً للصورة — تأكد من إذن Drive.');
    }
    toast('تم رفع صورة السؤال وربطها بنجاح ✓');
    return safeUrl;
  } catch (err) {
    recordAppError('media.uploadImg', err);
    throw err;
  } finally {
    setBusy(false);
  }
}

let activeRecorder: MediaRecorder | null = null;
let activeStream: MediaStream | null = null;
let maxRecTimer: ReturnType<typeof setTimeout> | null = null;
let audioChunks: Blob[] = [];

function stopActiveStreamTracks(): void {
  if (maxRecTimer) { clearTimeout(maxRecTimer); maxRecTimer = null; }
  if (activeStream) {
    try { activeStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
    activeStream = null;
  }
}

export async function toggleTeacherVoiceRecording(onUploaded: (audioUrl: string) => void): Promise<boolean> {
  if (activeRecorder && activeRecorder.state === 'recording') {
    activeRecorder.stop();
    return false;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('التسجيل الصوتي غير مدعوم في هذا المتصفح.');
    return false;
  }
  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    activeStream = stream;
    audioChunks = [];
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
    activeRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    const effectiveMime = activeRecorder.mimeType || mime || 'audio/webm';

    activeRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) audioChunks.push(e.data); };
    activeRecorder.onerror = (ev) => {
      recordAppError('media.recorder', ev);
      stopActiveStreamTracks();
      activeRecorder = null;
      toast('توقّف التسجيل الصوتي بسبب خطأ في الميكروفون.');
    };
    activeRecorder.onstop = async () => {
      stopActiveStreamTracks();
      const blob = new Blob(audioChunks, { type: effectiveMime });
      audioChunks = [];
      activeRecorder = null;
      if (blob.size < 200) {
        toast('التسجيل الصوتي قصير جداً.');
        return;
      }
      setBusy(true, 'جارٍ رفع تسجيل صوت المعلم إلى Google Drive...');
      try {
        const b64 = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res((String(r.result || '').split(',')[1] || ''));
          r.onerror = rej; r.readAsDataURL(blob);
        });
        const out = await cloudPost({ action: 'uploadMedia', base64Data: b64, mimeType: effectiveMime }, 35000);
        const safeUrl = sanitizeMediaUrl(String(out.url || ''));
        if (!safeUrl) throw new Error('لم يُرجع الخادم رابطاً صالحاً للصوت.');
        onUploaded(safeUrl);
        toast('تم رفع التسجيل الصوتي بنجاح ✓');
      } catch (err) {
        recordAppError('media.uploadAudio', err);
        toast('فشل رفع الصوت: ' + (err as Error).message);
      } finally { setBusy(false); }
    };

    activeRecorder.start();
    maxRecTimer = setTimeout(() => {
      if (activeRecorder && activeRecorder.state === 'recording') {
        activeRecorder.stop();
        toast('اكتمل الحد الأقصى للتسجيل (90 ثانية) — جارٍ الرفع...');
      }
    }, MAX_RECORDING_MS);
    toast('🎙️ جارٍ التسجيل بصوتك (الحد الأقصى 90 ثانية)... اضغط الزر مرة ثانية لإيقاف الرفع.');
    return true;
  } catch (err) {
    if (stream) {
      try { stream.getTracks().forEach((t) => t.stop()); } catch (_) {}
    }
    stopActiveStreamTracks();
    activeRecorder = null;
    recordAppError('media.getUserMedia', err);
    toast('يرجى السماح بإذن الميكروفون للتسجيل.');
    return false;
  }
}
