import { sendTelegramMessage } from '../../lib/telegramNotifier.mjs';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Scale, Camera, CheckCircle2, RefreshCw, Trash2, Building2, Clock, UserCheck, FileImage,
  Send, ShieldCheck, ZoomIn, X, FolderOpen, Download, Calculator, AlertTriangle, TrendingDown
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

const FLOOR_OPTIONS = [
  { code: 'FLOOR_2', label: 'Tầng 2 (Căng tin / Quầy bán hàng)' },
  { code: 'FLOOR_4', label: 'Tầng 4 (Căng tin / Quầy bán hàng)' },
  { code: 'FLOOR_4_VEG', label: 'Tầng 4 – Tổ bán đồ chay' },
  { code: 'WARD_3_TOP', label: '03 khoa nội trú nhiều suất nhất (KDDLS)' },
];

const MEAL_SESSIONS = [
  { sessionCode: 'MORNING_MAIN', label: 'Sáng' },
  { sessionCode: 'LUNCH_MAIN', label: 'Trưa' },
  { sessionCode: 'DINNER_MAIN', label: 'Tối / Chiều' },
  { sessionCode: 'SNACK_SUB', label: 'Phụ' },
];

const LEFTOVER_CATEGORIES = [
  { code: 'UNSOLD_PORTION', label: 'Thực phẩm không bán hết / Chưa bán hết' },
  { code: 'CUSTOMER_RETURN', label: 'Thức ăn thừa của khách / Bệnh nhân' },
  { code: 'RICE', label: 'Cơm trắng dư' },
  { code: 'SAVORY_DISH', label: 'Món mặn dư' },
  { code: 'SOUP_BROTH', label: 'Canh / Nước dùng dư' },
];

const RECIPIENT_OPTIONS = [
  {
    code: 'ACCOUNTING_AND_ALL',
    label: 'Phòng Kế toán + BQLDA + Bếp B1 + QA',
    detail: 'Đồng bộ Kế toán, trình TQLĐ duyệt trước 17h30 & gửi KDDLS',
  },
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
];

// Đơn giá cost ước tính (đ/kg) để cảnh báo lãng phí ngay khi chưa chốt bảng giá Kế toán
export function estimateDishUnitCost(dishText = '') {
  const d = String(dishText || '').toLowerCase();
  if (d.includes('dẻ trâu') || d.includes('bò')) return 145000;
  if (d.includes('gà') || d.includes('nộm gà')) return 75000;
  if (d.includes('cá')) return 68000;
  if (d.includes('thịt') || d.includes('sườn') || d.includes('giò') || d.includes('ba chỉ')) return 85000;
  if (d.includes('đậu') || d.includes('lạc') || d.includes('nấm')) return 35000;
  if (d.includes('cải') || d.includes('bắp cải') || d.includes('su su') || d.includes('đỗ') || d.includes('rau') || d.includes('bí') || d.includes('chuối') || d.includes('cà')) return 18000;
  return 45000;
}

const DEFAULT_DRIVE_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbyXK0AUlfLmDz_AZTnq4F9mjJVJ2KNP2N-4bxHkMvMg9eyomXZh5jnZx_gR_-69DfeQ/exec';
const GOOGLE_DRIVE_WEBHOOK_URL =
  import.meta.env.VITE_GOOGLE_DRIVE_WEBHOOK_URL || DEFAULT_DRIVE_WEBHOOK_URL;

const todayIso = () => new Date().toISOString().slice(0, 10);
const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
const formatVnd = (n) => `${Math.round(Number(n) || 0).toLocaleString('vi-VN')} đ`;

export default function LeftoverMealsTracker({ defaultFloor = 'ALL' }) {
  const auth = useAuth?.() || {};
  const user = auth?.user || null;

  const [reportDate, setReportDate] = useState(() => todayIso());
  const [filterFloor, setFilterFloor] = useState(() => defaultFloor || 'ALL');
  const [filterStream, setFilterStream] = useState('ALL');
  const [filterReporter, setFilterReporter] = useState('ALL');
  const [customCostPerKg, setCustomCostPerKg] = useState('0'); // 0 = dùng đơn giá ước tính theo món

  // Thông báo 01/2026 - Nội dung 3: Tỷ lệ suất ăn chay (Kế toán)
  const [vegMealsSold, setVegMealsSold] = useState('');
  const [totalMealsSold, setTotalMealsSold] = useState('');

  // Form nhập/bổ sung nhanh trên desktop
  const [floorCode, setFloorCode] = useState(() => (defaultFloor === 'FLOOR_4' ? 'FLOOR_4' : 'FLOOR_2'));
  const [mealSession, setMealSession] = useState('LUNCH_MAIN');
  const [leftoverCategory, setLeftoverCategory] = useState('UNSOLD_PORTION');
  const [weightKg, setWeightKg] = useState('');
  const [tareKg, setTareKg] = useState('0');
  const [reportedBy, setReportedBy] = useState(() => user?.full_name || user?.name || 'Nguyễn Nụ');
  const [notes, setNotes] = useState('');
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [recipientCode, setRecipientCode] = useState('ACCOUNTING_AND_ALL');
  const fileInputRef = useRef(null);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [zoomImageUrl, setZoomImageUrl] = useState('');

  const detectStream = (item) => {
    const n = String(item?.notes || '');
    const fc = String(item?.floor_code || '');
    if (n.includes('Loại 2') || fc.includes('VEG')) return 'TYPE_2_VEGETARIAN';
    if (n.includes('Loại 3') || fc.startsWith('WARD')) return 'TYPE_3_THERAPEUTIC';
    return 'TYPE_1_CANTEEN';
  };

  const getStreamLabel = (code) => {
    if (code === 'TYPE_2_VEGETARIAN') return 'Loại 2: Đồ chay T4';
    if (code === 'TYPE_3_THERAPEUTIC') return 'Loại 3: Bệnh lý (3 khoa)';
    return 'Loại 1: Căng tin T2/T4';
  };

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      let q = supabase
        .from('hnm_leftover_meals')
        .select('*')
        .eq('report_date', reportDate)
        .order('created_at', { ascending: false });

      if (filterFloor !== 'ALL') {
        q = q.eq('floor_code', filterFloor);
      }

      const { data, error } = await q;
      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      toast.error('Không tải được danh sách: ' + (err?.message || 'Lỗi không xác định'));
    } finally {
      setLoading(false);
    }
  }, [reportDate, filterFloor]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const enrichedRecords = useMemo(() => {
    const flatOverride = Number(String(customCostPerKg || '0').replace(',', '.')) || 0;
    return records
      .filter((r) => {
        const st = detectStream(r);
        if (filterStream !== 'ALL' && st !== filterStream) return false;
        if (filterReporter !== 'ALL' && String(r.reported_by || '').trim() !== filterReporter) return false;
        return true;
      })
      .map((r) => {
        const kg = round1(r.weight_kg);
        const unitCost = flatOverride > 0 ? flatOverride : estimateDishUnitCost(r.notes);
        const costVnd = Math.round(kg * unitCost);
        return {
          ...r,
          streamCode: detectStream(r),
          streamLabel: getStreamLabel(detectStream(r)),
          kg,
          unitCost,
          costVnd,
        };
      });
  }, [records, filterStream, filterReporter, customCostPerKg]);

  const summaryStats = useMemo(() => {
    let totalKg = 0;
    let totalCost = 0;
    const byStream = {
      TYPE_1_CANTEEN: { kg: 0, cost: 0, count: 0 },
      TYPE_2_VEGETARIAN: { kg: 0, cost: 0, count: 0 },
      TYPE_3_THERAPEUTIC: { kg: 0, cost: 0, count: 0 },
    };
    const byDish = {};

    enrichedRecords.forEach((item) => {
      totalKg = round1(totalKg + item.kg);
      totalCost += item.costVnd;
      const st = item.streamCode;
      if (byStream[st]) {
        byStream[st].kg = round1(byStream[st].kg + item.kg);
        byStream[st].cost += item.costVnd;
        byStream[st].count += 1;
      }
      const cleanDish = String(item.notes || 'Món chưa ghi rõ').split('[LUỒNG:')[0].trim() || 'Món chưa ghi rõ';
      if (!byDish[cleanDish]) {
        byDish[cleanDish] = { dish: cleanDish, kg: 0, cost: 0, count: 0 };
      }
      byDish[cleanDish].kg = round1(byDish[cleanDish].kg + item.kg);
      byDish[cleanDish].cost += item.costVnd;
      byDish[cleanDish].count += 1;
    });

    const topWasteDishes = Object.values(byDish)
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 8);

    const vegNum = Number(vegMealsSold) || 0;
    const totNum = Number(totalMealsSold) || 0;
    const vegRatePct = totNum > 0 ? Math.round((vegNum / totNum) * 1000) / 10 : 0;

    return {
      totalKg,
      totalCost,
      count: enrichedRecords.length,
      byStream,
      topWasteDishes,
      vegRatePct,
    };
  }, [enrichedRecords, vegMealsSold, totalMealsSold]);

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    const gross = Number(String(weightKg || '').replace(',', '.'));
    const tare = Number(String(tareKg || '0').replace(',', '.'));
    const net = round1(Math.max(0, gross - (Number.isNaN(tare) ? 0 : tare)));
    if (Number.isNaN(gross) || net <= 0) {
      toast.warning('Vui lòng nhập số cân sau trừ bì lớn hơn 0 kg.');
      return;
    }
    if (!notes.trim()) {
      toast.warning('Vui lòng nhập tên món / ghi chú chi tiết.');
      return;
    }
    setSubmitting(true);
    try {
      let evidenceUrl = '';
      if (evidenceFile) {
        const safeName = `${Date.now()}_${evidenceFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const path = `leftover-meals/${reportDate}/${safeName}`;
        const { error: upErr } = await supabase.storage
          .from('qa_evidences')
          .upload(path, evidenceFile, { upsert: true });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('qa_evidences').getPublicUrl(path);
        evidenceUrl = pub?.publicUrl || '';
      }

      const payload = {
        report_date: reportDate,
        floor_code: floorCode,
        meal_session: 'DINNER_MAIN',
        leftover_category: leftoverCategory,
        weight_kg: net,
        reported_by: reportedBy.trim() || 'Nguyễn Nụ',
        notes: `${notes.trim()} [Khung bữa: ${MEAL_SESSIONS.find((m) => m.sessionCode === mealSession)?.label || mealSession} | Cân: ${gross}kg - Bì: ${tare || 0}kg]`,
        evidence_url: evidenceUrl,
        status: 'SUBMITTED',
      };

      const { error } = await supabase.from('hnm_leftover_meals').insert([payload]);
      if (error) throw error;

      toast.success('Đã ghi nhận phiếu thức ăn thừa!');
      setWeightKg('');
      setTareKg('0');
      setNotes('');
      setEvidenceFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchRecords();
    } catch (err) {
      toast.error('Lỗi lưu phiếu: ' + (err?.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const { error } = await supabase.from('hnm_leftover_meals').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa bản ghi.');
      await fetchRecords();
    } catch (err) {
      toast.error('Không xóa được: ' + (err?.message || 'Lỗi không xác định'));
    }
  };

  const handleExportCsvForAccounting = () => {
    const headers = [
      'STT',
      'Ngày',
      'Luồng báo cáo',
      'Khu vực',
      'Người gửi',
      'Tên món / Ghi chú',
      'Khối lượng thực dư (kg)',
      'Đơn giá cost ước tính (đ/kg)',
      'Cost dư ước tính (đ)',
      'Tỷ lệ ăn chay ngày (%)',
      'Ảnh minh chứng',
    ];
    const lines = [
      headers.map((h) => `"${h}"`).join(','),
      ...enrichedRecords.map((r, idx) =>
        [
          idx + 1,
          reportDate,
          r.streamLabel,
          r.floor_code,
          r.reported_by || '',
          String(r.notes || '').replace(/"/g, '""'),
          r.kg.toFixed(1),
          r.unitCost,
          r.costVnd,
          summaryStats.vegRatePct.toFixed(1),
          r.evidence_url || '',
        ]
          .map((v) => `"${String(v)}"`)
          .join(',')
      ),
      [
        '',
        reportDate,
        'TỔNG CỘNG',
        '',
        '',
        `Suất chay: ${vegMealsSold || 0} / Tổng suất: ${totalMealsSold || 0}`,
        summaryStats.totalKg.toFixed(1),
        '',
        summaryStats.totalCost,
        summaryStats.vegRatePct.toFixed(1),
        '',
      ]
        .map((v) => `"${String(v)}"`)
        .join(','),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BaoCao_Cost_ThucAnThua_HNM_${reportDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Đã xuất file báo cáo Cost & Thức ăn thừa!');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white rounded-2xl p-4 shadow-sm">
        <div>
          <h1 className="text-lg font-black tracking-tight">
            Quản Lý Thức Ăn Thừa, Cost Lãng Phí &amp; Tỷ Lệ Ăn Chay (TB 01/2026)
          </h1>
          <p className="text-xs text-slate-300">
            Cảnh báo thất thoát cost cho Bếp B1, Căng tin T2/T4, Tổ chay &amp; Tổ vận chuyển — Báo cáo TQLĐ trước 17h30
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="rounded-xl bg-slate-800 border border-slate-700 px-3 py-2 text-xs font-bold text-white"
          />
          <button
            type="button"
            onClick={fetchRecords}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-bold"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsvForAccounting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất báo cáo Cost (.CSV)</span>
          </button>
        </div>
      </div>

      {/* Bộ lọc & Tỷ lệ ăn chay theo Thông báo 01/2026 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="text-xs font-black text-slate-800 uppercase tracking-wide">
            Bộ lọc dữ liệu &amp; Đơn giá cost cảnh báo
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-600">Luồng dư thừa</span>
              <select
                value={filterStream}
                onChange={(e) => setFilterStream(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 font-bold text-slate-800"
              >
                <option value="ALL">Tất cả 3 luồng</option>
                <option value="TYPE_1_CANTEEN">Loại 1: Căng tin T2/T4</option>
                <option value="TYPE_2_VEGETARIAN">Loại 2: Đồ chay T4</option>
                <option value="TYPE_3_THERAPEUTIC">Loại 3: Bệnh lý</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-600">Khu vực / Khoa</span>
              <select
                value={filterFloor}
                onChange={(e) => setFilterFloor(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 font-bold text-slate-800"
              >
                <option value="ALL">Tất cả khu vực</option>
                {FLOOR_OPTIONS.map((f) => (
                  <option key={f.code} value={f.code}>{f.label}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-600">Đầu mối phụ trách</span>
              <select
                value={filterReporter}
                onChange={(e) => setFilterReporter(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 font-bold text-slate-800"
              >
                <option value="ALL">Tất cả nhân sự</option>
                <option value="Nguyễn Nụ">Nguyễn Nụ (CSKH)</option>
                <option value="Nguyễn Hằng">Nguyễn Hằng (QC/BL)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-bold text-slate-600">Đơn giá chung (đ/kg)</span>
              <input
                type="number"
                min="0"
                step="1000"
                value={customCostPerKg}
                onChange={(e) => setCustomCostPerKg(e.target.value)}
                placeholder="0 = Tự ước tính món"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 font-bold text-slate-800"
              />
            </label>
          </div>
          <p className="text-[11px] text-slate-500">
            Khi để <strong>0</strong>, hệ thống tự áp đơn giá cost ước tính theo nhóm thực phẩm (đạm cao cấp, thịt lợn, gia cầm, cá, rau củ) để cảnh báo thất thoát ngay; nhập số cụ thể (đ/kg) để ép đơn giá đồng nhất.
          </p>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
              <Calculator className="h-4 w-4 text-emerald-600" />
              Tỷ Lệ Ăn Chay Hằng Ngày (Kế toán – TB 01/2026)
            </span>
            <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-black text-emerald-800">
              {summaryStats.vegRatePct.toFixed(1)}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-slate-600">Số suất ăn chay bán</span>
              <input
                type="number"
                min="0"
                value={vegMealsSold}
                onChange={(e) => setVegMealsSold(e.target.value)}
                placeholder="VD: 85"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-600">Tổng số suất ăn bán</span>
              <input
                type="number"
                min="0"
                value={totalMealsSold}
                onChange={(e) => setTotalMealsSold(e.target.value)}
                placeholder="VD: 1200"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
              />
            </label>
          </div>
          <p className="text-[11px] text-slate-500">
            Công thức: (Số suất ăn chay bán ÷ Tổng số suất ăn bán) × 100, làm tròn 1 chữ số thập phân.
          </p>
        </div>
      </div>

      {/* 4 Thẻ KPI Cost & Lãng phí */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">TỔNG LƯỢNG DƯ THỪA</div>
          <div className="text-xl font-black text-slate-900 mt-1">{summaryStats.totalKg.toFixed(1)} kg</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{summaryStats.count} lượt ghi nhận</div>
        </div>

        <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold text-rose-800 flex items-center gap-1">
            <TrendingDown className="h-3.5 w-3.5" /> COST DƯ ƯỚC TÍNH (LÃNG PHÍ)
          </div>
          <div className="text-xl font-black text-rose-900 mt-1">{formatVnd(summaryStats.totalCost)}</div>
          <div className="text-[11px] text-rose-700 mt-0.5">Cần cảnh báo Bếp B1 &amp; các tổ</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">LOẠI 1 (CĂNG TIN T2/T4)</div>
          <div className="text-lg font-black text-slate-900 mt-1">
            {summaryStats.byStream.TYPE_1_CANTEEN.kg.toFixed(1)} kg
          </div>
          <div className="text-[11px] font-bold text-amber-800 mt-0.5">
            Cost: {formatVnd(summaryStats.byStream.TYPE_1_CANTEEN.cost)}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500">LOẠI 2 (CHAY T4) &amp; LOẠI 3 (BỆNH LÝ)</div>
          <div className="text-lg font-black text-slate-900 mt-1">
            {(summaryStats.byStream.TYPE_2_VEGETARIAN.kg + summaryStats.byStream.TYPE_3_THERAPEUTIC.kg).toFixed(1)} kg
          </div>
          <div className="text-[11px] font-bold text-indigo-800 mt-0.5">
            Cost: {formatVnd(summaryStats.byStream.TYPE_2_VEGETARIAN.cost + summaryStats.byStream.TYPE_3_THERAPEUTIC.cost)}
          </div>
        </div>
      </div>

      {/* Bảng cảnh báo Top món gây lãng phí cost cao nhất để báo Bếp */}
      {summaryStats.topWasteDishes.length > 0 && (
        <div className="bg-white rounded-2xl border border-amber-200 p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Cảnh Báo Món Gây Cost Dư Cao Nhất (Đề Xuất Điều Chỉnh Định Mức Nấu Cho Bếp)
            </h2>
            <span className="text-[11px] text-slate-500">Sắp xếp theo giá trị cost ước tính</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {summaryStats.topWasteDishes.slice(0, 4).map((d, i) => (
              <div key={d.dish} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-slate-900 truncate">
                    #{i + 1} · {d.dish}
                  </span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900 shrink-0">
                    {d.kg.toFixed(1)} kg
                  </span>
                </div>
                <div className="text-xs font-black text-rose-800">Cost dư: {formatVnd(d.cost)}</div>
                <div className="text-[11px] text-slate-600">
                  {d.count} lượt dư · Nên chia nhỏ mẻ nấu / bán theo suất
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bảng chi tiết các lượt cân & cost */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-black text-slate-800">
            Danh sách chi tiết &amp; Cost lãng phí ({enrichedRecords.length} dòng)
          </span>
          <span className="text-[11px] text-slate-500">Ngày {reportDate.split('-').reverse().join('/')}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="py-2.5 px-3 font-bold">STT</th>
                <th className="py-2.5 px-3 font-bold">Luồng / Khu vực</th>
                <th className="py-2.5 px-3 font-bold">Tên món &amp; Ghi chú</th>
                <th className="py-2.5 px-3 font-bold text-right">Thực dư (kg)</th>
                <th className="py-2.5 px-3 font-bold text-right">Đơn giá (đ/kg)</th>
                <th className="py-2.5 px-3 font-bold text-right">Cost dư (đ)</th>
                <th className="py-2.5 px-3 font-bold">Người gửi</th>
                <th className="py-2.5 px-3 font-bold text-center">Ảnh cân</th>
                <th className="py-2.5 px-3 font-bold text-center">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enrichedRecords.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-bold text-slate-600">{idx + 1}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-indigo-900">{item.streamLabel}</div>
                    <div className="text-[11px] text-slate-500">{item.floor_code}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-800 max-w-xs break-words">{item.notes}</td>
                  <td className="py-2.5 px-3 text-right font-black text-slate-900">{item.kg.toFixed(1)}</td>
                  <td className="py-2.5 px-3 text-right text-slate-700">{item.unitCost.toLocaleString('vi-VN')}</td>
                  <td className="py-2.5 px-3 text-right font-black text-rose-800">{formatVnd(item.costVnd)}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">{item.reported_by}</td>
                  <td className="py-2.5 px-3 text-center">
                    {item.evidence_url ? (
                      <button
                        type="button"
                        onClick={() => setZoomImageUrl(item.evidence_url)}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-50 border border-sky-200 px-2 py-1 text-[11px] font-bold text-sky-900"
                      >
                        <ZoomIn className="h-3.5 w-3.5" />
                        <span>Xem</span>
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                      title="Xóa bản ghi"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {enrichedRecords.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    Chưa có dữ liệu thức ăn thừa cho bộ lọc hiện tại.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {zoomImageUrl && (
        <div
          onClick={() => setZoomImageUrl('')}
          className="fixed inset-0 z-[90] bg-black/85 flex items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative max-w-2xl w-full">
            <button
              type="button"
              onClick={() => setZoomImageUrl('')}
              className="absolute -top-10 right-0 p-2 rounded-full bg-white/20 text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={zoomImageUrl} alt="Ảnh mặt cân" className="w-full max-h-[82vh] object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
}
