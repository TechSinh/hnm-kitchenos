import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  UtensilsCrossed,
  Sun,
  Moon,
  Lock,
  CheckCircle2,
  Copy,
  RefreshCw,
  AlertTriangle,
  Users,
  Calendar,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const DEFAULT_TEAM_LEADERS = [
  { code: 'BEP_TO', label: 'Tổ trưởng Bếp To' },
  { code: 'BEP_PHU', label: 'Tổ trưởng Bếp Phụ' },
  { code: 'TO_PHO', label: 'Tổ trưởng Tổ Phở' },
  { code: 'TO_BUN', label: 'Tổ trưởng Tổ Bún' },
  { code: 'TO_CHAO', label: 'Tổ trưởng Tổ Cháo' },
  { code: 'TO_CHAY', label: 'Tổ trưởng Tổ Chay' },
  { code: 'QUAY_NUOC', label: 'Tổ trưởng Quầy Nước' },
  { code: 'BEP_BENH_LY', label: 'Tổ trưởng Bếp Bệnh lý' },
];

const getTomorrowVnDate = () => {
  const vnNowStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
  const [y, m, d] = vnNowStr.split('-').map(Number);
  const tomorrow = new Date(Date.UTC(y, m - 1, d + 1));
  return tomorrow.toISOString().slice(0, 10);
};

const isPastCutoffVn = (targetDateStr) => {
  if (!targetDateStr) return false;
  const [y, m, d] = targetDateStr.split('-').map(Number);
  const cutoffDay = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  const vnParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const getPart = (type) => vnParts.find((p) => p.type === type)?.value || '00';
  const currentVnDate = `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
  const currentMinutes = Number(getPart('hour')) * 60 + Number(getPart('minute'));
  const cutoffMinutes = 16 * 60;

  if (currentVnDate > cutoffDay) return true;
  if (currentVnDate === cutoffDay && currentMinutes > cutoffMinutes) return true;
  return false;
};

export default function TeamMealOrderKiosk({ kioskSession, session, onSessionExpired }) {
  const activeSession = kioskSession || session;
  const sessionActor = String(activeSession?.actor_name || '').trim();
  // Tổ trưởng chọn đúng tên mình khi nhập PIN → mặc định tổ của chính người đó, tránh ghi đè nhầm tổ khác
  const ownTeam = useMemo(
    () => DEFAULT_TEAM_LEADERS.find((t) => t.label === sessionActor) || null,
    [sessionActor]
  );

  const [targetDate, setTargetDate] = useState(getTomorrowVnDate);
  const [selectedTeamCode, setSelectedTeamCode] = useState(
    () => ownTeam?.code || DEFAULT_TEAM_LEADERS[0].code
  );
  const [customTeamName, setCustomTeamName] = useState('');
  const actorName = sessionActor || ownTeam?.label || DEFAULT_TEAM_LEADERS[0].label;
  const [lunchCount, setLunchCount] = useState('');
  const [dinnerCount, setDinnerCount] = useState('');
  const [notes, setNotes] = useState('');
  const [supervisorOverride, setSupervisorOverride] = useState(false);

  const [ordersData, setOrdersData] = useState({
    lunch_total: 0,
    dinner_total: 0,
    grand_total: 0,
    items: [],
  });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [locking, setLocking] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [copied, setCopied] = useState(false);

  const isSupervisor = Boolean(activeSession?.is_supervisor || activeSession?.is_master);
  const pastCutoff = useMemo(() => isPastCutoffVn(targetDate), [targetDate]);
  const anyRowLocked = useMemo(
    () => (ordersData.items || []).some((item) => item.status === 'LOCKED'),
    [ordersData.items]
  );
  const isLockedForStandardUser =
    (pastCutoff || anyRowLocked) && !(isSupervisor && supervisorOverride);

  const activeTeam = useMemo(() => {
    if (selectedTeamCode === 'OTHER') {
      const cleanName = customTeamName.trim() || 'Tổ phát sinh';
      return { code: 'OTHER_CUSTOM', label: cleanName };
    }
    return DEFAULT_TEAM_LEADERS.find((t) => t.code === selectedTeamCode) || DEFAULT_TEAM_LEADERS[0];
  }, [selectedTeamCode, customTeamName]);

  const loadOrders = useCallback(async () => {
    if (!activeSession?.station_code || !activeSession?.session_token || !targetDate) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('fn_kiosk_list_team_meal_orders', {
        p_station_code: activeSession.station_code,
        p_session_token: activeSession.session_token,
        p_target_date: targetDate,
      });

      if (error) {
        if (String(error.message || '').toLowerCase().includes('phiên làm việc')) {
          onSessionExpired?.(error.message, activeSession);
          return;
        }
        throw error;
      }

      if (data?.success) {
        setOrdersData({
          lunch_total: Number(data.lunch_total || 0),
          dinner_total: Number(data.dinner_total || 0),
          grand_total: Number(data.grand_total || 0),
          items: Array.isArray(data.items) ? data.items : [],
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: 'Lỗi tải bảng báo cơm: ' + err.message });
    } finally {
      setLoading(false);
    }
  }, [activeSession, targetDate, onSessionExpired]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const existing = (ordersData.items || []).find((i) => i.team_code === activeTeam.code);
    if (existing) {
      setLunchCount(String(existing.lunch_count ?? 0));
      setDinnerCount(String(existing.dinner_count ?? 0));
      setNotes(existing.notes || '');
    } else {
      setLunchCount('');
      setDinnerCount('');
      setNotes('');
    }
  }, [activeTeam.code, ordersData.items]);

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const parsedLunch = lunchCount === '' ? 0 : Number(lunchCount);
    const parsedDinner = dinnerCount === '' ? 0 : Number(dinnerCount);

    if (
      Number.isNaN(parsedLunch) ||
      Number.isNaN(parsedDinner) ||
      parsedLunch < 0 ||
      parsedDinner < 0
    ) {
      setFeedback({ type: 'error', text: 'Số suất Bữa trưa và Bữa tố phải là số >= 0.' });
      return;
    }

    if (selectedTeamCode === 'OTHER' && !customTeamName.trim()) {
      setFeedback({ type: 'error', text: 'Vui lòng nhập tên tổ phát sinh.' });
      return;
    }

    if (!isSupervisor && (!ownTeam || ownTeam.code !== activeTeam.code)) {
      const question = ownTeam
        ? `Bạn đăng nhập là "${actorName}" nhưng đang báo cơm cho "${activeTeam.label}".\n\nXác nhận BÁO THAY cho tổ này? (Hệ thống ghi nhận người báo là ${actorName})`
        : `Xác nhận báo cơm cho "${activeTeam.label}"?\nTrưa ${Math.round(parsedLunch)} • Tối ${Math.round(parsedDinner)} suất`;
      if (!(await confirmAction(question))) return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('fn_kiosk_upsert_team_meal_order', {
        p_station_code: activeSession.station_code,
        p_session_token: activeSession.session_token,
        p_target_date: targetDate,
        p_team_code: activeTeam.code,
        p_team_name: activeTeam.label,
        p_lunch_count: Math.round(parsedLunch),
        p_dinner_count: Math.round(parsedDinner),
        p_actor_name: actorName,
        p_notes: notes.trim() || null,
        p_device_info: navigator.userAgent || null,
        p_supervisor_override: Boolean(isSupervisor && supervisorOverride),
      });

      if (error) {
        if (String(error.message || '').toLowerCase().includes('phiên làm việc')) {
          onSessionExpired?.(error.message, activeSession);
          return;
        }
        throw error;
      }

      if (!data?.success) {
        setFeedback({ type: 'error', text: data?.error || 'Không thể lưu báo cơm.' });
        return;
      }

      const hadPrevious =
        data.previous_lunch_count !== null && data.previous_lunch_count !== undefined;
      const changedText = hadPrevious
        ? ` (trước đó: Trưa ${data.previous_lunch_count ?? 0} • Tối ${data.previous_dinner_count ?? 0})`
        : '';
      setFeedback({
        type: 'success',
        text: `Đã lưu báo cơm ${activeTeam.label} ngày ${targetDate}: Trưa ${data.lunch_count} suất • Tối ${data.dinner_count} suất${changedText}. Người báo: ${data.recorded_by || actorName}.`,
      });
      await loadOrders();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Lỗi lưu báo cơm: ' + err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLockOrders = async () => {
    if (
      !(await confirmAction(
        `Chốt sổ báo cơm ngày ${targetDate}? Sau khi khóa, tổ trưởng thường sẽ không tự sửa được.`
      ))
    ) {
      return;
    }
    setLocking(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('fn_kiosk_lock_team_meal_orders', {
        p_station_code: activeSession.station_code,
        p_session_token: activeSession.session_token,
        p_target_date: targetDate,
        p_actor_name: actorName || 'Quản lý',
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'error', text: data?.error || 'Không thể chốt sổ.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: `Đã chốt sổ báo cơm ngày ${targetDate} (${data.locked_rows || 0} dòng chuyển sang LOCKED).`,
      });
      await loadOrders();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Lỗi chốt sổ: ' + err.message });
    } finally {
      setLocking(false);
    }
  };

  const zaloSummaryText = useMemo(() => {
    const [y, m, d] = String(targetDate || '').split('-');
    const vnDate = y && m && d ? `${d}/${m}/${y}` : targetDate;
    const lines = [
      `TỔNG HỢP BÁO CƠM NGÀY ${vnDate} (Khung chốt 14:00–16:00 ngày hôm trước)`,
      `• Bữa trưa: ${ordersData.lunch_total} suất`,
      `• Bữa tối: ${ordersData.dinner_total} suất`,
      `• Tổng cộng: ${ordersData.grand_total} suất`,
      `Chi tiết theo tổ:`,
    ];

    if (!ordersData.items.length) {
      lines.push('- Chưa có tổ nào nộp báo cơm.');
    } else {
      ordersData.items.forEach((row) => {
        lines.push(
          `- ${row.team_name}: Trưa ${row.lunch_count} | Tối ${row.dinner_count}${
            row.notes ? ` (${row.notes})` : ''
          }`
        );
      });
    }
    return lines.join('\n');
  }, [targetDate, ordersData]);

  const handleCopyZalo = async () => {
    try {
      await navigator.clipboard.writeText(zaloSummaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Trình duyệt chặn copy tự động, hãy bôi đen bản tin bên dưới để sao chép.',
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-3.5 sm:p-4 space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-lg font-bold text-slate-800">
            <UtensilsCrossed className="w-5 h-5 text-emerald-600" />
            Báo cơm các Tổ trưởng (Bữa trưa &amp; Bữa tối)
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Khung báo cơm: <strong>14:00 – 16:00</strong> ngày hôm trước (giờ VN) • Tự khóa chỉnh sửa sau 16:00.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
            <Calendar className="w-4 h-4 text-blue-600" /> Ngày ăn:
          </label>
          <input aria-label="Chọn ngày"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-medium"
          />
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="max-md:min-h-11 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Tải lại
          </button>
        </div>
      </div>

      {isLockedForStandardUser && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl p-3.5 text-sm flex items-start gap-2.5">
          <Lock className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" />
          <div>
            <strong>Kỳ báo cơm ngày {targetDate} đã khóa chỉnh sửa cho tổ trưởng thường</strong> (do đã quá 16:00 ngày hôm trước theo giờ VN hoặc đã chốt sổ). Nếu có suất phát sinh, cần đăng nhập bằng PIN Giám sát (Kế toán / TQL) để điều chỉnh.
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl p-3.5 text-sm border flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center gap-1 font-medium">
            <Sun className="w-3.5 h-3.5 text-amber-500" /> Tổng Bữa trưa
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">
            {ordersData.lunch_total} <span className="text-xs font-normal">suất</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center gap-1 font-medium">
            <Moon className="w-3.5 h-3.5 text-indigo-500" /> Tổng Bữa tối
          </div>
          <div className="text-2xl font-black text-slate-800 mt-1">
            {ordersData.dinner_total} <span className="text-xs font-normal">suất</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
          <div className="text-xs text-slate-500 flex items-center gap-1 font-medium">
            <Users className="w-3.5 h-3.5 text-emerald-600" /> Tổng cả ngày
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {ordersData.grand_total} <span className="text-xs font-normal">suất</span>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmitOrder}
        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Tổ / Tổ trưởng
            </label>
            <select aria-label="Tổ / Tổ trưởng"
              value={selectedTeamCode}
              onChange={(e) => setSelectedTeamCode(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              {DEFAULT_TEAM_LEADERS.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.label}
                  {ownTeam?.code === t.code ? ' (tổ của bạn)' : ''}
                </option>
              ))}
              <option value="OTHER">+ Tổ phát sinh khác...</option>
            </select>
          </div>

          {selectedTeamCode === 'OTHER' ? (
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Tên tổ phát sinh
              </label>
              <input aria-label="Tên tổ phát sinh"
                type="text"
                value={customTeamName}
                onChange={(e) => setCustomTeamName(e.target.value)}
                placeholder="VD: Tổ chia tầng 4"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                Người báo (theo phiên PIN)
              </label>
              <input aria-label="Người báo (theo phiên PIN)"
                type="text"
                value={actorName}
                readOnly
                title="Người báo được ghi theo phiên đăng nhập PIN, không sửa tay"
                className="w-full px-3 py-2 border border-slate-200 bg-slate-50 rounded-lg text-sm text-slate-700"
              />
              {ownTeam && activeTeam.code !== ownTeam.code && selectedTeamCode !== 'OTHER' && (
                <p className="mt-1 text-xs font-semibold text-amber-700">
                  Đang báo THAY cho {activeTeam.label}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Ghi chú (nếu có)
            </label>
            <input aria-label="Ghi chú (nếu có)"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="VD: Có 2 suất ăn chay"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Số suất Bữa trưa
            </label>
            <input aria-label="Số suất Bữa trưa"
              type="number"
              min="0"
              step="1"
              value={lunchCount}
              onChange={(e) => setLunchCount(e.target.value)}
              placeholder="0"
              disabled={isLockedForStandardUser}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold disabled:bg-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
              Số suất Bữa tối
            </label>
            <input aria-label="Số suất Bữa tối"
              type="number"
              min="0"
              step="1"
              value={dinnerCount}
              onChange={(e) => setDinnerCount(e.target.value)}
              placeholder="0"
              disabled={isLockedForStandardUser}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold disabled:bg-slate-100"
            />
          </div>
        </div>

        {isSupervisor && (
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200">
            <input
              type="checkbox"
              checked={supervisorOverride}
              onChange={(e) => setSupervisorOverride(e.target.checked)}
            />
            Quyền Giám sát ({activeSession?.supervisor_role || activeSession?.master_role || 'Quản lý/Kế toán'}): Cho phép lưu điều chỉnh sau 16:00 / sau chốt sổ
          </label>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={submitting || isLockedForStandardUser}
            className="max-md:min-h-11 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-lg text-sm font-bold"
          >
            {submitting ? 'Đang lưu...' : 'Lưu báo cơm của tổ'}
          </button>

          {isSupervisor && (
            <button
              type="button"
              onClick={handleLockOrders}
              disabled={locking}
              className="max-md:min-h-11 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-sm font-semibold flex items-center gap-1.5"
            >
              <Lock className="w-4 h-4" /> {locking ? 'Đang chốt...' : 'Chốt sổ ngày này'}
            </button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs overflow-x-auto">
          <h3 className="font-bold text-slate-800 text-sm mb-3">
            Danh sách các tổ đã báo ({ordersData.items.length})
          </h3>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 text-slate-600 border-b">
              <tr>
                <th className="py-2 px-2.5">Tổ</th>
                <th className="py-2 px-2.5 text-right">Trưa</th>
                <th className="py-2 px-2.5 text-right">Tối</th>
                <th className="py-2 px-2.5">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {ordersData.items.map((row) => (
                <tr key={row.team_code}>
                  <td className="py-2 px-2.5 font-semibold text-slate-800">
                    {row.team_name}
                    {row.notes && (
                      <div className="text-xs text-slate-500 font-normal">{row.notes}</div>
                    )}
                  </td>
                  <td className="py-2 px-2.5 text-right font-bold text-amber-700">
                    {row.lunch_count}
                  </td>
                  <td className="py-2 px-2.5 text-right font-bold text-indigo-700">
                    {row.dinner_count}
                  </td>
                  <td className="py-2 px-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        row.status === 'LOCKED'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {row.status === 'LOCKED' ? 'Đã chốt' : 'Đang mở'}
                    </span>
                  </td>
                </tr>
              ))}
              {ordersData.items.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-6 text-center text-slate-400 italic">
                    Chưa có dữ liệu báo cơm cho ngày {targetDate}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-800 text-sm">Bản tin tổng hợp gửi nhóm Zalo</h3>
              <button
                type="button"
                onClick={handleCopyZalo}
                className="max-md:min-h-11 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> {copied ? 'Đã sao chép!' : 'Sao chép gửi Zalo'}
              </button>
            </div>
            <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 whitespace-pre-wrap font-sans">
              {zaloSummaryText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
