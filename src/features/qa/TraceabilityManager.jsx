import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  GitPullRequest,
  Package,
  ChefHat,
  ShieldCheck,
  Layers,
  Tag,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const resolveStep1MaterialLabel = (batchInfo, relatedBatches = []) => {
  const code = String(batchInfo?.batch_code || '').trim();
  const directCandidates = [
    batchInfo?.material_name,
    batchInfo?.ingredient_name,
    batchInfo?.item_name,
    batchInfo?.name,
  ]
    .map((v) => String(v || '').trim())
    .filter(Boolean);

  for (const cand of directCandidates) {
    if (!code || cand.toUpperCase() !== code.toUpperCase()) {
      return cand;
    }
  }

  const noteMatch = String(batchInfo?.notes || '').match(/NVL:\s*(.+)/i);
  if (noteMatch && noteMatch[1].trim()) {
    return noteMatch[1].trim();
  }

  const firstBatch = Array.isArray(relatedBatches) ? relatedBatches[0] : null;
  const prodName = String(
    firstBatch?.dish_name || firstBatch?.therapeutic_diet_code || ''
  ).trim();
  if (prodName) {
    return `${prodName} (theo mẻ)`;
  }

  return code ? `Chưa khai báo tên NVL (${code})` : 'Chưa khai báo tên NVL';
};

const getLotBadgeMeta = (lot) => {
  const code = String(lot?.batch_code || '').trim();
  const isFallback =
    lot?.lot_source_type === 'AUTO_FALLBACK' || /^LOT-/i.test(code);
  if (isFallback) {
    return {
      label: 'Lô dự phòng / Tạm',
      cls: 'bg-slate-100 text-slate-700 border-slate-300',
    };
  }
  return {
    label: 'Lô nguyên liệu thực tế',
    cls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  };
};

const getPatientStatusMeta = (statusRaw) => {
  const st = String(statusRaw || '').toUpperCase();
  if (st === 'DELIVERED') {
    return { label: 'Đã giao', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
  }
  if (st === 'PACKAGED') {
    return { label: 'Đã đóng khay', cls: 'bg-blue-100 text-blue-800 border-blue-200' };
  }
  if (st === 'PROCESSING' || st === 'PREPARING') {
    return { label: 'Đang chế biến', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
  }
  if (st === 'CANCELLED') {
    return { label: 'Đã hủy', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
  }
  return { label: statusRaw || 'Chờ xử lý', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
};

const formatDateVi = (val) => {
  if (!val) return 'N/A';
  const str = String(val);
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (isoDateOnly) {
    return `${isoDateOnly[3]}/${isoDateOnly[2]}/${isoDateOnly[1]}`;
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleString('vi-VN');
};

export default function TraceabilityManager() {
  const [batchCode, setBatchCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const [patientFilterDept, setPatientFilterDept] = useState('ALL');
  const [patientSearch, setPatientSearch] = useState('');

  const runTraceByCode = useCallback(async (rawCode) => {
    const clean = String(rawCode || '').trim();
    if (!clean) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setPatientFilterDept('ALL');
    setPatientSearch('');

    try {
      const { data, error: rpcError } = await supabase.rpc('trace_batch_origin', {
        p_batch_code: clean,
      });
      if (rpcError) throw rpcError;

      if (data?.error) throw new Error(data.error);

      if (!data?.batch_info) {
        throw new Error('Không tìm thấy dữ liệu lô hàng. Vui lòng kiểm tra lại mã lô.');
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qCode = params.get('batchCode');
      if (qCode && qCode.trim()) {
        setBatchCode(qCode.trim());
        runTraceByCode(qCode.trim());
      }
    } catch {
      // ignore URL parsing error
    }
  }, [runTraceByCode]);

  const handleSearch = async (e) => {
    e.preventDefault();
    await runTraceByCode(batchCode);
  };

  const relatedBatches = useMemo(
    () => (Array.isArray(result?.related_batches) ? result.related_batches : []),
    [result]
  );

  const siblingLots = useMemo(
    () => (Array.isArray(result?.sibling_lots) ? result.sibling_lots : []),
    [result]
  );

  const relatedPatients = useMemo(
    () => (Array.isArray(result?.related_patients) ? result.related_patients : []),
    [result]
  );

  const otherSiblingLots = useMemo(
    () =>
      siblingLots.filter(
        (l) => !l.is_current && l.batch_code !== result?.batch_info?.batch_code
      ),
    [siblingLots, result]
  );

  const departmentOptions = useMemo(() => {
    const set = new Set();
    relatedPatients.forEach((p) => {
      if (p?.department) set.add(p.department);
    });
    return Array.from(set);
  }, [relatedPatients]);

  const filteredPatients = useMemo(() => {
    const kw = patientSearch.trim().toLowerCase();
    return relatedPatients.filter((p) => {
      if (patientFilterDept !== 'ALL' && p?.department !== patientFilterDept) {
        return false;
      }
      if (!kw) return true;
      return (
        String(p?.patient_name || p?.staff_name || '').toLowerCase().includes(kw) ||
        String(p?.patient_pid || '').toLowerCase().includes(kw) ||
        String(p?.room_bed || '').toLowerCase().includes(kw) ||
        String(p?.diet_code || p?.dish_name || '').toLowerCase().includes(kw) ||
        String(p?.department || '').toLowerCase().includes(kw)
      );
    });
  }, [relatedPatients, patientFilterDept, patientSearch]);

  const totalFilteredMeals = useMemo(
    () => filteredPatients.reduce((sum, p) => sum + (Number(p?.quantity) || 0), 0),
    [filteredPatients]
  );

  const totalBatchMeals = useMemo(
    () => relatedPatients.reduce((sum, p) => sum + (Number(p?.quantity) || 0), 0),
    [relatedPatients]
  );

  const currentLotBadge = result?.batch_info ? getLotBadgeMeta(result.batch_info) : null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
              <GitPullRequest className="w-8 h-8 text-blue-600" /> Truy xuất Nguồn gốc 3 Bước
            </h1>
            <p className="text-slate-500 mt-2 text-sm max-w-2xl mx-auto">
              Nhập Mã Lô (VD: LOT-2026-001) để tìm ra Mẻ nấu và Bệnh nhân đã sử dụng nguyên liệu này.
              Đáp ứng tiêu chuẩn HACCP/ISO bếp ăn bệnh viện.
            </p>
          </div>

          {/* FORM TÌM KIẾM */}
          <form
            onSubmit={handleSearch}
            className="flex gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Nhập mã lô (VD: LOT-2026-11-001)..."
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg border-none outline-none text-lg font-mono focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !batchCode.trim()}
              className="px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
            >
              Truy xuất
            </button>
          </form>

          {/* HIỂN THỊ KẾT QUẢ */}
          {loading && (
            <LoadingState
              rows={3}
              variant="card"
              label="Đang truy vết dữ liệu..."
              className="mt-8"
            />
          )}

          {error && (
            <div className="mt-8">
              <ErrorState
                title="Lỗi truy xuất"
                message={error}
                onRetry={() => handleSearch({ preventDefault: () => {} })}
              />
            </div>
          )}

          {result && !loading && !error && result.batch_info && (
            <div className="mt-8 space-y-0">
              {/* BƯỚC 1: LÔ NGUYÊN LIỆU */}
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold border-2 border-blue-600 z-10">
                    1
                  </div>
                  <div className="w-0.5 h-full bg-blue-200 my-1"></div>
                </div>
                <div className="flex-1 bg-white rounded-xl border border-blue-200 shadow-sm p-5 mb-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Package size={64} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="font-bold text-blue-800 text-sm uppercase tracking-wider">
                      Bước 1: Tiếp nhận Lô hàng
                    </h3>
                    {currentLotBadge && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-bold ${currentLotBadge.cls}`}
                      >
                        {currentLotBadge.label}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-slate-500">Mã Lô</p>
                      <p className="font-mono font-bold text-base text-slate-800 break-all">
                        {result?.batch_info?.batch_code || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Nguyên liệu</p>
                      <p className="font-bold text-slate-800">
                        {resolveStep1MaterialLabel(result?.batch_info, relatedBatches)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Ngày nhập</p>
                      <p className="font-semibold text-sm">
                        {formatDateVi(result?.batch_info?.received_at)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Số lượng</p>
                      <p className="font-semibold text-emerald-600 text-sm">
                        {result?.batch_info?.qty || 0} {result?.batch_info?.unit || ''}
                      </p>
                    </div>
                  </div>

                  {otherSiblingLots.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-2">
                        <Layers className="w-3.5 h-3.5 text-indigo-600" />
                        Các lô khác gắn cùng mẻ chế biến ({otherSiblingLots.length} lô):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {otherSiblingLots.map((sib) => {
                          const sibBadge = getLotBadgeMeta(sib);
                          const sibCode = String(sib?.batch_code || '').trim();
                          const sibMat = String(sib?.material_name || '').trim();
                          const showMat =
                            sibMat && sibMat.toUpperCase() !== sibCode.toUpperCase();
                          const sibQty = Number(sib?.quantity_in);
                          const hasQty = Number.isFinite(sibQty) && sibQty > 0;
                          return (
                            <button
                              key={sib?.batch_id || sib?.batch_code}
                              type="button"
                              onClick={() => {
                                setBatchCode(sib.batch_code);
                                runTraceByCode(sib.batch_code);
                              }}
                              className="max-md:min-h-11 inline-flex items-center gap-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 px-2.5 py-1 text-xs text-left transition"
                            >
                              <Tag className="w-3 h-3 text-indigo-600 shrink-0" />
                              <span className="font-mono font-bold text-slate-800">
                                {sib.batch_code}
                              </span>
                              {showMat && (
                                <span className="text-slate-600">· {sibMat}</span>
                              )}
                              {hasQty && (
                                <span className="font-mono font-bold text-sky-800">
                                  ({sibQty} {sib?.unit || 'kg'})
                                </span>
                              )}
                              <span
                                className={`rounded border px-1.5 py-0.2 text-xs font-bold ${sibBadge.cls}`}
                              >
                                {sibBadge.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* BƯỚC 2: MẺ NẤU */}
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold border-2 border-amber-500 z-10">
                    2
                  </div>
                  <div className="w-0.5 h-full bg-amber-200 my-1"></div>
                </div>
                <div className="flex-1 bg-white rounded-xl border border-amber-200 shadow-sm p-5 mb-6">
                  <h3 className="font-bold text-amber-700 text-sm uppercase tracking-wider mb-3">
                    Bước 2: Sơ chế &amp; Chế biến
                  </h3>

                  {relatedBatches.length === 0 ? (
                    <div className="bg-slate-50 rounded-lg p-4 text-center">
                      <p className="text-sm text-slate-500">
                        Chưa ghi nhận mẻ nấu nào sử dụng nguyên liệu này (hoặc dữ liệu BOM chưa được nối).
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {relatedBatches.map((batch, idx) => {
                        const batchMealsCount =
                          batch?.total_meals ?? (totalBatchMeals > 0 ? totalBatchMeals : batch?.target_qty || 0);
                        const batchRowsCount =
                          batch?.order_rows_count ?? relatedPatients.length;
                        return (
                          <div
                            key={batch?.batch_id || batch?.production_batch_id || idx}
                            className="flex flex-wrap items-center justify-between gap-3 bg-amber-50 p-3.5 rounded-lg border border-amber-100"
                          >
                            <div className="flex items-center gap-3">
                              <ChefHat className="text-amber-600 shrink-0" size={20} />
                              <div>
                                <p className="font-bold text-slate-800">
                                  {batch?.dish_name || batch?.therapeutic_diet_code || 'N/A'}
                                </p>
                                <p className="text-xs text-slate-500 font-mono">
                                  Mẻ: {batch?.batch_id || batch?.production_batch_id || 'N/A'}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-black text-amber-900">
                                {batchMealsCount} suất
                              </p>
                              <p className="text-xs text-slate-600">
                                {batchRowsCount} dòng y lệnh ·{' '}
                                {batch?.batch_date
                                  ? new Date(batch.batch_date).toLocaleDateString('vi-VN')
                                  : 'N/A'}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* BƯỚC 3: BỆNH NHÂN */}
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold border-2 border-emerald-500 z-10">
                    3
                  </div>
                </div>
                <div className="flex-1 bg-white rounded-xl border border-emerald-200 shadow-sm p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="font-bold text-emerald-700 text-sm uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-4 h-4" /> Bước 3: Phân phát cho Bệnh nhân
                    </h3>
                    {relatedPatients.length > 0 && (
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                        Hiển thị: {filteredPatients.length}/{relatedPatients.length} dòng ·{' '}
                        {totalFilteredMeals} suất
                      </span>
                    )}
                  </div>

                  {relatedPatients.length === 0 ? (
                    <div className="bg-slate-50 rounded-lg p-4 text-center border border-slate-100">
                      <ShieldCheck size={32} className="mx-auto text-emerald-500 mb-2" />
                      <p className="text-sm font-bold text-slate-700">
                        Chưa ghi nhận bệnh nhân nào nhận suất ăn từ mẻ này
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        (Hoặc dữ liệu y lệnh chưa được nhập).
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <select aria-label="Chọn giá trị lọc"
                          value={patientFilterDept}
                          onChange={(e) => setPatientFilterDept(e.target.value)}
                          className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 sm:w-60"
                        >
                          <option value="ALL">Tất cả khoa ({relatedPatients.length} dòng)</option>
                          {departmentOptions.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                        <div className="relative flex-1">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={patientSearch}
                            onChange={(e) => setPatientSearch(e.target.value)}
                            placeholder="Tìm tên bệnh nhân, mã điều trị, buồng giường, chế độ ăn..."
                            className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                          />
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-lg border border-emerald-100">
                        <table className="w-full text-left text-xs whitespace-nowrap">
                          <thead className="bg-emerald-50 border-b border-emerald-200 text-emerald-950 uppercase text-xs">
                            <tr>
                              <th className="px-3 py-2.5 text-center w-10">STT</th>
                              <th className="px-3 py-2.5">Bệnh nhân / Mã ĐT</th>
                              <th className="px-3 py-2.5">Khoa · Buồng/Giường</th>
                              <th className="px-3 py-2.5">Chế độ ăn</th>
                              <th className="px-3 py-2.5 text-center">SL</th>
                              <th className="px-3 py-2.5 text-center">Buổi</th>
                              <th className="px-3 py-2.5 text-center">Trạng thái</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white">
                            {filteredPatients.map((patient, idx) => {
                              const stMeta = getPatientStatusMeta(patient?.status);
                              return (
                                <tr key={patient?.id || idx} className="hover:bg-slate-50">
                                  <td className="px-3 py-2.5 text-center font-semibold text-slate-500">
                                    {idx + 1}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <div className="font-bold text-slate-800">
                                      {patient?.patient_name ||
                                        patient?.staff_name ||
                                        'Bệnh nhân ẩn danh'}
                                    </div>
                                    <div className="font-mono text-xs text-slate-500">
                                      {patient?.patient_pid || 'N/A'}
                                    </div>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <div className="font-semibold text-emerald-900">
                                      {patient?.department || 'N/A'}
                                    </div>
                                    <div className="text-xs text-slate-600">
                                      {patient?.room_bed || 'N/A'}
                                    </div>
                                  </td>
                                  <td className="px-3 py-2.5 font-mono font-bold text-slate-900">
                                    {patient?.diet_code || patient?.dish_name || 'N/A'}
                                  </td>
                                  <td className="px-3 py-2.5 text-center font-mono font-black text-blue-800">
                                    {patient?.quantity ?? 1}
                                  </td>
                                  <td className="px-3 py-2.5 text-center font-semibold text-slate-700">
                                    {patient?.meal_session || 'N/A'}
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold ${stMeta.cls}`}
                                    >
                                      {String(patient?.status || '').toUpperCase() === 'DELIVERED' && (
                                        <CheckCircle2 className="w-3 h-3" />
                                      )}
                                      {stMeta.label}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                            {filteredPatients.length === 0 && (
                              <tr>
                                <td
                                  colSpan="7"
                                  className="py-6 text-center text-slate-400 italic"
                                >
                                  Không có bệnh nhân nào khớp bộ lọc hiện tại.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="mt-12">
              <EmptyState
                icon={Search}
                title="Chưa có dữ liệu truy xuất"
                description="Vui lòng nhập mã lô hàng in trên tem nhãn để xem chuỗi cung ứng."
              />
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}