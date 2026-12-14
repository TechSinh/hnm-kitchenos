import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ChefHat, Clock3, RefreshCw, ShoppingCart } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { vietnamDate } from '../../utils/vietnamDate.mjs';

function dayBounds(date) {
  const start = new Date(`${date}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 86400000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export default function PosAndKitchenHub() {
  const [date, setDate] = useState(vietnamDate());
  const [sales, setSales] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { start, end } = dayBounds(date);
      const [salesResult, batchesResult] = await Promise.all([
        supabase.from('sales_transactions')
          .select('id,total_gross_amount,status,floor,location,created_at', { count: 'exact' })
          .eq('status', 'COMPLETED').gte('created_at', start).lt('created_at', end)
          .order('created_at', { ascending: false }),
        supabase.from('production_batches')
          .select('batch_id,dish_name,phase,target_qty,delivered_qty,quantity,status,deadline,batch_date,updated_at', { count: 'exact' })
          .eq('batch_date', date).order('updated_at', { ascending: false }),
      ]);
      if (salesResult.error) throw new Error(`POS: ${salesResult.error.message}`);
      if (batchesResult.error) throw new Error(`Lệnh nấu: ${batchesResult.error.message}`);
      if (salesResult.count !== salesResult.data?.length || batchesResult.count !== batchesResult.data?.length) {
        throw new Error('Dữ liệu bị phân trang hoặc tải chưa đủ; không hiển thị tổng một phần.');
      }
      if (salesResult.data.some(row => row.total_gross_amount == null || !Number.isFinite(Number(row.total_gross_amount)))) {
        throw new Error('Giao dịch POS thiếu giá trị doanh thu hợp lệ.');
      }
      setSales(salesResult.data || []);
      setBatches(batchesResult.data || []);
      setLastUpdated(new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }));
    } catch (error) {
      setSales([]);
      setBatches([]);
      setLastUpdated('');
      setLoadError(error.message || 'Không thể tải dữ liệu điều phối.');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    const timer = setTimeout(() => { void fetchData(); }, 0);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const salesByPoint = useMemo(() => {
    const groups = new Map();
    for (const sale of sales) {
      const key = sale.location?.trim() || (sale.floor ? `Tầng ${sale.floor}` : 'Chưa gán điểm bán');
      const row = groups.get(key) || { name: key, floor: sale.floor, revenue: 0, count: 0, latest: sale.created_at };
      row.revenue += Number(sale.total_gross_amount);
      row.count += 1;
      if (Date.parse(sale.created_at) > Date.parse(row.latest)) row.latest = sale.created_at;
      groups.set(key, row);
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [sales]);

  const revenue = sales.reduce((sum, row) => sum + Number(row.total_gross_amount), 0);
  const produced = batches.reduce((sum, row) => sum + Number(row.delivered_qty || 0), 0);
  const target = batches.reduce((sum, row) => sum + Number(row.target_qty || row.quantity || 0), 0);
  const formatVND = value => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
  const formatQuantity = value => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value);

  return <div className="mx-auto max-w-7xl space-y-6 pb-10">
    <header className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-xl md:p-8">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-300/10 px-3 py-1 text-xs font-semibold text-blue-200"><Activity size={14} /> ĐIỀU PHỐI VẬN HÀNH · DỮ LIỆU MÁY CHỦ</div>
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">Trung tâm POS & Bếp vệ tinh</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">Theo dõi giao dịch POS theo điểm bán và tiến độ lệnh nấu đã ghi trong ngày. Đây là màn hình giám sát, không gửi lệnh điều khiển tới thiết bị.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="text-xs text-slate-300">Ngày vận hành<input aria-label="Ngày vận hành" type="date" value={date} onChange={event => setDate(event.target.value)} className="ml-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-sm text-white" /></label>
          <button type="button" onClick={() => void fetchData()} disabled={loading} className="max-md:min-h-11 inline-flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-blue-400 disabled:opacity-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Làm mới</button>
        </div>
      </div>
    </header>

    {loadError && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">Không thể xác nhận dữ liệu đầy đủ: {loadError}</p>}

    <section className="grid gap-4 md:grid-cols-3">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Doanh thu POS hoàn thành</p><p className="mt-2 text-2xl font-black text-slate-900">{loading || loadError ? '—' : formatVND(revenue)}</p><p className="mt-1 text-xs text-slate-500">{sales.length} giao dịch · {date}</p></article>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Lệnh nấu Bếp B1</p><p className="mt-2 text-2xl font-black text-slate-900">{loading || loadError ? '—' : batches.length}</p><p className="mt-1 text-xs text-slate-500">{formatQuantity(produced)} suất đã giao / {formatQuantity(target)} suất chỉ tiêu</p></article>
      <article className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-amber-800">Đồng bộ thiết bị / chốt ca</p><p className="mt-2 text-lg font-black text-amber-950">Chưa xác nhận</p><p className="mt-1 text-xs text-amber-900">Tổng doanh thu không thay thế xác nhận đồng bộ mọi thiết bị hay chốt sổ.</p></article>
    </section>

    <div className="grid gap-6 xl:grid-cols-5">
      <section className="space-y-4 xl:col-span-3">
        <div className="flex items-center justify-between"><div><h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><ShoppingCart className="text-blue-700" size={20} /> Điểm bán POS</h2><p className="text-sm text-slate-500">Nhóm theo location/tầng được lưu trên giao dịch; không đại diện tình trạng online của thiết bị.</p></div></div>
        {loading ? <p role="status" className="rounded-xl border bg-white p-5">Đang tải giao dịch…</p> : salesByPoint.length === 0 ? <p className="rounded-xl border bg-white p-5 text-sm text-slate-600">Không có giao dịch hoàn thành trong ngày đã chọn.</p> : <div className="grid gap-3 md:grid-cols-2">{salesByPoint.map(point => <article key={point.name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-start justify-between"><div><p className="font-bold text-slate-900">{point.name}</p><p className="mt-1 text-xs text-slate-500">{point.floor ? `Tầng ${point.floor}` : 'Chưa gán tầng'}</p></div><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">{point.count} đơn</span></div><p className="mt-4 text-xl font-black text-blue-800">{formatVND(point.revenue)}</p><p className="mt-2 flex items-center gap-1 text-xs text-slate-500"><Clock3 size={13} /> Giao dịch mới nhất {new Date(point.latest).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p></article>)}</div>}
        <div className="flex flex-wrap gap-2"><Link to="/pos-canteen" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Mở POS T2</Link><Link to="/pos-canteen-t4" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Mở POS T4</Link><Link to="/canteen-shift" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Tiến độ & ảnh chụp đối soát</Link></div>
      </section>

      <section className="space-y-4 xl:col-span-2">
        <div><h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><ChefHat className="text-orange-700" size={20} /> Bếp trung tâm / vệ tinh</h2><p className="text-sm text-slate-500">Chỉ hiển thị lệnh sản xuất thực tế; chưa có phân công hoặc điều khiển bếp vệ tinh.</p></div>
        {loading ? <p role="status" className="rounded-xl border bg-white p-5">Đang tải lệnh nấu…</p> : batches.length === 0 ? <p className="rounded-xl border bg-white p-5 text-sm text-slate-600">Không có lệnh nấu trong ngày đã chọn.</p> : <div className="space-y-3">{batches.map(batch => {
          const batchTarget = Number(batch.target_qty || batch.quantity || 0);
          const delivered = Number(batch.delivered_qty || 0);
          const percent = batchTarget > 0 ? Math.min(100, Math.max(0, delivered / batchTarget * 100)) : null;
          return <article key={batch.batch_id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{batch.dish_name || 'Lệnh chưa có tên món'}</h3><p className="mt-1 text-xs text-slate-500">{batch.phase || 'Chưa phân ca'} · Mã {batch.batch_id}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">{batch.status || 'Chưa có trạng thái'}</span></div><div className="mt-3 flex justify-between text-xs text-slate-600"><span>Đã giao: {delivered}</span><span>Mục tiêu: {batchTarget || 'Chưa đặt'}</span></div>{percent == null ? <p className="mt-2 text-xs text-amber-800">Thiếu số lượng mục tiêu để tính tiến độ.</p> : <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500" style={{ width: `${percent}%` }} /></div>}<p className="mt-2 text-right text-xs text-slate-500">{percent == null ? '—' : `${percent.toFixed(0)}%`}{batch.deadline ? ` · Hạn ${String(batch.deadline).slice(0, 5)}` : ''}</p></article>;
        })}</div>}
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><AlertTriangle className="mr-1 inline" size={14} /> Không có trạng thái online hoặc lệnh từ xa đáng tin cậy; chưa xác minh đồng bộ toàn ca và chưa hỗ trợ điều khiển, mở POS hoặc chốt ca từ màn hình này.</div>
        <Link to="/b1-routing" className="inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800">Mở điều hành Bếp B1</Link>
      </section>
    </div>
    {lastUpdated && <p className="text-right text-xs text-slate-400">Tải dữ liệu lúc {lastUpdated} (giờ Việt Nam)</p>}
  </div>;
}
