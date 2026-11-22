import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChefHat, RefreshCw, Calendar, CheckCircle2, ArrowRight,
  Lock, ShieldCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import {
  CLINICAL_MEAL_SESSIONS,
  DIET_PATHOLOGY_GROUPS,
  parseHospitalDietCode,
} from '../clinical-meals/hospitalDietCatalog.mjs';
import ThreePartySwapAlertBridge from './ThreePartySwapAlertBridge';

const KITCHEN_CODE_KEY = 'hnm.clinical_kitchen_mobile.staff_code';

const SLOT_SHORT = {
  SESSION_01: '06h Sáng',
  SESSION_02: '09h Phụ',
  SESSION_03: '11h Trưa',
  SESSION_04: '15h Phụ',
  SESSION_05: '17h Chiều',
  SESSION_06: '21h Tối',
};

const STAGE_NEXT = {
  PENDING: { next: 'PREPARING', label: 'Bắt đầu nấu', cls: 'bg-amber-500 hover:bg-amber-600 text-slate-950' },
  PREPARING: { next: 'PACKAGED', label: 'Đã đóng khay', cls: 'bg-sky-600 hover:bg-sky-700 text-white' },
  PACKAGED: { next: null, label: 'Chờ giao nhận', cls: 'bg-emerald-100 text-emerald-900' },
  DELIVERED: { next: null, label: 'Đã bàn giao', cls: 'bg-emerald-600 text-white' },
};

const detectNearestSession = () => {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const points = [
    { code: 'SESSION_01', target: 6 * 60 },
    { code: 'SESSION_02', target: 9 * 60 },
    { code: 'SESSION_03', target: 11 * 60 + 30 },
    { code: 'SESSION_04', target: 15 * 60 },
    { code: 'SESSION_05', target: 17 * 60 + 30 },
    { code: 'SESSION_06', target: 21 * 60 },
  ];
  let best = 'ALL';
  let bestDiff = 90;
  for (const p of points) {
    const d = Math.abs(mins - p.target);
    if (d <= bestDiff) {
      bestDiff = d;
      best = p.code;
    }
  }
  return best;
};

export default function ClinicalKitchenMobileStandalone() {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedSession, setSelectedSession] = useState(() => detectNearestSession());
  const [orders, setOrders] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState('');

  const [staffCode, setStaffCode] = useState(() => {
    try {
      return String(sessionStorage.getItem(KITCHEN_CODE_KEY) || '').trim().toUpperCase();
    } catch {
      return '';
    }
  });
  const [codeInput, setCodeInput] = useState('');
  const [showCodeModal, setShowCodeModal] = useState(false);

  const fetchKitchenData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [ordRes, batchRes] = await Promise.all([
        supabase
          .from('hnm_therapeutic_orders')
          .select('id, order_date, department, patient_name, room_bed, quantity, status, meal_session, hospital_diet_code, diet_code, notes')
          .eq('order_date', selectedDate),
        supabase
          .from('production_batches')
          .select('batch_id, dish_name, status, target_qty, therapeutic_recipe_id')
          .eq('batch_date', selectedDate),
      ]);
      if (ordRes.error) throw ordRes.error;
      if (batchRes.error) throw batchRes.error;
      setOrders((ordRes.data || []).filter((o) => !['Cancelled', 'CANCELLED'].includes(o.status)));
      setBatches(batchRes.data || []);
    } catch (err) {
      toast.error('Lỗi tải danh sách nấu Bệnh lý: ' + (err?.message || 'Không xác định'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchKitchenData(false);
    const ch = supabase
      .channel(`clinical-kitchen-mobile-${selectedDate}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, () => fetchKitchenData(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'production_batches' }, () => fetchKitchenData(true))
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [selectedDate, fetchKitchenData]);

  const groupedDietCards = useMemo(() => {
    const filtered = orders.filter((o) => selectedSession === 'ALL' || o.meal_session === selectedSession);
    const map = {};

    filtered.forEach((o) => {
      const meta = parseHospitalDietCode(o.hospital_diet_code || o.diet_code || 'BT01');
      const baseCode = meta.baseCode || 'BT01';
      const grp = DIET_PATHOLOGY_GROUPS[meta.groupCode] || DIET_PATHOLOGY_GROUPS.BT;
      const key = `${baseCode}__${o.meal_session || 'SESSION_03'}`;

      if (!map[key]) {
        map[key] = {
          key,
          baseCode,
          groupName: grp?.name || meta.groupName || 'Chế độ bệnh lý',
          station: grp?.defaultStation || meta.station || 'Tổ Bếp Bệnh lý',
          sessionCode: o.meal_session || 'SESSION_03',
          sessionLabel: SLOT_SHORT[o.meal_session] || o.meal_session || 'Khung giờ',
          totalMeals: 0,
          orderIds: [],
          depts: new Set(),
          status: 'PENDING',
        };
      }

      const qty = Number(o.quantity) || 1;
      map[key].totalMeals += qty;
      if (o.id) map[key].orderIds.push(o.id);
      if (o.department) map[key].depts.add(String(o.department).replace(' (CSNB)', ''));

      const st = String(o.status || 'Pending').toUpperCase();
      if (st === 'DELIVERED') map[key].status = 'DELIVERED';
      else if (st === 'PACKAGED' && map[key].status !== 'DELIVERED') map[key].status = 'PACKAGED';
      else if ((st === 'PREPARING' || st === 'PROCESSING') && !['DELIVERED', 'PACKAGED'].includes(map[key].status)) {
        map[key].status = 'PREPARING';
      }
    });

    return Object.values(map).sort((a, b) => a.baseCode.localeCompare(b.baseCode, 'vi'));
  }, [orders, selectedSession]);

  const totalMealsCount = useMemo(
    () => groupedDietCards.reduce((sum, c) => sum + c.totalMeals, 0),
    [groupedDietCards]
  );

  const handleSaveStaffCode = (e) => {
    e.preventDefault();
    const cleaned = String(codeInput || '').trim().toUpperCase();
    if (!cleaned) {
      toast.warning('Vui lòng nhập mã ca / mã nhân viên bếp.');
      return;
    }
    setStaffCode(cleaned);
    try {
      sessionStorage.setItem(KITCHEN_CODE_KEY, cleaned);
    } catch {
      // ignore
    }
    setShowCodeModal(false);
    setCodeInput('');
    toast.success(`Đã gắn mã ca bếp: ${cleaned}`);
  };

  const handleAdvanceStage = async (card) => {
    const nextMeta = STAGE_NEXT[card.status];
    if (!nextMeta?.next || !card.orderIds.length) return;
    if (!staffCode) {
      setShowCodeModal(true);
      toast.info('Nhập mã ca / mã bếp trước khi xác nhận tiến độ.');
      return;
    }

    const dbStatus = nextMeta.next === 'PREPARING' ? 'Processing' : 'PACKAGED';
    setBusyKey(card.key);
    try {
      const { error } = await supabase
        .from('hnm_therapeutic_orders')
        .update({ status: dbStatus })
        .in('id', card.orderIds);
      if (error) throw error;
      toast.success(`Đã cập nhật ${card.baseCode} (${card.sessionLabel}) → ${nextMeta.label} [${staffCode}]`);
      await fetchKitchenData(true);
    } catch (err) {
      toast.error('Lỗi cập nhật tiến độ bếp: ' + (err?.message || 'Không xác định'));
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="min-h-dvh bg-slate-100 pb-16 font-sans">
      <header className="sticky top-0 z-30 bg-slate-900 text-white px-3.5 py-3 shadow-md space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <ChefHat className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black truncate">
                Tổ Bếp Bệnh Lý · Chế Biến Theo Khung Giờ
              </h1>
              <p className="text-[11px] text-slate-300 truncate">
                Không cần đăng nhập · Tổng chế độ: <strong>{totalMealsCount} suất</strong> · {batches.length} mẻ trong ngày
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchKitchenData(false)}
            disabled={loading}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700"
            aria-label="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-2.5 py-1.5 text-xs border border-slate-700">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-bold text-white outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowCodeModal(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-extrabold border ${
              staffCode
                ? 'bg-emerald-950 border-emerald-700 text-emerald-300'
                : 'bg-amber-950 border-amber-500 text-amber-300'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            {staffCode ? `Ca/NV Bếp: ${staffCode}` : 'Gắn mã ca/NV bếp'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedSession('ALL')}
            className={`min-h-[36px] rounded-xl px-3 py-1 text-xs font-extrabold whitespace-nowrap ${
              selectedSession === 'ALL' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 border border-slate-700'
            }`}
          >
            Tất cả khung
          </button>
          {CLINICAL_MEAL_SESSIONS.map((s) => (
            <button
              key={s.sessionCode}
              type="button"
              onClick={() => setSelectedSession(s.sessionCode)}
              className={`min-h-[36px] rounded-xl px-3 py-1 text-xs font-extrabold whitespace-nowrap ${
                selectedSession === s.sessionCode ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200 border border-slate-700'
              }`}
            >
              {SLOT_SHORT[s.sessionCode] || s.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-3 sm:p-4 space-y-4">
        <ThreePartySwapAlertBridge
          selectedDate={selectedDate}
          defaultSession={selectedSession}
          mode="KITCHEN_MOBILE"
          actorLabel={staffCode ? `Bếp BL (${staffCode})` : 'Tổ Bếp Bệnh lý'}
          onDataChanged={() => fetchKitchenData(true)}
        />

        <div className="space-y-2.5">
          {groupedDietCards.map((card) => {
            const stMeta = STAGE_NEXT[card.status] || STAGE_NEXT.PENDING;
            return (
              <div
                key={card.key}
                className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-slate-900 text-amber-300 px-2.5 py-0.5 font-mono text-xs font-black">
                      {card.baseCode}
                    </span>
                    <span className="rounded-lg bg-sky-50 border border-sky-200 text-sky-900 px-2 py-0.5 text-[11px] font-bold">
                      {card.sessionLabel}
                    </span>
                    <span className="text-xs font-black text-slate-900 truncate">
                      {card.groupName}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>{card.station}</strong> · Khoa: {Array.from(card.depts).slice(0, 4).join(', ')}
                    {card.depts.size > 4 ? ` +${card.depts.size - 4}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <div className="text-base font-black text-slate-900">{card.totalMeals} suất</div>
                    <div className="text-[10px] font-bold text-slate-500">
                      {card.status === 'DELIVERED'
                        ? 'Đã bàn giao'
                        : card.status === 'PACKAGED'
                          ? 'Đã đóng khay'
                          : card.status === 'PREPARING'
                            ? 'Đang nấu'
                            : 'Chờ sơ chế'}
                    </div>
                  </div>

                  {stMeta.next ? (
                    <button
                      type="button"
                      disabled={busyKey === card.key}
                      onClick={() => handleAdvanceStage(card)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1 shadow-xs transition ${stMeta.cls}`}
                    >
                      <span>{busyKey === card.key ? '...' : stMeta.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <span className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1 ${stMeta.cls}`}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {stMeta.label}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {groupedDietCards.length === 0 && !loading && (
            <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-xs text-slate-500">
              Chưa có chế độ bệnh lý nào cho ngày <strong>{selectedDate}</strong> hoặc khung giờ đang chọn.
            </div>
          )}
        </div>
      </main>

      {showCodeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveStaffCode}
            className="w-full max-w-sm rounded-2xl bg-white border-2 border-amber-400 p-5 shadow-xl space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              <h2 className="text-sm font-black text-slate-900">Mã ca / nhân viên Tổ Bếp Bệnh lý</h2>
            </div>
            <p className="text-xs text-slate-600">
              Nhập mã ca hoặc tên/mã bếp (VD: <code>BEP_BL01</code>) để ghi nhận người xác nhận trên điện thoại.
            </p>
            <input
              type="text"
              autoFocus
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="VD: BEP_BL01..."
              className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-sm font-mono font-black uppercase text-slate-900"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                className="flex-1 min-h-[40px] rounded-xl bg-slate-100 text-xs font-bold text-slate-700"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 text-xs font-black text-white"
              >
                Xác nhận mã
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}