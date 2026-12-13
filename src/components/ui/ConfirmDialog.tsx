import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface ConfirmOptions {
  title: string;
  /** Chi tiết cụ thể (mã phiếu, số lượng...) để người dùng biết chính xác mình đang xác nhận gì. */
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger: thao tác không hoàn tác (xóa/hủy/chốt). */
  tone?: 'danger' | 'default';
}

export interface PromptOptions extends ConfirmOptions {
  /** Nhãn của ô nhập. */
  label: string;
  placeholder?: string;
  defaultValue?: string;
  inputType?: 'text' | 'number';
  /** Bắt buộc nhập (mặc định true). */
  required?: boolean;
  /** Trả về thông báo lỗi (chuỗi) nếu giá trị không hợp lệ, hoặc null nếu hợp lệ. Giá trị đã được cắt khoảng trắng. */
  validate?: (value: string) => string | null;
}

const BUTTON_BASE = 'min-h-11 min-w-24 rounded-xl px-5 font-bold focus:outline-none focus:ring-2';

function toneClass(tone: ConfirmOptions['tone']) {
  return tone === 'danger' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white';
}

interface DialogShellProps {
  title: string;
  description?: ReactNode;
  onCancel: () => void;
  children?: ReactNode;
}

function DialogShell({ title, description, onCancel, children }: DialogShellProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 p-4" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="confirm-dialog-title" className="whitespace-pre-line text-lg font-black text-slate-900">{title}</h2>
        {description && <div className="mt-2 whitespace-pre-line text-sm text-slate-600">{description}</div>}
        {children}
      </div>
    </div>
  );
}

interface ConfirmDialogProps extends ConfirmOptions {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Hộp xác nhận: vùng bấm >= 44px, đóng bằng Esc, focus vào nút an toàn (Hủy). */
export function ConfirmDialog({
  open, title, description, confirmLabel = 'Xác nhận', cancelLabel = 'Hủy', tone = 'default', onConfirm, onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (open) cancelRef.current?.focus(); }, [open]);
  if (!open) return null;

  return (
    <DialogShell title={title} description={description} onCancel={onCancel}>
      <div className="mt-6 flex justify-end gap-3">
        <button ref={cancelRef} type="button" onClick={onCancel} className={`${BUTTON_BASE} bg-slate-100 text-slate-700 hover:bg-slate-200 focus:ring-slate-400`}>
          {cancelLabel}
        </button>
        <button type="button" onClick={onConfirm} className={`${BUTTON_BASE} focus:ring-offset-2 ${toneClass(tone)}`}>
          {confirmLabel}
        </button>
      </div>
    </DialogShell>
  );
}

interface PromptDialogProps extends PromptOptions {
  onSubmit: (value: string) => void;
  onCancel: () => void;
}

/** Hộp nhập liệu thay `window.prompt`: kiểm tra hợp lệ ngay trong hộp, Enter để gửi, Esc để hủy. */
export function PromptDialog({
  title, description, label, placeholder, defaultValue = '', inputType = 'text', required = true, validate,
  confirmLabel = 'Xác nhận', cancelLabel = 'Hủy', tone = 'default', onSubmit, onCancel,
}: PromptDialogProps) {
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); inputRef.current?.select(); }, []);

  const submit = () => {
    const trimmed = value.trim();
    if (required && !trimmed) { setError('Vui lòng nhập thông tin này.'); return; }
    const problem = validate ? validate(trimmed) : null;
    if (problem) { setError(problem); return; }
    onSubmit(trimmed);
  };

  return (
    <DialogShell title={title} description={description} onCancel={onCancel}>
      <label htmlFor="prompt-dialog-input" className="mt-4 block text-sm font-bold text-slate-700">{label}</label>
      <input
        id="prompt-dialog-input"
        ref={inputRef}
        type={inputType}
        inputMode={inputType === 'number' ? 'numeric' : undefined}
        value={value}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'prompt-dialog-error' : undefined}
        onChange={(event) => { setValue(event.target.value); if (error) setError(''); }}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); submit(); } }}
        className="mt-1 min-h-11 w-full rounded-xl border-2 border-slate-300 px-3 text-base focus:border-blue-500 focus:outline-none"
      />
      {error && <p id="prompt-dialog-error" role="alert" className="mt-1 text-sm font-semibold text-red-700">{error}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onCancel} className={`${BUTTON_BASE} bg-slate-100 text-slate-700 hover:bg-slate-200 focus:ring-slate-400`}>
          {cancelLabel}
        </button>
        <button type="button" onClick={submit} className={`${BUTTON_BASE} focus:ring-offset-2 ${toneClass(tone)}`}>
          {confirmLabel}
        </button>
      </div>
    </DialogShell>
  );
}

// ---- Cơ chế toàn cục: một ConfirmHost ở gốc ứng dụng, mọi nơi gọi `await confirmAction(...)` / `await promptAction(...)` ----

type Pending =
  | { kind: 'confirm'; options: ConfirmOptions; resolve: (value: boolean) => void }
  | { kind: 'prompt'; options: PromptOptions; resolve: (value: string | null) => void };

let pending: Pending | null = null;
let notifyHost: (() => void) | null = null;

function cancelPending() {
  if (!pending) return;
  if (pending.kind === 'confirm') pending.resolve(false);
  else pending.resolve(null);
  pending = null;
}

/** Tự nhận diện thao tác nguy hiểm từ câu hỏi dạng chuỗi (xóa, hủy, chốt, khóa, không hoàn tác...). */
const DANGER_PATTERN = /xóa|hủy|xả|khóa|chốt|vĩnh viễn|không thể hoàn tác|từ chối/i;

function normalize(input: ConfirmOptions | string): ConfirmOptions {
  if (typeof input !== 'string') return input;
  const text = input.trim();
  const [first, ...rest] = text.split('\n');
  const tone = DANGER_PATTERN.test(text) ? 'danger' : 'default';
  return rest.length > 0
    ? { title: first, description: rest.join('\n').trim(), tone }
    : { title: text, tone };
}

/**
 * Thay `window.confirm`. Trả Promise<boolean>.
 * Nếu ConfirmHost chưa được gắn (vd. trang đứng riêng ngoài App), quay về `window.confirm` để không bao giờ im lặng.
 */
export function confirmAction(input: ConfirmOptions | string): Promise<boolean> {
  const options = normalize(input);
  if (!notifyHost) {
    const text = typeof input === 'string' ? input : [options.title, options.description].filter((v) => typeof v === 'string').join('\n');
    return Promise.resolve(window.confirm(text));
  }
  cancelPending();
  return new Promise<boolean>((resolve) => {
    pending = { kind: 'confirm', options, resolve };
    notifyHost?.();
  });
}

/**
 * Thay `window.prompt`. Trả chuỗi đã cắt khoảng trắng, hoặc null nếu người dùng hủy.
 * Nếu chưa có ConfirmHost thì quay về `window.prompt` (kèm kiểm tra hợp lệ cơ bản).
 */
export function promptAction(options: PromptOptions): Promise<string | null> {
  if (!notifyHost) {
    const raw = window.prompt(options.title, options.defaultValue ?? '');
    if (raw === null) return Promise.resolve(null);
    const value = raw.trim();
    if ((options.required ?? true) && !value) return Promise.resolve(null);
    if (options.validate?.(value)) return Promise.resolve(null);
    return Promise.resolve(value);
  }
  cancelPending();
  return new Promise<string | null>((resolve) => {
    pending = { kind: 'prompt', options, resolve };
    notifyHost?.();
  });
}

/** Gắn MỘT lần ở gốc ứng dụng (cạnh Toaster). */
export function ConfirmHost() {
  const [current, setCurrent] = useState<Pending | null>(null);

  useEffect(() => {
    notifyHost = () => setCurrent(pending);
    return () => { notifyHost = null; cancelPending(); };
  }, []);

  const settleConfirm = (value: boolean) => {
    const done = pending;
    pending = null;
    setCurrent(null);
    if (done?.kind === 'confirm') done.resolve(value);
  };

  const settlePrompt = (value: string | null) => {
    const done = pending;
    pending = null;
    setCurrent(null);
    if (done?.kind === 'prompt') done.resolve(value);
  };

  if (current?.kind === 'prompt') {
    return <PromptDialog key={current.options.title + current.options.label} {...current.options} onSubmit={settlePrompt} onCancel={() => settlePrompt(null)} />;
  }

  return (
    <ConfirmDialog
      open={current?.kind === 'confirm'}
      title={current?.options.title ?? ''}
      description={current?.options.description}
      confirmLabel={current?.options.confirmLabel}
      cancelLabel={current?.options.cancelLabel}
      tone={current?.options.tone}
      onConfirm={() => settleConfirm(true)}
      onCancel={() => settleConfirm(false)}
    />
  );
}

/**
 * Giữ tương thích với các file đã dùng:
 *   const { confirm, confirmDialog } = useConfirm();
 * `confirmDialog` luôn null vì hộp xác nhận do ConfirmHost ở gốc ứng dụng vẽ.
 */
export function useConfirm() {
  return { confirm: confirmAction, confirmDialog: null as ReactNode };
}
