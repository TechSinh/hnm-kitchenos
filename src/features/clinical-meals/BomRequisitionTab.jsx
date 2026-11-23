import React from 'react';
import { RefreshCw, FileSpreadsheet } from 'lucide-react';
import { exportBomRequisitionXLSX } from './bomRequisitionExportXlsx.mjs';

const formatMissingDietLabel = (entry) => {
  if (typeof entry === 'string' || typeof entry === 'number') {
    return String(entry).trim();
  }
  if (entry && typeof entry === 'object') {
    return (
      entry.diet_code ||
      entry.hospital_diet_code ||
      entry.code ||
      entry.name ||
      ''
    );
  }
  return '';
};

const parseNumericLoose = (raw) => {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const normalized =
      trimmed.includes(',') && !trimmed.includes('.')
        ? trimmed.replace(',', '.')
        : trimmed.replace(/\s+/g, '');
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }
  return null;
};

const resolveMaterialQty = (item) => {
  if (!item || typeof item !== 'object') return 0;

  const priorityKeys = [
    'total_qty',
    'required_qty',
    'total_quantity',
    'total_needed',
    'needed_qty',
    'total_amount',
    'sum_qty',
    'quantity',
    'qty',
    'amount',
    'value',
  ];

  for (const key of priorityKeys) {
    if (key in item) {
      const parsed = parseNumericLoose(item[key]);
      if (parsed !== null) return parsed;
    }
  }

  for (const [key, val] of Object.entries(item)) {
    if (/qty|quantity|need|total|weight|mass|amount/i.test(key)) {
      const parsed = parseNumericLoose(val);
      if (parsed !== null) return parsed;
    }
  }

  return 0;
};

export default function BomRequisitionTab({
  bomRequisition,
  loadingBomReq,
  fetchBomRequisition,
  filterDate,
  filterSession,
  formatDate,
}) {
  const summaryRows = Array.isArray(bomRequisition?.material_summary)
    ? bomRequisition.material_summary
    : [];

  const missingDiets = Array.from(
    new Set(
      (Array.isArray(bomRequisition?.missing_diet_codes)
        ? bomRequisition.missing_diet_codes
        : []
      )
        .map(formatMissingDietLabel)
        .map((s) => String(s || '').trim())
        .filter(Boolean)
    )
  );

  return (
    <div className="space-y-4 mb-6">
      <div className="bg-white rounded-2xl border border-indigo-300 shadow-sm overflow-hidden">
        <div className="bg-indigo-50 px-4 py-3 border-b border-indigo-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              Dự trù Nguyên liệu tự động theo Định mức chuẩn ({formatDate(filterDate)} ·{' '}
              {filterSession === 'ALL' ? 'Tất cả 6 bữa' : filterSession})
            </h3>
            <p className="text-xs text-slate-600">
              Tổng hợp từ y lệnh thực tế nhân định mức nguyên liệu trong bảng{' '}
              <code className="font-mono">hnm_diet_bom_items</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchBomRequisition}
              disabled={loadingBomReq}
              className="rounded-xl bg-white border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingBomReq ? 'animate-spin' : ''}`} />
              {loadingBomReq ? 'Đang tính...' : 'Tính lại dự trù'}
            </button>
            <button
              type="button"
              onClick={() =>
                exportBomRequisitionXLSX({
                  bomRequisition,
                  filterDate,
                  filterSession,
                  formatDate,
                })
              }
              disabled={summaryRows.length === 0}
              className="rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất XLSX Dự trù
            </button>
          </div>
        </div>

        {missingDiets.length > 0 && (
          <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-950 font-semibold">
            Mã chế độ ăn chưa có định mức BOM:{' '}
            <span className="font-mono font-bold">{missingDiets.join(', ')}</span>
          </div>
        )}

        <div className="overflow-x-auto w-full">
          <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
            <thead className="bg-slate-50 border-b text-slate-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 w-12 text-center">STT</th>
                <th className="px-4 py-3">Nguyên liệu</th>
                <th className="px-4 py-3 text-center">Đơn vị</th>
                <th className="px-4 py-3 text-right">Tổng nhu cầu</th>
                <th className="px-4 py-3 text-center">Số mã CĐ áp dụng</th>
              </tr>
            </thead>
            <tbody className="divide-y text-xs">
              {loadingBomReq ? (
                <tr>
                  <td colSpan="5" className="py-8 text-center text-slate-500">
                    Đang tính toán dự trù nguyên liệu theo định mức...
                  </td>
                </tr>
              ) : summaryRows.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-10 text-center text-slate-400 italic">
                    Chưa có dữ liệu dự trù nguyên liệu cho ngày/khung bữa đã chọn.
                  </td>
                </tr>
              ) : (
                summaryRows.map((item, idx) => {
                  const qty = resolveMaterialQty(item);
                  return (
                    <tr key={item.material_name || idx} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-center font-semibold text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-800">{item.material_name || '---'}</td>
                      <td className="px-4 py-2.5 text-center font-semibold text-slate-600">{item.unit || 'kg'}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-black text-indigo-800">
                        {qty.toLocaleString('vi-VN', { maximumFractionDigits: 3 })}
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-slate-600">
                        {item.diet_count ?? item.diet_codes?.length ?? '---'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}