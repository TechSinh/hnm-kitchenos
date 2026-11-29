import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Truck, CheckCircle2, Clock, Thermometer, Building2,
  RefreshCw, Calendar, UserCheck, ChevronRight, ArrowLeft, ShieldCheck, Route, Lock, LogOut,
  AlertTriangle, Zap, PenTool, RotateCcw, Layers, KeyRound, PhoneCall, Search, X
} from 'lucide-react';
import { toast } from 'sonner';

// Self-contained clinical meal sessions & diet code parser (replaces ./hospitalDietCatalog.mjs for single-file compilation)
const CLINICAL_MEAL_SESSIONS = [
  { sessionCode: 'SESSION_01', label: 'Sáng chính (06h)', hourCode: '06', defaultTime: '06:00' },
  { sessionCode: 'SESSION_02', label: 'Phụ sáng (09h)', hourCode: '09', defaultTime: '09:00' },
  { sessionCode: 'SESSION_03', label: 'Trưa chính (11h)', hourCode: '11', defaultTime: '11:00' },
  { sessionCode: 'SESSION_04', label: 'Phụ chiều (15h)', hourCode: '15', defaultTime: '15:00' },
  { sessionCode: 'SESSION_05', label: 'Chiều chính (17h)', hourCode: '17', defaultTime: '17:00' },
  { sessionCode: 'SESSION_06', label: 'Tối / Sonde (21h)', hourCode: '21', defaultTime: '21:00' },
];

const parseHospitalDietCode = (rawCode) => {
  const fullCode = String(rawCode || 'BT01').trim().toUpperCase();
  const baseCode = fullCode.split('-')[0].trim() || 'BT01';
  return { fullCode, baseCode };
};

// Self-contained meal adjustment decoder (replaces ../kitchen/mealSwapAndAlertHelper.mjs for single-file compilation)
const decodeChangeRecord = (adj) => {
  const reason = String(adj?.reason || '');
  const mealType = String(adj?.meal_type || '');
  const combined = `${mealType} ${reason}`;
  const isSwap = /đổi\s*món|chuyển\s*mã|swap/i.test(combined);
  const delta = Number(adj?.quantity) || 0;

  const bnMatch = /BN:\s*([^·]+)/i.exec(reason);
  const patientName = bnMatch ? bnMatch[1].trim() : '';

  let fromItem = '';
  let toItem = '';
  const arrowMatch = /([A-Z0-9_-]+)\s*(?:->|→|sang)\s*([A-Z0-9_-]+)/i.exec(combined);
  if (arrowMatch) {
    fromItem = arrowMatch[1].trim();
    toItem = arrowMatch[2].trim();
  }

  let shortLabel = 'ĐIỀU CHỈNH';
  let pillClass = 'bg-amber-100 text-amber-900 border border-amber-300';
  if (isSwap) {
    shortLabel = 'ĐỔI MÓN';
    pillClass = 'bg-purple-100 text-purple-900 border border-purple-300';
  } else if (delta < 0) {
    shortLabel = 'BÁO HỦY';
    pillClass = 'bg-rose-100 text-rose-900 border border-rose-300';
  } else if (delta > 0) {
    shortLabel = 'BỔ SUNG';
    pillClass = 'bg-emerald-100 text-emerald-900 border border-emerald-300';
  }

  return { isSwap, patientName, fromItem, toItem, shortLabel, pillClass };
};

// Self-contained Supabase client shim (uses global/injected client if available, otherwise safe mock for preview)
const createPreviewSupabaseFallback = () => {
  const today = new Date().toISOString().slice(0, 10);
  const sampleOrders = [
    {
      id: 'demo-ord-1',
      order_date: today,
      department: 'Khoa Nội tiết (CSNB)',
      patient_name: 'NGUYỄN VĂN AN',
      room_bed: '3B - Buồng 302 - Giường 01',
      quantity: 1,
      status: 'Pending',
      meal_session: 'SESSION_03',
      hospital_diet_code: 'DD01-11',
      diet_code: 'DD01',
    },
    {
      id: 'demo-ord-2',
      order_date: today,
      department: 'Khoa Nội tiết (CSNB)',
      patient_name: 'TRẦN THỊ BÌNH',
      room_bed: '3B - Buồng 305 - Giường 02',
      quantity: 1,
      status: 'Pending',
      meal_session: 'SESSION_03',
      hospital_diet_code: 'BT01-11',
      diet_code: 'BT01',
    },
    {
      id: 'demo-ord-3',
      order_date: today,
      department: 'Khoa Tim mạch (CSNB)',
      patient_name: 'LÊ MINH CƯỜNG',
      room_bed: '4A - Buồng 401 - Giường 04',
      quantity: 1,
      status: 'Delivered',
      meal_session: 'SESSION_03',
      hospital_diet_code: 'TM01-11',
      diet_code: 'TM01',
    },
  ];

  const makeQuery = (rows = []) => {
    const q = {
      select: () => q,
      eq: () => q,
      order: () => q,
      maybeSingle: async () => ({ data: rows[0] || null, error: null }),
      upsert: async () => ({ data: null, error: null }),
      update: () => q,
      then: (resolve) => resolve({ data: rows, error: null }),
    };
    return q;
  };

  return {
    from: (table) => {
      if (table === 'hnm_therapeutic_orders') return makeQuery(sampleOrders);
      return makeQuery([]);
    },
    rpc: async () => ({ data: 'GNBL01', error: null }),
    channel: () => {
      const ch = {
        on: () => ch,
        subscribe: () => ch,
      };
      return ch;
    },
    removeChannel: () => {},
    storage: {
      from: () => ({
        upload: async () => ({ error: null }),
        createSignedUrl: async () => ({ data: null }),
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
      }),
    },
  };
};

const supabase =
  (typeof window !== 'undefined' && window.__HNM_SUPABASE__) ||
  createPreviewSupabaseFallback();

export const ALLOWED_COURIER_CODES = Array.from(
  { length: 10 },
  (_, i) => `GNBL${String(i + 1).padStart(2, '0')}`
);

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

const SHIFT_COURIER_SESSION_KEY = 'hnm.ward_delivery.session_user_v2';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const SLOT_SLA_WINDOWS = {
  SESSION_01: { targetLabel: '05:45 - 06:00', startMinutes: 5 * 60 + 45, deadlineMinutes: 6 * 60 },
  SESSION_02: { targetLabel: '08:45 - 09:00', startMinutes: 8 * 60 + 45, deadlineMinutes: 9 * 60 },
  SESSION_03: { targetLabel: '10:45 - 11:00', startMinutes: 10 * 60 + 45, deadlineMinutes: 11 * 60 },
  SESSION_04: { targetLabel: '14:45 - 15:00', startMinutes: 14 * 60 + 45, deadlineMinutes: 15 * 60 },
  SESSION_05: { targetLabel: '17:00 - 17:15', startMinutes: 17 * 60, deadlineMinutes: 17 * 60 + 15 },
  SESSION_06: { targetLabel: '20:45 - 21:00', startMinutes: 20 * 60 + 45, deadlineMinutes: 21 * 60 },
};

const getCurrentTimestampMs = () => Date.now();
const isSessionTimestampActive = (updatedMs) =>
  updatedMs > 0 && getCurrentTimestampMs() - updatedMs < SESSION_TTL_MS;

const normalizeCourierCode = (raw) => String(raw || '').trim().toUpperCase();
const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '');
const isAllowedCourierCode = (rawCode) => ALLOWED_COURIER_CODES.includes(normalizeCourierCode(rawCode));

const computeSha256Hex = async (text) => {
  const data = new TextEncoder().encode(String(text || ''));
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
};

const hashDeliveryPassword = async (code, rawPass) => {
  const text = `${normalizeCourierCode(code)}::HNM_DELIVERY_B1::${String(rawPass || '').trim()}`;
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(unescape(encodeURIComponent(text)));
};

const getDeviceLabel = () => {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad/i.test(ua)) return 'iPhone / iPad';
  if (/Android/i.test(ua)) return 'Điện thoại Android';
  if (/Windows/i.test(ua)) return 'Máy tính Windows';
  if (/Mac/i.test(ua)) return 'MacBook';
  return 'Trình duyệt web';
};

const createSessionToken = () =>
  window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `${getCurrentTimestampMs()}-${Math.random().toString(36).slice(2, 10)}`;

const readCourierSession = () => {
  try {
    const raw =
      window.localStorage.getItem(SHIFT_COURIER_SESSION_KEY) ||
      window.sessionStorage.getItem(SHIFT_COURIER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.code && isAllowedCourierCode(parsed.code)) return parsed;
    return null;
  } catch {
    return null;
  }
};

const writeCourierSession = (sessionObj) => {
  try {
    if (sessionObj) {
      window.localStorage.setItem(SHIFT_COURIER_SESSION_KEY, JSON.stringify(sessionObj));
      window.sessionStorage.setItem(SHIFT_COURIER_SESSION_KEY, JSON.stringify(sessionObj));
    } else {
      window.localStorage.removeItem(SHIFT_COURIER_SESSION_KEY);
      window.sessionStorage.removeItem(SHIFT_COURIER_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

const getSlotSlaBadge = (slotCode, isDone) => {
  if (isDone) {
    return { text: 'Đã hoàn tất', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' };
  }
  const win = SLOT_SLA_WINDOWS[slotCode];
  if (!win) {
    return { text: 'Chờ giao', cls: 'bg-amber-100 text-amber-900 border-amber-300' };
  }
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  if (nowMins > win.deadlineMinutes) {
    return { text: `Trễ mốc (${win.targetLabel})`, cls: 'bg-rose-100 text-rose-800 border-rose-300' };
  }
  if (nowMins >= win.startMinutes && nowMins <= win.deadlineMinutes) {
    return { text: `Giờ vàng (${win.targetLabel})`, cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' };
  }
  if (win.startMinutes - nowMins <= 30) {
    return { text: `Sắp tới (${win.targetLabel})`, cls: 'bg-amber-100 text-amber-900 border-amber-300' };
  }
  return { text: `Chưa tới giờ (${win.targetLabel})`, cls: 'bg-slate-100 text-slate-600 border-slate-300' };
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
  if (!raw) return { floorGroup: 'Tầng khác / Chưa xếp', floorCue: '', roomNum: 999999, bedNum: 999999 };

  const bracketMatch = raw.match(/\[([^\]]+)\]/);
  const floorCodeMatch = raw.match(/(?:^|\s|BB\s*)([1-9][A-Z0-9]{0,2})(?:\s|-|$)/i);
  const roomMatch = raw.match(/(?:buồng|phòng|p\.?|b\.?|\s-\s*)\s*([0-9]{1,4})/i);
  const bedMatch = raw.match(/(?:giường|cáng|g\.?|số)\s*([0-9]{1,4})/i);

  const floorCode = floorCodeMatch ? floorCodeMatch[1].toUpperCase() : '';
  const floorNumMatch = floorCode.match(/^([1-9])/);
  const floorGroup = floorNumMatch ? `Tầng ${floorNumMatch[1]} (${floorCode})` : (bracketMatch ? bracketMatch[1].trim() : 'Khu lâm sàng');

  const floorParts = [];
  if (floorCode) floorParts.push(floorCode);
  if (roomMatch) floorParts.push(`Buồng ${roomMatch[1]}`);
  if (!floorParts.length && bracketMatch) floorParts.push(bracketMatch[1].trim());

  return {
    floorGroup,
    floorCue: floorParts.join(' · ') || raw.slice(0, 28),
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

export default function MobileWardDeliveryView({ kioskSession = null }) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedSession, setSelectedSession] = useState(() => detectNearestSlotCode());
  const [orders, setOrders] = useState([]);
  const [recentAdjustments, setRecentAdjustments] = useState([]);
  const [nowMs, setNowMs] = useState(() => getCurrentTimestampMs());
  const [completedSlips, setCompletedSlips] = useState({});
  const [deptReceiverSuggestions, setDeptReceiverSuggestions] = useState({});
  const [loading, setLoading] = useState(false);

  const [groupMode, setGroupMode] = useState('FLOOR');
  const [wardStatusFilter, setWardStatusFilter] = useState('PENDING_FIRST');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);

  const [activeSelection, setActiveSelection] = useState(null);
  const [floorLabel, setFloorLabel] = useState('');
  const [actualTime, setActualTime] = useState(() => {
    const now = new Date();
    return now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  });
  const [tempValue, setTempValue] = useState('65°C');
  const [overdueReason, setOverdueReason] = useState('');

  const kioskActor = String(kioskSession?.actor_name || '').trim();
  const isKioskMode = Boolean(kioskActor);

  const [currentCourier, setCurrentCourier] = useState(() => readCourierSession());
  const [kioskCourierName, setKioskCourierName] = useState(() => kioskActor);

  useEffect(() => {
    if (kioskActor) {
      setKioskCourierName(kioskActor);
    }
  }, [kioskActor]);

  const courierCode = isKioskMode ? (kioskCourierName || kioskActor) : (currentCourier?.code || '');
  const verifiedCourierName = isKioskMode ? (kioskCourierName || kioskActor) : (currentCourier?.name || '');

  const [receivedBy, setReceivedBy] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inspectedCode, setInspectedCode] = useState(null);

  const [authModalMode, setAuthModalMode] = useState(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [conflictSessionInfo, setConflictSessionInfo] = useState(null);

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

  useEffect(() => {
    const tickTimer = window.setInterval(() => {
      setNowMs(getCurrentTimestampMs());
    }, 30000);
    return () => window.clearInterval(tickTimer);
  }, []);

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

  useEffect(() => {
    if (isKioskMode || !currentCourier?.code || !currentCourier?.sessionToken) return;
    let cancelled = false;

    const verifyCourierSession = async () => {
      try {
        const { data, error } = await supabase
          .from('hnm_kitchen_staff_accounts')
          .select('active_session_token, active_device_label')
          .eq('staff_code', currentCourier.code)
          .maybeSingle();
        if (error || !data || cancelled) return;
        if (data.active_session_token && data.active_session_token !== currentCourier.sessionToken) {
          setCurrentCourier(null);
          writeCourierSession(null);
          setActiveSelection(null);
          toast.warning(
            `Ca giao nhận ${currentCourier.code} đã được chuyển sang thiết bị khác (${data.active_device_label || 'Thiết bị mới'}).`
          );
        }
      } catch {
        // ignore network hiccup
      }
    };

    verifyCourierSession();
    const timer = window.setInterval(verifyCourierSession, 25000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isKioskMode, currentCourier?.code, currentCourier?.sessionToken]);

  const openDeliveryAuthModal = (mode, afterAction = null) => {
    if (isKioskMode) return;
    setCodeErrorModal('');
    setConflictSessionInfo(null);
    setCodeInputModal(courierCode || '');
    setPhoneInputModal(currentCourier?.phone || '');
    setPassInputModal('');
    setOldPassInputModal('');
    setNewPassInputModal('');
    setConfirmPassInputModal('');
    if (afterAction) setPendingAfterCode(afterAction);
    setAuthModalMode(mode);
  };

  const handleClearCourierSession = async () => {
    const code = currentCourier?.code;
    const token = currentCourier?.sessionToken;
    setCurrentCourier(null);
    writeCourierSession(null);
    setActiveSelection(null);
    setAuthModalMode(null);
    if (code && token) {
      try {
        await supabase
          .from('hnm_kitchen_staff_accounts')
          .update({ active_session_token: null, active_device_label: null })
          .eq('staff_code', code)
          .eq('active_session_token', token);
      } catch {
        // ignore
      }
    }
    toast.info(`Đã thoát ca giao nhận ${code || ''}.`);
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
      setNowMs(getCurrentTimestampMs());

      const slipMap = {};
      const deptRecMap = {};
      (slipRes.data || []).forEach((s) => {
        slipMap[`${s.department_name}__${s.meal_session || 'ALL'}`] = s;
        if (s.department_name && s.received_by && s.received_by.trim()) {
          if (!deptRecMap[s.department_name]) deptRecMap[s.department_name] = [];
          const cleanR = s.received_by.replace(/\s*\[Đã ký điện tử\]/gi, '').trim();
          if (cleanR && !deptRecMap[s.department_name].includes(cleanR)) {
            deptRecMap[s.department_name].push(cleanR);
          }
        }
      });
      setCompletedSlips(slipMap);
      setDeptReceiverSuggestions(deptRecMap);
    } catch (err) {
      toast.error('Lỗi tải danh sách giao nhận: ' + (err?.message || 'Không xác định'));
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
    const targetSessObj =
      selectedSession && selectedSession !== 'ALL'
        ? CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === selectedSession)
        : null;

    const inferSessionCodeFromAdj = (adj) => {
      const rawHay = `${adj.meal_type || ''} ${adj.reason || ''}`.toLowerCase();
      for (const s of CLINICAL_MEAL_SESSIONS) {
        if (
          rawHay.includes(s.sessionCode.toLowerCase()) ||
          rawHay.includes(s.label.toLowerCase()) ||
          (s.hourCode && rawHay.includes(`${s.hourCode}h`))
        ) {
          return s.sessionCode;
        }
      }
      if (/trưa|11h|12h/i.test(rawHay)) return 'SESSION_03';
      if (/chiều|tối|17h|18h/i.test(rawHay)) return 'SESSION_05';
      if (/sáng|06h/i.test(rawHay)) return 'SESSION_01';
      return '';
    };

    (recentAdjustments || []).forEach((adj) => {
      const q = Number(adj.quantity) || 0;
      const dec = decodeChangeRecord(adj);
      if (q === 0 && !dec.isSwap) return;
      const dept = adj.department_name || '';
      if (!dept) return;

      const inferredCode = inferSessionCodeFromAdj(adj);
      if (selectedSession && selectedSession !== 'ALL' && inferredCode && inferredCode !== selectedSession) {
        return;
      }

      if (!map[dept]) map[dept] = [];
      const createdMs = adj.created_at ? new Date(adj.created_at).getTime() : 0;
      const isUrgent = createdMs > 0 && nowMs - createdMs <= 45 * 60 * 1000;
      const reasonStr = String(adj.reason || '');
      const bnMatch = /BN:\s*([^·]+)/i.exec(reasonStr);
      const patientLabel = dec.patientName || (bnMatch ? bnMatch[1].trim() : '');
      const matchedSess = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === (inferredCode || selectedSession));

      map[dept].push({
        ...adj,
        id: adj.id,
        delta: q,
        mealType: adj.meal_type || '',
        sessionCode: inferredCode || (selectedSession !== 'ALL' ? selectedSession : ''),
        sessionShort: matchedSess?.hourCode
          ? `${matchedSess.hourCode}h`
          : (matchedSess?.label || targetSessObj?.label || ''),
        patientName: patientLabel,
        isUrgent,
        timeLabel: createdMs
          ? new Date(createdMs).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : '',
      });
    });
    return map;
  }, [recentAdjustments, selectedSession, nowMs]);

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
      const roomStr = o.room_bed || 'Chưa ghi buồng/giường';
      const cue = extractFloorAndRoomCue(roomStr);
      deptMap[dept].floorCounts[cue.floorGroup] = (deptMap[dept].floorCounts[cue.floorGroup] || 0) + qty;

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

        const primaryFloor =
          Object.entries(deptObj.floorCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Khu lâm sàng';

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
    const kw = searchQuery.trim().toLowerCase();
    return wardCards
      .filter((card) => {
        if (wardStatusFilter === 'ONLY_PENDING' && card.allVisibleDone) return false;
        if (wardStatusFilter === 'ONLY_DONE' && !card.allVisibleDone) return false;
        if (!kw) return true;
        return (
          card.deptName.toLowerCase().includes(kw) ||
          card.primaryFloor.toLowerCase().includes(kw) ||
          card.visibleSlots.some((s) => s.dietTags.some((t) => t.code.toLowerCase().includes(kw)))
        );
      })
      .sort((a, b) => {
        if (wardStatusFilter === 'PENDING_FIRST') {
          if (a.allVisibleDone !== b.allVisibleDone) return a.allVisibleDone ? 1 : -1;
        }
        return a.primaryFloor.localeCompare(b.primaryFloor, 'vi') || a.deptName.localeCompare(b.deptName, 'vi');
      });
  }, [wardCards, wardStatusFilter, searchQuery]);

  const floorGroupedSections = useMemo(() => {
    const map = {};
    filteredSortedCards.forEach((card) => {
      const fKey = card.primaryFloor || 'Khu lâm sàng';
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
            ? `Tất cả khung giờ (${card.visibleSlots.length} khung)`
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

  const isOverdue15Min = useMemo(() => {
    if (!activeConfirmPayload || selectedDate !== todayStr) return false;
    const win = SLOT_SLA_WINDOWS[activeConfirmPayload.slotCode];
    if (!win) return false;
    const now = new Date(nowMs);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    return nowMins > win.deadlineMinutes + 15;
  }, [activeConfirmPayload, selectedDate, todayStr, nowMs]);

  const proceedOpenConfirmModal = (deptName, slotCode, focusCode = null) => {
    setNowMs(getCurrentTimestampMs());
    setActiveSelection({ deptName, slotCode });
    setInspectedCode(focusCode);
    setHasSignature(false);
    setOverdueReason('');
    const suggestions = deptReceiverSuggestions[deptName] || [];
    setReceivedBy(suggestions[0] || '');
    const now = new Date();
    setActualTime(now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
    setTempValue('65°C');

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
    if (!isKioskMode && !isAllowedCourierCode(courierCode)) {
      openDeliveryAuthModal('LOGIN', { type: 'OPEN_MODAL', deptName, slotCode, focusCode });
      return;
    }
    proceedOpenConfirmModal(deptName, slotCode, focusCode);
  };

  const handleQuickAutoFill = () => {
    if (!activeConfirmPayload) return;
    const now = new Date();
    setActualTime(now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
    setTempValue('65°C');
    const suggestions = deptReceiverSuggestions[activeConfirmPayload.deptName] || [];
    if (!receivedBy.trim()) {
      setReceivedBy(suggestions[0] || 'Điều dưỡng trực khoa');
    }
    toast.success('Đã điền nhanh giờ giao chuẩn & nhiệt độ 65°C!');
  };

  const handleSaveCodeModalSubmit = async (e, forceTakeover = false) => {
    if (e?.preventDefault) e.preventDefault();
    const cleaned = normalizeCourierCode(codeInputModal);
    const phone = normalizePhone(phoneInputModal);
    const pass = String(passInputModal || '').trim();

    if (!isAllowedCourierCode(cleaned)) {
      setCodeErrorModal('Mã không hợp lệ. Chỉ chấp nhận từ GNBL01 tới GNBL10.');
      return;
    }
    if (phone.length < 9) {
      setCodeErrorModal('Vui lòng nhập số điện thoại cá nhân (tối thiểu 9 số).');
      return;
    }
    if (pass.length < 4) {
      setCodeErrorModal('Mật khẩu cá nhân tối thiểu 4 ký tự.');
      return;
    }

    setAuthSubmitting(true);
    setCodeErrorModal('');
    try {
      const passHash = await hashDeliveryPassword(cleaned, pass);
      const { data: dbRow, error: fetchErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .select('*')
        .eq('staff_code', cleaned)
        .maybeSingle();

      if (fetchErr) throw fetchErr;

      if (dbRow) {
        if (normalizePhone(dbRow.phone) !== phone) {
          setCodeErrorModal('Số điện thoại không khớp với hồ sơ mã NV giao này.');
          return;
        }
        if (dbRow.password_hash !== passHash) {
          setCodeErrorModal('Mật khẩu không đúng.');
          return;
        }

        const updatedMs = dbRow.session_updated_at ? new Date(dbRow.session_updated_at).getTime() : 0;
        const isSessionAlive =
          Boolean(dbRow.active_session_token) &&
          dbRow.active_session_token !== currentCourier?.sessionToken &&
          isSessionTimestampActive(updatedMs);

        if (isSessionAlive && !forceTakeover) {
          const timeStr = new Date(updatedMs).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setConflictSessionInfo({
            code: cleaned,
            device: dbRow.active_device_label || 'Thiết bị khác',
            since: timeStr,
          });
          setCodeErrorModal(
            `Mã ${cleaned} đang giữ ca giao trên ${dbRow.active_device_label || 'thiết bị khác'} từ ${timeStr}. Nếu bạn đổi máy, bấm "Thu hồi ca cũ & Vào ca".`
          );
          return;
        }
      }

      const newToken = createSessionToken();
      const nowIso = new Date().toISOString();

      const { error: upsertErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .upsert(
          {
            staff_code: cleaned,
            phone,
            password_hash: passHash,
            active_session_token: newToken,
            active_device_label: getDeviceLabel(),
            session_updated_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'staff_code' }
        );

      if (upsertErr) throw upsertErr;

      const sessionObj = { code: cleaned, phone, name: verifiedCourierName, sessionToken: newToken };
      setCurrentCourier(sessionObj);
      writeCourierSession(sessionObj);
      setConflictSessionInfo(null);
      setAuthModalMode(null);
      setCodeInputModal('');
      setCodeErrorModal('');
      toast.success(`Đã vào ca giao nhận: ${cleaned}`);

      const nextAction = pendingAfterCode;
      setPendingAfterCode(null);
      if (nextAction?.type === 'OPEN_MODAL') {
        proceedOpenConfirmModal(nextAction.deptName, nextAction.slotCode, nextAction.focusCode);
      }
    } catch (err) {
      setCodeErrorModal('Lỗi kết nối xác thực: ' + (err?.message || 'Không xác định'));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleChangeDeliveryPassword = async (e) => {
    e.preventDefault();
    const cleaned = normalizeCourierCode(codeInputModal || courierCode);
    const phone = normalizePhone(phoneInputModal);
    const oldP = String(oldPassInputModal || '').trim();
    const newP = String(newPassInputModal || '').trim();
    const confirmP = String(confirmPassInputModal || '').trim();

    if (!isAllowedCourierCode(cleaned)) {
      setCodeErrorModal('Mã NV giao phải thuộc GNBL01–GNBL10.');
      return;
    }
    if (newP.length < 4) {
      setCodeErrorModal('Mật khẩu mới tối thiểu 4 ký tự.');
      return;
    }
    if (newP !== confirmP) {
      setCodeErrorModal('Xác nhận mật khẩu mới chưa khớp.');
      return;
    }

    setAuthSubmitting(true);
    setCodeErrorModal('');
    try {
      const { data: dbRow, error: fetchErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .select('*')
        .eq('staff_code', cleaned)
        .maybeSingle();
      if (fetchErr) throw fetchErr;
      if (!dbRow) {
        setCodeErrorModal('Tài khoản này chưa kích hoạt. Vào tab "Vào ca" để kích hoạt lần đầu.');
        return;
      }

      const oldHash = await hashDeliveryPassword(cleaned, oldP);
      if (dbRow.password_hash !== oldHash) {
        setCodeErrorModal('Mật khẩu hiện tại không đúng.');
        return;
      }

      const newHash = await hashDeliveryPassword(cleaned, newP);
      const newToken = createSessionToken();
      const phoneClean = phone || dbRow.phone || '';
      const nowIso = new Date().toISOString();

      const { error: updErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .update({
          phone: phoneClean,
          password_hash: newHash,
          active_session_token: newToken,
          active_device_label: getDeviceLabel(),
          session_updated_at: nowIso,
          updated_at: nowIso,
        })
        .eq('staff_code', cleaned);
      if (updErr) throw updErr;

      const sessionObj = { code: cleaned, phone: phoneClean, name: verifiedCourierName, sessionToken: newToken };
      setCurrentCourier(sessionObj);
      writeCourierSession(sessionObj);
      setAuthModalMode(null);
      toast.success(`Đã đổi mật khẩu & làm mới phiên cho ${cleaned}.`);
    } catch (err) {
      setCodeErrorModal('Lỗi đổi mật khẩu: ' + (err?.message || 'Không xác định'));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleResetDeliveryPasswordByPhone = async (e) => {
    e.preventDefault();
    const cleaned = normalizeCourierCode(codeInputModal);
    const phone = normalizePhone(phoneInputModal);
    const newP = String(newPassInputModal || '').trim();
    const confirmP = String(confirmPassInputModal || '').trim();

    if (!isAllowedCourierCode(cleaned)) {
      setCodeErrorModal('Nhập đúng mã NV giao (GNBL01–GNBL10).');
      return;
    }
    if (phone.length < 9) {
      setCodeErrorModal('Nhập đúng số điện thoại cá nhân đã đăng ký.');
      return;
    }
    if (newP.length < 4) {
      setCodeErrorModal('Mật khẩu mới tối thiểu 4 ký tự.');
      return;
    }
    if (newP !== confirmP) {
      setCodeErrorModal('Xác nhận mật khẩu mới chưa khớp.');
      return;
    }

    setAuthSubmitting(true);
    setCodeErrorModal('');
    try {
      const { data: dbRow, error: fetchErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .select('*')
        .eq('staff_code', cleaned)
        .maybeSingle();
      if (fetchErr) throw fetchErr;

      if (!dbRow) {
        setCodeErrorModal('Mã NV giao này chưa kích hoạt. Chọn tab "Vào ca" để tạo lần đầu.');
        return;
      }
      if (normalizePhone(dbRow.phone) !== phone) {
        setCodeErrorModal('Mã NV giao và Số điện thoại không khớp trên hệ thống.');
        return;
      }

      const newHash = await hashDeliveryPassword(cleaned, newP);
      const newToken = createSessionToken();
      const nowIso = new Date().toISOString();

      const { error: updErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .update({
          password_hash: newHash,
          active_session_token: newToken,
          active_device_label: getDeviceLabel(),
          session_updated_at: nowIso,
          updated_at: nowIso,
        })
        .eq('staff_code', cleaned);
      if (updErr) throw updErr;

      const sessionObj = { code: cleaned, phone, name: '', sessionToken: newToken };
      setCurrentCourier(sessionObj);
      writeCourierSession(sessionObj);
      setConflictSessionInfo(null);
      setAuthModalMode(null);
      toast.success(`Đã đặt lại mật khẩu mới cho ${cleaned} và vào ca thành công!`);
    } catch (err) {
      setCodeErrorModal('Lỗi đặt lại mật khẩu: ' + (err?.message || 'Không xác định'));
    } finally {
      setAuthSubmitting(false);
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

    const activeCode = isKioskMode
      ? String(kioskCourierName || kioskActor || 'TO_GIAO_NHAN').trim()
      : normalizeCourierCode(courierCode);

    if (!isKioskMode && !isAllowedCourierCode(activeCode)) {
      openDeliveryAuthModal('LOGIN', { type: 'SUBMIT_FORM' });
      return;
    }
    if (!receivedBy.trim()) {
      toast.warning('Vui lòng nhập họ tên người nhận suất ăn tại khoa.');
      return;
    }
    if (isOverdue15Min && !overdueReason.trim()) {
      toast.warning('Giao trễ quá 15 phút so với khung giờ vàng. Vui lòng ghi rõ lý do trễ!');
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
      let sigDataUrl = '';
      let uploadedSignatureUrl = '';
      let sha256Hash = '';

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

        if (sigDataUrl) {
          sha256Hash = await computeSha256Hex(
            `${sigDataUrl}|${activeConfirmPayload.deptName}|${selectedDate}|${activeCode}`
          );
          uploadedSignatureUrl = sigDataUrl;

          try {
            const blobRes = await fetch(sigDataUrl);
            const blob = await blobRes.blob();
            const dtClean = String(selectedDate || '').slice(0, 10);
            const safeDept = String(activeConfirmPayload.deptName || 'dept').replace(/[^a-zA-Z0-9_-]/g, '_');
            const safeSlot = String(activeConfirmPayload.slotCode || 'slot').replace(/[^a-zA-Z0-9_-]/g, '_');
            const filePath = `handover-signatures/${dtClean}/${safeDept}__${safeSlot}__${getCurrentTimestampMs()}.png`;

            const { error: upErr } = await supabase.storage
              .from('qa_evidences')
              .upload(filePath, blob, { contentType: 'image/png', upsert: true });

            if (!upErr) {
              const { data: signedData } = await supabase.storage
                .from('qa_evidences')
                .createSignedUrl(filePath, 60 * 60 * 24 * 30);
              if (signedData?.signedUrl) {
                uploadedSignatureUrl = signedData.signedUrl;
              } else {
                const { data: pubData } = supabase.storage.from('qa_evidences').getPublicUrl(filePath);
                if (pubData?.publicUrl) uploadedSignatureUrl = pubData.publicUrl;
              }
            }
          } catch {
            // Fallback dùng dataURL
          }

          try {
            const dtClean = String(selectedDate || '').slice(0, 10);
            const basePrefix = `hnm_handover_sig_v1__${dtClean}__${activeConfirmPayload.deptName}__`;
            window.localStorage.setItem(
              `hnm_handover_sig_url_v1__${dtClean}__${activeConfirmPayload.deptName}`,
              uploadedSignatureUrl
            );
            window.localStorage.setItem(`${basePrefix}${activeConfirmPayload.slotCode}`, uploadedSignatureUrl);
            window.localStorage.setItem(`${basePrefix}ALL_SLOTS`, uploadedSignatureUrl);
            window.localStorage.setItem(`${basePrefix}ALL`, uploadedSignatureUrl);
          } catch {
            // ignore storage quota
          }
        }
      }

      const baseReceiverClean = String(receivedBy || '')
        .replace(/\s*\[Đã ký điện tử\]/gi, '')
        .trim();
      const finalReceiver = hasSignature
        ? `${baseReceiverClean} [Đã ký điện tử]`
        : baseReceiverClean;

      const currentSlipId = activeConfirmPayload.existingSlip?.id || null;
      const deviceToken = isKioskMode ? (kioskSession?.session_token || null) : (currentCourier?.sessionToken || null);
      let confirmedByName = '';

      const rpcCourierParam = isKioskMode ? 'GNBL01' : activeCode;

      const { data: newRpcName, error: newRpcErr } = await supabase.rpc(
        'fn_verify_and_confirm_ward_handover',
        {
          p_slip_id: currentSlipId,
          p_nurse_name: finalReceiver,
          p_signature_url: uploadedSignatureUrl || null,
          p_signature_hash: sha256Hash || null,
          p_device_token: deviceToken,
          p_overdue_reason: isOverdue15Min ? overdueReason.trim() : null,
          p_courier_code: rpcCourierParam,
          p_order_ids: activeConfirmPayload.orderIds || [],
          p_handover_date: selectedDate,
          p_department_name: activeConfirmPayload.deptName,
          p_meal_session: activeConfirmPayload.slotCode,
          p_floor_label: floorLabel.trim() || 'Theo buồng/giường',
          p_total_reported: Number(activeConfirmPayload.totalMeals) || 0,
          p_total_delivered: Number(activeConfirmPayload.totalMeals) || 0,
          p_actual_time: actualTime,
          p_delivery_temp: tempValue,
        }
      );

      if (newRpcErr) {
        const isMissingFn =
          newRpcErr.code === 'PGRST202' ||
          newRpcErr.code === '42883' ||
          /Could not find the function|does not exist/i.test(newRpcErr.message || '');

        if (!isMissingFn) throw newRpcErr;

        const { data: oldRpcName, error: oldRpcErr } = await supabase.rpc(
          'verify_and_confirm_ward_handover',
          {
            p_courier_code: rpcCourierParam,
            p_order_ids: activeConfirmPayload.orderIds || [],
            p_handover_date: selectedDate,
            p_department_name: activeConfirmPayload.deptName,
            p_meal_session: activeConfirmPayload.slotCode,
            p_floor_label: floorLabel.trim() || 'Theo buồng/giường',
            p_total_reported: Number(activeConfirmPayload.totalMeals) || 0,
            p_total_delivered: Number(activeConfirmPayload.totalMeals) || 0,
            p_actual_time: actualTime,
            p_delivery_temp: tempValue,
            p_received_by: finalReceiver,
          }
        );
        if (oldRpcErr) throw oldRpcErr;
        confirmedByName = String(oldRpcName || '');

        if (uploadedSignatureUrl) {
          let sigUpdateQuery = supabase
            .from('hnm_handover_slips')
            .update({ signature_data: uploadedSignatureUrl })
            .eq('handover_date', selectedDate)
            .eq('department_name', activeConfirmPayload.deptName);

          if (
            activeConfirmPayload.slotCode &&
            activeConfirmPayload.slotCode !== 'ALL' &&
            activeConfirmPayload.slotCode !== 'ALL_SLOTS'
          ) {
            sigUpdateQuery = sigUpdateQuery.eq('meal_session', activeConfirmPayload.slotCode);
          }

          await sigUpdateQuery;
        }
      } else {
        confirmedByName = String(newRpcName || '');
      }

      if (isKioskMode) {
        await supabase
          .from('hnm_handover_slips')
          .update({ delivered_by: activeCode })
          .eq('handover_date', selectedDate)
          .eq('department_name', activeConfirmPayload.deptName)
          .eq('meal_session', activeConfirmPayload.slotCode);

        if (kioskSession?.station_code && kioskSession?.session_token) {
          supabase
            .rpc('fn_station_submit_action', {
              p_station_code: kioskSession.station_code,
              p_session_token: kioskSession.session_token,
              p_actor_name: activeCode,
              p_action_type: 'WARD_HANDOVER',
              p_reference_code: `${activeConfirmPayload.deptName} (${activeConfirmPayload.slotTitle})`,
              p_payload: {
                portions: Number(activeConfirmPayload.totalMeals) || 0,
                received_by: finalReceiver,
                actual_time: actualTime,
                temp: tempValue,
              },
            })
            .catch(() => {});
        }
      }

      const resolvedName = isKioskMode ? activeCode : confirmedByName.trim();
      if (!isKioskMode) {
        const updatedSession = {
          ...currentCourier,
          code: activeCode,
          name: resolvedName,
        };
        setCurrentCourier(updatedSession);
        writeCourierSession(updatedSession);
      }

      toast.success(
        `Đã xác nhận giao ${activeConfirmPayload.totalMeals} suất (${activeConfirmPayload.slotTitle}) — Người giao: ${activeCode}!`
      );
      setActiveSelection(null);
      setInspectedCode(null);
      setHasSignature(false);
      setOverdueReason('');
      await loadDeliveryData(true);
    } catch (err) {
      toast.error('Lỗi xác thực / lưu bàn giao: ' + (err?.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  const renderWardCard = (card) => (
    <div
      key={card.deptName}
      className={`rounded-xl border p-3 shadow-2xs space-y-2.5 ${
        card.allVisibleDone ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-white'
      }`}
    >
      {card.alerts && card.alerts.length > 0 && !card.allVisibleDone && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-950 space-y-1">
          <div className="font-black text-rose-800 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span>Biến động / Đổi món ({card.alerts.length}) — Kiểm tra khay:</span>
          </div>
          <div className="space-y-1">
            {card.alerts.slice(0, 6).map((al, iAl) => {
              const dec = decodeChangeRecord(al);
              return (
                <div
                  key={al.id || iAl}
                  className="rounded bg-white/90 border border-rose-200 px-2 py-0.5 text-[10px] flex flex-wrap items-center gap-1"
                >
                  <span className={`rounded px-1 py-0.5 font-black ${dec.pillClass}`}>
                    {dec.shortLabel}
                  </span>
                  {al.sessionShort && (
                    <span className="rounded bg-sky-100 border border-sky-200 px-1 py-0.5 font-mono font-bold text-sky-900">
                      {al.sessionShort}
                    </span>
                  )}
                  {(dec.fromItem || dec.toItem) && (
                    <span className="font-black text-purple-950">
                      {dec.fromItem || 'Món cũ'} → {dec.toItem || 'Món mới'}
                    </span>
                  )}
                  {al.delta !== 0 && (
                    <span className="font-mono font-bold text-rose-800">
                      ({al.delta > 0 ? `+${al.delta}` : al.delta})
                    </span>
                  )}
                  {al.patientName && <span className="font-bold text-slate-800">· {al.patientName}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="text-xs sm:text-sm font-black text-slate-900 leading-snug">
              {card.deptName}
            </h2>
            <span className="inline-flex items-center rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
              {card.primaryFloor}
            </span>
            {card.allVisibleDone ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white">
                <CheckCircle2 className="w-2.5 h-2.5" /> Đã giao
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black text-white">
                Chờ giao
              </span>
            )}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5 font-medium">
            Cả ngày: <strong>{card.totalAllMeals}</strong> · Đã giao:{' '}
            <strong className="text-emerald-700">{card.deliveredMeals}</strong> · Chờ:{' '}
            <strong className="text-amber-700">{card.pendingMeals}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => openConfirmModal(card.deptName, 'ALL_SLOTS', null)}
          className="shrink-0 rounded-xl bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-center text-white transition"
        >
          <div className="text-sm font-black leading-none">{card.displayedMeals}</div>
          <div className="text-[9px] font-bold uppercase text-emerald-400 mt-0.5">GIAO ĐỢT</div>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {card.visibleSlots.map((slot) => {
          const sla = getSlotSlaBadge(slot.slotCode, slot.isDone);
          return (
            <button
              key={slot.slotCode}
              type="button"
              onClick={() => openConfirmModal(card.deptName, slot.slotCode, null)}
              className={`w-full text-left rounded-xl border p-2 transition flex items-center justify-between gap-2 ${
                slot.isDone
                  ? 'border-emerald-200 bg-emerald-100/60'
                  : 'border-slate-200 bg-slate-50 hover:border-sky-300 hover:bg-sky-50/40'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-xs font-black text-slate-900">{slot.slotTitle}</span>
                  <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[9px] font-bold ${sla.cls}`}>
                    {sla.text}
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
                        className="rounded bg-white hover:bg-sky-100 border border-slate-200 hover:border-sky-300 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-800 hover:text-sky-900 cursor-pointer transition"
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
                <span className="rounded-lg bg-white border border-slate-200 px-2 py-1 text-xs font-black text-slate-900">
                  {slot.totalMeals} suất
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const hasValidCourierSession = isKioskMode || isAllowedCourierCode(courierCode);

  return (
    <div className="min-h-dvh bg-slate-100 pb-16 font-sans">
      <header className="sticky top-0 z-30 bg-slate-900 text-white px-3 py-2 shadow-md space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xs sm:text-sm font-black truncate">Giao Nhận Bệnh Lý</h1>
                <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 text-[10px] font-black text-emerald-300 shrink-0">
                  {deliveryStats.deliveredMeals}/{deliveryStats.totalMeals} suất
                </span>
              </div>
              <p className="text-[10px] text-slate-300 truncate">
                Khoa chờ: <strong className="text-amber-300">{deliveryStats.pendingWards}/{deliveryStats.totalWards}</strong>
                {verifiedCourierName ? ` · Giao: ${verifiedCourierName}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isKioskMode ? (
              <input
                type="text"
                value={kioskCourierName}
                onChange={(e) => setKioskCourierName(e.target.value)}
                title="Đổi nhanh tên người giao trong tổ (~10 người)"
                placeholder="Người giao..."
                className="min-h-[34px] w-[92px] sm:w-[110px] rounded-lg bg-slate-800 border border-emerald-600 px-2 py-1 text-[11px] font-extrabold text-emerald-300 outline-none focus:border-emerald-400"
              />
            ) : (
              <button
                type="button"
                onClick={() => openDeliveryAuthModal(hasValidCourierSession ? 'CHANGE_PASS' : 'LOGIN')}
                className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold border ${
                  hasValidCourierSession
                    ? 'bg-emerald-950 border-emerald-600 text-emerald-300'
                    : 'bg-amber-950 border-amber-500 text-amber-300'
                }`}
                title={hasValidCourierSession ? 'Quản lý ca / Đổi MK' : 'Nhập mã NV giao'}
              >
                <Lock className="w-3 h-3" />
                <span>{hasValidCourierSession ? courierCode : 'Vào ca'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSearchBar((v) => !v)}
              className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border ${
                showSearchBar || searchQuery
                  ? 'bg-sky-600 border-sky-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
              aria-label="Tìm khoa hoặc tầng"
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => loadDeliveryData(false)}
              disabled={loading}
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
              aria-label="Làm mới"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <div className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[11px] border border-slate-700 shrink-0">
            <Calendar className="w-3 h-3 text-sky-400 shrink-0" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-bold text-white outline-none w-[98px] text-[11px]"
            />
          </div>

          <button
            type="button"
            onClick={() => setSelectedSession('ALL')}
            className={`min-h-[30px] rounded-lg px-2 py-1 text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
              selectedSession === 'ALL'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-800 text-slate-200 border border-slate-700'
            }`}
          >
            Tất cả
          </button>
          {CLINICAL_MEAL_SESSIONS.map((s) => (
            <button
              key={s.sessionCode}
              type="button"
              onClick={() => setSelectedSession(s.sessionCode)}
              className={`min-h-[30px] rounded-lg px-2 py-1 text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                selectedSession === s.sessionCode
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-800 text-slate-200 border border-slate-700'
              }`}
            >
              {SLOT_SHORT[s.sessionCode] || s.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-2.5 sm:p-4 space-y-2.5">
        {activeConfirmPayload ? (
          <form
            onSubmit={handleConfirmSubmit}
            className="rounded-2xl border-2 border-emerald-500 bg-white p-3.5 sm:p-4 shadow-md space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveSelection(null);
                  setInspectedCode(null);
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-extrabold text-slate-800"
              >
                <ArrowLeft className="w-4 h-4" /> Quay lại
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleQuickAutoFill}
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 px-2.5 py-1.5 text-xs font-extrabold text-amber-900"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-600" /> Điền chuẩn
                </button>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
                  {activeConfirmPayload.totalMeals} suất · {activeConfirmPayload.slotTitle}
                </span>
              </div>
            </div>

            {activeConfirmPayload.alerts?.length > 0 && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-xs text-rose-950 space-y-1">
                <div className="font-black text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Biến động suất ăn tại {activeConfirmPayload.deptName}:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeConfirmPayload.alerts.map((al, iAl) => (
                    <span
                      key={al.id || iAl}
                      className="inline-flex items-center gap-1 rounded-md bg-white border border-rose-200 px-2 py-0.5 text-[11px] font-bold text-rose-900"
                    >
                      {al.delta > 0 ? `+${al.delta}` : al.delta} suất {al.patientName ? `(${al.patientName})` : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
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
                      {labelText} · Lộ trình giường
                    </button>
                  );
                })}
              </div>

              {inspectedCode && (
                <div className="mt-2.5 rounded-xl border-2 border-sky-300 bg-sky-50/80 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-sky-950 uppercase flex items-center gap-1">
                      <Route className="w-3.5 h-3.5 text-sky-700" /> Lộ trình {inspectedCode} (Tầng → Buồng → Giường)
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
                        <div key={p.id || idx} className="py-1.5 flex flex-col gap-0.5">
                          <div className="font-black text-slate-900">
                            {idx + 1}. {p.patientName}{' '}
                            <span className="font-mono text-sky-800">({p.fullCode})</span> · SL: {p.qty}
                          </div>
                          <div className="text-slate-700 font-semibold">
                            Vị trí: <span className="text-rose-700 font-black">{p.roomBed}</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-sky-600" /> Tầng / Buồng giao
                </span>
                <input
                  type="text"
                  value={floorLabel}
                  onChange={(e) => setFloorLabel(e.target.value)}
                  placeholder="VD: 3B · Buồng 245..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-600" /> Giờ giao
                  </span>
                  <input
                    type="text"
                    value={actualTime}
                    onChange={(e) => setActualTime(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-mono font-bold text-slate-900"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-rose-600" /> Nhiệt độ
                  </span>
                  <input
                    type="text"
                    value={tempValue}
                    onChange={(e) => setTempValue(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-bold text-slate-900"
                  />
                </label>
              </div>
            </div>

            {isOverdue15Min && (
              <div className="rounded-xl border-2 border-rose-300 bg-rose-50/70 p-2.5 space-y-1 text-xs">
                <span className="font-black text-rose-800 flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  Giao trễ quá 15 phút so với giờ vàng SLA — Bắt buộc ghi lý do *
                </span>
                <input
                  type="text"
                  required
                  value={overdueReason}
                  onChange={(e) => setOverdueReason(e.target.value)}
                  placeholder="VD: Chờ thang máy khoa / Điều dưỡng bận giao ca..."
                  className="min-h-[40px] w-full rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            )}

            <div className="space-y-2 text-xs">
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
                  className="min-h-[44px] w-full rounded-xl border-2 border-emerald-400 bg-emerald-50/30 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </label>
              {(deptReceiverSuggestions[activeConfirmPayload.deptName] || []).length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] font-semibold text-slate-500">Gợi ý:</span>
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
                    <PenTool className="w-3.5 h-3.5 text-sky-700" /> Chữ ký điều dưỡng khoa (nếu cần)
                  </span>
                  {hasSignature && (
                    <button
                      type="button"
                      onClick={clearSignaturePad}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" /> Xóa chữ ký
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
                    className="w-full h-20 block cursor-crosshair"
                  />
                </div>
              </div>

              {activeConfirmPayload.existingSlip?.status === 'COMPLETED' && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-900">
                  Đã chốt trước đó lúc {activeConfirmPayload.existingSlip.actual_time || '--:--'} · NV giao: {activeConfirmPayload.existingSlip.delivered_by || '---'} · Nhận: {activeConfirmPayload.existingSlip.received_by || '---'}. Lưu lại sẽ cập nhật mới.
                </div>
              )}
            </div>

            <div className="sticky bottom-2 z-30 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-2.5 text-sm font-black text-white shadow-lg transition"
              >
                <ShieldCheck className="w-5 h-5" />
                {submitting ? 'Đang lưu biên bản...' : `XÁC NHẬN ĐÃ GIAO (${activeConfirmPayload.totalMeals} SUẤT)`}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-1.5 rounded-xl bg-white p-2 border border-slate-200 shadow-2xs overflow-x-auto">
              <div className="flex items-center gap-1 shrink-0">
                {[
                  ['PENDING_FIRST', `Chờ (${deliveryStats.pendingWards})`],
                  ['ONLY_PENDING', 'Chưa giao'],
                  ['ONLY_DONE', `Đã giao (${deliveryStats.completedWards})`],
                ].map(([fKey, fLabel]) => (
                  <button
                    key={fKey}
                    type="button"
                    onClick={() => setWardStatusFilter(fKey)}
                    className={`min-h-[32px] rounded-lg px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap transition ${
                      wardStatusFilter === fKey
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {fLabel}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setGroupMode('FLOOR')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-extrabold transition ${
                    groupMode === 'FLOOR' ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <Layers className="w-3 h-3" /> Tầng
                </button>
                <button
                  type="button"
                  onClick={() => setGroupMode('WARD')}
                  className={`px-2 py-1 rounded-md text-[10px] font-extrabold transition ${
                    groupMode === 'WARD' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Khoa
                </button>
              </div>
            </div>

            {(showSearchBar || searchQuery) && (
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus={showSearchBar}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm nhanh khoa, tầng (Tầng 7, 3B...) hoặc mã chế độ..."
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 py-1.5 text-xs font-medium text-slate-800 shadow-2xs focus:border-sky-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {groupMode === 'FLOOR' ? (
              <div className="space-y-3">
                {floorGroupedSections.map((sec) => (
                  <div key={sec.floorName} className="space-y-2">
                    <div className="flex items-center justify-between rounded-xl bg-sky-900 text-white px-3 py-1.5 text-xs font-extrabold shadow-2xs">
                      <span className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-sky-300" /> {sec.floorName} ({sec.cards.length} khoa)
                      </span>
                      <span>
                        <strong>{sec.totalMeals}</strong> suất · Chờ: <strong className="text-amber-300">{sec.pendingMeals}</strong>
                      </span>
                    </div>
                    <div className="space-y-2">
                      {sec.cards.map((card) => renderWardCard(card))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredSortedCards.map((card) => renderWardCard(card))}
              </div>
            )}

            {filteredSortedCards.length === 0 && !loading && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs font-semibold text-slate-500 shadow-2xs">
                Không có khoa hoặc suất ăn phù hợp với bộ lọc hiện tại.
              </div>
            )}
          </div>
        )}
      </main>

      {!isKioskMode && authModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-slate-900 text-emerald-400 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Xác thực Ca Giao Nhận (GNBL01–GNBL10)</h3>
                  <p className="text-[11px] text-slate-500">Quản lý phiên trực, mật khẩu và chuyển thiết bị</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode(null);
                  setCodeErrorModal('');
                }}
                aria-label="Đóng hộp thoại"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-extrabold">
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('LOGIN');
                  setCodeErrorModal('');
                  setConflictSessionInfo(null);
                }}
                className={`rounded-lg py-1.5 transition ${
                  authModalMode === 'LOGIN' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Vào ca
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('CHANGE_PASS');
                  setCodeErrorModal('');
                }}
                className={`rounded-lg py-1.5 transition ${
                  authModalMode === 'CHANGE_PASS' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đổi MK
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('RESET_PASS');
                  setCodeErrorModal('');
                }}
                className={`rounded-lg py-1.5 transition ${
                  authModalMode === 'RESET_PASS' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Quên MK (SĐT)
              </button>
            </div>

            {codeErrorModal && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 space-y-2">
                <div>{codeErrorModal}</div>
                {conflictSessionInfo && authModalMode === 'LOGIN' && (
                  <button
                    type="button"
                    disabled={authSubmitting}
                    onClick={(e) => handleSaveCodeModalSubmit(e, true)}
                    className="w-full rounded-lg bg-rose-700 hover:bg-rose-800 px-3 py-1.5 text-[11px] font-black text-white transition"
                  >
                    Thu hồi ca cũ ({conflictSessionInfo.device}) &amp; Vào ca {conflictSessionInfo.code}
                  </button>
                )}
              </div>
            )}

            {authModalMode === 'LOGIN' && (
              <form onSubmit={(e) => handleSaveCodeModalSubmit(e, false)} className="space-y-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Mã nhân viên giao (GNBL01–GNBL10) *</span>
                  <input
                    type="text"
                    required
                    value={codeInputModal}
                    onChange={(e) => setCodeInputModal(e.target.value)}
                    placeholder="VD: GNBL01"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono font-bold uppercase text-slate-900"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <PhoneCall className="w-3.5 h-3.5 text-sky-600" /> Số điện thoại cá nhân *
                  </span>
                  <input
                    type="tel"
                    required
                    value={phoneInputModal}
                    onChange={(e) => setPhoneInputModal(e.target.value)}
                    placeholder="09xxxxxxxx"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Mật khẩu ca giao (tối thiểu 4 ký tự) *</span>
                  <input
                    type="password"
                    required
                    value={passInputModal}
                    onChange={(e) => setPassInputModal(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                  />
                </label>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {hasValidCourierSession ? (
                    <button
                      type="button"
                      onClick={handleClearCourierSession}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-extrabold text-rose-700"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Thoát ca
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500">Kích hoạt lần đầu hoặc đăng nhập ca</span>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-2 text-xs font-black text-white shadow-sm"
                  >
                    {authSubmitting ? 'Đang xác thực...' : 'Xác nhận vào ca'}
                  </button>
                </div>
              </form>
            )}

            {authModalMode === 'CHANGE_PASS' && (
              <form onSubmit={handleChangeDeliveryPassword} className="space-y-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Mã nhân viên giao *</span>
                  <input
                    type="text"
                    required
                    value={codeInputModal}
                    onChange={(e) => setCodeInputModal(e.target.value)}
                    placeholder="GNBL01"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono font-bold uppercase text-slate-900"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Số điện thoại liên hệ</span>
                  <input
                    type="tel"
                    value={phoneInputModal}
                    onChange={(e) => setPhoneInputModal(e.target.value)}
                    placeholder="09xxxxxxxx"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Mật khẩu hiện tại *</span>
                  <input
                    type="password"
                    required
                    value={oldPassInputModal}
                    onChange={(e) => setOldPassInputModal(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="font-bold text-slate-700">Mật khẩu mới *</span>
                    <input
                      type="password"
                      required
                      value={newPassInputModal}
                      onChange={(e) => setNewPassInputModal(e.target.value)}
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-bold text-slate-700">Nhập lại MK mới *</span>
                    <input
                      type="password"
                      required
                      value={confirmPassInputModal}
                      onChange={(e) => setConfirmPassInputModal(e.target.value)}
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {hasValidCourierSession && (
                    <button
                      type="button"
                      onClick={handleClearCourierSession}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-extrabold text-rose-700"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Thoát ca
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="ml-auto min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 px-4 py-2 text-xs font-black text-white"
                  >
                    {authSubmitting ? 'Đang cập nhật...' : 'Lưu mật khẩu mới'}
                  </button>
                </div>
              </form>
            )}

            {authModalMode === 'RESET_PASS' && (
              <form onSubmit={handleResetDeliveryPasswordByPhone} className="space-y-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Mã nhân viên giao *</span>
                  <input
                    type="text"
                    required
                    value={codeInputModal}
                    onChange={(e) => setCodeInputModal(e.target.value)}
                    placeholder="GNBL01"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono font-bold uppercase text-slate-900"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Số điện thoại đã đăng ký *</span>
                  <input
                    type="tel"
                    required
                    value={phoneInputModal}
                    onChange={(e) => setPhoneInputModal(e.target.value)}
                    placeholder="09xxxxxxxx"
                    className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="font-bold text-slate-700">Mật khẩu mới *</span>
                    <input
                      type="password"
                      required
                      value={newPassInputModal}
                      onChange={(e) => setNewPassInputModal(e.target.value)}
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="font-bold text-slate-700">Nhập lại MK mới *</span>
                    <input
                      type="password"
                      required
                      value={confirmPassInputModal}
                      onChange={(e) => setConfirmPassInputModal(e.target.value)}
                      className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900"
                    />
                  </label>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="min-h-[42px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 px-4 py-2 text-xs font-black text-white"
                  >
                    {authSubmitting ? 'Đang đặt lại...' : 'Đặt lại MK & Vào ca'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}