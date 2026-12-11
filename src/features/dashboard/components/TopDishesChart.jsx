import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { Award } from 'lucide-react';

// Hàm rút gọn tiền tệ (K, M)
const formatMoney = (num) => {
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
  return num;
};

const COLORS = ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5']; // Gradient xanh lá từ đậm đến nhạt

// Tooltip Recharts — phải ở module-level để React Compiler không tái tạo mỗi render
const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-slate-900 text-white text-xs rounded-lg p-3 shadow-xl">
        <p className="font-bold mb-1">{item.dish_name}</p>
        <p className="text-emerald-400">Lãi gộp: {Number(item.gross_profit).toLocaleString('vi-VN')} đ</p>
        <p className="text-slate-300">Doanh thu: {Number(item.total_revenue).toLocaleString('vi-VN')} đ</p>
      </div>
    );
  }
  return null;
};
export default function TopDishesChart({ data = [], rangeLabel = 'Tháng này' }) {
  // Khung cố định để layout không nhảy khi có/không có dữ liệu
  const SHELL = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm h-[320px] flex flex-col';

  if (!data || data.length === 0) {
    return (
      <div className={SHELL}>
        <div className="flex items-center gap-2 mb-4">
          <div className="bg-slate-100 p-1.5 rounded-lg text-slate-400">
            <Award size={16} />
          </div>
          <h3 className="text-sm font-bold uppercase text-slate-700">
            Top 5 Món Lãi Gộp Cao Nhất ({rangeLabel})
          </h3>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
          <Award size={32} className="mb-2 opacity-40" />
          <p className="text-sm font-medium">Chưa có dữ liệu bán hàng</p>
          <p className="mt-1 text-xs text-slate-400">({rangeLabel.toLowerCase()})</p>
        </div>
      </div>
    );
  }
  return (
    <div className={SHELL}>
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-emerald-100 p-1.5 rounded-lg text-emerald-600">
          <Award size={16} />
        </div>
        <h3 className="text-sm font-bold uppercase text-slate-700">Top 5 Món Lãi Gộp Cao Nhất ({rangeLabel})</h3>
      </div>

      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 30, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
            <XAxis type="number" tickFormatter={formatMoney} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
            <YAxis 
              dataKey="dish_name" 
              type="category" 
              width={110} 
              tick={{ fontSize: 12, fill: '#334155', fontWeight: 'bold' }} 
              axisLine={false} 
              tickLine={false} 
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
            <Bar dataKey="gross_profit" radius={[0, 6, 6, 0]} barSize={20}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}