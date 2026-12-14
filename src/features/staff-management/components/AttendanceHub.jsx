// Gom Chấm công + OT: mot man hai tab (HR-1). Giu nguyen logic hai man con,
// route cu /hr/overtime van mo dung tab OT.
import React, { useState } from 'react';
import { ClipboardCheck, Clock } from 'lucide-react';
import AttendanceReconciliation from './AttendanceReconciliation';
import OTManager from './OTManager';

export default function AttendanceHub({ defaultTab = 'attendance' }) {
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
        <button type="button" className={btn(tab === 'attendance')} onClick={() => setTab('attendance')}>
          <ClipboardCheck size={16} /> Chấm công & chốt sổ
        </button>
        <button type="button" className={btn(tab === 'ot')} onClick={() => setTab('ot')}>
          <Clock size={16} /> Tăng ca (OT)
        </button>
      </div>
      {tab === 'attendance' ? <AttendanceReconciliation /> : <OTManager />}
    </div>
  );
}
