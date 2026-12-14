import React, { useState, useEffect, useMemo } from 'react';
import { BookOpen, Search, Loader2, ArrowDownToLine, ArrowUpFromLine, RotateCcw, Download } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import * as XLSX from 'xlsx'; // 🟢 Thêm thư viện xuất Excel

const formatDateTime = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')} - ${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

export default function StockLedger() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLedger = async () => {
    setLoading(true);
    try {
      // Lấy 1000 dòng gần nhất để test, nếu dự án lớn sẽ phân trang sau
      const { data: ledger, error } = await supabase
        .from('v_hnm_stock_ledger')
        .select('*')
        .order('transaction_date', { ascending: false })
        .limit(1000);

      if (error) throw error;
      setData(ledger || []);
    } catch (err) {
      toast.error('Lỗi tải thẻ kho: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    const lower = searchTerm.toLowerCase();
    return data.filter(
      (row) =>
        String(row.item_name || '').toLowerCase().includes(lower) ||
        String(row.transaction_code || '').toLowerCase().includes(lower) ||
        String(row.batch_code || '').toLowerCase().includes(lower)
    );
  }, [data, searchTerm]);

  // 🟢 HÀM XUẤT EXCEL
  const handleExportExcel = () => {
    if (filteredData.length === 0) return toast.warning('Không có dữ liệu để xuất!');
    
    // Chuẩn bị dữ liệu đẹp hơn trước khi xuất (Bỏ các số 0 thừa)
    const excelData = filteredData.map(row => ({
      'Thời gian': formatDateTime(row.transaction_date),
      'Loại giao dịch': row.transaction_type,
      'Mã phiếu': row.transaction_code,
      'Mã lô': row.batch_code || '',
      'Nguyên liệu': row.item_name,
      'Kho': row.warehouse,
      'SL Nhập': row.in_quantity > 0 ? row.in_quantity : '',
      'SL Xuất': row.out_quantity > 0 ? row.out_quantity : '',
      'Tồn lũy kế': row.running_balance,
      'Đơn vị': row.unit,
      'Đơn giá (VNĐ)': row.unit_cost || 0,
      'Ghi chú': row.notes || ''
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    
    // Tự động căn chỉnh độ rộng cột cho đẹp
    const wscols = [
      { wch: 18 }, // Thời gian
      { wch: 15 }, // Loại giao dịch
      { wch: 20 }, // Mã phiếu
      { wch: 15 }, // Mã lô
      { wch: 25 }, // Nguyên liệu
      { wch: 12 }, // Kho
      { wch: 10 }, // Nhập
      { wch: 10 }, // Xuất
      { wch: 12 }, // Tồn
      { wch: 8 },  // Đơn vị
      { wch: 15 }, // Đơn giá
      { wch: 30 }, // Ghi chú
    ];
    ws['!cols'] = wscols;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "The_Kho");
    XLSX.writeFile(wb, `The_Kho_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Đã xuất file Excel thành công!');
  };

  const renderTypeBadge = (type) => {
    if (type === 'NHẬP KHO') {
      return <span className="flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-bold w-max"><ArrowDownToLine className="w-3 h-3"/> Nhập Kho</span>;
    }
    if (type === 'XUẤT KHO') {
      return <span className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-bold w-max"><ArrowUpFromLine className="w-3 h-3"/> Xuất Kho</span>;
    }
    return <span className="flex items-center gap-1 px-2 py-1 bg-slate-200 text-slate-700 rounded text-xs font-bold w-max"><RotateCcw className="w-3 h-3"/> Hủy Xuất (Hoàn)</span>;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-indigo-600" /> Thẻ Kho (Lịch Sử Giao Dịch)
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Truy vết chi tiết xuất - nhập - tồn theo từng lô hàng</p>
        </div>
        {/* 🟢 NÚT XUẤT EXCEL */}
        <button 
          onClick={handleExportExcel} 
          className="max-md:min-h-11 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 flex items-center gap-2 shadow-sm transition-colors"
        >
          <Download className="w-4 h-4" /> Xuất Excel
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo tên NVL, mã phiếu, mã lô..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-[75vh]">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 border-b text-slate-600 sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="px-4 py-3">Thời Gian</th>
                <th className="px-4 py-3">Loại Giao Dịch</th>
                <th className="px-4 py-3">Mã Phiếu / Lô</th>
                <th className="px-4 py-3">Nguyên Liệu</th>
                <th className="px-4 py-3">Kho</th>
                <th className="px-4 py-3 text-right">Nhập (+)</th>
                <th className="px-4 py-3 text-right">Xuất (-)</th>
                <th className="px-4 py-3 text-right bg-indigo-50 font-bold text-indigo-700">Tồn Lũy Kế</th>
                <th className="px-4 py-3 text-right">Đơn Giá</th>
                <th className="px-4 py-3">Ghi Chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="10" className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-indigo-500" /></td></tr>
              ) : filteredData.length === 0 ? (
                <tr><td colSpan="10" className="text-center py-8 text-slate-500 font-medium">Không có giao dịch nào.</td></tr>
              ) : (
                filteredData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-600">{formatDateTime(row.transaction_date)}</td>
                    <td className="px-4 py-3">{renderTypeBadge(row.transaction_type)}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">
                      {row.transaction_code}
                      {row.batch_code && row.transaction_type !== 'NHẬP KHO' && (
                        <span className="block text-xs text-slate-400 font-normal">Lô: {row.batch_code}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">{row.item_name}</td>
                    <td className="px-4 py-3 text-slate-500">{row.warehouse}</td>
                    
                    {/* Cột Nhập */}
                    <td className="px-4 py-3 text-right font-bold text-green-600">
                      {row.in_quantity > 0 ? `+${row.in_quantity}` : '-'}
                    </td>
                    
                    {/* Cột Xuất */}
                    <td className="px-4 py-3 text-right font-bold text-red-600">
                      {row.out_quantity > 0 ? `-${row.out_quantity}` : '-'}
                    </td>

                    {/* Cột Tồn Lũy Kế */}
                    <td className="px-4 py-3 text-right font-bold text-indigo-700 bg-indigo-50/50">
                      {row.running_balance} {row.unit}
                    </td>

                    <td className="px-4 py-3 text-right text-slate-600">
                      {Number(row.unit_cost || 0).toLocaleString('vi-VN')} đ
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs truncate max-w-[200px]" title={row.notes}>
                      {row.notes || '-'}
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