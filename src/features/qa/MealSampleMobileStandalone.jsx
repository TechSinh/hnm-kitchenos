import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Camera,
  Image as ImageIcon,
  CheckCircle2,
  Clock,
  UserCheck,
  FileImage,
  ZoomIn,
  X,
  FileSpreadsheet,
  Utensils,
  ShieldCheck,
  Calculator,
  Cloud,
  CloudOff,
  CheckCheck,
  Lock,
  KeyRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { createKioskDb, hasKioskToken } from '../../lib/kioskDb';
import { sendTelegramMessage } from '../../lib/telegramNotifier.mjs';

const MEAL_SESSION_OPTIONS = [
  { sessionCode: 'MORNING_MAIN', label: 'Bữa Sáng' },
  { sessionCode: 'LUNCH_MAIN', label: 'Bữa Trưa' },
  { sessionCode: 'DINNER_MAIN', label: 'Bữa Tối' },
  { sessionCode: 'SNACK_SUB', label: 'Bữa Phụ' },
];

const MEAL_TYPE_OPTIONS = [
  'Suất cơm bệnh lý tiêu chuẩn',
  'Suất cơm căng tin / nhân viên',
  'Suất cơm chay',
  'Suất ăn chế độ đặc biệt (tiểu đường / thận / tim mạch)',
];

const STAGE_META = {
  STAGE_1_SUBMITTED: {
    step: 1,
    badge: 'Chặng 1/3 · Bếp trưởng đã lưu mẫu',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
  },
  STAGE_2_CSKH_VERIFIED: {
    step: 2,
    badge: 'Chặng 2/3 · CSKH đã kiểm tra & đối chiếu',
    badgeClass: 'bg-sky-100 text-sky-950 border-sky-300',
  },
  STAGE_3_ACCOUNTING_LOCKED: {
    step: 3,
    badge: 'Chặng 3/3 · Kế toán đã chốt báo cáo ngày',
    badgeClass: 'bg-emerald-100 text-emerald-950 border-emerald-300',
  },
};

const todayIso = () => new Date().toISOString().slice(0, 10);

const detectNearestMealSession = () => {
  const h = new Date().getHours();
  if (h < 9) return 'MORNING_MAIN';
  if (h < 14) return 'LUNCH_MAIN';
  if (h < 16) return 'SNACK_SUB';
  return 'DINNER_MAIN';
};

const roundToTenth = (num) => Math.round((Number(num) || 0) * 10) / 10;

const buildDateFolderPath = (isoDateStr) => {
  const parts = String(isoDateStr || todayIso()).split('-');
  const yyyy = parts[0] || String(new Date().getFullYear());
  const mm = parts[1] || String(new Date().getMonth() + 1).padStart(2, '0');
  const dd = parts[2] || String(new Date().getDate()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd}`;
};

const sanitizeSlug = (val, fallback = 'Mau') =>
  String(val || fallback)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

const buildStorageSafeFileName = ({ sessionCode, totalGram, reporter, timeStr, ext }) => {
  const safeReporter = sanitizeSlug(reporter, 'BepTruong');
  const safeTime = String(timeStr || '').replace(/[:]/g, 'h');
  return `SuatMau_${sessionCode}_${totalGram}g_${safeReporter}_${safeTime}.${ext}`;
};

const buildDriveReadableFileName = ({
  sessionLabel,
  mealTypeLabel,
  totalGram,
  reporter,
  timeStr,
  indexTag,
  ext,
}) => {
  const cleanType = String(mealTypeLabel || 'SuatComMau')
    .replace(/[\/:*?"<>|]+/g, '')
    .trim()
    .slice(0, 35);
  const cleanReporter = String(reporter || 'BepTruong')
    .replace(/[\/:*?"<>|]+/g, '')
    .trim();
  const hhmm = String(timeStr || '')
    .split(':')
    .slice(0, 2)
    .join('h');
  return `SuatAnMau_${sessionLabel} - ${cleanType} - ${totalGram}g${indexTag} - ${cleanReporter} (${hhmm}).${ext}`;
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

    const blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82)
    );
    if (blob && blob.size > 0 && blob.size < file.size) {
      const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
        type: 'image/jpeg',
      });
      return { uploadFile: compressedFile, ext: 'jpg', mimeType: 'image/jpeg' };
    }
  } catch {
    // Dùng file gốc nếu nén lỗi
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

const formatShortDate = (isoOrDate) => {
  if (!isoOrDate) return '';
  const raw = String(isoOrDate).slice(0, 10);
  const parts = raw.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : raw;
};

const formatDateTimeVi = (isoTs) => {
  if (!isoTs) return '';
  const dt = new Date(isoTs);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.toLocaleDateString('vi-VN')} ${dt.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
};

export default function MealSampleMobileStandalone({
  kioskSession,
  isSupervisorView = false,
}) {
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const db = useMemo(
    () => createKioskDb(kioskSession),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kioskSession?.station_code, kioskSession?.session_token]
  );
  // Mã chống trùng hồ sơ mẫu: giữ nguyên khi gửi lại do lỗi mạng
  const sampleRequestIdRef = useRef(crypto.randomUUID());

  const isSupervisor = Boolean(isSupervisorView || kioskSession?.is_supervisor);

  const [activeTab, setActiveTab] = useState(() =>
    isSupervisor ? 'STAGE_2_3' : kioskSession?.default_stage || 'STAGE_1'
  ); // 'STAGE_1' | 'STAGE_2_3'
  const [selectedDate, setSelectedDate] = useState(() => todayIso());

  useEffect(() => {
    if (isSupervisor) {
      setActiveTab('STAGE_2_3');
    } else if (kioskSession?.default_stage) {
      setActiveTab(kioskSession.default_stage);
    }
  }, [isSupervisor, kioskSession?.default_stage]);

  // State Chặng 1 (Bếp trưởng)
  const [chefName, setChefName] = useState(() => kioskSession?.actor_name || '');
  const [mealSession, setMealSession] = useState(() => detectNearestMealSession());
  const [mealTypeLabel, setMealTypeLabel] = useState(MEAL_TYPE_OPTIONS[0]);
  const [dishDetails, setDishDetails] = useState('');

  // 4 nhóm định lượng nhập tay theo đơn vị gram
  const [riceGram, setRiceGram] = useState('');
  const [mainDishGram, setMainDishGram] = useState('');
  const [vegetableGram, setVegetableGram] = useState('');
  const [soupGram, setSoupGram] = useState('');
  const [chefNotes, setChefNotes] = useState('');

  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Danh sách bản ghi trong ngày & Modal xác thực PIN Chặng 2 / Chặng 3
  const [records, setRecords] = useState([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [zoomImageUrl, setZoomImageUrl] = useState('');

  // State Modal xác thực PIN cho Chặng 2 (CSKH) & Chặng 3 (Kế toán)
  const [authModal, setAuthModal] = useState(null);
  // authModal = { record, targetStage: 'STAGE_2_CSKH_VERIFIED' | 'STAGE_3_ACCOUNTING_LOCKED' }
  const [verifierName, setVerifierName] = useState('');
  const [verifierPin, setVerifierPin] = useState('');
  const [verifierNotes, setVerifierNotes] = useState('');
  const [verifyingStage, setVerifyingStage] = useState(false);

  const getSessionLabel = (code) =>
    MEAL_SESSION_OPTIONS.find((m) => m.sessionCode === code)?.label || code;

  const totalGram = useMemo(() => {
    const r = Math.max(0, Number(String(riceGram || '0').replace(',', '.')) || 0);
    const m = Math.max(0, Number(String(mainDishGram || '0').replace(',', '.')) || 0);
    const v = Math.max(0, Number(String(vegetableGram || '0').replace(',', '.')) || 0);
    const s = Math.max(0, Number(String(soupGram || '0').replace(',', '.')) || 0);
    return roundToTenth(r + m + v + s);
  }, [riceGram, mainDishGram, vegetableGram, soupGram]);

  useEffect(() => {
    if (!evidenceFiles.length) {
      setPreviewUrls([]);
      return;
    }
    const urls = evidenceFiles.map((f) => URL.createObjectURL(f));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [evidenceFiles]);

  const fetchRecordsByDate = useCallback(async () => {
    setLoadingRecords(true);
    try {
      const { data, error } = await db
        .from('hnm_meal_samples')
        .select('*')
        .eq('report_date', selectedDate)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      toast.error('Lỗi tải danh sách suất ăn mẫu: ' + (err?.message || 'Không xác định'));
    } finally {
      setLoadingRecords(false);
    }
  }, [selectedDate, db]);

  useEffect(() => {
    fetchRecordsByDate();
  }, [fetchRecordsByDate]);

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

  const uploadSampleImages = async ({ finalChef, submitTimeStr, computedTotalGram }) => {
    const dateFolder = buildDateFolderPath(selectedDate);
    const sessionLabel = getSessionLabel(mealSession);
    const uploadedUrls = [];
    let anyPersonal = false;
    let anyCompany = false;

    for (let i = 0; i < evidenceFiles.length; i += 1) {
      const fileItem = evidenceFiles[i];
      const suffixTag = evidenceFiles.length > 1 ? `_${i + 1}` : '';
      const indexTag = evidenceFiles.length > 1 ? ` (${i + 1}/${evidenceFiles.length})` : '';
      const { uploadFile, ext, mimeType } = await prepareImageForUpload(fileItem);

      const storageFileName = buildStorageSafeFileName({
        sessionCode: mealSession,
        totalGram: computedTotalGram,
        reporter: finalChef,
        timeStr: `${submitTimeStr}${suffixTag}`,
        ext,
      });

      const driveFileName = buildDriveReadableFileName({
        sessionLabel,
        mealTypeLabel,
        totalGram: computedTotalGram,
        reporter: finalChef,
        timeStr: `${submitTimeStr}${suffixTag}`,
        indexTag,
        ext,
      });

      const storagePath = `meal-samples/${dateFolder}/${storageFileName}`;

      const { error: upErr } = await supabase.storage
        .from('qa_evidences')
        .upload(storagePath, uploadFile, { contentType: mimeType, upsert: true });

      if (upErr) {
        throw new Error('Không tải được ảnh suất mẫu lên máy chủ: ' + upErr.message);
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
          'Suất ăn mẫu & Định lượng suất cơm',
        reportDate: selectedDate,
        submitTime: submitTimeStr,
        streamType: 'MEAL_SAMPLE',
        streamLabel: 'Suất ăn mẫu (Chặng 1)',
        mealSessionLabel: sessionLabel,
        categoryLabel: mealTypeLabel,
        dishNote: dishDetails.trim() || mealTypeLabel,
        reportedBy: finalChef,
        recipientLabel: 'CSKH + Phòng Kế toán + Dinh dưỡng',
        weightKg: roundToTenth(computedTotalGram / 1000),
      });

      if (driveRes.syncedPersonal) anyPersonal = true;
      if (driveRes.syncedCompany) anyCompany = true;
    }

    return {
      primaryUrl: uploadedUrls[0] || '',
      extraUrls: uploadedUrls.slice(1),
      syncedPersonal: anyPersonal,
      syncedCompany: anyCompany,
    };
  };

  // Xử lý Chặng 1: Bếp trưởng lưu định lượng gram + ảnh + 2 Drive
  const handleStage1Submit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const finalChef = chefName.trim();
    if (!finalChef) {
      toast.warning('Vui lòng nhập tên Bếp trưởng / người lập mẫu.');
      return;
    }

    const rGram = roundToTenth(Number(String(riceGram || '0').replace(',', '.')));
    const mGram = roundToTenth(Number(String(mainDishGram || '0').replace(',', '.')));
    const vGram = roundToTenth(Number(String(vegetableGram || '0').replace(',', '.')));
    const sGram = roundToTenth(Number(String(soupGram || '0').replace(',', '.')));

    if ([rGram, mGram, vGram, sGram].some((n) => Number.isNaN(n) || n < 0)) {
      toast.warning('Định lượng gram không hợp lệ (không được âm).');
      return;
    }

    const computedTotal = roundToTenth(rGram + mGram + vGram + sGram);
    if (computedTotal <= 0) {
      toast.warning('Vui lòng nhập ít nhất một nhóm định lượng lớn hơn 0 gram.');
      return;
    }

    if (!dishDetails.trim()) {
      toast.warning('Vui lòng nhập chi tiết thực đơn suất mẫu (tên món chính, rau, canh).');
      return;
    }

    if (!evidenceFiles.length) {
      toast.warning('Vui lòng chụp ảnh mới hoặc chọn ít nhất 1 ảnh suất ăn mẫu.');
      return;
    }

    const submitTimeStr = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    setSubmitting(true);
    try {
      const { primaryUrl, extraUrls, syncedPersonal, syncedCompany } = await uploadSampleImages({
        finalChef,
        submitTimeStr,
        computedTotalGram: computedTotal,
      });

      const payload = {
        report_date: selectedDate,
        meal_session: mealSession,
        meal_type_label: mealTypeLabel,
        dish_details: dishDetails.trim(),
        rice_gram: rGram,
        main_dish_gram: mGram,
        vegetable_gram: vGram,
        soup_gram: sGram,
        evidence_url: primaryUrl,
        extra_evidence_urls: extraUrls,
        drive_personal_synced: syncedPersonal,
        drive_company_synced: syncedCompany,
        stage_status: 'STAGE_1_SUBMITTED',
        chef_name: finalChef,
        chef_notes: chefNotes.trim(),
      };

      let insertQuery = db.from('hnm_meal_samples').insert([payload]);
      if (db.isKiosk) insertQuery = insertQuery.idempotent(sampleRequestIdRef.current);
      const { error } = await insertQuery;
      if (error) throw error;
      sampleRequestIdRef.current = crypto.randomUUID();

      const tgMsg =
        `*[SUẤT ĂN MẪU • CHẶNG 1 BẾP TRƯỞNG]*\n` +
        `• *Ngày / Bữa:* ${selectedDate.split('-').reverse().join('/')} · ${getSessionLabel(mealSession)}\n` +
        `• *Loại suất:* ${mealTypeLabel}\n` +
        `• *Thực đơn:* ${dishDetails.trim()}\n` +
        `• *Định lượng (gram):* Cơm *${rGram}g* | Món chính *${mGram}g* | Rau *${vGram}g* | Canh *${sGram}g* → Tổng *${computedTotal}g*\n` +
        `• *Người lập:* ${finalChef} (${submitTimeStr}) · *${evidenceFiles.length} ảnh*\n` +
        `• *Chuyển tiếp:* Chờ Chặng 2 (CSKH) & Chặng 3 (Kế toán)`;

      await sendTelegramMessage(tgMsg, { kioskSession });

      if (syncedPersonal && syncedCompany) {
        toast.success('Đã lưu suất ăn mẫu & đồng bộ cả 2 Google Drive!');
      } else if (syncedPersonal || syncedCompany) {
        toast.success(
          syncedPersonal
            ? 'Đã lưu mẫu & Drive cá nhân (Drive công ty đang chờ đồng bộ).'
            : 'Đã lưu mẫu & Drive công ty (Drive cá nhân chưa đồng bộ).'
        );
      } else {
        toast.warning('Đã lưu suất ăn mẫu lên máy chủ (2 Google Drive chưa đồng bộ được).');
      }

      setDishDetails('');
      setRiceGram('');
      setMainDishGram('');
      setVegetableGram('');
      setSoupGram('');
      setChefNotes('');
      setEvidenceFiles([]);
      await fetchRecordsByDate();
    } catch (err) {
      toast.error('Lỗi lưu suất ăn mẫu: ' + (err?.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  // Mở hộp thoại xác thực PIN cho Chặng 2 (CSKH) & Chặng 3 (Kế toán / TQL)
  const openStageVerifyModal = (record, targetStage) => {
    setAuthModal({ record, targetStage });
    setVerifierName(
      targetStage === 'STAGE_2_CSKH_VERIFIED'
        ? record.cskh_name || 'Nguyễn Nụ'
        : record.accounting_name || ''
    );
    setVerifierPin('');
    setVerifierNotes('');
  };

  // Gửi RPC xác thực mã PIN bộ phận trên Supabase
  const handleConfirmStageWithPin = async (e) => {
    e.preventDefault();
    if (!authModal || verifyingStage) return;

    const cleanName = verifierName.trim();
    if (!cleanName) {
      toast.warning('Vui lòng nhập họ tên người xác nhận.');
      return;
    }
    if (verifierPin.trim().length < 4) {
      toast.warning('Vui lòng nhập đủ mã PIN xác thực bộ phận.');
      return;
    }

    setVerifyingStage(true);
    try {
      // Trạm kiosk (anon): bắt buộc đi qua RPC có session token. Người dùng đăng nhập: RPC gốc.
      const verifyArgs = {
        p_sample_id: authModal.record.id,
        p_target_stage: authModal.targetStage,
        p_actor_name: cleanName,
        p_pin: verifierPin.trim(),
        p_notes: verifierNotes.trim(),
      };
      const { data, error } = hasKioskToken(kioskSession)
        ? await supabase.rpc('fn_kiosk_verify_meal_sample_stage', {
            p_station_code: kioskSession.station_code,
            p_session_token: kioskSession.session_token,
            ...verifyArgs,
          })
        : await supabase.rpc('fn_verify_meal_sample_stage', verifyArgs);

      if (error) throw error;
      if (!data?.success) {
        toast.error(data?.error || 'Xác thực thất bại');
        setVerifierPin('');
        return;
      }

      const isStage2 = authModal.targetStage === 'STAGE_2_CSKH_VERIFIED';
      toast.success(
        isStage2
          ? `Đã hoàn tất Chặng 2 (CSKH ${cleanName} xác nhận)!`
          : `Đã hoàn tất Chặng 3 (Kế toán ${cleanName} chốt báo cáo ngày)!`
      );

      const tgMsg = isStage2
        ? `*[SUẤT ĂN MẪU • CHẶNG 2 CSKH XÁC NHẬN]*\n` +
          `• *Ngày / Bữa:* ${String(authModal.record.report_date).split('-').reverse().join('/')} · ${getSessionLabel(authModal.record.meal_session)}\n` +
          `• *Suất mẫu:* ${authModal.record.meal_type_label} (${authModal.record.total_gram}g)\n` +
          `• *CSKH kiểm tra:* ${cleanName}${verifierNotes.trim() ? ` — ${verifierNotes.trim()}` : ''}\n` +
          `• *Chuyển tiếp:* Chờ Chặng 3 (Kế toán chốt báo cáo ngày)`
        : `*[SUẤT ĂN MẪU • CHẶNG 3 KẾ TOÁN CHỐT SỔ]*\n` +
          `• *Ngày / Bữa:* ${String(authModal.record.report_date).split('-').reverse().join('/')} · ${getSessionLabel(authModal.record.meal_session)}\n` +
          `• *Suất mẫu:* ${authModal.record.meal_type_label} (${authModal.record.total_gram}g)\n` +
          `• *Kế toán chốt:* ${cleanName}${verifierNotes.trim() ? ` — ${verifierNotes.trim()}` : ''}`;

      await sendTelegramMessage(tgMsg, { kioskSession });

      setAuthModal(null);
      setVerifierPin('');
      setVerifierNotes('');
      await fetchRecordsByDate();
    } catch (err) {
      toast.error('Lỗi xác thực chặng: ' + (err?.message || 'Không xác định'));
    } finally {
      setVerifyingStage(false);
    }
  };

  // Xuất file Excel (.xlsx) tổng hợp định lượng suất cơm gửi CSKH & Kế toán
  const handleExportExcel = () => {
    if (!records.length) {
      toast.warning('Chưa có dữ liệu suất ăn mẫu trong ngày để xuất file Excel.');
      return;
    }

    const rows = records.map((r, index) => ({
      STT: index + 1,
      'Ngày báo cáo': String(r.report_date || '').split('-').reverse().join('/'),
      'Khung bữa': getSessionLabel(r.meal_session),
      'Loại suất ăn': r.meal_type_label || '',
      'Chi tiết thực đơn': r.dish_details || '',
      'Cơm trắng (gram)': Number(r.rice_gram || 0),
      'Thức ăn món chính (gram)': Number(r.main_dish_gram || 0),
      'Rau các loại (gram)': Number(r.vegetable_gram || 0),
      'Canh (gram)': Number(r.soup_gram || 0),
      'Tổng định lượng (gram)': Number(r.total_gram || 0),
      'Chặng 1 - Bếp trưởng': r.chef_name || '',
      'Ghi chú Bếp trưởng': r.chef_notes || '',
      'Chặng 2 - CSKH xác nhận': r.cskh_name || 'Chưa xác nhận',
      'Ghi chú CSKH / Dinh dưỡng': r.cskh_notes || '',
      'Chặng 3 - Kế toán chốt': r.accounting_name || 'Chưa chốt',
      'Ghi chú Kế toán / BOM': r.accounting_notes || '',
      'Trạng thái quy trình': STAGE_META[r.stage_status]?.badge || r.stage_status,
      'Link ảnh minh chứng': r.evidence_url || '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 5 },
      { wch: 13 },
      { wch: 12 },
      { wch: 28 },
      { wch: 34 },
      { wch: 16 },
      { wch: 22 },
      { wch: 18 },
      { wch: 14 },
      { wch: 20 },
      { wch: 20 },
      { wch: 24 },
      { wch: 22 },
      { wch: 26 },
      { wch: 22 },
      { wch: 26 },
      { wch: 30 },
      { wch: 45 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DinhLuongSuatMau');

    const fileName = `HNM_BaoCao_SuatAnMau_${selectedDate}.xlsx`;
    XLSX.writeFile(wb, fileName);
    toast.success(`Đã xuất file ${fileName} gửi CSKH & Kế toán.`);
  };

  return (
    <div className="min-h-dvh bg-slate-100 font-sans pb-12">
      <header className="bg-slate-900 text-white px-4 py-3 border-b border-slate-800">
        <div className="max-w-xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Utensils className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-black truncate">
                Suất Ăn Mẫu &amp; Định Lượng Suất Cơm
              </h1>
              <p className="text-xs text-slate-300 truncate">
                Phân quyền 3 chặng: Bếp trưởng → CSKH (PIN) → Kế toán (PIN)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input aria-label="Chọn ngày"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[36px] rounded-xl bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs font-bold text-white"
            />
            <button
              type="button"
              onClick={handleExportExcel}
              className="max-md:min-h-11 min-h-[36px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-xs font-black text-slate-950 inline-flex items-center gap-1.5 shadow-xs"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Xuất Excel</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto p-3.5 space-y-3.5">
        {/* Thanh chuyển chế độ thao tác theo chặng: Kế toán/TQL chỉ thấy duyệt; Bếp xem đủ 2 phần */}
        <div
          className={`grid ${isSupervisor ? 'grid-cols-1' : 'grid-cols-2'} gap-2 rounded-2xl bg-white p-1.5 border border-slate-200 shadow-xs`}
        >
          {!isSupervisor && (
            <button
              type="button"
              onClick={() => setActiveTab('STAGE_1')}
              className={`max-md:min-h-11 min-h-[42px] rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                activeTab === 'STAGE_1'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Camera className="h-4 w-4 text-amber-400" />
              <span>Chặng 1: Bếp trưởng lập mẫu</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('STAGE_2_3')}
            className={`max-md:min-h-11 min-h-[42px] rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
              activeTab === 'STAGE_2_3'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CheckCheck className="h-4 w-4 text-emerald-400" />
            <span>
              {isSupervisor
                ? `Duyệt PIN Chặng 2 & 3 (${records.length})`
                : `Chặng 2 & 3: Trạng thái duyệt (${records.length})`}
            </span>
          </button>
        </div>

        {/* FORM CHẶNG 1: CHỈ DÀNH CHO BẾP TRƯỞNG LẬP MẪU (ẨN HOÀN TOÀN VỚI KẾ TOÁN / TQL) */}
        {!isSupervisor && activeTab === 'STAGE_1' && (
          <form
            onSubmit={handleStage1Submit}
            className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-black uppercase text-amber-800">
                Chặng 1 · Ghi nhận suất ăn mẫu &amp; định lượng (gram)
              </span>
              <span className="text-xs font-bold text-slate-500">Lưu 2 Google Drive</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> Bếp trưởng lập mẫu *
                </span>
                <input
                  type="text"
                  required
                  value={chefName}
                  onChange={(e) => setChefName(e.target.value)}
                  placeholder="VD: Bếp trưởng Ca 1"
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-amber-600" /> Khung bữa *
                </span>
                <select aria-label="Chọn giá trị lọc"
                  value={mealSession}
                  onChange={(e) => setMealSession(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white"
                >
                  {MEAL_SESSION_OPTIONS.map((m) => (
                    <option key={m.sessionCode} value={m.sessionCode}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-slate-700">Loại suất ăn mẫu *</span>
              <select aria-label="Chọn giá trị lọc"
                value={mealTypeLabel}
                onChange={(e) => setMealTypeLabel(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white"
              >
                {MEAL_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-slate-700">
                Chi tiết thực đơn trong suất mẫu *
              </span>
              <input
                type="text"
                required
                value={dishDetails}
                onChange={(e) => setDishDetails(e.target.value)}
                placeholder="VD: Cơm trắng, Gà rang gừng, Bắp cải luộc, Canh chua..."
                className="min-h-[42px] w-full rounded-xl border-2 border-sky-300 bg-sky-50/30 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-sky-600"
              />
            </label>

            {/* 4 NHÓM ĐỊNH LƯỢNG NHẬP TAY THEO ĐƠN VỊ GRAM */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800">
                  Định lượng thành phần (Nhập tay · Đơn vị: gram) *
                </span>
                <span className="rounded-lg bg-emerald-600 px-2.5 py-0.5 text-xs font-black text-white">
                  Tổng: {totalGram} g
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700">1. Cơm trắng (gram) *</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="1"
                    min="0"
                    required
                    value={riceGram}
                    onChange={(e) => setRiceGram(e.target.value)}
                    placeholder="VD: 250"
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-black text-slate-900"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">
                    2. Món chính - thịt, cá, bò... (gram) *
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="1"
                    min="0"
                    required
                    value={mainDishGram}
                    onChange={(e) => setMainDishGram(e.target.value)}
                    placeholder="VD: 120"
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-black text-slate-900"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">3. Rau các loại (gram) *</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="1"
                    min="0"
                    required
                    value={vegetableGram}
                    onChange={(e) => setVegetableGram(e.target.value)}
                    placeholder="VD: 100"
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-black text-slate-900"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700">4. Canh (gram) *</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="1"
                    min="0"
                    required
                    value={soupGram}
                    onChange={(e) => setSoupGram(e.target.value)}
                    placeholder="VD: 150"
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-black text-slate-900"
                  />
                </label>
              </div>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-bold text-slate-700">Ghi chú của Bếp trưởng (nếu có)</span>
              <input
                type="text"
                value={chefNotes}
                onChange={(e) => setChefNotes(e.target.value)}
                placeholder="VD: Đã cân định lượng trước khi phát suất..."
                className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-900"
              />
            </label>

            {/* CHỤP / CHỌN ẢNH SUẤT ĂN MẪU */}
            <div className="space-y-2">
              <span className="block text-xs font-bold text-slate-700">
                Ảnh suất ăn mẫu minh chứng *{' '}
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
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-sky-400 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs sm:text-sm font-extrabold text-sky-950"
                >
                  <Camera className="h-4 w-4 text-sky-700 shrink-0" />
                  <span>Chụp ảnh mới</span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-indigo-300 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 text-xs sm:text-sm font-extrabold text-indigo-950"
                >
                  <ImageIcon className="h-4 w-4 text-indigo-700 shrink-0" />
                  <span>
                    Chọn từ thư viện{evidenceFiles.length > 0 ? ` (${evidenceFiles.length})` : ''}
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
                      >
                        <img
                          src={u}
                          alt={`Ảnh mẫu ${idx + 1}`}
                          className="h-[56px] w-[56px] object-cover"
                        />
                        <span className="absolute inset-0 bg-black/20 flex items-center justify-center text-white">
                          <ZoomIn className="h-3.5 w-3.5" />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePhotoAt(idx)}
                        className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shadow"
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
              className="min-h-[50px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-6 py-3 text-sm font-black text-white shadow-md"
            >
              <CheckCircle2 className="h-5 w-5" />
              {submitting
                ? 'Đang lưu mẫu & đồng bộ 2 Drive...'
                : 'Lưu Chặng 1 (Supabase + 2 Drive)'}
            </button>
          </form>
        )}

        {/* DANH SÁCH SUẤT MẪU TRONG NGÀY & THAO TÁC XÁC THỰC PIN CHẶNG 2 (CSKH) / CHẶNG 3 (KẾ TOÁN) */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-black text-slate-900">
                Hồ sơ suất ăn mẫu ngày {selectedDate.split('-').reverse().join('/')} (
                {records.length} mẫu)
              </h2>
              <p className="text-xs text-slate-500">
                Chặng 2 (CSKH) và Chặng 3 (Kế toán) yêu cầu nhập đúng mã PIN bộ phận để ký duyệt
              </p>
            </div>
          </div>

          {loadingRecords ? (
            <div className="p-6 text-center text-xs text-slate-500">Đang tải dữ liệu...</div>
          ) : records.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Chưa có suất ăn mẫu nào được lập trong ngày này.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {records.map((rec) => {
                const stMeta = STAGE_META[rec.stage_status] || STAGE_META.STAGE_1_SUBMITTED;
                const extraPhotos = Array.isArray(rec.extra_evidence_urls)
                  ? rec.extra_evidence_urls
                  : [];

                return (
                  <div key={rec.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-black text-white">
                          {getSessionLabel(rec.meal_session)}
                        </span>
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-xs font-bold ${stMeta.badgeClass}`}
                        >
                          {stMeta.badge}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-bold shrink-0">
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded ${
                            rec.drive_personal_synced
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {rec.drive_personal_synced ? (
                            <Cloud className="h-3 w-3" />
                          ) : (
                            <CloudOff className="h-3 w-3" />
                          )}
                          Drive 1
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded ${
                            rec.drive_company_synced
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {rec.drive_company_synced ? (
                            <Cloud className="h-3 w-3" />
                          ) : (
                            <CloudOff className="h-3 w-3" />
                          )}
                          Drive 2
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      {rec.evidence_url ? (
                        <button
                          type="button"
                          onClick={() => setZoomImageUrl(rec.evidence_url)}
                          className="shrink-0 rounded-xl overflow-hidden border border-slate-300"
                        >
                          <img
                            src={rec.evidence_url}
                            alt="Suất mẫu"
                            className="h-16 w-16 object-cover"
                          />
                        </button>
                      ) : (
                        <div className="h-16 w-16 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                          <FileImage className="h-6 w-6" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs font-black text-slate-900">
                          {rec.meal_type_label}
                        </div>
                        <div className="text-xs text-slate-700">{rec.dish_details}</div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 pt-1 text-xs">
                          <div className="rounded bg-slate-100 px-2 py-1 font-bold text-slate-800">
                            Cơm: {Number(rec.rice_gram || 0)}g
                          </div>
                          <div className="rounded bg-slate-100 px-2 py-1 font-bold text-slate-800">
                            Món chính: {Number(rec.main_dish_gram || 0)}g
                          </div>
                          <div className="rounded bg-slate-100 px-2 py-1 font-bold text-slate-800">
                            Rau: {Number(rec.vegetable_gram || 0)}g
                          </div>
                          <div className="rounded bg-slate-100 px-2 py-1 font-bold text-slate-800">
                            Canh: {Number(rec.soup_gram || 0)}g
                          </div>
                          <div className="rounded bg-emerald-100 px-2 py-1 font-black text-emerald-950">
                            Tổng: {Number(rec.total_gram || 0)}g
                          </div>
                        </div>
                      </div>
                    </div>

                    {extraPhotos.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {extraPhotos.map((url, idx) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setZoomImageUrl(url)}
                            className="max-md:min-h-11 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-indigo-700 inline-flex items-center gap-1"
                          >
                            <ZoomIn className="h-3 w-3" />
                            <span>Ảnh phụ {idx + 2}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Nhật ký 3 chặng */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs space-y-1 text-slate-700">
                      <div>
                        <strong>Chặng 1 · Bếp trưởng lập mẫu:</strong> {rec.chef_name} · Ngày lập:{' '}
                        <strong>{formatShortDate(rec.report_date || selectedDate)}</strong>
                        {rec.created_at ? ` (${formatDateTimeVi(rec.created_at)})` : ''}{' '}
                        {rec.chef_notes ? `— ${rec.chef_notes}` : ''}
                      </div>
                      {rec.cskh_name && (
                        <div className="text-sky-900">
                          <strong>Chặng 2 · CSKH kiểm tra &amp; xác nhận:</strong> {rec.cskh_name}
                          {rec.cskh_verified_at
                            ? ` (${formatDateTimeVi(rec.cskh_verified_at)})`
                            : ''}{' '}
                          {rec.cskh_notes ? `— ${rec.cskh_notes}` : ''}
                        </div>
                      )}
                      {rec.accounting_name && (
                        <div className="text-emerald-900">
                          <strong>Chặng 3 · Kế toán / TQL chốt báo cáo ngày:</strong>{' '}
                          {rec.accounting_name}
                          {rec.accounting_verified_at
                            ? ` (${formatDateTimeVi(rec.accounting_verified_at)})`
                            : ''}{' '}
                          {rec.accounting_notes ? `— ${rec.accounting_notes}` : ''}
                        </div>
                      )}
                    </div>

                    {/* Nút mở khóa PIN duyệt Chặng 2 & 3: chỉ bật khi có quyền giám sát / kế toán / TQL */}
                    {isSupervisor && rec.stage_status === 'STAGE_1_SUBMITTED' && (
                      <button
                        type="button"
                        onClick={() => openStageVerifyModal(rec, 'STAGE_2_CSKH_VERIFIED')}
                        className="max-md:min-h-11 w-full min-h-[42px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-xs font-black text-white inline-flex items-center justify-center gap-2 shadow-xs"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Mở khóa PIN Chặng 2 · CSKH (Nguyễn Nụ) kiểm tra &amp; xác nhận</span>
                      </button>
                    )}

                    {isSupervisor && rec.stage_status === 'STAGE_2_CSKH_VERIFIED' && (
                      <button
                        type="button"
                        onClick={() => openStageVerifyModal(rec, 'STAGE_3_ACCOUNTING_LOCKED')}
                        className="max-md:min-h-11 w-full min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-black text-white inline-flex items-center justify-center gap-2 shadow-xs"
                      >
                        <Calculator className="h-4 w-4" />
                        <span>Mở khóa PIN Chặng 3 · Kế toán / TQL chốt báo cáo ngày</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* MODAL XÁC THỰC PIN BỘ PHẬN (CHẶNG 2 CSKH / CHẶNG 3 KẾ TOÁN) */}
      {authModal && (
        <div
          onClick={() => !verifyingStage && setAuthModal(null)}
          className="fixed inset-0 z-[95] bg-black/75 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmStageWithPin}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center text-white shrink-0 ${
                    authModal.targetStage === 'STAGE_2_CSKH_VERIFIED'
                      ? 'bg-sky-600'
                      : 'bg-emerald-600'
                  }`}
                >
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    {authModal.targetStage === 'STAGE_2_CSKH_VERIFIED'
                      ? 'Xác thực Chặng 2 · CSKH (Nguyễn Nụ) kiểm tra & xác nhận'
                      : 'Xác thực Chặng 3 · Kế toán / TQL chốt báo cáo ngày'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ngày lập: {formatShortDate(authModal.record.report_date || selectedDate)} ·{' '}
                    {authModal.record.meal_type_label} · Tổng {authModal.record.total_gram}g
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={verifyingStage}
                onClick={() => setAuthModal(null)}
                className="max-md:min-h-11 max-md:min-w-11 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-bold text-slate-700">
                  {authModal.targetStage === 'STAGE_2_CSKH_VERIFIED'
                    ? 'Họ tên nhân sự CSKH xác nhận *'
                    : 'Họ tên Kế toán chốt báo cáo *'}
                </span>
                <input
                  type="text"
                  required
                  value={verifierName}
                  onChange={(e) => setVerifierName(e.target.value)}
                  placeholder={
                    authModal.targetStage === 'STAGE_2_CSKH_VERIFIED'
                      ? 'VD: Nguyễn Nụ'
                      : 'Nhập họ tên Kế toán...'
                  }
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">
                  {authModal.targetStage === 'STAGE_2_CSKH_VERIFIED'
                    ? 'Mã PIN xác thực CSKH *'
                    : 'Mã PIN xác thực Kế toán *'}
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  autoFocus
                  value={verifierPin}
                  onChange={(e) => setVerifierPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="min-h-[46px] w-full rounded-xl border-2 border-slate-300 bg-slate-50 px-4 py-2 text-center text-xl tracking-[0.4em] font-mono font-black text-slate-900 focus:border-blue-600 outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">
                  {authModal.targetStage === 'STAGE_2_CSKH_VERIFIED'
                    ? 'Ghi chú đối chiếu Dinh dưỡng / Bệnh viện'
                    : 'Ghi chú đối chiếu giá thành / BOM'}
                </span>
                <input
                  type="text"
                  value={verifierNotes}
                  onChange={(e) => setVerifierNotes(e.target.value)}
                  placeholder={
                    authModal.targetStage === 'STAGE_2_CSKH_VERIFIED'
                      ? 'VD: Ảnh rõ món, đúng định lượng báo bệnh viện...'
                      : 'VD: Đã đối chiếu khớp định mức BOM ngày...'
                  }
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </label>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={verifyingStage}
                onClick={() => setAuthModal(null)}
                className="max-md:min-h-11 flex-1 min-h-[42px] rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={verifyingStage}
                className={`max-md:min-h-11 flex-1 min-h-[42px] rounded-xl text-xs font-black text-white inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50 ${
                  authModal.targetStage === 'STAGE_2_CSKH_VERIFIED'
                    ? 'bg-sky-600 hover:bg-sky-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                {verifyingStage ? 'Đang xác thực PIN...' : 'Xác nhận ký duyệt'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PHÓNG TO ẢNH */}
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
              alt="Phóng to suất ăn mẫu"
              className="w-full max-h-[80dvh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}