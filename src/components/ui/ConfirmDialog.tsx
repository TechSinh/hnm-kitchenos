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

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  const confirmClass = tone === 'danger'
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : 'bg-blue-600 hover:bg-blue-700 text-white';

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
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-11 min-w-24 rounded-xl bg-slate-100 px-5 font-bold text-slate-700 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-400"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-11 min-w-24 rounded-xl px-5 font-bold focus:outline-none focus:ring-2 focus:ring-offset-2 ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---- Cơ chế toàn cục: một ConfirmHost ở gốc ứng dụng, mọi nơi gọi `await confirmAction(...)` ----

interface PendingConfirm { options: ConfirmOptions; resolve: (value: boolean) => void }

let pending: PendingConfirm | null = null;
let notifyHost: (() => void) | null = null;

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
  pending?.resolve(false);
  return new Promise<boolean>((resolve) => {
    pending = { options, resolve };
    notifyHost?.();
  });
}

/** Gắn MỘT lần ở gốc ứng dụng (cạnh Toaster). */
export function ConfirmHost() {
  const [current, setCurrent] = useState<ConfirmOptions | null>(null);

  useEffect(() => {
    notifyHost = () => setCurrent(pending ? pending.options : null);
    return () => { notifyHost = null; pending?.resolve(false); pending = null; };
  }, []);

  const settle = (value: boolean) => {
    const done = pending;
    pending = null;
    setCurrent(null);
    done?.resolve(value);
  };

  return (
    <ConfirmDialog
      open={current !== null}
      title={current?.title ?? ''}
      description={current?.description}
      confirmLabel={current?.confirmLabel}
      cancelLabel={current?.cancelLabel}
      tone={current?.tone}
      onConfirm={() => settle(true)}
      onCancel={() => settle(false)}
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
