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
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { createKioskDb, hasKioskToken } from '../../lib/kioskDb';
import { useAuth } from '../../contexts/AuthContext';
import { isAdminRole, normalizeRole, ROLES } from '../../lib/roles';
import { confirmAction } from '../../components/ui/ConfirmDialog';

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
  if (
    noteStr.includes('Loại 2') ||
    noteStr.includes('[LUỒNG: Loại 2') ||
    String(item?.floor_code || '').includes('VEG')
  ) {
    return 'TYPE_2_VEGETARIAN';
  }
  if (
    noteStr.includes('Loại 3') ||
    noteStr.includes('[LUỒNG: Loại 3') ||
    String(item?.floor_code || '').startsWith('WARD')
  ) {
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

const getReviewerDisplay = (item) => {
  const name =
    item?.reviewed_by ||
    item?.approved_by ||
    item?.verified_by ||
    item?.approver_name ||
    '';
  const roleTag = item?.approver_role
    ? ` (${item.approver_role === 'KE_TOAN' ? 'Kế toán' : item.approver_role})`
    : '';
  return name ? `${name}${roleTag}` : '';
};

export default function LeftoverMealsTracker({ kioskSession = null }) {
  const { role } = useAuth();
  const userRole = normalizeRole(role);
  const isKioskApprover =
    kioskSession?.allowed_module === 'LEFTOVER_APPROVAL' && Boolean(kioskSession?.session_token);

  // Chỉ Admin, Quản lý (TQL), Kế toán hoặc người mở khóa trạm PIN Đối soát mới được xem & duyệt
  const canDelete = isAdminRole(role) || userRole === ROLES.MANAGER;
  const canViewAndApprove = canDelete || userRole === ROLES.FINANCE || isKioskApprover;
  const canApprove = canViewAndApprove;

  if (!canViewAndApprove) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-rose-200 p-6 text-center space-y-3 shadow-sm">
          <Lock className="w-10 h-10 text-rose-600 mx-auto" />
          <h2 className="text-base font-black text-slate-900">
            Khu vực dành riêng cho Kế toán &amp; Quản lý
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Nhân viên trạm cân vui lòng thao tác nhập liệu và chụp ảnh mặt cân tại màn hình Trạm Di Động.
          </p>
          <Link
            to="/kiosk"
            className="max-md:min-h-11 inline-flex items-center justify-center w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black"
          >
            Quay về Trạm Di Động (/kiosk)
          </Link>
        </div>
      </div>
    );
  }

  return (
    <LeftoverMealsTrackerContent
      kioskSession={kioskSession}
      userRole={userRole}
      canDelete={canDelete}
      canApprove={canApprove}
    />
  );
}

function LeftoverMealsTrackerContent({ kioskSession, userRole, canDelete, canApprove }) {
  const db = useMemo(
    () => createKioskDb(kioskSession),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kioskSession?.station_code, kioskSession?.session_token]
  );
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

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await db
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
  }, [fromDate, toDate, db]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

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
        String(item.floor_code || '').toLowerCase().includes(kw) ||
        String(getReviewerDisplay(item)).toLowerCase().includes(kw)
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

  const [approveModalItem, setApproveModalItem] = useState(null);
  const [approverRole, setApproverRole] = useState(() =>
    userRole === ROLES.MANAGER ? 'TQL' : 'KE_TOAN'
  );
  const [approverName, setApproverName] = useState(() => kioskSession?.actor_name || '');
  const [approverPin, setApproverPin] = useState('');
  const [approvingPin, setApprovingPin] = useState(false);

  const openApprovePinModal = (item) => {
    if (!canApprove) {
      toast.warning('Chỉ Kế toán hoặc TQL mới có quyền duyệt đối soát phiếu cân.');
      return;
    }
    setApproveModalItem(item);
    setApproverPin('');
    if (kioskSession?.actor_name && !approverName) {
      setApproverName(kioskSession.actor_name);
    }
  };

  const handleConfirmApproveWithPin = async (e) => {
    e.preventDefault();
    if (!approveModalItem || approvingPin) return;
    if (!approverName.trim()) {
      toast.warning('Vui lòng nhập họ tên người duyệt (Kế toán hoặc TQL).');
      return;
    }
    if (approverPin.trim().length < 4) {
      toast.warning('Vui lòng nhập đủ mã PIN duyệt.');
      return;
    }

    setApprovingPin(true);
    try {
      // Trạm kiosk (anon): bắt buộc đi qua RPC có session token. Người dùng đăng nhập: RPC gốc.
      const approveArgs = {
        p_record_id: approveModalItem.id,
        p_approver_role: approverRole,
        p_approver_name: approverName.trim(),
        p_pin: approverPin.trim(),
      };
      const { data, error } = hasKioskToken(kioskSession)
        ? await supabase.rpc('fn_kiosk_approve_leftover_meal', {
            p_station_code: kioskSession.station_code,
            p_session_token: kioskSession.session_token,
            ...approveArgs,
          })
        : await supabase.rpc('fn_approve_leftover_meal_with_pin', approveArgs);
      if (error) throw error;
      if (!data?.success) {
        toast.error(data?.error || 'Mã PIN không chính xác!');
        setApproverPin('');
        return;
      }

      toast.success(
        `Đã duyệt đối soát bởi ${approverName.trim()} (${approverRole === 'KE_TOAN' ? 'Kế toán' : 'TQL'})!`
      );
      setApproveModalItem(null);
      setApproverPin('');
      await fetchRecords();
    } catch (err) {
      toast.error('Lỗi xác thực duyệt: ' + (err?.message || 'Không xác định'));
    } finally {
      setApprovingPin(false);
    }
  };

  const handleDelete = async (item) => {
    if (!canDelete || busyId) return;
    if (
      !(await confirmAction(
        `Xóa phiếu cân ${Number(item.weight_kg || 0).toFixed(1)} kg của ${item.reported_by} và xóa ảnh minh chứng trên máy chủ?`
      ))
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
        'Người duyệt': getReviewerDisplay(item),
        'Chi tiết / Ghi chú': String(item.notes || '').replace(/\s*\[ẢNH_PHỤ:[^\]]+\]/g, ''),
      }));

      const streamSummaryMap = new Map();
      filteredRecords.forEach((item) => {
        const st = inferStreamFromRow(item);
        const label = STREAM_LABELS[st] || st;
        const w = Number(item.weight_kg || 0);
        const curr = streamSummaryMap.get(label) || {
          'Nhóm luồng': label,
          'Số phiếu': 0,
          'Đã duyệt': 0,
          'Chờ duyệt': 0,
          'Tổng khối lượng (kg)': 0,
        };
        curr['Số phiếu'] += 1;
        if (item.status === 'REVIEWED') {
          curr['Đã duyệt'] += 1;
        } else {
          curr['Chờ duyệt'] += 1;
        }
        curr['Tổng khối lượng (kg)'] = roundToTenth(curr['Tổng khối lượng (kg)'] + w);
        streamSummaryMap.set(label, curr);
      });

      const wb = XLSX.utils.book_new();
      const wsDetail = XLSX.utils.json_to_sheet(rows);
      const wsSummary = XLSX.utils.json_to_sheet(Array.from(streamSummaryMap.values()));
      XLSX.utils.book_append_sheet(wb, wsSummary, 'TongHop_TheoLuong');
      XLSX.utils.book_append_sheet(wb, wsDetail, 'ThucAnThua');
      XLSX.writeFile(wb, `Doi_Soat_Thuc_An_Thua_${fromDate}_den_${toDate}.xlsx`);
      toast.success('Đã xuất file Excel đối soát (gồm Tổng hợp theo luồng & Chi tiết)!');
    } catch (err) {
      toast.error('Lỗi xuất Excel: ' + (err?.message || 'Không xác định'));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-3 sm:p-4 md:p-6 font-sans space-y-4 md:space-y-6">
      {/* HEADER */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 md:gap-4 bg-white p-4 md:p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-800 flex items-center gap-2">
            <Scale className="w-6 h-6 sm:w-7 sm:h-7 text-amber-600 shrink-0" />
            <span>Quản trị &amp; Đối soát Cơm – Thức ăn thừa</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Tổng hợp 3 luồng (Căng tin T2/T4 · Tổ Chay T4 · Bệnh lý), kiểm tra ảnh mặt cân &amp; xuất sổ Kế toán
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/leftover-mobile"
            className="max-md:min-h-11 px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs sm:text-sm font-black inline-flex items-center gap-1.5 shadow-sm transition"
          >
            <Smartphone className="w-4 h-4" /> Mở màn Mobile cân nhanh
          </Link>
          <button
            type="button"
            onClick={handleExportExcel}
            className="max-md:min-h-11 hidden sm:inline-flex px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold items-center gap-2 shadow-sm transition"
          >
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
          <button
            type="button"
            onClick={fetchRecords}
            disabled={loading}
            className="max-md:min-h-11 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      {/* 4 KPI CARDS */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 md:p-4 shadow-sm">
          <p className="text-xs md:text-xs font-bold uppercase text-slate-500">Tổng thức ăn thừa</p>
          <p className="text-2xl md:text-3xl font-black text-slate-900 mt-1">{kpis.totalKg} kg</p>
          <p className="text-xs md:text-xs text-amber-700 font-semibold mt-1">
            {filteredRecords.length} lượt · {kpis.pendingCount} chờ duyệt
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-200 p-3.5 md:p-4 shadow-sm">
          <p className="text-xs md:text-xs font-bold uppercase text-blue-700">Loại 1: Căng tin T2/T4</p>
          <p className="text-2xl md:text-3xl font-black text-blue-700 mt-1">{kpis.canteenKg} kg</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200 p-3.5 md:p-4 shadow-sm">
          <p className="text-xs md:text-xs font-bold uppercase text-emerald-700">Loại 2: Đồ chay T4</p>
          <p className="text-2xl md:text-3xl font-black text-emerald-700 mt-1">{kpis.veganKg} kg</p>
        </div>
        <div className="bg-white rounded-2xl border border-rose-200 p-3.5 md:p-4 shadow-sm">
          <p className="text-xs md:text-xs font-bold uppercase text-rose-700">Loại 3: Bệnh lý</p>
          <p className="text-2xl md:text-3xl font-black text-rose-700 mt-1">{kpis.therapeuticKg} kg</p>
        </div>
      </div>

      {/* FILTER TOOLBAR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 md:p-4 shadow-sm flex flex-wrap items-center gap-2.5 md:gap-3">
        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold w-full sm:w-auto justify-between sm:justify-start">
          <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
          <input aria-label="Chọn ngày"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="bg-transparent outline-none"
          />
          <span className="text-slate-400">→</span>
          <input aria-label="Chọn ngày"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="bg-transparent outline-none"
          />
        </div>

        <select aria-label="Chọn giá trị lọc"
          value={streamFilter}
          onChange={(e) => setStreamFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white flex-1 sm:flex-none"
        >
          <option value="ALL">Tất cả 3 luồng</option>
          <option value="TYPE_1_CANTEEN">Loại 1: Căng tin T2/T4</option>
          <option value="TYPE_2_VEGETARIAN">Loại 2: Đồ chay T4</option>
          <option value="TYPE_3_THERAPEUTIC">Loại 3: Bệnh lý</option>
        </select>

        <select aria-label="Chọn giá trị lọc"
          value={sessionFilter}
          onChange={(e) => setSessionFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white flex-1 sm:flex-none"
        >
          <option value="ALL">Tất cả 4 bữa</option>
          <option value="MORNING_MAIN">Sáng</option>
          <option value="LUNCH_MAIN">Trưa</option>
          <option value="DINNER_MAIN">Tối / Chiều</option>
          <option value="SNACK_SUB">Phụ</option>
        </select>

        <select aria-label="Chọn giá trị lọc"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold bg-white w-full sm:w-auto"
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
            placeholder="Tìm người cân, tên món, khoa, người duyệt..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* MOBILE CARD VIEW */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            Đang tải dữ liệu...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400 italic">
            Không có phiếu cân thức ăn thừa nào trong khoảng thời gian này.
          </div>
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
            const reviewerLabel = getReviewerDisplay(item);

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {item.evidence_url ? (
                      <button
                        type="button"
                        onClick={() => setZoomImageUrl(item.evidence_url)}
                        className="relative rounded-xl overflow-hidden border border-slate-200 shrink-0"
                      >
                        <img
                          src={item.evidence_url}
                          alt="Ảnh cân"
                          className="h-14 w-14 object-cover"
                        />
                        {extraPhotos.length > 0 && (
                          <span className="absolute bottom-0.5 right-0.5 rounded bg-slate-900/80 px-1 text-xs font-bold text-white">
                            +{extraPhotos.length}
                          </span>
                        )}
                      </button>
                    ) : (
                      <div className="h-14 w-14 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                        <FileImage className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-base font-black text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                          {Number(item.weight_kg || 0).toFixed(1)} kg
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold">
                          {SESSION_LABELS[item.meal_session] || item.meal_session}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {item.report_date} ·{' '}
                        {item.created_at
                          ? new Date(item.created_at).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '--:--'}{' '}
                        · <strong>{item.reported_by || '---'}</strong>
                      </div>
                    </div>
                  </div>

                  {item.status === 'REVIEWED' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 text-xs font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 text-xs font-bold shrink-0">
                      Chờ duyệt
                    </span>
                  )}
                </div>

                <div className="text-xs space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="inline-block rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-xs font-bold text-indigo-900">
                      {STREAM_LABELS[st]}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {FLOOR_LABELS[item.floor_code] || item.floor_code}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed break-words">{cleanNote || '---'}</p>
                  {reviewerLabel && (
                    <p className="text-xs font-semibold text-emerald-800">
                      Đã duyệt bởi: {reviewerLabel}
                    </p>
                  )}
                </div>

                {canApprove && item.status !== 'REVIEWED' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => openApprovePinModal(item)}
                      className="max-md:min-h-11 w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5"
                    >
                      <Lock className="w-4 h-4" /> Kế toán / TQL nhập PIN duyệt
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* DESKTOP TABLE VIEW */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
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
                  const reviewerLabel = getReviewerDisplay(item);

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
                              className="max-md:min-h-11 px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800"
                            >
                              +{extraPhotos.length}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <div className="font-bold text-slate-800">{item.report_date}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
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
                        <span className="inline-block rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-xs font-bold text-indigo-900 mb-1">
                          {STREAM_LABELS[st]}
                        </span>
                        <div className="font-semibold text-slate-800">
                          {FLOOR_LABELS[item.floor_code] || item.floor_code}
                        </div>
                        <div className="text-xs text-slate-500">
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
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-1 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt
                            </span>
                            {reviewerLabel && (
                              <div className="text-xs font-semibold text-slate-600">
                                {reviewerLabel}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 font-bold">
                            Chờ duyệt
                          </span>
                        )}
                      </td>

                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {canApprove && item.status !== 'REVIEWED' && (
                            <button
                              type="button"
                              onClick={() => openApprovePinModal(item)}
                              className="max-md:min-h-11 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                            >
                              <Lock className="w-3 h-3" /> Duyệt (PIN)
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleDelete(item)}
                              className="max-md:min-h-11 max-md:min-w-11 p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                              title="Xóa phiếu (Chỉ Admin / Quản lý)"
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

      {/* MODAL XÁC THỰC PIN KẾ TOÁN / TQL DUYỆT PHIẾU CÂN */}
      {approveModalItem && (
        <div
          onClick={() => !approvingPin && setApproveModalItem(null)}
          className="fixed inset-0 z-[95] bg-slate-950/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white border-2 border-emerald-500 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h2 className="text-sm font-black text-slate-900">
                  Xác thực duyệt đối soát thức ăn thừa
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setApproveModalItem(null)}
                className="max-md:min-h-11 max-md:min-w-11 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-950 space-y-0.5">
              <div>
                Phiếu cân: <strong>{Number(approveModalItem.weight_kg || 0).toFixed(1)} kg</strong> ·{' '}
                {SESSION_LABELS[approveModalItem.meal_session] || approveModalItem.meal_session}
              </div>
              <div className="text-xs text-amber-800">
                Người gửi cân: <strong>{approveModalItem.reported_by || '---'}</strong> (
                {approveModalItem.report_date})
              </div>
            </div>

            <form onSubmit={handleConfirmApproveWithPin} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">1. Bộ phận duyệt *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setApproverRole('KE_TOAN')}
                    className={`max-md:min-h-11 py-2.5 rounded-xl font-black border text-xs transition ${
                      approverRole === 'KE_TOAN'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                    }`}
                  >
                    Kế toán
                  </button>
                  <button
                    type="button"
                    onClick={() => setApproverRole('TQL')}
                    className={`max-md:min-h-11 py-2.5 rounded-xl font-black border text-xs transition ${
                      approverRole === 'TQL'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                    }`}
                  >
                    Tổ Quản lý (TQL)
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  2. Họ tên người duyệt *
                </label>
                <input aria-label="2. Họ tên người duyệt"
                  type="text"
                  required
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  placeholder="Nhập họ tên Kế toán hoặc TQL..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  3. Mã PIN {approverRole === 'KE_TOAN' ? 'Kế toán' : 'TQL'} *
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={approverPin}
                  onChange={(e) => setApproverPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="min-h-[44px] w-full rounded-xl border-2 border-emerald-400 px-3 py-2 text-center text-xl tracking-[0.4em] font-mono font-black text-emerald-700"
                />
              </div>

              <button
                type="submit"
                disabled={approvingPin}
                className="max-md:min-h-11 min-h-[42px] w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs shadow-sm"
              >
                {approvingPin ? 'Đang kiểm tra PIN...' : 'Xác nhận duyệt phiếu cân'}
              </button>
            </form>
          </div>
        </div>
      )}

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
              className="max-md:min-h-11 max-md:min-w-11 absolute -top-10 right-0 p-2 rounded-full bg-white/20 text-white"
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