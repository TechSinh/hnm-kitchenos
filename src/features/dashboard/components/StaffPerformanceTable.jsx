import React from 'react';
import { Trophy, Medal, Award } from 'lucide-react';

const formatMoney = (num) => {
  const n = Number(num || 0);
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1000) return (n / 1000).toFixed(0) + 'K';
  return n.toLocaleString('vi-VN');
};

const RankIcon = ({ rank }) => {
  if (rank === 1) return <Trophy className="text-amber-500" size={18} />;
  if (rank === 2) return <Medal className="text-slate-400" size={18} />;
  if (rank === 3) return <Award className="text-amber-700" size={18} />;
  return <span className="text-slate-400 font-bold text-sm">{rank}</span>;
};

export default function StaffPerformanceTable({ data = [], rangeLabel = 'Tháng này' }) {
  const SHELL = 'rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col h-full min-h-[320px]';

  if (!data || data.length === 0) {
    return (
      <div className={SHELL}>
        <div className="p-5 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
          <Trophy size={18} className="text-slate-400" />
          <h3 className="text-sm font-bold uppercase text-slate-700">
            Hiệu suất Nhân viên ({rangeLabel})
          </h3>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
          <Trophy size={32} className="mb-2 opacity-40" />
          <p className="text-sm font-medium">Chưa có dữ liệu hiệu suất</p>
          <p className="mt-1 text-xs text-slate-400">({rangeLabel.toLowerCase()})</p>
        </div>
      </div>
    );
  }

  return (
    <div className={SHELL}>
      <div className="p-5 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
        <Trophy size={18} className="text-amber-500" />
        <h3 className="text-sm font-bold uppercase text-slate-700">Hiệu suất Nhân viên ({rangeLabel})</h3>
      </div>
      
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 sticky top-0">
            <tr>
              <th className="px-5 py-3 font-bold text-center w-16">Hạng</th>
              <th className="px-5 py-3 font-bold">Nhân viên</th>
              <th className="px-5 py-3 font-bold text-right">Món đã nấu</th>
              <th className="px-5 py-3 font-bold text-right">Doanh thu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((staff, idx) => (
              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                <td className="px-5 py-4 flex justify-center">
                  <RankIcon rank={idx + 1} />
                </td>
                <td className="px-5 py-4 font-bold text-slate-800 truncate max-w-[150px]">
                  {staff.staff_name}
                </td>
                <td className="px-5 py-4 text-right font-medium text-sky-600">
                  {Number(staff.total_dishes).toLocaleString('vi-VN')}
                </td>
                <td className="px-5 py-4 text-right font-bold text-emerald-600">
                  {formatMoney(staff.total_revenue)} đ
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}