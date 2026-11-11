import React, { useState } from 'react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { Wallet, Search, DollarSign, Clock, CheckCircle2 } from 'lucide-react';
import { useSupplierDebts, useRecordPayment } from '../hooks/useSupplierDebts';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Skeleton } from '../components/ui/Skeleton';

const formatVND = (amount) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

export default function DebtReconciliationPage() {
  const [filter, setFilter] = useState('ALL');
  const { data: debts, isLoading } = useSupplierDebts(filter);
  const recordPayment = useRecordPayment();

  // Modal state
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('CASH');

  const handleOpenModal = (debt) => {
    setSelectedDebt(debt);
    setPayAmount((debt.amount - debt.paid_amount).toString()); // Gợi ý trả hết
  };

  const handlePayment = () => {
    if (!payAmount || isNaN(payAmount) || payAmount <= 0) {
      return alert('Vui lòng nhập số tiền hợp lệ');
    }
    recordPayment.mutate({
      debtId: selectedDebt.id,
      amount: Number(payAmount),
      method: payMethod,
      note: 'Thanh toán qua UI đối soát'
    }, {
      onSuccess: () => setSelectedDebt(null)
    });
  };

  // Thống kê nhanh
  const stats = debts?.reduce((acc, curr) => {
    const remaining = curr.amount - curr.paid_amount;
    acc.total += curr.amount;
    acc.paid += curr.paid_amount;
    if (curr.status !== 'PAID') acc.debt += remaining;
    return acc;
  }, { total: 0, paid: 0, debt: 0 });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="w-6 h-6 text-blue-600" />
            Đối soát Công nợ Nhà cung cấp
          </h1>
          <p className="text-gray-500 text-sm mt-1">Quản lý thanh toán và theo dõi công nợ từ các đơn PO</p>
        </div>
      </div>

      {/* Thẻ thống kê */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="text-sm text-gray-500">Tổng giá trị PO</div>
            <div className="text-xl font-bold text-gray-900">{formatVND(stats.total)}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="text-sm text-green-600">Đã thanh toán</div>
            <div className="text-xl font-bold text-green-700">{formatVND(stats.paid)}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border shadow-sm">
            <div className="text-sm text-red-600">Còn nợ lại</div>
            <div className="text-xl font-bold text-red-700">{formatVND(stats.debt)}</div>
          </div>
        </div>
      )}

      {/* Bộ lọc */}
      <div className="flex gap-2">
        {['ALL', 'UNPAID', 'PARTIAL', 'PAID'].map((f) => (
          <Button
            key={f}
            variant={filter === f ? 'default' : 'outline'}
            onClick={() => setFilter(f)}
          >
            {f === 'ALL' ? 'Tất cả' : f === 'UNPAID' ? 'Chưa thanh toán' : f === 'PARTIAL' ? 'Trả một phần' : 'Đã tất toán'}
          </Button>
        ))}
      </div>

      {/* Bảng dữ liệu */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 font-medium">Nhà cung cấp</th>
              <th className="px-4 py-3 font-medium">Mã PO</th>
              <th className="px-4 py-3 font-medium text-right">Tổng tiền</th>
              <th className="px-4 py-3 font-medium text-right">Đã trả</th>
              <th className="px-4 py-3 font-medium text-right">Còn nợ</th>
              <th className="px-4 py-3 font-medium text-center">Trạng thái</th>
              <th className="px-4 py-3 font-medium text-center">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr><td colSpan={7} className="p-4 text-center"><Skeleton className="h-10 w-full" /></td></tr>
            ) : debts?.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-gray-500">Không có dữ liệu công nợ</td></tr>
            ) : (
              debts?.map((debt) => {
                const remaining = debt.amount - debt.paid_amount;
                return (
                  <tr key={debt.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{debt.suppliers?.supplier_name}</div>
                      <div className="text-xs text-gray-500">{debt.suppliers?.phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{debt.purchase_orders?.po_code}</div>
                      <div className="text-xs text-gray-500">
                        {debt.purchase_orders?.order_date ? format(new Date(debt.purchase_orders.order_date), 'dd/MM/yyyy') : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">{formatVND(debt.amount)}</td>
                    <td className="px-4 py-3 text-right text-green-600">{formatVND(debt.paid_amount)}</td>
                    <td className="px-4 py-3 text-right text-red-600 font-semibold">{formatVND(remaining)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium
                        ${debt.status === 'PAID' ? 'bg-green-100 text-green-700' : 
                          debt.status === 'PARTIAL' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                        {debt.status === 'PAID' ? 'Đã tất toán' : debt.status === 'PARTIAL' ? 'Trả 1 phần' : 'Chưa trả'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Button 
                        size="sm" 
                        variant={debt.status === 'PAID' ? 'outline' : 'default'}
                        disabled={debt.status === 'PAID'}
                        onClick={() => handleOpenModal(debt)}
                      >
                        Thanh toán
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Thanh toán */}
      {selectedDebt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold mb-4">Ghi nhận thanh toán</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Nhà cung cấp</label>
                <div className="mt-1 p-2 bg-gray-50 rounded border">{selectedDebt.suppliers?.supplier_name}</div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Số tiền thanh toán (VNĐ)</label>
                <Input 
                  type="number" 
                  value={payAmount} 
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="mt-1"
                  max={selectedDebt.amount - selectedDebt.paid_amount}
                />
                <p className="text-xs text-gray-500 mt-1">Số nợ còn lại: {formatVND(selectedDebt.amount - selectedDebt.paid_amount)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Phương thức</label>
                <select 
                  className="mt-1 w-full p-2 border rounded-md"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                >
                  <option value="CASH">Tiền mặt</option>
                  <option value="TRANSFER">Chuyển khoản</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setSelectedDebt(null)}>Hủy</Button>
              <Button onClick={handlePayment} disabled={recordPayment.isPending}>
                {recordPayment.isPending ? 'Đang xử lý...' : 'Xác nhận'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}