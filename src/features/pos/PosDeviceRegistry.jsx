import { useEffect, useRef, useState } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { createPosDevice, readPosDevice, savePosDevice } from './posDevice.mjs';

export default function PosDeviceRegistry() {
  const [devices, setDevices] = useState([]);
  const [recovery] = useState(() => {
    try { return { device: readPosDevice(localStorage), error: '' }; }
    catch (failure) { return { device: null, error: `Không đọc được thiết bị POS: ${failure.message}` }; }
  });
  const [device, setDevice] = useState(recovery.device);
  const [name, setName] = useState(recovery.device?.name || '');
  const [floor, setFloor] = useState(String(recovery.device?.floor || 2));
  const [recoveryDeviceId, setRecoveryDeviceId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(recovery.error);
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);

  const load = async () => {
    try {
      const { data, error: failure } = await supabase.rpc('fn_list_pos_devices');
      if (failure) throw failure;
      setDevices(data || []);
      setError('');
    } catch (failure) {
      setError(`Không tải được danh mục POS: ${failure instanceof Error ? failure.message : String(failure?.message || failure)}`);
    }
  };

  useEffect(() => {
    if (isMockDataEnabled) return undefined;
    let active = true;
    supabase.rpc('fn_list_pos_devices').then(({ data, error: failure }) => {
      if (!active) return;
      if (failure) setError(`Không tải được danh mục POS: ${failure.message}`);
      else { setDevices(data || []); setError(''); }
    }).catch(failure => {
      if (active) setError(`Không tải được danh mục POS: ${failure instanceof Error ? failure.message : String(failure)}`);
    });
    return () => { active = false; };
  }, []);

  const register = async event => {
    event.preventDefault();
    if (inFlight.current) return;
    if (device?.confirmed) return;
    if (!name.trim()) { setError('Nhập tên thiết bị POS.'); return; }
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const request = device || createPosDevice(crypto, name, Number(floor));
      if (!device) {
        savePosDevice(localStorage, request);
        setDevice(request);
      }
      const { error: failure } = request.recovery
        ? await supabase.rpc('fn_recover_pos_device', { p_id: request.id, p_secret: request.secret })
        : await supabase.rpc('fn_enroll_pos_device', {
          p_id: request.id, p_name: request.name, p_floor: request.floor, p_secret: request.secret,
        });
      if (failure) throw failure;
      const confirmed = { ...request, confirmed: true };
      savePosDevice(localStorage, confirmed);
      setDevice(confirmed);
      setMessage('Đã liên kết trình duyệt này với thiết bị POS.');
      await load();
    } catch (failure) {
      setError(`Không xác nhận được đăng ký: ${failure.message}. Giữ nguyên thông tin để gửi lại; kiểm tra danh mục trước khi tạo yêu cầu mới.`);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const recover = async event => {
    event.preventDefault();
    const selected = devices.find(item => item.id === recoveryDeviceId);
    if (!selected || inFlight.current || device?.confirmed) return;
    try {
      const request = { ...createPosDevice(crypto, selected.device_name, selected.floor), id: selected.id, recovery: true };
      savePosDevice(localStorage, request);
      setDevice(request);
      setName(request.name);
      setFloor(String(request.floor));
      setError('');
      setMessage('Đã lưu yêu cầu khôi phục trong trình duyệt; đang xác nhận với máy chủ.');
      inFlight.current = true;
      setBusy(true);
      const { error: failure } = await supabase.rpc('fn_recover_pos_device', {
        p_id: request.id, p_secret: request.secret,
      });
      if (failure) throw failure;
      const confirmed = { ...request, confirmed: true, recovery: false };
      savePosDevice(localStorage, confirmed);
      setDevice(confirmed);
      setMessage('Đã khôi phục liên kết. Có thể dùng thiết bị này sau khi tải lại POS.');
    } catch (failure) {
      setError(`Không xác nhận được khôi phục: ${failure.message || String(failure)}. Giữ nguyên yêu cầu đang chờ và bấm gửi lại; không tạo yêu cầu mới.`);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  return <section className="space-y-3 rounded border bg-white p-4">
    <h2 className="font-bold">Danh mục thiết bị POS</h2>
    <p className="text-sm text-amber-800">ADMIN liên kết từng trình duyệt với một tầng. Xóa dữ liệu trình duyệt có thể mất liên kết; thiết bị chưa xác nhận đồng bộ và không dùng danh mục này làm căn cứ chốt sổ.</p>
    {isMockDataEnabled ? <p>Mock Data chưa hỗ trợ danh mục thiết bị phía máy chủ.</p> : <>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {message && <p role="status">{message}</p>}
      <button type="button" onClick={load} disabled={busy} className="rounded border px-3 py-1">Tải lại danh mục</button>
      <ul>{devices.map(device => <li key={device.id}>{device.device_name} — T{device.floor} · {device.id}</li>)}</ul>
      {device?.confirmed ? <p>Trình duyệt này: {device.name} — T{device.floor} · {device.id}</p> : device?.recovery ? <>
        <p>Yêu cầu khôi phục đang chờ cho {device.name} — T{device.floor}. Gửi lại sẽ dùng đúng khóa đã lưu trong trình duyệt.</p>
        <button type="button" onClick={register} disabled={busy} className="rounded bg-amber-700 px-3 py-2 text-white">Gửi lại yêu cầu khôi phục</button>
      </> :
        <form onSubmit={register} className="space-y-2 border-t pt-2">
          <label className="block">Tên thiết bị<input maxLength={100} disabled={busy || Boolean(device)} value={name} onChange={event => setName(event.target.value)} className="block w-full rounded border p-2" /></label>
          <label className="block">Tầng<select disabled={busy || Boolean(device)} value={floor} onChange={event => setFloor(event.target.value)} className="ml-2 rounded border p-2"><option value="2">T2</option><option value="4">T4</option></select></label>
          {device && <p className="text-xs">Yêu cầu đang chờ: {device.id}</p>}
          <button disabled={busy || Boolean(recovery.error)} className="rounded bg-blue-700 px-3 py-2 text-white">{device ? 'Gửi lại yêu cầu liên kết' : 'Liên kết trình duyệt này'}</button>
        </form>}
      {!device?.confirmed && !device?.recovery && <form onSubmit={recover} className="space-y-2 border-t pt-3">
        <h3 className="font-semibold">Khôi phục trình duyệt bị mất liên kết</h3>
        <p className="text-sm text-slate-600">ADMIN chọn đúng thiết bị đã đăng ký. Máy chủ sẽ đổi khóa cũ; POS khác dùng khóa cũ sẽ phải liên kết lại. Không chọn nếu chưa xác minh thiết bị vật lý.</p>
        <label className="block text-sm">Thiết bị đã đăng ký<select required value={recoveryDeviceId} onChange={event => setRecoveryDeviceId(event.target.value)} disabled={busy || devices.length === 0} className="mt-1 w-full rounded border p-2"><option value="">Chọn thiết bị cần khôi phục</option>{devices.map(item => <option key={item.id} value={item.id}>{item.device_name} — T{item.floor} · {item.id}</option>)}</select></label>
        <button disabled={busy || !recoveryDeviceId} className="rounded border border-amber-700 px-3 py-2 font-semibold text-amber-800">Tạo khóa mới và khôi phục</button>
      </form>}
    </>}
  </section>;
}
