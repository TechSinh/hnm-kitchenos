import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Truck, CheckCircle2, Clock, Thermometer, Building2,
  RefreshCw, Calendar, UserCheck, ChevronRight, ArrowLeft, ShieldCheck, Route, Lock,
  AlertTriangle, Zap, PenTool, RotateCcw, Layers, KeyRound, PhoneCall, X
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { CLINICAL_MEAL_SESSIONS, parseHospitalDietCode } from './hospitalDietCatalog.mjs';
import { decodeChangeRecord } from '../kitchen/mealSwapAndAlertHelper.mjs';

export const ALLOWED_COURIER_CODES = Array.from(
  { length: 10 },
  (_, i) => `GNBL${String(i + 1).padStart(2, '0')}`
);

const SLOT_LABELS = {
  SESSION_01: 'SÃ¡ng chÃ­nh (06h)',
  SESSION_02: 'Phá»¥ sÃ¡ng (09h)',
  SESSION_03: 'TrÆ°a chÃ­nh (11h)',
  SESSION_04: 'Phá»¥ chiá»u (15h)',
  SESSION_05: 'Chiá»u chÃ­nh (17h)',
  SESSION_06: 'Tá»‘i / Sonde (21h)',
};

const SHIFT_COURIER_CODE_KEY = 'hnm.ward_delivery.courier_code';
const SHIFT_COURIER_NAME_KEY = 'hnm.ward_delivery.courier_name';
const DELIVERY_CREDS_KEY = 'hnm.ward_delivery.credentials_v1';

const SLOT_SLA_WINDOWS = {
  SESSION_01: { targetLabel: '05:45 - 06:00', startMinutes: 5 * 60 + 45, deadlineMinutes: 6 * 60 },
  SESSION_02: { targetLabel: '08:45 - 09:00', startMinutes: 8 * 60 + 45, deadlineMinutes: 9 * 60 },
  SESSION_03: { targetLabel: '10:45 - 11:00', startMinutes: 10 * 60 + 45, deadlineMinutes: 11 * 60 },
  SESSION_04: { targetLabel: '14:45 - 15:00', startMinutes: 14 * 60 + 45, deadlineMinutes: 15 * 60 },
  SESSION_05: { targetLabel: '17:00 - 17:15', startMinutes: 17 * 60, deadlineMinutes: 17 * 60 + 15 },
  SESSION_06: { targetLabel: '20:45 - 21:00', startMinutes: 20 * 60 + 45, deadlineMinutes: 21 * 60 },
};

const normalizeCourierCode = (raw) => String(raw || '').trim().toUpperCase();
const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '');
const isAllowedCourierCode = (rawCode) => ALLOWED_COURIER_CODES.includes(normalizeCourierCode(rawCode));

const readDeliveryCreds = () => {
  try {
    const raw = window.localStorage.getItem(DELIVERY_CREDS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeDeliveryCreds = (map) => {
  try {
    window.localStorage.setItem(DELIVERY_CREDS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
};

const getSlotSlaBadge = (slotCode, isDone) => {
  if (isDone) {
    return { text: 'ÄÃ£ hoÃ n táº¥t', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
  }
  const win = SLOT_SLA_WINDOWS[slotCode];
  if (!win) {
    return { text: 'Chá» giao', cls: 'bg-amber-100 text-amber-900 border-amber-300' };
  }
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  if (nowMins > win.deadlineMinutes) {
    return { text: `Trá»… má»‘c (${win.targetLabel})`, cls: 'bg-rose-100 text-rose-800 border-rose-300' };
  }
  if (nowMins >= win.startMinutes && nowMins <= win.deadlineMinutes) {
    return { text: `Giá» vÃ ng (${win.targetLabel})`, cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' };
  }
  if (win.startMinutes - nowMins <= 30) {
    return { text: `Sáº¯p tá»›i (${win.targetLabel})`, cls: 'bg-amber-100 text-amber-900 border-amber-300' };
  }
  return { text: `ChÆ°a tá»›i giá» (${win.targetLabel})`, cls: 'bg-slate-100 text-slate-600 border-slate-300' };
};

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

const extractFloorAndRoomCue = (roomBedStr) => {
  const raw = String(roomBedStr || '').trim();
  if (!raw) return { floorGroup: 'Táº§ng khÃ¡c / ChÆ°a xáº¿p', floorCue: '', roomNum: 999999, bedNum: 999999 };

  const bracketMatch = raw.match(/\[([^\]]+)\]/);
  const floorCodeMatch = raw.match(/(?:^|\s|BB\s*)([1-9][A-Z0-9]{0,2})(?:\s|-|$)/i);
  const roomMatch = raw.match(/(?:buá»“ng|phÃ²ng|p\.?|b\.?|\s-\s*)\s*([0-9]{1,4})/i);
  const bedMatch = raw.match(/(?:giÆ°á»ng|cÃ¡ng|g\.?|sá»‘)\s*([0-9]{1,4})/i);

  const floorCode = floorCodeMatch ? floorCodeMatch[1].toUpperCase() : '';
  const floorNumMatch = floorCode.match(/^([1-9])/);
  const floorGroup = floorNumMatch ? `Táº§ng ${floorNumMatch[1]} (${floorCode})` : (bracketMatch ? bracketMatch[1].trim() : 'Khu lÃ¢m sÃ ng');

  const floorParts = [];
  if (floorCode) floorParts.push(floorCode);
  if (roomMatch) floorParts.push(`Buá»“ng ${roomMatch[1]}`);
  if (!floorParts.length && bracketMatch) floorParts.push(bracketMatch[1].trim());

  return {
    floorGroup,
    floorCue: floorParts.join(' Â· ') || raw.slice(0, 28),
    roomNum: roomMatch ? parseInt(roomMatch[1], 10) : 999999,
    bedNum: bedMatch ? parseInt(bedMatch[1], 10) : 999999,
  };
};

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
  const [recentAdjustments, setRecentAdjustments] = useState([]);
  const [completedSlips, setCompletedSlips] = useState({});
  const [deptReceiverSuggestions, setDeptReceiverSuggestions] = useState({});
  const [loading, setLoading] = useState(false);

  const [groupMode, setGroupMode] = useState('WARD');
  const [wardStatusFilter, setWardStatusFilter] = useState('PENDING_FIRST');

  const [activeSelection, setActiveSelection] = useState(null);
  const [floorLabel, setFloorLabel] = useState('');
  const [actualTime, setActualTime] = useState(() => {
    const now = new Date();
    return now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  });
  const [tempValue, setTempValue] = useState('65Â°C');

  const [credsMap, setCredsMap] = useState(() => readDeliveryCreds());
  const [courierCode, setCourierCode] = useState(() => {
    try {
      const savedCode = normalizeCourierCode(sessionStorage.getItem(SHIFT_COURIER_CODE_KEY) || '');
      return isAllowedCourierCode(savedCode) ? savedCode : '';
    } catch {
      return '';
    }
  });
  const [verifiedCourierName, setVerifiedCourierName] = useState(() => {
    try {
      const savedCode = normalizeCourierCode(sessionStorage.getItem(SHIFT_COURIER_CODE_KEY) || '');
      if (!isAllowedCourierCode(savedCode)) return '';
      return String(sessionStorage.getItem(SHIFT_COURIER_NAME_KEY) || '').trim();
    } catch {
      return '';
    }
  });

  const [receivedBy, setReceivedBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inspectedCode, setInspectedCode] = useState(null);

  const [authModalMode, setAuthModalMode] = useState(null); // null | 'LOGIN' | 'CHANGE_PASS' | 'FORGOT_PASS'
  const [codeInputModal, setCodeInputModal] = useState('');
  const [phoneInputModal, setPhoneInputModal] = useState('');
  const [passInputModal, setPassInputModal] = useState('');
  const [oldPassInputModal, setOldPassInputModal] = useState('');
  const [newPassInputModal, setNewPassInputModal] = useState('');
  const [confirmPassInputModal, setConfirmPassInputModal] = useState('');
  const [codeErrorModal, setCodeErrorModal] = useState('');
  const [pendingAfterCode, setPendingAfterCode] = useState(null);

  const sigCanvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const [hasSignature, setHasSignature] = useState(false);

  const clearSignaturePad = useCallback(() => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  }, []);

  const getCanvasPoint = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startSigDraw = (e) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    isDrawingRef.current = true;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pt = getCanvasPoint(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const moveSigDraw = (e) => {
    if (!isDrawingRef.current) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getCanvasPoint(e, canvas);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    setHasSignature(true);
  };

  const endSigDraw = () => {
    isDrawingRef.current = false;
  };

  const saveCourierSession = (codeVal, nameVal) => {
    try {
      if (codeVal && isAllowedCourierCode(codeVal)) {
        sessionStorage.setItem(SHIFT_COURIER_CODE_KEY, codeVal);
        if (nameVal) sessionStorage.setItem(SHIFT_COURIER_NAME_KEY, nameVal);
        else sessionStorage.removeItem(SHIFT_COURIER_NAME_KEY);
      } else {
        sessionStorage.removeItem(SHIFT_COURIER_CODE_KEY);
        sessionStorage.removeItem(SHIFT_COURIER_NAME_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const openDeliveryAuthModal = (mode, afterAction = null) => {
    setCodeErrorModal('');
    setCodeInputModal(courierCode || '');
    setPhoneInputModal(credsMap[courierCode]?.phone || '');
    setPassInputModal('');
    setOldPassInputModal('');
    setNewPassInputModal('');
    setConfirmPassInputModal('');
    if (afterAction) setPendingAfterCode(afterAction);
    setAuthModalMode(mode);
  };

  const handleClearCourierSession = () => {
    setCourierCode('');
    setVerifiedCourierName('');
    saveCourierSession('', '');
    setActiveSelection(null);
    toast.info('ÄÃ£ Ä‘Äƒng xuáº¥t mÃ£ NV giao cá»§a phiÃªn hiá»‡n táº¡i.');
  };

  const handleCourierCodeFieldChange = (rawVal) => {
    const cleaned = normalizeCourierCode(rawVal);
    setCourierCode(cleaned);
    if (!isAllowedCourierCode(cleaned)) {
      setVerifiedCourierName('');
      saveCourierSession('', '');
    } else {
      saveCourierSession(cleaned, verifiedCourierName);
    }
  };

  const loadDeliveryData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [ordRes, slipRes, adjRes] = await Promise.all([
        supabase
          .from('hnm_therapeutic_orders')
          .select('id, order_date, department, patient_name, room_bed, quantity, status, meal_session, hospital_diet_code, diet_code')
          .eq('order_date', selectedDate),
        supabase
          .from('hnm_handover_slips')
          .select('*')
          .eq('handover_date', selectedDate),
        supabase
          .from('hnm_meal_adjustments')
          .select('*')
          .eq('adjustment_date', selectedDate)
          .order('created_at', { ascending: false }),
      ]);

      if (ordRes.error) throw ordRes.error;
      setOrders(ordRes.data || []);
      setRecentAdjustments(adjRes.data || []);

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
      toast.error('Lá»—i táº£i danh sÃ¡ch giao nháº­n: ' + (err?.message || 'KhÃ´ng xÃ¡c Ä‘á»‹nh'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadDeliveryData(false);

    const channel = supabase
      .channel(`ward-delivery-realtime-${selectedDate}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' },
        () => loadDeliveryData(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_meal_adjustments' },
        () => loadDeliveryData(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_handover_slips' },
        () => loadDeliveryData(true)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedDate, loadDeliveryData]);

  const deptAlertsMap = useMemo(() => {
    const map = {};
    const nowMs = Date.now();
    (recentAdjustments || []).forEach((adj) => {
      const q = Number(adj.quantity) || 0;
      if (q === 0) return;
      const dept = adj.department_name || '';
      if (!dept) return;
      if (!map[dept]) map[dept] = [];
      const createdMs = adj.created_at ? new Date(adj.created_at).getTime() : 0;
      const isUrgent = createdMs > 0 && nowMs - createdMs <= 45 * 60 * 1000;
      const reasonStr = String(adj.reason || '');
      const bnMatch = /BN:\s*([^Â·]+)/i.exec(reasonStr);
      const patientLabel = bnMatch ? bnMatch[1].trim() : '';
      map[dept].push({
        id: adj.id,
        delta: q,
        mealType: adj.meal_type || '',
        patientName: patientLabel,
        isUrgent,
        timeLabel: createdMs
          ? new Date(createdMs).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : '',
      });
    });
    return map;
  }, [recentAdjustments]);

  const wardCards = useMemo(() => {
    const deptMap = {};

    (orders || []).forEach((o) => {
      if (['Cancelled', 'CANCELLED'].includes(o.status)) return;
      const qty = Number(o.quantity) || 0;
      if (qty <= 0) return;

      const dept = o.department || 'Khoa lÃ¢m sÃ ng';
      const sess = o.meal_session || 'SESSION_01';

      if (!deptMap[dept]) {
        deptMap[dept] = {
          deptName: dept,
          totalAllMeals: 0,
          floorCounts: {},
          slots: {},
        };
      }

      deptMap[dept].totalAllMeals += qty;

      if (!deptMap[dept].slots[sess]) {
        deptMap[dept].slots[sess] = {
          slotCode: sess,
          slotTitle: SLOT_LABELS[sess] || CLINICAL_MEAL_SESSIONS.find((x) => x.sessionCode === sess)?.label || sess,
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
      const roomStr = o.room_bed || 'ChÆ°a ghi buá»“ng/giÆ°á»ng';
      const cue = extractFloorAndRoomCue(roomStr);
      deptMap[dept].floorCounts[cue.floorGroup] = (deptMap[dept].floorCounts[cue.floorGroup] || 0) + qty;

      deptMap[dept].slots[sess].dietPatients[shortCode].push({
        id: o.id,
        patientName: o.patient_name || 'Bá»‡nh nhÃ¢n',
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

        const primaryFloor =
          Object.entries(deptObj.floorCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Khu lÃ¢m sÃ ng';

        return {
          deptName: deptObj.deptName,
          primaryFloor,
          totalAllMeals: deptObj.totalAllMeals,
          displayedMeals,
          deliveredMeals,
          pendingMeals,
          allSlotsSorted,
          visibleSlots,
          allVisibleDone,
          alerts: deptAlertsMap[deptObj.deptName] || [],
        };
      })
      .filter((card) => card.visibleSlots.length > 0);
  }, [orders, selectedSession, completedSlips, deptAlertsMap]);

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

  const filteredSortedCards = useMemo(() => {
    return wardCards
      .filter((card) => {
        if (wardStatusFilter === 'ONLY_PENDING') return !card.allVisibleDone;
        if (wardStatusFilter === 'ONLY_DONE') return card.allVisibleDone;
        return true;
      })
      .sort((a, b) => {
        if (wardStatusFilter === 'PENDING_FIRST') {
          if (a.allVisibleDone !== b.allVisibleDone) return a.allVisibleDone ? 1 : -1;
        }
        return a.deptName.localeCompare(b.deptName, 'vi');
      });
  }, [wardCards, wardStatusFilter]);

  const floorGroupedSections = useMemo(() => {
    const map = {};
    filteredSortedCards.forEach((card) => {
      const fKey = card.primaryFloor || 'Khu lÃ¢m sÃ ng';
      if (!map[fKey]) {
        map[fKey] = {
          floorName: fKey,
          totalMeals: 0,
          pendingMeals: 0,
          cards: [],
        };
      }
      map[fKey].totalMeals += card.displayedMeals;
      map[fKey].pendingMeals += card.pendingMeals;
      map[fKey].cards.push(card);
    });
    return Object.values(map).sort((a, b) => a.floorName.localeCompare(b.floorName, 'vi'));
  }, [filteredSortedCards]);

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
            ? `Táº¥t cáº£ khung giá» (${card.visibleSlots.length} khung)`
            : SLOT_LABELS[selectedSession] || selectedSession,
        totalMeals: card.displayedMeals,
        orderIds: allIds,
        dietTags: Object.entries(mergedDiets).map(([k, v]) => ({ code: k, qty: v, label: `${k}: ${v}` })),
        allSlotPatients: sortPatientsByRoute(allPatients),
        existingSlip: existingSlipAll,
        alerts: card.alerts || [],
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
      alerts: card.alerts || [],
    };
  }, [activeSelection, wardCards, selectedSession, completedSlips]);

  const proceedOpenConfirmModal = (deptName, slotCode, focusCode = null) => {
    setActiveSelection({ deptName, slotCode });
    setInspectedCode(focusCode);
    setHasSignature(false);
    const suggestions = deptReceiverSuggestions[deptName] || [];
    setReceivedBy(suggestions[0] || '');
    const now = new Date();
    setActualTime(now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
    setTempValue('65Â°C');

    const card = wardCards.find((w) => w.deptName === deptName);
    if (card) {
      const sourceSlots =
        slotCode === 'ALL_SLOTS'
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
    if (!isAllowedCourierCode(courierCode)) {
      openDeliveryAuthModal('LOGIN', { type: 'OPEN_MODAL', deptName, slotCode, focusCode });
      return;
    }
    proceedOpenConfirmModal(deptName, slotCode, focusCode);
  };

  const handleQuickAutoFill = () => {
    if (!activeConfirmPayload) return;
    const now = new Date();
    setActualTime(now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
    setTempValue('65Â°C');
    const suggestions = deptReceiverSuggestions[activeConfirmPayload.deptName] || [];
    if (!receivedBy.trim()) {
      setReceivedBy(suggestions[0] || 'Äiá»u dÆ°á»¡ng trá»±c khoa');
    }
    toast.success('ÄÃ£ Ä‘iá»n nhanh giá» giao chuáº©n & nhiá»‡t Ä‘á»™ 65Â°C!');
  };

  const handleSaveCodeModalSubmit = (e) => {
    e.preventDefault();
    const cleaned = normalizeCourierCode(codeInputModal);
    const phone = normalizePhone(phoneInputModal);
    const pass = String(passInputModal || '').trim();

    if (!isAllowedCourierCode(cleaned)) {
      setCodeErrorModal('MÃ£ khÃ´ng há»£p lá»‡. Chá»‰ cháº¥p nháº­n tá»« GNBL01 tá»›i GNBL10.');
      return;
    }
    if (phone.length < 9) {
      setCodeErrorModal('Vui lÃ²ng nháº­p sá»‘ Ä‘iá»‡n thoáº¡i cÃ¡ nhÃ¢n (tá»‘i thiá»ƒu 9 sá»‘).');
      return;
    }
    if (pass.length < 4) {
      setCodeErrorModal('Máº­t kháº©u cÃ¡ nhÃ¢n tá»‘i thiá»ƒu 4 kÃ½ tá»±.');
      return;
    }

    const existing = credsMap[cleaned];
    let nextCreds = credsMap;
    if (existing) {
      if (existing.phone && existing.phone !== phone) {
        setCodeErrorModal('Sá»‘ Ä‘iá»‡n thoáº¡i khÃ´ng khá»›p vá»›i mÃ£ NV giao nÃ y.');
        return;
      }
      if (existing.password !== pass) {
        setCodeErrorModal('Máº­t kháº©u khÃ´ng Ä‘Ãºng.');
        return;
      }
    } else {
      nextCreds = {
        ...credsMap,
        [cleaned]: { code: cleaned, phone, password: pass, updatedAt: new Date().toISOString() },
      };
      setCredsMap(nextCreds);
      writeDeliveryCreds(nextCreds);
    }

    setCourierCode(cleaned);
    setVerifiedCourierName('');
    saveCourierSession(cleaned, '');
    setAuthModalMode(null);
    setCodeInputModal('');
    setCodeErrorModal('');
    const nextAction = pendingAfterCode;
    setPendingAfterCode(null);
    if (nextAction?.type === 'OPEN_MODAL') {
      proceedOpenConfirmModal(nextAction.deptName, nextAction.slotCode, nextAction.focusCode);
    }
  };

  const handleChangeDeliveryPassword = (e) => {
    e.preventDefault();
    const cleaned = normalizeCourierCode(codeInputModal || courierCode);
    const phone = normalizePhone(phoneInputModal);
    const oldP = String(oldPassInputModal || '').trim();
    const newP = String(newPassInputModal || '').trim();
    const confirmP = String(confirmPassInputModal || '').trim();

    if (!isAllowedCourierCode(cleaned)) {
      setCodeErrorModal('MÃ£ NV giao pháº£i thuá»™c GNBL01â€“GNBL10.');
      return;
    }
    if (newP.length < 4) {
      setCodeErrorModal('Máº­t kháº©u má»›i tá»‘i thiá»ƒu 4 kÃ½ tá»±.');
      return;
    }
    if (newP !== confirmP) {
      setCodeErrorModal('XÃ¡c nháº­n máº­t kháº©u má»›i chÆ°a khá»›p.');
      return;
    }
    const existing = credsMap[cleaned];
    if (existing?.password && existing.password !== oldP) {
      setCodeErrorModal('Máº­t kháº©u hiá»‡n táº¡i khÃ´ng Ä‘Ãºng.');
      return;
    }

    const nextMap = {
      ...credsMap,
      [cleaned]: {
        code: cleaned,
        phone: phone || existing?.phone || '',
        password: newP,
        updatedAt: new Date().toISOString(),
      },
    };
    setCredsMap(nextMap);
    writeDeliveryCreds(nextMap);
    setAuthModalMode(null);
    toast.success(`ÄÃ£ Ä‘á»•i máº­t kháº©u cho ${cleaned}.`);
  };

  const handleResetDeliveryPasswordByPhone = (e) => {
    e.preventDefault();
    const cleaned = normalizeCourierCode(codeInputModal);
    const phone = normalizePhone(phoneInputModal);
    const newP = String(newPassInputModal || '').trim();
    const confirmP = String(confirmPassInputModal || '').trim();

    if (!isAllowedCourierCode(cleaned)) {
      setCodeErrorModal('Nháº­p Ä‘Ãºng mÃ£ NV giao (GNBL01â€“GNBL10).');
      return;
    }
    if (phone.length < 9) {
      setCodeErrorModal('Nháº­p Ä‘Ãºng sá»‘ Ä‘iá»‡n thoáº¡i cÃ¡ nhÃ¢n Ä‘Ã£ Ä‘Äƒng kÃ½.');
      return;
    }

    const existing = credsMap[cleaned];
    if (!existing) {
      setCodeErrorModal('MÃ£ NV giao nÃ y chÆ°a kÃ­ch hoáº¡t. Chá»n tab "VÃ o ca" Ä‘á»ƒ táº¡o láº§n Ä‘áº§u.');
      return;
    }
    if (normalizePhone(existing.phone) !== phone) {
      setCodeErrorModal('MÃ£ NV giao vÃ  Sá»‘ Ä‘iá»‡n thoáº¡i khÃ´ng khá»›p nhau.');
      return;
    }
    if (newP.length < 4) {
      setCodeErrorModal('Máº­t kháº©u má»›i tá»‘i thiá»ƒu 4 kÃ½ tá»±.');
      return;
    }
    if (newP !== confirmP) {
      setCodeErrorModal('XÃ¡c nháº­n máº­t kháº©u má»›i chÆ°a khá»›p.');
      return;
    }

    const nextMap = {
      ...credsMap,
      [cleaned]: {
        ...existing,
        password: newP,
        updatedAt: new Date().toISOString(),
      },
    };
    setCredsMap(nextMap);
    writeDeliveryCreds(nextMap);
    setCourierCode(cleaned);
    saveCourierSession(cleaned, '');
    setAuthModalMode(null);
    toast.success(`ÄÃ£ Ä‘áº·t láº¡i máº­t kháº©u má»›i cho ${cleaned} vÃ  vÃ o ca thÃ nh cÃ´ng!`);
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
    const activeCode = normalizeCourierCode(courierCode);
    if (!isAllowedCourierCode(activeCode)) {
      openDeliveryAuthModal('LOGIN', { type: 'SUBMIT_FORM' });
      return;
    }
    if (!receivedBy.trim()) {
      toast.warning('Vui lÃ²ng nháº­p há» tÃªn ngÆ°á»i nháº­n suáº¥t Äƒn táº¡i khoa.');
      return;
    }

    const prevSlip = activeConfirmPayload.existingSlip;
    if (prevSlip && prevSlip.status === 'COMPLETED') {
      const warnMsg = `Khung giá» nÃ y Ä‘Ã£ Ä‘Æ°á»£c chá»‘t giao lÃºc ${prevSlip.actual_time || '--:--'} bá»Ÿi ${prevSlip.delivered_by || 'NV giao'}, ngÆ°á»i nháº­n ${prevSlip.received_by || '---'}. Báº¡n cÃ³ cháº¯c muá»‘n ghi Ä‘Ã¨ cáº­p nháº­t má»›i khÃ´ng?`;
      if (!window.confirm(warnMsg)) {
        return;
      }
    }

    setSubmitting(true);
    try {
      let sigDataUrl = '';
      if (hasSignature && sigCanvasRef.current) {
        try {
          const tmpCanvas = document.createElement('canvas');
          tmpCanvas.width = 320;
          tmpCanvas.height = 90;
          const tCtx = tmpCanvas.getContext('2d');
          tCtx.fillStyle = '#ffffff';
          tCtx.fillRect(0, 0, tmpCanvas.width, tmpCanvas.height);
          tCtx.drawImage(sigCanvasRef.current, 0, 0, tmpCanvas.width, tmpCanvas.height);
          sigDataUrl = tmpCanvas.toDataURL('image/png');
        } catch {
          sigDataUrl = sigCanvasRef.current.toDataURL('image/png');
        }
      }

      const baseReceiverClean = String(receivedBy || '')
        .replace(/\s*\[ÄÃ£ kÃ½ Ä‘iá»‡n tá»­\]/gi, '')
        .trim();
      const finalReceiver = hasSignature
        ? `${baseReceiverClean} [ÄÃ£ kÃ½ Ä‘iá»‡n tá»­]`
        : baseReceiverClean;

      const { data: confirmedByName, error: rpcErr } = await supabase.rpc(
        'verify_and_confirm_ward_handover',
        {
          p_courier_code: activeCode,
          p_order_ids: activeConfirmPayload.orderIds || [],
          p_handover_date: selectedDate,
          p_department_name: activeConfirmPayload.deptName,
          p_meal_session: activeConfirmPayload.slotCode,
          p_floor_label: floorLabel.trim() || 'Theo buá»“ng/giÆ°á»ng',
          p_total_reported: Number(activeConfirmPayload.totalMeals) || 0,
          p_total_delivered: Number(activeConfirmPayload.totalMeals) || 0,
          p_actual_time: actualTime,
          p_delivery_temp: tempValue,
          p_received_by: finalReceiver,
        }
      );
      if (rpcErr) throw rpcErr;

      if (sigDataUrl) {
        const dtClean = String(selectedDate || '').slice(0, 10);
        const basePrefix = `hnm_handover_sig_v1__${dtClean}__${activeConfirmPayload.deptName}__`;
        let finalSigUrl = sigDataUrl;

        try {
          const blobRes = await fetch(sigDataUrl);
          const blob = await blobRes.blob();
          const safeDept = String(activeConfirmPayload.deptName || 'dept').replace(/[^a-zA-Z0-9_-]/g, '_');
          const safeSlot = String(activeConfirmPayload.slotCode || 'slot').replace(/[^a-zA-Z0-9_-]/g, '_');
          const filePath = `handover-signatures/${dtClean}/${safeDept}__${safeSlot}__${Date.now()}.png`;

          const { error: upErr } = await supabase.storage
            .from('qa_evidences')
            .upload(filePath, blob, { contentType: 'image/png', upsert: true });

          if (!upErr) {
            const { data: signedData } = await supabase.storage
              .from('qa_evidences')
              .createSignedUrl(filePath, 60 * 60 * 24 * 30);
            if (signedData?.signedUrl) {
              finalSigUrl = signedData.signedUrl;
            } else {
              const { data: pubData } = supabase.storage.from('qa_evidences').getPublicUrl(filePath);
              if (pubData?.publicUrl) finalSigUrl = pubData.publicUrl;
            }
          }
        } catch {
          // fallback dÃ¹ng dataURL
        }

        try {
          window.localStorage.setItem(`hnm_handover_sig_url_v1__${dtClean}__${activeConfirmPayload.deptName}`, finalSigUrl);
          window.localStorage.setItem(`${basePrefix}${activeConfirmPayload.slotCode}`, finalSigUrl);
          window.localStorage.setItem(`${basePrefix}ALL_SLOTS`, finalSigUrl);
          window.localStorage.setItem(`${basePrefix}ALL`, finalSigUrl);
        } catch {
          // ignore localStorage quota errors
        }

        const { error: slipUpdErr } = await supabase
          .from('hnm_handover_slips')
          .update({ signature_data: finalSigUrl })
          .eq('handover_date', selectedDate)
          .eq('department_name', activeConfirmPayload.deptName);

        if (slipUpdErr) {
          await supabase.from('hnm_meal_adjustments').insert([
            {
              adjustment_date: dtClean,
              department_name: activeConfirmPayload.deptName,
              meal_type: `SIGNATURE_LOG [${activeConfirmPayload.slotCode}]`,
              quantity: 0,
              reason: `[CHU_KY_BAN_GIAO] ${finalSigUrl}`,
            },
          ]);
        }
      }

      const resolvedName = String(confirmedByName || '').trim();
      setCourierCode(activeCode);
      setVerifiedCourierName(resolvedName);
      saveCourierSession(activeCode, resolvedName);

      toast.success(
        `ÄÃ£ xÃ¡c nháº­n giao ${activeConfirmPayload.totalMeals} suáº¥t (${activeConfirmPayload.slotTitle}) â€” MÃ£ NV: ${activeCode}${resolvedName ? ` (${resolvedName})` : ''}!`
      );
      setActiveSelection(null);
      setInspectedCode(null);
      setHasSignature(false);
      await loadDeliveryData(true);
    } catch (err) {
      toast.error('Lá»—i xÃ¡c thá»±c / lÆ°u bÃ n giao: ' + (err?.message || 'KhÃ´ng xÃ¡c Ä‘á»‹nh'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderWardCard = (card) => (
    <div
      key={card.deptName}
      className={`rounded-2xl border-2 p-3.5 shadow-sm space-y-3 ${
        card.allVisibleDone ? 'border-emerald-200 bg-emerald-50/60' : 'border-white bg-white'
      }`}
    >
      {card.alerts && card.alerts.length > 0 && !card.allVisibleDone && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-950 space-y-1.5">
          <div className="font-black text-rose-800 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0"/>
            <span>Biáº¿n Ä‘á»™ng / Äá»•i mÃ³n trong ngÃ y ({card.alerts.length} má»¥c) â€” Kiá»ƒm tra ká»¹ khay:</span>
          </div>
          <div className="space-y-1">
            {card.alerts.slice(0, 5).map((al, iAl) => {
              const dec = decodeChangeRecord(al);
              return (
                <div
                  key={al.id || iAl}
                  className="rounded-lg bg-white/90 border border-rose-200 px-2.5 py-1 text-[11px] flex flex-wrap items-center gap-1.5"
                >
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-black ${dec.pillClass}`}>
                    {dec.shortLabel}
                  </span>
                  {(dec.fromItem || dec.toItem) && (
                    <span className="font-black text-purple-950">
                      {dec.fromItem || 'MÃ³n cÅ©'} â†’ {dec.toItem || 'MÃ³n má»›i'}
                    </span>
                  )}
                  {al.delta !== 0 && (
                    <span className="font-mono font-bold text-rose-800">
                      ({al.delta > 0 ? `+${al.delta}` : al.delta} suáº¥t)
                    </span>
                  )}
                  {al.patientName && <span className="font-bold text-slate-800">Â· {al.patientName}</span>}
                  {al.timeLabel && <span className="font-mono text-slate-500">({al.timeLabel})</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
              {card.deptName}
            </h2>
            <span className="inline-flex items-center rounded-md bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
              {card.primaryFloor}
            </span>
            {card.allVisibleDone ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                <CheckCircle2 className="w-3 h-3"/> ÄÃ£ giao
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-black text-white">
                Chá» giao
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-600 mt-0.5 font-medium">
            Tá»•ng cáº£ ngÃ y: <strong>{card.totalAllMeals}</strong> suáº¥t Â·{' '}
            ÄÃ£ giao: <strong className="text-emerald-700">{card.deliveredMeals}</strong> Â·{' '}
            CÃ²n chá»: <strong className="text-amber-700">{card.pendingMeals}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => openConfirmModal(card.deptName, 'ALL_SLOTS', null)}
          className="shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800 px-3 py-2 text-center text-white transition"
        >
          <div className="text-base font-black leading-none">{card.displayedMeals}</div>
          <div className="text-[9px] font-bold uppercase text-emerald-400 mt-0.5">GIAO Äá»¢T</div>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {card.visibleSlots.map((slot) => {
          const sla = getSlotSlaBadge(slot.slotCode, slot.isDone);
          return (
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-black text-slate-900">
                    {slot.slotTitle}
                  </span>
                  <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${sla.cls}`}>
                    {sla.text}
                  </span>
                  {slot.isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0"/>}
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
                    Nháº­n: {slot.slipInfo.received_by} ({slot.slipInfo.actual_time || ''})
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-black text-slate-900">
                  {slot.totalMeals} suáº¥t
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400"/>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const hasValidCourierSession = isAllowedCourierCode(courierCode);

  return (
    <div className="min-h-screen bg-slate-100 p-3 sm:p-5 pb-24 font-sans">
      <div className="mb-4 rounded-2xl bg-slate-900 p-3.5 sm:p-4 text-white shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
              <Truck className="w-5 h-5"/>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-black leading-tight">
                  Giao nháº­n theo 6 Khung giá»
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950 border border-emerald-700 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> Realtime Â· Äá»™c láº­p
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-snug mt-0.5">
                Tá»•ng: <strong className="text-white">{deliveryStats.totalMeals}</strong> suáº¥t Â·{' '}
                ÄÃ£ giao: <strong className="text-emerald-400">{deliveryStats.deliveredMeals}</strong> Â·{' '}
                CÃ²n chá»: <strong className="text-amber-300">{deliveryStats.pendingMeals}</strong> Â·{' '}
                Khoa chá»: <strong className="text-amber-300">{deliveryStats.pendingWards}/{deliveryStats.totalWards}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadDeliveryData(false)}
            disabled={loading}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700"
            aria-label="LÃ m má»›i"
          >
            <RefreshCw className={w-4 h-4 ${loading ? 'animate-spin' : ''}} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs border border-slate-700">
            <Calendar className="w-3.5 h-3.5 text-sky-400"/>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-bold text-white outline-none"
            />
          </div>

          {hasValidCourierSession ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-950 border border-emerald-700 px-3 py-1.5 text-[11px] font-bold text-emerald-300">
              <span>
                MÃ£ NV giao: {courierCode}{verifiedCourierName ? ` Â· ${verifiedCourierName}` : ''}
              </span>
              <button
                type="button"
                onClick={handleClearCourierSession}
                className="underline text-amber-300 hover:text-amber-200"
              >
                Äá»•i mÃ£
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openDeliveryAuthModal('LOGIN')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500 bg-amber-950/90 px-3 py-1.5 text-[11px] font-extrabold text-amber-300 hover:bg-amber-900"
            >
              <Lock className="w-3.5 h-3.5"/> Nháº­p mÃ£ NV giao (GNBL01â€“GNBL10)
            </button>
          )}

          <button
            type="button"
            onClick={() => openDeliveryAuthModal('CHANGE_PASS')}
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1 text-[11px] font-bold text-sky-300"
          >
            <KeyRound className="w-3.5 h-3.5"/> Äá»•i MK
          </button>

          <button
            type="button"
            onClick={() => openDeliveryAuthModal('FORGOT_PASS')}
            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1 text-[11px] font-bold text-amber-300"
          >
            <PhoneCall className="w-3.5 h-3.5"/> Äáº·t láº¡i MK (SÄT)
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            ['ALL', 'Táº¥t cáº£'],
            ['SESSION_01', '06h SÃ¡ng'],
            ['SESSION_02', '09h Phá»¥'],
            ['SESSION_03', '11h TrÆ°a'],
            ['SESSION_04', '15h Phá»¥'],
            ['SESSION_05', '17h Chiá»u'],
            ['SESSION_06', '21h Tá»‘i'],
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
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <button
              type="button"
              onClick={() => {
                setActiveSelection(null);
                setInspectedCode(null);
              }}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-2 text-xs font-extrabold text-slate-800"
            >
              <ArrowLeft className="w-4 h-4"/> Quay láº¡i
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleQuickAutoFill}
                className="min-h-[40px] inline-flex items-center gap-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 px-3 py-1.5 text-xs font-extrabold text-amber-900"
              >
                <Zap className="w-3.5 h-3.5 text-amber-600"/> Äiá»n nhanh chuáº©n
              </button>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800">
                {activeConfirmPayload.totalMeals} suáº¥t Â· {activeConfirmPayload.slotTitle}
              </span>
            </div>
          </div>

          {activeConfirmPayload.alerts?.length > 0 && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-950 space-y-1">
              <div className="font-black text-rose-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0"/>
                <span>LÆ°u Ã½ biáº¿n Ä‘á»™ng suáº¥t Äƒn táº¡i {activeConfirmPayload.deptName}:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeConfirmPayload.alerts.map((al, iAl) => (
                  <span
                    key={al.id || iAl}
                    className="inline-flex items-center gap-1 rounded-md bg-white border border-rose-200 px-2 py-0.5 text-[11px] font-bold text-rose-900"
                  >
                    {al.delta > 0 ? `+${al.delta}` : al.delta} suáº¥t {al.patientName ? `(${al.patientName})` : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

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
                    {labelText} Â· Lá»™ trÃ¬nh phÃ²ng/giÆ°á»ng
                  </button>
                );
              })}
            </div>

            {inspectedCode && (
              <div className="mt-3 rounded-xl border-2 border-sky-300 bg-sky-50/80 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-sky-950 uppercase flex items-center gap-1">
                    <Route className="w-3.5 h-3.5 text-sky-700"/> Lá»™ trÃ¬nh giao mÃ£ {inspectedCode} (Táº§ng â†’ Buá»“ng â†’ GiÆ°á»ng)
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectedCode(null)}
                    className="text-[11px] font-bold text-sky-700 underline"
                  >
                    ÄÃ³ng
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
                          <span className="font-mono text-sky-800">({p.fullCode})</span> Â· SL: {p.qty}
                        </div>
                        <div className="text-slate-700 font-semibold">
                          Vá»‹ trÃ­ giao: <span className="text-rose-700 font-black">{p.roomBed}</span>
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
                <Building2 className="w-3.5 h-3.5 text-sky-600"/> Táº§ng / Buá»“ng giao (Tá»± gá»£i Ã½ theo lá»™ trÃ¬nh)
              </span>
              <input
                type="text"
                value={floorLabel}
                onChange={(e) => setFloorLabel(e.target.value)}
                placeholder="VD: 3B Â· Buá»“ng 245 hoáº·c 4E+4F"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-600"/> Giá» giao thá»±c táº¿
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
                <Thermometer className="w-3.5 h-3.5 text-rose-600"/> Nhiá»‡t Ä‘á»™ bÃ n giao
              </span>
              <input
                type="text"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">MÃ£ NV giao (GNBL01 - GNBL10) *</span>
              <input
                type="password"
                value={courierCode}
                onChange={(e) => handleCourierCodeFieldChange(e.target.value)}
                placeholder="Nháº­p mÃ£ riÃªng (VD: GNBL01)..."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono font-bold text-slate-900"
              />
              {hasValidCourierSession && verifiedCourierName && (
                <span className="block text-[11px] font-bold text-emerald-700">
                  ÄÃ£ xÃ¡c thá»±c: {verifiedCourierName}
                </span>
              )}
            </label>
          </div>

          <div className="space-y-2 text-xs">
            <label className="block space-y-1">
              <span className="font-extrabold text-slate-900 flex items-center gap-1">
                <UserCheck className="w-4 h-4 text-emerald-600"/> NgÆ°á»i nháº­n suáº¥t Äƒn táº¡i khoa *
              </span>
              <input
                type="text"
                required
                value={receivedBy}
                onChange={(e) => setReceivedBy(e.target.value)}
                placeholder="Nháº­p hoáº·c chá»n Ä‘iá»u dÆ°á»¡ng / ngÆ°á»i nháº­n táº¡i khoa..."
                className="min-h-[46px] w-full rounded-xl border-2 border-emerald-400 bg-emerald-50/30 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </label>
            {(deptReceiverSuggestions[activeConfirmPayload.deptName] || []).length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] font-semibold text-slate-500">Gá»£i Ã½ ngÆ°á»i nháº­n khoa:</span>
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

            <div className="pt-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <PenTool className="w-3.5 h-3.5 text-sky-700"/> Chá»¯ kÃ½ Ä‘iá»u dÆ°á»¡ng khoa (kÃ½ báº±ng ngÃ³n tay náº¿u cáº§n)
                </span>
                {hasSignature && (
                  <button
                    type="button"
                    onClick={clearSignaturePad}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
                  >
                    <RotateCcw className="w-3 h-3"/> XÃ³a chá»¯ kÃ½
                  </button>
                )}
              </div>
              <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/80 overflow-hidden touch-none">
                <canvas
                  ref={sigCanvasRef}
                  width={560}
                  height={110}
                  onMouseDown={startSigDraw}
                  onMouseMove={moveSigDraw}
                  onMouseUp={endSigDraw}
                  onMouseLeave={endSigDraw}
                  onTouchStart={startSigDraw}
                  onTouchMove={moveSigDraw}
                  onTouchEnd={endSigDraw}
                  className="w-full h-24 block cursor-crosshair"
                />
              </div>
            </div>

            {activeConfirmPayload.existingSlip?.status === 'COMPLETED' && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900">
                ÄÃ£ chá»‘t trÆ°á»›c Ä‘Ã³ lÃºc {activeConfirmPayload.existingSlip.actual_time || '--:--'} Â· NgÆ°á»i giao: {activeConfirmPayload.existingSlip.delivered_by || '---'} Â· NgÆ°á»i nháº­n: {activeConfirmPayload.existingSlip.received_by || '---'}. LÆ°u láº¡i sáº½ ghi Ä‘Ã¨ biÃªn báº£n cÅ©.
              </div>
            )}
          </div>

          <div className="sticky bottom-2 z-30 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-3 text-sm sm:text-base font-black text-white shadow-lg transition"
            >
              <ShieldCheck className="w-5 h-5"/>
              {submitting ? 'Äang lÆ°u biÃªn báº£n...' : `XÃC NHáº¬N ÄÃƒ GIAO (${activeConfirmPayload.totalMeals} SUáº¤T)`}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 border border-slate-200 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                ['PENDING_FIRST', `Æ¯u tiÃªn chá» giao (${deliveryStats.pendingWards})`],
                ['ONLY_PENDING', `Chá»‰ chÆ°a giao (${deliveryStats.pendingWards})`],
                ['ONLY_DONE', `ÄÃ£ giao (${deliveryStats.completedWards})`],
              ].map(([fKey, fLabel]) => (
                <button
                  key={fKey}
                  type="button"
                  onClick={() => setWardStatusFilter(fKey)}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-extrabold transition ${
                    wardStatusFilter === fKey
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {fLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setGroupMode('WARD')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                  groupMode === 'WARD' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Theo Khoa
              </button>
              <button
                type="button"
                onClick={() => setGroupMode('FLOOR')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                  groupMode === 'FLOOR' ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-600'
                }`}
              >
                <Layers className="w-3 h-3"/> Gom Táº§ng
              </button>
            </div>
          </div>

          {groupMode === 'FLOOR' ? (
            <div className="space-y-4">
              {floorGroupedSections.map((sec) => (
                <div key={sec.floorName} className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl bg-sky-900 text-white px-3.5 py-2 text-xs font-extrabold shadow-2xs">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-sky-300"/> {sec.floorName} ({sec.cards.length} khoa)
                    </span>
                    <span>
                      Tá»•ng: <strong>{sec.totalMeals}</strong> suáº¥t Â· Chá» giao: <strong className="text-amber-300">{sec.pendingMeals}</strong>
                    </span>
                  </div>
                  <div className="space-y-3">
                    {sec.cards.map((card) => renderWardCard(card))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            filteredSortedCards.map((card) => renderWardCard(card))
          )}

          {filteredSortedCards.length === 0 && !loading && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              ChÆ°a cÃ³ suáº¥t Äƒn nÃ o cho ngÃ y <strong>{selectedDate}</strong> hoáº·c bá»™ lá»c Ä‘ang chá»n.
            </div>
          )}
        </div>
      )}

      {authModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border-2 border-amber-400 bg-white p-5 shadow-xl space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-amber-700"/>
                <h3 className="text-sm font-black text-slate-900">
                  {authModalMode === 'LOGIN'
                    ? 'MÃ£ NV giao (GNBL01â€“GNBL10)'
                    : authModalMode === 'CHANGE_PASS'
                      ? 'Äá»•i máº­t kháº©u NV giao'
                      : 'Äáº·t láº¡i máº­t kháº©u má»›i báº±ng SÄT'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalMode(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4"/>
              </button>
            </div>

            <div className="flex gap-1.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => openDeliveryAuthModal('LOGIN')}
                className={`flex-1 py-1.5 rounded-lg border ${
                  authModalMode === 'LOGIN' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-100 text-slate-700'
                }`}
              >
                VÃ o ca
              </button>
              <button
                type="button"
                onClick={() => openDeliveryAuthModal('CHANGE_PASS')}
                className={`flex-1 py-1.5 rounded-lg border ${
                  authModalMode === 'CHANGE_PASS' ? 'bg-sky-700 text-white border-sky-700' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Äá»•i MK
              </button>
              <button
                type="button"
                onClick={() => openDeliveryAuthModal('FORGOT_PASS')}
                className={`flex-1 py-1.5 rounded-lg border ${
                  authModalMode === 'FORGOT_PASS' ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Äáº·t láº¡i MK
              </button>
            </div>

            {authModalMode === 'LOGIN' && (
              <form onSubmit={handleSaveCodeModalSubmit} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  autoFocus
                  value={codeInputModal}
                  onChange={(e) => {
                    setCodeInputModal(e.target.value);
                    if (codeErrorModal) setCodeErrorModal('');
                  }}
                  placeholder="MÃ£ NV giao (GNBL01â€“GNBL10)..."
                  className="min-h-[42px] w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-center font-mono font-black uppercase text-slate-900"
                />
                <input
                  type="tel"
                  value={phoneInputModal}
                  onChange={(e) => {
                    setPhoneInputModal(e.target.value);
                    if (codeErrorModal) setCodeErrorModal('');
                  }}
                  placeholder="Sá»‘ Ä‘iá»‡n thoáº¡i cÃ¡ nhÃ¢n..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold text-slate-900"
                />
                <input
                  type="password"
                  value={passInputModal}
                  onChange={(e) => {
                    setPassInputModal(e.target.value);
                    if (codeErrorModal) setCodeErrorModal('');
                  }}
                  placeholder="Máº­t kháº©u..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                {codeErrorModal && <p className="text-xs font-bold text-rose-600 text-center">{codeErrorModal}</p>}
                <button
                  type="submit"
                  className="min-h-[42px] w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-extrabold text-white"
                >
                  Tiáº¿p tá»¥c
                </button>
              </form>
            )}

            {authModalMode === 'CHANGE_PASS' && (
              <form onSubmit={handleChangeDeliveryPassword} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  autoFocus
                  value={codeInputModal}
                  onChange={(e) => setCodeInputModal(e.target.value)}
                  placeholder="MÃ£ NV giao (GNBL01â€“GNBL10)..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-black uppercase text-slate-900"
                />
                <input
                  type="tel"
                  value={phoneInputModal}
                  onChange={(e) => setPhoneInputModal(e.target.value)}
                  placeholder="Sá»‘ Ä‘iá»‡n thoáº¡i cá»§a báº¡n..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold text-slate-900"
                />
                <input
                  type="password"
                  value={oldPassInputModal}
                  onChange={(e) => setOldPassInputModal(e.target.value)}
                  placeholder="Máº­t kháº©u hiá»‡n táº¡i..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
                />
                <input
                  type="password"
                  value={newPassInputModal}
                  onChange={(e) => setNewPassInputModal(e.target.value)}
                  placeholder="Máº­t kháº©u má»›i (tá»‘i thiá»ƒu 4 kÃ½ tá»±)..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                <input
                  type="password"
                  value={confirmPassInputModal}
                  onChange={(e) => setConfirmPassInputModal(e.target.value)}
                  placeholder="Nháº­p láº¡i máº­t kháº©u má»›i..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                {codeErrorModal && <p className="text-xs font-bold text-rose-600 text-center">{codeErrorModal}</p>}
                <button
                  type="submit"
                  className="min-h-[42px] w-full rounded-xl bg-sky-700 hover:bg-sky-800 text-xs font-extrabold text-white"
                >
                  LÆ°u máº­t kháº©u má»›i
                </button>
              </form>
            )}

            {authModalMode === 'FORGOT_PASS' && (
              <form onSubmit={handleResetDeliveryPasswordByPhone} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  autoFocus
                  value={codeInputModal}
                  onChange={(e) => setCodeInputModal(e.target.value)}
                  placeholder="MÃ£ NV giao (GNBL01â€“GNBL10)..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-black uppercase text-slate-900"
                />
                <input
                  type="tel"
                  value={phoneInputModal}
                  onChange={(e) => setPhoneInputModal(e.target.value)}
                  placeholder="Sá»‘ Ä‘iá»‡n thoáº¡i cÃ¡ nhÃ¢n Ä‘Ã£ Ä‘Äƒng kÃ½..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                <input
                  type="password"
                  value={newPassInputModal}
                  onChange={(e) => setNewPassInputModal(e.target.value)}
                  placeholder="Nháº­p máº­t kháº©u má»›i (tá»‘i thiá»ƒu 4 kÃ½ tá»±)..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                <input
                  type="password"
                  value={confirmPassInputModal}
                  onChange={(e) => setConfirmPassInputModal(e.target.value)}
                  placeholder="Nháº­p láº¡i máº­t kháº©u má»›i..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                {codeErrorModal && <p className="text-xs font-bold text-rose-600 text-center">{codeErrorModal}</p>}
                <button
                  type="submit"
                  className="min-h-[42px] w-full rounded-xl bg-amber-600 hover:bg-amber-700 text-xs font-extrabold text-white"
                >
                  XÃ¡c minh SÄT &amp; Äáº·t máº­t kháº©u má»›i
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
