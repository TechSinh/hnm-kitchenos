import type { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string;
  subValue?: string;
  icon: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  status?: 'safe' | 'warning' | 'critical';
}

export default function KPICard({ title, value, subValue, icon, status = 'safe' }: KPICardProps) {
  // Logic cảnh báo màu thông minh
  const getStatusColors = () => {
    switch (status) {
      case 'critical': return 'bg-red-50 border-red-200 text-red-600';
      case 'warning': return 'bg-amber-50 border-amber-200 text-amber-600';
      default: return 'bg-white border-slate-200 text-slate-800';
    }
  };

  const getValueColor = () => {
    switch (status) {
      case 'critical': return 'text-red-600 animate-pulse';
      case 'warning': return 'text-amber-600';
      default: return 'text-slate-900';
    }
  };

  return (
    <div className={`p-5 rounded-2xl shadow-sm border ${getStatusColors()} transition-all`}>
      <div className="flex justify-between items-start mb-2">
        <p className="text-sm font-medium opacity-80">{title}</p>
        <div className="p-2 bg-slate-100/50 rounded-lg">{icon}</div>
      </div>
      <p className={`text-3xl font-black ${getValueColor()}`}>{value}</p>
      {subValue && <p className="text-xs font-medium mt-2 opacity-70">{subValue}</p>}
    </div>
  );
}