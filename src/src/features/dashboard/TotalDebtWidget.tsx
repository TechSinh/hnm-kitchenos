// src/features/dashboard/TotalDebtWidget.tsx
import React, { useMemo } from 'react';
import { AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDebtData } from '../debt/useDebtData';

const formatVND = (amount: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

export default function TotalDebtWidget() {
  // 🟢 TÁI SỬ DỤNG HOOK TỪ MODULE ĐỐI SOÁT CÔNG NỢ
  const { pos, loading } = useDebtData();

  // Tính tổng nợ
  const totalDebt = useMemo(() => {
    return pos.reduce((sum: number, item: any) => sum + item.debt_amount, 0);
  }, [pos]);

  const pendingCount = useMemo(() => {
    return pos.filter((item: any) => item.payment_status !== 'PAID').length;
  }, [pos]);

  if (loading) {
    return (
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-center h-full min-h-[140px]">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between h-full relative overflow-hidden group hover:border-blue-300 transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-sm font-semibold text-slate-500 mb-1 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-rose-500" /> Tổng công nợ NCC
          </div>
          <div className="text-3xl font-black text-rose-600">
            {formatVND(totalDebt)}
          </div>
        </div>
      </div>
      
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500 font-medium">
          Có <strong className="text-slate-800">{pendingCount}</strong> PO chưa tất toán
        </span>
        <Link 
          to="/debt" 
          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
        >
          Chi tiết <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}