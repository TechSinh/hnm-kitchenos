import React, { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { Wallet, Search, CreditCard, Banknote, CheckCircle2, AlertCircle, Download } from 'lucide-react';
import { useSupplierDebts, useRecordPayment } from './useDebtReconciliation';
import { debtExportRows } from './debtExport.mjs';
import * as XLSX from 'xlsx';

const formatVND = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

export default function DebtReconciliation() {
  const [filter, setFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('CASH');
  const [payNote, setPayNote] = useState('');

  const { data: debts, isLoading, isError } = useSupplierDebts(filter);
  const recordPayment = useRecordPayment();

  const stats = useMemo(() => {
    if (!debts) return { total: 0, paid: 0, debt: 0 };
    return debts.reduce((acc, curr) => {
      acc.total += curr.amount;
      acc.paid += curr.paid_amount;
      if (curr.status !== 'PAID') acc.debt += (curr.amount - curr.paid_amount);
      return acc;
    }, { total: 0, paid: 0, debt: 0 });
  }, [debts]);

  const filteredDebts = useMemo(() => {
    if (!debts) return [];
    if (!searchTerm) return debts;
    const lowerSearch = searchTerm.toLowerCase();
    return debts.filter(d => 
      d.suppliers?.supplier_name?.toLowerCase().includes(lowerSearch) || 
      d.purchase_orders?.po_code?.toLowerCase().includes(lowerSearch)
    );
  }, [debts, searchTerm]);

  // Hàm Xuất Excel
  const handleExportExcel = () => {
    if (!filteredDebts || filteredDebts.length === 0) {
      return alert('Không có dữ liệu để xuất!');
    }
    
    // Map dữ liệu sang định dạng mà file debtExport.mjs yêu cầu
    const mappedData = filteredDebts.map(d => ({
      name: d.suppliers?.supplier_name || 'N/A',
      phone: d.suppliers?.phone || '',
      totalPurchase: d.amount,
      totalPaid: d.paid_amount,
      currentDebt: d.amount - d.paid_amount,
      overdueDays: 0 // Có thể tính toán nếu có ngày hạn
    }));

    const rows = debtExportRows(mappedData);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    
    // Format lại độ rộng cột
    ws['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    
    XLSX.utils.book_append_sheet(wb, ws, 'CongNoTamTinh');
    XLSX.writeFile(wb, `DoiSoatCongNo_${format(new Date(), 'ddMMyyyy_HHmm')}.xlsx`);
  };

  const handleOpenModal = (debt) => {
    setSelectedDebt(debt);
    setPayAmount((debt.amount - debt.paid_amount).toString());
    setPayMethod('CASH');
    setPayNote('');
  };

  const handlePayment = () => {
    const numAmount = Number(payAmount);
    if (!payAmount || isNaN(numAmount) || numAmount <= 0) {
      return alert('Vui lòng nhập số tiền hợp lệ lớn hơn 0');
    }
    if (numAmount > (selectedDebt.amount - selectedDebt.paid_amount)) {
      return alert('Số tiền thanh toán vượt quá số nợ còn lại!');
    }

    recordPayment.mutate({
      debtId: selectedDebt.id,
      amount: numAmount,
      method: payMethod,
      note: payNote
    }, {
      onSuccess: () => setSelectedDebt(null)
    });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header & Nút Xuất Excel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Wallet className="w-7 h-7 text-indigo-600" />
            Đối soát Công nợ Nhà cung cấp
          </h1>
          <p className="text-slate-500 text-sm mt-1">Quản lý thanh toán và theo dõi công nợ phát sinh từ đơn mua hàng (PO)</p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder="Tìm NCC hoặc Mã PO..."
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium whitespace-nowrap shadow-sm"
          >
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
        </div>
      </div>

      {/* Thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-100 text-indigo-600 rounded-lg"><Banknote className="w-6 h-6" /></div>
          <div>
            <div className="text-sm font-medium text-slate-500">Tổng giá trị PO</div>
            <div className="text-xl font-bold text-slate-900">{formatVND(stats.total)}</div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-600 rounded-lg"><CheckCircle2 className="w-6 h-6" /></div>
          <div>
            <div className="text-sm font-medium text-slate-500">Đã thanh toán</div>
            <div className="text-xl font-bold text-emerald-600">{formatVND(stats.paid)}</div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-100 text-rose-600 rounded-lg"><AlertCircle className="w-6 h-6" /></div>
          <div>
            <div className="text-sm font-medium text-slate-500">Còn nợ lại</div>
            <div className="text-xl font-bold text-rose-600">{formatVND(stats.debt)}</div>
          </div>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-1">
        {[
          { key: 'ALL', label: 'Tất cả' },
          { key: 'UNPAID', label: 'Chưa thanh toán' },
          { key: 'PARTIAL', label: 'Thanh toán một phần' },
          { key: 'PAID', label: 'Đã tất toán' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors
              ${filter === tab.key 
                ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Bảng */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-4 py-3">Nhà cung cấp</th>
                <th className="px-4 py-3">Mã PO / Ngày</th>
                <th className="px-4 py-3 text-right">Tổng tiền</th>
                <th className="px-4 py-3 text-right">Đã trả</th>
                <th className="px-4 py-3 text-right">Còn nợ</th>
                <th className="px-4 py-3 text-center">Trạng thái</th>
                <th className="px-4 py-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-500 animate-pulse">Đang tải dữ liệu...</td></tr>
              ) : isError ? (
                <tr><td colSpan={7} className="p-8 text-center text-rose-500">Có lỗi xảy ra khi tải dữ liệu. Vui lòng kiểm tra lại SQL Migration.</td></tr>
              ) : filteredDebts.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-500">Không tìm thấy dữ liệu công nợ.</td></tr>
              ) : (
                filteredDebts.map((debt) => {
                  const remaining = debt.amount - debt.paid_amount;
                  return (
                    <tr key={debt.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{debt.suppliers?.supplier_name || 'N/A'}</div>
                        <div className="text-xs text-slate-500">{debt.suppliers?.phone || 'Không có SĐT'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-700">{debt.purchase_orders?.po_code || debt.po_id}</div>
                        <div className="text-xs text-slate-500">
                          {debt.purchase_orders?.order_date ? format(new Date(debt.purchase_orders.order_date), 'dd/MM/yyyy') : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-medium">{formatVND(debt.amount)}</td>
                      <td className="px-4 py-3 text-right text-emerald-600 font-medium">{formatVND(debt.paid_amount)}</td>
                      <td className="px-4 py-3 text-right text-rose-600 font-bold">{formatVND(remaining)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold
                          ${debt.status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 
                            debt.status === 'PARTIAL' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}`}>
                          {debt.status === 'PAID' ? 'Đã tất toán' : debt.status === 'PARTIAL' ? 'Trả 1 phần' : 'Chưa thanh toán'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button 
                          onClick={() => handleOpenModal(debt)}
                          disabled={debt.status === 'PAID'}
                          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                            ${debt.status === 'PAID' 
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                              : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                        >
                          Thanh toán
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Thanh Toán */}
      {selectedDebt && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800">Ghi nhận thanh toán</h3>
              <button onClick={() => setSelectedDebt(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="flex justify-between items-center bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                <div>
                  <div className="text-xs text-indigo-600 font-semibold uppercase">Nhà cung cấp</div>
                  <div className="font-bold text-indigo-900">{selectedDebt.suppliers?.supplier_name}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-indigo-600 font-semibold uppercase">Mã PO</div>
                  <div className="font-bold text-indigo-900">{selectedDebt.purchase_orders?.po_code}</div>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">Số tiền thanh toán (VNĐ) <span className="text-rose-500">*</span></label>
                <input 
                  type="number" 
                  value={payAmount} 
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="mt-1 w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-lg font-medium"
                />
                <div className="flex justify-between mt-1 text-xs">
                  <span className="text-slate-500">Còn nợ: <strong className="text-rose-600">{formatVND(selectedDebt.amount - selectedDebt.paid_amount)}</strong></span>
                  <button onClick={() => setPayAmount((selectedDebt.amount - selectedDebt.paid_amount).toString())} className="text-indigo-600 hover:underline">Trả hết</button>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">Phương thức thanh toán</label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button onClick={() => setPayMethod('CASH')} className={`flex items-center justify-center gap-2 p-2 border rounded-lg transition-colors ${payMethod === 'CASH' ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-medium' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}`}><Banknote className="w-4 h-4" /> Tiền mặt</button>
                  <button onClick={() => setPayMethod('TRANSFER')} className={`flex items-center justify-center gap-2 p-2 border rounded-lg transition-colors ${payMethod === 'TRANSFER' ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-medium' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}`}><CreditCard className="w-4 h-4" /> Chuyển khoản</button>
                </div>
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">Ghi chú</label>
                <textarea value={payNote} onChange={(e) => setPayNote(e.target.value)} className="mt-1 w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm" rows={2} />
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setSelectedDebt(null)} className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 font-medium">Hủy bỏ</button>
              <button onClick={handlePayment} disabled={recordPayment.isPending} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium disabled:opacity-50">
                {recordPayment.isPending ? 'Đang xử lý...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}