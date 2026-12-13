import React, { useCallback, useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ChefHat,
  RefreshCw,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Lock,
  LogOut,
  ShieldCheck,
  Search,
  ChevronDown,
  ChevronUp,
  KeyRound,
  PhoneCall,
  X,
  Cloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { createKioskDb } from '../../lib/kioskDb';
import {
  CLINICAL_MEAL_SESSIONS,
  DIET_PATHOLOGY_GROUPS,
  parseHospitalDietCode,
} from '../clinical-meals/hospitalDietCatalog.mjs';
import ThreePartySwapAlertBridge from './ThreePartySwapAlertBridge';

const KITCHEN_SESSION_KEY = 'hnm.clinical_kitchen_mobile.session_user';
const KITCHEN_ACTION_LOG_KEY = 'hnm.clinical_kitchen_mobile.action_logs';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const ALLOWED_KITCHEN_CODES = [
  ...Array.from({ length: 10 }, (_, i) => `BBL${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 10 }, (_, i) => `NVBBL${String(i + 1).padStart(2, '0')}`),
];

const SLOT_SHORT = {
  SESSION_01: '06h Sáng',
  SESSION_02: '09h Phụ',
  SESSION_03: '11h Trưa',
  SESSION_04: '15h Phụ',
  SESSION_05: '17h Chiều',
  SESSION_06: '21h Tối',
};

const STAGE_META = {
  PENDING: {
    label: 'Chờ nấu',
    shortLabel: 'Chờ',
    badgeCls: 'bg-slate-100 text-slate-700 border-slate-200',
    next: 'PREPARING',
    actionLabel: 'Bắt đầu nấu',
    actionCls: 'bg-amber-500 hover:bg-amber-600 text-slate-950',
  },
  PREPARING: {
    label: 'Đang nấu',
    shortLabel: 'Nấu',
    badgeCls: 'bg-amber-100 text-amber-900 border-amber-300',
    next: 'PACKAGED',
    actionLabel: 'Đã đóng khay',
    actionCls: 'bg-sky-600 hover:bg-sky-700 text-white',
  },
  PACKAGED: {
    label: 'Đã đóng khay',
    shortLabel: 'Khay',
    badgeCls: 'bg-sky-100 text-sky-900 border-sky-300',
    next: 'DELIVERED',
    actionLabel: 'Xác nhận đã giao',
    actionCls: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  DELIVERED: {
    label: 'Đã giao',
    shortLabel: 'Giao',
    badgeCls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    next: null,
    actionLabel: 'Đã giao',
    actionCls: 'bg-emerald-600 text-white',
  },
};

const normalizeCode = (raw) => String(raw || '').trim().toUpperCase();
const normalizePhone = (raw) => String(raw || '').replace(/\D/g, '');
const isAllowedKitchenCode = (code) => ALLOWED_KITCHEN_CODES.includes(normalizeCode(code));

const hashKitchenPassword = async (code, rawPass) => {
  const text = `${normalizeCode(code)}::HNM_B1::${String(rawPass || '').trim()}`;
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
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const readSessionUser = () => {
  try {
    const raw =
      window.localStorage.getItem(KITCHEN_SESSION_KEY) ||
      window.sessionStorage.getItem(KITCHEN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.code && isAllowedKitchenCode(parsed.code)) return parsed;
    return null;
  } catch {
    return null;
  }
};

const writeSessionUser = (userObj) => {
  try {
    if (userObj) {
      window.localStorage.setItem(KITCHEN_SESSION_KEY, JSON.stringify(userObj));
      window.sessionStorage.setItem(KITCHEN_SESSION_KEY, JSON.stringify(userObj));
    } else {
      window.localStorage.removeItem(KITCHEN_SESSION_KEY);
      window.sessionStorage.removeItem(KITCHEN_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

const normalizeOrderStage = (rawStatus) => {
  const st = String(rawStatus || 'PENDING').trim().toUpperCase();
  if (st === 'DELIVERED' || st === 'COMPLETED' || st === 'DONE') return 'DELIVERED';
  if (st === 'PACKAGED' || st === 'PACKED' || st === 'READY') return 'PACKAGED';
  if (st === 'PREPARING' || st === 'PROCESSING' || st === 'COOKING') return 'PREPARING';
  return 'PENDING';
};

const readActionLogs = () => {
  try {
    const raw = window.localStorage.getItem(KITCHEN_ACTION_LOG_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeActionLog = (cardKey, text) => {
  try {
    const current = readActionLogs();
    current[cardKey] = text;
    window.localStorage.setItem(KITCHEN_ACTION_LOG_KEY, JSON.stringify(current));
  } catch {
    // ignore storage errors
  }
};

const detectNearestSession = () => {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const points = [
    { code: 'SESSION_01', target: 6 * 60 },
    { code: 'SESSION_02', target: 9 * 60 },
    { code: 'SESSION_03', target: 11 * 60 + 30 },
    { code: 'SESSION_04', target: 15 * 60 },
    { code: 'SESSION_05', target: 17 * 60 + 30 },
    { code: 'SESSION_06', target: 21 * 60 },
  ];
  let best = 'ALL';
  let bestDiff = 90;
  for (const p of points) {
    const d = Math.abs(mins - p.target);
    if (d <= bestDiff) {
      bestDiff = d;
      best = p.code;
    }
  }
  return best;
};

export default function ClinicalKitchenMobileStandalone({ kioskSession = null }) {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedSession, setSelectedSession] = useState(() => detectNearestSession());
  const [stageFilter, setStageFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [expandedCards, setExpandedCards] = useState({});
  const [localNotes, setLocalNotes] = useState(() => readActionLogs());

  const [orders, setOrders] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState('');
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [fetchFailed, setFetchFailed] = useState(false);
  const [realtimeDown, setRealtimeDown] = useState(false);

  const [currentStaff, setCurrentStaff] = useState(() => readSessionUser());
  const [authModalMode, setAuthModalMode] = useState(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [conflictSessionInfo, setConflictSessionInfo] = useState(null);

  const [codeInput, setCodeInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [oldPassInput, setOldPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Nếu mở từ /kiosk thì lấy thẳng tên người trực ca đã xác thực PIN ở ngoài
  const kioskActor = String(kioskSession?.actor_name || '').trim();
  const isKioskMode = Boolean(kioskActor);
  const staffCode = isKioskMode ? kioskActor : currentStaff?.code || '';
  const db = useMemo(
    () => createKioskDb(kioskSession),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kioskSession?.station_code, kioskSession?.session_token]
  );

  const fetchKitchenData = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const [ordRes, batchRes] = await Promise.all([
          db
            .from('hnm_therapeutic_orders')
            .select(
              'id, order_date, department, patient_name, room_bed, quantity, status, meal_session, hospital_diet_code, diet_code, production_batch_id, notes'
            )
            .eq('order_date', selectedDate),
          db
            .from('production_batches')
            .select('batch_id, dish_name, status, target_qty, therapeutic_recipe_id')
            .eq('batch_date', selectedDate),
        ]);
        if (ordRes.error) throw ordRes.error;
        if (batchRes.error) throw batchRes.error;
        setOrders((ordRes.data || []).filter((o) => !['Cancelled', 'CANCELLED'].includes(o.status)));
        setBatches(batchRes.data || []);
        setLastUpdatedAt(Date.now());
        setFetchFailed(false);
      } catch (err) {
        setFetchFailed(true);
        // Tải ngầm (silent) lỗi liên tục sẽ spam toast; chỉ báo toast khi người dùng chủ động tải.
        if (!silent) toast.error('Lỗi tải danh sách nấu Bệnh lý: ' + (err?.message || 'Không xác định'));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [selectedDate, db]
  );

  useEffect(() => {
    fetchKitchenData(false);
    const ch = supabase
      .channel(`clinical-kitchen-mobile-${selectedDate}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' },
        () => fetchKitchenData(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'production_batches' },
        () => fetchKitchenData(true)
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimeDown(false);
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') setRealtimeDown(true);
      });
    // Trạm Kiosk (anon) không nhận realtime sau khi khóa RLS → tải lại định kỳ
    const pollTimer = db.isKiosk ? window.setInterval(() => fetchKitchenData(true), 20000) : null;
    return () => {
      if (pollTimer) window.clearInterval(pollTimer);
      supabase.removeChannel(ch);
    };
  }, [selectedDate, fetchKitchenData, db]);

  useEffect(() => {
    if (isKioskMode || !currentStaff?.code || !currentStaff?.sessionToken) return;
    let cancelled = false;

    const verifyActiveSession = async () => {
      try {
        const { data, error } = await supabase
          .from('hnm_kitchen_staff_accounts')
          .select('active_session_token, active_device_label')
          .eq('staff_code', currentStaff.code)
          .maybeSingle();
        if (error || !data || cancelled) return;
        if (data.active_session_token && data.active_session_token !== currentStaff.sessionToken) {
          setCurrentStaff(null);
          writeSessionUser(null);
          toast.warning(
            `Ca làm việc ${currentStaff.code} đã được chuyển sang thiết bị khác (${data.active_device_label || 'Thiết bị mới'}).`
          );
        }
      } catch {
        // Bỏ qua nếu mất mạng tạm thời
      }
    };

    verifyActiveSession();
    const timer = window.setInterval(verifyActiveSession, 25000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isKioskMode, currentStaff?.code, currentStaff?.sessionToken]);

  const openAuthModal = (mode) => {
    if (isKioskMode) return;
    setAuthError('');
    setConflictSessionInfo(null);
    setCodeInput(staffCode || '');
    setPhoneInput(currentStaff?.phone || '');
    setPassInput('');
    setOldPassInput('');
    setNewPassInput('');
    setConfirmPassInput('');
    setAuthModalMode(mode);
  };

  const handleLogoutShift = async () => {
    const code = currentStaff?.code;
    const token = currentStaff?.sessionToken;
    setCurrentStaff(null);
    writeSessionUser(null);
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
    toast.info(`Đã thoát ca ${code || 'Bếp B1'}.`);
  };

  const handleLoginSubmit = async (e, forceTakeover = false) => {
    if (e?.preventDefault) e.preventDefault();
    const code = normalizeCode(codeInput);
    const phone = normalizePhone(phoneInput);
    const pass = String(passInput || '').trim();

    if (!isAllowedKitchenCode(code)) {
      setAuthError('Mã NV bếp phải thuộc BBL01–BBL10 hoặc NVBBL01–NVBBL10.');
      return;
    }
    if (phone.length < 9) {
      setAuthError('Vui lòng nhập số điện thoại cá nhân (tối thiểu 9 số).');
      return;
    }
    if (pass.length < 4) {
      setAuthError('Mật khẩu tối thiểu 4 ký tự.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError('');
    try {
      const passHash = await hashKitchenPassword(code, pass);
      const { data: dbRow, error: fetchErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .select('*')
        .eq('staff_code', code)
        .maybeSingle();

      if (fetchErr) throw fetchErr;

      if (dbRow) {
        if (normalizePhone(dbRow.phone) !== phone) {
          setAuthError('Số điện thoại không khớp với hồ sơ mã NV này.');
          return;
        }
        if (dbRow.password_hash !== passHash) {
          setAuthError('Mật khẩu không đúng.');
          return;
        }

        const updatedMs = dbRow.session_updated_at ? new Date(dbRow.session_updated_at).getTime() : 0;
        const isSessionAlive =
          Boolean(dbRow.active_session_token) &&
          dbRow.active_session_token !== currentStaff?.sessionToken &&
          Date.now() - updatedMs < SESSION_TTL_MS;

        if (isSessionAlive && !forceTakeover) {
          const timeStr = new Date(updatedMs).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          });
          setConflictSessionInfo({
            code,
            device: dbRow.active_device_label || 'Thiết bị khác',
            since: timeStr,
          });
          setAuthError(
            `Mã ${code} đang giữ ca trên ${dbRow.active_device_label || 'thiết bị khác'} từ ${timeStr}. Nếu bạn đổi máy, bấm nút "Thu hồi ca cũ & Vào ca" bên dưới.`
          );
          return;
        }
      }

      const newToken = createSessionToken();
      const deviceLabel = getDeviceLabel();
      const nowIso = new Date().toISOString();

      const { error: upsertErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .upsert(
          {
            staff_code: code,
            phone,
            password_hash: passHash,
            active_session_token: newToken,
            active_device_label: deviceLabel,
            session_updated_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'staff_code' }
        );

      if (upsertErr) throw upsertErr;

      const userObj = { code, phone, sessionToken: newToken };
      setCurrentStaff(userObj);
      writeSessionUser(userObj);
      setConflictSessionInfo(null);
      setAuthModalMode(null);
      toast.success(
        dbRow
          ? `Đã vào ca bếp B1: ${code} (Đã khóa phiên riêng cho thiết bị này)`
          : `Đã kích hoạt & khóa tài khoản bếp ${code} trên hệ thống!`
      );
    } catch (err) {
      setAuthError('Lỗi kết nối xác thực: ' + (err?.message || 'Không xác định'));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    const code = normalizeCode(codeInput || staffCode);
    const oldP = String(oldPassInput || '').trim();
    const newP = String(newPassInput || '').trim();
    const confirmP = String(confirmPassInput || '').trim();

    if (!isAllowedKitchenCode(code)) {
      setAuthError('Mã NV bếp không hợp lệ (BBL01–BBL10 hoặc NVBBL01–NVBBL10).');
      return;
    }
    if (newP.length < 4) {
      setAuthError('Mật khẩu mới tối thiểu 4 ký tự.');
      return;
    }
    if (newP !== confirmP) {
      setAuthError('Xác nhận mật khẩu mới chưa khớp.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError('');
    try {
      const { data: dbRow, error: fetchErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .select('*')
        .eq('staff_code', code)
        .maybeSingle();
      if (fetchErr) throw fetchErr;
      if (!dbRow) {
        setAuthError('Tài khoản này chưa kích hoạt. Vui lòng vào tab "Vào ca" để kích hoạt lần đầu.');
        return;
      }

      const oldHash = await hashKitchenPassword(code, oldP);
      if (dbRow.password_hash !== oldHash) {
        setAuthError('Mật khẩu hiện tại không đúng.');
        return;
      }

      const newHash = await hashKitchenPassword(code, newP);
      const newToken = createSessionToken();
      const phoneClean = normalizePhone(phoneInput) || dbRow.phone || '';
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
        .eq('staff_code', code);
      if (updErr) throw updErr;

      const updatedUser = { code, phone: phoneClean, sessionToken: newToken };
      setCurrentStaff(updatedUser);
      writeSessionUser(updatedUser);
      setAuthModalMode(null);
      toast.success(`Đã đổi mật khẩu & làm mới phiên bảo mật cho ${code}!`);
    } catch (err) {
      setAuthError('Lỗi đổi mật khẩu: ' + (err?.message || 'Không xác định'));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleResetPasswordByPhone = async (e) => {
    e.preventDefault();
    const code = normalizeCode(codeInput);
    const phone = normalizePhone(phoneInput);
    const newP = String(newPassInput || '').trim();
    const confirmP = String(confirmPassInput || '').trim();

    if (!isAllowedKitchenCode(code)) {
      setAuthError('Nhập đúng mã NV bếp (BBL01–BBL10 hoặc NVBBL01–NVBBL10).');
      return;
    }
    if (phone.length < 9) {
      setAuthError('Nhập đúng số điện thoại cá nhân đã đăng ký.');
      return;
    }
    if (newP.length < 4) {
      setAuthError('Mật khẩu mới tối thiểu 4 ký tự.');
      return;
    }
    if (newP !== confirmP) {
      setAuthError('Xác nhận mật khẩu mới chưa khớp.');
      return;
    }

    setAuthSubmitting(true);
    setAuthError('');
    try {
      const { data: dbRow, error: fetchErr } = await supabase
        .from('hnm_kitchen_staff_accounts')
        .select('*')
        .eq('staff_code', code)
        .maybeSingle();
      if (fetchErr) throw fetchErr;

      if (!dbRow) {
        setAuthError('Mã NV này chưa kích hoạt trên hệ thống. Vui lòng chọn tab "Vào ca" để tạo lần đầu.');
        return;
      }
      if (normalizePhone(dbRow.phone) !== phone) {
        setAuthError('Mã NV và Số điện thoại không khớp trên hồ sơ hệ thống.');
        return;
      }

      const newHash = await hashKitchenPassword(code, newP);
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
        .eq('staff_code', code);
      if (updErr) throw updErr;

      const userObj = { code, phone, sessionToken: newToken };
      setCurrentStaff(userObj);
      writeSessionUser(userObj);
      setConflictSessionInfo(null);
      setAuthModalMode(null);
      toast.success(`Đã đặt lại mật khẩu mới cho ${code} và thu hồi phiên trên thiết bị cũ!`);
    } catch (err) {
      setAuthError('Lỗi đặt lại mật khẩu: ' + (err?.message || 'Không xác định'));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const allSessionCards = useMemo(() => {
    const filtered = orders.filter(
      (o) => selectedSession === 'ALL' || o.meal_session === selectedSession
    );
    const map = {};

    filtered.forEach((o) => {
      const meta = parseHospitalDietCode(o.hospital_diet_code || o.diet_code || 'BT01');
      const baseCode = meta.baseCode || 'BT01';
      const grp = DIET_PATHOLOGY_GROUPS[meta.groupCode] || DIET_PATHOLOGY_GROUPS.BT;
      const batchUuid = o.production_batch_id || '';
      const key = `${baseCode}__${o.meal_session || 'SESSION_03'}__${batchUuid || 'NO_BATCH'}`;

      if (!map[key]) {
        map[key] = {
          key,
          baseCode,
          groupName: grp?.name || meta.groupName || 'Chế độ bệnh lý',
          station: grp?.defaultStation || meta.station || 'Tổ Bếp Bệnh lý',
          sessionCode: o.meal_session || 'SESSION_03',
          sessionLabel: SLOT_SHORT[o.meal_session] || o.meal_session || 'Khung giờ',
          batchId: o.production_batch_id || null,
          totalMeals: 0,
          orders: [],
          depts: new Set(),
          notesList: [],
          stageCounts: { PENDING: 0, PREPARING: 0, PACKAGED: 0, DELIVERED: 0 },
          status: 'PENDING',
        };
      }

      const qty = Number(o.quantity) || 1;
      const normSt = normalizeOrderStage(o.status);
      map[key].totalMeals += qty;
      map[key].stageCounts[normSt] += qty;
      map[key].orders.push({
        id: o.id,
        status: normSt,
        batchId: o.production_batch_id || null,
      });
      if (o.department) map[key].depts.add(String(o.department).replace(' (CSNB)', ''));
      if (o.notes && String(o.notes).trim()) {
        map[key].notesList.push(String(o.notes).trim());
      }
    });

    return Object.values(map)
      .map((card) => {
        let dominantStatus = 'PENDING';
        if (card.stageCounts.PENDING > 0) dominantStatus = 'PENDING';
        else if (card.stageCounts.PREPARING > 0) dominantStatus = 'PREPARING';
        else if (card.stageCounts.PACKAGED > 0) dominantStatus = 'PACKAGED';
        else if (card.stageCounts.DELIVERED > 0) dominantStatus = 'DELIVERED';
        return { ...card, status: dominantStatus };
      })
      .sort((a, b) => a.baseCode.localeCompare(b.baseCode, 'vi'));
  }, [orders, selectedSession]);

  const activeCookingCodes = useMemo(() => {
    const setCodes = new Set();
    if (staffCode) setCodes.add(staffCode);
    Object.values(localNotes || {}).forEach((txt) => {
      const m = /\[BẾP\s+([^\]]+?)\s+\d{2}:\d{2}/i.exec(String(txt || ''));
      if (m?.[1]) setCodes.add(m[1].trim());
    });
    return Array.from(setCodes);
  }, [staffCode, localNotes]);

  const stageSummary = useMemo(() => {
    const sums = { PENDING: 0, PREPARING: 0, PACKAGED: 0, DELIVERED: 0 };
    allSessionCards.forEach((c) => {
      sums.PENDING += c.stageCounts.PENDING;
      sums.PREPARING += c.stageCounts.PREPARING;
      sums.PACKAGED += c.stageCounts.PACKAGED;
      sums.DELIVERED += c.stageCounts.DELIVERED;
    });
    return sums;
  }, [allSessionCards]);

  const visibleDietCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSessionCards.filter((card) => {
      if (stageFilter !== 'ALL' && card.status !== stageFilter) return false;
      if (!q) return true;
      const deptStr = Array.from(card.depts).join(' ').toLowerCase();
      return (
        card.baseCode.toLowerCase().includes(q) ||
        card.groupName.toLowerCase().includes(q) ||
        card.station.toLowerCase().includes(q) ||
        deptStr.includes(q)
      );
    });
  }, [allSessionCards, stageFilter, searchQuery]);

  const totalMealsCount = useMemo(
    () => allSessionCards.reduce((sum, c) => sum + c.totalMeals, 0),
    [allSessionCards]
  );

  const handleAdvanceStage = async (card) => {
    const meta = STAGE_META[card.status];
    if (!meta?.next) return;

    if (!staffCode) {
      openAuthModal('LOGIN');
      toast.info(
        'Nhập mã NV bếp (BBL01–BBL10 / NVBBL01–NVBBL10), SĐT và mật khẩu trước khi thao tác.'
      );
      return;
    }

    const eligibleOrders = card.orders.filter((o) => o.status === card.status && o.id);
    if (!eligibleOrders.length) {
      toast.warning('Không có y lệnh ở trạng thái hiện tại để chuyển tiếp.');
      return;
    }

    const orderIds = eligibleOrders.map((o) => o.id);
    const targetStatus = meta.next;

    setBusyKey(card.key);
    try {
      if (isKioskMode && kioskSession?.station_code && kioskSession?.session_token) {
        // RPC trạm tự kiểm quyền module và ghi nhật ký bất biến (người thao tác lấy từ phiên PIN)
        const { error } = await supabase.rpc('fn_kiosk_set_therapeutic_order_status', {
          p_station_code: kioskSession.station_code,
          p_session_token: kioskSession.session_token,
          p_order_ids: orderIds,
          p_target_status: targetStatus,
          p_reference_code: `${card.baseCode} (${card.sessionLabel})`,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.rpc('fn_mobile_set_therapeutic_order_status', {
          p_order_ids: orderIds,
          p_target_status: targetStatus,
        });
        if (error) throw error;
      }

      const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const stampNote = `[BẾP ${staffCode} ${nowTime} → ${STAGE_META[targetStatus].label}]`;
      writeActionLog(card.key, stampNote);
      setLocalNotes((prev) => ({ ...prev, [card.key]: stampNote }));

      toast.success(
        `Đã cập nhật ${card.baseCode} (${card.sessionLabel}) → ${STAGE_META[targetStatus].label} [${staffCode}]`
      );
      await fetchKitchenData(true);
    } catch (err) {
      toast.error('Lỗi cập nhật tiến độ bếp: ' + (err?.message || 'Không xác định'));
    } finally {
      setBusyKey('');
    }
  };

  const toggleExpandCard = (key) => {
    setExpandedCards((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const [syncingDrive, setSyncingDrive] = useState(false);

  const handleSyncKitchenLogToDrive = async () => {
    if (syncingDrive) return;
    if (!allSessionCards.length) {
      toast.warning('Chưa có dữ liệu chế biến trong ngày để lưu lên Drive.');
      return;
    }

    setSyncingDrive(true);
    try {
      const rows = allSessionCards.map((c, idx) => ({
        STT: idx + 1,
        'Ngày chế biến': selectedDate.split('-').reverse().join('/'),
        'Khung giờ': c.sessionLabel,
        'Mã chế độ': c.baseCode,
        'Chế độ bệnh lý': c.groupName,
        'Tổ phụ trách': c.station,
        'Tổng số suất': c.totalMeals,
        'Chờ nấu': c.stageCounts.PENDING,
        'Đang nấu': c.stageCounts.PREPARING,
        'Đã đóng khay': c.stageCounts.PACKAGED,
        'Đã giao': c.stageCounts.DELIVERED,
        'Danh sách khoa': Array.from(c.depts).join(', '),
        'Nhật ký thao tác': localNotes[c.key] || c.notesList.join(' | ') || '',
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [
        { wch: 5 },
        { wch: 14 },
        { wch: 12 },
        { wch: 12 },
        { wch: 28 },
        { wch: 20 },
        { wch: 14 },
        { wch: 10 },
        { wch: 10 },
        { wch: 13 },
        { wch: 10 },
        { wch: 30 },
        { wch: 32 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'NhatKyBepBenhLy');

      const base64Str = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      const dataUri = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64Str}`;
      const submitTime = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      const fileName = `NhatKy_BepBenhLy_${selectedDate}_${submitTime.replace(/:/g, 'h')}.xlsx`;

      const { data, error } = await supabase.functions.invoke('upload-drive-evidence', {
        body: {
          fileName,
          driveFolderName:
            kioskSession?.drive_folder_name ||
            kioskSession?.station_name ||
            'Bếp nấu bệnh lý',
          station_code: kioskSession?.station_code || null,
          session_token: kioskSession?.session_token || null,
          streamType: 'KITCHEN_DIET',
          streamLabel: 'Nhật ký Bếp nấu bệnh lý',
          reportDate: selectedDate,
          submitTime,
          reportedBy: staffCode || 'Bếp B1',
          recipientLabel: 'Quản lý bếp & Dinh dưỡng',
          driveTargets: ['PERSONAL', 'COMPANY'],
          base64Data: dataUri,
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      });

      if (error || !data?.ok) {
        throw new Error(error?.message || data?.error || 'Không đẩy được file lên Google Drive');
      }
      toast.success('Đã lưu nhật ký Bếp nấu bệnh lý lên 2 Google Drive!');
    } catch (err) {
      toast.error('Lỗi đồng bộ Drive: ' + (err?.message || 'Không xác định'));
    } finally {
      setSyncingDrive(false);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-100 pb-12 font-sans">
      <header className="sticky top-0 z-30 bg-slate-900 text-white px-3 py-2 shadow-md space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xs sm:text-sm font-black truncate">Bếp B1 · Chế Biến</h1>
                <span className="rounded bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-xs font-black text-amber-300 shrink-0">
                  {totalMealsCount} suất
                </span>
              </div>
              <p className="text-xs text-slate-300 truncate">
                {visibleDietCards.length} nhóm ({totalMealsCount} suất) · {batches.length} mẻ/ngày · Ca:{' '}
                <strong>{activeCookingCodes.join(', ') || 'Chưa gắn'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isKioskMode && (
              <button
                type="button"
                onClick={() => openAuthModal(staffCode ? 'CHANGE_PASS' : 'LOGIN')}
                className={`max-md:min-h-11 min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold border ${
                  staffCode
                    ? 'bg-emerald-950 border-emerald-600 text-emerald-300'
                    : 'bg-amber-950 border-amber-500 text-amber-300'
                }`}
                title={staffCode ? 'Quản lý ca / Đổi MK' : 'Vào ca bếp'}
              >
                <Lock className="w-3 h-3" />
                <span>{staffCode || 'Vào ca'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSearchBar((v) => !v)}
              className={`max-md:min-h-11 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border ${
                showSearchBar || searchQuery
                  ? 'bg-sky-600 border-sky-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
              aria-label="Tìm kiếm"
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleSyncKitchenLogToDrive}
              disabled={syncingDrive}
              className="max-md:min-h-11 min-h-[34px] px-2.5 inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-xs font-black text-white"
              title="Lưu biên bản Excel ngày lên 2 Google Drive"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{syncingDrive ? 'Đang lưu...' : 'Lưu Drive'}</span>
            </button>

            <button
              type="button"
              onClick={() => fetchKitchenData(false)}
              disabled={loading}
              className="max-md:min-h-11 min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
              aria-label="Làm mới"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {(fetchFailed || (realtimeDown && !db.isKiosk)) && (
          <div role="alert" className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white">
            {fetchFailed ? 'Không tải được dữ liệu mới' : 'Mất kết nối cập nhật tự động'}
            {lastUpdatedAt ? `, dữ liệu cập nhật lần cuối lúc ${new Date(lastUpdatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}.` : '.'} Bấm nút làm mới để tải lại.
          </div>
        )}
        {lastUpdatedAt && !fetchFailed && !(realtimeDown && !db.isKiosk) && (
          <p className="text-xs text-slate-400">Cập nhật lúc {new Date(lastUpdatedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
        )}

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <div className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs border border-slate-700 shrink-0">
            <Calendar className="w-3 h-3 text-amber-400 shrink-0" />
            <input aria-label="Chọn ngày"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-bold text-white outline-none w-[98px] text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => setSelectedSession('ALL')}
            className={`max-md:min-h-11 min-h-[30px] rounded-lg px-2 py-1 text-xs font-extrabold whitespace-nowrap shrink-0 ${
              selectedSession === 'ALL'
                ? 'bg-amber-400 text-slate-950'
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
              className={`max-md:min-h-11 min-h-[30px] rounded-lg px-2 py-1 text-xs font-extrabold whitespace-nowrap shrink-0 ${
                selectedSession === s.sessionCode
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-200 border border-slate-700'
              }`}
            >
              {SLOT_SHORT[s.sessionCode] || s.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-2.5 sm:p-4 space-y-2.5">
        <div className="grid grid-cols-4 gap-1.5">
          {[
            {
              key: 'PENDING',
              label: 'Chờ',
              count: stageSummary.PENDING,
              activeCls: 'bg-slate-900 text-white border-slate-900',
            },
            {
              key: 'PREPARING',
              label: 'Nấu',
              count: stageSummary.PREPARING,
              activeCls: 'bg-amber-500 text-slate-950 border-amber-500',
            },
            {
              key: 'PACKAGED',
              label: 'Khay',
              count: stageSummary.PACKAGED,
              activeCls: 'bg-sky-600 text-white border-sky-600',
            },
            {
              key: 'DELIVERED',
              label: 'Giao',
              count: stageSummary.DELIVERED,
              activeCls: 'bg-emerald-600 text-white border-emerald-600',
            },
          ].map((item) => {
            const isSelected = stageFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setStageFilter((prev) => (prev === item.key ? 'ALL' : item.key))}
                className={`max-md:min-h-11 rounded-lg border px-2 py-1.5 flex items-center justify-center gap-1 text-xs transition shadow-2xs ${
                  isSelected
                    ? item.activeCls
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-bold">{item.label}:</span>
                <span className="font-black">{item.count}</span>
              </button>
            );
          })}
        </div>

        {(showSearchBar || searchQuery) && (
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus={showSearchBar}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã (BT01, DD06A...), chế độ hoặc khoa..."
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 py-1.5 text-xs font-medium text-slate-800 shadow-2xs focus:border-sky-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa"
                className="max-md:min-h-11 max-md:min-w-11 absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <ThreePartySwapAlertBridge
          key={`${selectedDate}__${selectedSession}`}
          selectedDate={selectedDate}
          defaultSession={selectedSession}
          mode="KITCHEN_MOBILE"
          kioskSession={kioskSession}
          actorLabel={staffCode ? `Bếp B1 (${staffCode})` : 'Bếp B1'}
          onDataChanged={() => fetchKitchenData(true)}
        />

        <div className="space-y-2">
          {visibleDietCards.map((card) => {
            const stMeta = STAGE_META[card.status] || STAGE_META.PENDING;
            const isExpanded = Boolean(expandedCards[card.key]);
            const deptArr = Array.from(card.depts);
            const combinedNote =
              localNotes[card.key] || card.notesList[card.notesList.length - 1] || '';

            return (
              <div
                key={card.key}
                className="rounded-xl bg-white border border-slate-200 p-3 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-0.5 flex-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="rounded bg-slate-900 text-amber-300 px-2 py-0.5 font-mono text-xs font-black">
                        {card.baseCode}
                      </span>
                      <span className="rounded bg-sky-50 border border-sky-200 text-sky-900 px-1.5 py-0.5 text-xs font-bold">
                        {card.sessionLabel}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-xs font-black ${stMeta.badgeCls}`}
                      >
                        {stMeta.label}
                      </span>
                    </div>

                    <div className="text-xs sm:text-sm font-black text-slate-900 leading-snug pt-0.5">
                      {card.groupName}
                    </div>

                    <div className="text-xs text-slate-500 font-medium truncate">
                      {card.station} · {deptArr.length} khoa
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <div className="text-right leading-none">
                      <span className="text-base font-black text-slate-900">{card.totalMeals}</span>
                      <span className="text-xs font-bold text-slate-500 ml-1">suất</span>
                    </div>

                    {stMeta.next ? (
                      <button
                        type="button"
                        disabled={busyKey === card.key}
                        onClick={() => handleAdvanceStage(card)}
                        className={`max-md:min-h-11 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black inline-flex items-center gap-1 shadow-2xs transition ${stMeta.actionCls}`}
                      >
                        <span>{busyKey === card.key ? 'Đang lưu...' : stMeta.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-black inline-flex items-center gap-1 bg-emerald-600 text-white">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã giao
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => toggleExpandCard(card.key)}
                    className="inline-flex items-center gap-1 font-bold text-sky-700 hover:text-sky-900"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                    {isExpanded ? 'Thu gọn khoa' : `${deptArr.length} khoa`}
                  </button>
                  <span className="font-mono text-slate-400">
                    Chờ:{card.stageCounts.PENDING} · Nấu:{card.stageCounts.PREPARING} · Khay:
                    {card.stageCounts.PACKAGED} · Giao:{card.stageCounts.DELIVERED}
                  </span>
                </div>

                {isExpanded && (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-xs text-slate-700 space-y-1">
                    <div>
                      <span className="font-bold text-slate-900">Khoa: </span>
                      {deptArr.length > 0 ? deptArr.join(', ') : 'Chưa rõ khoa'}
                    </div>
                    {combinedNote && (
                      <div>
                        <span className="font-bold text-slate-900">Ghi chú: </span>
                        <span>{combinedNote}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {visibleDietCards.length === 0 && !loading && (
            <div className="rounded-xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
              Không có chế độ bệnh lý nào khớp bộ lọc cho ngày <strong>{selectedDate}</strong>.
            </div>
          )}
        </div>
      </main>

      {!isKioskMode && authModalMode && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border-2 border-amber-400 p-4 sm:p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                <h2 className="text-sm font-black text-slate-900">
                  {authModalMode === 'LOGIN'
                    ? 'Ca Bếp B1 (BBL01–BBL10 / NVBBL01–NVBBL10)'
                    : authModalMode === 'CHANGE_PASS'
                      ? 'Quản lý ca & Đổi MK'
                      : 'Đặt lại mật khẩu bằng SĐT'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalMode(null)}
                className="max-md:min-h-11 max-md:min-w-11 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {staffCode && (
              <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs">
                <span className="font-bold text-emerald-950">
                  Đang giữ ca: <strong>{staffCode}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleLogoutShift}
                  className="max-md:min-h-11 inline-flex items-center gap-1 rounded-lg bg-rose-600 hover:bg-rose-700 px-2.5 py-1 text-xs font-black text-white"
                >
                  <LogOut className="w-3 h-3" /> Thoát ca
                </button>
              </div>
            )}

            <div className="flex gap-1.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => openAuthModal('LOGIN')}
                className={`max-md:min-h-11 flex-1 py-1.5 rounded-lg border ${
                  authModalMode === 'LOGIN'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Vào ca
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('CHANGE_PASS')}
                className={`max-md:min-h-11 flex-1 py-1.5 rounded-lg border ${
                  authModalMode === 'CHANGE_PASS'
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <KeyRound className="w-3 h-3" /> Đổi MK
                </span>
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('FORGOT_PASS')}
                className={`max-md:min-h-11 flex-1 py-1.5 rounded-lg border ${
                  authModalMode === 'FORGOT_PASS'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <PhoneCall className="w-3 h-3" /> SĐT
                </span>
              </button>
            </div>

            {authModalMode === 'LOGIN' && (
              <form onSubmit={(e) => handleLoginSubmit(e, false)} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  autoFocus
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Mã NV (VD: BBL01 hoặc NVBBL01)..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-black uppercase text-slate-900"
                />
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Số điện thoại cá nhân..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold text-slate-900"
                />
                <input
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Mật khẩu..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                {authError && <p className="text-rose-600 font-bold">{authError}</p>}
                {conflictSessionInfo && (
                  <button
                    type="button"
                    disabled={authSubmitting}
                    onClick={() => handleLoginSubmit(null, true)}
                    className="max-md:min-h-11 min-h-[38px] w-full rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-black"
                  >
                    {authSubmitting
                      ? 'Đang thu hồi ca cũ...'
                      : `Thu hồi ca cũ trên ${conflictSessionInfo.device} & Vào ca`}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="max-md:min-h-11 min-h-[40px] w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black"
                >
                  {authSubmitting ? 'Đang xác thực...' : 'Xác nhận vào ca'}
                </button>
              </form>
            )}

            {authModalMode === 'CHANGE_PASS' && (
              <form onSubmit={handleChangePasswordSubmit} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  autoFocus
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Mã NV (BBL01–BBL10 / NVBBL01–NVBBL10)..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-black uppercase text-slate-900"
                />
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Số điện thoại cá nhân..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold text-slate-900"
                />
                <input
                  type="password"
                  value={oldPassInput}
                  onChange={(e) => setOldPassInput(e.target.value)}
                  placeholder="Mật khẩu hiện tại..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900"
                />
                <input
                  type="password"
                  value={newPassInput}
                  onChange={(e) => setNewPassInput(e.target.value)}
                  placeholder="Mật khẩu mới (tối thiểu 4 ký tự)..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                <input
                  type="password"
                  value={confirmPassInput}
                  onChange={(e) => setConfirmPassInput(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                {authError && <p className="text-rose-600 font-bold">{authError}</p>}
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="max-md:min-h-11 min-h-[40px] w-full rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white font-black"
                >
                  {authSubmitting ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
                </button>
              </form>
            )}

            {authModalMode === 'FORGOT_PASS' && (
              <form onSubmit={handleResetPasswordByPhone} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  autoFocus
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Mã NV (BBL01–BBL10 / NVBBL01–NVBBL10)..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-mono font-black uppercase text-slate-900"
                />
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Số điện thoại cá nhân đã đăng ký..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                <input
                  type="password"
                  value={newPassInput}
                  onChange={(e) => setNewPassInput(e.target.value)}
                  placeholder="Nhập mật khẩu mới (tối thiểu 4 ký tự)..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                <input
                  type="password"
                  value={confirmPassInput}
                  onChange={(e) => setConfirmPassInput(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
                {authError && <p className="text-rose-600 font-bold">{authError}</p>}
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="max-md:min-h-11 min-h-[40px] w-full rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-black"
                >
                  {authSubmitting ? 'Đang xác minh...' : 'Xác minh SĐT & Đặt mật khẩu mới'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}