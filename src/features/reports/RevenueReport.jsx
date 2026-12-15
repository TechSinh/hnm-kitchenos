import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Upload, AlertTriangle, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { parseRevenueRows, toBatches } from './revenueImport.mjs';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const vnd = n => `${Math.round(Number(n) || 0).toLocaleString('vi-VN')} đ`;
const dmy = iso => iso.split('-').reverse().join('/');

const Table = ({ title, head, rows }) => (
  <section className="rounded-xl border border-slate-200 bg-white p-4">
    <h2 className="mb-2 font-semibold text-slate-800">{title}</h2>
    <div className="overflow-x-auto"><table className="w-full text-sm">
      <thead><tr className="border-b text-left text-slate-500">{head.map(h => <th key={h} className="py-1 pr-3">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="border-b last:border-0">{r.map((c, j) => <td key={j} className="py-1 pr-3">{c}</td>)}</tr>)}</tbody>
    </table></div>
  </section>
);

export default function RevenueReport() {
  const { role } = useAuth();
  const canImport = role === 'ADMIN' || role === 'FINANCE';
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc('fn_revenue_report', { p_from: null, p_to: null });
    if (error) toast.error(`Không tải được báo cáo: ${error.message}`); else setReport(data);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const onFile = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return toast.error('File quá lớn (tối đa 10 MB).');
    setImporting(true);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const sheet = wb.Sheets['Dữ liệu gộp'];
      if (!sheet) throw new Error('Không có sheet "Dữ liệu gộp".');
      const title = wb.Sheets['Tổng quan']?.A1?.v;
      const rows = parseRevenueRows(title, XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' }));
      let inserted = 0; let updated = 0;
      for (const batch of toBatches(rows)) {
        const { data, error } = await supabase.rpc('fn_import_revenue_lines', { p_rows: batch });
        if (error) throw error;
        inserted += data.inserted; updated += data.updated;
      }
      toast.success(`Đã nhập ${rows.length} dòng (mới ${inserted}, cập nhật ${updated}).`);
      await load();
    } catch (err) {
      toast.error(`Nhập thất bại: ${err.message}. Bấm nhập lại là an toàn, không bị nhân đôi.`);
    } finally { setImporting(false); }
  };

  const w = report?.warnings;
  const warnings = report && report.line_count > 0 ? [
    ...(w.excluded_files.length ? [`Tệp trùng bị loại khỏi tổng: ${w.excluded_files.join(', ')}.`] : []),
    ...(w.multi_file_days.length ? [`Ngày có hơn 1 tệp (chưa xác định ngày thực, đều được tính): ${w.multi_file_days.map(dmy).join(', ')}.`] : []),
    ...(w.missing_days.length ? [`Ngày không có dữ liệu: ${w.missing_days.map(dmy).join(', ')}.`] : []),
    ...(report.total_amount > 0 && w.ungrouped_amount > 0 ? [`${((w.ungrouped_amount / report.total_amount) * 100).toFixed(1)}% doanh thu thuộc "Chưa phân nhóm" (${vnd(w.ungrouped_amount)}).`] : []),
    'Siêu thị tiện ích gồm tầng 1 và tầng 4, dữ liệu gốc không tách tầng.',
    'Ngày lấy theo tên file; khối kinh doanh là quy ước suy từ tên nhóm hàng. Số liệu CHƯA được kế toán xác nhận.',
    'Số lượng chỉ so sánh trong cùng đơn vị tính, không cộng giữa các đơn vị.',
  ] : [];

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-slate-900">Báo cáo doanh thu theo mặt hàng</h1>
        <div className="flex gap-2">
          <button type="button" onClick={load} className="inline-flex min-h-11 items-center gap-1 rounded-xl border px-3 text-sm"><RefreshCw size={16} />Tải lại</button>
          {canImport && (
            <label className={`inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl bg-blue-600 px-3 text-sm text-white ${importing ? 'opacity-50' : ''}`}>
              <Upload size={16} />{importing ? 'Đang nhập...' : 'Nhập file Excel'}
              <input type="file" accept=".xlsx" className="hidden" disabled={importing} onChange={onFile} />
            </label>
          )}
        </div>
      </div>

      {loading && <p className="text-slate-500">Đang tải...</p>}
      {!loading && report && report.line_count === 0 && <p className="rounded-xl border bg-white p-4 text-slate-500">Chưa có dữ liệu doanh thu.{canImport ? ' Bấm "Nhập file Excel" để tải file tổng hợp.' : ''}</p>}

      {report && report.line_count > 0 && (<>
        {warnings.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="mb-1 flex items-center gap-1 font-semibold"><AlertTriangle size={16} />Cần đọc trước khi trích số</p>
            <ul className="list-disc pl-5">{warnings.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          {[['Tổng doanh thu (sau thuế)', vnd(report.total_amount)], ['Số ngày có dữ liệu', report.day_count], ['Số dòng hàng', report.line_count]].map(([k, v]) => (
            <div key={k} className="rounded-xl border bg-white p-3"><p className="text-xs text-slate-500">{k}</p><p className="text-lg font-bold">{v}</p></div>
          ))}
        </div>
        <Table title="Theo ngày" head={['Ngày', 'Số tệp', 'Doanh thu']} rows={report.by_day.map(d => [dmy(d.date), d.files, vnd(d.amount)])} />
        <Table title="Theo khối kinh doanh (quy ước)" head={['Khối', 'Doanh thu', 'Tỷ trọng']} rows={report.by_block.map(b => [b.block || '(trống)', vnd(b.amount), `${((b.amount / report.total_amount) * 100).toFixed(1)}%`])} />
        <Table title="Top 15 mặt hàng theo doanh thu" head={['Mã', 'Tên', 'ĐVT', 'Số lượng', 'Doanh thu']} rows={report.top_amount.map(t => [t.item_code, t.item_name, t.unit, t.qty, vnd(t.amount)])} />
        <Table title="Top 15 mặt hàng theo số lượng" head={['Mã', 'Tên', 'ĐVT', 'Số lượng', 'Doanh thu']} rows={report.top_qty.map(t => [t.item_code, t.item_name, t.unit, t.qty, vnd(t.amount)])} />
      </>)}
    </div>
  );
}
