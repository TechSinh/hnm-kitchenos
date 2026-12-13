import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Clock,
  ArrowDownCircle,
  ArrowUpCircle,
  Utensils,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const formatTimeShort = (isoOrStr) => {
  if (!isoOrStr) return '';
  const d = new Date(isoOrStr);
  if (!isNaN(d.getTime())) {
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  const m = String(isoOrStr).match(/(\d{1,2}:\d{2})/);
  return m ? m[1] : String(isoOrStr).slice(0, 5);
};

const getAlertKey = (item, idx) =>
  item.id ||
  `${item.adjustment_date || ''}__${item.department_name || ''}__${item.meal_type || ''}__${item.quantity || 0}__${item.created_at || idx}`;

export default function B1KitchenMobileAlerts({
  adjustments = [],
  planDate = '',
  selectedSession = 'ALL',
  totalCookMeals = 0,
  onSyncNow,
  syncing = false,
}) {
  const [ackedIds, setAckedIds] = useState([]);
  const [collapsed, setCollapsed] = useState(() => (Array.isArray(adjustments) ? adjustments.length >= 4 : false));
  const [dirFilter, setDirFilter] = useState('ALL'); // 'ALL' | 'CANCEL' | 'ADD'

  const todayAlerts = useMemo(() => {
    const list = Array.isArray(adjustments) ? adjustments : [];
    const filtered = list.filter((a) => {
      if (planDate && a.adjustment_date && a.adjustment_date !== planDate) return false;
      if (selectedSession && selectedSession !== 'ALL') {
        const hay = `${a.meal_type || ''} ${a.reason || ''}`.toUpperCase();
        const sessUpper = String(selectedSession).toUpperCase();
        if (sessUpper.includes('01') || sessUpper.includes('SANG')) {
          if (!hay.includes('SÁNG') && !hay.includes('06H') && !hay.includes('06:00')) return false;
        } else if (sessUpper.includes('02') || sessUpper.includes('PHU_SANG')) {
          if (!hay.includes('PHỤ SÁNG') && !hay.includes('09H') && !hay.includes('09:00')) return false;
        } else if (sessUpper.includes('03') || sessUpper.includes('TRUA')) {
          if (!hay.includes('TRƯA') && !hay.includes('11H') && !hay.includes('12H')) return false;
        } else if (sessUpper.includes('04') || sessUpper.includes('PHU_CHIEU')) {
          if (!hay.includes('PHỤ CHIỀU') && !hay.includes('15H') && !hay.includes('15:00')) return false;
        } else if (sessUpper.includes('05') || sessUpper.includes('CHIEU') || sessUpper.includes('TOI')) {
          if (!hay.includes('CHIỀU') && !hay.includes('TỐI') && !hay.includes('17H') && !hay.includes('18H')) return false;
        } else if (sessUpper.includes('06') || sessUpper.includes('PHU_TOI')) {
          if (!hay.includes('PHỤ TỐI') && !hay.includes('21H') && !hay.includes('21:00')) return false;
        }
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const ta = new Date(a.created_at || 0).getTime() || 0;
      const tb = new Date(b.created_at || 0).getTime() || 0;
      return tb - ta;
    });
  }, [adjustments, planDate, selectedSession]);

  const summaryCounts = useMemo(() => {
    let cancelMeals = 0;
    let addMeals = 0;
    let unacked = 0;

    todayAlerts.forEach((item, idx) => {
      const key = getAlertKey(item, idx);
      if (!ackedIds.includes(key)) unacked += 1;
      const q = Number(item.quantity) || 0;
      if (q < 0) cancelMeals += Math.abs(q);
      if (q > 0) addMeals += q;
    });

    return { cancelMeals, addMeals, unacked };
  }, [todayAlerts, ackedIds]);

  const visibleAlerts = useMemo(() => {
    return todayAlerts.filter((item) => {
      const q = Number(item.quantity) || 0;
      if (dirFilter === 'CANCEL' && q >= 0) return false;
      if (dirFilter === 'ADD' && q <= 0) return false;
      return true;
    });
  }, [todayAlerts, dirFilter]);

  const toggleAck = (key) => {
    setAckedIds((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  };

  const handleAckAllVisible = () => {
    const keys = visibleAlerts.map((item, idx) => getAlertKey(item, idx));
    setAckedIds((prev) => Array.from(new Set([...prev, ...keys])));
  };

  return (
    <section
      aria-label="Thông báo biến động suất ăn cho Bếp B1"
      className="mb-4 rounded-2xl border-2 border-amber-300 bg-white shadow-sm overflow-hidden"
    >
      {/* Thanh tóm tắt đầu bảng tối ưu cho màn hình điện thoại */}
      <div className="bg-amber-50/90 px-3.5 py-3 border-b border-amber-200 flex flex-col gap-2.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-2.5">
            <div className="mt-0.5 sm:mt-0 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
              <BellRing className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-black text-slate-900">
                  Biến động Bếp B1 ({todayAlerts.length})
                </h2>
                <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                  Thực nấu: {totalCookMeals} suất
                </span>
                {summaryCounts.cancelMeals > 0 && (
                  <span className="inline-flex items-center rounded-full bg-rose-100 border border-rose-200 px-2 py-0.5 text-xs font-black text-rose-800">
                    Hủy -{summaryCounts.cancelMeals}
                  </span>
                )}
                {summaryCounts.addMeals > 0 && (
                  <span className="inline-flex items-center rounded-full bg-emerald-100 border border-emerald-200 px-2 py-0.5 text-xs font-black text-emerald-800">
                    Thêm +{summaryCounts.addMeals}
                  </span>
                )}
                {summaryCounts.unacked > 0 && (
                  <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-black text-white">
                    {summaryCounts.unacked} chưa nắm
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Ngày {planDate || 'hôm nay'} · {selectedSession === 'ALL' ? 'Đủ 6 khung bữa' : `Khung ${selectedSession}`}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            {typeof onSyncNow === 'function' && (
              <button
                type="button"
                onClick={onSyncNow}
                disabled={syncing}
                className="max-md:min-h-11 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 px-3 py-2 text-xs font-bold text-white shadow-sm transition"
              >
                {syncing ? 'Đang cập nhật...' : 'Cập nhật ngay'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="max-md:min-h-11 inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
            >
              {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              {collapsed ? `Mở (${visibleAlerts.length})` : 'Thu gọn'}
            </button>
          </div>
        </div>

        {!collapsed && todayAlerts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-amber-200/80">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                ['ALL', `Tất cả (${todayAlerts.length})`],
                ['CANCEL', 'Chỉ báo HỦY (-)'],
                ['ADD', 'Chỉ báo THÊM (+)'],
              ].map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setDirFilter(val)}
                  className={`max-md:min-h-11 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    dirFilter === val
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {summaryCounts.unacked > 0 && (
              <button
                type="button"
                onClick={handleAckAllVisible}
                className="max-md:min-h-11 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1 text-xs font-bold text-white transition"
              >
                Bếp đã nắm tất cả
              </button>
            )}
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="p-3 sm:p-4">
          {visibleAlerts.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 text-xs sm:text-sm font-semibold text-emerald-900 flex items-center gap-2.5">
              <Utensils className="h-5 w-5 text-emerald-700 shrink-0" />
              <span>
                Chưa có tin nhắn hủy hay bổ sung mới theo bộ lọc hiện tại. Bếp nấu đúng theo bảng tổng hợp y lệnh.
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {visibleAlerts.map((item, idx) => {
                const rowKey = getAlertKey(item, idx);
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
                            <span className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-xs font-mono font-bold text-slate-600">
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
                          className={`max-md:min-h-11 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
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