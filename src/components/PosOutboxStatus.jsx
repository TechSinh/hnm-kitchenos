import { AlertTriangle, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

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
  const waitingCount = Math.max(0, pendingCount - needsReviewCount);

  return (
    <div className="mb-3 space-y-2" role="status" aria-live="polite">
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
              className="inline-flex items-center gap-2 rounded-md border border-red-500 bg-white px-3 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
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
              className="inline-flex items-center gap-2 rounded-md border border-amber-500 bg-white px-3 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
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
