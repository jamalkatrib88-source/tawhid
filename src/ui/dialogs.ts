import { $ } from '../core/state';

export function askConfirm(
  title: string,
  msg: string,
  okTxt: string,
  onYes: () => void
): void {
  const t = $('cf-title'), m = $('cf-msg'), y = $('cf-yes'), n = $('cf-no');
  if (t) t.textContent = title;
  if (m) {
    m.textContent = msg;
    m.style.whiteSpace = 'pre-line';
  }
  if (y) y.textContent = okTxt || 'تأكيد';
  $('modal-confirm')?.classList.remove('hidden');
  if (n) n.onclick = () => $('modal-confirm')?.classList.add('hidden');
  if (y) y.onclick = () => {
    $('modal-confirm')?.classList.add('hidden');
    onYes();
  };
}

export function askConfirmAsync(
  title: string,
  msg: string,
  okTxt = 'متابعة'
): Promise<boolean> {
  return new Promise((resolve) => {
    const t = $('cf-title'), m = $('cf-msg'), y = $('cf-yes'), n = $('cf-no');
    if (t) t.textContent = title;
    if (m) {
      m.textContent = msg;
      m.style.whiteSpace = 'pre-line';
    }
    if (y) y.textContent = okTxt;
    $('modal-confirm')?.classList.remove('hidden');
    if (n) n.onclick = () => {
      $('modal-confirm')?.classList.add('hidden');
      resolve(false);
    };
    if (y) y.onclick = () => {
      $('modal-confirm')?.classList.add('hidden');
      resolve(true);
    };
  });
}

export function askPrompt(opts: {
  title: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  inputType?: 'text' | 'number' | 'password';
  okText?: string;
}): Promise<string | null> {
  return new Promise((resolve) => {
    const modal = $('modal-prompt');
    const titleEl = $('pr-title');
    const msgEl = $('pr-msg');
    const inp = $<HTMLInputElement>('pr-input');
    const okBtn = $('pr-yes');
    const noBtn = $('pr-no');

    if (!modal || !inp) {
      resolve(null);
      return;
    }
    if (titleEl) titleEl.textContent = opts.title;
    if (msgEl) msgEl.textContent = opts.message;
    inp.type = opts.inputType || 'text';
    inp.value = opts.defaultValue ?? '';
    inp.placeholder = opts.placeholder || '';
    if (okBtn) okBtn.textContent = opts.okText || 'حفظ';

    const finish = (val: string | null) => {
      modal.classList.add('hidden');
      inp.onkeydown = null;
      resolve(val);
    };

    if (noBtn) noBtn.onclick = () => finish(null);
    if (okBtn) okBtn.onclick = () => finish(inp.value);
    inp.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        finish(inp.value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        finish(null);
      }
    };

    modal.classList.remove('hidden');
    requestAnimationFrame(() => {
      inp.focus();
      inp.select();
    });
  });
}
