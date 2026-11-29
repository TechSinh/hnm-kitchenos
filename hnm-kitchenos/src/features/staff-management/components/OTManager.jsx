import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Plus, Loader2, CheckCircle2, XCircle, AlertTriangle, Lock } from 'lucide-react';
import { supabase } from '../../../lib/supabase';
import { toast } from 'sonner';
import { vietnamDate } from '../../../utils/vietnamDate.mjs';

async function checkAttendancePeriodLocked(workDateStr) {
  const cleanDate = String(workDateStr || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    return { isLocked: false, lockInfo: null };
  }
  const [yyyy, mm] = cleanDate.split('-');
  const candidates = [`${yyyy}-${mm}`, `${mm}/${yyyy}`];

  const { data, error } = await supabase
    .from('hnm_attendance_locks')
    .select('month_year, locked_at, locked_by')
    .in('month_year', candidates)
    .order('locked_at', { ascending: false })
    .limit(1);

  if (error) {
    throw error;
  }

  if (Array.isArray(data) && data.length > 0) {
    return { isLocked: true, lockInfo: data[0] };
  }
  return { isLocked: false, lockInfo: null };
}

export default function OTManager() {
  const [requests, setRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formPeriodLock, setFormPeriodLock] = useState({ isLocked: false, lockInfo: null });

  const [form, setForm] = useState({
    employee_id: '',
    ot_date: vietnamDate(),
    planned_hours: 2,
    ot_reason: '',
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [resReq, resEmp] = await Promise.all([
        supabase.from('hnm_overtime_requests').select('*').order('submitted_time', { ascending: false }),
        supabase.from('hnm_employees').select('employee_id, full_name').eq('status', 'ACTIVE'),
      ]);
      if (resReq.error) throw resReq.error;
      if (resEmp.error) throw resEmp.error;
      setRequests(resReq.data || []);
      setEmployees(resEmp.data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    let active = true;
    checkAttendancePeriodLocked(form.ot_date)
      .then((state) => {
        if (active) setFormPeriodLock(state);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [form.ot_date]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.employee_id || !form.ot_reason.trim()) {
      return toast.warning('Vui lòng chọn nhân viên và nhập lý do OT!');
    }

    setSaving(true);
    try {
      const lockCheck = await checkAttendancePeriodLocked(form.ot_date);
      if (lockCheck.isLocked) {
        setFormPeriodLock(lockCheck);
        toast.error(
          `Kỳ công ${lockCheck.lockInfo?.month_year || form.ot_date.slice(0, 7)} đã khóa sổ, không thể tạo yêu cầu OT.`
        );
        return;
      }

      const { error } = await supabase.from('hnm_overtime_requests').insert({
        employee_id: form.employee_id,
        ot_date: form.ot_date,
        planned_hours: Number(form.planned_hours),
        ot_reason: form.ot_reason.trim(),
        submitted_time: new Date().toISOString(),
      });

      if (error) throw error;

      toast.success('Đã gửi yêu cầu OT thành công!');
      setForm({ ...form, employee_id: '', ot_reason: '' });
      fetchData();
    } catch (err) {
      toast.error('Lỗi: ' + err.message, { duration: 6000 });
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (reqItem) => {
    try {
      const lockCheck = await checkAttendancePeriodLocked(reqItem.ot_date);
      if (lockCheck.isLocked) {
        toast.error(
          `Kỳ công ${lockCheck.lockInfo?.month_year || String(reqItem.ot_date).slice(0, 7)} đã khóa sổ, không thể duyệt OT.`
        );
        return;
      }

      const { error } = await supabase
        .from('hnm_overtime_requests')
        .update({ approval_status: 'APPROVED' })
        .eq('ot_request_id', reqItem.ot_request_id);
      if (error) throw error;
      toast.success('Đã duyệt phiếu OT.');
      fetchData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center">
        <Loader2 className="animate-spin mx-auto text-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Clock className="text-blue-600 w-7 h-7" /> Quản lý Tăng ca (OT - TL.02)
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Hệ thống chặn duyệt OT hồi tố và chặn thay đổi trên kỳ công đã khóa.
        </p>
      </div>

      {formPeriodLock.isLocked && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-center gap-2.5 text-sm font-semibold">
          <Lock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            Kỳ công {formPeriodLock.lockInfo?.month_year || form.ot_date.slice(0, 7)} đã khóa sổ — không thể gửi yêu cầu OT mới cho ngày này.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: FORM ĐĂNG KÝ */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 p-5 h-fit">
          <h2 className="font-bold text-slate-800 mb-4">Tạo Yêu cầu OT</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-600 uppercase mb-1 block">Nhân viên</label>
              <select
                value={form.employee_id}
                onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                className="w-full border rounded-lg p-2 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Chọn nhân viên --</option>
                {employees.map((emp) => (
                  <option key={emp.employee_id} value={emp.employee_id}>
                    {emp.full_name} ({emp.employee_id})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase mb-1 block">Ngày OT</label>
                <input
                  type="date"
                  min={vietnamDate()}
                  value={form.ot_date}
                  onChange={(e) => setForm({ ...form, ot_date: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase mb-1 block">Số giờ OT</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={form.planned_hours}
                  onChange={(e) => setForm({ ...form, planned_hours: e.target.value })}
                  className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 uppercase mb-1 block">Lý do OT</label>
              <textarea
                rows="3"
                value={form.ot_reason}
                onChange={(e) => setForm({ ...form, ot_reason: e.target.value })}
                className="w-full border rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="VD: Nấu bù suất ăn, dọn dẹp kho..."
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={saving || formPeriodLock.isLocked}
              className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="animate-spin w-4 h-4" /> : <Plus className="w-4 h-4" />} Gửi Yêu cầu
            </button>
          </form>
        </div>

        {/* CỘT PHẢI: DANH SÁCH YÊU CẦU */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 bg-slate-800 text-white font-bold">Lịch sử Yêu cầu OT</div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600">
              <tr>
                <th className="p-3">Ngày OT</th>
                <th className="p-3">Nhân viên</th>
                <th className="p-3 text-center">Số giờ</th>
                <th className="p-3">Lý do</th>
                <th className="p-3 text-center">Trạng thái</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-slate-500">
                    Chưa có yêu cầu OT nào.
                  </td>
                </tr>
              ) : (
                requests.map((req) => {
                  const emp = employees.find((e) => e.employee_id === req.employee_id);
                  const isPast = new Date(req.ot_date) < new Date(vietnamDate());
                  const isRejected = req.approval_status === 'REJECTED_AUTOMATICALLY';

                  return (
                    <tr key={req.ot_request_id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold">{new Date(req.ot_date).toLocaleDateString('vi-VN')}</td>
                      <td className="p-3">{emp?.full_name || req.employee_id}</td>
                      <td className="p-3 text-center font-bold text-blue-600">{req.planned_hours}h</td>
                      <td className="p-3 text-slate-500 truncate max-w-[150px]" title={req.ot_reason}>
                        {req.ot_reason}
                      </td>
                      <td className="p-3 text-center">
                        {req.approval_status === 'APPROVED' && (
                          <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs font-bold flex items-center justify-center gap-1 w-max mx-auto">
                            <CheckCircle2 size={12} /> Đã duyệt
                          </span>
                        )}
                        {req.approval_status === 'PENDING' && (
                          <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded text-xs font-bold flex items-center justify-center gap-1 w-max mx-auto">
                            <Clock size={12} /> Chờ duyệt
                          </span>
                        )}
                        {(req.approval_status === 'REJECTED' || isRejected) && (
                          <span className="px-2 py-1 bg-rose-100 text-rose-700 rounded text-xs font-bold flex items-center justify-center gap-1 w-max mx-auto">
                            <XCircle size={12} /> Từ chối
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        {req.approval_status === 'PENDING' && !isPast && (
                          <button
                            onClick={() => handleApprove(req)}
                            className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded font-bold hover:bg-emerald-100 text-xs"
                          >
                            Duyệt
                          </button>
                        )}
                        {req.approval_status === 'PENDING' && isPast && (
                          <span className="text-[10px] text-rose-500 font-bold italic flex items-center gap-1 justify-end">
                            <AlertTriangle size={12} /> Quá hạn duyệt
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}