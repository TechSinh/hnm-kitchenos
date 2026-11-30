import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  UtensilsCrossed, Sun, Moon, Lock, CheckCircle2, Copy,
  RefreshCw, AlertTriangle, Users, Calendar
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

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
  const currentVnDate = `${getPart('year')}-${getPart('month')}-${getPart('day')}`; const currentMinutes = Number(getPart('hour')) * 60 + Number(getPart('minute')); const cutoffMinutes = 16 * 60; // 16:00 ngày hôm trước theo giờ VN  if (currentVnDate > cutoffDay) return true; if (currentVnDate === cutoffDay && currentMinutes > cutoffMinutes) return true; return false; };  export default function TeamMealOrderKiosk({ session, onSessionExpired }) { const [targetDate, setTargetDate] = useState(getTomorrowVnDate); const [selectedTeamCode, setSelectedTeamCode] = useState(DEFAULT_TEAM_LEADERS[0].code); const [customTeamName, setCustomTeamName] = useState(''); const [actorName, setActorName] = useState(session?.actor_name \vert{}\vert{} DEFAULT_TEAM_LEADERS[0].label); const [lunchCount, setLunchCount] = useState(''); const [dinnerCount, setDinnerCount] = useState(''); const [notes, setNotes] = useState(''); const [supervisorOverride, setSupervisorOverride] = useState(false);  const [ordersData, setOrdersData] = useState({ lunch_total: 0, dinner_total: 0, grand_total: 0, items: [], }); const [loading, setLoading] = useState(false); const [submitting, setSubmitting] = useState(false); const [locking, setLocking] = useState(false); const [feedback, setFeedback] = useState(null); const [copied, setCopied] = useState(false);  const isSupervisor = Boolean(session?.is_supervisor); const pastCutoff = useMemo(() => isPastCutoffVn(targetDate), [targetDate]); const anyRowLocked = useMemo( () => (ordersData.items \vert{}\vert{} []).some((item) => item.status === 'LOCKED'), [ordersData.items] ); const isLockedForStandardUser = (pastCutoff \vert{}\vert{} anyRowLocked) && !(isSupervisor && supervisorOverride);  const activeTeam = useMemo(() => { const found = DEFAULT_TEAM_LEADERS.find((t) => t.code === selectedTeamCode); if (selectedTeamCode === 'OTHER') { const cleanName = customTeamName.trim() \vert{}\vert{} 'Tổ phát sinh'; return { code: 'OTHER_CUSTOM', label: cleanName }; } return found \vert{}\vert{} DEFAULT_TEAM_LEADERS[0]; }, [selectedTeamCode, customTeamName]);  const loadOrders = useCallback(async () => { if (!session?.station_code \vert{}\vert{} !session?.session_token \vert{}\vert{} !targetDate) return; setLoading(true); try { const { data, error } = await supabase.rpc('fn_kiosk_list_team_meal_orders', { p_station_code: session.station_code, p_session_token: session.session_token, p_target_date: targetDate, });  if (error) { if (String(error.message \vert{}\vert{} '').toLowerCase().includes('phiên làm việc')) { onSessionExpired?.(error.message); return; } throw error; }  if (data?.success) { setOrdersData({ lunch_total: Number(data.lunch_total \vert{}\vert{} 0), dinner_total: Number(data.dinner_total \vert{}\vert{} 0), grand_total: Number(data.grand_total \vert{}\vert{} 0), items: Array.isArray(data.items) ? data.items : [], }); } } catch (err) { setFeedback({ type: 'error', text: 'Lỗi tải bảng báo cơm: ' + err.message }); } finally { setLoading(false); } }, [session, targetDate, onSessionExpired]);  useEffect(() => { loadOrders(); }, [loadOrders]);  // Điền sẵn số suất đã báo trước đó nếu tổ này đã có dòng trong ngày useEffect(() => { const existing = (ordersData.items \vert{}\vert{} []).find((i) => i.team_code === activeTeam.code); if (existing) { setLunchCount(String(existing.lunch_count ?? 0)); setDinnerCount(String(existing.dinner_count ?? 0)); setNotes(existing.notes \vert{}\vert{} ''); } else { setLunchCount(''); setDinnerCount(''); setNotes(''); } }, [activeTeam.code, ordersData.items]);  const handleSubmitOrder = async (e) => { e.preventDefault(); setFeedback(null);  const parsedLunch = lunchCount === '' ? 0 : Number(lunchCount); const parsedDinner = dinnerCount === '' ? 0 : Number(dinnerCount);  if (Number.isNaN(parsedLunch) \vert{}\vert{} Number.isNaN(parsedDinner) \vert{}\vert{} parsedLunch < 0 \vert{}\vert{} parsedDinner < 0) { setFeedback({ type: 'error', text: 'Số suất Bữa trưa và Bữa tối phải là số >= 0.' }); return; }  if (selectedTeamCode === 'OTHER' && !customTeamName.trim()) { setFeedback({ type: 'error', text: 'Vui lòng nhập tên tổ phát sinh.' }); return; }  setSubmitting(true); try { const { data, error } = await supabase.rpc('fn_kiosk_upsert_team_meal_order', { p_station_code: session.station_code, p_session_token: session.session_token, p_target_date: targetDate, p_team_code: activeTeam.code, p_team_name: activeTeam.label, p_lunch_count: Math.round(parsedLunch), p_dinner_count: Math.round(parsedDinner), p_actor_name: actorName.trim() \vert{}\vert{} activeTeam.label, p_notes: notes.trim() \vert{}\vert{} null, p_device_info: navigator.userAgent \vert{}\vert{} null, p_supervisor_override: Boolean(isSupervisor && supervisorOverride), });  if (error) { if (String(error.message \vert{}\vert{} '').toLowerCase().includes('phiên làm việc')) { onSessionExpired?.(error.message); return; } throw error; }  if (!data?.success) { setFeedback({ type: 'error', text: data?.error \vert{}\vert{} 'Không thể lưu báo cơm.' }); return; }  setFeedback({ type: 'success', text: `Đã lưu báo cơm ${activeTeam.label} ngày ${targetDate}: Trưa ${data.lunch_count} suất • Tối ${data.dinner_count} suất.`, }); await loadOrders(); } catch (err) { setFeedback({ type: 'error', text: 'Lỗi lưu báo cơm: ' + err.message }); } finally { setSubmitting(false); } };  const handleLockOrders = async () => { if (!window.confirm(`Chốt sổ báo cơm ngày ${targetDate}? Sau khi khóa, tổ trưởng thường sẽ không tự sửa được.`)) {
      return;
    }
    setLocking(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('fn_kiosk_lock_team_meal_orders', {
        p_station_code: session.station_code,
        p_session_token: session.session_token,
        p_target_date: targetDate,
        p_actor_name: actorName.trim() || session.actor_name || 'Quản lý',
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
      `📋 TỔNG HỢP BÁO CƠM NGÀY ${vnDate} (Khung chốt 14:00–16:00 ngày hôm trước)`, `• Bữa trưa: ${ordersData.lunch_total} suất`,
      `• Bữa tối: ${ordersData.dinner_total} suất`, `• Tổng cộng: ${ordersData.grand_total} suất`,
      `Chi tiết theo tổ:`,
    ];

    if (!ordersData.items.length) {
      lines.push(`- Chưa có tổ nào nộp báo cơm.`);
    } else {
      ordersData.items.forEach((row) => {
        lines.push(`- ${row.team_name}: Trưa ${row.lunch_count} | Tối ${row.dinner_count}${row.notes ? ` (${row.notes})` : ''}`);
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
      setFeedback({ type: 'error', text: 'Trình duyệt chặn copy tự động, hãy bôi đen bản tin bên dưới để sao chép.' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Banner thông tin & khung giờ chốt */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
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
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-medium"
          />
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.