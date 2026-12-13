import React, { useState, useEffect, useMemo } from 'react';
import { ChefHat, Search, Loader2, Download, TrendingDown, Utensils } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const getFirstDayOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
};
const getToday = () => new Date().toISOString().split('T')[0];

export default function KitchenCostReport() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [fromDate, setFromDate] = useState(getFirstDayOfMonth());
  const [toDate, setToDate] = useState(getToday());

  const fetchReport = async () => {
    setLoading(true);
    try {
      const { data: report, error } = await supabase.rpc('fn_get_kitchen_cost_report', {
        p_from_date: fromDate,
        p_to_date: toDate
      });
      if (error) throw error;
      setData(report || []);
    } catch (err) {
      toast.error('Lỗi tải báo cáo chi phí bếp: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReport(); }, [fromDate, toDate]);

  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    const lower = searchTerm.toLowerCase();
    return data.filter(row => String(row.dish_name || '').toLowerCase().includes(lower));
  }, [data, searchTerm]);

  const totals = useMemo(() => {
    return filteredData.reduce((acc, row) => ({
      cost: acc.cost + Number(row.total_cost),
      servings: acc.servings + Number(row.servings)
    }), { cost: 0, servings: 0 });
  }, [filteredData]);

  const avgCostPerServing = totals.servings > 0 ? totals.cost / totals.servings : 0;

  const handleExportExcel = () => {
    if (filteredData.length === 0) return toast.warning('Không có dữ liệu để xuất!');
    const excelData = filteredData.map(row => ({
      'Mã phiếu': row.issue_code,
      'Ngày nấu': new Date(row.issue_date).toLocaleDateString('vi-VN'),
      'Tên món ăn': row.dish_name,
      'Số suất': row.servings,
      'Tổng chi phí': row.total_cost
    }));
    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Chi_Phi_Bep");
    XLSX.writeFile(wb, `Bao_Cao_Chi_Phi_Bep_${fromDate}_den_${toDate}.xlsx`);
    toast.success('Đã xuất file Excel thành công!');
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ChefHat className="text-orange-500 w-7 h-7"/> Báo Cáo Chi Phí Bếp (Food Cost)
          </h1>
          <p className="text-slate-500 text-sm mt-1">Thống kê chi phí nguyên liệu cho các mẻ nấu</p>
        </div>
        <button onClick={handleExportExcel} className="max-md:min-h-11 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 flex items-center gap-2 shadow-sm">
          <Download className="w-4 h-4" /> Xuất Excel
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-100 rounded-xl text-rose-600"><TrendingDown className="w-8 h-8"/></div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase">Tổng Chi Phí</p>
            <p className="text-2xl font-black text-rose-600">{formatMoney(totals.cost)}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-100 rounded-xl text-blue-600"><Utensils className="w-8 h-8"/></div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase">Tổng Số Suất Ăn</p>
            <p className="text-2xl font-black text-blue-600">{totals.servings.toLocaleString('vi-VN')} <span className="text-sm font-normal">suất</span></p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-100 rounded-xl text-amber-600"><ChefHat className="w-8 h-8"/></div>
          <div>
            <p className="text-sm font-bold text-slate-500 uppercase">Giá Vốn TB / Suất</p>
            <p className="text-2xl font-black text-amber-600">{formatMoney(avgCostPerServing)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {/* Bộ lọc */}
        <div className="p-4 border-b bg-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <input aria-label="Chọn ngày" type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" />
            <span className="text-slate-500">đến</span>
            <input aria-label="Chọn ngày" type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Tìm tên món ăn..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-orange-500 outline-none" />
          </div>
        </div>

        {/* Bảng */}
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-800 text-white">
            <tr>
              <th className="px-4 py-3">Mã phiếu</th>
              <th className="px-4 py-3">Ngày nấu</th>
              <th className="px-4 py-3">Tên món ăn / Mẻ nấu</th>
              <th className="px-4 py-3 text-center">Số suất</th>
              <th className="px-4 py-3 text-right">Tổng chi phí</th>
              <th className="px-4 py-3 text-right">Giá vốn / Suất</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan="6" className="text-center py-8"><Loader2 className="animate-spin mx-auto text-orange-500"/></td></tr>
            ) : filteredData.length === 0 ? (
              <tr><td colSpan="6" className="text-center py-8 text-slate-500">Không có dữ liệu nấu ăn trong thời gian này.</td></tr>
            ) : (
              filteredData.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{row.issue_code}</td>
                  <td className="px-4 py-3 text-slate-600">{new Date(row.issue_date).toLocaleDateString('vi-VN')}</td>
                  <td className="px-4 py-3 font-medium text-slate-700">{row.dish_name}</td>
                  <td className="px-4 py-3 text-center font-bold text-blue-600">{row.servings}</td>
                  <td className="px-4 py-3 text-right font-bold text-rose-600">{formatMoney(row.total_cost)}</td>
                  <td className="px-4 py-3 text-right text-slate-500">
                    {row.servings > 0 ? formatMoney(row.total_cost / row.servings) : '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}