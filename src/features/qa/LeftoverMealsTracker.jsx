import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Search,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Download,
  Smartphone,
  FileImage,
  X,
  Clock,
  Calendar,
  ScanEye,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { isAdminRole, normalizeRole, ROLES } from '../../lib/roles';

const todayIso = () => new Date().toISOString().slice(0, 10);
const daysAgoIso = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};
const roundToTenth = (num) => Math.round((Number(num) || 0) * 10) / 10;

const SESSION_LABELS = {
  MORNING_MAIN: 'Sáng',
  LUNCH_MAIN: 'Trưa',
  DINNER_MAIN: 'Tối / Chiều',
  SNACK_SUB: 'Phụ',
};

const FLOOR_LABELS = {
  FLOOR_2: 'Tầng 2 (Căng tin)',
  FLOOR_4: 'Tầng 4 (Căng tin)',
  ALL_FLOORS: 'Gộp Tầng 2 + Tầng 4',
  FLOOR_4_VEG: 'Tầng 4 – Tổ Chay',
  FLOOR_2_VEG: 'Tầng 2 – Quầy Chay',
  WARD_3_TOP: '03 khoa nhiều suất nhất',
  WARD_OTHER: 'Khoa nội trú / Bếp B1',
};

const CATEGORY_LABELS = {
  RICE: 'Cơm trắng dư',
  SAVORY_DISH: 'Món mặn dư',
  SOUP_BROTH: 'Canh / Nước dùng dư',
  UNSOLD_PORTION: 'Không bán hết / Nấu dư',
  CUSTOMER_RETURN: 'Khách / BN ăn thừa',
};

const inferStreamFromRow = (item) => {
  const noteStr = String(item?.notes || '');
  if (noteStr.includes('Loại 2') || String(item?.floor_code || '').includes('VEG')) {
    return 'TYPE_2_VEGETARIAN';
  }
  if (noteStr.includes('Loại 3') || String(item?.floor_code || '').startsWith('WARD')) {
    return 'TYPE_3_THERAPEUTIC';
  }
  return 'TYPE_1_CANTEEN';
};

const STREAM_LABELS = {
  TYPE_1_CANTEEN: 'Loại 1: Căng tin T2/T4',
  TYPE_2_VEGETARIAN: 'Loại 2: Đồ chay T4',
  TYPE_3_THERAPEUTIC: 'Loại 3: Bệnh lý',
};

const extractStoragePath = (urlStr) => {
  if (!urlStr) return '';
  try {
    const m = String(urlStr).match(/\/qa_evidences\/([^?]+)/);
    return m?.[1] ? decodeURIComponent(m[1]) : '';
  } catch {
    return '';
  }
};

function fileToRawBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh thành base64.'));
    reader.readAsDataURL(file);
  });
}

async function parseInvokeError(error) {
  let errMsg = error?.message || 'Lỗi gọi Edge Function gemini-analyze';
  try {
    if (error?.context && typeof error.context.clone === 'function') {
      const errBody = await error.context.clone().json();
      if (errBody?.error) errMsg = errBody.error;
    } else if (error?.context && typeof error.context.json === 'function') {
      const errBody = await error.context.json();
      if (errBody?.error) errMsg = errBody.error;
    }
  } catch {
    // Giữ nguyên thông báo lỗi mặc định
  }
  return errMsg;
}

export default function LeftoverMealsTracker() {
  const { role } = useAuth();
  const userRole = normalizeRole(role);
  const canReview =
    isAdminRole(role) || userRole === ROLES.MANAGER || userRole === ROLES.QA || userRole === ROLES.FINANCE;

  const [fromDate, setFromDate] = useState(() => daysAgoIso(6));
  const [toDate, setToDate] = useState(() => todayIso());
  const [streamFilter, setStreamFilter] = useState('ALL');
  const [sessionFilter, setSessionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [zoomImageUrl, setZoomImageUrl] = useState('');

  // STATE VISION OCR CÂN THỨC ĂN THỪA
  const [visionImageFile, setVisionImageFile] = useState(null);
  const [claimedWeightKg, setClaimedWeightKg] = useState('');
  const [analyzingVision, setAnalyzingVision] = useState(false);
  const [visionResult, setVisionResult] = useState(null);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_leftover_meals')
        .select('*')
        .gte('report_date', fromDate)
        .lte('report_date', toDate)
        .order('report_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu thức ăn thừa: ' + (err?.message || 'Không xác định'));
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleAnalyzeLeftoverVision = async (e) => {
    e.preventDefault();
    const numericWeight = Number.parseFloat(claimedWeightKg);
    if (!visionImageFile) {
      return toast.warning('Vui lòng chọn ảnh mặt cân thức ăn thừa.');
    }
    if (!Number.isFinite(numericWeight) || numericWeight < 0) {
      return toast.warning('Vui lòng nhập khối lượng khai báo (kg) hợp lệ.');
    }

    setAnalyzingVision(true);
    setVisionResult(null);
    try {
      const base64ImageString = await fileToRawBase64(visionImageFile);
      const { data, error } = await supabase.functions.invoke('gemini-analyze', {
        body: {
          action: 'ANALYZE_LEFTOVER_VISION',
          image_base64: base64ImageString,
          claimed_weight_kg: numericWeight,
          file_type: visionImageFile.type || 'image/jpeg',
        },
      });

      if (error) {
        throw new Error(await parseInvokeError(error));
      }
      if (data && data.success === false) {
        throw new Error(data.error || 'AI Vision phân tích không thành công.');
      }

      setVisionResult(data);
      toast.success('Đã phân tích ảnh cân thức ăn thừa bằng AI Vision!');
    } catch (err) {
      toast.error('Lỗi phân tích Vision OCR: ' + (err?.message || 'Không xác định'));
      setVisionResult({ error: err?.message || 'Không xác định' });
    } finally {
      setAnalyzingVision(false);
    }
  };

  const filteredRecords = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    return records.filter((item) => {
      if (streamFilter !== 'ALL' && inferStreamFromRow(item) !== streamFilter) return false;
      if (sessionFilter !== 'ALL' && item.meal_session !== sessionFilter) return false;
      if (statusFilter !== 'ALL' && (item.status || 'SUBMITTED') !== statusFilter) return false;
      if (!kw) return true;
      return (
        String(item.reported_by || '').toLowerCase().includes(kw) ||
        String(item.notes || '').toLowerCase().includes(kw) ||
        String(item.floor_code || '').toLowerCase().includes(kw)
      );
    });
  }, [records, streamFilter, sessionFilter, statusFilter, searchTerm]);

  const kpis = useMemo(() => {
    const res = {
      totalKg: 0,
      canteenKg: 0,
      veganKg: 0,
      therapeuticKg: 0,
      pendingCount: 0,
    };
    filteredRecords.forEach((r) => {
      const w = Number(r.weight_kg) || 0;
      const st = inferStreamFromRow(r);
      res.totalKg = roundToTenth(res.totalKg + w);
      if (st === 'TYPE_1_CANTEEN') res.canteenKg = roundToTenth(res.canteenKg + w);
      if (st === 'TYPE_2_VEGETARIAN') res.veganKg = roundToTenth(res.veganKg + w);
      if (st === 'TYPE_3_THERAPEUTIC') res.therapeuticKg = roundToTenth(res.therapeuticKg + w);
      if (r.status !== 'REVIEWED') res.pendingCount += 1;
    });
    return res;
  }, [filteredRecords]);

  const handleMarkReviewed = async (item) => {
    if (!canReview || busyId) return;
    setBusyId(item.id);
    try {
      const { error } = await supabase
        .from('hnm_leftover_meals')
        .update({ status: 'REVIEWED' })
        .eq('id', item.id);
      if (error) throw error;
      toast.success('Đã xác nhận đối soát phiếu cân!');
      await fetchRecords();
    } catch (err) {
      toast.error('Lỗi xác nhận: ' + (err?.message || 'Không xác định'));
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (item) => {
    if (!canReview || busyId) return;
    if (
      !window.confirm(
        `Xóa phiếu cân ${Number(item.weight_kg || 0).toFixed(1)} kg của ${item.reported_by} và xóa ảnh minh chứng trên máy chủ?`
      )
    ) {
      return;
    }

    setBusyId(item.id);
    try {
      const paths = [];
      const mainPath = extractStoragePath(item.evidence_url);
      if (mainPath) paths.push(mainPath);
      const extraMatch = String(item.notes || '').match(/\[ẢNH_PHỤ:\s*([^\]]+)\]/);
      if (extraMatch?.[1]) {
        extraMatch[1].split(' | ').forEach((u) => {
          const p = extractStoragePath(u.trim());
          if (p) paths.push(p);
        });
      }
      if (paths.length > 0) {
        await supabase.storage.from('qa_evidences').remove(paths);
      }

      const { error } = await supabase.from('hnm_leftover_meals').delete().eq('id', item.id);
      if (error) throw error;
      toast.success('Đã xóa phiếu & ảnh minh chứng.');
      await fetchRecords();
    } catch (err) {
      toast.error('Lỗi xóa phiếu: ' + (err?.message || 'Không xác định'));
    } finally {
      setBusyId('');
    }
  };

  const handleExportExcel = async () => {
    if (filteredRecords.length === 0) {
      return toast.warning('Không có dữ liệu để xuất Excel.');
    }
    try {
      const XLSX = await import('xlsx');
      const rows = filteredRecords.map((item, idx) => ({
        STT: idx + 1,
        'Ngày báo cáo': item.report_date,
        'Giờ gửi': item.created_at ? new Date(item.created_at).toLocaleTimeString('vi-VN') : '',
        'Nhóm luồng': STREAM_LABELS[inferStreamFromRow(item)],
        'Khu vực / Tầng': FLOOR_LABELS[item.floor_code] || item.floor_code,
        'Khung bữa': SESSION_LABELS[item.meal_session] || item.meal_session,
        'Phân loại': CATEGORY_LABELS[item.leftover_category] || item.leftover_category,
        'Khối lượng thực dư (kg)': Number(item.weight_kg || 0),
        'Người báo cáo': item.reported_by || '',
        'Trạng thái': item.status === 'REVIEWED' ? 'Đã xác nhận' : 'Chờ xác nhận',
        'Chi tiết / Ghi chú': String(item.notes || '').replace(/\s*\[ẢNH_PHỤ:[^\]]+\]/g, ''),
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'ThucAnThua');
      XLSX.writeFile(wb, `Doi_Soat_Thuc_An_Thua_${fromDate}_den_${toDate}.xlsx`);
      toast.success('Đã xuất file Excel đối soát!');
    } catch (err) {
      toast.error('Lỗi xuất Excel: ' + (err?.message || 'Không xác định'));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans space-y-6">
      {/* HEADER */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <Scale className="w-7 h-7 text-amber-600" /> Quản trị &amp; Đối soát Cơm – Thức ăn thừa
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tổng hợp 3 luồng (Căng tin T2/T4 · Tổ Chay T4 · Bệnh lý), kiểm tra ảnh mặt cân, Vision OCR &amp; xuất sổ Kế toán
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/leftover-mobile"
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-sm font-black inline-flex items-center gap-2 shadow-sm transition"
          >
            <Smartphone className="w-4 h-4" /> Mở màn Mobile cân nhanh
          </Link>
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold inline-flex items-center gap-2 shadow-sm transition"
          >
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
          <button
            type="button"
            onClick={fetchRecords}
            disabled={loading}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-sm font-bold inline-flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      {/* PANEL VISION OCR CÂN THỨC ĂN THỪA */}
      <div className="bg-white rounded-2xl border border-purple-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-slate-800 flex items-center gap-2">
              <ScanEye className="w-5 h-5 text-purple-600" /> Vision OCR Đối soát Ảnh Cân Thức Ăn Thừa
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gửi ảnh mặt cân (`ANALYZE_LEFTOVER_VISION`) kèm khối lượng khai báo (kg) tới Edge Function `gemini-analyze`
            </p>
          </div>
          {visionResult && (
            <button
              type="button"
              onClick={() => setVisionResult(null)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg bg-slate-100"
            >
              Xóa kết quả
            </button>
          )}
        </div>

        <form onSubmit={handleAnalyzeLeftoverVision} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-slate-700 mb-1">Ảnh mặt cân thức ăn thừa *</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setVisionImageFile(e.target.files?.[0] || null)}
              className="w-full text-xs border border-slate-300 rounded-xl px-3 py-2 bg-slate-50"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-slate-700 mb-1">Khối lượng khai báo (kg) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={claimedWeightKg}
              onChange={(e) => setClaimedWeightKg(e.target.value)}
              placeholder="Ví dụ: 12.5"
              className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={analyzingVision}
              className="w-full px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              {analyzingVision ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Đang đọc ảnh cân...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Phân tích Vision OCR
                </>
              )}
            </button>
          </div>
        </form>

        {visionResult && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2 font-bold text-purple-800">
              <span>Kết quả phân tích Vision OCR:</span>
              {visionResult?.model && (
                <span className="text-[11px] font-semibold text-slate-500">
                  Model: {visionResult.model}
                </span>
              )}
            </div>
            {visionResult?.error ? (
              <div className="whitespace-pre-wrap leading-relaxed bg-white p-3 rounded-lg border border-rose-200 text-rose-700">
                {visionResult.error}
              </div>
            ) : (
              <div className="whitespace-pre-wrap leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
                {visionResult?.result || 'Không có nội dung phản hồi.'}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4 KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-slate-500">Tổng thức ăn thừa</p>
          <p className="text-3xl font-black text-slate-900 mt-1">{kpis.totalKg} kg</p>
          <p className="text-xs text-amber-700 font-semibold mt-1">
            {filteredRecords.length} lượt · {kpis.pendingCount} phiếu chờ duyệt
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-200 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-blue-700">Loại 1: Căng tin T2/T4</p>
          <p className="text-3xl font-black text-blue-700 mt-1">{kpis.canteenKg} kg</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-emerald-700">Loại 2: Đồ chay T4</p>
          <p className="text-3xl font-black text-emerald-700 mt-1">{kpis.veganKg} kg</p>
        </div>
        <div className="bg-white rounded-2xl border border-rose-200 p-4 shadow-sm">
          <p className="text-xs font-bold uppercase text-rose-700">Loại 3: Bệnh lý</p>
          <p className="text-3xl font-black text-rose-700 mt-1">{kpis.therapeuticKg} kg</p>
        </div>
      </div>

      {/* FILTER TOOLBAR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold">
          <Calendar className="w-4 h-4 text-slate-500" />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="bg-transparent outline-none"
          />
          <span className="text-slate-400">→</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="bg-transparent outline-none"
          />
        </div>

        <select
          value={streamFilter}
          onChange={(e) => setStreamFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white"
        >
          <option value="ALL">Tất cả 3 luồng</option>
          <option value="TYPE_1_CANTEEN">Loại 1: Căng tin T2/T4</option>
          <option value="TYPE_2_VEGETARIAN">Loại 2: Đồ chay T4</option>
          <option value="TYPE_3_THERAPEUTIC">Loại 3: Bệnh lý</option>
        </select>

        <select
          value={sessionFilter}
          onChange={(e) => setSessionFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white"
        >
          <option value="ALL">Tất cả 4 bữa</option>
          <option value="MORNING_MAIN">Sáng</option>
          <option value="LUNCH_MAIN">Trưa</option>
          <option value="DINNER_MAIN">Tối / Chiều</option>
          <option value="SNACK_SUB">Phụ</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="SUBMITTED">Chờ xác nhận</option>
          <option value="REVIEWED">Đã xác nhận</option>
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm người cân, tên món, khoa..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-white text-xs uppercase">
              <tr>
                <th className="p-3.5">Ảnh cân</th>
                <th className="p-3.5">Ngày / Giờ</th>
                <th className="p-3.5">Luồng &amp; Khu vực</th>
                <th className="p-3.5 text-center">Khung bữa</th>
                <th className="p-3.5 text-right">Thực dư</th>
                <th className="p-3.5">Người gửi &amp; Chi tiết món</th>
                <th className="p-3.5 text-center">Trạng thái</th>
                <th className="p-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-slate-500">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-slate-400 italic">
                    Không có phiếu cân thức ăn thừa nào trong khoảng thời gian này.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => {
                  const st = inferStreamFromRow(item);
                  const rawN = String(item.notes || '');
                  const extraMatch = rawN.match(/\[ẢNH_PHỤ:\s*([^\]]+)\]/);
                  const cleanNote = rawN.replace(/\s*\[ẢNH_PHỤ:[^\]]+\]/g, '').trim();
                  const extraPhotos = extraMatch
                    ? extraMatch[1]
                        .split(' | ')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    : [];

                  return (
                    <tr key={item.id} className="hover:bg-slate-50 align-top">
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          {item.evidence_url ? (
                            <button
                              type="button"
                              onClick={() => setZoomImageUrl(item.evidence_url)}
                              className="rounded-lg overflow-hidden border border-slate-200 hover:ring-2 hover:ring-amber-400 transition"
                            >
                              <img
                                src={item.evidence_url}
                                alt="Ảnh cân"
                                className="h-12 w-12 object-cover"
                              />
                            </button>
                          ) : (
                            <div className="h-12 w-12 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                              <FileImage className="w-5 h-5" />
                            </div>
                          )}
                          {extraPhotos.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setZoomImageUrl(extraPhotos[0])}
                              className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-[10px] font-bold text-indigo-800"
                            >
                              +{extraPhotos.length}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <div className="font-bold text-slate-800">{item.report_date}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {item.created_at
                            ? new Date(item.created_at).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '--:--'}
                        </div>
                      </td>

                      <td className="p-3">
                        <span className="inline-block rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-bold text-indigo-900 mb-1">
                          {STREAM_LABELS[st]}
                        </span>
                        <div className="font-semibold text-slate-800">
                          {FLOOR_LABELS[item.floor_code] || item.floor_code}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {CATEGORY_LABELS[item.leftover_category] || item.leftover_category}
                        </div>
                      </td>

                      <td className="p-3 text-center whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 font-bold">
                          {SESSION_LABELS[item.meal_session] || item.meal_session}
                        </span>
                      </td>

                      <td className="p-3 text-right whitespace-nowrap">
                        <span className="font-mono text-base font-black text-amber-800">
                          {Number(item.weight_kg || 0).toFixed(1)} kg
                        </span>
                      </td>

                      <td className="p-3 max-w-sm">
                        <div className="font-bold text-slate-800">{item.reported_by || '---'}</div>
                        <div className="text-slate-600 mt-0.5 whitespace-normal break-words leading-relaxed">
                          {cleanNote || '---'}
                        </div>
                      </td>

                      <td className="p-3 text-center whitespace-nowrap">
                        {item.status === 'REVIEWED' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 font-bold">
                            Chờ duyệt
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canReview && item.status !== 'REVIEWED' && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleMarkReviewed(item)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50"
                            >
                              Duyệt
                            </button>
                          )}
                          {canReview && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleDelete(item)}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              title="Xóa phiếu"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* LIGHTBOX PHÓNG TO ẢNH */}
      {zoomImageUrl && (
        <div
          onClick={() => setZoomImageUrl('')}
          className="fixed inset-0 z-[90] bg-black/85 flex items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative max-w-3xl w-full">
            <button
              type="button"
              onClick={() => setZoomImageUrl('')}
              className="absolute -top-10 right-0 p-2 rounded-full bg-white/20 text-white"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={zoomImageUrl}
              alt="Phóng to minh chứng cân"
              className="w-full max-h-[82vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}