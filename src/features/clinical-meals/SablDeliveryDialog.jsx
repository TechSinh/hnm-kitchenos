import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, Loader2, ShieldCheck, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getHandoffBreach, validateSablAction } from './sablDeliveryRules.mjs';
import { checkSablSkillQualification } from './sablGovernance.mjs';

const inputClass = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
const stateLabels = {
  READY: 'Sẵn sàng xuất bếp',
  DISPATCHED: 'Đã xuất bếp',
  IN_TRANSIT: 'Đang vận chuyển',
  HANDED_OFF: 'Đã bàn giao Điều dưỡng',
  WAITING_PATIENT: 'Đang chờ người bệnh',
  HANDOVER_TO_NURSE: 'Đã bàn giao Điều dưỡng bảo quản',
  DELIVERED: 'Đã phát tại giường',
  COLLECTED: 'Đã thu khay bẩn',
  RECALLED: 'Đã thu hồi toàn bộ',
};

const defaultLocalDateTime = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export default function SablDeliveryDialog({ order, onClose, onUpdated }) {
  const { user, role } = useAuth();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [skillCheck, setSkillCheck] = useState({ qualified: true, level: 2, warning: '' });
  const [supervisorConfirmed, setSupervisorConfirmed] = useState(false);

  const [form, setForm] = useState({
    dispatchTemp: '',
    vehicleCode: 'XE_03',
    cookingEndTime: defaultLocalDateTime(),
    route: `${order.department || ''}`,
    handoffTemp: '',
    nurseSignature: '',
    isPatientPresent: true,
    waitingMinutes: '0',
    patientName: order.patient_name || '',
    roomBedNumber: order.room_bed || '',
    dietCode: order.hospital_diet_code || order.diet_code || '',
    nurseNote: '',
    collectionVehicleCode: '',
  });

  const loadRecord = useCallback(async () => {
    setLoading(true);
    const [{ data, error }, skillResult] = await Promise.all([
      supabase.from('sabl_delivery_records').select('*').eq('order_id', order.id).maybeSingle(),
      checkSablSkillQualification(user?.id, role),
    ]);
    if (error) {
      toast.error(`Không tải được hồ sơ giao nhận SABL: ${error.message}`);
    } else {
      setRecord(data);
    }
    setSkillCheck(skillResult);
    setLoading(false);
  }, [order.id, user?.id, role]);

  useEffect(() => {
    loadRecord();
  }, [loadRecord]);

  const status = record?.status || 'READY';
  const action =
    status === 'READY'
      ? 'DISPATCH'
      : status === 'DISPATCHED'
      ? 'IN_TRANSIT'
      : status === 'IN_TRANSIT'
      ? 'HANDOFF'
      : ['HANDED_OFF', 'WAITING_PATIENT'].includes(status)
      ? 'BEDSIDE'
      : ['DELIVERED', 'HANDOVER_TO_NURSE'].includes(status)
      ? 'COLLECT'
      : null;

  const submit = async () => {
    if (!action) return;
    if (action === 'DISPATCH' && !skillCheck.qualified && !supervisorConfirmed) {
      toast.error('Nhân sự chưa đạt Kỹ năng "Chia suất bệnh lý" >= Cấp 2. Cần tích xác nhận giám sát của Tổ trưởng/Bếp trưởng.');
      return;
    }

    const payload =
      action === 'DISPATCH'
        ? {
            dispatchTemp: Number(form.dispatchTemp),
            vehicleCode: form.vehicleCode,
            vehicleType: 'CLEAN_SABL',
            cookingEndTime: form.cookingEndTime,
            dietCode: form.dietCode,
          }
        : action === 'IN_TRANSIT'
        ? { route: form.route }
        : action === 'HANDOFF'
        ? { handoffTemp: Number(form.handoffTemp), nurseSignature: form.nurseSignature }
        : action === 'BEDSIDE'
        ? {
            isPatientPresent: form.isPatientPresent,
            waitingMinutes: Number(form.waitingMinutes),
            patientName: form.patientName,
            roomBedNumber: form.roomBedNumber,
            dietCode: form.dietCode,
            nurseNote: form.nurseNote,
          }
        : {
            vehicleType: 'DIRTY_TRAY',
            vehicleCode: form.collectionVehicleCode,
            nurseNote: form.nurseNote,
          };

    const validationError = validateSablAction(action, payload, {
      ...order,
      diet_code: order.hospital_diet_code || order.diet_code,
    });
    if (validationError) {
      toast.error(validationError);
      return;
    }
    if (action === 'DISPATCH') {
      payload.cookingEndTime = new Date(payload.cookingEndTime).toISOString();
    }
    if (action === 'BEDSIDE' && !payload.isPatientPresent && payload.waitingMinutes > 15 && !payload.nurseNote.trim()) {
      toast.error('C_5.BV08-BM: Quá 15 phút phải ghi chú bàn giao Điều dưỡng.');
      return;
    }

    setSaving(true);
    try {
      const response = await supabase.rpc('fn_record_sabl_delivery', {
        p_order_id: order.id,
        p_action: action,
        p_payload: payload,
        p_idempotency_key: crypto.randomUUID(),
      });
      if (response.error) throw response.error;
      const data = response.data;
      if (!data?.ok) {
        toast.error(data?.message || 'Không thể cập nhật giao nhận SABL.');
      } else if (data.warning) {
        toast.warning(data.warning);
      } else if (action === 'HANDOFF') {
        toast.success('Đã bàn giao và ghi nhận xác nhận Điều dưỡng theo C_5.BV08-BM.');
      } else if (action === 'BEDSIDE' && data.status === 'HANDOVER_TO_NURSE') {
        toast.warning('Quá 15 phút: đã bàn giao Điều dưỡng bảo quản và ghi Sổ C_5.BV08-BM.');
      } else {
        toast.success('Đã cập nhật giao nhận SABL.');
      }
      await loadRecord();
      onUpdated();
    } catch (error) {
      toast.error(`Không cập nhật được giao nhận SABL: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handoffBreach =
    form.handoffTemp !== '' && record?.cooking_end_at ? getHandoffBreach(form.handoffTemp, record.cooking_end_at) : null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4">
      <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <header className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-emerald-300" />
            <div>
              <h2 className="font-bold">Giao nhận SABL — {order.patient_name}</h2>
              <p className="text-xs text-slate-300">
                {order.department} · {order.room_bed} · {order.hospital_diet_code || order.diet_code}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-4 p-5">
          {loading ? (
            <div className="py-8 text-center text-slate-500">Đang tải hồ sơ & kiểm tra ma trận kỹ năng...</div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">Trạng thái:</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      status === 'RECALLED' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {stateLabels[status] || status}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" /> Kỹ năng SABL: Cấp {skillCheck.level}/3
                </span>
              </div>

              {action === 'DISPATCH' && !skillCheck.qualified && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 space-y-2">
                  <p className="flex items-start gap-2 font-bold">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                    {skillCheck.warning}
                  </p>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={supervisorConfirmed}
                      onChange={(e) => setSupervisorConfirmed(e.target.checked)}
                    />
                    Xác nhận đã có Tổ trưởng SABL / Bếp trưởng kiểm tra định lượng & giám sát trực tiếp
                  </label>
                </div>
              )}

              {status === 'RECALLED' && (
                <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  Lô đã bị thu hồi. NCR C.5.01-BM đã được ghi và chuyển cảnh báo cho BEP_TRUONG.
                </div>
              )}

              {action === 'DISPATCH' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm">
                    Nhiệt độ xuất bếp (°C — Yêu cầu &ge; 60°C)
                    <input
                      className={inputClass}
                      type="number"
                      step="0.1"
                      value={form.dispatchTemp}
                      onChange={(e) => setForm({ ...form, dispatchTemp: e.target.value })}
                    />
                  </label>
                  <label className="text-sm">
                    Xe luồng sạch
                    <select aria-label="Chọn giá trị lọc"
                      className={inputClass}
                      value={form.vehicleCode}
                      onChange={(e) => setForm({ ...form, vehicleCode: e.target.value })}
                    >
                      {['XE_03', 'XE_04', 'XE_05', 'XE_06'].map((code) => (
                        <option key={code}>{code}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm sm:col-span-2">
                    Thời điểm kết thúc nấu
                    <input
                      className={inputClass}
                      type="datetime-local"
                      value={form.cookingEndTime}
                      onChange={(e) => setForm({ ...form, cookingEndTime: e.target.value })}
                    />
                  </label>
                </div>
              )}

              {action === 'IN_TRANSIT' && (
                <label className="block text-sm">
                  Tuyến giao / tầng / khoa
                  <input
                    className={inputClass}
                    value={form.route}
                    onChange={(e) => setForm({ ...form, route: e.target.value })}
                  />
                </label>
              )}

              {action === 'HANDOFF' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm">
                    Nhiệt độ bàn giao (°C — Yêu cầu &gt; 50°C)
                    <input
                      className={inputClass}
                      type="number"
                      step="0.1"
                      value={form.handoffTemp}
                      onChange={(e) => setForm({ ...form, handoffTemp: e.target.value })}
                    />
                  </label>
                  <label className="text-sm">
                    Điều dưỡng xác nhận (C_5.BV08-BM)
                    <input
                      className={inputClass}
                      value={form.nurseSignature}
                      onChange={(e) => setForm({ ...form, nurseSignature: e.target.value })}
                    />
                  </label>
                  {handoffBreach?.recalled && (
                    <p className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                      {handoffBreach.reason} Khi xác nhận, hệ thống sẽ chặn bàn giao, thu hồi lô và lập NCR.
                    </p>
                  )}
                </div>
              )}

              {action === 'BEDSIDE' && (
                <>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={form.isPatientPresent}
                      onChange={(e) => setForm({ ...form, isPatientPresent: e.target.checked })}
                    />
                    Người bệnh có mặt tại giường
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm">
                      Thời gian chờ (phút)
                      <input
                        className={inputClass}
                        type="number"
                        min="0"
                        value={form.waitingMinutes}
                        onChange={(e) => setForm({ ...form, waitingMinutes: e.target.value })}
                      />
                    </label>
                    <label className="text-sm">
                      Mã chế độ ăn đối chiếu
                      <input
                        className={inputClass}
                        value={form.dietCode}
                        onChange={(e) => setForm({ ...form, dietCode: e.target.value })}
                      />
                    </label>
                    <label className="text-sm">
                      Tên người bệnh
                      <input
                        className={inputClass}
                        value={form.patientName}
                        onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                      />
                    </label>
                    <label className="text-sm">
                      Buồng / giường
                      <input
                        className={inputClass}
                        value={form.roomBedNumber}
                        onChange={(e) => setForm({ ...form, roomBedNumber: e.target.value })}
                      />
                    </label>
                    <label className="text-sm sm:col-span-2">
                      Ghi chú bàn giao Điều dưỡng / C_5.BV08-BM
                      <textarea
                        className={inputClass}
                        value={form.nurseNote}
                        onChange={(e) => setForm({ ...form, nurseNote: e.target.value })}
                      />
                    </label>
                  </div>
                </>
              )}

              {action === 'COLLECT' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm">
                    Mã xe thu khay bẩn
                    <input
                      className={inputClass}
                      placeholder="Ví dụ: XE_BAN_01"
                      value={form.collectionVehicleCode}
                      onChange={(e) => setForm({ ...form, collectionVehicleCode: e.target.value })}
                    />
                  </label>
                  <p className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    Chỉ dùng xe DIRTY_TRAY; cấm XE_03–XE_06.
                  </p>
                </div>
              )}

              {!action && status !== 'RECALLED' && status !== 'COLLECTED' && (
                <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                  <CheckCircle className="mr-2 inline h-4 w-4" /> Chu trình giao nhận đã hoàn tất.
                </p>
              )}
            </>
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t bg-slate-50 p-4">
          <button type="button" onClick={onClose} className="max-md:min-h-11 rounded-lg border px-4 py-2 text-sm">
            Đóng
          </button>
          {action && !loading && (
            <button
              type="button"
              onClick={submit}
              disabled={saving}
              className="max-md:min-h-11 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
              {action === 'DISPATCH'
                ? 'Xác nhận xuất bếp'
                : action === 'IN_TRANSIT'
                ? 'Ghi nhận xe khởi hành'
                : action === 'HANDOFF'
                ? 'Xác nhận bàn giao khoa'
                : action === 'BEDSIDE'
                ? 'Đối chiếu và phát suất'
                : 'Xác nhận thu khay bẩn'}
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}