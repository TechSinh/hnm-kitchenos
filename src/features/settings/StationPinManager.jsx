import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Shield,
  KeyRound,
  Plus,
  Lock,
  Unlock,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  Crown,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

const MODULE_OPTIONS = [
  { value: 'LEFTOVER_APPROVAL', label: 'Kế toán / TQL • Kiểm soát 5 mục & Duyệt đối soát' },
  { value: 'TEAM_MEAL_ORDER', label: 'Báo cơm các Tổ trưởng (Trưa & Tối)' },
  { value: 'WAREHOUSE_KIOSK', label: 'Thủ kho • Xuất/Nhập & Lô FEFO' },
  { value: 'INGREDIENT_ORDER', label: 'Đặt hàng Nguyên vật liệu & Tổng hợp Kho' },
  { value: 'QA_COUNTER', label: 'Trạm cân thức ăn thừa & Kiểm soát định lượng' },
  { value: 'MEAL_SAMPLE', label: 'Suất ăn mẫu & Định lượng suất cơm (3 chặng)' },
  { value: 'MEAL_SAMPLE_STAGE_2', label: 'Suất ăn mẫu - Chặng 2 (CSKH xác thực)' },
  { value: 'MEAL_SAMPLE_STAGE_3', label: 'Suất ăn mẫu - Chặng 3 (Kế toán xác thực)' },
  { value: 'KITCHEN_DIET', label: 'Bếp nấu bệnh lý & Đo nhiệt độ CCP' },
  { value: 'DELIVERY_HANDOVER', label: 'Tổ giao nhận suất ăn khoa phòng' },
];

// Ánh xạ đúng các thẻ đang hiển thị trên màn hình /kiosk
const KIOSK_GROUP_MAP = {
  DOI_SOAT_THUC_AN_THUA: {
    group: 'MANAGEMENT',
    kioskTitle: 'Kế toán / TQL • Điều phối & Kiểm soát',
    order: 1,
  },
  KE_TOAN_KHO: {
    group: 'MANAGEMENT',
    kioskTitle: 'Kế toán Kho & Thu mua • Tổng hợp Đặt hàng NVL',
    order: 2,
  },
  BAO_COM_TO_TRUONG: {
    group: 'OPERATION',
    kioskTitle: 'Báo cơm các Tổ trưởng (Trưa & Tối)',
    order: 3,
  },
  THU_KHO: {
    group: 'OPERATION',
    kioskTitle: '1. Thủ kho • Xuất/Nhập & Lô FEFO',
    order: 4,
  },
  DAT_HANG_NVL: {
    group: 'OPERATION',
    kioskTitle: '2. Tổ bếp đặt hàng Nguyên vật liệu (~10 tổ)',
    order: 5,
  },
  TRAM_NU_HANG: {
    group: 'OPERATION',
    kioskTitle: '3. Trạm cân thức ăn thừa & Kiểm soát định lượng',
    order: 6,
  },
  SUAT_AN_MAU: {
    group: 'OPERATION',
    kioskTitle: '4. Suất ăn mẫu & Định lượng suất cơm',
    order: 7,
  },
  BEP_BENH_LY: {
    group: 'OPERATION',
    kioskTitle: '5. Bếp nấu bệnh lý',
    order: 8,
  },
  TO_GIAO_NHAN: {
    group: 'OPERATION',
    kioskTitle: '6. Tổ giao nhận khoa',
    order: 9,
  },
};

export default function StationPinManager() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingCode, setSavingCode] = useState(null);
  const [pinDrafts, setPinDrafts] = useState({});
  const [showLegacyStations, setShowLegacyStations] = useState(false);

  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newModule, setNewModule] = useState('TEAM_MEAL_ORDER');
  const [newPin, setNewPin] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_mobile_stations')
        .select(
          'id, station_code, station_name, allowed_module, session_expires_at, failed_attempts, locked_until, is_active, updated_at'
        )
        .order('created_at', { ascending: true });

      if (error) throw error;
      setStations(data || []);
    } catch (err) {
      toast.error(`Lỗi tải danh sách trạm: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  const { primaryStations, legacyStations } = useMemo(() => {
    const primary = [];
    const legacy = [];
    stations.forEach((st) => {
      if (KIOSK_GROUP_MAP[st.station_code]) {
        primary.push({
          ...st,
          kioskMeta: KIOSK_GROUP_MAP[st.station_code],
        });
      } else {
        legacy.push(st);
      }
    });
    primary.sort((a, b) => a.kioskMeta.order - b.kioskMeta.order);
    return { primaryStations: primary, legacyStations: legacy };
  }, [stations]);

  const handleUpdatePin = async (station) => {
    const nextPin = (pinDrafts[station.station_code] || '').trim();
    if (!/^\d{4,6}$/.test(nextPin)) {
      toast.warning('Mã PIN mới phải gồm từ 4 đến 6 chữ số');
      return;
    }

    setSavingCode(station.station_code);
    try {
      const { data, error } = await supabase.rpc('fn_admin_upsert_station', {
        p_station_code: station.station_code,
        p_station_name: station.station_name,
        p_allowed_module: station.allowed_module,
        p_new_pin: nextPin,
      });

      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.error || 'Không thể cập nhật PIN');
      }

      toast.success(`Đã đổi PIN trạm "${station.station_name}" và thu hồi phiên cũ!`);
      setPinDrafts((prev) => ({ ...prev, [station.station_code]: '' }));
      await fetchStations();
    } catch (err) {
      toast.error(`Lỗi đổi PIN: ${err.message}`);
    } finally {
      setSavingCode(null);
    }
  };

  const handleToggleActive = async (station) => {
    setSavingCode(station.station_code);
    try {
      const nextActive = !station.is_active;
      const { error } = await supabase
        .from('hnm_mobile_stations')
        .update({
          is_active: nextActive,
          session_token: nextActive ? undefined : null,
          session_expires_at: nextActive ? undefined : null,
          failed_attempts: 0,
          locked_until: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', station.id);

      if (error) throw error;
      toast.success(
        nextActive
          ? `Đã mở khóa trạm "${station.station_name}"`
          : `Đã khóa khẩn cấp trạm "${station.station_name}"`
      );
      await fetchStations();
    } catch (err) {
      toast.error(`Lỗi cập nhật trạng thái: ${err.message}`);
    } finally {
      setSavingCode(null);
    }
  };

  const handleCreateStation = async (e) => {
    e.preventDefault();
    if (creating) return;

    const cleanCode = newCode.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    if (!cleanCode || !newName.trim()) {
      toast.warning('Vui lòng nhập đủ Mã trạm và Tên tổ');
      return;
    }
    if (!/^\d{4,6}$/.test(newPin.trim())) {
      toast.warning('Mã PIN phải gồm từ 4 đến 6 chữ số');
      return;
    }

    setCreating(true);
    try {
      const { data, error } = await supabase.rpc('fn_admin_upsert_station', {
        p_station_code: cleanCode,
        p_station_name: newName.trim(),
        p_allowed_module: newModule,
        p_new_pin: newPin.trim(),
      });

      if (error) throw error;
      if (!data?.success) {
        throw new Error(data?.error || 'Không thể tạo trạm mới');
      }

      toast.success(`Đã lưu cấu hình trạm: ${newName.trim()}`);
      setNewCode('');
      setNewName('');
      setNewPin('');
      await fetchStations();
    } catch (err) {
      toast.error(`Lỗi tạo trạm: ${err.message}`);
    } finally {
      setCreating(false);
    }
  };

  const renderStationRow = (st) => {
    const hasActiveSession =
      st.session_expires_at && new Date(st.session_expires_at) > new Date();
    const isTempLocked = st.locked_until && new Date(st.locked_until) > new Date();
    const isBusy = savingCode === st.station_code;
    const isManagement = st.kioskMeta?.group === 'MANAGEMENT';
    const moduleLabel =
      MODULE_OPTIONS.find((m) => m.value === st.allowed_module)?.label || st.allowed_module;

    return (
      <tr
        key={st.id}
        className={isManagement ? 'bg-amber-50/60 hover:bg-amber-50' : 'hover:bg-slate-50'}
      >
        <td className="p-3.5">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            {isManagement ? (
              <Crown className="w-4 h-4 text-amber-600 shrink-0" />
            ) : (
              <Smartphone className="w-4 h-4 text-blue-600 shrink-0" />
            )}
            <span>{st.kioskMeta?.kioskTitle || st.station_name}</span>
          </div>
          <div className="font-mono text-xs text-slate-500 mt-0.5">
            {st.station_code} · Tên lưu trữ: {st.station_name}
          </div>
        </td>

        <td className="p-3.5 text-xs text-slate-700 font-medium">{moduleLabel}</td>

        <td className="p-3.5">
          {!st.is_active ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
              <AlertTriangle className="w-3 h-3" /> Đang khóa
            </span>
          ) : isTempLocked ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
              <AlertTriangle className="w-3 h-3" /> Khóa tạm (sai PIN)
            </span>
          ) : (
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                <CheckCircle2 className="w-3 h-3" /> Đang mở
              </span>
              {hasActiveSession && (
                <div className="text-xs text-blue-600 font-semibold">Có thiết bị đang trực ca</div>
              )}
            </div>
          )}
        </td>

        <td className="p-3.5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pinDrafts[st.station_code] || ''}
              onChange={(e) =>
                setPinDrafts((prev) => ({
                  ...prev,
                  [st.station_code]: e.target.value.replace(/\D/g, ''),
                }))
              }
              placeholder="PIN 4-6 số"
              className="w-32 px-3 py-1.5 border border-slate-300 rounded-lg font-mono text-sm font-bold tracking-widest outline-none focus:border-blue-500 bg-white"
            />
            <button
              type="button"
              disabled={isBusy || !(pinDrafts[st.station_code] || '').length}
              onClick={() => handleUpdatePin(st)}
              className="max-md:min-h-11 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-40 whitespace-nowrap"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Đổi PIN
            </button>
          </div>
        </td>

        <td className="p-3.5 text-right">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleToggleActive(st)}
            className={`max-md:min-h-11 px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
              st.is_active
                ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
            }`}
          >
            {st.is_active ? (
              <>
                <Lock className="w-3.5 h-3.5" /> Khóa trạm
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5" /> Mở lại
              </>
            )}
          </button>
        </td>
      </tr>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-600" />
            Quản lý Mã PIN Trạm Di Động (/kiosk)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Đồng bộ với màn hình /kiosk: Báo cơm Tổ trưởng, Thủ kho &amp; các trạm vận hành trực tiếp.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchStations}
          className="max-md:min-h-11 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600 border-b text-xs uppercase">
            <tr>
              <th className="p-3.5 font-semibold">Trạm / Tổ trên /kiosk</th>
              <th className="p-3.5 font-semibold">Phân hệ nghiệp vụ</th>
              <th className="p-3.5 font-semibold">Trạng thái</th>
              <th className="p-3.5 font-semibold">Đổi mã PIN mới (4-6 số)</th>
              <th className="p-3.5 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {primaryStations.map((st) => renderStationRow(st))}
          </tbody>
        </table>
      </div>

      {legacyStations.length > 0 && (
        <div className="border-t border-slate-200 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setShowLegacyStations((v) => !v)}
            className="w-full px-5 py-3 text-left text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center justify-between"
          >
            <span>
              Mã PIN phụ trợ &amp; Chặng xác thực riêng ({legacyStations.length} mã cũ / chặng ký số)
            </span>
            {showLegacyStations ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showLegacyStations && (
            <div className="overflow-x-auto border-t border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-slate-100">
                  {legacyStations.map((st) => renderStationRow(st))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={handleCreateStation}
        className="p-5 bg-slate-50 border-t border-slate-200 space-y-3"
      >
        <div className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-blue-600" /> Thêm hoặc cập nhật tổ / trạm di động
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="Mã trạm (VD: BAO_COM_TO_TRUONG)"
            className="px-3 py-2 border rounded-xl text-sm font-mono uppercase bg-white"
          />
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tên trạm chuẩn công ty"
            className="px-3 py-2 border rounded-xl text-sm bg-white"
          />
          <select aria-label="Chọn giá trị lọc"
            value={newModule}
            onChange={(e) => setNewModule(e.target.value)}
            className="px-3 py-2 border rounded-xl text-sm bg-white"
          >
            {MODULE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
              placeholder="PIN (4-6 số)"
              className="w-full px-3 py-2 border rounded-xl text-sm font-mono font-bold bg-white"
            />
            <button
              type="submit"
              disabled={creating}
              className="max-md:min-h-11 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap disabled:opacity-50"
            >
              {creating ? 'Đang lưu...' : 'Lưu trạm'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
