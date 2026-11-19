import React, { useEffect, useMemo, useState } from 'react';
import {
  Truck, CheckCircle2, Clock, Thermometer, Building2,
  RefreshCw, Calendar, UserCheck, ChevronRight, ArrowLeft, ShieldCheck, Route, Lock, Unlock
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { CLINICAL_MEAL_SESSIONS, parseHospitalDietCode } from '../clinical-meals/hospitalDietCatalog.mjs';

const SLOT_LABELS = {
  SESSION_01: 'Sáng chính (06h)',
  SESSION_02: 'Phụ sáng (09h)',
  SESSION_03: 'Trưa chính (11h)',
  SESSION_04: 'Phụ chiều (15h)',
  SESSION_05: 'Chiều chính (17h)',
  SESSION_06: 'Tối / Sonde (21h)',
};

const SLOT_SHORT = {
  SESSION_01: '06h Sáng',
  SESSION_02: '09h Phụ',
  SESSION_03: '11h Trưa',
  SESSION_04: '15h Phụ',
  SESSION_05: '17h Chiều',
  SESSION_06: '21h Tối',
};

const SHIFT_COURIER_CODE_KEY = 'hnm.ward_delivery.courier_code';
const SHIFT_COURIER_NAME_KEY = 'hnm.ward_delivery.courier_name';

const detectNearestSlotCode = () => {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const candidates = [
    { code: 'SESSION_01', target: 6 * 60 },
    { code: 'SESSION_02', target: 9 * 60 },
    { code: 'SESSION_03', target: 11 * 60 + 30 },
    { code: 'SESSION_04', target: 15 * 60 },
    { code: 'SESSION_05', target: 17 * 60 + 30 },
    { code: 'SESSION_06', target: 21 * 60 },
  ];
  let best = 'ALL';
  let minDiff = 90;
  for (const c of candidates) {
    const diff = Math.abs(mins - c.target);
    if (diff <= minDiff) {
      minDiff = diff;
      best = c.code;
    }
  }
  return best;
};

// Tự động trích xuất Tầng / Khu / Buồng từ chuỗi room_bed (VD: "BB 3B - 245 (HS) - Giường số 24 [HSTC 2]")
const extractFloorAndRoomCue = (roomBedStr) => {
  const raw = String(roomBedStr || '').trim();
  if (!raw) return { floorCue: '', roomNum: 999999, bedNum: 999999 };

  const bracketMatch = raw.match(/\[([^\]]+)\]/);
  const floorCodeMatch = raw.match(/([1-9][A-Z0-9]{0,2})/i);
  const roomMatch = raw.match(/(?:buồng|phòng|p\.?|b\.?|\s-\s*)\s*([0-9]{1,4})/i);
  const bedMatch = raw.match(/(?:giường|cáng|g\.?|số)\s*([0-9]{1,4})/i);

  const floorParts = [];
  if (floorCodeMatch) floorParts.push(floorCodeMatch[1].toUpperCase());
  if (roomMatch) floorParts.push(`Buồng ${roomMatch[1]}`);
  if (!floorParts.length && bracketMatch) floorParts.push(bracketMatch[1].trim());

  return {
    floorCue: floorParts.join(' · ') || raw.slice(0, 28),
    roomNum: roomMatch ? parseInt(roomMatch[1], 10) : 999999,
    bedNum: bedMatch ? parseInt(bedMatch[1], 10) : 999999,
  };
};

// Sắp xếp bệnh nhân theo lộ trình giao: Khu/Tầng -> Số Buồng -> Số Giường
const sortPatientsByRoute = (list = []) => {
  return [...list].sort((a, b) => {
    const ra = extractFloorAndRoomCue(a.roomBed);
    const rb = extractFloorAndRoomCue(b.roomBed);
    if (ra.floorCue !== rb.floorCue) return ra.floorCue.localeCompare(rb.floorCue, 'vi');
    if (ra.roomNum !== rb.roomNum) return ra.roomNum - rb.roomNum;
    if (ra.bedNum !== rb.bedNum) return ra.bedNum - rb.bedNum;
    return String(a.patientName || '').localeCompare(String(b.patientName || ''), 'vi');
  });
};

export default function MobileWardDeliveryView() {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedSession, setSelectedSession] = useState(() => detectNearestSlotCode());
  const [orders, setOrders] = useState([]);
  const [completedSlips, setCompletedSlips] = useState({});
  const [deptReceiverSuggestions, setDeptReceiverSuggestions] = useState({});
  const [loading, setLoading] = useState(false);

  const [activeSelection, setActiveSelection] = useState(null);
  const [floorLabel, setFloorLabel] = useState('');
  const [actualTime, setActualTime] = useState(() => {
    const now = new Date();
    return now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  });
  const [tempValue, setTempValue] = useState('65°C');
  const [courierCode, setCourierCode] = useState(() => {
    try {
      return sessionStorage.getItem(SHIFT_COURIER_CODE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [verifiedCourierName, setVerifiedCourierName] = useState(() => {
    try {
      return sessionStorage.getItem(SHIFT_COURIER_NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [receivedBy, setReceivedBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inspectedCode, setInspectedCode] = useState(null);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeInputModal, setCodeInputModal] = useState('');
  const [pendingAfterCode, setPendingAfterCode] = useState(null);

  const saveCourierSession = (codeVal, nameVal) => {
    try {
      if (codeVal) sessionStorage.setItem(SHIFT_COURIER_CODE_KEY, codeVal);
      else sessionStorage.removeItem(SHIFT_COURIER_CODE_KEY);
      if (nameVal) sessionStorage.setItem(SHIFT_COURIER_NAME_KEY, nameVal);
      else sessionStorage.removeItem(SHIFT_COURIER_NAME_KEY);
    } catch {
      // bỏ qua nếu trình duyệt chặn sessionStorage
    }
  };

  const handleClearCourierSession = () => {
    setCourierCode('');
    setVerifiedCourierName('');
    saveCourierSession('', '');
    setActiveSelection(null);
    toast.info('Đã xóa mã nhân viên giao của phiên hiện tại.');
  };

  const loadDeliveryData = async () => {
    setLoading(true);
    try {
      const [ordRes, slipRes] = await Promise.all([
        supabase
          .from('hnm_therapeutic_orders')
          .select('id, order_date, department, patient_name, room_bed, quantity, status, meal_session, hospital_diet_code, diet_code')
          .eq('order_date', selectedDate),
        supabase
          .from('hnm_handover_slips')
          .select('*')
          .eq('handover_date', selectedDate),
      ]);

      if (ordRes.error) throw ordRes.error;
      setOrders(ordRes.data || []);

      const slipMap = {};
      const deptRecMap = {};
      (slipRes.data || []).forEach((s) => {
        slipMap[`${s.department_name}__${s.meal_session || 'ALL'}`] = s;
        if (s.department_name && s.received_by && s.received_by.trim()) {
          if (!deptRecMap[s.department_name]) deptRecMap[s.department_name] = [];
          const cleanR = s.received_by.trim();
          if (!deptRecMap[s.department_name].includes(cleanR)) {
            deptRecMap[s.department_name].push(cleanR);
          }
        }
      });
      setCompletedSlips(slipMap);
      setDeptReceiverSuggestions(deptRecMap);
    } catch (err) {
      toast.error('Lỗi tải danh sách giao nhận: ' + (err?.message || 'Không xác định'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveryData();
  }, [selectedDate]);

  const wardCards = useMemo(() => {
    const deptMap = {};

    (orders || []).forEach((o) => {
      if (['Cancelled', 'CANCELLED'].includes(o.status)) return;
      const qty = Number(o.quantity) || 0;
      if (qty <= 0) return;

      const dept = o.department || 'Khoa lâm sàng';
      const sess = o.meal_session || 'SESSION_01';

      if (!deptMap[dept]) {
        deptMap[dept] = {
          deptName: dept,
          totalAllMeals: 0,
          slots: {},
        };
      }

      deptMap[dept].totalAllMeals += qty;

      if (!deptMap[dept].slots[sess]) {
        deptMap[dept].slots[sess] = {
          slotCode: sess,
          slotTitle: SLOT_LABELS[sess] || CLINICAL_MEAL_SESSIONS.find((x) => x.sessionCode === sess)?.label || sess,
          slotShort: SLOT_SHORT[sess] || sess,
          totalMeals: 0,
          deliveredMeals: 0,
          orderIds: [],
          dietMap: {},
          dietPatients: {},
        };
      }

      const codeMeta = parseHospitalDietCode(o.hospital_diet_code || o.diet_code || 'BT01');
      const shortCode = codeMeta.baseCode || 'BT01';
      deptMap[dept].slots[sess].totalMeals += qty;
      if (['Delivered', 'DELIVERED'].includes(o.status)) {
        deptMap[dept].slots[sess].deliveredMeals += qty;
      }
      if (o.id) deptMap[dept].slots[sess].orderIds.push(o.id);
      deptMap[dept].slots[sess].dietMap[shortCode] = (deptMap[dept].slots[sess].dietMap[shortCode] || 0) + qty;

      if (!deptMap[dept].slots[sess].dietPatients[shortCode]) {
        deptMap[dept].slots[sess].dietPatients[shortCode] = [];
      }
      const roomStr = o.room_bed || 'Chưa ghi buồng/giường';
      const cue = extractFloorAndRoomCue(roomStr);
      deptMap[dept].slots[sess].dietPatients[shortCode].push({
        id: o.id,
        patientName: o.patient_name || 'Bệnh nhân',
        roomBed: roomStr,
        floorCue: cue.floorCue,
        fullCode: o.hospital_diet_code || o.diet_code || shortCode,
        qty,
      });
    });

    const sessionOrder = ['SESSION_01', 'SESSION_02', 'SESSION_03', 'SESSION_04', 'SESSION_05', 'SESSION_06'];

    return Object.values(deptMap)
      .map((deptObj) => {
        const allSlotsSorted = sessionOrder
          .filter((code) => deptObj.slots[code])
          .map((code) => {
            const sl = deptObj.slots[code];
            const slipExact = completedSlips[`${deptObj.deptName}__${code}`];
            const slipAll = completedSlips[`${deptObj.deptName}__ALL`];
            const isDone =
              Boolean(slipExact) ||
              Boolean(slipAll) ||
              (sl.totalMeals > 0 && sl.deliveredMeals >= sl.totalMeals);

            const sortedPatientsByDiet = {};
            Object.entries(sl.dietPatients || {}).forEach(([dCode, pArr]) => {
              sortedPatientsByDiet[dCode] = sortPatientsByRoute(pArr);
            });

            return {
              ...sl,
              isDone,
              slipInfo: slipExact || slipAll || null,
              dietPatients: sortedPatientsByDiet,
              dietTags: Object.entries(sl.dietMap).map(([c, q]) => ({
                code: c,
                qty: q,
                label: `${c}: ${q}`,
                patients: sortedPatientsByDiet[c] || [],
              })),
            };
          });

        const visibleSlots =
          selectedSession === 'ALL'
            ? allSlotsSorted
            : allSlotsSorted.filter((s) => s.slotCode === selectedSession);

        const displayedMeals = visibleSlots.reduce((sum, s) => sum + s.totalMeals, 0);
        const deliveredMeals = visibleSlots.reduce((sum, s) => {
          const doneQty = s.isDone ? s.totalMeals : Math.min(s.totalMeals, Number(s.deliveredMeals) || 0);
          return sum + doneQty;
        }, 0);
        const pendingMeals = Math.max(0, displayedMeals - deliveredMeals);
        const allVisibleDone = visibleSlots.length > 0 && visibleSlots.every((s) => s.isDone);

        return {
          deptName: deptObj.deptName,
          totalAllMeals: deptObj.totalAllMeals,
          displayedMeals,
          deliveredMeals,
          pendingMeals,
          allSlotsSorted,
          visibleSlots,
          allVisibleDone,
        };
      })
      .filter((card) => card.visibleSlots.length > 0);
  }, [orders, selectedSession, completedSlips]);

  const deliveryStats = useMemo(() => {
    let totalMeals = 0;
    let deliveredMeals = 0;

    wardCards.forEach((card) => {
      totalMeals += card.displayedMeals;
      (card.visibleSlots || []).forEach((slot) => {
        if (slot.isDone) {
          deliveredMeals += slot.totalMeals;
        } else {
          deliveredMeals += Math.min(slot.totalMeals, Number(slot.deliveredMeals) || 0);
        }
      });
    });

    const pendingMeals = Math.max(0, totalMeals - deliveredMeals);
    const totalWards = wardCards.length;
    const completedWards = wardCards.filter((c) => c.allVisibleDone).length;
    const pendingWards = wardCards.filter((c) => !c.allVisibleDone).length;
    return { totalMeals, deliveredMeals, pendingMeals, totalWards, completedWards, pendingWards };
  }, [wardCards]);

  const totalMealsInCurrentFilter = deliveryStats.totalMeals;

  const activeConfirmPayload = useMemo(() => {
    if (!activeSelection) return null;
    const card = wardCards.find((w) => w.deptName === activeSelection.deptName);
    if (!card) return null;

    if (activeSelection.slotCode === 'ALL_SLOTS') {
      const mergedDiets = {};
      const allIds = [];
      const allPatients = [];
      card.visibleSlots.forEach((s) => {
        allIds.push(...s.orderIds);
        allPatients.push(...Object.values(s.dietPatients || {}).flat());
        Object.entries(s.dietMap).forEach(([k, v]) => {
          mergedDiets[k] = (mergedDiets[k] || 0) + v;
        });
      });
      const existingSlipAll =
        completedSlips[`${card.deptName}__${selectedSession || 'ALL'}`] ||
        completedSlips[`${card.deptName}__ALL`] ||
        null;
      return {
        deptName: card.deptName,
        slotCode: selectedSession || 'ALL',
        slotTitle:
          selectedSession === 'ALL'
            ? `Tất cả khung giờ (${card.visibleSlots.length} khung)`
            : SLOT_LABELS[selectedSession] || selectedSession,
        totalMeals: card.displayedMeals,
        orderIds: allIds,
        dietTags: Object.entries(mergedDiets).map(([k, v]) => ({ code: k, qty: v, label: `${k}: ${v}` })),
        allSlotPatients: sortPatientsByRoute(allPatients),
        existingSlip: existingSlipAll,
      };
    }

    const slot = card.allSlotsSorted.find((s) => s.slotCode === activeSelection.slotCode);
    if (!slot) return null;
    return {
      deptName: card.deptName,
      slotCode: slot.slotCode,
      slotTitle: slot.slotTitle,
      totalMeals: slot.totalMeals,
      orderIds: slot.orderIds,
      dietTags: slot.dietTags,
      allSlotPatients: sortPatientsByRoute(Object.values(slot.dietPatients || {}).flat()),
      existingSlip: slot.slipInfo || null,
    };
  }, [activeSelection, wardCards, selectedSession]);

  const proceedOpenConfirmModal = (deptName, slotCode, focusCode = null) => {
    setActiveSelection({ deptName, slotCode });
    setInspectedCode(focusCode);
    setReceivedBy('');
    const now = new Date();
    setActualTime(now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));

    const card = wardCards.find((w) => w.deptName === deptName);
    if (card) {
      const sourceSlots = slotCode === 'ALL_SLOTS'
        ? card.visibleSlots
        : card.allSlotsSorted.filter((s) => s.slotCode === slotCode);
      const candidates = sortPatientsByRoute(sourceSlots.flatMap((s) => Object.values(s.dietPatients || {}).flat()));
      const matchedFirst = focusCode
        ? candidates.find((p) => {
            const meta = parseHospitalDietCode(p.fullCode || p.code || focusCode);
            return (meta.baseCode || p.fullCode) === focusCode || String(p.fullCode || '').startsWith(focusCode);
          }) || candidates[0]
        : candidates[0];
      if (matchedFirst?.roomBed) {
        setFloorLabel(extractFloorAndRoomCue(matchedFirst.roomBed).floorCue);
      } else {
        setFloorLabel('');
      }
    }
  };

  const openConfirmModal = (deptName, slotCode, focusCode = null) => {
    if (!courierCode.trim()) {
      setPendingAfterCode({ type: 'OPEN_MODAL', deptName, slotCode, focusCode });
      setCodeInputModal('');
      setShowCodeModal(true);
      return;
    }
    proceedOpenConfirmModal(deptName, slotCode, focusCode);
  };

  const handleSaveCodeModalSubmit = (e) => {
    e.preventDefault();
    const cleaned = codeInputModal.trim();
    if (!cleaned) {
      toast.warning('Vui lòng nhập mã nhân viên giao riêng của bạn.');
      return;
    }
    setCourierCode(cleaned);
    saveCourierSession(cleaned, verifiedCourierName);
    setShowCodeModal(false);
    setCodeInputModal('');
    const nextAction = pendingAfterCode;
    setPendingAfterCode(null);
    if (nextAction?.type === 'OPEN_MODAL') {
      proceedOpenConfirmModal(nextAction.deptName, nextAction.slotCode, nextAction.focusCode);
    }
  };

  const handleInspectDietCode = (codeKey, patientsList = []) => {
    const nextCode = inspectedCode === codeKey ? null : codeKey;
    setInspectedCode(nextCode);
    if (nextCode) {
      const filtered = sortPatientsByRoute(
        patientsList.filter((p) => {
          const meta = parseHospitalDietCode(p.fullCode || p.code || nextCode);
          return (meta.baseCode || p.fullCode) === nextCode || String(p.fullCode || '').startsWith(nextCode);
        })
      );
      if (filtered[0]?.roomBed) {
        setFloorLabel(extractFloorAndRoomCue(filtered[0].roomBed).floorCue);
      }
    }
  };

  const handleConfirmSubmit = async (e) => {
    e.preventDefault();
    if (!activeConfirmPayload) return;
    if (!courierCode.trim()) {
      setCodeInputModal('');
      setShowCodeModal(true);
      return;
    }
    if (!receivedBy.trim()) {
      toast.warning('Vui lòng nhập họ tên người nhận suất ăn tại khoa.');
      return;
    }

    const prevSlip = activeConfirmPayload.existingSlip;
    if (prevSlip && prevSlip.status === 'COMPLETED') {
      const warnMsg = `Khung giờ này đã được chốt giao lúc ${prevSlip.actual_time || '--:--'} bởi ${prevSlip.delivered_by || 'NV giao'}, người nhận ${prevSlip.received_by || '---'}. Bạn có chắc muốn ghi đè cập nhật mới không?`;
      if (!window.confirm(warnMsg)) {
        return;
      }
    }

    setSubmitting(true);
    try {
      const { data: confirmedByName, error: rpcErr } = await supabase.rpc(
        'verify_and_confirm_ward_handover',
        {
          p_courier_code: courierCode.trim(),
          p_order_ids: activeConfirmPayload.orderIds || [],
          p_handover_date: selectedDate,
          p_department_name: activeConfirmPayload.deptName,
          p_meal_session: activeConfirmPayload.slotCode,
          p_floor_label: floorLabel.trim() || 'Theo buồng/giường',
          p_total_reported: Number(activeConfirmPayload.totalMeals) || 0,
          p_total_delivered: Number(activeConfirmPayload.totalMeals) || 0,
          p_actual_time: actualTime,
          p_delivery_temp: tempValue,
          p_received_by: receivedBy.trim(),
        }
      );
      if (rpcErr) throw rpcErr;

      const resolvedName = confirmedByName || verifiedCourierName || courierCode.trim();
      setVerifiedCourierName(resolvedName);
      saveCourierSession(courierCode.trim(), resolvedName);

      toast.success(
        `Đã xác nhận giao ${activeConfirmPayload.totalMeals} suất (${activeConfirmPayload.slotTitle}) — Người giao: ${resolvedName}!`
      );
      setActiveSelection(null);
      setInspectedCode(null);
      await loadDeliveryData();
    } catch (err) {
      toast.error('Lỗi xác thực / lưu bàn giao: ' + (err?.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-3 sm:p-5 font-sans">
      <div className="mb-4 rounded-2xl bg-slate-900 p-3.5 sm:p-4 text-white shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black leading-tight">
                Giao nhận theo 6 Khung giờ
              </h1>
              <p className="text-xs text-slate-300 leading-snug">
                Tổng: <strong className="text-white">{deliveryStats.totalMeals}</strong> suất ·{' '}
                Đã giao: <strong className="text-emerald-400">{deliveryStats.deliveredMeals}</strong> ·{' '}
                Còn chờ: <strong className="text-amber-300">{deliveryStats.pendingMeals}</strong> ·{' '}
                Khoa chờ: <strong className="text-amber-300">{deliveryStats.pendingWards}/{deliveryStats.totalWards}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadDeliveryData}
            disabled={loading}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700"
            aria-label="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs border border-slate-700">
            <Calendar className="w-3.5 h-3.5 text-sky-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-bold text-white outline-none"
            />
          </div>
          {courierCode ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 border border-emerald-700 px-3 py-1.5 text-[11px] font-bold text-emerald-300">
              <span>
                NV giao: {verifiedCourierName || `Mã ${courierCode}`}
              </span>
              <button
                type="button"
                onClick={handleClearCourierSession}
                className="underline text-amber-300 hover:text-amber-200"
              >
                Đổi mã
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setCodeInputModal('');
                setShowCodeModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500 bg-amber-950/90 px-3 py-1.5 text-[11px] font-extrabold text-amber-300 hover:bg-amber-900"
            >
              <Lock className="w-3.5 h-3.5" /> Nhập mã NV giao
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            ['ALL', 'Tất cả'],
            ['SESSION_01', '06h Sáng'],
            ['SESSION_02', '09h Phụ'],
            ['SESSION_03', '11h Trưa'],
            ['SESSION_04', '15h Phụ'],
            ['SESSION_05', '17h Chiều'],
            ['SESSION_06', '21h Tối'],
          ].map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setSelectedSession(code)}
              className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                selectedSession === code
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeConfirmPayload ? (
        <form
          onSubmit={handleConfirmSubmit}
          className="rounded-2xl border-2 border-emerald-500 bg-white p-4 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <button
              type="button"
              onClick={() => {
                setActiveSelection(null);
                setInspectedCode(null);
              }}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-2 text-xs font-extrabold text-slate-800"
            >
              <ArrowLeft className="w-4 h-4" /> Quay lại
            </button>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
              {activeConfirmPayload.totalMeals} suất · {activeConfirmPayload.slotTitle}
            </span>
          </div>

          <div>
            <h2 className="text-lg font-black text-slate-900 leading-snug">
              {activeConfirmPayload.deptName}
            </h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {activeConfirmPayload.dietTags.map((tagObj) => {
                const isObj = typeof tagObj === 'object' && tagObj !== null;
                const codeKey = isObj ? tagObj.code : String(tagObj).split(':')[0].trim();
                const labelText = isObj ? tagObj.label : String(tagObj);
                const isSelectedCode = inspectedCode === codeKey;
                return (
                  <button
                    key={labelText}
                    type="button"
                    onClick={() => handleInspectDietCode(codeKey, activeConfirmPayload.allSlotPatients || [])}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-mono font-bold transition ${
                      isSelectedCode
                        ? 'bg-sky-700 text-white border-sky-800 shadow-sm'
                        : 'bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-100'
                    }`}
                  >
                    {labelText} · Lộ trình phòng/giường
                  </button>
                );
              })}
            </div>

            {inspectedCode && (
              <div className="mt-3 rounded-xl border-2 border-sky-300 bg-sky-50/80 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-950 uppercase flex items-center gap-1">
                    <Route className="w-3.5 h-3.5 text-sky-700" /> Lộ trình giao mã {inspectedCode} (Tầng → Buồng → Giường)
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectedCode(null)}
                    className="text-[11px] font-bold text-sky-700 underline"
                  >
                    Đóng
                  </button>
                </div>
                <div className="divide-y divide-sky-200/70 text-xs">
                  {(activeConfirmPayload.allSlotPatients || [])
                    .filter((p) => {
                      const meta = parseHospitalDietCode(p.fullCode || p.code || inspectedCode);
                      return (meta.baseCode || p.fullCode) === inspectedCode || String(p.fullCode || '').startsWith(inspectedCode);
                    })
                    .map((p, idx) => (
                      <div key={p.id || idx} className="py-2 flex flex-col gap-0.5">
                        <div className="font-black text-slate-900">
                          {idx + 1}. {p.patientName}{' '}
                          <span className="font-mono text-sky-800">({p.fullCode})</span> · SL: {p.qty}
                        </div>
                        <div className="text-slate-700 font-semibold">
                          Vị trí giao: <span className="text-rose-700 font-black">{p.roomBed}</span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-sky-600" /> Tầng / Buồng giao (Tự gợi ý theo lộ trình)
              </span>
              <input
                type="text"
                value={floorLabel}
                onChange={(e) => setFloorLabel(e.target.value)}
                placeholder="VD: 3B · Buồng 245 hoặc 4E+4F"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-600" /> Giờ giao thực tế
              </span>
              <input
                type="text"
                value={actualTime}
                onChange={(e) => setActualTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono font-bold text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-rose-600" /> Nhiệt độ bàn giao
              </span>
              <input
                type="text"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Mã NV giao riêng *</span>
              <input
                type="password"
                value={courierCode}
                onChange={(e) => {
                  const val = e.target.value;
                  setCourierCode(val);
                  saveCourierSession(val.trim(), verifiedCourierName);
                }}
                placeholder="Nhập mã riêng (VD: 1001)..."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono font-bold text-slate-900"
              />
              {verifiedCourierName && (
                <span className="block text-[11px] font-bold text-emerald-700">
                  Đã xác thực: {verifiedCourierName}
                </span>
              )}
            </label>
          </div>

          <div className="space-y-1.5 text-xs">
            <label className="block space-y-1">
              <span className="font-extrabold text-slate-900 flex items-center gap-1">
                <UserCheck className="w-4 h-4 text-emerald-600" /> Người nhận suất ăn tại khoa *
              </span>
              <input
                type="text"
                required
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
                placeholder="Nhập hoặc chọn điều dưỡng / người nhận tại khoa..."
                className="min-h-[46px] w-full rounded-xl border-2 border-emerald-400 bg-emerald-50/30 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>
            {(deptReceiverSuggestions[activeConfirmPayload.deptName] || []).length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] font-semibold text-slate-500">Gợi ý người nhận khoa:</span>
                {(deptReceiverSuggestions[activeConfirmPayload.deptName] || []).map((recName) => (
                  <button
                    key={recName}
                    type="button"
                    onClick={() => setReceivedBy(recName)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      receivedBy === recName
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-slate-100 hover:bg-emerald-50 text-slate-800 border-slate-300'
                    }`}
                  >
                    {recName}
                  </button>
                ))}
              </div>
            )}
            {activeConfirmPayload.existingSlip?.status === 'COMPLETED' && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900">
                Đã chốt trước đó lúc {activeConfirmPayload.existingSlip.actual_time || '--:--'} · Người giao: {activeConfirmPayload.existingSlip.delivered_by || '---'} · Người nhận: {activeConfirmPayload.existingSlip.received_by || '---'}. Lưu lại sẽ ghi đè biên bản cũ.
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-3 text-sm font-black text-white shadow-sm transition"
          >
            <ShieldCheck className="w-5 h-5" />
            {submitting ? 'Đang lưu...' : 'XÁC NHẬN ĐÃ GIAO'}
          </button>
        </form>
      ) : (
        <div className="space-y-3">
          {wardCards.map((card) => (
            <div
              key={card.deptName}
              className={`rounded-2xl border-2 p-3.5 shadow-sm space-y-3 ${
                card.allVisibleDone ? 'border-emerald-200 bg-emerald-50/60' : 'border-white bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                      {card.deptName}
                    </h2>
                    {card.allVisibleDone ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                        <CheckCircle2 className="w-3 h-3" /> Đã giao
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-black text-white">
                        Chờ giao
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 font-medium">
                    Tổng cả ngày: <strong>{card.totalAllMeals}</strong> suất ·{' '}
                    Đã giao: <strong className="text-emerald-700">{card.deliveredMeals}</strong> ·{' '}
                    Còn chờ: <strong className="text-amber-700">{card.pendingMeals}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openConfirmModal(card.deptName, 'ALL_SLOTS', null)}
                  className="shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800 px-3 py-2 text-center text-white transition"
                >
                  <div className="text-base font-black leading-none">{card.displayedMeals}</div>
                  <div className="text-[9px] font-bold uppercase text-emerald-400 mt-0.5">GIAO ĐỢT</div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {card.visibleSlots.map((slot) => (
                  <button
                    key={slot.slotCode}
                    type="button"
                    onClick={() => openConfirmModal(card.deptName, slot.slotCode, null)}
                    className={`w-full text-left rounded-xl border p-2.5 transition flex items-center justify-between gap-2 ${
                      slot.isDone
                        ? 'border-emerald-200 bg-emerald-100/60'
                        : 'border-slate-200 bg-slate-50 hover:border-sky-300 hover:bg-sky-50/40'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-slate-900">
                          {slot.slotTitle}
                        </span>
                        {slot.isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {slot.dietTags.map((tagObj) => {
                          const isObj = typeof tagObj === 'object' && tagObj !== null;
                          const codeKey = isObj ? tagObj.code : String(tagObj).split(':')[0].trim();
                          const labelText = isObj ? tagObj.label : String(tagObj);
                          return (
                            <span
                              key={labelText}
                              onClick={(e) => {
                                e.stopPropagation();
                                openConfirmModal(card.deptName, slot.slotCode, codeKey);
                              }}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  openConfirmModal(card.deptName, slot.slotCode, codeKey);
                                }
                              }}
                              className="rounded bg-white hover:bg-sky-100 border border-slate-200 hover:border-sky-300 px-2 py-0.5 text-[10px] font-mono font-bold text-slate-800 hover:text-sky-900 cursor-pointer transition"
                            >
                              {labelText}
                            </span>
                          );
                        })}
                      </div>
                      {slot.slipInfo?.received_by && (
                        <div className="text-[10px] font-bold text-emerald-800">
                          Nhận: {slot.slipInfo.received_by} ({slot.slipInfo.actual_time || ''})
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-black text-slate-900">
                        {slot.totalMeals} suất
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}

          {wardCards.length === 0 && !loading && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Chưa có suất ăn nào cho ngày <strong>{selectedDate}</strong> hoặc khung giờ đã chọn.
            </div>
          )}
        </div>
      )}

      {showCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveCodeModalSubmit}
            className="w-full max-w-sm rounded-2xl border-2 border-amber-400 bg-white p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Mã nhân viên giao riêng</h3>
                <p className="text-xs text-slate-500">
                  Nhập mã cá nhân để Supabase đối chiếu &amp; ghi đúng tên người giao vào biên bản.
                </p>
              </div>
            </div>

            <input
              type="password"
              autoFocus
              value={codeInputModal}
              onChange={(e) => setCodeInputModal(e.target.value)}
              placeholder="Nhập mã NV giao (VD: 1001)..."
              className="min-h-[46px] w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-center text-base font-mono font-black tracking-widest text-slate-900 outline-none focus:border-amber-500"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCodeModal(false);
                  setPendingAfterCode(null);
                  setCodeInputModal('');
                }}
                className="min-h-[42px] flex-1 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-2 text-xs font-extrabold text-slate-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="min-h-[42px] flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-2 text-xs font-extrabold text-white"
              >
                Tiếp tục
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
