import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import {
  Smartphone,
  Lock,
  LogOut,
  ChefHat,
  Truck,
  ClipboardCheck,
  ShieldCheck,
  Utensils,
  ShoppingCart,
  Scale,
  Crown,
  PackageSearch,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const LeftoverMealsMobileStandalone = lazy(() => import('../qa/LeftoverMealsMobileStandalone'));
const LeftoverMealsTracker = lazy(() => import('../qa/LeftoverMealsTracker'));
const StandaloneWardDeliveryPage = lazy(() => import('../clinical-meals/StandaloneWardDeliveryPage'));
const ClinicalKitchenMobileStandalone = lazy(() => import('../kitchen/ClinicalKitchenMobileStandalone'));
const MealSampleMobileStandalone = lazy(() => import('../qa/MealSampleMobileStandalone'));
const IngredientOrderMobileStandalone = lazy(() =>
  import('../kitchen/IngredientOrderMobileStandalone')
);

// Nhóm 1: Khối Kiểm soát, Kế toán & Tổ Quản lý (Đưa lên đầu & tạo điểm nhấn)
const MANAGEMENT_STATIONS = [
  {
    code: 'DOI_SOAT_THUC_AN_THUA',
    label: 'Kế toán / TQL • Đối soát & Duyệt toàn hệ thống',
    desc: 'Dùng PIN Kế toán hoặc TQL để duyệt phiếu cân & chuyển nhanh cả 6 trạm',
    badge: 'FULL 6 MỤC',
    icon: Crown,
    color: 'bg-amber-500 text-slate-950',
  },
  {
    code: 'DAT_HANG_NVL',
    label: 'Kế toán Kho & Thu mua • Tổng hợp Đặt hàng NVL',
    desc: 'Chốt tổng hợp đặt hàng 8 tổ, kiểm tồn kho, xuất Excel & đồng bộ 2 Drive',
    badge: 'KẾ TOÁN KHO',
    icon: PackageSearch,
    color: 'bg-indigo-600 text-white',
  },
];

// Nhóm 2: Khối Tổ Bếp & Trạm Sản xuất trực tiếp
const OPERATION_STATIONS = [
  {
    code: 'DAT_HANG_NVL',
    label: '1. Tổ bếp đặt hàng Nguyên vật liệu (8 tổ)',
    desc: 'Bếp To, Bếp Phụ, Phở, Bún, Cháo, Chay, Nước gửi phiếu đặt hàng',
    icon: ShoppingCart,
    color: 'bg-teal-600 text-white',
  },
  {
    code: 'TRAM_NU_HANG',
    label: '2. Trạm cân thức ăn thừa (Chị Nụ / Hằng)',
    desc: 'Cân cơm & thức ăn thừa, chụp ảnh mặt cân gửi báo cáo',
    icon: ClipboardCheck,
    color: 'bg-emerald-600 text-white',
  },
  {
    code: 'SUAT_AN_MAU',
    label: '3. Suất ăn mẫu & Định lượng suất cơm',
    desc: 'Chụp ảnh suất mẫu, nhập định lượng gram (3 chặng) & xuất Excel',
    icon: Utensils,
    color: 'bg-purple-600 text-white',
  },
  {
    code: 'BEP_BENH_LY',
    label: '4. Bếp nấu bệnh lý',
    desc: 'Chế biến suất ăn bệnh lý & kiểm soát nhiệt độ CCP',
    icon: ChefHat,
    color: 'bg-orange-600 text-white',
  },
  {
    code: 'TO_GIAO_NHAN',
    label: '5. Tổ giao nhận khoa',
    desc: 'Xác nhận xuất bếp & bàn giao suất ăn tại khoa phòng',
    icon: Truck,
    color: 'bg-blue-600 text-white',
  },
];

const ALL_SWITCHABLE_TABS = [
  { code: 'DOI_SOAT_THUC_AN_THUA', shortLabel: '1. Duyệt thức ăn thừa', module: 'LEFTOVER_APPROVAL', folder: 'Trạm cân & đối soát thức ăn thừa' },
  { code: 'DAT_HANG_NVL', shortLabel: '2. Tổng hợp đặt hàng', module: 'INGREDIENT_ORDER', folder: 'Đặt hàng Nguyên vật liệu các tổ' },
  { code: 'SUAT_AN_MAU', shortLabel: '3. Suất ăn mẫu', module: 'MEAL_SAMPLE', folder: 'Suất ăn mẫu & Định lượng suất cơm' },
  { code: 'BEP_BENH_LY', shortLabel: '4. Bếp bệnh lý', module: 'KITCHEN_DIET', folder: 'Bếp nấu bệnh lý' },
  { code: 'TO_GIAO_NHAN', shortLabel: '5. Giao nhận khoa', module: 'DELIVERY_HANDOVER', folder: 'Tổ giao nhận khoa' },
];

const STORAGE_KEY = 'hnm_kiosk_session_v2';

export default function StationKiosk() {
  const [session, setSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [selectedCardKey, setSelectedCardKey] = useState('MGT_DOI_SOAT_THUC_AN_THUA');
  const [selectedStation, setSelectedStation] = useState('DOI_SOAT_THUC_AN_THUA');
  const [actorName, setActorName] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const handleLockStation = useCallback((notify = true) => {
    sessionStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setPinInput('');
    if (notify) {
      toast.info('Đã khóa trạm làm việc');
    }
  }, []);

  const verifyActiveSession = useCallback(
    async (activeSession) => {
      const current = activeSession || session;
      if (!current?.station_code || !current?.session_token) return;
      try {
        const { data, error } = await supabase.rpc('fn_station_get_tasks', {
          p_station_code: current.station_code,
          p_session_token: current.session_token,
        });

        if (error || !data?.success) {
          throw new Error(data?.error || 'Phiên đã bị thu hồi hoặc hết hạn');
        }
      } catch (err) {
        toast.error(err.message || 'Phiên hết hạn, vui lòng nhập lại mã PIN');
        handleLockStation(false);
      }
    },
    [session, handleLockStation]
  );

  useEffect(() => {
    if (!session) return;
    verifyActiveSession(session);
  }, [session, verifyActiveSession]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loggingIn) return;
    if (!actorName.trim()) {
      toast.warning('Vui lòng nhập tên người trực ca');
      return;
    }
    if (pinInput.trim().length < 4) {
      toast.warning('Vui lòng nhập đủ mã PIN');
      return;
    }

    setLoggingIn(true);
    try {
      const { data, error } = await supabase.rpc('fn_station_login_pin', {
        p_station_code: selectedStation,
        p_pin: pinInput.trim(),
        p_actor_name: actorName.trim(),
      });

      if (error) throw error;
      if (!data?.success) {
        toast.error(data?.error || 'Mã PIN không đúng hoặc trạm đang khóa');
        setPinInput('');
        return;
      }

      const isWarehouseAccountant = selectedCardKey === 'MGT_DAT_HANG_NVL';
      const isFullSupervisor =
        Boolean(data.is_supervisor) || data.station_code === 'DOI_SOAT_THUC_AN_THUA';
      const newSession = {
        station_code: data.station_code,
        station_name: data.station_name,
        drive_folder_name: data.drive_folder_name || data.station_name,
        allowed_module: data.allowed_module,
        is_supervisor: isFullSupervisor,
        supervisor_role:
          data.supervisor_role || (isFullSupervisor ? 'Kế toán / TQL' : isWarehouseAccountant ? 'Kế toán Kho' : ''),
        default_sub_tab: isWarehouseAccountant ? 'PURCHASING_SUMMARY' : null,
        session_token: data.session_token,
        expires_at: data.expires_at,
        actor_name: actorName.trim(),
      };

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));
      setSession(newSession);
      setPinInput('');
      toast.success(
        data.is_supervisor
          ? `Mở khóa toàn quyền (${data.supervisor_role}): ${data.station_name}`
          : `Đã mở khóa: ${data.station_name}`
      );
    } catch (err) {
      toast.error(`Lỗi kết nối: ${err.message}`);
    } finally {
      setLoggingIn(false);
    }
  };

  // Chuyển nhanh giữa 6 trạm dành riêng cho Kế toán / TQL mà không cần nhập lại PIN
  const handleSupervisorSwitchTab = (tab) => {
    if (!session?.is_supervisor) return;
    const updated = {
      ...session,
      station_name: tab.shortLabel,
      drive_folder_name: tab.folder,
      allowed_module: tab.module,
      default_sub_tab: tab.module === 'INGREDIENT_ORDER' ? 'PURCHASING_SUMMARY' : null,
      default_stage: tab.module === 'MEAL_SAMPLE' ? 'STAGE_2_3' : null,
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setSession(updated);
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center p-3.5 sm:p-5">
        <div className="max-w-lg w-full mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-5">
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mx-auto mb-2">
              <ShieldCheck className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-lg font-black tracking-tight">HNM KitchenOS • Trạm Di Động</h1>
            <p className="text-xs text-slate-400">
              Chọn đúng phân hệ làm việc &amp; nhập mã PIN bộ phận
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {/* KHỐI 1: KẾ TOÁN / TQL & KẾ TOÁN KHO (ĐIỂM NHẤN TRÊN ĐẦU) */}
            <div className="rounded-2xl bg-gradient-to-b from-amber-500/15 to-slate-900/80 border border-amber-500/40 p-3 space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5" /> Khối Kế toán &amp; Tổ Quản lý (TQL)
                </span>
                <span className="text-[10px] font-bold text-amber-200/80">Dùng PIN riêng</span>
              </div>

              {MANAGEMENT_STATIONS.map((st) => {
                const Icon = st.icon;
                const cardKey = `MGT_${st.code}`;
                const active = selectedCardKey === cardKey;
                return (
                  <button
                    key={cardKey}
                    type="button"
                    onClick={() => {
                      setSelectedCardKey(cardKey);
                      setSelectedStation(st.code);
                    }}
                    className={`w-full text-left p-3 rounded-xl border-2 transition flex items-center gap-3 ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-white shadow-md shadow-amber-950/30'
                        : 'bg-slate-900/90 border-slate-700/80 text-slate-200 hover:border-amber-500/50'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl ${st.color} shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-black text-xs sm:text-sm">{st.label}</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black">
                          {st.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">{st.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* KHỐI 2: CÁC TỔ BẾP & TRẠM SẢN XUẤT TRỰC TIẾP */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Khối Tổ bếp &amp; Trạm vận hành trực tiếp
              </div>
              <div className="space-y-1.5">
                {OPERATION_STATIONS.map((st) => {
                  const Icon = st.icon;
                  const cardKey = `OP_${st.code}`;
                  const active = selectedCardKey === cardKey;
                  return (
                    <button
                      key={cardKey}
                      type="button"
                      onClick={() => {
                        setSelectedCardKey(cardKey);
                        setSelectedStation(st.code);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition flex items-center gap-3 ${
                        active
                          ? 'bg-blue-600/20 border-blue-500 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className={`p-2 rounded-lg ${st.color} shrink-0`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs sm:text-sm">{st.label}</div>
                        <div className="text-[11px] text-slate-400 truncate">{st.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Họ tên người trực *
                </label>
                <input
                  type="text"
                  required
                  value={actorName}
                  onChange={(e) => setActorName(e.target.value)}
                  placeholder="VD: Oanh, Nụ, Hà..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Mã PIN bộ phận *
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-center text-xl tracking-[0.4em] font-mono font-black text-emerald-400 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-950/30 disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {loggingIn ? 'Đang xác thực mã PIN...' : 'Mở khóa làm việc'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <div className="bg-slate-900 text-white px-3 py-2 sticky top-0 z-50 shadow-md border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="text-xs truncate">
              <span className="font-black text-white">{session.station_name}</span>
              <span className="text-slate-500 mx-1.5">•</span>
              <span className="text-emerald-300 font-bold">{session.actor_name}</span>
              {session.is_supervisor && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-black">
                  {session.supervisor_role} · FULL 6 TRẠM
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleLockStation(true)}
            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-black flex items-center gap-1 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" /> Khóa ca
          </button>
        </div>

        {/* Thanh chuyển nhanh 6 trạm dành riêng cho Kế toán / TQL */}
        {session.is_supervisor && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {ALL_SWITCHABLE_TABS.map((t) => {
              const active = session.allowed_module === t.module;
              return (
                <button
                  key={t.code}
                  type="button"
                  onClick={() => handleSupervisorSwitchTab(t)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black whitespace-nowrap transition ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {t.shortLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-1">
        <Suspense
          fallback={
            <div className="p-8 text-center text-sm text-slate-500">
              Đang tải giao diện nghiệp vụ của trạm...
            </div>
          }
        >
          {session.allowed_module === 'INGREDIENT_ORDER' && (
            <IngredientOrderMobileStandalone kioskSession={session} />
          )}
          {session.allowed_module === 'QA_COUNTER' && (
            <LeftoverMealsMobileStandalone kioskSession={session} />
          )}
          {session.allowed_module === 'LEFTOVER_APPROVAL' && (
            <LeftoverMealsTracker kioskSession={session} />
          )}
          {session.allowed_module === 'MEAL_SAMPLE' && (
            <MealSampleMobileStandalone kioskSession={session} />
          )}
          {session.allowed_module === 'KITCHEN_DIET' && (
            <ClinicalKitchenMobileStandalone kioskSession={session} />
          )}
          {session.allowed_module === 'DELIVERY_HANDOVER' && (
            <StandaloneWardDeliveryPage kioskSession={session} />
          )}
        </Suspense>
      </div>
    </div>
  );
}