import React from 'react';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { Target } from 'lucide-react';

export default function FoodCostGauge({ ratio = 0 }) {
  // Chuyển 0.325 -> 32.5
  const percent = Number((ratio * 100).toFixed(1));

  // 0% nghĩa là CHƯA CÓ DỮ LIỆU, không phải "đạt chuẩn" — không được khen khi chưa biết
  const noData = !ratio || percent === 0;

  let color = '#10b981'; // Xanh lá (Tốt)
  let label = 'Đạt chuẩn';
  if (noData) {
    color = '#94a3b8'; // Xám trung tính
    label = 'Chưa có dữ liệu';
  } else if (percent > 40) {
    color = '#ef4444'; // Đỏ (Xấu)
    label = 'Cảnh báo';
  } else if (percent > 35) {
    color = '#f59e0b'; // Vàng (Trung bình)
    label = 'Cần chú ý';
  }

  const data = [{ name: 'Food Cost', value: noData ? 0 : percent, fill: color }];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col h-full relative">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">Tỷ lệ giá vốn</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Mục tiêu: &lt; 35%</p>
        </div>
        <div className="bg-slate-50 p-1.5 rounded-lg text-slate-400">
          <Target size={16} />
        </div>
      </div>
      
      <div className="relative flex-1 min-h-[140px] mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart 
            cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" 
            barSize={12} data={data} startAngle={180} endAngle={0}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            <RadialBar background={{ fill: '#f1f5f9' }} dataKey="value" cornerRadius={10} />
          </RadialBarChart>
        </ResponsiveContainer>
        
        {/* Số hiển thị ở giữa */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-6">
          <span className="text-4xl font-black text-slate-800">{percent}%</span>
          <span className="text-xs font-bold mt-1 px-2 py-0.5 rounded-full bg-slate-100" style={{ color }}>
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}