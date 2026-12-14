import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Cloud, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { createKioskDb } from '../../lib/kioskDb';
import MobileWardDeliveryView from './MobileWardDeliveryView';

export default function StandaloneWardDeliveryPage({ kioskSession = null }) {
  const [exportDate, setExportDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [syncing, setSyncing] = useState(false);

  const handleSyncDeliveryToDrive = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const { data: orders, error: fetchErr } = await createKioskDb(kioskSession)
        .from('hnm_therapeutic_orders')
        .select(
          'id, order_date, meal_session, department, patient_name, room_bed, hospital_diet_code, diet_code, quantity, status, notes'
        )
        .eq('order_date', exportDate)
        .order('department', { ascending: true });

      if (fetchErr) throw fetchErr;
      const validOrders = (orders || []).filter(
        (o) => !['Cancelled', 'CANCELLED'].includes(String(o.status || ''))
      );
      if (!validOrders.length) {
        toast.warning(`Chưa có dữ liệu giao nhận suất ăn ngày ${exportDate} để lưu Drive.`);
        return;
      }

      const rows = validOrders.map((o, idx) => ({
        STT: idx + 1,
        'Ngày giao': exportDate.split('-').reverse().join('/'),
        'Khung bữa': o.meal_session || '',
        'Khoa phòng': o.department || '',
        'Bệnh nhân': o.patient_name || '',
        'Phòng / Giường': o.room_bed || '',
        'Mã chế độ': o.hospital_diet_code || o.diet_code || '',
        'Số suất': Number(o.quantity || 1),
        'Trạng thái bàn giao': o.status || '',
        'Ghi chú': o.notes || '',
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [
        { wch: 5 },
        { wch: 13 },
        { wch: 14 },
        { wch: 24 },
        { wch: 22 },
        { wch: 15 },
        { wch: 14 },
        { wch: 10 },
        { wch: 18 },
        { wch: 30 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'BienBanGiaoNhanKhoa');

      const base64Str = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      const dataUri = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64Str}`;
      const submitTime = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      const actor = kioskSession?.actor_name || 'Tổ giao nhận';
      const fileName = `BienBan_GiaoNhanKhoa_${exportDate}_${submitTime.replace(/:/g, 'h')}.xlsx`;

      const { data, error } = await supabase.functions.invoke('upload-drive-evidence', {
        body: {
          fileName,
          driveFolderName:
            kioskSession?.drive_folder_name ||
            kioskSession?.station_name ||
            'Tổ giao nhận khoa',
          station_code: kioskSession?.station_code || null,
          session_token: kioskSession?.session_token || null,
          streamType: 'DELIVERY_HANDOVER',
          streamLabel: 'Biên bản Tổ giao nhận khoa',
          reportDate: exportDate,
          submitTime,
          reportedBy: actor,
          recipientLabel: 'Điều dưỡng khoa & Kế toán',
          driveTargets: ['PERSONAL', 'COMPANY'],
          base64Data: dataUri,
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },
      });

      if (error || !data?.ok) {
        throw new Error(error?.message || data?.error || 'Không đẩy được file lên Google Drive');
      }
      toast.success('Đã lưu biên bản Tổ giao nhận khoa lên 2 Google Drive!');
    } catch (err) {
      toast.error('Lỗi đồng bộ Drive: ' + (err?.message || 'Không xác định'));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="bg-blue-950 text-white px-3 py-2 border-b border-blue-900 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs">
          <Calendar className="w-3.5 h-3.5 text-blue-300 shrink-0" />
          <span className="font-bold text-blue-100">Biên bản ngày:</span>
          <input aria-label="Chọn ngày"
            type="date"
            value={exportDate}
            onChange={(e) => setExportDate(e.target.value)}
            className="rounded bg-blue-900 border border-blue-700 px-2 py-0.5 text-xs font-bold text-white"
          />
        </div>

        <button
          type="button"
          onClick={handleSyncDeliveryToDrive}
          disabled={syncing}
          className="max-md:min-h-11 min-h-[32px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-xs font-black text-slate-950 inline-flex items-center gap-1.5"
        >
          <Cloud className="w-3.5 h-3.5" />
          <span>{syncing ? 'Đang lưu...' : 'Lưu biên bản lên 2 Drive'}</span>
        </button>
      </div>

      <MobileWardDeliveryView kioskSession={kioskSession} />
    </div>
  );
}