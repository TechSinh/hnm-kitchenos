// Gộp Lịch tuần + Phân ca theo ngày thành một màn hai tab (HR-1).
// Giữ nguyên logic hai màn con; route cũ /hr/shift-planner vẫn mở đúng tab Ngày.
import React, { useState } from 'react';
import { CalendarRange, CalendarDays } from 'lucide-react';
import ScheduleManager from './ScheduleManager';
import ShiftPlanner from '../staff-management/components/ShiftPlanner';

export default function ScheduleHub({ defaultTab = 'week' }) {
  const [tab, setTab] = useState(defaultTab);
  const btn = (active) =>
    `flex min-h-11 items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg border transition-colors ${
      active
        ? 'bg-blue-600 text-white border-blue-600'
        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
    }`;
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" className={btn(tab === 'week')} onClick={() => setTab('week')}>
          <CalendarRange size={16} /> Lịch tuần
        </button>
        <button type="button" className={btn(tab === 'day')} onClick={() => setTab('day')}>
          <CalendarDays size={16} /> Phân ca theo ngày
        </button>
      </div>
      {tab === 'week' ? <ScheduleManager /> : <ShiftPlanner />}
    </div>
  );
}
