import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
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
  Crown,
  PackageSearch,
  UserCheck,
  UserPlus,
  X,
  CheckCircle2,
  Clock,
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

const STATION_STAFF_DIRECTORY = {
  MGT_DOI_SOAT_THUC_AN_THUA: ['Nguyễn Thị Oanh', 'Tổ Quản Lý Ca 1', 'Tổ Quản Lý Ca 2'],
  MGT_DAT_HANG_NVL: ['Kế Toán Kho - Thu Mua'],
  OP_DAT_HANG_NVL: [
    'Tổ trưởng Bếp To',
    'Tổ trưởng Bếp Phụ',
    'Tổ trưởng Tổ Phở',
    'Tổ trưởng Tổ Bún',
    'Tổ trưởng Tổ Cháo',
    'Tổ trưởng Tổ Chay',
    'Tổ trưởng Quầy Nước',
    'Tổ trưởng Bếp Bệnh lý',
  ],
  OP_TRAM_CAN_QA: ['Trần Thị Nụ', 'Lê Thu Hằng'],
  OP_SUAT_AN_MAU: ['Nhân viên QA Mẫu Ca 1', 'Nhân viên QA Mẫu Ca 2'],
  OP_BEP_BENH_LY: ['Bếp trưởng Bệnh lý', 'Đầu bếp Bệnh lý Ca 1'],
  OP_TO_GIAO_NHAN: ['Tổ trưởng Giao nhận', 'Nhân viên Giao nhận 1', 'Nhân viên Giao nhận 2'],
};

const MANAGEMENT_STATIONS = [
  {
    cardKey: 'MGT_DOI_SOAT_THUC_AN_THUA',
    code: 'DOI_SOAT_THUC_AN_THUA',
    label: 'Kế toán / TQL • Đối soát & Kiểm soát 5 mục',
    desc: 'Dùng PIN cá nhân duyệt phiếu cân & chuyển nhanh 5 mục kiểm soát',
    badge: 'KIỂM SOÁT 5 MỤC',
    icon: Crown,
    color: 'bg-amber-500 text-slate-950',
    idleTimeoutMs: 5 * 60 * 1000,
  },
  {
    cardKey: 'MGT_DAT_HANG_NVL',
    code: 'KE_TOAN_KHO',
    label: 'Kế toán Kho & Thu mua • Tổng hợp Đặt hàng NVL',
    desc: 'Chốt tổng hợp ~10 tổ, kiểm tồn kho, xuất Excel & đồng bộ 2 Drive',
    badge: 'KẾ TOÁN KHO',
    icon: PackageSearch,
    color: 'bg-indigo-600 text-white',
    idleTimeoutMs: 5 * 60 * 1000,
  },
];

const OPERATION_STATIONS = [
  {
    cardKey: 'OP_DAT_HANG_NVL',
    code: 'DAT_HANG_NVL',
    label: '1. Tổ bếp đặt hàng Nguyên vật liệu (~10 tổ)',
    desc: 'Khai báo số suất Sáng/Trưa/Tối & đặt NVL theo danh mục chuẩn',
    icon: ShoppingCart,
    color: 'bg-teal-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_TRAM_CAN_QA',
    code: 'TRAM_NU_HANG',
    label: '2. Trạm cân thức ăn thừa & Kiểm soát định lượng',
    desc: 'Cân định lượng cơm & thức ăn thừa, chụp ảnh mặt cân gửi báo cáo',
    icon: ClipboardCheck,
    color: 'bg-emerald-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_SUAT_AN_MAU',
    code: 'SUAT_AN_MAU',
    label: '3. Suất ăn mẫu & Định lượng suất cơm',
    desc: 'Chụp ảnh suất mẫu, lưu mẫu & kiểm soát định lượng 3 chặng',
    icon: Utensils,
    color: 'bg-purple-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_BEP_BENH_LY',
    code: 'BEP_BENH_LY',
    label: '4. Bếp nấu bệnh lý',
    desc: 'Chế biến suất ăn theo chế độ bệnh lý & đo nhiệt độ CCP',
    icon: ChefHat,
    color: 'bg-orange-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_TO_GIAO_NHAN',
    code: 'TO_GIAO_NHAN',
    label: '5. Tổ giao nhận khoa',
    desc: 'Xác nhận xuất bếp & bàn giao suất ăn tại từng khoa phòng',
    icon: Truck,
    color: 'bg-blue-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
];

const ALL_STATIONS = [...MANAGEMENT_STATIONS, ...OPERATION_STATIONS];

const ALL_SWITCHABLE_TABS = [
  {
    code: 'DOI_SOAT_THUC_AN_THUA',
    shortLabel: '1. Duyệt thức ăn thừa',
    module: 'LEFTOVER_APPROVAL',
    folder: 'Trạm cân & đối soát thức ăn thừa',
  },
  {
    code: 'DAT_HANG_NVL',
    shortLabel: '2. Tổng hợp đặt hàng',
    module: 'INGREDIENT_ORDER',
    folder: 'Đặt hàng Nguyên vật liệu các tổ',
  },
  {
    code: 'SUAT_AN_MAU',
    shortLabel: '3. Suất ăn mẫu',
    module: 'MEAL_SAMPLE',
    folder: 'Suất ăn mẫu & Định lượng suất cơm',
  },
  {
    code: 'BEP_BENH_LY',
    shortLabel: '4. Bếp bệnh lý',
    module: 'KITCHEN_DIET',
    folder: 'Bếp nấu bệnh lý',
  },
  {
    code: 'TO_GIAO_NHAN',
    shortLabel: '5. Giao nhận khoa',
    module: 'DELIVERY_HANDOVER',
    folder: 'Tổ giao nhận khoa',
  },
];

const WAREHOUSE_ACCOUNTANT_TABS = [
  {
    key: 'PURCHASING_SUMMARY',
    shortLabel: '1. Tổng hợp Thu mua',
    subTab: 'PURCHASING_SUMMARY',
    module: 'INGREDIENT_ORDER',
    folder: 'Đặt hàng Nguyên vật liệu các tổ',
  },
  {
    key: 'ORDER_FORM',
    shortLabel: '2. Lập phiếu đặt hàng',
    subTab: 'ORDER_FORM',
    module: 'INGREDIENT_ORDER',
    folder: 'Đặt hàng Nguyên vật liệu các tổ',
  },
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
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [actorName, setActorName] = useState('');
  const [customActorMode, setCustomActorMode] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const activeStationMeta = useMemo(
    () => ALL_STATIONS.find((s) => s.cardKey === selectedCardKey) || MANAGEMENT_STATIONS[0],
    [selectedCardKey]
  );

  const staffOptions = useMemo(
    () => STATION_STAFF_DIRECTORY[selectedCardKey] || [],
    [selectedCardKey]
  );

  useEffect(() => {
    if (session) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const pinnedCode = (params.get('station') || '').trim().toUpperCase();
      if (!pinnedCode) return;

      const matched =
        OPERATION_STATIONS.find((s) => s.code === pinnedCode) ||
        MANAGEMENT_STATIONS.find((s) => s.code === pinnedCode);

      if (matched) {
        setSelectedCardKey(matched.cardKey);
        setSelectedStation(matched.code);
        const list = STATION_STAFF_DIRECTORY[matched.cardKey] || [];
        setActorName(list[0] || '');
        setCustomActorMode(list.length === 0);
        setAuthModalOpen(true);
      }
    } catch {
      // ignore
    }
  }, [session]);

  const handleOpenStationModal = (st) => {
    setSelectedCardKey(st.cardKey);
    setSelectedStation(st.code);
    const list = STATION_STAFF_DIRECTORY[st.cardKey] || [];
    setActorName(list[0] || '');
    setCustomActorMode(list.length === 0);
    setPinInput('');
    setAuthModalOpen(true);
  };

  const handleLockStation = useCallback((notify = true, reasonMessage = 'Đã khóa trạm làm việc') => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setSession(null);
    setPinInput('');
    setAuthModalOpen(false);
    if (notify) {
      toast.info(reasonMessage);
    }
  }, []);

  const handleChildSessionExpired = useCallback(
    (reasonMessage, expiredSession) => {
      const targetStationCode = expiredSession?.station_code || session?.station_code;
      const targetCardKey =
        ALL_STATIONS.find((s) => s.code === targetStationCode)?.cardKey || selectedCardKey;
      const targetStation =
        ALL_STATIONS.find((s) => s.code === targetStationCode)?.code || selectedStation;

      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }

      setSession(null);
      setPinInput('');
      setSelectedCardKey(targetCardKey);
      setSelectedStation(targetStation);
      setAuthModalOpen(false);
      toast.error(
        reasonMessage || 'Phiên làm việc của trạm đã hết hạn. Vui lòng nhập lại mã PIN.'
      );
    },
    [session?.station_code, selectedCardKey, selectedStation]
  );

  useEffect(() => {
    if (!session) return;
    const timeoutMs = session.idle_timeout_ms || 15 * 60 * 1000;
    let timer = setTimeout(() => {
      handleLockStation(true, 'Tự động khóa ca do không thao tác để bảo mật dữ liệu');
    }, timeoutMs);

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        handleLockStation(true, 'Tự động khóa ca do không thao tác để bảo mật dữ liệu');
      }, timeoutMs);
    };

    const events = ['touchstart', 'mousedown', 'keydown', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));

    return () => {
      clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [session, handleLockStation]);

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
    const cleanActor = actorName.trim();
    if (!cleanActor || cleanActor.length < 3) {
      toast.warning('Vui lòng chọn hoặc nhập đầy đủ Họ tên người trực ca');
      return;
    }
    if (pinInput.trim().length < 4) {
      toast.warning('Vui lòng nhập đủ mã PIN (4–6 chữ số)');
      return;
    }

    setLoggingIn(true);
    try {
      const { data, error } = await supabase.rpc('fn_station_login_pin', {
        p_station_code: selectedStation,
        p_pin: pinInput.trim(),
        p_actor_name: cleanActor,
      });

      if (error) throw error;
      if (!data?.success) {
        toast.error(data?.error || 'Mã PIN không đúng hoặc trạm đang tạm khóa');
        setPinInput('');
        return;
      }

      const isWarehouseAccountant =
        selectedCardKey === 'MGT_DAT_HANG_NVL' || selectedStation === 'KE_TOAN_KHO';
      const isFullSupervisor = selectedStation === 'DOI_SOAT_THUC_AN_THUA';
      const verifiedActorName = (data.bound_actor_name || cleanActor).trim();

      const resolvedModule = isFullSupervisor
        ? 'LEFTOVER_APPROVAL'
        : isWarehouseAccountant
          ? 'INGREDIENT_ORDER'
          : activeStationMeta.code === 'DAT_HANG_NVL'
            ? 'INGREDIENT_ORDER'
            : activeStationMeta.code === 'TRAM_NU_HANG'
              ? 'QA_COUNTER'
              : activeStationMeta.code === 'SUAT_AN_MAU'
                ? 'MEAL_SAMPLE'
                : activeStationMeta.code === 'BEP_BENH_LY'
                  ? 'KITCHEN_DIET'
                  : activeStationMeta.code === 'TO_GIAO_NHAN'
                    ? 'DELIVERY_HANDOVER'
                    : data.allowed_module;

      const newSession = {
        station_code: selectedStation,
        station_name: activeStationMeta.label,
        drive_folder_name: data.drive_folder_name || activeStationMeta.label,
        allowed_module: resolvedModule,
        is_supervisor: isFullSupervisor,
        is_warehouse_accountant: isWarehouseAccountant,
        supervisor_role: isFullSupervisor
          ? data.supervisor_role || 'Kế toán / TQL'
          : isWarehouseAccountant
            ? 'Kế toán Kho'
            : '',
        default_sub_tab: isWarehouseAccountant ? 'PURCHASING_SUMMARY' : null,
        session_token: data.session_token,
        expires_at: data.expires_at,
        actor_name: verifiedActorName,
        idle_timeout_ms: activeStationMeta.idleTimeoutMs || 15 * 60 * 1000,
      };

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));
      setSession(newSession);
      setPinInput('');
      setAuthModalOpen(false);
      toast.success(
        isFullSupervisor
          ? `Mở khóa kiểm soát (${newSession.supervisor_role}): ${verifiedActorName}`
          : `Đã mở khóa: ${data.station_name} • ${verifiedActorName}`
      );
    } catch (err) {
      toast.error(`Lỗi kết nối: ${err.message}`);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSupervisorSwitchTab = (tab) => {
    if (!session?.is_supervisor) return;
    const updated = {
      ...session,
      station_name: tab.shortLabel,
      drive_folder_name: tab.folder,
      allowed_module: tab.module,
      supervisor_only_mode: true,
      default_sub_tab: tab.module === 'INGREDIENT_ORDER' ? 'PURCHASING_SUMMARY' : null,
      default_stage: tab.module === 'MEAL_SAMPLE' ? 'STAGE_2_3' : null,
      default_view_mode:
        tab.module === 'KITCHEN_DIET'
          ? 'SUPERVISOR_CCP'
          : tab.module === 'DELIVERY_HANDOVER'
            ? 'SUPERVISOR_AUDIT'
            : null,
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setSession(updated);
  };

  const handleWarehouseSwitchTab = (tab) => {
    if (!session) return;
    const updated = {
      ...session,
      allowed_module: tab.module,
      drive_folder_name: tab.folder,
      default_sub_tab: tab.subTab,
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setSession(updated);
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center p-3.5 sm:p-5">
        <div className="max-w-lg w-full mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mx-auto mb-2">
              <ShieldCheck className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-lg font-black tracking-tight">HNM KitchenOS • Trạm Di Động</h1>
            <p className="text-xs text-slate-300">
              Chạm chọn đúng trạm làm việc để mở khung xác thực
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-b from-amber-500/15 to-slate-900/90 border border-amber-500/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" /> Khối Kế toán &amp; Tổ Quản lý (TQL)
              </span>
              <span className="text-[10px] font-bold text-amber-200/90">PIN cá nhân</span>
            </div>

            {MANAGEMENT_STATIONS.map((st) => {
              const Icon = st.icon;
              const active = selectedCardKey === st.cardKey;
              return (
                <button
                  key={st.cardKey}
                  type="button"
                  onClick={() => handleOpenStationModal(st)}
                  className={`w-full text-left p-3.5 rounded-xl border-2 transition flex items-center gap-3 active:scale-[0.99] ${
                    active
                      ? 'bg-amber-500/20 border-amber-400 text-white shadow-md shadow-amber-950/30'
                      : 'bg-slate-900/95 border-slate-700/80 text-slate-100 hover:border-amber-500/60'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${st.color} shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-xs sm:text-sm leading-snug">{st.label}</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black">
                        {st.badge}
                      </span>
                    </div>
                    <div className="text-xs text-slate-200 mt-1 leading-snug">{st.desc}</div>
                  </div>
                  {active && <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300 px-1">
              Khối Tổ bếp &amp; Trạm vận hành trực tiếp
            </div>
            <div className="space-y-2">
              {OPERATION_STATIONS.map((st) => {
                const Icon = st.icon;
                const active = selectedCardKey === st.cardKey;
                return (
                  <button
                    key={st.cardKey}
                    type="button"
                    onClick={() => handleOpenStationModal(st)}
                    className={`w-full text-left p-3 rounded-xl border-2 transition flex items-center gap-3 active:scale-[0.99] ${
                      active
                        ? 'bg-blue-600/20 border-blue-400 text-white'
                        : 'bg-slate-950/80 border-slate-800 text-slate-100 hover:border-slate-600'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl ${st.color} shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-xs sm:text-sm leading-snug">{st.label}</div>
                      <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">{st.desc}</div>
                    </div>
                    {active && <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {authModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full max-w-md bg-slate-900 border-t-2 sm:border-2 border-amber-400/70 rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-2.5 rounded-xl ${activeStationMeta.color} shrink-0`}>
                    <activeStationMeta.icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                      Đang mở khóa phân hệ
                    </div>
                    <h2 className="text-sm sm:text-base font-black text-white leading-snug">
                      {activeStationMeta.label}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-200 uppercase flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                      1. Chọn họ tên người trực *
                    </label>
                    {staffOptions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomActorMode((prev) => !prev);
                          setActorName('');
                        }}
                        className="text-[11px] font-bold text-amber-300 hover:underline flex items-center gap-1"
                      >
                        <UserPlus className="w-3 h-3" />
                        {customActorMode ? 'Chọn từ danh sách' : 'Người trực thay'}
                      </button>
                    )}
                  </div>

                  {!customActorMode && staffOptions.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {staffOptions.map((fullName) => {
                        const selected = actorName === fullName;
                        return (
                          <button
                            key={fullName}
                            type="button"
                            onClick={() => setActorName(fullName)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                              selected
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                                : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            {fullName}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      value={actorName}
                      onChange={(e) => setActorName(e.target.value)}
                      placeholder="Nhập đầy đủ Họ và Tên (VD: Nguyễn Thị Oanh)"
                      className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold outline-none focus:border-amber-400"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-200 uppercase">
                    2. Nhập mã PIN (4–6 số) *
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    autoFocus
                    required
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full px-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-center text-2xl tracking-[0.45em] font-mono font-black text-emerald-400 outline-none focus:border-emerald-500"
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Tự khóa khi rảnh{' '}
                      {Math.round((activeStationMeta.idleTimeoutMs || 900000) / 60000)} phút
                    </span>
                    <span>Sai quá 5 lần sẽ tạm khóa</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-950/30 disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" />
                  {loggingIn ? 'Đang xác thực mã PIN...' : 'Xác nhận mở khóa làm việc'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  const isWarehouseAccountantRole = Boolean(
    !session.is_supervisor &&
      (session.is_warehouse_accountant || session.station_code === 'KE_TOAN_KHO')
  );
  const isPurchasingRole = Boolean(session.is_supervisor || isWarehouseAccountantRole);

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
                  {session.supervisor_role} · 5 MỤC KIỂM SOÁT
                </span>
              )}
              {isWarehouseAccountantRole && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-indigo-400 text-slate-950 text-[10px] font-black">
                  KẾ TOÁN KHO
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

        {session.is_supervisor && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {ALL_SWITCHABLE_TABS.map((t) => {
              const active = session.allowed_module === t.module;
              return (
                <button
                  key={t.code}
                  type="button"
                  onClick={() => handleSupervisorSwitchTab(t)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black whitespace-nowrap transition ${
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

        {isWarehouseAccountantRole && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {WAREHOUSE_ACCOUNTANT_TABS.map((t) => {
              const active = (session.default_sub_tab || 'PURCHASING_SUMMARY') === t.subTab;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => handleWarehouseSwitchTab(t)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black whitespace-nowrap transition ${
                    active
                      ? 'bg-indigo-400 text-slate-950'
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
            <IngredientOrderMobileStandalone
              kioskSession={session}
              isSupervisorView={isPurchasingRole}
              onSessionExpired={handleChildSessionExpired}
              onSessionInvalid={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'QA_COUNTER' && (
            <LeftoverMealsMobileStandalone
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'LEFTOVER_APPROVAL' && (
            <LeftoverMealsTracker
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'MEAL_SAMPLE' && (
            <MealSampleMobileStandalone
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'KITCHEN_DIET' && (
            <ClinicalKitchenMobileStandalone
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'DELIVERY_HANDOVER' && (
            <StandaloneWardDeliveryPage
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
        </Suspense>
      </div>
    </div>
  );
}
