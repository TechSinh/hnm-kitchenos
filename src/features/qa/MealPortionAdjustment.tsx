import React, { useState, useEffect, useMemo } from 'react';
import {
  ChefHat,
  RefreshCw,
  Trash2,
  Calendar,
  Filter,
  TrendingDown,
  TrendingUp,
  Layers,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { HOSPITAL_DEPARTMENTS } from '../clinical-meals/hospitalDietCatalog.mjs';
import ThreePartySwapAlertBridge from '../kitchen/ThreePartySwapAlertBridge';
import { confirmAction } from '../../components/ui/ConfirmDialog';

interface MealAdjustmentRow {
  id: string;
  adjustment_date: string;
  department_name: string;
  meal_type: string;
  quantity: number;
  reason?: string | null;
  created_at?: string | null;
}

interface TherapeuticOrderRow {
  id: string;
  order_date: string;
  department?: string | null;
  patient_name?: string | null;
  quantity?: number | null;
  meal_session?: string | null;
  hospital_diet_code?: string | null;
}

export default function MealPortionAdjustment() {
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [adjustments, setAdjustments] = useState<MealAdjustmentRow[]>([]);
  const [liveOrders, setLiveOrders] = useState<TherapeuticOrderRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [syncingOrders, setSyncingOrders] = useState<boolean>(false);

  // Bộ lọc trực quan cho QC & Dinh dưỡng
  const [filterDept, setFilterDept] = useState<string>('ALL');
  const [filterDirection, setFilterDirection] = useState<'ALL' | 'DECREASE' | 'INCREASE'>('ALL');
  const [searchText, setSearchText] = useState<string>('');

  const fetchDayData = async (isSyncAction = false) => {
    if (isSyncAction) setSyncingOrders(true);
    else setLoading(true);

    try {
      const [adjRes, ordRes] = await Promise.all([
        supabase
          .from('hnm_meal_adjustments')
          .select('*')
          .eq('adjustment_date', selectedDate)
          .order('created_at', { ascending: false }),
        supabase
          .from('hnm_therapeutic_orders')
          .select('id, order_date, department, patient_name, quantity, meal_session, hospital_diet_code')
          .eq('order_date', selectedDate),
      ]);

      if (adjRes.error) throw adjRes.error;
      if (ordRes.error) throw ordRes.error;

      const currentAdjustments = (adjRes.data || []) as MealAdjustmentRow[];
      const currentOrders = (ordRes.data || []) as TherapeuticOrderRow[];

      setLiveOrders(currentOrders);

      // Đối chiếu tự động với bảng y lệnh: nếu bệnh nhân/y lệnh đã bị xóa khỏi `hnm_therapeutic_orders`
      // thì tự động giảm bớt số lượng điều chỉnh tương ứng trên các dòng khớp (nếu người dùng bấm Đồng bộ)
      if (isSyncAction && currentAdjustments.length > 0) {
        const activeNamesNormalized = new Set(
          currentOrders.map((o) =>
            String(o.patient_name || '')
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase()
              .trim()
          ).filter(Boolean)
        );

        let adjustedCount = 0;
        for (const item of currentAdjustments) {
          const reasonStr = String(item.reason || '');
          const bnMatch = reasonStr.match(/BN:\s*([^·\n]+)/i);
          if (bnMatch) {
            const bnNorm = bnMatch[1]
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLowerCase()
              .trim();
            // Nếu bệnh nhân này đã bị xóa khỏi y lệnh ngày hôm đó và dòng biến động đang có |quantity| > 1
            if (bnNorm && !activeNamesNormalized.has(bnNorm) && Math.abs(Number(item.quantity) || 0) > 1) {
              const currentQ = Number(item.quantity) || 0;
              const reducedQ = currentQ < 0 ? Math.min(0, currentQ + 1) : Math.max(0, currentQ - 1);
              if (reducedQ !== currentQ) {
                const { error: adjustErr } = await supabase
                  .from('hnm_meal_adjustments')
                  .update({
                    quantity: reducedQ,
                    reason: `[ĐÃ ĐỒNG BỘ Y LỆNH] ${reasonStr}`,
                  })
                  .eq('id', item.id);
                if (adjustErr) throw adjustErr;
                adjustedCount += 1;
              }
            }
          }
        }

        const { data: refreshedAdj } = await supabase
          .from('hnm_meal_adjustments')
          .select('*')
          .eq('adjustment_date', selectedDate)
          .order('created_at', { ascending: false });

        setAdjustments((refreshedAdj || []) as MealAdjustmentRow[]);
        if (adjustedCount > 0) {
          toast.success(`Đã đồng bộ & giảm ${adjustedCount} dòng biến động theo y lệnh hiện tại!`);
        } else {
          toast.success('Đã đồng bộ số liệu với bảng Y lệnh bệnh lý.');
        }
      } else {
        setAdjustments(currentAdjustments);
      }
    } catch (err: any) {
      toast.error('Lỗi tải dữ liệu điều chỉnh: ' + (err?.message || 'Không xác định'));
    } finally {
      setLoading(false);
      setSyncingOrders(false);
    }
  };

  useEffect(() => {
    fetchDayData(false);

    // Lắng nghe realtime khi có thay đổi trên `hnm_therapeutic_orders` hoặc `hnm_meal_adjustments`
    const ordersChannel = supabase
      .channel(`adj-orders-sync-${selectedDate}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' },
        () => {
          fetchDayData(true);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_meal_adjustments' },
        () => {
          fetchDayData(false);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ordersChannel);
    };
  }, [selectedDate]);

  // Tổng suất y lệnh hiện tại trên bảng `hnm_therapeutic_orders` theo ngày
  const totalOrderMealsInDay = useMemo(() => {
    return liveOrders.reduce((sum, o) => sum + (Number(o.quantity) || 0), 0);
  }, [liveOrders]);

  // Thống kê KPI tổng hợp trong ngày (không trừ lần 2 đối với các dòng đã trừ trực tiếp vào bảng Y lệnh)
  const kpiStats = useMemo(() => {
    let decreaseQty = 0;
    let increaseQty = 0;
    let netDelta = 0;
    let unappliedDelta = 0;

    adjustments.forEach((item) => {
      const q = Number(item.quantity) || 0;
      const alreadyAppliedToOrders =
        String(item.reason || '').includes('[ĐÃ TRỪ Y LỆNH]') ||
        String(item.reason || '').includes('[ĐÃ ĐỒNG BỘ Y LỆNH]') ||
        q < 0;
      netDelta += q;
      if (q < 0) decreaseQty += Math.abs(q);
      if (q > 0) increaseQty += q;
      if (!alreadyAppliedToOrders) {
        unappliedDelta += q;
      }
    });

    const effectiveOrdersMeals = totalOrderMealsInDay + unappliedDelta;
    return {
      totalRows: adjustments.length,
      decreaseQty,
      increaseQty,
      netDelta,
      effectiveOrdersMeals,
    };
  }, [adjustments, totalOrderMealsInDay]);

  // Danh sách đã lọc theo Khoa, Chiều biến động & Từ khóa
  const visibleAdjustments = useMemo(() => {
    const kw = searchText.trim().toLowerCase();
    return adjustments.filter((item) => {
      const matchDept = filterDept === 'ALL' || item.department_name === filterDept;
      const q = Number(item.quantity) || 0;
      const matchDir =
        filterDirection === 'ALL' ||
        (filterDirection === 'DECREASE' && q < 0) ||
        (filterDirection === 'INCREASE' && q > 0);
      const matchKw =
        !kw ||
        String(item.department_name || '').toLowerCase().includes(kw) ||
        String(item.meal_type || '').toLowerCase().includes(kw) ||
        String(item.reason || '').toLowerCase().includes(kw);
      return matchDept && matchDir && matchKw;
    });
  }, [adjustments, filterDept, filterDirection, searchText]);

  const formatCreatedTime = (isoStr?: string | null) => {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const handleDeleteSingleAdjustment = async (id: string) => {
    if (!(await confirmAction('Bạn có chắc muốn xóa phiếu điều chỉnh này không?'))) return;
    try {
      const { error } = await supabase.from('hnm_meal_adjustments').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa phiếu điều chỉnh!');
      await fetchDayData(false);
    } catch (err: any) {
      toast.error('Lỗi xóa: ' + (err?.message || 'Không xác định'));
    }
  };

  const handleClearAllAdjustments = async () => {
    if (!(await confirmAction('Xóa toàn bộ lịch sử biến động trong ngày để đưa số liệu về mức gốc y lệnh?'))) return;
    try {
      const { error } = await supabase.from('hnm_meal_adjustments').delete().eq('adjustment_date', selectedDate);
      if (error) throw error;
      toast.success('Đã làm sạch toàn bộ biến động trong ngày!');
      await fetchDayData(false);
    } catch (err: any) {
      toast.error('Lỗi: ' + (err?.message || 'Không xác định'));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-sky-50/40 p-4 md:p-6 font-sans">
      {/* HEADER NÂNG CẤP */}
      <div className="mb-6 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-bold text-sky-800">
              <Sparkles className="w-3.5 h-3.5 text-sky-600" /> Đối soát & Lịch sử Biến động · Bệnh viện Bạch Mai CS2
            </div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900">
              <ChefHat className="h-7 w-7 text-sky-600" /> Điều chỉnh Suất ăn (Đối soát Y lệnh)
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Lệnh mới nhập/bóc tách tại mục <strong>Thêm Y lệnh</strong> · Trang này tập trung đối soát biến động & đồng bộ khi xóa y lệnh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 shadow-inner">
              <Calendar size={16} className="text-sky-600" />
              <input aria-label="Chọn ngày"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="font-bold text-slate-800 text-sm outline-none bg-transparent"
              />
            </div>

            <button
              type="button"
              onClick={() => fetchDayData(true)}
              disabled={loading || syncingOrders}
              className="max-md:min-h-11 flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading || syncingOrders ? 'animate-spin' : ''} />
              {syncingOrders ? 'Đang đồng bộ...' : 'Đồng bộ với Y lệnh'}
            </button>

            <button
              type="button"
              onClick={() => fetchDayData(false)}
              disabled={loading}
              className="max-md:min-h-11 flex items-center gap-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 shadow-sm transition disabled:opacity-50"
              title="Tải lại dữ liệu"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Làm mới
            </button>
          </div>
        </div>
      </div>

      {/* DẢI 4 THẺ KPI ĐỐI SOÁT HIỆN ĐẠI */}
      <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm hover:border-sky-200 transition">
          <div className="flex items-center justify-between text-xs font-extrabold text-slate-500 uppercase tracking-wide">
            <span>Phiếu biến động</span>
            <span className="p-1.5 rounded-lg bg-sky-50 text-sky-600">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-slate-900">{kpiStats.totalRows}</span>
            <span className="text-xs font-semibold text-slate-500">mục trong ngày</span>
          </div>
        </div>

        <div className="rounded-2xl border border-rose-200/90 bg-gradient-to-b from-rose-50/70 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold text-rose-700 uppercase tracking-wide">
            <span>Tổng suất báo hủy</span>
            <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-rose-700">-{kpiStats.decreaseQty}</span>
            <span className="text-xs font-bold text-rose-600">suất giảm</span>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-b from-emerald-50/70 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold text-emerald-700 uppercase tracking-wide">
            <span>Tổng suất bổ sung</span>
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-emerald-700">+{kpiStats.increaseQty}</span>
            <span className="text-xs font-bold text-emerald-600">suất tăng</span>
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-200/90 bg-gradient-to-b from-indigo-50/70 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold text-indigo-800 uppercase tracking-wide">
            <span>Đối chiếu Y lệnh</span>
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-800">
              Y lệnh: {totalOrderMealsInDay}
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-black text-indigo-950">{kpiStats.effectiveOrdersMeals}</span>
            <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-indigo-700">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {kpiStats.netDelta >= 0 ? `+${kpiStats.netDelta}` : kpiStats.netDelta} ròng
            </span>
          </div>
        </div>
      </div>

      {/* LUỒNG ĐỔI MÓN / ĐỔI NGUYÊN LIỆU & CẢNH BÁO NỐI THÔNG 3 BÊN */}
      <div className="mb-6">
        <ThreePartySwapAlertBridge
          selectedDate={selectedDate}
          defaultDept={filterDept}
          mode="QA_MANAGER"
          onDataChanged={() => fetchDayData(false)}
        />
      </div>

      {/* DANH SÁCH BIẾN ĐỘNG ĐÃ GHI NHẬN TRONG NGÀY */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold text-slate-900 text-base">
                Lịch sử biến động suất ăn ({selectedDate})
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-3 h-3" /> Đồng bộ realtime Y lệnh
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Khi y lệnh bên danh sách chính bị xóa, hệ thống tự động đối soát & giảm số lượng điều chỉnh tương ứng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm tên BN, mã suất, nội dung..."
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-sky-500 w-48"
            />

            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select aria-label="Chọn giá trị lọc"
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 outline-none"
              >
                <option value="ALL">Tất cả khoa ({adjustments.length})</option>
                {HOSPITAL_DEPARTMENTS.map((d) => (
                  <option key={d.hisCode} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex rounded-xl border border-slate-200 overflow-hidden text-xs font-bold">
              <button
                type="button"
                onClick={() => setFilterDirection('ALL')}
                className={`max-md:min-h-11 px-3 py-1.5 transition ${
                  filterDirection === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setFilterDirection('DECREASE')}
                className={`max-md:min-h-11 px-3 py-1.5 border-l transition ${
                  filterDirection === 'DECREASE'
                    ? 'bg-rose-600 text-white'
                    : 'bg-white text-rose-700 hover:bg-rose-50'
                }`}
              >
                Báo hủy (-)
              </button>
              <button
                type="button"
                onClick={() => setFilterDirection('INCREASE')}
                className={`max-md:min-h-11 px-3 py-1.5 border-l transition ${
                  filterDirection === 'INCREASE'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                Bổ sung (+)
              </button>
            </div>

            {adjustments.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllAdjustments}
                className="max-md:min-h-11 flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-1.5 rounded-xl text-xs font-bold border border-rose-200 transition"
              >
                <Trash2 size={14} /> Xóa toàn bộ ngày
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100/90 text-xs font-extrabold text-slate-600 uppercase tracking-wider">
              <tr>
                <th className="p-3 w-12 text-center">STT</th>
                <th className="p-3">Khoa lâm sàng</th>
                <th className="p-3">Khung giờ / Mã chế độ</th>
                <th className="p-3 text-center w-28">Biến động</th>
                <th className="p-3">Nội dung ghi nhận</th>
                <th className="p-3 text-right w-20">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleAdjustments.map((item, idx) => {
                const q = Number(item.quantity) || 0;
                const timeStr = formatCreatedTime(item.created_at);
                return (
                  <tr key={item.id} className="hover:bg-sky-50/30 transition-colors align-top">
                    <td className="p-3 text-center font-bold text-slate-400">{idx + 1}</td>
                    <td className="p-3 font-bold text-slate-800">
                      <div>{item.department_name}</div>
                      {timeStr && (
                        <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                          <Clock className="w-3 h-3" /> {timeStr}
                        </div>
                      )}
                    </td>
                    <td className="p-3 font-semibold text-sky-800">{item.meal_type}</td>
                    <td className="p-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg font-black text-xs whitespace-nowrap ${
                          q < 0
                            ? 'bg-rose-100 text-rose-700 border border-rose-200'
                            : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {q > 0 ? `+${q}` : q} suất
                      </span>
                    </td>
                    <td className="p-3 text-xs text-slate-700 whitespace-normal break-words min-w-[260px] leading-relaxed">
                      {item.reason}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteSingleAdjustment(item.id)}
                        className="max-md:min-h-11 max-md:min-w-11 text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 transition"
                        title="Xóa dòng biến động này"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {visibleAdjustments.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400 text-xs sm:text-sm">
                    {adjustments.length === 0 ? (
                      <div className="inline-flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-slate-400" />
                        <span>
                          Chưa có biến động nào được ghi nhận cho ngày <strong>{selectedDate}</strong>.
                        </span>
                      </div>
                    ) : (
                      'Không có biến động nào khớp với bộ lọc hiện tại.'
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
