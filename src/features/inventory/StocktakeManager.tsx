// Kiểm kê kho — Hợp đồng DB: supabase/migrations/20261109051000_inventory_count_contract_addenda_pos_recovery.sql
// Nguyên tắc: màn hình này CHỈ ghi số đếm vào phiếu nháp qua RPC.
// Tuyệt đối không điều chỉnh tồn kho trực tiếp từ client.
import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { Save, AlertOctagon, Search, Loader2, ClipboardList, Lock, Send, CheckCircle2 } from 'lucide-react';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';
import { useConfirm } from '../../components/ui/ConfirmDialog';

type BatchRow = {
  id: string;
  batch_code: string | null;
  ingredient_id: string;
  warehouse: string | null;
  expiry_date: string | null;
  unit: string | null;
  qty: number | string | null;
  hnm_ingredients?: { item_name?: string | null; unit?: string | null } | null;
};

type StocktakeLine = {
  id: string;
  batch_id: string;
  batch_code: string | null;
  ingredient_id: string;
  ingredient_name: string | null;
  warehouse: string | null;
  expiry_date: string | null;
  unit: string | null;
  system_qty: number | string | null;
  actual_qty: number | string | null;
};

type StocktakeSession = { id: string; stocktake_code: string; warehouse: string; status: string };

// Mã lỗi PostgREST/schema khi bảng hoặc RPC kiểm kê chưa được nạp lên môi trường.
const SCHEMA_ERROR_CODES = ['PGRST205', 'PGRST202', '42P01', '42883'];

const isSchemaUnavailable = (err: unknown) => {
  const code = String((err as { code?: string } | null)?.code || '');
  if (SCHEMA_ERROR_CODES.includes(code)) return true;
  const msg = String((err as { message?: string } | null)?.message || '');
  return /schema cache|does not exist|Could not find the (table|function)/i.test(msg);
};

const normalizeQtyText = (raw: string) => String(raw ?? '').trim().replace(',', '.');

const isValidCountText = (raw: string) => /^[0-9]+(\.[0-9]{1,3})?$/.test(normalizeQtyText(raw));

export default function StocktakeManager() {
  const { user, role } = useAuth();

  // --- Dữ liệu tồn lô: CHỈ ĐỂ XEM ---
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // --- Phiếu kiểm kê nháp ---
  const [warehouse, setWarehouse] = useState('');
  const [session, setSession] = useState<StocktakeSession | null>(null);
  const [lines, setLines] = useState<StocktakeLine[]>([]);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [draftSaving, setDraftSaving] = useState(false);
  const [savingCounts, setSavingCounts] = useState(false);
  const [stocktakeSchemaUnavailable, setStocktakeSchemaUnavailable] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [approving, setApproving] = useState(false);

  const canSubmit = role === 'KHO' || role === 'ADMIN' || role === 'MANAGER';
  const canApprove = role === 'ADMIN' || role === 'MANAGER' || role === 'FINANCE' || role === 'KETOAN';

  const fetchBatches = async () => {
    setLoading(true);
    try {
      // Đọc đủ trang: tồn lô chỉ để tham chiếu, không phải kết quả kiểm kê thực tế hoặc điều chỉnh kho
      const rows = await loadCompletePages<BatchRow>(async (from, to) => {
        const res = await supabase
          .from('hnm_inventory_batches')
          .select(
            'id, batch_code, ingredient_id, warehouse, expiry_date, unit, qty, hnm_ingredients(item_name, unit)',
            { count: 'exact' }
          )
          .gt('qty', 0)
          .order('expiry_date', { ascending: true, nullsFirst: false })
          .order('batch_code', { ascending: true })
          .range(from, to);
        return { data: res.data as BatchRow[] | null, error: res.error, count: res.count };
      }, (row) => String(row.id));

      setBatches(rows);
      const whs = Array.from(
        new Set(rows.map((r) => String(r.warehouse ?? '').trim()).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'vi'));
      setWarehouse((prev) => prev || whs[0] || '');
    } catch (err: any) {
      toast.error('Lỗi tải tồn lô (chỉ để xem): ' + (err?.message || 'không rõ'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const warehouses = useMemo(
    () =>
      Array.from(new Set(batches.map((r) => String(r.warehouse ?? '').trim()).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b, 'vi')
      ),
    [batches]
  );

  // Tồn sổ sách theo kho đang chọn (chỉ hiển thị tham chiếu)
  const viewOnlySummary = useMemo(() => {
    const map: Record<string, { name: string; unit: string; qty: number; batches: number }> = {};
    batches
      .filter((b) => String(b.warehouse ?? '').trim() === warehouse)
      .forEach((b) => {
        const key = b.ingredient_id;
        if (!map[key]) {
          map[key] = {
            name: b.hnm_ingredients?.item_name || b.ingredient_id,
            unit: b.hnm_ingredients?.unit || b.unit || '',
            qty: 0,
            batches: 0,
          };
        }
        map[key].qty += Number(b.qty || 0);
        map[key].batches += 1;
      });
    return Object.entries(map)
      .map(([ingredient_id, v]) => ({ ingredient_id, ...v }))
      .filter((r) =>
        searchTerm
          ? r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            warehouse.toLowerCase().includes(searchTerm.toLowerCase())
          : true
      );
  }, [batches, warehouse, searchTerm]);

  const loadSessionLines = async (sessionId: string) => {
    const rows = await loadCompletePages<StocktakeLine>(async (from, to) => {
      const res = await supabase
        .from('hnm_stocktake_lines')
        .select(
          'id, batch_id, batch_code, ingredient_id, ingredient_name, warehouse, expiry_date, unit, system_qty, actual_qty',
          { count: 'exact' }
        )
        .eq('session_id', sessionId)
        .order('expiry_date', { ascending: true, nullsFirst: false })
        .order('batch_code', { ascending: true })
        .range(from, to);
      return { data: res.data as StocktakeLine[] | null, error: res.error, count: res.count };
    }, (row) => String(row.id));

    setLines(rows);
    setCounts((prev) => {
      const next: Record<string, string> = {};
      rows.forEach((l) => {
        next[l.batch_id] =
          prev[l.batch_id] ?? (l.actual_qty === null || l.actual_qty === undefined ? '' : String(l.actual_qty));
      });
      return next;
    });
  };

  // Tạo phiếu nháp: RPC tự snapshot tồn lô -> system_qty. Không tự ghi bảng nào.
  const openNewStocktake = async () => {
    if (stocktakeSchemaUnavailable) {
      return toast.error('Hợp đồng kiểm kê chưa được nạp lên CSDL; không thể tạo phiếu.');
    }
    if (!warehouse) return toast.warning('Chưa chọn kho để kiểm kê.');

    setDraftSaving(true);
    try {
      const stamp = new Date();
      const code = `KK-${warehouse.replace(/\s+/g, '').slice(0, 12).toUpperCase()}-${stamp
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, '')}-${String(stamp.getHours()).padStart(2, '0')}${String(
        stamp.getMinutes()
      ).padStart(2, '0')}`;

      const { data, error } = await supabase.rpc('fn_create_stocktake_draft', {
        p_code: code,
        p_date: stamp.toISOString().slice(0, 10),
        p_warehouse: warehouse,
        p_notes: `Kiểm kê kho ${warehouse} — tạo bởi ${user?.email || 'người dùng'}`,
      });
      if (error) throw error;

      const sessionId = String(data);
      setSession({ id: sessionId, stocktake_code: code, warehouse, status: 'DRAFT' });
      await loadSessionLines(sessionId);
      toast.success(`Đã tạo phiếu nháp ${code}. Nhập số đếm thực tế theo từng lô.`);
    } catch (err: any) {
      if (isSchemaUnavailable(err)) {
        setStocktakeSchemaUnavailable(true);
        toast.error(
          'CSDL chưa có bảng/RPC kiểm kê — số liệu tồn kho chưa bị điều chỉnh. Báo quản trị nạp migration.'
        );
      } else {
        toast.error('Không tạo được phiếu kiểm kê: ' + (err?.message || 'không rõ'));
      }
    } finally {
      setDraftSaving(false);
    }
  };

  // Lưu số đếm: chỉ ghi quan sát vào phiếu nháp, KHÔNG điều chỉnh tồn kho.
  const saveCounts = async () => {
    if (!session) return toast.warning('Chưa có phiếu kiểm kê nháp.');
    if (stocktakeSchemaUnavailable) return toast.error('Chốt điều chỉnh đang khóa: CSDL chưa sẵn sàng.');

    const payload: Array<{ batch_id: string; actual_qty: string }> = [];
    for (const line of lines) {
      const raw = counts[line.batch_id] ?? '';
      if (raw === '') continue;
      if (!isValidCountText(raw)) {
        return toast.warning(
          `Số đếm không hợp lệ ở lô ${line.batch_code || line.batch_id}: chỉ nhận số không âm, tối đa 3 chữ số thập phân.`
        );
      }
      payload.push({ batch_id: line.batch_id, actual_qty: normalizeQtyText(raw) });
    }
    if (payload.length === 0) return toast.warning('Chưa nhập số đếm cho lô nào.');

    setSavingCounts(true);
    try {
      const { data, error } = await supabase.rpc('fn_save_stocktake_counts', {
        p_session_id: session.id,
        p_counts: payload,
      });
      if (error) throw error;

      toast.success(
        `Đã ghi ${Number(data) || payload.length} dòng số đếm vào phiếu ${session.stocktake_code}. Tồn kho chưa bị điều chỉnh — chờ duyệt phiếu.`
      );
      await loadSessionLines(session.id);
    } catch (err: any) {
      if (isSchemaUnavailable(err)) {
        setStocktakeSchemaUnavailable(true);
        toast.error('CSDL chưa có RPC kiểm kê — tồn kho chưa bị điều chỉnh.');
      } else {
        toast.error('Lỗi lưu số đếm: ' + (err?.message || 'không rõ'));
      }
    } finally {
      setSavingCounts(false);
    }
  };

  // Gửi duyệt: DRAFT -> SUBMITTED. Không điều chỉnh tồn kho.
  const submitStocktake = async () => {
    if (!session) return toast.warning('Chưa có phiếu kiểm kê nháp.');
    if (submitting || approving) return; // chặn bấm đúp trên UI
    if (!canSubmit) return toast.error('Chỉ KHO, ADMIN hoặc MANAGER được gửi duyệt.');

    setSubmitting(true);
    try {
      const { error } = await supabase.rpc('fn_submit_stocktake', {
        p_session_id: session.id,
      });
      if (error) throw error;
      setSession({ ...session, status: 'SUBMITTED' });
      toast.success(`Đã gửi duyệt phiếu ${session.stocktake_code}. Tồn kho chưa bị điều chỉnh.`);
    } catch (err: any) {
      if (isSchemaUnavailable(err)) {
        setStocktakeSchemaUnavailable(true);
        toast.error('CSDL chưa có RPC gửi duyệt — tồn kho chưa bị điều chỉnh.');
      } else {
        toast.error('Không gửi được duyệt: ' + (err?.message || 'không rõ'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const { confirm, confirmDialog } = useConfirm();

  // Duyệt: SUBMITTED -> APPROVED, điều chỉnh tồn kho thật ở DB.
  const approveStocktake = async () => {
    if (!session) return toast.warning('Chưa có phiếu kiểm kê.');
    if (submitting || approving) return; // chặn bấm đúp trên UI
    if (!canApprove) return toast.error('Chỉ ADMIN, MANAGER, FINANCE hoặc KETOAN được duyệt phiếu kiểm kê.');

    const confirmed = await confirm({
      title: `Duyệt phiếu kiểm kê ${session.stocktake_code}?`,
      description: 'Tồn kho thật sẽ được điều chỉnh theo số đếm và không hoàn tác được. Kiểm tra chênh lệch trước khi duyệt.',
      confirmLabel: 'Duyệt và điều chỉnh tồn',
      cancelLabel: 'Chưa duyệt',
      tone: 'danger',
    });
    if (!confirmed) return;

    setApproving(true);
    try {
      const { error } = await supabase.rpc('fn_approve_stocktake', {
        p_session_id: session.id,
      });
      if (error) throw error;
      setSession({ ...session, status: 'APPROVED' });
      toast.success(`Đã duyệt phiếu ${session.stocktake_code}. Tồn kho đã được điều chỉnh theo số đếm.`);
      await fetchBatches();
      await loadSessionLines(session.id);
    } catch (err: any) {
      if (isSchemaUnavailable(err)) {
        setStocktakeSchemaUnavailable(true);
        toast.error('CSDL chưa có RPC duyệt — tồn kho chưa bị điều chỉnh.');
      } else {
        toast.error('Không duyệt được phiếu: ' + (err?.message || 'không rõ'));
      }
    } finally {
      setApproving(false);
    }
  };

  const allCountsValid =
    Object.values(counts).every((v) => v === '' || isValidCountText(v));

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {confirmDialog}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ClipboardList className="w-7 h-7 text-blue-600" /> Kiểm Kê Kho
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Ghi số đếm thực tế vào phiếu nháp. Điều chỉnh tồn kho chỉ xảy ra khi phiếu được duyệt.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select aria-label="Chọn giá trị lọc"
            value={warehouse}
            onChange={(e) => setWarehouse(e.target.value)}
            disabled={Boolean(session)}
            className="px-3 py-2 border rounded-lg text-sm font-bold text-slate-700 bg-white disabled:opacity-60"
          >
            {warehouses.length === 0 && <option value="">— Chưa có kho —</option>}
            {warehouses.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
          <button onClick={openNewStocktake} disabled={stocktakeSchemaUnavailable || draftSaving || !warehouse || Boolean(session)} className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 shadow-sm">
            {draftSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardList className="w-4 h-4" />}
            Tạo phiếu kiểm kê nháp
          </button>
        </div>
      </div>

      {stocktakeSchemaUnavailable && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl mb-6 flex gap-3 shadow-sm">
          <Lock className="shrink-0 w-5 h-5" />
          <div className="text-sm">
            <strong>Chốt điều chỉnh đang khóa:</strong> CSDL chưa có bảng/RPC kiểm kê
            (<code>PGRST205</code>). Số liệu tồn kho chưa bị điều chỉnh.
          </div>
        </div>
      )}

      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl mb-6 flex gap-3 shadow-sm">
        <AlertOctagon className="shrink-0 w-5 h-5" />
        <div className="text-sm">
          <strong>Tồn lô bên dưới chỉ để xem</strong> — không phải kết quả kiểm kê thực tế hoặc điều chỉnh kho.
          Mọi lần ghi số đếm đều gắn ID người thực hiện (<strong>{user?.email}</strong>).
        </div>
      </div>

      {session && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="text-sm text-slate-700">
            Phiếu: <strong>{session.stocktake_code}</strong> — kho <strong>{session.warehouse}</strong> —{' '}
            {lines.length} lô — trạng thái <strong>{session.status}</strong>
            {!allCountsValid && <span className="text-red-600 font-bold"> · có số đếm sai định dạng</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={saveCounts}
              disabled={stocktakeSchemaUnavailable || savingCounts || !allCountsValid || session.status !== 'DRAFT'}
              className="max-md:min-h-11 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2"
            >
              {savingCounts ? <Loader2 className="w-4 h-4 animate-spin" /> : stocktakeSchemaUnavailable ? <Lock className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {stocktakeSchemaUnavailable ? 'Chốt điều chỉnh đang khóa' : 'Lưu số đếm vào phiếu'}
            </button>
            {canSubmit && (
              <button
                onClick={submitStocktake}
                disabled={stocktakeSchemaUnavailable || submitting || approving || session.status !== 'DRAFT'}
                className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                Gửi duyệt
              </button>
            )}
            {canApprove && (
              <button
                onClick={approveStocktake}
                disabled={stocktakeSchemaUnavailable || submitting || approving || session.status !== 'SUBMITTED'}
                className="max-md:min-h-11 px-4 py-2 bg-amber-600 text-white rounded-xl text-sm font-bold hover:bg-amber-700 disabled:opacity-50 flex items-center gap-2"
              >
                {approving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Duyệt phiếu
              </button>
            )}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên NVL hoặc Kho..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Chỉ xem</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 border-b text-slate-600">
              <tr>
                <th className="px-4 py-3">Nguyên Liệu</th>
                <th className="px-4 py-3">Kho</th>
                <th className="px-4 py-3 text-center">Số Lô</th>
                <th className="px-4 py-3 text-center">Tồn Lô (tham chiếu)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="text-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500" />
                  </td>
                </tr>
              ) : viewOnlySummary.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-slate-500">
                    Không có lô tồn nào trong kho đang chọn.
                  </td>
                </tr>
              ) : (
                viewOnlySummary.map((row) => (
                  <tr key={row.ingredient_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-800">{row.name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-bold">
                        {warehouse}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600">{row.batches}</td>
                    <td className="px-4 py-3 text-center font-bold text-blue-600 bg-blue-50/50">
                      {row.qty} {row.unit}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {session && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6">
          <div className="p-4 border-b bg-slate-50 text-sm font-bold text-slate-700">
            Nhập số đếm thực tế theo lô — phiếu {session.stocktake_code}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-100 border-b text-slate-600">
                <tr>
                  <th className="px-4 py-3">Mã lô</th>
                  <th className="px-4 py-3">Nguyên liệu</th>
                  <th className="px-4 py-3">Hạn dùng</th>
                  <th className="px-4 py-3 text-center">Tồn sổ sách</th>
                  <th className="px-4 py-3 text-center w-32">Đếm thực tế</th>
                  <th className="px-4 py-3 text-center">Chênh lệch</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lines.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500">
                      Phiếu chưa có dòng lô nào.
                    </td>
                  </tr>
                ) : (
                  lines.map((line) => {
                    const raw = counts[line.batch_id] ?? '';
                    const sysQty = Number(line.system_qty || 0);
                    const bad = raw !== '' && !isValidCountText(raw);
                    const diff = raw === '' || bad ? null : Number(normalizeQtyText(raw)) - sysQty;
                    return (
                      <tr key={line.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {line.batch_code || line.batch_id.slice(0, 8)}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-800">
                          {line.ingredient_name || line.ingredient_id}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{line.expiry_date || '—'}</td>
                        <td className="px-4 py-3 text-center font-bold text-blue-600 bg-blue-50/50">
                          {sysQty} {line.unit || ''}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={raw}
                            onChange={(e) => setCounts((prev) => ({ ...prev, [line.batch_id]: e.target.value }))}
                            placeholder="Nhập SL..."
                            className={`w-24 px-2 py-1.5 border rounded-lg text-center font-bold text-slate-800 outline-none focus:ring-2 ${
                              bad ? 'border-red-400 focus:ring-red-500' : 'focus:ring-blue-500'
                            }`}
                          />
                        </td>
                        <td className="px-4 py-3 text-center font-bold">
                          {diff === null ? (
                            <span className="text-slate-400">-</span>
                          ) : diff === 0 ? (
                            <span className="text-slate-400">0</span>
                          ) : diff > 0 ? (
                            <span className="text-green-600">+{diff}</span>
                          ) : (
                            <span className="text-red-600">{diff}</span>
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
      )}
    </div>
  );
}
