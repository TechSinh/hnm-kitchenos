import { sendTelegramMessage } from '../../lib/telegramNotifier.mjs';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Scale,
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  CheckCheck,
  Building2,
  Clock,
  Calendar,
  UserCheck,
  FileImage,
  Send,
  ZoomIn,
  X,
  LogOut,
  ClipboardList,
  Layers,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { getIdempotencyKey, clearIdempotencyKey } from '../../lib/idempotencyKey';
import { useAuth } from '../../contexts/AuthContext';

const KIOSK_SESSION_STORAGE_KEY = 'hnm_kiosk_session_v2';

const STAFF_PROFILES = [
  {
    name: 'QA Trạm cân Ca 1',
    roleTitle: 'CSKH – Cân thực phẩm',
    defaultStream: 'TYPE_1_CANTEEN',
    defaultFloor: 'FLOOR_2',
    defaultRecipient: 'ACCOUNTING_AND_ALL',
  },
  {
    name: 'QA Trạm cân Ca 2',
    roleTitle: 'QC – Bệnh lý',
    defaultStream: 'TYPE_3_THERAPEUTIC',
    defaultFloor: 'WARD_3_TOP',
    defaultRecipient: 'ACCOUNTING_AND_ALL',
  },
];

const STREAM_OPTIONS = [
  {
    code: 'TYPE_1_CANTEEN',
    shortLabel: 'Loại 1: Căng tin T2/T4',
    label: 'Loại 1 – Thực phẩm không bán hết & khách ăn thừa (Tầng 2, Tầng 4)',
  },
  {
    code: 'TYPE_2_VEGETARIAN',
    shortLabel: 'Loại 2: Đồ chay T4',
    label: 'Loại 2 – Thức ăn thừa Tổ bán đồ chay (Cơm, Phở, Cháo – Tầng 4)',
  },
  {
    code: 'TYPE_3_THERAPEUTIC',
    shortLabel: 'Loại 3: Bệnh lý',
    label: 'Loại 3 – Thức ăn thừa Bệnh lý (03 khoa nhiều suất / BN / Hủy–Nấu dư)',
  },
];

const AREA_OPTIONS_BY_STREAM = {
  TYPE_1_CANTEEN: [
    { code: 'ALL_FLOORS', label: 'Gộp chung các tầng (Tầng 2 + Tầng 4)' },
    { code: 'FLOOR_2', label: 'Tầng 2 (Căng tin / Quầy bán hàng)' },
    { code: 'FLOOR_4', label: 'Tầng 4 (Căng tin / Quầy bán hàng)' },
  ],
  TYPE_2_VEGETARIAN: [
    { code: 'FLOOR_4_VEG', label: 'Tầng 4 – Tổ bán đồ chay (Cơm / Phở / Cháo)' },
    { code: 'FLOOR_2_VEG', label: 'Tầng 2 – Quầy chay (nếu phát sinh)' },
  ],
  TYPE_3_THERAPEUTIC: [
    { code: 'WARD_3_TOP', label: '03 khoa nội trú nhiều suất nhất (Theo KDDLS)' },
    { code: 'WARD_OTHER', label: 'Khoa nội trú / Bếp B1 khác' },
  ],
};

const MEAL_SESSION_OPTIONS = [
  { sessionCode: 'MORNING_MAIN', label: 'Sáng' },
  { sessionCode: 'LUNCH_MAIN', label: 'Trưa' },
  { sessionCode: 'DINNER_MAIN', label: 'Tối' },
  { sessionCode: 'SNACK_SUB', label: 'Phụ' },
];

const CATEGORIES_BY_STREAM = {
  TYPE_1_CANTEEN: [
    { code: 'UNSOLD_BY_DISH', label: 'Thực phẩm không bán hết (chia rõ món)' },
    { code: 'CUSTOMER_MIXED', label: 'Thức ăn thừa của khách (hỗn độn)' },
    { code: 'RICE', label: 'Cơm trắng dư (quầy)' },
    { code: 'SAVORY_DISH', label: 'Món mặn dư (quầy)' },
    { code: 'SOUP_BROTH', label: 'Canh / Nước dùng dư (quầy)' },
  ],
  TYPE_2_VEGETARIAN: [
    { code: 'VEG_RICE_UNSOLD', label: 'Cơm chay chưa bán hết (Tầng 4)' },
    { code: 'VEG_PHO_UNSOLD', label: 'Phở chay chưa bán hết (Tầng 4)' },
    { code: 'VEG_PORRIDGE_UNSOLD', label: 'Cháo chay chưa bán hết (Tầng 4)' },
    { code: 'VEG_DISH_UNSOLD', label: 'Món chay khác chưa bán hết (Tầng 4)' },
    { code: 'VEG_CUSTOMER_LEFTOVER', label: 'Thức ăn chay khách ăn thừa (hỗn độn)' },
  ],
  TYPE_3_THERAPEUTIC: [
    { code: 'THERAPEUTIC_UNKNOWN_SPLIT', label: 'Thừa bệnh lý (chưa rõ thừa BN hay hủy/nấu dư)' },
    { code: 'PATIENT_TRAY_LEFTOVER', label: 'Thức ăn thừa của bệnh nhân (khay thu hồi)' },
    { code: 'CANCELLED_OR_OVERCOOKED', label: 'Thừa do bệnh nhân hủy / bếp nấu dư' },
  ],
};

const DB_SAFE_CATEGORY_MAP = {
  UNSOLD_BY_DISH: 'UNSOLD_PORTION',
  CUSTOMER_MIXED: 'CUSTOMER_RETURN',
  RICE: 'RICE',
  SAVORY_DISH: 'SAVORY_DISH',
  SOUP_BROTH: 'SOUP_BROTH',
  VEG_RICE_UNSOLD: 'UNSOLD_PORTION',
  VEG_PHO_UNSOLD: 'UNSOLD_PORTION',
  VEG_PORRIDGE_UNSOLD: 'UNSOLD_PORTION',
  VEG_DISH_UNSOLD: 'UNSOLD_PORTION',
  VEG_CUSTOMER_LEFTOVER: 'CUSTOMER_RETURN',
  THERAPEUTIC_UNKNOWN_SPLIT: 'CUSTOMER_RETURN',
  PATIENT_TRAY_LEFTOVER: 'CUSTOMER_RETURN',
  CANCELLED_OR_OVERCOOKED: 'UNSOLD_PORTION',
};

const THERAPEUTIC_ORIGIN_OPTIONS = [
  { code: 'UNSPECIFIED', label: 'Chưa rõ / Đang phân loại lại' },
  { code: 'PATIENT_LEFTOVER', label: 'Thừa của bệnh nhân (thu hồi khay)' },
  { code: 'KITCHEN_OVERCOOK_OR_CANCEL', label: 'Thừa do bếp nấu dư hoặc bệnh nhân hủy' },
];

const RECIPIENT_OPTIONS = [
  { code: 'ACCOUNTING_AND_TQLD', label: 'Kế toán + TQLĐ (Tổng Quản lý)' },
  { code: 'ACCOUNTING_ONLY', label: 'Phòng Kế toán' },
  { code: 'TQLD_ONLY', label: 'TQLĐ (Tổng Quản lý)' },
  { code: 'ACCOUNTING_AND_ALL', label: 'Kế toán + TQLĐ + Bếp B1 + QA' },
];

const FLOOR_STORAGE_KEY = 'hnm_leftover_mobile_floor_v2';
const STREAM_STORAGE_KEY = 'hnm_leftover_mobile_stream_v2';
const REPORTER_STORAGE_KEY = 'hnm_leftover_mobile_reporter_v2';

const todayIso = () => new Date().toISOString().slice(0, 10);

const detectNearestMealSession = () => {
  const h = new Date().getHours();
  if (h < 9) return 'MORNING_MAIN';
  if (h < 14) return 'LUNCH_MAIN';
  if (h < 16) return 'SNACK_SUB';
  return 'DINNER_MAIN';
};

const roundToTenth = (num) => Math.round((Number(num) || 0) * 10) / 10;

const formatTimeVi = (isoTs) => {
  if (!isoTs) return '';
  const dt = new Date(isoTs);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
};

const isItemApprovedStage23 = (item) => {
  const st = String(item?.status || '').toUpperCase();
  return st === 'REVIEWED' || st === 'APPROVED' || st === 'VERIFIED' || st === 'CONFIRMED';
};

const isSessionExpiredMessage = (msg) => {
  const txt = String(msg || '').toLowerCase();
  return (
    txt.includes('phiên làm việc hết hạn') ||
    txt.includes('không hợp lệ') ||
    txt.includes('nhập lại mã pin')
  );
};

const clearStoredKioskSession = () => {
  try {
    sessionStorage.removeItem(KIOSK_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
};

const buildDateFolderPath = (isoDateStr) => {
  const parts = String(isoDateStr || todayIso()).split('-');
  const yyyy = parts[0] || String(new Date().getFullYear());
  const mm = parts[1] || String(new Date().getMonth() + 1).padStart(2, '0');
  const dd = parts[2] || String(new Date().getDate()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd}`;
};

const buildStorageSafeFileName = ({ areaCode, weightKg, reporter, timeStr, ext }) => {
  const areaTag = String(areaCode || 'AREA').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeReporter = String(reporter || 'NhanVien')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeTime = String(timeStr || '').replace(/[:]/g, 'h');
  return `${areaTag}_${weightKg}kg_${safeReporter}_${safeTime}.${ext}`;
};

const buildDriveReadableFileName = ({
  areaCode,
  streamCode,
  weightKg,
  dishNote,
  reporter,
  timeStr,
  ext,
}) => {
  const streamTag =
    streamCode === 'TYPE_2_VEGETARIAN'
      ? 'Loai2_ChayT4'
      : streamCode === 'TYPE_3_THERAPEUTIC'
        ? 'Loai3_BenhLy'
        : 'Loai1_CangTin';
  const areaTag = String(areaCode || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanDish = String(dishNote || 'ThucAnThua')
    .trim()
    .replace(/[\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 40);
  const cleanReporter = String(reporter || 'NhanVien')
    .trim()
    .replace(/[\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ');
  const hhmm = String(timeStr || '')
    .split(':')
    .slice(0, 2)
    .join('h');
  return `${streamTag}${areaTag ? `_${areaTag}` : ''} - ${weightKg}kg - ${cleanDish} - ${cleanReporter} (${hhmm}).${ext}`;
};

const prepareImageForUpload = async (file) => {
  if (!file || !file.type?.startsWith('image/')) {
    return { uploadFile: file, ext: 'jpg', mimeType: file?.type || 'image/jpeg' };
  }
  try {
    const imgUrl = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = imgUrl;
    });

    const maxSide = 1440;
    let { width, height } = img;
    if (width > maxSide || height > maxSide) {
      if (width >= height) {
        height = Math.round((height * maxSide) / width);
        width = maxSide;
      } else {
        width = Math.round((width * maxSide) / height);
        height = maxSide;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(imgUrl);

    const blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82));
    if (blob && blob.size > 0 && blob.size < file.size) {
      const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
        type: 'image/jpeg',
      });
      return { uploadFile: compressedFile, ext: 'jpg', mimeType: 'image/jpeg' };
    }
  } catch {
    // Fallback dùng file gốc
  }

  const rawExt =
    (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  return { uploadFile: file, ext: rawExt, mimeType: file.type || 'image/jpeg' };
};

const uploadToGoogleDriveEdge = async ({ file, ...metadata }) => {
  if (!file) return { syncedPersonal: false, syncedCompany: false };
  try {
    const base64Data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });

    const { data, error } = await supabase.functions.invoke('upload-drive-evidence', {
      body: {
        ...metadata,
        driveTargets: ['PERSONAL', 'COMPANY'],
        base64Data,
        mimeType: file.type || 'image/jpeg',
      },
    });
    if (error || !data?.ok) {
      console.warn('[DriveSync] Không đồng bộ được Drive:', error?.message || data?.error);
      return { syncedPersonal: false, syncedCompany: false };
    }
    return {
      syncedPersonal: Boolean(data?.targets?.personal ?? data?.ok),
      syncedCompany: Boolean(data?.targets?.company),
    };
  } catch (err) {
    console.warn('[DriveSync] Exception:', err);
    return { syncedPersonal: false, syncedCompany: false };
  }
};

export default function LeftoverMealsMobileStandalone({ defaultFloor = 'FLOOR_2', kioskSession = null }) {
  const auth = useAuth?.() || {};
  const user = auth?.user || null;
  const signOut = auth?.signOut;

  const submitKeyRef = useRef(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const formOpenedAtRef = useRef(0);
  const [lastSubmitSummary, setLastSubmitSummary] = useState('');
  const [reportDate, setReportDate] = useState(() => todayIso());

  useEffect(() => {
    formOpenedAtRef.current = Date.now();
  }, []);

  const [reportedBy, setReportedBy] = useState(() => {
    if (kioskSession?.actor_name) return kioskSession.actor_name;
    try {
      const saved = localStorage.getItem(REPORTER_STORAGE_KEY);
      if (saved && saved.trim()) return saved;
      return 'QA Trạm cân Ca 1';
    } catch {
      return 'QA Trạm cân Ca 1';
    }
  });

  useEffect(() => {
    if (kioskSession?.actor_name) {
      setReportedBy(kioskSession.actor_name);
    }
  }, [kioskSession?.actor_name]);

  const [streamType, setStreamType] = useState(() => {
    try {
      const saved = localStorage.getItem(STREAM_STORAGE_KEY);
      if (
        saved === 'TYPE_1_CANTEEN' ||
        saved === 'TYPE_2_VEGETARIAN' ||
        saved === 'TYPE_3_THERAPEUTIC'
      ) {
        return saved;
      }
      return reportedBy === 'QA Trạm cân Ca 2' ? 'TYPE_3_THERAPEUTIC' : 'TYPE_1_CANTEEN';
    } catch {
      return 'TYPE_1_CANTEEN';
    }
  });

  const [floorCode, setFloorCode] = useState(() => {
    try {
      const saved = localStorage.getItem(FLOOR_STORAGE_KEY);
      if (saved) return saved;
      return streamType === 'TYPE_3_THERAPEUTIC'
        ? 'WARD_3_TOP'
        : streamType === 'TYPE_2_VEGETARIAN'
          ? 'FLOOR_4_VEG'
          : defaultFloor === 'FLOOR_4'
            ? 'FLOOR_4'
            : 'FLOOR_2';
    } catch {
      return 'FLOOR_2';
    }
  });

  const [mealSession, setMealSession] = useState(() => detectNearestMealSession());
  const [leftoverCategory, setLeftoverCategory] = useState(
    () => CATEGORIES_BY_STREAM[streamType]?.[0]?.code || 'UNSOLD_BY_DISH'
  );
  const [therapeuticOrigin, setTherapeuticOrigin] = useState('UNSPECIFIED');
  const [wardName, setWardName] = useState('');
  const [tareKg, setTareKg] = useState('0');
  const [weightKg, setWeightKg] = useState('');
  const [notes, setNotes] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [recipientCode, setRecipientCode] = useState('ACCOUNTING_AND_ALL');
  const [zoomImageUrl, setZoomImageUrl] = useState('');

  const [myTodayRecords, setMyTodayRecords] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [activeStreamFilter, setActiveStreamFilter] = useState('ALL');
  const [activeStageTab, setActiveStageTab] = useState('STAGE_1');

  const handleSessionInvalid = useCallback((errMsg) => {
    clearStoredKioskSession();
    toast.error(errMsg || 'Phiên làm việc trạm đã hết hạn, vui lòng đăng nhập lại mã PIN.');
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }, []);

  const persistPrefs = (nextReporter, nextStream, nextArea) => {
    try {
      if (nextReporter) localStorage.setItem(REPORTER_STORAGE_KEY, nextReporter);
      if (nextStream) localStorage.setItem(STREAM_STORAGE_KEY, nextStream);
      if (nextArea) localStorage.setItem(FLOOR_STORAGE_KEY, nextArea);
    } catch {
      // ignore
    }
  };

  const handleReporterSelectChange = (nextName) => {
    setReportedBy(nextName);
    const prof = STAFF_PROFILES.find((p) => p.name === nextName);
    if (prof) {
      const nextStream = prof.defaultStream;
      const nextArea = prof.defaultFloor;
      const nextCat = CATEGORIES_BY_STREAM[nextStream]?.[0]?.code || 'UNSOLD_BY_DISH';
      setStreamType(nextStream);
      setFloorCode(nextArea);
      setLeftoverCategory(nextCat);
      persistPrefs(nextName, nextStream, nextArea);
    }
  };

  const handleStreamChange = (nextStream) => {
    setStreamType(nextStream);
    const areas = AREA_OPTIONS_BY_STREAM[nextStream] || [];
    const nextArea = areas[0]?.code || 'FLOOR_2';
    const nextCat = CATEGORIES_BY_STREAM[nextStream]?.[0]?.code || 'UNSOLD_BY_DISH';
    setFloorCode(nextArea);
    setLeftoverCategory(nextCat);
    persistPrefs(reportedBy, nextStream, nextArea);
  };

  const handleFloorChange = (nextArea) => {
    setFloorCode(nextArea);
    persistPrefs(reportedBy, streamType, nextArea);
  };

  useEffect(() => {
    if (!evidenceFiles.length) {
      setPreviewUrls([]);
      return;
    }
    const urls = evidenceFiles.map((f) => URL.createObjectURL(f));
    setPreviewUrls(urls);
    formOpenedAtRef.current = Date.now();
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [evidenceFiles]);

  const fetchTodaySubmissions = useCallback(async () => {
    try {
      const { session_token: sessionToken, station_code: stationCode } = kioskSession || {};
      const hasKioskToken = Boolean(sessionToken && stationCode);
      if (hasKioskToken) {
        const { data: rpcRes, error } = await supabase.rpc('fn_kiosk_list_leftover_meals', {
          p_station_code: stationCode,
          p_session_token: sessionToken,
          p_report_date: reportDate,
        });
        if (error) {
          if (isSessionExpiredMessage(error.message)) {
            handleSessionInvalid(error.message);
            return;
          }
          throw error;
        }
        if (rpcRes && rpcRes.success === false) {
          if (isSessionExpiredMessage(rpcRes.error)) {
            handleSessionInvalid(rpcRes.error);
            return;
          }
          throw new Error(rpcRes.error || 'Không tải được dữ liệu báo cáo thức ăn thừa');
        }
        setMyTodayRecords(Array.isArray(rpcRes?.data) ? rpcRes.data : []);
        return;
      }

      const { data, error } = await supabase
        .from('hnm_leftover_meals')
        .select(
          'id, floor_code, meal_session, leftover_category, weight_kg, reported_by, notes, evidence_url, status, created_at'
        )
        .eq('report_date', reportDate)
        .order('created_at', { ascending: false })
        .limit(25);
      if (error) throw error;
      setMyTodayRecords(data || []);
    } catch (err) {
      console.error('Lỗi tải lịch sử hôm nay:', err);
    }
  }, [reportDate, kioskSession, handleSessionInvalid]);

  useEffect(() => {
    fetchTodaySubmissions();
  }, [fetchTodaySubmissions]);

  const inferStreamFromRow = (item) => {
    const noteStr = String(item?.notes || '');
    if (noteStr.includes('[LUỒNG: Loại 2') || String(item?.floor_code || '').includes('VEG')) {
      return 'TYPE_2_VEGETARIAN';
    }
    if (noteStr.includes('[LUỒNG: Loại 3') || String(item?.floor_code || '').startsWith('WARD')) {
      return 'TYPE_3_THERAPEUTIC';
    }
    return 'TYPE_1_CANTEEN';
  };

  const getStreamShortLabel = (code) =>
    STREAM_OPTIONS.find((s) => s.code === code)?.shortLabel || 'Loại 1: Căng tin T2/T4';

  const getCategoryLabel = (code) => {
    for (const list of Object.values(CATEGORIES_BY_STREAM)) {
      const found = list.find((c) => c.code === code);
      if (found) return found.label;
    }
    const legacy = {
      RICE: 'Cơm trắng dư',
      SAVORY_DISH: 'Món mặn dư',
      SOUP_BROTH: 'Canh / Nước dùng dư',
      UNSOLD_PORTION: 'Thực phẩm chưa bán hết (chia rõ món)',
      CUSTOMER_RETURN: 'Thức ăn thừa của khách (hỗn độn)',
    };
    return legacy[code] || code;
  };

  const getFloorShortLabel = (code) => {
    for (const list of Object.values(AREA_OPTIONS_BY_STREAM)) {
      const found = list.find((a) => a.code === code);
      if (found) return found.label;
    }
    if (code === 'FLOOR_4') return 'Tầng 4 (Căng tin)';
    if (code === 'FLOOR_2') return 'Tầng 2 (Căng tin)';
    return code || 'Khu vực';
  };

  const getSessionShortLabel = (code) =>
    MEAL_SESSION_OPTIONS.find((s) => s.sessionCode === code)?.label || code || 'Tối';

  const getRecipientInfo = (code) =>
    RECIPIENT_OPTIONS.find((r) => r.code === code) || RECIPIENT_OPTIONS[0];

  const handleFilePicked = (e) => {
    const filesArr = Array.from(e.target.files || []).filter(Boolean);
    if (filesArr.length > 0) {
      setEvidenceFiles((prev) => {
        const merged = [...prev, ...filesArr];
        const seen = new Set();
        return merged.filter((f) => {
          const k = `${f.name}__${f.size}__${f.lastModified}`;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      });
    }
    e.target.value = '';
  };

  const handleRemovePhotoAt = (idxToRemove) => {
    setEvidenceFiles((prev) => prev.filter((_, i) => i !== idxToRemove));
  };

  const parsedNetWeight = useMemo(() => {
    const gross = Number(String(weightKg || '').replace(',', '.'));
    const tare = Number(String(tareKg || '0').replace(',', '.'));
    if (Number.isNaN(gross) || gross <= 0) return 0;
    const cleanTare = Number.isNaN(tare) || tare < 0 ? 0 : tare;
    return roundToTenth(Math.max(0, gross - cleanTare));
  }, [weightKg, tareKg]);

  const uploadEvidenceImage = async ({
    finalReporter,
    submitTimeStr,
    netWeight,
    grossWeight,
    tareWeight,
    cleanDishNote,
    subReasonLabel,
    recipientLabel,
    durationSec,
  }) => {
    if (!evidenceFiles.length) {
      return { url: '', urls: [], syncedPersonal: false, syncedCompany: false };
    }
    const dateFolder = buildDateFolderPath(reportDate);
    const uploadedUrls = [];
    let anyPersonal = false;
    let anyCompany = false;

    for (let i = 0; i < evidenceFiles.length; i += 1) {
      const fileItem = evidenceFiles[i];
      const suffixTag = evidenceFiles.length > 1 ? `_${i + 1}` : '';
      const { uploadFile, ext, mimeType } = await prepareImageForUpload(fileItem);

      const storageFileName = buildStorageSafeFileName({
        areaCode: floorCode,
        weightKg: netWeight,
        reporter: finalReporter,
        timeStr: `${submitTimeStr}${suffixTag}`,
        ext,
      });

      const driveFileName = buildDriveReadableFileName({
        areaCode: floorCode,
        streamCode: streamType,
        weightKg: netWeight,
        dishNote:
          evidenceFiles.length > 1
            ? `${cleanDishNote} (${i + 1}/${evidenceFiles.length})`
            : cleanDishNote,
        reporter: finalReporter,
        timeStr: `${submitTimeStr}${suffixTag}`,
        ext,
      });

      const storagePath = `leftover-meals/${dateFolder}/${storageFileName}`;

      const { error: upErr } = await supabase.storage
        .from('qa_evidences')
        .upload(storagePath, uploadFile, { contentType: mimeType, upsert: true });

      if (upErr) {
        throw new Error('Không tải được ảnh lên máy chủ: ' + upErr.message);
      }

      const { data: signedData } = await supabase.storage
        .from('qa_evidences')
        .createSignedUrl(storagePath, 60 * 60 * 24 * 30);

      const finalUrl =
        signedData?.signedUrl ||
        supabase.storage.from('qa_evidences').getPublicUrl(storagePath)?.data?.publicUrl ||
        '';
      if (finalUrl) uploadedUrls.push(finalUrl);

      const driveRes = await uploadToGoogleDriveEdge({
        station_code: kioskSession?.station_code || null,
        session_token: kioskSession?.session_token || null,
        file: uploadFile,
        fileName: driveFileName,
        driveFolderName:
          kioskSession?.drive_folder_name ||
          kioskSession?.station_name ||
          'Trạm cân & đối soát thức ăn thừa',
        reportDate,
        submitTime: submitTimeStr,
        streamType,
        streamLabel: getStreamShortLabel(streamType),
        floorCode,
        floorLabel: getFloorShortLabel(floorCode),
        mealSessionLabel: getSessionShortLabel(mealSession),
        leftoverCategory,
        categoryLabel: getCategoryLabel(leftoverCategory),
        subReasonLabel,
        wardName: wardName.trim(),
        tareKg: tareWeight,
        grossKg: grossWeight,
        dishNote: cleanDishNote,
        reportedBy: finalReporter,
        recipientLabel,
        weightKg: netWeight,
        durationSec,
      });
      if (driveRes.syncedPersonal) anyPersonal = true;
      if (driveRes.syncedCompany) anyCompany = true;
    }

    return {
      url: uploadedUrls[0] || '',
      urls: uploadedUrls,
      syncedPersonal: anyPersonal,
      syncedCompany: anyCompany,
    };
  };

  const notifyTelegramSummary = async (payload, submitTimeStr, photoCount, metaInfo) => {
    const recInfo = getRecipientInfo(recipientCode);
    const msg =
      `*[BÁO CÁO CƠM & THỨC ĂN THỪA]*\n` +
      `📌 *Luồng:* ${getStreamShortLabel(streamType)} · *Bữa:* ${getSessionShortLabel(payload.meal_session)}\n` +
      `🏢 *Khu vực:* ${getFloorShortLabel(payload.floor_code)}${metaInfo.wardText ? ` (${metaInfo.wardText})` : ''}\n` +
      `⚖️ *Thực dư:* *${payload.weight_kg} kg* (Cân ${metaInfo.grossWeight} - Bì ${metaInfo.tareWeight} kg) · *${photoCount} ảnh*\n` +
      `👤 *Người gửi:* ${payload.reported_by} · *Lúc:* ${submitTimeStr} · *Nơi nhận:* ${recInfo.label}\n` +
      `📝 *Món / Ghi chú:* ${metaInfo.cleanDishNote}`;

    await sendTelegramMessage(msg, { kioskSession });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const rawGross = Number(String(weightKg).replace(',', '.'));
    const rawTare = Number(String(tareKg || '0').replace(',', '.'));
    const cleanTare = Number.isNaN(rawTare) || rawTare < 0 ? 0 : roundToTenth(rawTare);

    if (Number.isNaN(rawGross) || rawGross <= 0) {
      toast.warning('Vui lòng nhập số cân thực tế (kg) lớn hơn 0.');
      return;
    }
    const fixedGross = roundToTenth(rawGross);
    const fixedNet = roundToTenth(Math.max(0, fixedGross - cleanTare));
    if (fixedNet <= 0) {
      toast.warning('Khối lượng sau trừ bì phải lớn hơn 0 kg.');
      return;
    }

    const isCustomerMixed = leftoverCategory === 'CUSTOMER_MIXED';
    const areaDisplayLabel = getFloorShortLabel(floorCode);

    const cleanDishNote =
      notes.trim() ||
      (isCustomerMixed ? `Thức ăn thừa của khách (hỗn độn) - ${areaDisplayLabel}` : '');
    if (!cleanDishNote) {
      toast.warning('Vui lòng nhập tên món / ghi chú chi tiết.');
      return;
    }
    if (!evidenceFiles.length) {
      toast.warning('Vui lòng chụp ảnh mới hoặc chọn ít nhất 1 ảnh mặt cân minh chứng.');
      return;
    }
    const finalReporter = (reportedBy || '').trim();
    if (!finalReporter) {
      toast.warning('Vui lòng chọn nhân sự phụ trách.');
      return;
    }

    const cleanWard = wardName.trim();
    const originObj =
      THERAPEUTIC_ORIGIN_OPTIONS.find((o) => o.code === therapeuticOrigin) ||
      THERAPEUTIC_ORIGIN_OPTIONS[0];
    const subReasonLabel = streamType === 'TYPE_3_THERAPEUTIC' ? originObj.label : '';

    const nowObj = new Date();
    const submitTimeStr = nowObj.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const durationSec = Math.max(1, Math.round((Date.now() - formOpenedAtRef.current) / 1000));
    const recInfo = getRecipientInfo(recipientCode);

    setSubmitting(true);
    try {
      const {
        url: uploadedUrl,
        urls: uploadedUrls,
        syncedPersonal,
        syncedCompany,
      } = await uploadEvidenceImage({
        finalReporter,
        submitTimeStr,
        netWeight: fixedNet,
        grossWeight: fixedGross,
        tareWeight: cleanTare,
        cleanDishNote,
        subReasonLabel,
        recipientLabel: recInfo.label,
        durationSec,
      });

      const extraParts = [
        `[LUỒNG: ${getStreamShortLabel(streamType)}]`,
        getSessionShortLabel(mealSession),
        `Cân ${fixedGross} - Bì ${cleanTare}kg`,
        cleanWard ? `Khoa ${cleanWard}` : '',
        subReasonLabel || '',
        evidenceFiles.length > 1 ? `${evidenceFiles.length} ảnh` : '',
      ].filter(Boolean);

      const extraUrlsTag =
        uploadedUrls.length > 1 ? ` [ẢNH_PHỤ: ${uploadedUrls.slice(1).join(' | ')}]` : '';
      const mergedNotes = `${cleanDishNote} (${extraParts.join(' · ')}, ${submitTimeStr})${extraUrlsTag}`;

      const safeCategory = DB_SAFE_CATEGORY_MAP[leftoverCategory] || 'UNSOLD_PORTION';
      const payload = {
        report_date: reportDate,
        floor_code: floorCode,
        meal_session: mealSession,
        leftover_category: safeCategory,
        weight_kg: fixedNet,
        reported_by: finalReporter,
        notes: mergedNotes,
        evidence_url: uploadedUrl,
        status: 'SUBMITTED',
      };

      const hasKioskToken = Boolean(kioskSession?.session_token && kioskSession?.station_code);
      if (hasKioskToken) {
        // Cùng báo cáo gửi lại (mạng lỗi, bấm lại) -> cùng khoá; sửa cân/khu vực/người báo cáo -> khoá mới.
        const clientRequestId = getIdempotencyKey(
          submitKeyRef,
          JSON.stringify([reportDate, floorCode, mealSession, safeCategory, fixedNet, finalReporter, streamType])
        );
        const { data: rpcRes, error } = await supabase.rpc('fn_kiosk_create_leftover_meal', {
          p_station_code: kioskSession.station_code,
          p_session_token: kioskSession.session_token,
          p_report_date: reportDate,
          p_floor_code: floorCode,
          p_meal_session: mealSession,
          p_leftover_category: safeCategory,
          p_weight_kg: fixedNet,
          p_reported_by: finalReporter,
          p_notes: mergedNotes,
          p_evidence_url: uploadedUrl,
          p_stream_type: streamType,
          p_sub_reason: subReasonLabel || null,
          p_drive_file_url: null,
          p_drive_file_path: null,
          p_client_request_id: clientRequestId,
        });
        if (error) {
          if (isSessionExpiredMessage(error.message)) {
            handleSessionInvalid(error.message);
            return;
          }
          throw error;
        }
        if (rpcRes && rpcRes.success === false) {
          if (isSessionExpiredMessage(rpcRes.error)) {
            handleSessionInvalid(rpcRes.error);
            return;
          }
          throw new Error(rpcRes.error || 'Không lưu được báo cáo thức ăn thừa');
        }
        clearIdempotencyKey(submitKeyRef);
      } else {
        const { error } = await supabase.from('hnm_leftover_meals').insert([payload]);
        if (error) throw error;
      }

      await notifyTelegramSummary(payload, submitTimeStr, evidenceFiles.length, {
        cleanDishNote,
        grossWeight: fixedGross,
        tareWeight: cleanTare,
        wardText: cleanWard,
      });

      const summary = `${finalReporter} · ${fixedNet} kg (${getStreamShortLabel(streamType)} · ${getSessionShortLabel(mealSession)}) lúc ${submitTimeStr}`;
      setLastSubmitSummary(summary);
      if (syncedPersonal && syncedCompany) {
        toast.success('Đã lưu báo cáo, Drive cá nhân & Drive công ty!');
      } else if (syncedPersonal || syncedCompany) {
        toast.success(
          syncedPersonal
            ? 'Đã lưu báo cáo & Drive cá nhân (Drive công ty đang chờ cấu hình/quyền).'
            : 'Đã lưu báo cáo & Drive công ty (Drive cá nhân chưa đồng bộ).'
        );
      } else {
        toast.warning('Đã lưu báo cáo lên máy chủ (Google Drive chưa đồng bộ được).');
      }
      setWeightKg('');
      setTareKg('0');
      setNotes('');
      setWardName('');
      setEvidenceFiles([]);
      formOpenedAtRef.current = Date.now();
      await fetchTodaySubmissions();
    } catch (err) {
      toast.error('Lỗi gửi báo cáo: ' + (err?.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  const currentAreaOptions =
    AREA_OPTIONS_BY_STREAM[streamType] || AREA_OPTIONS_BY_STREAM.TYPE_1_CANTEEN;
  const currentCategoryOptions =
    CATEGORIES_BY_STREAM[streamType] || CATEGORIES_BY_STREAM.TYPE_1_CANTEEN;

  const filteredTodayRecords = useMemo(() => {
    if (activeStreamFilter === 'ALL') return myTodayRecords;
    return myTodayRecords.filter((r) => inferStreamFromRow(r) === activeStreamFilter);
  }, [myTodayRecords, activeStreamFilter]);

  const todayTotalsByStream = useMemo(() => {
    const sums = { ALL: 0, TYPE_1_CANTEEN: 0, TYPE_2_VEGETARIAN: 0, TYPE_3_THERAPEUTIC: 0 };
    myTodayRecords.forEach((r) => {
      const w = Number(r.weight_kg) || 0;
      const st = inferStreamFromRow(r);
      sums.ALL = roundToTenth(sums.ALL + w);
      sums[st] = roundToTenth((sums[st] || 0) + w);
    });
    return sums;
  }, [myTodayRecords]);

  const approvedStage23Count = useMemo(
    () => myTodayRecords.filter((r) => isItemApprovedStage23(r)).length,
    [myTodayRecords]
  );

  const stage23FilteredRecords = useMemo(() => {
    return filteredTodayRecords.filter((r) => isItemApprovedStage23(r));
  }, [filteredTodayRecords]);

  return (
    <div className="min-h-dvh bg-slate-100 font-sans pb-12">
      <header className="sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Scale className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-black truncate">Báo Cáo Cơm &amp; Thức Ăn Thừa</h1>
            <p className="text-xs text-slate-300 truncate">
              {reportDate.split('-').reverse().join('/')} · {reportedBy} ·{' '}
              {getStreamShortLabel(streamType)}
            </p>
          </div>
        </div>

        {user && typeof signOut === 'function' && (
          <button
            type="button"
            onClick={() => signOut()}
            className="max-md:min-h-11 min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1 shrink-0"
            title="Đăng xuất"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Thoát</span>
          </button>
        )}
      </header>

      <main className="max-w-lg mx-auto p-3.5 space-y-3.5">
        <div className="rounded-2xl bg-white border border-slate-200 px-3.5 py-2.5 shadow-xs flex items-center justify-between gap-2.5">
          <label
            htmlFor="leftover-report-date"
            className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5 shrink-0"
          >
            <Calendar className="h-4 w-4 text-indigo-600" />
            <span>Ngày báo cáo *</span>
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="leftover-report-date"
              type="date"
              value={reportDate}
              onChange={(e) => {
                if (e.target.value) setReportDate(e.target.value);
              }}
              className="min-h-[38px] rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-extrabold text-slate-900"
            />
            {reportDate !== todayIso() && (
              <button
                type="button"
                onClick={() => setReportDate(todayIso())}
                className="max-md:min-h-11 min-h-[38px] px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-extrabold text-indigo-800 whitespace-nowrap"
              >
                Hôm nay
              </button>
            )}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Chặng báo cáo và duyệt"
          className="rounded-2xl bg-white border border-slate-200 p-1.5 shadow-xs grid grid-cols-2 gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeStageTab === 'STAGE_1'}
            onClick={() => setActiveStageTab('STAGE_1')}
            className={`max-md:min-h-11 min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
              activeStageTab === 'STAGE_1'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Camera className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Chặng 1: Lập báo cáo</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeStageTab === 'STAGE_2_3'}
            onClick={() => setActiveStageTab('STAGE_2_3')}
            className={`max-md:min-h-11 min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
              activeStageTab === 'STAGE_2_3'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-emerald-800 hover:bg-emerald-50'
            }`}
          >
            <CheckCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Chặng 2 &amp; 3: Trạng thái duyệt ({approvedStage23Count})</span>
          </button>
        </div>

        {activeStageTab === 'STAGE_2_3' ? (
          <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-3.5 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs sm:text-sm font-black">
                  Chặng 2 &amp; 3: Trạng thái duyệt báo cáo ({reportDate.split('-').reverse().join('/')})
                </h2>
                <p className="text-xs text-slate-300">
                  Theo dõi lượt đã được duyệt / xác nhận từ Chặng 2 (CSKH/QC) &amp; Chặng 3 (Kế toán/TQLĐ)
                </p>
              </div>
              <span className="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-2 py-1 text-xs font-black text-emerald-300 shrink-0">
                {approvedStage23Count}/{myTodayRecords.length} đã duyệt
              </span>
            </div>

            <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1 overflow-x-auto text-xs font-bold">
              {[
                ['ALL', `Tất cả (${todayTotalsByStream.ALL}kg)`],
                ['TYPE_1_CANTEEN', `L1 Căng tin (${todayTotalsByStream.TYPE_1_CANTEEN}kg)`],
                ['TYPE_2_VEGETARIAN', `L2 Chay (${todayTotalsByStream.TYPE_2_VEGETARIAN}kg)`],
                ['TYPE_3_THERAPEUTIC', `L3 Bệnh lý (${todayTotalsByStream.TYPE_3_THERAPEUTIC}kg)`],
              ].map(([fKey, fLbl]) => (
                <button
                  key={fKey}
                  type="button"
                  onClick={() => setActiveStreamFilter(fKey)}
                  className={`max-md:min-h-11 rounded-lg px-2 py-1 whitespace-nowrap shrink-0 transition ${
                    activeStreamFilter === fKey
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {fLbl}
                </button>
              ))}
            </div>

            <div className="divide-y divide-slate-100">
              {stage23FilteredRecords.map((item) => {
                const stCode = inferStreamFromRow(item);
                const rawN = String(item.notes || '');
                const cleanDisplayNote = rawN.replace(/\s*\[ẢNH_PHỤ:[^\]]+\]/g, '').trim();
                return (
                  <div key={item.id} className="p-3 flex items-start gap-3">
                    {item.evidence_url ? (
                      <button
                        type="button"
                        onClick={() => setZoomImageUrl(item.evidence_url)}
                        className="shrink-0 rounded-xl overflow-hidden border border-slate-200"
                      >
                        <img src={item.evidence_url} alt="Ảnh cân" className="h-12 w-12 object-cover" />
                      </button>
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                        <FileImage className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="rounded bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-xs font-black text-emerald-900 inline-flex items-center gap-1">
                          <CheckCheck className="h-3 w-3" />
                          Đã duyệt (Chặng 2 &amp; 3)
                        </span>
                        <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-xs font-black text-amber-950">
                          {Number(item.weight_kg || 0).toFixed(1)} kg
                        </span>
                        <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-xs font-extrabold text-indigo-900">
                          {getStreamShortLabel(stCode)}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900">
                        {getFloorShortLabel(item.floor_code)} · {getSessionShortLabel(item.meal_session)} ·{' '}
                        {getCategoryLabel(item.leftover_category)}
                      </div>
                      <div className="text-xs text-slate-600">
                        Người gửi: <strong>{item.reported_by}</strong> · Ngày{' '}
                        <strong>{reportDate.split('-').reverse().join('/')}</strong>
                        {item.created_at ? ` · Lúc ${formatTimeVi(item.created_at)}` : ''}
                      </div>
                      {cleanDisplayNote && (
                        <div className="text-xs text-slate-700 break-words">
                          {cleanDisplayNote}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {stage23FilteredRecords.length === 0 && (
                <div className="p-6 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-700">
                    Chưa có lượt báo cáo nào được duyệt ở Chặng 2 &amp; 3 trong ngày {reportDate.split('-').reverse().join('/')}.
                  </p>
                  <p className="text-xs text-slate-500">
                    Tổng lượt đã gửi ngày này: {myTodayRecords.length} lượt.
                  </p>
                </div>
              )}
            </div>
          </section>
        ) : (
          <>
        {lastSubmitSummary && (
          <div className="rounded-2xl bg-emerald-600 text-white px-4 py-2.5 text-xs font-bold shadow-xs">
            Vừa gửi xong: {lastSubmitSummary}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> Nhân sự phụ trách *
              </span>
              <select aria-label="Chọn giá trị lọc"
                value={reportedBy}
                onChange={(e) => handleReporterSelectChange(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white"
              >
                {STAFF_PROFILES.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name} ({p.roleTitle})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-indigo-600" /> Nhóm luồng báo cáo *
              </span>
              <select aria-label="Chọn giá trị lọc"
                value={streamType}
                onChange={(e) => handleStreamChange(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border-2 border-indigo-200 bg-indigo-50/30 px-3 py-2 text-xs sm:text-sm font-extrabold text-slate-900"
              >
                {STREAM_OPTIONS.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-sky-600" /> Khu vực / Tầng *
              </span>
              <select aria-label="Chọn giá trị lọc"
                value={floorCode}
                onChange={(e) => handleFloorChange(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white"
              >
                {currentAreaOptions.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-amber-600" /> Khung bữa *
              </span>
              <select aria-label="Chọn giá trị lọc"
                value={mealSession}
                onChange={(e) => setMealSession(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white"
              >
                {MEAL_SESSION_OPTIONS.map((m) => (
                  <option key={m.sessionCode} value={m.sessionCode}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Scale className="h-3.5 w-3.5 text-rose-600" /> Số cân (kg) *
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0.1"
                required
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="VD: 12.5"
                className="min-h-[44px] w-full rounded-xl border-2 border-amber-400 bg-amber-50/40 px-2.5 py-2 text-sm font-black text-slate-900 outline-none focus:border-amber-600"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Bì khay (kg)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={tareKg}
                onChange={(e) => setTareKg(e.target.value)}
                placeholder="0.0"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-bold text-slate-800 bg-white"
              />
            </label>

            <div className="space-y-1">
              <span className="font-bold text-emerald-800 block">Thực dư (kg)</span>
              <div className="min-h-[44px] w-full rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-sm font-black text-emerald-900 flex items-center">
                {parsedNetWeight.toFixed(1)} kg
              </div>
            </div>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <ClipboardList className="h-3.5 w-3.5 text-purple-600" /> Phân loại dư thừa *
            </span>
            <select aria-label="Chọn giá trị lọc"
              value={leftoverCategory}
              onChange={(e) => {
                const nextCat = e.target.value;
                setLeftoverCategory(nextCat);
                if (nextCat === 'CUSTOMER_MIXED' && streamType === 'TYPE_1_CANTEEN') {
                  setFloorCode('ALL_FLOORS');
                  persistPrefs(reportedBy, streamType, 'ALL_FLOORS');
                }
              }}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white"
            >
              {currentCategoryOptions.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          {streamType === 'TYPE_3_THERAPEUTIC' && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-2.5 space-y-2 text-xs">
              <label className="block space-y-1">
                <span className="font-bold text-sky-950">Khoa nội trú / Vị trí thu hồi</span>
                <input
                  type="text"
                  value={wardName}
                  onChange={(e) => setWardName(e.target.value)}
                  placeholder="VD: Khoa Nội tiết, Khoa Tim mạch..."
                  className="min-h-[40px] w-full rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-sky-950 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-sky-700" /> Phân định nguyên nhân bệnh lý
                </span>
                <select aria-label="Chọn giá trị lọc"
                  value={therapeuticOrigin}
                  onChange={(e) => setTherapeuticOrigin(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900"
                >
                  {THERAPEUTIC_ORIGIN_OPTIONS.map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">
                {leftoverCategory === 'CUSTOMER_MIXED'
                  ? 'Ghi chú (tùy chọn)'
                  : 'Tên món / Ghi chú chi tiết *'}
              </span>
              <input
                type="text"
                required={leftoverCategory !== 'CUSTOMER_MIXED'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  streamType === 'TYPE_2_VEGETARIAN'
                    ? 'VD: Cơm chay, Phở chay, Cháo chay...'
                    : 'VD: Gà rang, Cá kho, Bắp cải luộc...'
                }
                className="min-h-[44px] w-full rounded-xl border-2 border-sky-300 bg-sky-50/30 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-sky-600"
              />
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Send className="h-3.5 w-3.5 text-sky-600" /> Nơi nhận báo cáo
              </span>
              <select aria-label="Chọn giá trị lọc"
                value={recipientCode}
                onChange={(e) => setRecipientCode(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white"
              >
                {RECIPIENT_OPTIONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="pt-0.5 space-y-2">
            <span className="block text-xs font-bold text-slate-700">
              Ảnh mặt cân minh chứng *{' '}
              {evidenceFiles.length > 0 ? `(${evidenceFiles.length} ảnh)` : '(chọn được nhiều ảnh)'}
            </span>

            <input aria-label="Chọn tệp"
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={handleFilePicked}
            />
            <input aria-label="Chọn tệp"
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={handleFilePicked}
            />

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex-1 min-h-[48px] cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-sky-400 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs sm:text-sm font-extrabold text-sky-950 transition"
              >
                <Camera className="h-4 w-4 text-sky-700 shrink-0" />
                <span>Chụp ảnh mới</span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex-1 min-h-[48px] cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-indigo-300 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 text-xs sm:text-sm font-extrabold text-indigo-950 transition"
              >
                <ImageIcon className="h-4 w-4 text-indigo-700 shrink-0" />
                <span>
                  Chọn ảnh đã chụp{evidenceFiles.length > 0 ? ` (${evidenceFiles.length})` : ''}
                </span>
              </button>
            </div>

            {previewUrls.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {previewUrls.map((u, idx) => (
                  <div key={u} className="relative">
                    <button
                      type="button"
                      onClick={() => setZoomImageUrl(u)}
                      className="relative block rounded-xl overflow-hidden border border-slate-300"
                      title={`Phóng to ảnh ${idx + 1}`}
                    >
                      <img
                        src={u}
                        alt={`Ảnh mặt cân ${idx + 1}`}
                        className="h-[52px] w-[52px] object-cover"
                      />
                      <span className="absolute inset-0 bg-black/20 flex items-center justify-center text-white">
                        <ZoomIn className="h-3.5 w-3.5" />
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhotoAt(idx)}
                      className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shadow"
                      title="Xóa ảnh này"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[52px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-50 px-6 py-3 text-sm sm:text-base font-black text-white shadow-md transition"
          >
            <CheckCircle2 className="h-5 w-5" />
            {submitting ? 'Đang gửi báo cáo...' : 'Gửi báo cáo thức ăn thừa'}
          </button>
        </form>

        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="text-xs font-black text-slate-800">
              Đã gửi hôm nay ({filteredTodayRecords.length} lượt ·{' '}
              {todayTotalsByStream[activeStreamFilter] ?? todayTotalsByStream.ALL} kg)
            </h2>
            <span className="text-xs text-slate-500">Kế toán + QA + Telegram</span>
          </div>

          <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1 overflow-x-auto text-xs font-bold">
            {[
              ['ALL', `Tất cả (${todayTotalsByStream.ALL}kg)`],
              ['TYPE_1_CANTEEN', `L1 Căng tin (${todayTotalsByStream.TYPE_1_CANTEEN}kg)`],
              ['TYPE_2_VEGETARIAN', `L2 Chay (${todayTotalsByStream.TYPE_2_VEGETARIAN}kg)`],
              ['TYPE_3_THERAPEUTIC', `L3 Bệnh lý (${todayTotalsByStream.TYPE_3_THERAPEUTIC}kg)`],
            ].map(([fKey, fLbl]) => (
              <button
                key={fKey}
                type="button"
                onClick={() => setActiveStreamFilter(fKey)}
                className={`max-md:min-h-11 rounded-lg px-2 py-1 whitespace-nowrap shrink-0 transition ${
                  activeStreamFilter === fKey
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {fLbl}
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-100">
            {filteredTodayRecords.map((item) => {
              const stCode = inferStreamFromRow(item);
              const rawN = String(item.notes || '');
              const matchExtra = rawN.match(/\[ẢNH_PHỤ:\s*([^\]]+)\]/);
              const cleanDisplayNote = rawN.replace(/\s*\[ẢNH_PHỤ:[^\]]+\]/g, '').trim();
              const extraList = matchExtra
                ? matchExtra[1]
                    .split(' | ')
                    .map((s) => s.trim())
                    .filter(Boolean)
                : [];
              return (
                <div key={item.id} className="p-3 flex items-start gap-3">
                  {item.evidence_url ? (
                    <button
                      type="button"
                      onClick={() => setZoomImageUrl(item.evidence_url)}
                      className="shrink-0 rounded-xl overflow-hidden border border-slate-200"
                    >
                      <img src={item.evidence_url} alt="Ảnh cân" className="h-12 w-12 object-cover" />
                    </button>
                  ) : (
                    <div className="h-12 w-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                      <FileImage className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-xs font-black text-amber-950">
                        {Number(item.weight_kg || 0).toFixed(1)} kg
                      </span>
                      <span className="rounded bg-sky-50 border border-sky-200 px-1.5 py-0.5 text-xs font-extrabold text-sky-900">
                        {getSessionShortLabel(item.meal_session)}
                      </span>
                      <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 text-xs font-extrabold text-indigo-900">
                        {getStreamShortLabel(stCode)}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">
                      {getFloorShortLabel(item.floor_code)} ·{' '}
                      {getCategoryLabel(item.leftover_category)}
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                      <span>
                        <strong>{item.reported_by}</strong> · Ngày{' '}
                        <strong>{reportDate.split('-').reverse().join('/')}</strong>
                        {item.created_at ? ` · Lúc ${formatTimeVi(item.created_at)}` : ''}
                      </span>
                      {isItemApprovedStage23(item) ? (
                        <span className="rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-xs font-extrabold">
                          Đã duyệt
                        </span>
                      ) : (
                        <span className="rounded bg-amber-50 border border-amber-200 text-amber-800 px-1.5 py-0.5 text-xs font-bold">
                          Chờ duyệt Chặng 2&amp;3
                        </span>
                      )}
                    </div>
                    {cleanDisplayNote && (
                      <div className="text-xs text-slate-700 break-words">
                        {cleanDisplayNote}
                      </div>
                    )}
                    {extraList.length > 0 && (
                      <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                        {extraList.map((u, uIdx) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setZoomImageUrl(u)}
                            className="max-md:min-h-11 rounded-lg overflow-hidden border border-slate-200 inline-flex items-center gap-1 bg-slate-50 px-1.5 py-0.5 text-xs font-bold text-indigo-800 hover:bg-indigo-50"
                          >
                            <img
                              src={u}
                              alt={`Ảnh ${uIdx + 2}`}
                              className="h-6 w-6 object-cover rounded"
                            />
                            <span>Ảnh {uIdx + 2}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredTodayRecords.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">
                Ngày {reportDate.split('-').reverse().join('/')} chưa có lượt báo cáo nào khớp bộ lọc.
              </div>
            )}
          </div>
        </section>
          </>
        )}
      </main>

      {zoomImageUrl && (
        <div
          onClick={() => setZoomImageUrl('')}
          className="fixed inset-0 z-[90] bg-black/85 flex items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative max-w-lg w-full">
            <button
              type="button"
              onClick={() => setZoomImageUrl('')}
              className="max-md:min-h-11 max-md:min-w-11 absolute -top-10 right-0 p-2 rounded-full bg-white/20 text-white"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={zoomImageUrl}
              alt="Phóng to"
              className="w-full max-h-[80dvh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
