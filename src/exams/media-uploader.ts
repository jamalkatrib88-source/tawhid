import { cloudPost } from '../core/cloud-adapter';
import { setBusy, toast } from '../core/native-bridge';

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
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          cv.getContext('2d')!.drawImage(im, 0, 0, w, h);
          res(cv.toDataURL('image/jpeg', 0.85).split(',')[1]);
        };
        im.onerror = rej; im.src = String(ev.target?.result || '');
      };
      r.onerror = rej; r.readAsDataURL(file);
    });
    const out = await cloudPost({ action: 'uploadMedia', base64Data: b64, mimeType: 'image/jpeg' }, 35000);
    toast('تم رفع صورة السؤال وربطها بنجاح.');
    return String(out.url || '');
  } finally {
    setBusy(false);
  }
}

let activeRecorder: MediaRecorder | null = null;
let audioChunks: Blob[] = [];

export async function toggleTeacherVoiceRecording(onUploaded: (audioUrl: string) => void): Promise<boolean> {
  if (activeRecorder && activeRecorder.state === 'recording') {
    activeRecorder.stop();
    return false;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    toast('التسجيل الصوتي غير مدعوم في هذا المتصفح.');
    return false;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = [];
    const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
    activeRecorder = new MediaRecorder(stream, { mimeType: mime });
    activeRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunks.push(e.data); };
    activeRecorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(audioChunks, { type: mime });
      setBusy(true, 'جارٍ رفع تسجيل صوت المعلم إلى Google Drive...');
      try {
        const b64 = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result).split(',')[1]);
          r.onerror = rej; r.readAsDataURL(blob);
        });
        const out = await cloudPost({ action: 'uploadMedia', base64Data: b64, mimeType: mime }, 35000);
        onUploaded(String(out.url || ''));
        toast('تم رفع التسجيل الصوتي بنجاح.');
      } catch (err) {
        toast('فشل رفع الصوت: ' + (err as Error).message);
      } finally { setBusy(false); }
    };
    activeRecorder.start();
    toast('جارٍ التسجيل بصوتك... اضغط الزر مرة ثانية لإيقاف الرفع.');
    return true;
  } catch (_) {
    toast('يرجى السماح بإذن الميكروفون للتسجيل.');
    return false;
  }
}
