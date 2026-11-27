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
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const LeftoverMealsMobileStandalone = lazy(() => import('../qa/LeftoverMealsMobileStandalone'));
const StandaloneWardDeliveryPage = lazy(() => import('../clinical-meals/StandaloneWardDeliveryPage'));
const ClinicalKitchenMobileStandalone = lazy(() => import('../kitchen/ClinicalKitchenMobileStandalone'));
const MealSampleMobileStandalone = lazy(() => import('../qa/MealSampleMobileStandalone'));
const IngredientOrderMobileStandalone = lazy(() =>
  import('../kitchen/IngredientOrderMobileStandalone')
);

const STATIONS = [
  {
    code: 'DAT_HANG_NVL',
    label: 'Đặt hàng Nguyên vật liệu các tổ',
    desc: '8 tổ bếp đặt hàng trên điện thoại, tự cộng gộp & đẩy Excel Drive',
    icon: ShoppingCart,
    color: 'bg-teal-600',
  },
  {
    code: 'TRAM_NU_HANG',
    label: 'Trạm cân & đối soát thức ăn thừa',
    desc: 'Báo cáo cơm & thức ăn thừa, chụp ảnh mặt cân minh chứng',
    icon: ClipboardCheck,
    color: 'bg-emerald-600',
  },
  {
    code: 'SUAT_AN_MAU',
    label: 'Suất ăn mẫu & Định lượng suất cơm',
    desc: 'Chụp ảnh suất mẫu, nhập định lượng gram (3 chặng) & xuất Excel',
    icon: Utensils,
    color: 'bg-purple-600',
  },
  {
    code: 'BEP_BENH_LY',
    label: 'Bếp nấu bệnh lý',
    desc: 'Chế biến suất ăn bệnh lý & kiểm soát nhiệt độ CCP',
    icon: ChefHat,
    color: 'bg-amber-600',
  },
  {
    code: 'TO_GIAO_NHAN',
    label: 'Tổ giao nhận khoa',
    desc: 'Xác nhận xuất bếp & bàn giao suất ăn tại khoa phòng',
    icon: Truck,
    color: 'bg-blue-600',
  },
];

const STORAGE_KEY = 'hnm_kiosk_session_v1';

export default function StationKiosk() {
  const [session, setSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [selectedStation, setSelectedStation] = useState('DAT_HANG_NVL');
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

    const channel = supabase
      .channel(`kiosk_guard_${session.station_code}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'hnm_mobile_stations',
          filter: `station_code=eq.${session.station_code}`,
        },
        () => {
          verifyActiveSession(session);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, verifyActiveSession]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loggingIn) return;
    if (!actorName.trim()) {
      toast.warning('Vui lòng nhập tên người trực ca');
      return;
    }
    if (pinInput.trim().length < 4) {
      toast.warning('Vui lòng nhập đủ mã PIN của trạm');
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

      const newSession = {
        station_code: data.station_code,
        station_name: data.station_name,
        drive_folder_name: data.drive_folder_name || data.station_name,
        allowed_module: data.allowed_module,
        session_token: data.session_token,
        expires_at: data.expires_at,
        actor_name: actorName.trim(),
      };

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));
      setSession(newSession);
      setPinInput('');
      toast.success(`Đã mở khóa: ${data.station_name}`);
    } catch (err) {
      toast.error(`Lỗi kết nối: ${err.message}`);
    } finally {
      setLoggingIn(false);
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-center p-4">
        <div className="max-w-md w-full mx-auto bg-slate-800 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center mx-auto mb-2">
              <ShieldCheck className="w-7 h-7 text-blue-400" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">HNM KitchenOS • Trạm Di Động</h1>
            <p className="text-xs text-slate-400">
              Chọn tổ làm việc &amp; nhập mã PIN để mở màn hình nghiệp vụ
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">
                1. Chọn tổ / trạm làm việc
              </label>
              <div className="space-y-2">
                {STATIONS.map((st) => {
                  const Icon = st.icon;
                  const active = selectedStation === st.code;
                  return (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => setSelectedStation(st.code)}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-center gap-3 ${
                        active
                          ? 'bg-blue-600/20 border-blue-500 text-white'
                          : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className={`p-2 rounded-lg ${st.color} text-white shrink-0`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-sm">{st.label}</div>
                        <div className="text-xs text-slate-400">{st.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                2. Tên người trực ca
              </label>
              <input
                type="text"
                required
                value={actorName}
                onChange={(e) => setActorName(e.target.value)}
                placeholder="Nhập họ tên hoặc mã trực ca (VD: Trần Văn A, Ca sáng...)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                3. Mã PIN trạm (4 - 6 chữ số)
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
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-center text-2xl tracking-[0.5em] font-mono font-bold text-emerald-400 outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-900/40 disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {loggingIn ? 'Đang xác thực mã PIN...' : 'Mở khóa trạm làm việc'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <div className="bg-slate-900 text-white px-4 py-2.5 sticky top-0 z-50 shadow-md flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="text-xs">
            <span className="font-bold text-white">{session.station_name}</span>
            <span className="text-slate-400 mx-1.5">•</span>
            <span className="text-emerald-300 font-semibold">{session.actor_name}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleLockStation(true)}
          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold flex items-center gap-1"
        >
          <LogOut className="w-3.5 h-3.5" /> Khóa ca
        </button>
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
