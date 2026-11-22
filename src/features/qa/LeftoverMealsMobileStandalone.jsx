import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Scale, Camera, Image as ImageIcon, CheckCircle2, Building2, Clock, UserCheck, FileImage,
  Send, ZoomIn, X, LogOut
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

const FLOOR_OPTIONS = [
  { code: 'FLOOR_2', label: 'Tầng 2 (Quầy cơm / Căng tin)', defaultManager: 'Nguyễn Nụ' },
  { code: 'FLOOR_4', label: 'Tầng 4 (Quầy cơm / Phục vụ)', defaultManager: 'Ngô Thị Đông' },
];

const FLOOR_MANAGERS = [
  { name: 'Nguyễn Nụ', floorCode: 'FLOOR_2', floorLabel: 'Tầng 2' },
  { name: 'Ngô Thị Đông', floorCode: 'FLOOR_4', floorLabel: 'Tầng 4' },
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

const DEFAULT_DRIVE_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbyXK0AUlfLmDz_AZTnq4F9mjJVJ2KNP2N-4bxHkMvMg9eyomXZh5jnZx_gR_-69DfeQ/exec';
const GOOGLE_DRIVE_WEBHOOK_URL =
  import.meta.env.VITE_GOOGLE_DRIVE_WEBHOOK_URL || DEFAULT_DRIVE_WEBHOOK_URL;

const FLOOR_STORAGE_KEY = 'hnm_leftover_mobile_floor';

const todayIso = () => new Date().toISOString().slice(0, 10);

const buildDateFolderPath = (isoDateStr) => {
  const parts = String(isoDateStr || todayIso()).split('-');
  const yyyy = parts[0] || String(new Date().getFullYear());
  const mm = parts[1] || String(new Date().getMonth() + 1).padStart(2, '0');
  const dd = parts[2] || String(new Date().getDate()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd}`;
};

const buildStorageSafeFileName = ({ floorCode, weightKg, reporter, timeStr, ext }) => {
  const floorTag = floorCode === 'FLOOR_4' ? 'Tang4' : 'Tang2';
  const safeReporter = String(reporter || 'QuanLy')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeTime = String(timeStr || '').replace(/[:]/g, 'h');
  return `${floorTag}_${weightKg}kg_${safeReporter}_${safeTime}.${ext}`;
};

const buildDriveReadableFileName = ({ floorCode, weightKg, dishNote, reporter, timeStr, ext }) => {
  const floorLabel = floorCode === 'FLOOR_4' ? 'Tang4' : 'Tang2';
  const cleanDish = String(dishNote || 'ThucAnThua')
    .trim()
    .replace(/[\/:*?"<>|]+/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 45);
  const cleanReporter = String(reporter || 'QuanLy')
    .trim()
    .replace(/[\/:*?"<>|]+/g, '')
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

const uploadToGoogleDriveWebhook = async ({
  file,
  fileName,
  reportDate,
  submitTime,
  floorCode,
  floorLabel,
  mealSessionLabel,
  leftoverCategory,
  categoryLabel,
  dishNote,
  weightKg,
  reportedBy,
  recipientLabel,
  durationSec,
}) => {
  if (!GOOGLE_DRIVE_WEBHOOK_URL || !file) return { synced: false, fileUrl: '' };
  const base64Data = await fileToBase64(file);
  await fetch(GOOGLE_DRIVE_WEBHOOK_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      base64Data,
      mimeType: file.type || 'image/jpeg',
      fileName,
      reportDate,
      submitTime,
      floorCode,
      floorLabel,
      mealSessionLabel,
      leftoverCategory,
      categoryLabel,
      dishNote,
      weightKg,
      reportedBy,
      recipientLabel,
      durationSec,
    }),
  });
  return { synced: true, fileUrl: '' };
};

export default function LeftoverMealsMobileStandalone({ defaultFloor = 'FLOOR_2' }) {
  const auth = useAuth?.() || {};
  const user = auth?.user || null;
  const signOut = auth?.signOut;

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const formOpenedAtRef = useRef(Date.now());
  const [lastSubmitSummary, setLastSubmitSummary] = useState('');

  const [reportDate] = useState(() => todayIso());
  const [floorCode, setFloorCode] = useState(() => {
    try {
      const saved = localStorage.getItem(FLOOR_STORAGE_KEY);
      return saved === 'FLOOR_4' || saved === 'FLOOR_2' ? saved : defaultFloor;
    } catch {
      return defaultFloor;
    }
  });
  const [mealSession] = useState('DINNER_MAIN');
  const [leftoverCategory, setLeftoverCategory] = useState('CUSTOMER_RETURN');
  const [weightKg, setWeightKg] = useState('');
  const [reportedBy, setReportedBy] = useState(() =>
    floorCode === 'FLOOR_4' ? 'Ngô Thị Đông' : 'Nguyễn Nụ'
  );
  const [notes, setNotes] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [recipientCode, setRecipientCode] = useState('ALL_STAKEHOLDERS');
  const [zoomImageUrl, setZoomImageUrl] = useState('');

  const [myTodayRecords, setMyTodayRecords] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Tự động gắn quản lý phụ trách đúng theo tầng khi đổi tầng
  const handleFloorChange = (nextFloor) => {
    setFloorCode(nextFloor);
    const matched = FLOOR_OPTIONS.find((f) => f.code === nextFloor);
    if (matched?.defaultManager) {
      setReportedBy(matched.defaultManager);
    }
    try {
      localStorage.setItem(FLOOR_STORAGE_KEY, nextFloor);
    } catch {
      // ignore
    }
  };

  // Khi chọn tên quản lý, tự đồng bộ tầng tương ứng (Nguyễn Nụ -> Tầng 2, Ngô Thị Đông -> Tầng 4)
  const handleReporterSelectChange = (nextName) => {
    setReportedBy(nextName);
    const mgr = FLOOR_MANAGERS.find((m) => m.name === nextName);
    if (mgr?.floorCode) {
      setFloorCode(mgr.floorCode);
      try {
        localStorage.setItem(FLOOR_STORAGE_KEY, mgr.floorCode);
      } catch {
        // ignore
      }
    }
  };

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

  const fetchTodaySubmissions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('hnm_leftover_meals')
        .select('id, floor_code, leftover_category, weight_kg, reported_by, notes, evidence_url, status, created_at')
        .eq('report_date', reportDate)
        .order('created_at', { ascending: false })
        .limit(15);
      if (error) throw error;
      setMyTodayRecords(data || []);
    } catch (err) {
      console.error('Lỗi tải lịch sử hôm nay:', err);
    }
  }, [reportDate]);

  useEffect(() => {
    fetchTodaySubmissions();
  }, [fetchTodaySubmissions]);

  const getCategoryLabel = (code) => LEFTOVER_CATEGORIES.find((c) => c.code === code)?.label || code;
  const getFloorShortLabel = (code) => (code === 'FLOOR_4' ? 'Tầng 4' : 'Tầng 2');
  const getRecipientInfo = (code) =>
    RECIPIENT_OPTIONS.find((r) => r.code === code) || RECIPIENT_OPTIONS[0];

  const handleFilePicked = (e) => {
    const picked = e.target.files?.[0] || null;
    if (picked) {
      setEvidenceFile(picked);
    }
    e.target.value = '';
  };

  const uploadEvidenceImage = async ({
    finalReporter,
    submitTimeStr,
    parsedWeight,
    cleanDishNote,
    recipientLabel,
    durationSec,
  }) => {
    if (!evidenceFile) return { url: '', drivePath: '', driveSynced: false };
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
      throw new Error('Không tải được ảnh lên máy chủ: ' + upErr.message);
    }

    const { data: signedData } = await supabase.storage
      .from('qa_evidences')
      .createSignedUrl(storagePath, 60 * 60 * 24 * 30);

    const finalUrl =
      signedData?.signedUrl ||
      supabase.storage.from('qa_evidences').getPublicUrl(storagePath)?.data?.publicUrl ||
      '';

    let driveSynced = false;
    if (GOOGLE_DRIVE_WEBHOOK_URL) {
      const driveRes = await uploadToGoogleDriveWebhook({
        file: evidenceFile,
        fileName: driveFileName,
        reportDate,
        submitTime: submitTimeStr,
        floorCode,
        floorLabel: getFloorShortLabel(floorCode),
        mealSessionLabel: 'Bữa tối chính',
        leftoverCategory,
        categoryLabel: getCategoryLabel(leftoverCategory),
        dishNote: cleanDishNote,
        weightKg: parsedWeight,
        reportedBy: finalReporter,
        recipientLabel,
        durationSec,
      });
      driveSynced = driveRes.synced;
    }

    return { url: finalUrl, drivePath: driveRelativePath, driveSynced };
  };

  const notifyTelegramSummary = async (payload, submitTimeStr, durationSec, drivePath) => {
    const recInfo = getRecipientInfo(recipientCode);
    const msg =
      `*[BÁO CÁO CƠM & THỨC ĂN THỪA]*\n` +
      `🏢 *Quầy:* ${getFloorShortLabel(payload.floor_code)} · *Khung:* Bữa tối chính\n` +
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
      console.error('Lỗi gửi Telegram:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const parsedWeight = Number(String(weightKg).replace(',', '.'));
    if (Number.isNaN(parsedWeight) || parsedWeight <= 0) {
      toast.warning('Vui lòng nhập số kg cân thực tế lớn hơn 0.');
      return;
    }
    const cleanDishNote = notes.trim();
    if (!cleanDishNote) {
      toast.warning('Vui lòng nhập tên món dư để bếp tính toán.');
      return;
    }
    if (!evidenceFile) {
      toast.warning('Vui lòng chụp hoặc chọn ảnh mặt cân minh chứng.');
      return;
    }
    const finalReporter = (reportedBy || '').trim();
    if (!finalReporter) {
      toast.warning('Vui lòng chọn tên quản lý phụ trách.');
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
        recipientLabel: recInfo.label,
        durationSec,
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

      await notifyTelegramSummary(payload, submitTimeStr, durationSec, drivePath);

      const summary = `${finalReporter} (${getFloorShortLabel(floorCode)}) · ${fixedWeight} kg lúc ${submitTimeStr}`;
      setLastSubmitSummary(summary);
      toast.success('Đã gửi báo cáo thành công!');
      setWeightKg('');
      setNotes('');
      setEvidenceFile(null);
      formOpenedAtRef.current = Date.now();
      await fetchTodaySubmissions();
    } catch (err) {
      toast.error('Lỗi gửi báo cáo: ' + (err?.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-100 font-sans pb-10">
      <header className="sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Scale className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-black truncate">Báo Cáo Cơm &amp; Thức Ăn Thừa</h1>
            <p className="text-[11px] text-slate-300 truncate">
              Ngày {reportDate.split('-').reverse().join('/')} · {reportedBy} ({getFloorShortLabel(floorCode)})
            </p>
          </div>
        </div>
        {user && typeof signOut === 'function' && (
          <button
            type="button"
            onClick={() => signOut()}
            className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1 shrink-0"
            title="Đăng xuất"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Thoát</span>
          </button>
        )}
      </header>

      <main className="max-w-lg mx-auto p-3.5 space-y-4">
        {lastSubmitSummary && (
          <div className="rounded-2xl bg-emerald-600 text-white px-4 py-3 text-xs font-bold shadow-xs">
            Vừa gửi xong: {lastSubmitSummary}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3.5"
        >
          <div className="grid grid-cols-1 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-sky-600" /> Khu vực / Tầng *
              </span>
              <select
                value={floorCode}
                onChange={(e) => handleFloorChange(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 bg-white"
              >
                {FLOOR_OPTIONS.map((f) => (
                  <option key={f.code} value={f.code}>{f.label}</option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-amber-600" /> Khung bữa
                </span>
                <input
                  type="text"
                  readOnly
                  value="Bữa tối chính"
                  className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-700"
                />
              </label>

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
                  className="min-h-[46px] w-full rounded-xl border-2 border-amber-400 bg-amber-50/40 px-3 py-2 text-base font-black text-slate-900 outline-none focus:border-amber-600"
                />
              </label>
            </div>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Phân loại dư thừa *</span>
              <select
                value={leftoverCategory}
                onChange={(e) => setLeftoverCategory(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 bg-white"
              >
                {LEFTOVER_CATEGORIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-700">Ghi chú món dư *</span>
              <input
                type="text"
                required
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Bắt buộc: tên món dư để bếp tính..."
                className="min-h-[46px] w-full rounded-xl border-2 border-sky-300 bg-sky-50/30 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-sky-600"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> Quản lý gửi *
                </span>
                <select
                  value={reportedBy}
                  onChange={(e) => handleReporterSelectChange(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 bg-white"
                >
                  {FLOOR_MANAGERS.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name} ({m.floorLabel})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <Send className="h-3.5 w-3.5 text-sky-600" /> Nơi nhận báo cáo
                </span>
                <select
                  value={recipientCode}
                  onChange={(e) => setRecipientCode(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-900 bg-white"
                >
                  {RECIPIENT_OPTIONS.map((r) => (
                    <option key={r.code} value={r.code}>{r.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="pt-1 space-y-2">
            <span className="block text-xs font-bold text-slate-700">
              Ảnh mặt cân minh chứng * {evidenceFile ? `(${evidenceFile.name})` : ''}
            </span>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={handleFilePicked}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleFilePicked}
            />

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex-1 min-h-[50px] cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-sky-400 bg-sky-50 hover:bg-sky-100 px-3 py-2.5 text-xs sm:text-sm font-extrabold text-sky-950 transition"
              >
                <Camera className="h-4 w-4 text-sky-700 shrink-0" />
                <span>Chụp ảnh mới</span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex-1 min-h-[50px] cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-2xl border-2 border-indigo-300 bg-indigo-50 hover:bg-indigo-100 px-3 py-2.5 text-xs sm:text-sm font-extrabold text-indigo-950 transition"
              >
                <ImageIcon className="h-4 w-4 text-indigo-700 shrink-0" />
                <span>Chọn ảnh đã chụp</span>
              </button>

              {previewUrl && (
                <button
                  type="button"
                  onClick={() => setZoomImageUrl(previewUrl)}
                  className="relative shrink-0 rounded-xl overflow-hidden border border-slate-300"
                  title="Phóng to ảnh"
                >
                  <img src={previewUrl} alt="Ảnh mặt cân" className="h-[50px] w-[50px] object-cover" />
                  <span className="absolute inset-0 bg-black/25 flex items-center justify-center text-white">
                    <ZoomIn className="h-4 w-4" />
                  </span>
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[54px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-50 px-6 py-3 text-base font-black text-white shadow-md transition"
          >
            <CheckCircle2 className="h-5 w-5" />
            {submitting ? 'Đang gửi báo cáo...' : 'Gửi báo cáo thức ăn thừa'}
          </button>
        </form>

        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-black text-slate-800">
              Đã gửi hôm nay ({myTodayRecords.length} lượt)
            </h2>
            <span className="text-[11px] text-slate-500">Tự lưu Drive &amp; Telegram</span>
          </div>

          <div className="divide-y divide-slate-100">
            {myTodayRecords.map((item) => (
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
                      {Number(item.weight_kg || 0)} kg
                    </span>
                    <span className="text-xs font-black text-slate-900">
                      {getFloorShortLabel(item.floor_code)} · {getCategoryLabel(item.leftover_category)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <strong>{item.reported_by}</strong> ·{' '}
                    {item.created_at
                      ? new Date(item.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                      : ''}
                    {item.status === 'REVIEWED' && (
                      <span className="ml-1.5 text-emerald-700 font-bold">· Đã xác nhận</span>
                    )}
                  </div>
                  {item.notes && <div className="text-[11px] text-slate-700 break-words">{item.notes}</div>}
                </div>
              </div>
            ))}

            {myTodayRecords.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">
                Hôm nay chưa có lượt báo cáo nào được gửi.
              </div>
            )}
          </div>
        </section>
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
              className="absolute -top-10 right-0 p-2 rounded-full bg-white/20 text-white"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={zoomImageUrl} alt="Phóng to" className="w-full max-h-[80dvh] object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
}
