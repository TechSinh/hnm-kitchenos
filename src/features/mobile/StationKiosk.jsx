import React, { useState, useEffect, useCallback } from 'react';
import {
  Smartphone,
  Lock,
  LogOut,
  CheckCircle2,
  ChefHat,
  Truck,
  ClipboardCheck,
  RefreshCw,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const STATIONS = [
  {
    code: 'BEP_BENH_LY',
    label: 'Bếp nấu bệnh lý',
    desc: 'Nhận chế biến suất ăn bệnh lý & đo nhiệt độ CCP',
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
  {
    code: 'TRAM_NU_HANG',
    label: 'Trạm chị Nụ & Hằng',
    desc: 'Kiểm đếm, đối soát số lượng & xác nhận bàn giao ca',
    icon: ClipboardCheck,
    color: 'bg-emerald-600',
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

  const [selectedStation, setSelectedStation] = useState('BEP_BENH_LY');
  const [actorName, setActorName] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [todayLogs, setTodayLogs] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [refCode, setRefCode] = useState('');
  const [tempValue, setTempValue] = useState('');
  const [quantityValue, setQuantityValue] = useState('');
  const [noteValue, setNoteValue] = useState('');

  const handleLockStation = useCallback((notify = true) => {
    sessionStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setPinInput('');
    setTodayLogs([]);
    if (notify) {
      toast.info('Đã khóa trạm làm việc');
    }
  }, []);

  const fetchTodayTasks = useCallback(
    async (activeSession) => {
      const current = activeSession || session;
      if (!current?.station_code || !current?.session_token) return;
      setLoadingTasks(true);
      try {
        const { data, error } = await supabase.rpc('fn_station_get_tasks', {
          p_station_code: current.station_code,
          p_session_token: current.session_token,
        });

        if (error) throw error;
        if (!data?.success) {
          throw new Error(data?.error || 'Phiên hết hạn');
        }

        setTodayLogs(Array.isArray(data.today_logs) ? data.today_logs : []);
      } catch (err) {
        toast.error(err.message || 'Phiên hết hạn, vui lòng nhập lại mã PIN');
        handleLockStation(false);
      } finally {
        setLoadingTasks(false);
      }
    },
    [session, handleLockStation]
  );

  useEffect(() => {
    if (!session) return;
    fetchTodayTasks(session);

    const channel = supabase
      .channel(`kiosk_${session.station_code}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'hnm_station_audit_logs',
          filter: `station_code=eq.${session.station_code}`,
        },
        () => {
          fetchTodayTasks(session);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, fetchTodayTasks]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loggingIn) return;
    if (!actorName.trim()) {
      toast.warning('Vui lòng nhập tên người thao tác trong ca');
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
        toast.error(data?.error || 'Đăng nhập trạm thất bại');
        setPinInput('');
        return;
      }

      const newSession = {
        station_code: data.station_code,
        station_name: data.station_name,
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

  const handleSubmitAction = async (actionType, customPayload = {}) => {
    if (!session || submitting) return;
    setSubmitting(true);
    try {
      const deviceInfo = `${navigator.platform || 'Mobile'} | ${window.innerWidth}x${window.innerHeight}`;
      const { data, error } = await supabase.rpc('fn_station_submit_action', {
        p_station_code: session.station_code,
        p_session_token: session.session_token,
        p_actor_name: session.actor_name,
        p_action_type: actionType,
        p_reference_code: refCode.trim() || null,
        p_payload: {
          ...customPayload,
          notes: noteValue.trim() || null,
        },
        p_device_info: deviceInfo,
      });

      if (error) throw error;
      if (!data?.success) {
        toast.warning(data?.error || 'Không thể ghi nhận thao tác');
        return;
      }

      toast.success('Đã ghi nhận & đồng bộ lên hệ thống!');
      setRefCode('');
      setTempValue('');
      setQuantityValue('');
      setNoteValue('');
      await fetchTodayTasks(session);
    } catch (err) {
      toast.error(err.message || 'Lỗi gửi dữ liệu');
    } finally {
      setSubmitting(false);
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
              Truy cập nhanh theo tổ làm việc • Mã hóa & đồng bộ thời gian thực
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
                placeholder="VD: Chị Nụ, Chị Hằng, Tổ giao 1..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">
                3. Mã PIN trạm (6 chữ số)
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
    <div className="min-h-screen bg-slate-100 pb-10">
      <div className="bg-slate-900 text-white px-4 py-3.5 sticky top-0 z-30 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <div className="font-bold text-sm leading-tight">{session.station_name}</div>
            <div className="text-[11px] text-slate-400">
              Trực ca: <span className="text-emerald-300 font-semibold">{session.actor_name}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchTodayTasks(session)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${loadingTasks ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => handleLockStation(true)}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Khóa ca
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-4">
        {session.allowed_module === 'KITCHEN_DIET' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
            <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-amber-600" /> Ghi nhận Chế biến & Nhiệt độ CCP
            </h2>
            <input
              type="text"
              value={refCode}
              onChange={(e) => setRefCode(e.target.value)}
              placeholder="Tên món / Chế độ bệnh lý (VD: Cháo tim gan - 35 suất)"
              className="w-full px-3 py-2.5 border rounded-xl text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                placeholder="Nhiệt độ tâm (°C)"
                className="w-full px-3 py-2.5 border rounded-xl text-sm font-bold text-blue-700"
              />
              <input
                type="number"
                value={quantityValue}
                onChange={(e) => setQuantityValue(e.target.value)}
                placeholder="Số suất hoàn thành"
                className="w-full px-3 py-2.5 border rounded-xl text-sm font-bold"
              />
            </div>
            <input
              type="text"
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              placeholder="Ghi chú bếp (nếu có)..."
              className="w-full px-3 py-2 border rounded-xl text-sm"
            />
            <button
              type="button"
              disabled={submitting || !refCode.trim()}
              onClick={() =>
                handleSubmitAction('COMPLETE_DIET_COOKING', {
                  temperature_c: tempValue ? Number(tempValue) : null,
                  portions: quantityValue ? Number(quantityValue) : null,
                })
              }
              className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm disabled:opacity-50"
            >
              {submitting ? 'Đang đồng bộ...' : 'Xác nhận Nấu xong & Lưu CCP'}
            </button>
          </div>
        )}

        {session.allowed_module === 'DELIVERY_HANDOVER' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
            <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
              <Truck className="w-5 h-5 text-blue-600" /> Xác nhận Giao nhận Suất ăn Khoa phòng
            </h2>
            <input
              type="text"
              value={refCode}
              onChange={(e) => setRefCode(e.target.value)}
              placeholder="Tên khoa / Mã phiếu bàn giao (VD: Khoa Nội Tổng Hợp)"
              className="w-full px-3 py-2.5 border rounded-xl text-sm"
            />
            <input
              type="number"
              value={quantityValue}
              onChange={(e) => setQuantityValue(e.target.value)}
              placeholder="Tổng số khay / suất đã giao"
              className="w-full px-3 py-2.5 border rounded-xl text-sm font-bold text-blue-700"
            />
            <input
              type="text"
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              placeholder="Người nhận tại khoa / Ghi chú..."
              className="w-full px-3 py-2 border rounded-xl text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting || !refCode.trim()}
                onClick={() =>
                  handleSubmitAction('DEPART_KITCHEN', {
                    portions: quantityValue ? Number(quantityValue) : null,
                  })
                }
                className="py-3 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs disabled:opacity-50"
              >
                Rời bếp đi giao
              </button>
              <button
                type="button"
                disabled={submitting || !refCode.trim()}
                onClick={() =>
                  handleSubmitAction('DELIVERED_TO_WARD', {
                    portions: quantityValue ? Number(quantityValue) : null,
                  })
                }
                className="py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs disabled:opacity-50"
              >
                Đã bàn giao tại khoa
              </button>
            </div>
          </div>
        )}

        {session.allowed_module === 'QA_COUNTER' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
            <h2 className="font-bold text-slate-800 text-base flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-emerald-600" /> Kiểm đếm & Đối soát Trạm Nụ - Hằng
            </h2>
            <input
              type="text"
              value={refCode}
              onChange={(e) => setRefCode(e.target.value)}
              placeholder="Hạng mục kiểm đếm (VD: Suất trưa bệnh lý / Khay thu hồi)"
              className="w-full px-3 py-2.5 border rounded-xl text-sm"
            />
            <input
              type="number"
              step="0.1"
              value={quantityValue}
              onChange={(e) => setQuantityValue(e.target.value)}
              placeholder="Số lượng / Khối lượng thực tế"
              className="w-full px-3 py-2.5 border rounded-xl text-sm font-bold text-emerald-700"
            />
            <input
              type="text"
              value={noteValue}
              onChange={(e) => setNoteValue(e.target.value)}
              placeholder="Ghi chú chênh lệch / xác nhận..."
              className="w-full px-3 py-2 border rounded-xl text-sm"
            />
            <button
              type="button"
              disabled={submitting || !refCode.trim()}
              onClick={() =>
                handleSubmitAction('CONFIRM_QA_COUNT', {
                  measured_value: quantityValue ? Number(quantityValue) : null,
                })
              }
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm disabled:opacity-50"
            >
              {submitting ? 'Đang lưu...' : 'Xác nhận Số liệu Kiểm đếm'}
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-500" /> Lịch sử đã ghi nhận hôm nay ({todayLogs.length})
            </h3>
          </div>

          {todayLogs.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">
              Chưa có thao tác nào trong ca hôm nay.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {todayLogs.map((item) => (
                <div key={item.id} className="py-2.5 flex items-start justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{item.reference_code || item.action_type}</span>
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {item.actor_name} •{' '}
                      {item.payload?.temperature_c ? `${item.payload.temperature_c}°C • ` : ''}
                      {item.payload?.portions ? `${item.payload.portions} suất • ` : ''}
                      {item.payload?.measured_value ? `SL: ${item.payload.measured_value} • ` : ''}
                      {item.payload?.notes || item.action_type}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">
                    {new Date(item.created_at).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500 px-1">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>
            Mọi thao tác đều được ghi nhật ký bất biến theo mã trạm và tự động khóa sau 12 giờ.
          </span>
        </div>
      </div>
    </div>
  );
}
