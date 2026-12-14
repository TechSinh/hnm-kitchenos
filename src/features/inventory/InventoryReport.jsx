import React, { useState, useEffect, useMemo } from 'react';
import { FileSpreadsheet, Search, Loader2, Download, TrendingUp, TrendingDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

// Lấy ngày đầu tháng và ngày hôm nay
const getFirstDayOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
};
const getToday = () => new Date().toISOString().split('T')[0];

export default function InventoryReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // State bộ lọc ngày
  const [fromDate, setFromDate] = useState(getFirstDayOfMonth());
  const [toDate, setToDate] = useState(getToday());

  const fetchReport = async () => {
    setLoading(true);
    try {
      const { data: report, error } = await supabase.rpc('fn_get_inventory_nxt', {
        p_from_date: fromDate,
        p_to_date: toDate
      });

      if (error) throw error;
      setData(report || []);
    } catch (err) {
      toast.error('Lỗi tải báo cáo NXT: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [fromDate, toDate]); // Tự động load lại khi đổi ngày

  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    const lower = searchTerm.toLowerCase();
    return data.filter(
      (row) =>
        String(row.item_name || '').toLowerCase().includes(lower) ||
        String(row.warehouse || '').toLowerCase().includes(lower)
    );
  }, [data, searchTerm]);

  // Tính tổng để hiển thị lên KPI
  const totals = useMemo(() => {
    return filteredData.reduce((acc, row) => ({
      in: acc.in + Number(row.in_qty),
      out: acc.out + Number(row.out_qty),
    }), { in: 0, out: 0 });
  }, [filteredData]);

  const handleExportExcel = () => {
    if (filteredData.length === 0) return toast.warning('Không có dữ liệu để xuất!');
    
    const excelData = filteredData.map(row => ({
      'Mã NVL': row.ingredient_id,
      'Tên Nguyên Liệu': row.item_name,
      'ĐVT': row.unit,
      'Kho': row.warehouse,
      'Tồn Đầu Kỳ': row.opening_qty,
      'Nhập Trong Kỳ': row.in_qty,
      'Xuất Trong Kỳ': row.out_qty,
      'Tồn Cuối Kỳ': row.closing_qty
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Bao_Cao_NXT");
    XLSX.writeFile(wb, `Bao_Cao_NXT_${fromDate}_den_${toDate}.xlsx`);
    toast.success('Đã xuất file Excel thành công!');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <FileSpreadsheet className="w-7 h-7 text-indigo-600" /> Báo Cáo Nhập - Xuất - Tồn
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Tổng hợp biến động kho theo thời gian (Dành cho Kế toán)</p>
        </div>
        <button onClick={handleExportExcel} className="max-md:min-h-11 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 flex items-center gap-2 shadow-sm">
          <Download className="w-4 h-4" /> Xuất Excel
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600"><TrendingUp className="w-8 h-8"/></div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase">Tổng Nhập Trong Kỳ</p>
            <p className="text-2xl font-black text-emerald-600">+{totals.in.toLocaleString('vi-VN')}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-100 rounded-xl text-rose-600"><TrendingDown className="w-8 h-8"/></div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase">Tổng Xuất Trong Kỳ</p>
            <p className="text-2xl font-black text-rose-600">-{totals.out.toLocaleString('vi-VN')}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Bộ lọc */}
        <div className="p-4 border-b bg-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <input aria-label="Chọn ngày" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" />
            <span className="text-slate-500">đến</span>
            <input aria-label="Chọn ngày" type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" placeholder="Tìm nguyên liệu hoặc kho..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        {/* Bảng NXT */}
        <div className="overflow-x-auto max-h-[65vh]">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3">Nguyên Liệu</th>
                <th className="px-4 py-3">Kho</th>
                <th className="px-4 py-3 text-right font-semibold text-slate-300">Tồn Đầu Kỳ</th>
                <th className="px-4 py-3 text-right font-bold text-emerald-300">Nhập (+)</th>
                <th className="px-4 py-3 text-right font-bold text-rose-300">Xuất (-)</th>
                <th className="px-4 py-3 text-right font-black text-indigo-300 bg-slate-700">Tồn Cuối Kỳ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-indigo-500" /></td></tr>
              ) : filteredData.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">Không có biến động kho trong thời gian này.</td></tr>
              ) : (
                filteredData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-800">
                      {row.item_name} <span className="text-xs font-normal text-slate-500">({row.ingredient_id})</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-bold">{row.warehouse}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-600">{row.opening_qty} {row.unit}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-600">{row.in_qty > 0 ? `+${row.in_qty}` : '-'}</td>
                    <td className="px-4 py-3 text-right font-bold text-rose-600">{row.out_qty > 0 ? `-${row.out_qty}` : '-'}</td>
                    <td className="px-4 py-3 text-right font-black text-indigo-700 bg-indigo-50/30">
                      {row.closing_qty} {row.unit}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}