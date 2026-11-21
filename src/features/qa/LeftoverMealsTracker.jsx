import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Scale, Camera, CheckCircle2, RefreshCw, Trash2, Building2, Clock, UserCheck, FileImage,
  Send, ShieldCheck, ZoomIn, X, FolderOpen
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

const FLOOR_OPTIONS = [
  { code: 'FLOOR_2', label: 'Tầng 2 (Quầy cơm / Căng tin)' },
  { code: 'FLOOR_4', label: 'Tầng 4 (Quầy cơm / Phục vụ)' },
];

const LEFTOVER_MEAL_SESSIONS = [
  { sessionCode: 'DINNER_MAIN', label: 'Bữa tối chính' },
];

const LEFTOVER_CATEGORIES = [
  { code: 'RICE', label: 'Cơm trắng dư' },
  { code: 'SAVORY_DISH', label: 'Món mặn dư' },
  { code: 'SOUP_BROTH', label: 'Canh / Nước dùng dư' },
  { code: 'UNSOLD_PORTION', label: 'Suất chưa bán hết tại quầy' },
  { code: 'CUSTOMER_RETURN', label: 'Thức ăn khách ăn thừa / trả lại' },
];

const RECIPIENT_OPTIONS = [
  {
    code: 'ALL_STAKEHOLDERS',
    label: 'Bếp trưởng B1 + QA + Tổng Quản lý',
    detail: 'Gửi tới Bếp trưởng/Bếp B1, Bộ phận QA và Tổng Quản lý',
  },
  {
    code: 'KITCHEN_AND_QA',
    label: 'Bếp trưởng B1 & Bộ phận QA',
    detail: 'Gửi tới Bếp trưởng/Bếp B1 và Bộ phận QA',
  },
  {
    code: 'QA_ONLY',
    label: 'Chỉ Bộ phận QA',
    detail: 'Gửi tới Bộ phận QA (đối chiếu ảnh cân & sổ ATTP)',
  },
];

const TELEGRAM_BOT_TOKEN = '9206754591:AAGmpzpvMWEbTErWF9Eu4By7Y-3AMVF2dak';
const TELEGRAM_CHAT_ID = '-5454686912';

const GOOGLE_DRIVE_ROOT_FOLDER_URL =
  'https://drive.google.com/drive/folders/1vfow_cKDSlCBn2lP3Fs3cURj33DrKfxT?usp=sharing';

// Ưu tiên biến môi trường VITE_GOOGLE_DRIVE_WEBHOOK_URL, nếu chưa có sẽ dùng URL dự phòng bên dưới
const DEFAULT_DRIVE_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbyXK0AUlfLmDz_AZTnq4F9mjJVJ2KNP2N-4bxHkMvMg9eyomXZh5jnZx_gR_-69DfeQ/exec';
const GOOGLE_DRIVE_WEBHOOK_URL =
  import.meta.env.VITE_GOOGLE_DRIVE_WEBHOOK_URL || DEFAULT_DRIVE_WEBHOOK_URL;

const todayIso = () => new Date().toISOString().slice(0, 10);

const buildDateFolderPath = (isoDateStr) => {
  const parts = String(isoDateStr || todayIso()).split('-');
  const yyyy = parts[0] || String(new Date().getFullYear());
  const mm = parts[1] || String(new Date().getMonth() + 1).padStart(2, '0');
  const dd = parts[2] || String(new Date().getDate()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd}`;
};

// Tên file ASCII sạch cho Supabase Storage (tránh lỗi ký tự khi lưu object)
const buildStorageSafeFileName = ({ floorCode, weightKg, reporter, timeStr, ext }) => {
  const floorTag = floorCode === 'FLOOR_4' ? 'Tang4' : 'Tang2';
  const safeReporter = String(reporter || 'Admin')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeTime = String(timeStr || '').replace(/[:]/g, 'h');
  return `${floorTag}_${weightKg}kg_${safeReporter}_${safeTime}.${ext}`;
};

// Tên file rõ nghĩa trên Google Drive: Tang4 - 12.5kg - Cá kho - Admin (08h52).jpg
const buildDriveReadableFileName = ({ floorCode, weightKg, dishNote, reporter, timeStr, ext }) => {
  const floorLabel = floorCode === 'FLOOR_4' ? 'Tang4' : 'Tang2';
  const cleanDish = String(dishNote || 'ThucAnThua')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 45);
  const cleanReporter = String(reporter || 'Admin')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ');
  const hhmm = String(timeStr || '')
    .split(':')
    .slice(0, 2)
    .join('h');
  return `${floorLabel} - ${weightKg}kg - ${cleanDish} - ${cleanReporter} (${hhmm}).${ext}`;
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });

const uploadToGoogleDriveWebhook = async ({ file, fileName, reportDate }) => {
  if (!GOOGLE_DRIVE_WEBHOOK_URL || !file) return { synced: false, fileUrl: '' };
  const base64Data = await fileToBase64(file);
  const res = await fetch(GOOGLE_DRIVE_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      base64Data,
      mimeType: file.type || 'image/jpeg',
      fileName,
      reportDate,
    }),
  });
  const json = await res.json();
  if (!json?.ok) {
    throw new Error(json?.error || 'Google Drive Webhook trả về lỗi.');
  }
  return { synced: true, fileUrl: json.fileUrl || '' };
};

export default function LeftoverMealsTracker({ defaultDate = '' }) {
  const { user, role } = useAuth();

  const defaultReporterName = useMemo(() => {
    return (
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      (user?.email ? user.email.split('@')[0] : '') ||
      ''
    );
  }, [user]);

  const canReviewRecords = useMemo(() => {
    const r = String(role || '').toUpperCase();
    return ['ADMIN', 'MANAGER', 'QA', 'BEP', 'CHEF'].includes(r) || !r;
  }, [role]);

  const formOpenedAtRef = useRef(Date.now());
  const [lastSubmitHistoryText, setLastSubmitHistoryText] = useState('');

  const [reportDate, setReportDate] = useState(() => defaultDate || todayIso());
  const [floorCode, setFloorCode] = useState('FLOOR_4');
  const [mealSession] = useState('DINNER_MAIN');
  const [leftoverCategory, setLeftoverCategory] = useState('CUSTOMER_RETURN');
  const [weightKg, setWeightKg] = useState('');
  const [reportedBy, setReportedBy] = useState(() => defaultReporterName);
  const [notes, setNotes] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [recipientCode, setRecipientCode] = useState('ALL_STAKEHOLDERS');
  const [sendTelegramSummary, setSendTelegramSummary] = useState(true);
  const [zoomImageUrl, setZoomImageUrl] = useState('');

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState('');
  const [floorFilter, setFloorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    if (defaultDate) setReportDate(defaultDate);
  }, [defaultDate]);

  useEffect(() => {
    if (defaultReporterName && !reportedBy) {
      setReportedBy(defaultReporterName);
    }
  }, [defaultReporterName, reportedBy]);

  useEffect(() => {
    if (!evidenceFile) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(evidenceFile);
    setPreviewUrl(url);
    formOpenedAtRef.current = Date.now();
    return () => URL.revokeObjectURL(url);
  }, [evidenceFile]);

  const fetchLeftovers = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_leftover_meals')
        .select('*')
        .eq('report_date', reportDate)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      toast.error('Lỗi tải danh sách cơm & thức ăn thừa: ' + (err?.message || 'Không xác định'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [reportDate]);

  useEffect(() => {
    fetchLeftovers(false);
    const channel = supabase
      .channel(`leftover-meals-sync-${reportDate}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_leftover_meals' },
        () => fetchLeftovers(true)
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [reportDate, fetchLeftovers]);

  const getCategoryLabel = (code) => LEFTOVER_CATEGORIES.find((c) => c.code === code)?.label || code;
  const getSessionLabel = (code) => LEFTOVER_MEAL_SESSIONS.find((s) => s.sessionCode === code)?.label || 'Bữa tối chính';
  const getFloorShortLabel = (code) => (code === 'FLOOR_4' ? 'Tầng 4' : 'Tầng 2');
  const getRecipientInfo = (code) =>
    RECIPIENT_OPTIONS.find((r) => r.code === code) || RECIPIENT_OPTIONS[0];

  const uploadEvidenceImage = async ({ finalReporter, submitTimeStr, parsedWeight, cleanDishNote }) => {
    if (!evidenceFile) return { url: '', drivePath: '', driveSynced: false, driveFileUrl: '' };
    const ext = (evidenceFile.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
    const dateFolder = buildDateFolderPath(reportDate);

    const storageFileName = buildStorageSafeFileName({
      floorCode,
      weightKg: parsedWeight,
      reporter: finalReporter,
      timeStr: submitTimeStr,
      ext,
    });

    const driveFileName = buildDriveReadableFileName({
      floorCode,
      weightKg: parsedWeight,
      dishNote: cleanDishNote,
      reporter: finalReporter,
      timeStr: submitTimeStr,
      ext,
    });

    const storagePath = `leftover-meals/${dateFolder}/${storageFileName}`;
    const driveRelativePath = `${dateFolder}/${driveFileName}`;

    const { error: upErr } = await supabase.storage
      .from('qa_evidences')
      .upload(storagePath, evidenceFile, { contentType: evidenceFile.type || 'image/jpeg', upsert: true });

    if (upErr) {
      throw new Error('Không tải được ảnh minh chứng lên Storage (qa_evidences): ' + upErr.message);
    }

    const { data: signedData } = await supabase.storage
      .from('qa_evidences')
      .createSignedUrl(storagePath, 60 * 60 * 24 * 30);

    const finalUrl = signedData?.signedUrl ||
      supabase.storage.from('qa_evidences').getPublicUrl(storagePath)?.data?.publicUrl ||
      '';

    let driveSynced = false;
    let driveFileUrl = '';
    if (GOOGLE_DRIVE_WEBHOOK_URL) {
      const driveRes = await uploadToGoogleDriveWebhook({
        file: evidenceFile,
        fileName: driveFileName,
        reportDate,
      });
      driveSynced = driveRes.synced;
      driveFileUrl = driveRes.fileUrl;
    }

    return { url: finalUrl, drivePath: driveRelativePath, driveSynced, driveFileUrl };
  };

  const notifyLeftoverSummaryTelegram = async (payload, submitTimeStr, durationSec, drivePath) => {
    if (!sendTelegramSummary) return;
    const recInfo = getRecipientInfo(recipientCode);
    const msg =
      `*[BÁO CÁO CƠM & THỨC ĂN THỪA]*\n` +
      `🏢 *Quầy:* ${getFloorShortLabel(payload.floor_code)} · *Khung:* ${getSessionLabel(payload.meal_session)}\n` +
      `⚖️ *Khối lượng:* *${payload.weight_kg} kg* (${getCategoryLabel(payload.leftover_category)})\n` +
      `👤 *Người gửi:* ${payload.reported_by} · *Gửi lúc:* ${submitTimeStr} (${durationSec}s)\n` +
      `📨 *Nơi nhận:* ${recInfo.label}\n` +
      (drivePath ? `📁 *Lưu Drive:* \`${drivePath}\`\n` : '') +
      `📝 *Ghi chú món:* ${payload.notes}\n`;

    try {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: msg,
          parse_mode: 'Markdown',
        }),
      });
    } catch (err) {
      console.error('Lỗi gửi thông báo tóm tắt Telegram:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const parsedWeight = Number(String(weightKg).replace(',', '.'));
    if (Number.isNaN(parsedWeight) || parsedWeight <= 0) {
      toast.warning('Vui lòng nhập khối lượng cân thực tế (kg) lớn hơn 0.');
      return;
    }
    const cleanDishNote = notes.trim();
    if (!cleanDishNote) {
      toast.warning('Vui lòng nhập Ghi chú món (bắt buộc) để bếp tính toán chuẩn xác.');
      return;
    }
    const finalReporter = (reportedBy || defaultReporterName || '').trim();
    if (!finalReporter) {
      toast.warning('Vui lòng nhập tên người gửi báo cáo.');
      return;
    }

    const nowObj = new Date();
    const submitTimeStr = nowObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const submitDateStr = nowObj.toLocaleDateString('vi-VN');
    const durationSec = Math.max(1, Math.round((Date.now() - formOpenedAtRef.current) / 1000));
    const fixedWeight = Number(parsedWeight.toFixed(2));
    const recInfo = getRecipientInfo(recipientCode);

    setSubmitting(true);
    try {
      const { url: uploadedUrl, drivePath, driveSynced } = await uploadEvidenceImage({
        finalReporter,
        submitTimeStr,
        parsedWeight: fixedWeight,
        cleanDishNote,
      });

      const driveStatusText = drivePath
        ? (driveSynced ? ` | Drive: ${drivePath}` : ` | Storage: ${drivePath}`)
        : '';
      const historyTag = `[Người gửi: ${finalReporter} | Lúc: ${submitDateStr} ${submitTimeStr} | ${durationSec}s | Nơi nhận: ${recInfo.label}${driveStatusText}]`;
      const mergedNotes = `${cleanDishNote} ${historyTag}`;

      const payload = {
        report_date: reportDate,
        floor_code: floorCode,
        meal_session: mealSession,
        leftover_category: leftoverCategory,
        weight_kg: fixedWeight,
        reported_by: finalReporter,
        notes: mergedNotes,
        evidence_url: uploadedUrl,
        status: 'SUBMITTED',
      };

      const { error } = await supabase.from('hnm_leftover_meals').insert([payload]);
      if (error) throw error;

      await notifyLeftoverSummaryTelegram(payload, submitTimeStr, durationSec, drivePath);

      const summaryLine = `${finalReporter} gửi lúc ${submitDateStr} ${submitTimeStr} (${payload.weight_kg} kg)`;
      setLastSubmitHistoryText(summaryLine);
      toast.success(`Đã lưu: ${summaryLine}`);
      setWeightKg('');
      setNotes('');
      setEvidenceFile(null);
      formOpenedAtRef.current = Date.now();
      await fetchLeftovers(true);
    } catch (err) {
      toast.error('Lỗi lưu báo cáo thức ăn thừa: ' + (err?.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleReviewed = async (item) => {
    if (!canReviewRecords) {
      toast.warning('Chỉ tài khoản QA, Bếp trưởng hoặc Quản lý mới xác nhận duyệt sổ.');
      return;
    }
    const nextStatus = item.status === 'REVIEWED' ? 'SUBMITTED' : 'REVIEWED';
    setReviewingId(item.id);
    try {
      const reviewerLabel = defaultReporterName || 'QA / Bếp trưởng';
      const reviewStamp = `[Đã xác nhận bởi ${reviewerLabel} lúc ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}]`;
      const cleanedNotes = String(item.notes || '').replace(/\s*\[Đã xác nhận bởi [^\]]+\]/g, '').trim();
      const nextNotes = nextStatus === 'REVIEWED'
        ? (cleanedNotes ? `${cleanedNotes} ${reviewStamp}` : reviewStamp)
        : cleanedNotes;

      const { error } = await supabase
        .from('hnm_leftover_meals')
        .update({ status: nextStatus, notes: nextNotes })
        .eq('id', item.id);
      if (error) throw error;

      toast.success(
        nextStatus === 'REVIEWED'
          ? `Đã xác nhận bản ghi ${Number(item.weight_kg || 0)} kg (${getFloorShortLabel(item.floor_code)}).`
          : 'Đã chuyển bản ghi về trạng thái Chờ xác nhận.'
      );
      await fetchLeftovers(true);
    } catch (err) {
      toast.error('Lỗi cập nhật xác nhận: ' + (err?.message || 'Không xác định'));
    } finally {
      setReviewingId('');
    }
  };

  const handleDeleteRecord = async (id) => {
    if (!window.confirm('Xóa bản ghi báo cáo thức ăn thừa này?')) return;
    try {
      const { error } = await supabase.from('hnm_leftover_meals').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa bản ghi.');
      await fetchLeftovers(true);
    } catch (err) {
      toast.error('Lỗi xóa bản ghi: ' + (err?.message || 'Không xác định'));
    }
  };

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (floorFilter !== 'ALL' && r.floor_code !== floorFilter) return false;
      if (statusFilter !== 'ALL' && (r.status || 'SUBMITTED') !== statusFilter) return false;
      return true;
    });
  }, [records, floorFilter, statusFilter]);

  const stats = useMemo(() => {
    const floor2Kg = records
      .filter((r) => r.floor_code === 'FLOOR_2')
      .reduce((s, r) => s + (Number(r.weight_kg) || 0), 0);
    const floor4Kg = records
      .filter((r) => r.floor_code === 'FLOOR_4')
      .reduce((s, r) => s + (Number(r.weight_kg) || 0), 0);
    const reviewedCount = records.filter((r) => r.status === 'REVIEWED').length;
    const pendingReviewCount = records.length - reviewedCount;
    const totalKg = floor2Kg + floor4Kg;
    return {
      floor2Kg: Number(floor2Kg.toFixed(2)),
      floor4Kg: Number(floor4Kg.toFixed(2)),
      totalKg: Number(totalKg.toFixed(2)),
      count: records.length,
      reviewedCount,
      pendingReviewCount,
    };
  }, [records]);

  const activeRecipient = getRecipientInfo(recipientCode);
  const currentDateFolder = buildDateFolderPath(reportDate);

  return (
    <div className="space-y-3 sm:space-y-4 font-sans pb-6">
      <div className="rounded-2xl bg-slate-900 text-white p-3.5 sm:p-4 shadow-sm flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start sm:items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
            <Scale className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-lg font-black leading-tight">
              Cơm &amp; Thức ăn thừa Quầy Tầng 2 / Tầng 4
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Tổng dư: <strong className="text-amber-300">{stats.totalKg} kg</strong> ·{' '}
              Tầng 2: <strong className="text-white">{stats.floor2Kg} kg</strong> ·{' '}
              Tầng 4: <strong className="text-white">{stats.floor4Kg} kg</strong> ·{' '}
              Duyệt: <strong className="text-emerald-400">{stats.reviewedCount}/{stats.count}</strong>
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-sky-200/90 mt-1">
              <span>Nơi nhận: <strong>{activeRecipient.detail}</strong></span>
              <span>· Cấu trúc thư mục: <code className="text-amber-200">{currentDateFolder}</code></span>
              <a
                href={GOOGLE_DRIVE_ROOT_FOLDER_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline font-bold text-emerald-300 hover:text-emerald-200"
              >
                <FolderOpen className="h-3.5 w-3.5" /> Mở thư mục Drive
              </a>
            </div>
            {lastSubmitHistoryText && (
              <p className="text-[11px] text-emerald-300 mt-1 font-semibold">
                Lịch sử gửi gần nhất: {lastSubmitHistoryText}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="min-h-[40px] rounded-xl bg-slate-800 border border-slate-700 px-3 py-1.5 text-xs font-bold text-white outline-none"
          />
          <button
            type="button"
            onClick={() => fetchLeftovers(false)}
            disabled={loading}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700"
            aria-label="Làm mới"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-sm space-y-3.5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5 text-sky-600" /> Khu vực / Tầng *
            </span>
            <select
              value={floorCode}
              onChange={(e) => setFloorCode(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 bg-white"
            >
              {FLOOR_OPTIONS.map((f) => (
                <option key={f.code} value={f.code}>{f.label}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-amber-600" /> Khung bữa *
            </span>
            <select
              value={mealSession}
              onChange={() => {}}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 bg-white"
            >
              {LEFTOVER_MEAL_SESSIONS.map((s) => (
                <option key={s.sessionCode} value={s.sessionCode}>{s.label}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700">Phân loại dư thừa *</span>
            <select
              value={leftoverCategory}
              onChange={(e) => setLeftoverCategory(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 bg-white"
            >
              {LEFTOVER_CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>{c.label}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Scale className="h-3.5 w-3.5 text-rose-600" /> Khối lượng cân (kg) *
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0.1"
              required
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="Nhập số kg (VD: 12.5)"
              className="min-h-[44px] w-full rounded-xl border-2 border-amber-300 bg-amber-50/40 px-3 py-2 text-sm font-black text-slate-900 outline-none focus:border-amber-500"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> Người gửi *
            </span>
            <input
              type="text"
              required
              value={reportedBy}
              onChange={(e) => setReportedBy(e.target.value)}
              placeholder="Tự điền theo tài khoản..."
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <Send className="h-3.5 w-3.5 text-sky-600" /> Nơi nhận báo cáo *
            </span>
            <select
              value={recipientCode}
              onChange={(e) => setRecipientCode(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 bg-white"
            >
              {RECIPIENT_OPTIONS.map((r) => (
                <option key={r.code} value={r.code}>{r.label}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-slate-700">Ghi chú món *</span>
            <input
              type="text"
              required
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bắt buộc: tên món dư để bếp tính..."
              className="min-h-[44px] w-full rounded-xl border-2 border-sky-300 bg-sky-50/30 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-sky-500"
            />
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <label className="min-h-[44px] cursor-pointer inline-flex items-center gap-2 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 px-4 py-2 text-xs font-extrabold text-sky-900 transition">
              <Camera className="h-4 w-4 text-sky-700" />
              <span>Tải ảnh mặt cân</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
              />
            </label>

            {previewUrl && (
              <button
                type="button"
                onClick={() => setZoomImageUrl(previewUrl)}
                className="relative group rounded-lg overflow-hidden border border-slate-300"
                title="Bấm để phóng to ảnh mặt cân"
              >
                <img
                  src={previewUrl}
                  alt="Xem trước ảnh cân"
                  className="h-12 w-12 object-cover"
                />
                <span className="absolute inset-0 bg-black/30 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition">
                  <ZoomIn className="h-4 w-4" />
                </span>
              </button>
            )}

            <label className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sendTelegramSummary}
                onChange={(e) => setSendTelegramSummary(e.target.checked)}
                className="h-4 w-4 rounded accent-sky-600"
              />
              <span>Gửi tóm tắt Telegram ({activeRecipient.label})</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-6 py-2.5 text-sm font-black text-white shadow-sm transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? 'Đang gửi báo cáo...' : 'Gửi báo cáo thức ăn thừa'}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-black text-slate-800">
            Lịch sử ghi nhận ngày {reportDate} ({filteredRecords.length} mục · {stats.pendingReviewCount} chờ duyệt)
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              ['ALL', `Tất cả (${records.length})`],
              ['FLOOR_2', `Tầng 2 (${stats.floor2Kg} kg)`],
              ['FLOOR_4', `Tầng 4 (${stats.floor4Kg} kg)`],
            ].map(([fKey, fLbl]) => (
              <button
                key={fKey}
                type="button"
                onClick={() => setFloorFilter(fKey)}
                className={`min-h-[34px] rounded-lg px-3 py-1 font-bold transition ${
                  floorFilter === fKey
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                }`}
              >
                {fLbl}
              </button>
            ))}
            <span className="text-slate-300">|</span>
            {[
              ['ALL', 'Mọi trạng thái'],
              ['SUBMITTED', `Chờ duyệt (${stats.pendingReviewCount})`],
              ['REVIEWED', `Đã duyệt (${stats.reviewedCount})`],
            ].map(([sKey, sLbl]) => (
              <button
                key={sKey}
                type="button"
                onClick={() => setStatusFilter(sKey)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 font-bold transition ${
                  statusFilter === sKey
                    ? 'bg-sky-700 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {sLbl}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100 text-xs sm:text-sm">
          {filteredRecords.map((item) => {
            const isReviewed = item.status === 'REVIEWED';
            return (
              <div key={item.id} className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-slate-50">
                <div className="flex items-start gap-3 min-w-0">
                  {item.evidence_url ? (
                    <button
                      type="button"
                      onClick={() => setZoomImageUrl(item.evidence_url)}
                      className="shrink-0 rounded-xl overflow-hidden border border-slate-200 hover:ring-2 hover:ring-sky-300 transition"
                      title="Bấm để phóng to ảnh mặt cân"
                    >
                      <img
                        src={item.evidence_url}
                        alt="Ảnh cân thức ăn thừa"
                        className="h-14 w-14 object-cover"
                      />
                    </button>
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                      <FileImage className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-amber-100 border border-amber-300 px-2 py-0.5 font-mono text-xs font-black text-amber-950">
                        {Number(item.weight_kg || 0)} kg
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-black border ${
                          isReviewed
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                        }`}
                      >
                        {isReviewed ? 'Đã xác nhận (QA/Bếp)' : 'Chờ xác nhận'}
                      </span>
                      <span className="font-black text-slate-900">
                        {getFloorShortLabel(item.floor_code)} · {getCategoryLabel(item.leftover_category)}
                      </span>
                      <span className="text-[11px] font-bold text-sky-700">
                        ({getSessionLabel(item.meal_session)})
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 font-semibold">
                      Người gửi: <strong>{item.reported_by || '---'}</strong>
                      {item.created_at && (
                        <span className="ml-2 font-mono text-[11px] text-slate-400">
                          Gửi lúc {new Date(item.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    {item.notes && <div className="text-xs text-slate-700 break-words">{item.notes}</div>}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleReviewed(item)}
                    disabled={reviewingId === item.id}
                    className={`min-h-[40px] inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black transition ${
                      isReviewed
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-900 text-white hover:bg-slate-800 shadow-2xs'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {isReviewed ? 'Bỏ xác nhận' : 'Xác nhận QA/Bếp'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRecord(item.id)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 shrink-0"
                    title="Xóa bản ghi"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}

          {filteredRecords.length === 0 && !loading && (
            <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
              Chưa có ghi nhận cơm hoặc thức ăn thừa nào khớp bộ lọc cho ngày <strong>{reportDate}</strong>.
            </div>
          )}
        </div>
      </div>

      {zoomImageUrl && (
        <div
          onClick={() => setZoomImageUrl('')}
          className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <span className="text-xs sm:text-sm font-black">Ảnh minh chứng mặt cân (phóng to đối chiếu)</span>
              <button
                type="button"
                onClick={() => setZoomImageUrl('')}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
                aria-label="Đóng ảnh"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 bg-slate-950 flex items-center justify-center max-h-[75dvh] overflow-auto">
              <img
                src={zoomImageUrl}
                alt="Phóng to ảnh cân"
                className="max-h-[70dvh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

