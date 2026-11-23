import React from 'react';
<<<<<<< HEAD
import { FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
=======
import { RefreshCw, FileSpreadsheet } from 'lucide-react';
>>>>>>> f433d1ae (refactor(clinical-meals): extract BomRequisitionTab, centralize Telegram notifier, and align QA navigation)
import { exportBomRequisitionXLSX } from './bomRequisitionExportXlsx.mjs';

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
<<<<<<< HEAD
  const breakdownRows = Array.isArray(bomRequisition?.dish_breakdown)
    ? bomRequisition.dish_breakdown
    : [];
  const missingCodes = Array.isArray(bomRequisition?.missing_diet_codes)
    ? bomRequisition.missing_diet_codes
    : [];

  const handleExport = () => {
    if (!breakdownRows.length) {
      toast.warning('Chưa có dữ liệu định mức để xuất Excel.');
      return;
    }
    exportBomRequisitionXLSX({
      bomRequisition,
      filterDate,
      filterSession,
    });
    toast.success('Đã xuất file Excel Dự trù Định mức (.xlsx)!');
  };

=======
  const missingDiets = Array.isArray(bomRequisition?.missing_diet_codes)
    ? bomRequisition.missing_diet_codes
    : [];

>>>>>>> f433d1ae (refactor(clinical-meals): extract BomRequisitionTab, centralize Telegram notifier, and align QA navigation)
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
<<<<<<< HEAD
              Tự nhân số suất thực tế (đã trừ suất hủy) với định mức từng món để xuất kho &amp; chia định lượng cho tổ bếp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-white border border-indigo-200 px-2.5 py-1 text-xs font-bold text-indigo-900">
              Tổng suất tính toán: {bomRequisition?.total_portions || 0} suất
            </span>
            <button
              type="button"
              onClick={handleExport}
              disabled={!breakdownRows.length}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel Định mức
            </button>
=======
              Tổng hợp từ y lệnh thực tế nhân định mức nguyên liệu trong bảng <code className="font-mono">hnm_diet_bom_items</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
>>>>>>> f433d1ae (refactor(clinical-meals): extract BomRequisitionTab, centralize Telegram notifier, and align QA navigation)
            <button
              type="button"
              onClick={fetchBomRequisition}
              disabled={loadingBomReq}
<<<<<<< HEAD
              className="rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white px-3.5 py-1.5 text-xs font-bold"
            >
              {loadingBomReq ? 'Đang tính...' : 'Tính lại dự trù'}
            </button>
          </div>
        </div>

        {missingCodes.length > 0 && (
          <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-950 flex flex-wrap items-center gap-2">
            <span className="font-black text-amber-900">
              Cảnh báo mã chế độ chưa khai báo định mức ({missingCodes.length} mã):
            </span>
            {missingCodes.map((mc) => (
              <span
                key={mc.diet_code}
                className="rounded-md bg-white border border-amber-300 px-2 py-0.5 font-mono font-bold text-amber-900"
              >
                {mc.diet_code} ({mc.portions} suất)
              </span>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          <div className="lg:col-span-5 p-4 space-y-2">
            <div className="text-xs font-black uppercase text-indigo-900">
              1. Tổng hợp Xuất kho theo Nguyên liệu ({summaryRows.length} mặt hàng)
            </div>
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-slate-50 border-b text-slate-600 uppercase text-[11px]">
                  <tr>
                    <th className="px-3 py-2">Mã NVL</th>
                    <th className="px-3 py-2">Tên nguyên liệu</th>
                    <th className="px-3 py-2 text-right">Tổng cần xuất</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {summaryRows.map((item) => (
                    <tr key={`${item.material_code}_${item.output_unit}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono font-bold text-slate-700">
                        {item.material_code}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {item.material_name}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-black text-emerald-700">
                        {Number(item.total_required_qty || 0).toLocaleString('vi-VN')} {item.output_unit}
                      </td>
                    </tr>
                  ))}
                  {summaryRows.length === 0 && (
                    <tr>
                      <td colSpan="3" className="py-8 text-center text-slate-400 italic">
                        Chưa có dữ liệu định mức khớp với y lệnh của ngày/bữa đang chọn.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-7 p-4 space-y-2">
            <div className="text-xs font-black uppercase text-slate-800">
              2. Chi tiết Định mức theo Món &amp; Chế độ ăn ({breakdownRows.length} dòng)
            </div>
            <div className="overflow-x-auto border rounded-xl max-h-[460px]">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-slate-50 border-b text-slate-600 uppercase text-[11px] sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Mã CĐ</th>
                    <th className="px-3 py-2">Tên món</th>
                    <th className="px-3 py-2">Nguyên liệu</th>
                    <th className="px-3 py-2 text-right">ĐM/suất</th>
                    <th className="px-3 py-2 text-center">Số suất</th>
                    <th className="px-3 py-2 text-right">Khối lượng</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {breakdownRows.map((row, idx) => (
                    <tr key={`${row.diet_code}_${row.dish_name}_${row.material_code}_${idx}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono font-bold text-amber-900">
                        {row.diet_code}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-800">
                        {row.dish_name}
                      </td>
                      <td className="px-3 py-2 text-slate-700">
                        <span className="font-mono text-[11px] text-slate-500 mr-1">
                          [{row.material_code}]
                        </span>
                        {row.material_name}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-slate-600">
                        {row.qty_per_portion} {row.portion_unit}
                      </td>
                      <td className="px-3 py-2 text-center font-mono font-bold text-blue-800">
                        {row.portions}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-black text-emerald-700">
                        {Number(row.required_qty || 0).toLocaleString('vi-VN')} {row.output_unit}
                      </td>
                    </tr>
                  ))}
                  {breakdownRows.length === 0 && (
                    <tr>
                      <td colSpan="6" className="py-8 text-center text-slate-400 italic">
                        Chưa có dòng định mức chi tiết cho ngày/bữa đang chọn.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
=======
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
            Mã chế độ ăn chưa có định mức BOM: <span className="font-mono font-bold">{missingDiets.join(', ')}</span>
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
                summaryRows.map((item, idx) => (
                  <tr key={item.material_name || idx} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-center font-semibold text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-800">{item.material_name || '---'}</td>
                    <td className="px-4 py-2.5 text-center font-semibold text-slate-600">{item.unit || 'kg'}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-black text-indigo-800">
                      {Number(item.total_qty || 0).toLocaleString('vi-VN', { maximumFractionDigits: 3 })}
                    </td>
                    <td className="px-4 py-2.5 text-center font-mono text-slate-600">
                      {item.diet_count ?? '---'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
>>>>>>> f433d1ae (refactor(clinical-meals): extract BomRequisitionTab, centralize Telegram notifier, and align QA navigation)
        </div>
      </div>
    </div>
  );
}