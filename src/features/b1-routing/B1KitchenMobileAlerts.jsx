import React, { useMemo, useState } from 'react';
import { BellRing, CheckCircle2, Clock, ArrowDownCircle, ArrowUpCircle, Utensils, ChevronDown, ChevronUp } from 'lucide-react';

const formatTimeShort = (isoOrStr) => {
  if (!isoOrStr) return '';
  const d = new Date(isoOrStr);
  if (!isNaN(d.getTime())) {
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  const m = String(isoOrStr).match(/(\d{1,2}:\d{2})/);
  return m ? m[1] : String(isoOrStr).slice(0, 5);
};

export default function B1KitchenMobileAlerts({
  adjustments = [],
  planDate = '',
  selectedSession = 'ALL',
  totalCookMeals = 0,
  onSyncNow,
  syncing = false,
}) {
  const [ackedIds, setAckedIds] = useState([]);
  const [collapsed, setCollapsed] = useState(false);

  const todayAlerts = useMemo(() => {
    const list = Array.isArray(adjustments) ? adjustments : [];
    const filtered = planDate
      ? list.filter((a) => !a.adjustment_date || a.adjustment_date === planDate)
      : list;

    return [...filtered].sort((a, b) => {
      const ta = new Date(a.created_at || 0).getTime() || 0;
      const tb = new Date(b.created_at || 0).getTime() || 0;
      return tb - ta;
    });
  }, [adjustments, planDate]);

  const unackedCount = useMemo(
    () => todayAlerts.filter((a, idx) => !ackedIds.includes(a.id || `idx-${idx}`)).length,
    [todayAlerts, ackedIds]
  );

  const toggleAck = (key) => {
    setAckedIds((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  };

  return (
    <section
      aria-label="Thông báo biến động suất ăn cho Bếp B1"
      className="mb-4 rounded-2xl border-2 border-amber-300 bg-white shadow-sm overflow-hidden"
    >
      {/* Thanh tóm tắt đầu bảng tối ưu cho màn hình điện thoại */}
      <div className="bg-amber-50/90 px-3.5 py-3 border-b border-amber-200 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start sm:items-center gap-2.5">
          <div className="mt-0.5 sm:mt-0 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
            <BellRing className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                Thông báo biến động Bếp B1
              </h2>
              <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                Thực nấu: {totalCookMeals} suất
              </span>
              {unackedCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                  {unackedCount} mới chưa xác nhận
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Ngày {planDate || 'hôm nay'} · {selectedSession === 'ALL' ? 'Đủ 6 khung bữa' : `Khung ${selectedSession}`} · Ưu tiên chữ lớn, dễ đọc trên điện thoại
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          {typeof onSyncNow === 'function' && (
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncing}
              className="rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 px-3 py-2 text-xs font-bold text-white shadow-sm transition"
            >
              {syncing ? 'Đang cập nhật...' : 'Cập nhật ngay'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
          >
            {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            {collapsed ? 'Mở' : 'Thu gọn'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-3 sm:p-4">
          {todayAlerts.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 text-xs sm:text-sm font-semibold text-emerald-900 flex items-center gap-2.5">
              <Utensils className="h-5 w-5 text-emerald-700 shrink-0" />
              <span>
                Chưa có tin nhắn hủy hay bổ sung mới. Bếp nấu đúng theo bảng tổng hợp y lệnh hiện tại.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {todayAlerts.map((item, idx) => {
                const rowKey = item.id || `alert-${idx}`;
                const qty = Number(item.quantity) || 0;
                const isCancel = qty < 0;
                const isIncrease = qty > 0;
                const isAcked = ackedIds.includes(rowKey);
                const timeStr = formatTimeShort(item.created_at);

                return (
                  <div
                    key={rowKey}
                    className={`rounded-xl border-2 p-3 transition ${
                      isAcked
                        ? 'border-slate-200 bg-slate-50/70 opacity-75'
                        : isCancel
                          ? 'border-rose-300 bg-rose-50/60'
                          : isIncrease
                            ? 'border-emerald-300 bg-emerald-50/60'
                            : 'border-amber-200 bg-amber-50/40'
                    }`}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black ${
                              isCancel
                                ? 'bg-rose-600 text-white'
                                : isIncrease
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-amber-600 text-white'
                            }`}
                          >
                            {isCancel ? (
                              <ArrowDownCircle className="h-3.5 w-3.5" />
                            ) : isIncrease ? (
                              <ArrowUpCircle className="h-3.5 w-3.5" />
                            ) : null}
                            {qty > 0 ? `BỔ SUNG +${qty} SUẤT` : qty < 0 ? `HỦY ${qty} SUẤT` : 'ĐỔI CHẾ ĐỘ'}
                          </span>

                          <span className="text-sm font-black text-slate-900">
                            {item.department_name || 'Khoa lâm sàng'}
                          </span>

                          {timeStr && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-mono font-bold text-slate-600">
                              <Clock className="h-3 w-3 text-slate-400" /> {timeStr}
                            </span>
                          )}
                        </div>

                        <div className="text-xs sm:text-sm font-bold text-sky-900">
                          {item.meal_type || 'Khung bữa'}
                        </div>

                        {item.reason && (
                          <div className="text-xs text-slate-700 leading-relaxed break-words">
                            {item.reason}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end shrink-0 pt-1 sm:pt-0">
                        <button
                          type="button"
                          onClick={() => toggleAck(rowKey)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                            isAcked
                              ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                              : 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {isAcked ? 'Đã xác nhận' : 'Bếp đã nắm'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
