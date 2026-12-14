import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Repeat, CheckCircle2, Send, Building2, Clock, Utensils,
  ShieldAlert, RefreshCw, Sparkles, ChevronDown, ChevronUp
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { createKioskDb } from '../../lib/kioskDb';
import {
  HOSPITAL_DEPARTMENTS,
  CLINICAL_MEAL_SESSIONS,
} from '../clinical-meals/hospitalDietCatalog.mjs';
import {
  CHANGE_TYPES,
  encodeSwapReason,
  decodeChangeRecord,
} from './mealSwapAndAlertHelper.mjs';

const ACK_STORAGE_PREFIX = 'hnm_3party_change_ack_v1__';

export default function ThreePartySwapAlertBridge({
  selectedDate,
  defaultDept = 'ALL',
  defaultSession = 'ALL',
  mode = 'QA_MANAGER', // 'QA_MANAGER' | 'KITCHEN_MOBILE' | 'WARD_DELIVERY'
  actorLabel = '',
  onDataChanged,
  kioskSession = null,
}) {
  const effectiveDate = selectedDate || new Date().toISOString().slice(0, 10);
  const db = useMemo(
    () => createKioskDb(kioskSession),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kioskSession?.station_code, kioskSession?.session_token]
  );
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [collapsed, setCollapsed] = useState(() => mode === 'KITCHEN_MOBILE');
  const userToggledRef = useRef(false);

  const [changeType, setChangeType] = useState('DISH_SWAP');
  const [deptName, setDeptName] = useState(() =>
    defaultDept && defaultDept !== 'ALL' ? defaultDept : (HOSPITAL_DEPARTMENTS[0]?.name || 'Khoa Tai mũi họng (CSNB)')
  );
  const [sessionCode, setSessionCode] = useState(() =>
    defaultSession && defaultSession !== 'ALL' ? defaultSession : 'SESSION_05'
  );
  const [fromItem, setFromItem] = useState('');
  const [toItem, setToItem] = useState('');
  const [patientName, setPatientName] = useState('');
  const [dietCode, setDietCode] = useState('BT01');
  const [qtyDelta, setQtyDelta] = useState(0);
  const [sourceChannel, setSourceChannel] = useState('Zalo nhóm Bệnh lý');
  const [isLateChange, setIsLateChange] = useState(false);
  const [note, setNote] = useState('');

  const [ackedMap, setAckedMap] = useState(() => {
    try {
      const raw = window.localStorage.getItem(`${ACK_STORAGE_PREFIX}${effectiveDate}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(`${ACK_STORAGE_PREFIX}${effectiveDate}`, JSON.stringify(ackedMap));
    } catch {
      // ignore
    }
  }, [ackedMap, effectiveDate]);

  useEffect(() => {
    if (defaultDept && defaultDept !== 'ALL') {
      setDeptName(defaultDept);
    }
  }, [defaultDept]);

  useEffect(() => {
    if (defaultSession && defaultSession !== 'ALL') {
      setSessionCode(defaultSession);
    }
  }, [defaultSession]);

  const loadDayChanges = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data, error } = await db
        .from('hnm_meal_adjustments')
        .select('*')
        .eq('adjustment_date', effectiveDate)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const decoded = (data || []).map(decodeChangeRecord);
      setRecords(decoded);
      if (!userToggledRef.current) {
        setCollapsed(mode === 'KITCHEN_MOBILE' ? decoded.length >= 1 : decoded.length >= 4);
      }
    } catch (err) {
      console.error('Lỗi tải luồng Đổi món / Biến động:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [effectiveDate, mode, db]);

  useEffect(() => {
    userToggledRef.current = false;
    loadDayChanges(false);
    const channel = supabase
      .channel(`swap-alert-bridge-${effectiveDate}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_meal_adjustments' },
        () => loadDayChanges(true)
      )
      .subscribe();
    const pollTimer = db.isKiosk ? window.setInterval(() => loadDayChanges(true), 20000) : null;
    return () => {
      if (pollTimer) window.clearInterval(pollTimer);
      supabase.removeChannel(channel);
    };
  }, [effectiveDate, loadDayChanges, db]);

  const handleToggleCollapse = () => {
    userToggledRef.current = true;
    setCollapsed((prev) => !prev);
  };

  const visibleChanges = useMemo(() => {
    return records.filter((item) => {
      if (mode === 'WARD_DELIVERY' && defaultDept && defaultDept !== 'ALL') {
        if (item.department_name !== defaultDept) return false;
      }
      if (defaultSession && defaultSession !== 'ALL') {
        const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === defaultSession);
        const hay = `${item.meal_type || ''} ${item.reason || ''}`.toUpperCase();
        const sessUpper = String(defaultSession).toUpperCase();
        const matchesSession =
          (sessObj && hay.includes(String(sessObj.label || '').toUpperCase())) ||
          hay.includes(sessUpper) ||
          ((sessUpper.includes('01') || sessUpper.includes('SANG')) && (hay.includes('SÁNG') || hay.includes('06H'))) ||
          ((sessUpper.includes('02') || sessUpper.includes('PHU_SANG')) && (hay.includes('PHỤ SÁNG') || hay.includes('09H'))) ||
          ((sessUpper.includes('03') || sessUpper.includes('TRUA')) && (hay.includes('TRƯA') || hay.includes('11H') || hay.includes('12H'))) ||
          ((sessUpper.includes('04') || sessUpper.includes('PHU_CHIEU')) && (hay.includes('PHỤ CHIỀU') || hay.includes('15H'))) ||
          ((sessUpper.includes('05') || sessUpper.includes('CHIEU') || sessUpper.includes('TOI')) && (hay.includes('CHIỀU') || hay.includes('TỐI') || hay.includes('17H') || hay.includes('18H'))) ||
          ((sessUpper.includes('06') || sessUpper.includes('PHU_TOI')) && (hay.includes('PHỤ TỐI') || hay.includes('21H')));
        if (!matchesSession) return false;
      }
      return true;
    });
  }, [records, mode, defaultDept, defaultSession]);

  const unackedCount = useMemo(() => {
    const partyKey = mode === 'WARD_DELIVERY' ? 'delivery' : 'kitchen';
    return visibleChanges.filter((ch) => !ackedMap[`${ch.id}__${partyKey}`]).length;
  }, [visibleChanges, ackedMap, mode]);

  const handleAcknowledgeChange = (item) => {
    const partyKey = mode === 'WARD_DELIVERY' ? 'delivery' : 'kitchen';
    const key = `${item.id}__${partyKey}`;
    const who =
      actorLabel ||
      (mode === 'WARD_DELIVERY' ? 'Tổ Giao nhận Bệnh lý' : 'Tổ Bếp Bệnh lý');
    const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    setAckedMap((prev) => ({
      ...prev,
      [key]: {
        ackedBy: who,
        ackedAt: nowTime,
      },
    }));
    toast.success(`Đã xác nhận "${item.shortLabel}" (${item.department_name}) lúc ${nowTime}`);
  };

  const handleCreateSwapOrAlert = async (e) => {
    e.preventDefault();
    const cleanFrom = fromItem.trim();
    const cleanTo = toItem.trim();
    const numQty = Number(qtyDelta) || 0;

    if ((changeType === 'DISH_SWAP' || changeType === 'INGREDIENT_SWAP') && (!cleanFrom || !cleanTo)) {
      toast.warning('Vui lòng nhập đầy đủ Món/NVL gốc và Món/NVL thay thế.');
      return;
    }
    if ((changeType === 'CANCEL_MEAL' || changeType === 'ADD_MEAL') && numQty === 0) {
      toast.warning('Vui lòng nhập số suất báo hủy (âm) hoặc bổ sung (dương).');
      return;
    }

    const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessionCode);
    const sessLabel = sessObj?.label || sessionCode;
    const cleanDiet = String(dietCode || 'BT01').trim().toUpperCase();

    let finalQty = numQty;
    if (changeType === 'CANCEL_MEAL' && numQty > 0) finalQty = -Math.abs(numQty);
    if (changeType === 'ADD_MEAL' && numQty < 0) finalQty = Math.abs(numQty);

    const reasonText = encodeSwapReason({
      changeType,
      fromItem: cleanFrom,
      toItem: cleanTo,
      patientName: patientName.trim(),
      dietCode: cleanDiet,
      note: note.trim(),
      sourceChannel,
      isLateChange,
    });

    setSaving(true);
    try {
      const payload = {
        adjustment_date: effectiveDate,
        department_name: deptName,
        meal_type: `${sessLabel} [${cleanDiet}] · ${CHANGE_TYPES[changeType]?.shortLabel || 'BIẾN ĐỘNG'}`,
        quantity: finalQty,
        reason: reasonText,
      };

      const { error } = await db.from('hnm_meal_adjustments').insert([payload]);
      if (error) throw error;

      toast.success('Đã phát cảnh báo Đổi món / Biến động tới Bếp Bệnh lý & Giao nhận!');
      setFromItem('');
      setToItem('');
      setPatientName('');
      setNote('');
      setQtyDelta(0);
      setIsLateChange(false);
      await loadDayChanges(true);
      if (typeof onDataChanged === 'function') onDataChanged();
    } catch (err) {
      toast.error('Lỗi lưu cảnh báo đổi món: ' + (err?.message || 'Không xác định'));
    } finally {
      setSaving(false);
    }
  };

  const isKitchenCompact = mode === 'KITCHEN_MOBILE';

  return (
    <section className={`rounded-xl border ${isKitchenCompact ? 'border-amber-300 bg-amber-50/60' : 'rounded-2xl border-2 border-purple-200 bg-white'} shadow-2xs overflow-hidden`}>
      <div
        onClick={isKitchenCompact ? handleToggleCollapse : undefined}
        className={`${
          isKitchenCompact
            ? 'bg-amber-50 px-3 py-2 text-slate-900 cursor-pointer flex items-center justify-between gap-2'
            : 'bg-gradient-to-r from-purple-900 via-slate-900 to-sky-900 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Repeat className={`w-4 h-4 shrink-0 ${isKitchenCompact ? 'text-amber-700' : 'text-amber-300'}`} />
          {isKitchenCompact ? (
            <span className="text-xs font-black truncate">
              Cảnh báo biến động ({unackedCount} chưa xác nhận)
            </span>
          ) : (
            <div>
              <h3 className="text-xs sm:text-sm font-black tracking-wide uppercase">
                Luồng Đổi món / Đổi nguyên liệu &amp; Cảnh báo 3 bên ({effectiveDate})
              </h3>
              <p className="text-xs text-slate-200">
                QA &amp; Quản lý chốt lệnh → Cảnh báo tức thì tới Tổ Bếp Bệnh lý &amp; Tổ Giao nhận
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => isKitchenCompact && e.stopPropagation()}>
          {!isKitchenCompact && (
            <span className="rounded-full bg-amber-400 text-slate-950 px-2.5 py-0.5 text-xs font-black">
              {unackedCount} cảnh báo chưa xác nhận
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleCollapse}
            className={`max-md:min-h-11 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold transition ${
              isKitchenCompact
                ? 'bg-white border border-amber-300 text-slate-800 hover:bg-amber-100'
                : 'bg-white/15 hover:bg-white/25 text-white px-2.5'
            }`}
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            {collapsed ? `Mở rộng (${visibleChanges.length})` : 'Thu gọn'}
          </button>
          {!isKitchenCompact && (
            <button
              type="button"
              onClick={() => loadDayChanges(false)}
              disabled={loading}
              className="max-md:min-h-11 max-md:min-w-11 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              title="Cập nhật cảnh báo mới nhất"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {!collapsed && (
        <div className={`${isKitchenCompact ? 'p-2.5 space-y-2 bg-white border-t border-amber-200' : 'p-4 space-y-4'}`}>
          {mode === 'QA_MANAGER' && (
            <form
              onSubmit={handleCreateSwapOrAlert}
              className="rounded-xl border border-purple-200 bg-purple-50/40 p-3.5 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-black text-purple-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-purple-700" /> Ghi nhận nhanh Đổi món / Đổi nguyên liệu / Biến động (Chốt tại máy tính)
                </span>
                <label className="inline-flex items-center gap-1.5 font-bold text-rose-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isLateChange}
                    onChange={(e) => setIsLateChange(e.target.checked)}
                    className="rounded border-rose-400 text-rose-600"
                  />
                  <span>Báo sát giờ / Báo muộn</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Loại thay đổi *</span>
                  <select aria-label="Chọn giá trị lọc"
                    value={changeType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setChangeType(nextType);
                      if (nextType === 'CANCEL_MEAL' && Number(qtyDelta) >= 0) setQtyDelta(-1);
                      if (nextType === 'ADD_MEAL' && Number(qtyDelta) <= 0) setQtyDelta(1);
                      if (nextType === 'DISH_SWAP' || nextType === 'INGREDIENT_SWAP') setQtyDelta(0);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
                  >
                    {Object.values(CHANGE_TYPES).map((ct) => (
                      <option key={ct.code} value={ct.code}>{ct.label}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Khoa lâm sàng *</span>
                  <select aria-label="Chọn giá trị lọc"
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
                  >
                    {HOSPITAL_DEPARTMENTS.map((d) => (
                      <option key={d.hisCode} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Khung giờ bữa *</span>
                  <select aria-label="Chọn giá trị lọc"
                    value={sessionCode}
                    onChange={(e) => setSessionCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
                  >
                    {CLINICAL_MEAL_SESSIONS.map((s) => (
                      <option key={s.sessionCode} value={s.sessionCode}>{s.label}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Mã chế độ &amp; Biến động SL</span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={dietCode}
                      onChange={(e) => setDietCode(e.target.value.toUpperCase())}
                      placeholder="BT01"
                      className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-2 font-mono font-bold text-slate-900"
                    />
                    <input
                      type="number"
                      value={qtyDelta}
                      onChange={(e) => setQtyDelta(Number(e.target.value) || 0)}
                      placeholder="0"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 font-mono font-black text-center text-slate-900"
                    />
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Món / Nguyên liệu gốc</span>
                  <input
                    type="text"
                    value={fromItem}
                    onChange={(e) => setFromItem(e.target.value)}
                    placeholder="VD: Xôi trứng chả / Cá trắm kho / Quả cam"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-semibold text-slate-900"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Đổi sang món / NVL thay thế</span>
                  <input
                    type="text"
                    value={toItem}
                    onChange={(e) => setToItem(e.target.value)}
                    placeholder="VD: Bún gà / Cá ba sa / Quả chuối / Cải chíp"
                    className="w-full rounded-lg border-2 border-purple-300 bg-white px-2.5 py-2 font-bold text-purple-950"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">Bệnh nhân / Ghi chú / Nguồn báo</span>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="Tên BN (nếu có)"
                      className="w-1/2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-semibold text-slate-900"
                    />
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="VD: NCC thiếu hàng / 11 suất..."
                      className="w-1/2 rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-semibold text-slate-900"
                    />
                  </div>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Nguồn:</span>
                  <select aria-label="Chọn giá trị lọc"
                    value={sourceChannel}
                    onChange={(e) => setSourceChannel(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800"
                  >
                    <option value="Zalo nhóm Bệnh lý">Zalo nhóm Bệnh lý</option>
                    <option value="Khoa Dinh dưỡng LS">Khoa Dinh dưỡng LS</option>
                    <option value="Khoa lâm sàng">Khoa lâm sàng</option>
                    <option value="NCC / Kho thực phẩm">NCC / Kho thực phẩm</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="max-md:min-h-11 min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-purple-700 hover:bg-purple-800 disabled:opacity-50 px-4 py-2 text-xs font-black text-white shadow-sm transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  {saving ? 'Đang phát cảnh báo...' : 'Phát cảnh báo tới Bếp & Giao nhận'}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {visibleChanges.map((item) => {
              const partyKey = mode === 'WARD_DELIVERY' ? 'delivery' : 'kitchen';
              const ackInfo = ackedMap[`${item.id}__${partyKey}`];
              const isAcked = Boolean(ackInfo);
              const q = Number(item.quantity) || 0;

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-2.5 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    isAcked
                      ? 'border-slate-200 bg-slate-50/70'
                      : item.isSwap
                        ? 'border-purple-300 bg-purple-50/50'
                        : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <div className="min-w-0 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-black ${item.pillClass}`}>
                        {item.shortLabel}
                      </span>
                      {item.isLateChange && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 text-white px-2 py-0.5 text-xs font-black">
                          <ShieldAlert className="w-3 h-3" /> SÁT GIỜ
                        </span>
                      )}
                      <span className="font-black text-slate-900 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-sky-700" />
                        {item.department_name}
                      </span>
                      <span className="text-slate-600 font-semibold">· {item.meal_type}</span>
                      {q !== 0 && (
                        <span className={`font-mono font-black px-2 py-0.5 rounded border text-xs ${
                          q < 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {q > 0 ? `+${q} suất` : `${q} suất`}
                        </span>
                      )}
                    </div>

                    {(item.fromItem || item.toItem) && (
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900 bg-white/80 rounded-lg px-2.5 py-1 border border-slate-200/80">
                        <Utensils className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                        <span className="line-through text-slate-500">{item.fromItem || 'Món cũ'}</span>
                        <span className="text-purple-700 font-black">→</span>
                        <span className="text-purple-950 font-black">{item.toItem || 'Món mới'}</span>
                      </div>
                    )}

                    <div className="text-xs text-slate-700 break-words">{item.displayReason}</div>
                  </div>

                  {mode !== 'QA_MANAGER' && (
                    <div className="shrink-0 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => handleAcknowledgeChange(item)}
                        className={`max-md:min-h-11 min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                          isAcked
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                            : 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isAcked
                          ? `Đã nắm (${ackInfo.ackedAt})`
                          : mode === 'WARD_DELIVERY'
                            ? 'Giao nhận đã nắm'
                            : 'Bếp đã nắm'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {visibleChanges.length === 0 && !loading && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs text-slate-500 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Chưa có cảnh báo Đổi món / Đổi nguyên liệu / Biến động nào cho bộ lọc hiện tại.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
