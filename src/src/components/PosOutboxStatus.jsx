import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function PosOutboxStatus({ pendingCount, syncError, syncing, onSync }) {
  if (!pendingCount && !syncError) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="status">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">
            {pendingCount
              ? `${pendingCount} giao dịch tiền mặt đang chờ đồng bộ; chưa được xác nhận trên máy chủ.`
              : 'Có lỗi khi kiểm tra hàng đợi POS.'}
          </p>
          {syncError && <p className="mt-1 break-all text-xs">{syncError}</p>}
        </div>
      </div>
      {pendingCount > 0 && (
        <button
          type="button"
          onClick={onSync}
          disabled={syncing || !navigator.onLine}
          className="inline-flex items-center gap-2 rounded-md border border-amber-500 bg-white px-3 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Đang đồng bộ' : 'Thử đồng bộ'}
        </button>
      )}
    </div>
  );
}
