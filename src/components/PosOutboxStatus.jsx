import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ListChecks, RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { listPosOutboxEntries, subscribeToPosOutboxChanges } from '../services/posOutbox';

const formatVnd = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ`;
const formatTime = (ms) => new Date(ms).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });

/** Danh sách đơn đang nằm trên máy này: giờ, số tiền, trạng thái, lý do lỗi — để thu ngân/quản lý đối soát. */
function OutboxDetailsDialog({ onClose }) {
  const [entries, setEntries] = useState(null);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(() => {
    listPosOutboxEntries()
      .then((rows) => { setEntries(rows); setLoadError(''); })
      .catch((error) => setLoadError(error instanceof Error ? error.message : 'Không đọc được hàng đợi.'));
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = subscribeToPosOutboxChanges(load);
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { unsubscribe(); window.removeEventListener('keydown', onKey); };
  }, [load, onClose]);

  const total = (entries || []).reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/70 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pos-outbox-title"
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 id="pos-outbox-title" className="text-lg font-black text-slate-900">Đơn chưa lên máy chủ (trên máy này)</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">
          {loadError && <p className="text-sm font-semibold text-red-700">{loadError}</p>}
          {entries === null && !loadError && <p className="text-sm text-slate-500">Đang đọc...</p>}
          {entries && entries.length === 0 && <p className="text-sm text-slate-500">Không còn đơn nào chờ.</p>}
          {entries && entries.length > 0 && (
            <>
              <p className="mb-3 text-sm text-slate-600">
                {entries.length} đơn, tổng {formatVnd(total)}. Doanh thu chưa được ghi nhận cho tới khi đơn lên máy chủ.
              </p>
              <ul className="space-y-2">
                {entries.map((entry) => (
                  <li
                    key={entry.idempotencyKey}
                    className={`rounded-xl border px-4 py-3 text-sm ${entry.status === 'NEEDS_REVIEW' ? 'border-red-300 bg-red-50' : 'border-amber-200 bg-amber-50'}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{formatTime(entry.createdAt)} · {formatVnd(entry.amount)}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${entry.status === 'NEEDS_REVIEW' ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'}`}>
                        {entry.status === 'NEEDS_REVIEW' ? 'CẦN ĐỐI SOÁT' : 'ĐANG CHỜ'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      {entry.itemCount} món · {entry.method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}{entry.location ? ` · ${entry.location}` : ''}
                      {entry.attempts > 0 ? ` · bị từ chối ${entry.attempts} lần` : ''}
                    </p>
                    {entry.lastError && <p className="mt-1 break-words text-xs text-red-800">Lý do: {entry.lastError}</p>}
                    <p className="mt-1 text-xs text-slate-400">Mã: {entry.idempotencyKey.slice(0, 8)}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Thanh trạng thái POS luôn hiện:
 * - Huy hiệu Trực tuyến / MẤT MẠNG (thu ngân thấy ngay, không phải đợi tới lúc thanh toán).
 * - Hộp vàng: đơn tiền mặt đang chờ đồng bộ.
 * - Hộp đỏ: đơn bị máy chủ từ chối nhiều lần (cần quản lý đối soát), không tự xóa.
 */
export default function PosOutboxStatus({
  pendingCount = 0,
  needsReviewCount = 0,
  syncError,
  syncing,
  onSync,
  onRequeueReview,
}) {
  const online = useOnlineStatus();
  const [showDetails, setShowDetails] = useState(false);
  const closeDetails = useCallback(() => setShowDetails(false), []);
  const waitingCount = Math.max(0, pendingCount - needsReviewCount);

  return (
    <div className="mb-3 space-y-2" role="status" aria-live="polite">
      {showDetails && <OutboxDetailsDialog onClose={closeDetails} />}
      <div className="flex flex-wrap items-center gap-2">
        {online ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <Wifi className="h-3.5 w-3.5" /> Trực tuyến
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-black text-red-700">
            <WifiOff className="h-3.5 w-3.5" /> MẤT MẠNG — chỉ nhận tiền mặt, đơn lưu trên máy này
          </span>
        )}
        {pendingCount > 0 && (
          <button
            type="button"
            onClick={() => setShowDetails(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ListChecks className="h-4 w-4" /> Xem {pendingCount} đơn chờ
          </button>
        )}
      </div>

      {needsReviewCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-400 bg-red-50 px-4 py-3 text-sm text-red-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">
                {needsReviewCount} giao dịch bị máy chủ từ chối nhiều lần, CHƯA ghi nhận doanh thu.
              </p>
              <p className="mt-1 text-xs">Không xóa dữ liệu trình duyệt. Báo quản lý để đối soát trước khi đóng ca.</p>
            </div>
          </div>
          {onRequeueReview && (
            <button
              type="button"
              onClick={onRequeueReview}
              disabled={syncing || !online}
              className="max-md:min-h-11 inline-flex items-center gap-2 rounded-md border border-red-500 bg-white px-3 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              Thử lại các đơn này
            </button>
          )}
        </div>
      )}

      {(waitingCount > 0 || (syncError && needsReviewCount === 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">
                {waitingCount > 0
                  ? `${waitingCount} giao dịch tiền mặt đang chờ đồng bộ; chưa được xác nhận trên máy chủ.`
                  : 'Có lỗi khi kiểm tra hàng đợi POS.'}
              </p>
              {syncError && <p className="mt-1 break-all text-xs">{syncError}</p>}
            </div>
          </div>
          {waitingCount > 0 && (
            <button
              type="button"
              onClick={onSync}
              disabled={syncing || !online}
              className="max-md:min-h-11 inline-flex items-center gap-2 rounded-md border border-amber-500 bg-white px-3 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Đang đồng bộ' : 'Thử đồng bộ'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
