// src/components/ReconciliationReport.tsx
import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase'; // 🛑 ĐÃ SỬA THÀNH ../

interface ReportRow {
  account_code: string;
  total_debit: number;
  total_credit: number;
  balance: number;
}

export default function ReconciliationReport({ branchId }: { branchId: string }) {
  const [data, setData] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  
  const today = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  
  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    const { data: result, error } = await supabase.rpc('get_reconciliation_by_date', {
      p_branch_id: branchId,
      p_start_date: startDate,
      p_end_date: endDate,
    });
    
    if (error) console.error(error);
    else setData(result || []);
    setLoading(false);
  }, [branchId, startDate, endDate]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const handleExportExcel = async () => {
    if (data.length === 0) return toast.warning('Không có dữ liệu để xuất!');
    
    try {
      const XLSX = await import('xlsx');
      const ws = XLSX.utils.json_to_sheet(data.map(row => ({
        'Tài khoản': row.account_code,
        'Tổng Nợ': row.total_debit,
        'Tổng Có': row.total_credit,
        'Số dư': row.balance
      })));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'DoiSoat');
      XLSX.writeFile(wb, `Bao_Cao_Doi_Soat_${startDate}_den_${endDate}.xlsx`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      toast.error(`Không thể xuất Excel: ${message}`);
    }
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow border">
      <h2 className="text-lg font-semibold mb-4">Báo cáo Đối soát Sổ cái</h2>
      
      <div className="flex gap-4 mb-4 items-end bg-gray-50 p-3 rounded">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Từ ngày</label>
          <input aria-label="Từ ngày" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="border rounded p-1 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Đến ngày</label>
          <input aria-label="Đến ngày" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="border rounded p-1 text-sm" />
        </div>
        <button onClick={fetchReport} disabled={loading} className="max-md:min-h-11 px-4 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
          {loading ? 'Đang tải...' : 'Lọc dữ liệu'}
        </button>
        <button onClick={handleExportExcel} className="max-md:min-h-11 px-4 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700 ml-auto">
          📥 Xuất Excel
        </button>
      </div>

      <table className="w-full text-left text-sm border-collapse">
        <thead>
          <tr className="bg-gray-100 border-b">
            <th className="p-2">Tài khoản</th><th className="p-2 text-right">Tổng Nợ</th><th className="p-2 text-right">Tổng Có</th><th className="p-2 text-right">Số dư</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.account_code} className="border-b hover:bg-gray-50">
              <td className="p-2 font-medium">{row.account_code}</td>
              <td className="p-2 text-right text-blue-600">{Number(row.total_debit).toLocaleString('vi-VN')}</td>
              <td className="p-2 text-right text-red-600">{Number(row.total_credit).toLocaleString('vi-VN')}</td>
              <td className={`p-2 text-right font-semibold ${row.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>{Number(row.balance).toLocaleString('vi-VN')}</td>
            </tr>
          ))}
          {data.length === 0 && !loading && (
            <tr><td colSpan={4} className="text-center p-4 text-gray-500">Không có dữ liệu trong khoảng thời gian này.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}