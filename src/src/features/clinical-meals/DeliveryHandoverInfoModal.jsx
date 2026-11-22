import React from 'react';
import { CheckCircle, X } from 'lucide-react';

export default function DeliveryHandoverInfoModal({
  meal,
  handoverSlips = [],
  qcAdjustments = [],
  filterDate,
  formatDate,
  onClose,
}) {
  if (!meal) return null;

  const mealDept = meal.dept || meal.department || '';
  const mealSess = meal.meal_session || '';
  const matchedSlip =
    (handoverSlips || []).find(
      (s) =>
        s.department_name === mealDept &&
        (!mealSess || !s.meal_session || s.meal_session === 'ALL' || s.meal_session === mealSess)
    ) ||
    (handoverSlips || []).find((s) => s.department_name === mealDept) ||
    null;

  let sigSrc = matchedSlip?.signature_data || '';
  if (!sigSrc) {
    const sigAdj = (qcAdjustments || []).find(
      (a) =>
        a.department_name === mealDept &&
        String(a.reason || '').startsWith('[CHU_KY_BAN_GIAO]')
    );
    if (sigAdj) {
      sigSrc = String(sigAdj.reason || '').replace('[CHU_KY_BAN_GIAO]', '').trim();
    }
  }
  if (!sigSrc) {
    try {
      const dtKey = String(matchedSlip?.handover_date || meal.order_date || filterDate || '').slice(0, 10);
      sigSrc = window.localStorage.getItem(`hnm_handover_sig_url_v1__${dtKey}__${mealDept}`) || '';
      const prefix = `hnm_handover_sig_v1__${dtKey}__${mealDept}__`;
      const exactKeys = [
        `${prefix}${mealSess}`,
        `${prefix}ALL_SLOTS`,
        `${prefix}ALL`,
      ];
      for (const ek of exactKeys) {
        const found = window.localStorage.getItem(ek);
        if (found) {
          sigSrc = found;
          break;
        }
      }
      if (!sigSrc) {
        for (let iK = 0; iK < window.localStorage.length; iK++) {
          const kName = window.localStorage.key(iK);
          if (kName && kName.startsWith(prefix)) {
            const found = window.localStorage.getItem(kName);
            if (found) {
              sigSrc = found;
              break;
            }
          }
        }
      }
    } catch {
      sigSrc = '';
    }
  }

  const hasDigitalTag = String(matchedSlip?.received_by || '').includes('[Đã ký điện tử]');
  const cleanReceiver = matchedSlip?.received_by
    ? String(matchedSlip.received_by).replace(/(\s*\[Đã ký điện tử\]){2,}/gi, ' [Đã ký điện tử]')
    : 'Đã bàn giao khoa lâm sàng';

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-black/60 z-[75] flex items-end sm:items-center justify-center p-2 sm:p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[88dvh] flex flex-col overflow-hidden border border-slate-200"
      >
        <div className="bg-emerald-900 px-4 py-3 sm:px-5 sm:py-4 flex items-start justify-between gap-2 text-white shrink-0">
          <div className="min-w-0">
            <h3 className="font-black text-sm sm:text-base flex items-center gap-1.5 leading-snug">
              <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300 shrink-0" />
              <span>Thông tin Tổ giao &amp; Bàn giao suất ăn</span>
            </h3>
            <p className="text-[11px] sm:text-xs text-emerald-100 mt-0.5 truncate">
              BN: <strong>{meal.patient_name}</strong> · Mã ĐT: <span className="font-mono">{meal.patient_pid}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="shrink-0 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-emerald-800/80 hover:bg-emerald-700 text-white border border-emerald-700/80 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3 text-xs sm:text-sm overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3.5">
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400">Nhân viên giao (Tổ giao / HNM)</span>
              <div className="font-black text-slate-900 mt-0.5">
                {matchedSlip?.delivered_by || 'Đã xác nhận giao (chưa ghi tên cá nhân)'}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400">Người nhận tại khoa</span>
              <div className="font-black text-emerald-800 mt-0.5">
                {cleanReceiver}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400">Giờ giao thực tế</span>
              <div className="font-mono font-bold text-slate-800 mt-0.5">
                {matchedSlip?.actual_time || meal.time || '---'}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400">Nhiệt độ bàn giao</span>
              <div className="font-bold text-rose-700 mt-0.5">
                {matchedSlip?.delivery_temp || '65°C'}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400">Khoa phòng &amp; Tầng/Buồng</span>
              <div className="font-bold text-slate-800 mt-0.5">
                {mealDept} {matchedSlip?.floor_label ? `(${matchedSlip.floor_label})` : ''}
              </div>
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-slate-400">Khung giờ &amp; Chế độ</span>
              <div className="font-bold text-sky-800 mt-0.5">
                {meal.meal_session} · {meal.hospital_diet_code} (SL: {meal.quantity})
              </div>
            </div>
          </div>

          {(sigSrc || hasDigitalTag) && (
            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-slate-500">
                Chữ ký điện tử người nhận tại khoa
              </div>
              {sigSrc ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-2 flex items-center justify-center">
                  <img
                    src={sigSrc}
                    alt="Chữ ký người nhận suất ăn"
                    className="max-h-24 w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/60 px-3 py-2 text-xs text-amber-900">
                  Đã xác nhận ký tay trên thiết bị giao nhận. Hãy cập nhật code mới ở cả 2 trang và ký lại để đồng bộ hình ảnh nét ký lên máy tính.
                </div>
              )}
            </div>
          )}

          {matchedSlip && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span>
                Biên bản ngày <strong>{formatDate(matchedSlip.handover_date)}</strong> · Trạng thái: <strong>{matchedSlip.status || 'COMPLETED'}</strong>
              </span>
              <span className="font-mono font-bold">
                Báo: {matchedSlip.total_reported} · Giao: {matchedSlip.total_delivered}
              </span>
            </div>
          )}
        </div>

        <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-slate-50 border-t flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[42px] px-5 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-bold hover:bg-slate-800"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
