import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { formatThawNote, validatePrep, validateThaw } from './foodSafetyRules.mjs';
import { getMockLogs, saveMockLog } from './foodSafetyMockStore.mjs';

const input = 'w-full rounded-lg border border-slate-300 px-3 py-2';
const defaults = {
  ingredient: '', method: 'REFRIGERATOR_0_5C', start: '', end: '', temperature: '',
  bottomShelf: false, sealedContainer: false, sealedBag: false, cookImmediately: false, bulkBatch: false,
  roomTemp: false, unsealedWater: false, mixedCooked: false, refrozen: false, indefiniteWait: false, bansConfirmed: false,
  color: 'XANH_LA', zone: 'ZONE_SO_CHE', handwashed: false, glovesChanged: false,
  wash1: false, wash2: false, wash3: false, runningWater: false, stagnantWater: false,
  seafoodZone: false, drained: false, waitMinutes: '', fruitStorage: 'ROOM', fruitTemp: ''
};
const methods = { REFRIGERATOR_0_5C: 'Tủ mát 0–5°C', RUNNING_WATER_UNDER_21C: 'Nước chảy dưới 21°C', MICROWAVE_IMMEDIATE_COOK: 'Vi sóng, nấu ngay' };
const colors = { XANH_LA: 'Xanh lá — rau củ', VANG: 'Vàng — thịt sống', XANH_BIEN: 'Xanh biển — hải sản', DO: 'Đỏ — hoa quả đã cắt', TRANG: 'Trắng — đồ chín', GHI: 'Ghi — đồ chín' };
const zones = { ZONE_SO_CHE: 'Khu sơ chế', ZONE_NAU: 'Khu nấu', ZONE_CHIA_SUAT: 'Khu chia suất' };

export default function FoodPreparationLog() {
  const [type, setType] = useState('THAW');
  const [form, setForm] = useState(defaults);
  const [logs, setLogs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const set = (name, value) => { setForm(current => ({ ...current, [name]: value })); setKey(crypto.randomUUID()); };
  const text = (name, title, kind = 'text') => (
    <label className="block text-sm font-medium">{title}
      <input className={input} type={kind} step={kind === 'number' ? 'any' : undefined} value={form[name]} onChange={event => set(name, event.target.value)} />
    </label>
  );
  const check = (name, title) => (
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form[name]} onChange={event => set(name, event.target.checked)} />{title}</label>
  );
  const select = (name, title, options) => (
    <label className="block text-sm font-medium">{title}
      <select className={input} value={form[name]} onChange={event => set(name, event.target.value)}>
        {Object.entries(options).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
      </select>
    </label>
  );
  const load = async () => {
    if (isMockDataEnabled) { setLogs(getMockLogs().reverse()); return; }
    const { data, error } = await supabase.from('hnm_food_safety_logs').select('*').order('created_at', { ascending: false }).limit(100);
    if (error) toast.error(`Không tải được nhật ký SOP: ${error.message}`); else setLogs(data || []);
  };
  useEffect(() => { load(); }, []);

  const save = async event => {
    event.preventDefault();
    const validation = type === 'THAW' ? validateThaw(form) : validatePrep(form);
    if (validation) { toast.error(validation); return; }
    const data = type === 'THAW' ? { ...form, start: new Date(form.start).toISOString(), end: new Date(form.end).toISOString() } : form;
    setSaving(true);
    try {
      let note;
      if (isMockDataEnabled) {
        note = type === 'THAW'
          ? formatThawNote(form.method, data.start, data.end)
          : Number(form.waitMinutes) > 30 ? 'Cảnh báo SOP C.2.05: tồn đọng quá 30 phút' : null;
        saveMockLog({ id: key, type, data, note });
      } else {
        const response = await supabase.rpc('fn_record_food_safety_log', { p_key: key, p_type: type, p_data: data });
        if (response.error) throw response.error;
        note = response.data?.note;
      }
      if (type === 'PREP' && Number(form.waitMinutes) > 30) toast.warning(note);
      else toast.success('Đã ghi nhật ký an toàn thực phẩm.');
      setForm(defaults); setKey(crypto.randomUUID()); await load();
    } catch (error) { toast.error(`Không lưu được nhật ký: ${error.message}`); }
    finally { setSaving(false); }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      <h1 className="text-2xl font-bold text-slate-800">Nhật ký Rã đông &amp; Sơ chế</h1>
      {isMockDataEnabled && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">MOCK DATA — chỉ lưu trong bộ nhớ; tải lại trang sẽ xóa nhật ký mẫu.</p>}
      <div className="flex gap-2">
        <button disabled={saving} className={`rounded-lg px-4 py-2 ${type === 'THAW' ? 'bg-blue-700 text-white' : 'bg-white border'}`} onClick={() => { setType('THAW'); setKey(crypto.randomUUID()); }}>Rã đông C.2.04</button>
        <button disabled={saving} className={`rounded-lg px-4 py-2 ${type === 'PREP' ? 'bg-blue-700 text-white' : 'bg-white border'}`} onClick={() => { setType('PREP'); setKey(crypto.randomUUID()); }}>Sơ chế C.2.05</button>
      </div>
      <form onSubmit={save} className="space-y-4 rounded-xl border bg-white p-5">
        {text('ingredient', 'Tên nguyên liệu / thực phẩm')}
        {type === 'THAW' ? <>
          {select('method', 'Phương pháp', methods)}
          <div className="grid gap-3 md:grid-cols-2">{text('start', 'Giờ bắt đầu', 'datetime-local')}{text('end', 'Giờ kết thúc', 'datetime-local')}</div>
          {form.method !== 'MICROWAVE_IMMEDIATE_COOK' && text('temperature', 'Nhiệt độ (°C)', 'number')}
          {form.method === 'REFRIGERATOR_0_5C' && <>{check('bottomShelf', 'Đặt ở ngăn dưới cùng')}{check('sealedContainer', 'Đựng trong thùng kín')}</>}
          {form.method === 'RUNNING_WATER_UNDER_21C' && check('sealedBag', 'Bọc kín trong túi')}
          {form.method !== 'REFRIGERATOR_0_5C' && check('cookImmediately', 'Nấu ngay sau rã đông')}
          {form.method === 'MICROWAVE_IMMEDIATE_COOK' && check('bulkBatch', 'Lô lớn (không được phép)')}
          <fieldset className="space-y-2 rounded-lg border border-red-200 p-3"><legend className="font-bold text-red-700">5 lệnh cấm — tích nếu có vi phạm</legend>
            {check('roomTemp', 'Rã đông ở nhiệt độ phòng')}{check('unsealedWater', 'Ngâm nước không bọc kín')}
            {check('mixedCooked', 'Để lẫn thực phẩm chín')}{check('refrozen', 'Cấp đông lại')}{check('indefiniteWait', 'Để chờ vô thời hạn')}
            {check('bansConfirmed', 'Tôi đã kiểm tra và xác nhận cả 5 lệnh cấm')}
          </fieldset>
        </> : <>
          <div className="grid gap-3 md:grid-cols-2">{select('color', 'Mã màu dụng cụ', colors)}{select('zone', 'Khu vực', zones)}</div>
          {check('handwashed', 'Đã rửa tay 6 bước')}{check('glovesChanged', 'Đã thay găng khi đổi nhóm thực phẩm')}
          {form.color === 'XANH_LA' && <>{check('wash1', 'Rửa thô')}{check('wash2', 'Ngâm khử khuẩn')}{check('wash3', 'Rửa lại nước sạch')}</>}
          {form.color === 'VANG' && <>{check('runningWater', 'Rửa bằng nước chảy')}{check('stagnantWater', 'Ngâm nước đọng (không được phép)')}</>}
          {form.color === 'XANH_BIEN' && <>{check('seafoodZone', 'Khu hải sản riêng')}{check('drained', 'Đã để ráo')}</>}
          {form.color === 'DO' && <>{select('fruitStorage', 'Bảo quản hoa quả', { ROOM: 'Nhiệt độ phòng', CHILLED: 'Tủ mát 0–5°C' })}{form.fruitStorage === 'CHILLED' && text('fruitTemp', 'Nhiệt độ tủ mát (°C)', 'number')}</>}
          {text('waitMinutes', 'Thời gian chờ sau sơ chế (phút)', 'number')}
          {Number(form.waitMinutes) > 30 && <p role="alert" className="font-bold text-red-700">Cảnh báo: tồn đọng quá 30 phút theo SOP C.2.05.</p>}
        </>}
        <button disabled={saving} className="rounded-lg bg-emerald-700 px-5 py-2 font-bold text-white disabled:opacity-50">{saving ? 'Đang lưu…' : 'Lưu nhật ký'}</button>
      </form>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="mb-3 font-bold">Nhật ký đã ghi</h2>
        {logs.length === 0 ? <p className="text-sm text-slate-500">Chưa có nhật ký.</p> : logs.map(log => (
          <div key={log.id} className="border-t py-3 text-sm">
            <strong>{log.log_type === 'THAW' ? 'Rã đông' : 'Sơ chế'} — {log.data.ingredient}</strong>
            <p>{log.note || 'Đã ghi nhận'} · {new Date(log.created_at).toLocaleString('vi-VN')}</p>
            <details className="mt-2">
              <summary className="cursor-pointer font-medium text-blue-700">Xem thông tin đã ghi</summary>
              {log.log_type === 'THAW' ? (
                <div className="mt-2 space-y-1">
                  <p>Phương pháp: {methods[log.data.method]}</p>
                  <p>Bắt đầu: {new Date(log.data.start).toLocaleString('vi-VN')} · Kết thúc: {new Date(log.data.end).toLocaleString('vi-VN')}</p>
                  {log.data.method !== 'MICROWAVE_IMMEDIATE_COOK' && <p>Nhiệt độ: {log.data.temperature}°C</p>}
                  <p>Đã xác nhận không vi phạm 5 lệnh cấm SOP C.2.04.</p>
                </div>
              ) : (
                <div className="mt-2 space-y-1">
                  <p>Dụng cụ: {colors[log.data.color]} · Khu vực: {zones[log.data.zone]}</p>
                  <p>Thời gian chờ: {log.data.waitMinutes} phút · Đã xác nhận rửa tay và thay găng.</p>
                  {log.data.color === 'DO' && <p>Bảo quản: {log.data.fruitStorage === 'ROOM' ? 'Nhiệt độ phòng' : `Tủ mát ${log.data.fruitTemp}°C`}</p>}
                </div>
              )}
            </details>
          </div>
        ))}
      </section>
    </div>
  );
}
