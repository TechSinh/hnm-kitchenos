import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck, Plus, Search, Eye, X, Save,
  RefreshCw, CheckCircle, Loader2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { loadCompletePages } from '../dishes/loadCompletePages.mjs';
import { useAuth } from '../../contexts/AuthContext';
import { vietnamDate } from '../../utils/vietnamDate.mjs';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const STOCKTAKE_MIGRATION = '20261109051000_inventory_count_contract_addenda_pos_recovery.sql';
const stocktakeSchemaErrorMessage = (error) => {
  const message = String(error?.message || '');
  const missingTable = error?.code === 'PGRST205'
    && /hnm_stocktake_(sessions|lines)/i.test(message);
  const missingFunction = error?.code === 'PGRST202'
    && /fn_(create_stocktake_draft|save_stocktake_counts)/i.test(message);
  if (!missingTable && !missingFunction) return null;
  return `Chưa thể dùng kiểm kê theo lô vì Supabase chưa nhận diện bảng/hàm cần thiết. Hãy áp dụng migration ${STOCKTAKE_MIGRATION}. Nếu migration đã chạy, tải lại schema cache bằng NOTIFY pgrst, 'reload schema' trong SQL Editor rồi tải lại trang.`;
};

const generateStocktakeCode = () => {
  const now = new Date();
  const dateStr = `${now.getFullYear().toString().slice(-2)}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}`;
  const randomStr = crypto.randomUUID().replace(/-/g, '').substring(0, 6);
  return `KK-${dateStr}-${randomStr}`;
};

export default function StocktakeManager() {
  const { role } = useAuth();
  const canCount = ['ADMIN', 'WAREHOUSE'].includes(String(role || '').toUpperCase());
  const [stocktakes, setStocktakes] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [batches, setBatches] = useState([]);
  const [batchLoading, setBatchLoading] = useState(true);
  const [batchError, setBatchError] = useState('');
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [draftCode, setDraftCode] = useState(() => generateStocktakeCode());
  const [draftDate, setDraftDate] = useState(vietnamDate());
  const [draftNotes, setDraftNotes] = useState('');
  const [draftSession, setDraftSession] = useState(null);
  const [draftLines, setDraftLines] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftError, setDraftError] = useState('');
  const [stocktakeSchemaUnavailable, setStocktakeSchemaUnavailable] = useState(false);

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [viewStocktake, setViewStocktake] = useState(null);

  // Form State
  const [form, setForm] = useState({
    stocktake_code: '',
    stocktake_date: new Date().toISOString().split('T')[0],
    notes: '',
    items: [] 
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [resStocktakes, resIngredients] = await Promise.all([
        supabase.from('stocktakes').select('*').order('stocktake_date', { ascending: false }),
        supabase.from('ingredients').select('*').order('item_name')
      ]);

      if (resStocktakes.error) throw resStocktakes.error;
      if (resIngredients.error) throw resIngredients.error;

      setStocktakes(resStocktakes.data || []);
      setIngredients(resIngredients.data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => { void fetchData(); }, 0);
    return () => clearTimeout(timer);
  }, []);

  const fetchBatches = async () => {
    setBatchLoading(true);
    setBatches([]);
    setBatchError('');
    try {
      const rows = await loadCompletePages(
        (from, to) => supabase.from('inventory_batches')
          .select('id,batch_code,ingredient_id,warehouse,qty,expiry_date', { count: 'exact' })
          .order('id').range(from, to),
        row => row.id,
      );
      setBatches(rows);
      setWarehouses([...new Set(rows.map(row => row.warehouse?.trim() || 'Chưa phân loại'))].sort());
    } catch (err) {
      setBatchError(err.message || 'Không thể tải tồn kho theo lô.');
    } finally {
      setBatchLoading(false);
    }
  };
  useEffect(() => {
    const timer = setTimeout(() => { void fetchBatches(); }, 0);
    return () => clearTimeout(timer);
  }, []);

  const loadDrafts = async () => {
    try {
      const { data, error } = await supabase.from('hnm_stocktake_sessions')
        .select('id,stocktake_code,warehouse,stocktake_date,notes,status,created_at')
        .order('created_at', { ascending: false }).limit(50);
      if (error) {
        const schemaMessage = stocktakeSchemaErrorMessage(error);
        setStocktakeSchemaUnavailable(Boolean(schemaMessage));
        setDraftError(schemaMessage || error.message);
        return;
      }
      setStocktakeSchemaUnavailable(false);
      setDrafts(data || []);
      setDraftError('');
    } catch (error) {
      setDraftError(error instanceof Error ? error.message : 'Không thể tải danh sách phiếu kiểm kê.');
    }
  };
  useEffect(() => {
    const timer = setTimeout(() => { void loadDrafts(); }, 0);
    return () => clearTimeout(timer);
  }, []);

  const refreshStocktakeData = async () => {
    await Promise.all([fetchData(), fetchBatches(), loadDrafts()]);
  };

  const openCountDraft = async (session) => {
    setDraftLoading(true);
    setDraftError('');
    try {
      const { data, error } = await supabase.from('hnm_stocktake_lines')
        .select('id,batch_id,batch_code,ingredient_id,ingredient_name,warehouse,expiry_date,unit,system_qty,actual_qty')
        .eq('session_id', session.id).order('expiry_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      setDraftSession(session);
      setDraftLines(data || []);
    } catch (error) {
      const schemaMessage = stocktakeSchemaErrorMessage(error);
      setStocktakeSchemaUnavailable(Boolean(schemaMessage));
      setDraftError(schemaMessage || `Không tải được các lô của phiếu kiểm kê: ${error.message}`);
    } finally {
      setDraftLoading(false);
    }
  };

  const createCountDraft = async (event) => {
    event.preventDefault();
    if (!canCount || !selectedWarehouse || !draftCode.trim() || !draftDate) {
      setDraftError('Chỉ ADMIN/Kho được tạo phiếu; chọn kho và nhập mã, ngày kiểm kê.');
      return;
    }
    setDraftSaving(true);
    setDraftError('');
    try {
      const warehouse = selectedWarehouse === 'Chưa phân loại' ? '__UNASSIGNED__' : selectedWarehouse;
      const { data, error } = await supabase.rpc('fn_create_stocktake_draft', {
        p_code: draftCode.trim(), p_date: draftDate, p_warehouse: warehouse, p_notes: draftNotes.trim() || null,
      });
      if (error) throw error;
      const session = {
        id: data, stocktake_code: draftCode.trim(), warehouse: selectedWarehouse,
        stocktake_date: draftDate, notes: draftNotes.trim(), status: 'DRAFT',
      };
      setDraftCode(generateStocktakeCode());
      setDraftNotes('');
      await openCountDraft(session);
      await loadDrafts();
    } catch (error) {
      const schemaMessage = stocktakeSchemaErrorMessage(error);
      setStocktakeSchemaUnavailable(Boolean(schemaMessage));
      setDraftError(schemaMessage || `Không tạo được phiếu kiểm kê nháp: ${error.message}`);
    } finally {
      setDraftSaving(false);
    }
  };

  const saveCountDraft = async () => {
    if (!draftSession || !canCount || draftSaving) return;
    const counts = draftLines.filter(line => line.actual_qty !== '' && line.actual_qty != null).map(line => ({
      batch_id: line.batch_id, actual_qty: String(line.actual_qty).trim(),
    }));
    if (counts.some(line => !/^\d+(?:\.\d{1,3})?$/.test(line.actual_qty) || Number(line.actual_qty) >= 1e12)) {
      setDraftError('Số đếm phải là số không âm, tối đa 3 chữ số thập phân và nhỏ hơn 1.000.000.000.000.');
      return;
    }
    if (!counts.length) {
      setDraftError('Nhập số thực tế cho ít nhất một lô trước khi lưu.');
      return;
    }
    setDraftSaving(true);
    setDraftError('');
    try {
      const { error } = await supabase.rpc('fn_save_stocktake_counts', {
        p_session_id: draftSession.id, p_counts: counts,
      });
      if (error) throw error;
      toast.success(`Đã lưu ${counts.length} số đếm vào phiếu nháp; tồn kho chưa bị điều chỉnh.`);
      await openCountDraft(draftSession);
      await loadDrafts();
    } catch (error) {
      const schemaMessage = stocktakeSchemaErrorMessage(error);
      setStocktakeSchemaUnavailable(Boolean(schemaMessage));
      setDraftError(schemaMessage || `Không lưu được số đếm: ${error.message}`);
    } finally {
      setDraftSaving(false);
    }
  };

  const filteredStocktakes = useMemo(() => {
    return stocktakes.filter(s => 
      (s.stocktake_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.notes?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [stocktakes, searchTerm]);

  const openNewStocktake = () => {
    const initialItems = ingredients.map(ing => ({
      ingredient_id: ing.ingredient_id,
      name: ing.item_name,
      system_qty: ing.stock_quantity || 0,
      actual_qty: ing.stock_quantity || 0,
      unit: ing.unit,
      price: ing.standard_price || 0
    }));

    setForm({
      stocktake_code: generateStocktakeCode(),
      stocktake_date: new Date().toISOString().split('T')[0],
      notes: '',
      items: initialItems
    });
    setShowModal(true);
  };

  const handleActualQtyChange = (index, val) => {
    setForm(current => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, actual_qty: val } : item
      ),
    }));
  };

  // Tính toán chênh lệch & Thiệt hại real-time
  const calculatedResult = useMemo(() => {
    const processedItems = form.items.map(item => {
      const actual = item.actual_qty === '' ? item.system_qty : Number(item.actual_qty);
      const variance = actual - item.system_qty;
      return { ...item, actual_qty: actual, variance };
    });

    return {
      processedItems,
      totalLossValue: processedItems.reduce((sum, item) => sum + (item.variance < 0 ? Math.abs(item.variance) * item.price : 0), 0),
      missingCount: processedItems.filter(item => item.variance < 0).length,
      excessCount: processedItems.filter(item => item.variance > 0).length,
    };
  }, [form.items]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ClipboardCheck className="w-7 h-7 text-blue-600" /> Kiểm Kê Kho
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Đối soát số lượng thực tế và xác định thất thoát</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { void refreshStocktakeData(); }} disabled={loading || batchLoading} className="px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-100 flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <button onClick={openNewStocktake} disabled className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold flex items-center gap-2 shadow-sm disabled:opacity-50">
            <Plus className="w-4 h-4" /> Tạo Phiếu Kiểm Kê
          </button>
        </div>
      </div>

      <div role="alert" className="mb-4 rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
        {stocktakeSchemaUnavailable
          ? 'Kiểm kê theo lô tạm khóa vì schema Supabase chưa sẵn sàng. Sau khi áp dụng migration hoặc làm mới schema cache, bấm Làm mới.'
          : 'Đã bật lập phiếu nháp và nhập số thực tế theo từng lô. Chưa có phê duyệt/chốt điều chỉnh; thao tác này không thay đổi tồn kho.'}
      </div>

      <section className="mb-4 space-y-3 rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="font-bold">Kiểm kê thực tế theo kho và lô (phiếu nháp)</h2>
        {!canCount && <p className="text-sm text-amber-800">Chỉ ADMIN hoặc vai trò WAREHOUSE được tạo và nhập số đếm.</p>}
        <form onSubmit={createCountDraft} className="grid gap-3 md:grid-cols-4">
          <label className="text-sm">Kho<select required disabled={!canCount || stocktakeSchemaUnavailable || draftSaving || batchLoading} value={selectedWarehouse} onChange={event => setSelectedWarehouse(event.target.value)} className="mt-1 w-full rounded border p-2"><option value="">Chọn kho…</option>{warehouses.map(warehouse => <option key={warehouse} value={warehouse}>{warehouse}</option>)}</select></label>
          <label className="text-sm">Mã phiếu<input required maxLength={80} disabled={!canCount || stocktakeSchemaUnavailable || draftSaving} value={draftCode} onChange={event => setDraftCode(event.target.value)} className="mt-1 w-full rounded border p-2" /></label>
          <label className="text-sm">Ngày kiểm kê<input required type="date" disabled={!canCount || stocktakeSchemaUnavailable || draftSaving} value={draftDate} onChange={event => setDraftDate(event.target.value)} className="mt-1 w-full rounded border p-2" /></label>
          <label className="text-sm">Ghi chú<input maxLength={1000} disabled={!canCount || stocktakeSchemaUnavailable || draftSaving} value={draftNotes} onChange={event => setDraftNotes(event.target.value)} className="mt-1 w-full rounded border p-2" /></label>
          <button disabled={!canCount || stocktakeSchemaUnavailable || draftSaving || batchLoading || !warehouses.length} className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{draftSaving ? 'Đang tạo…' : 'Tạo phiếu nháp theo lô'}</button>
        </form>
        {draftError && <p role="alert" className="text-sm text-red-700">{draftError}</p>}
        {draftLoading && <p role="status">Đang tải chi tiết phiếu…</p>}
        {draftSession && <div className="space-y-3 rounded border border-blue-200 bg-blue-50 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><strong>{draftSession.stocktake_code}</strong> · {draftSession.warehouse} · {draftSession.stocktake_date}<p className="text-xs text-slate-600">Bản chụp tồn lúc tạo phiếu; chỉ lưu số kiểm đếm, chưa tạo bút toán điều chỉnh.</p></div><button type="button" onClick={() => setDraftSession(null)} className="rounded border bg-white px-3 py-1">Đóng phiếu</button></div>
          {draftLines.length === 0 ? <p>Phiếu không có dòng lô.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Mã lô</th><th>Nguyên liệu</th><th>Hạn dùng</th><th className="text-right">Tồn chụp</th><th>Thực đếm</th><th className="text-right">Chênh lệch</th></tr></thead><tbody>{draftLines.map(line => {
            const entered = line.actual_qty === '' || line.actual_qty == null ? null : Number(line.actual_qty);
            const delta = entered == null || !Number.isFinite(entered) ? null : entered - Number(line.system_qty);
            return <tr key={line.id} className="border-t"><td className="py-2 font-mono">{line.batch_code || line.batch_id}</td><td>{line.ingredient_name || line.ingredient_id || 'Chưa có tên'} <span className="text-xs text-slate-500">{line.unit || ''}</span></td><td>{line.expiry_date || '—'}</td><td className="text-right">{formatNum(line.system_qty)}</td><td><input aria-label={`Số lượng thực tế lô ${line.batch_code || line.batch_id}`}             type="number" min="0" max="99999999999.999" step="0.001" disabled={!canCount || draftSaving} value={line.actual_qty ?? ''} onChange={event => setDraftLines(current => current.map(item => item.id === line.id ? { ...item, actual_qty: event.target.value } : item))} className="w-32 rounded border px-2 py-1" /></td><td className={`text-right ${delta == null ? '' : delta < 0 ? 'text-red-700' : delta > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>{delta == null ? 'Chưa đếm' : `${delta > 0 ? '+' : ''}${formatNum(delta)}`}</td></tr>;
          })}</tbody></table></div>}
          <button type="button" disabled={!canCount || draftSaving || !draftLines.length} onClick={saveCountDraft} className="rounded bg-blue-700 px-4 py-2 font-bold text-white disabled:opacity-50">{draftSaving ? 'Đang lưu…' : 'Lưu số đếm (không điều chỉnh tồn)'}</button>
        </div>}
        <div className="border-t pt-3"><h3 className="font-semibold">Phiếu nháp gần đây</h3>{draftLoading ? <p>Đang tải…</p> : drafts.length === 0 ? <p className="text-sm text-slate-600">{stocktakeSchemaUnavailable ? 'Danh sách phiếu chưa khả dụng do schema chưa sẵn sàng.' : 'Chưa có phiếu nháp.'}</p> : <ul className="mt-2 space-y-1">{drafts.map(item => <li key={item.id}><button type="button" onClick={() => openCountDraft(item)} className="text-left text-sm text-blue-800 underline">{item.stocktake_code} · {item.warehouse} · {item.stocktake_date} · {item.status}</button></li>)}</ul>}</div>
      </section>

      <section className="mb-4 rounded-xl border bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Tồn hệ thống theo kho và lô</h2>
          <button type="button" onClick={fetchBatches} disabled={batchLoading} className="rounded border px-3 py-1 disabled:opacity-50">Tải lại tồn lô</button>
        </div>
        <p className="my-2 text-sm text-slate-600">Chỉ xem số liệu hiện tại, không phải kết quả kiểm kê thực tế hoặc điều chỉnh kho. Số liệu có thể thay đổi khi phát sinh giao dịch.</p>
        {batchLoading && <p role="status">Đang tải tồn lô…</p>}
        {batchError && <p role="alert" className="text-red-700">Không tải được đầy đủ tồn lô: {batchError}</p>}
        {!batchLoading && !batchError && (batches.length === 0 ? <p>Không có lô nào.</p> :
          <div className="overflow-x-auto"><table className="w-full text-left text-sm">
            <thead><tr><th>Mã lô</th><th>Nguyên liệu</th><th>Kho</th><th>Hạn sử dụng</th><th className="text-right">Tồn hệ thống</th></tr></thead>
            <tbody>{batches.map(batch => <tr key={batch.id} className="border-t">
              <td className="py-2">{batch.batch_code || batch.id}</td>
              <td>{batch.ingredient_id || 'Chưa gắn nguyên liệu'}</td>
              <td>{batch.warehouse || 'Chưa gắn kho'}</td>
              <td>{batch.expiry_date || 'Chưa có hạn sử dụng'}</td>
              <td className="text-right">{batch.qty === null ? 'Chưa xác định' : formatNum(batch.qty)}</td>
            </tr>)}</tbody>
          </table></div>)}
      </section>

      {/* SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm mã phiếu, ghi chú..." 
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* TABLE DANH SÁCH PHIẾU */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã Phiếu</th>
                <th className="px-4 py-3 font-semibold">Ngày Kiểm Kê</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto"/></td></tr>
              ) : filteredStocktakes.length === 0 ? (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500">Chưa có phiếu kiểm kê nào.</td></tr>
              ) : filteredStocktakes.map(st => (
                <tr key={st.stocktake_id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3 font-bold text-slate-800">{st.stocktake_code}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(st.stocktake_date)}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">{st.notes || '-'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded-md">
                      <CheckCircle className="w-3.5 h-3.5"/> {st.status || 'Phiếu cũ — cần đối chiếu'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setViewStocktake(st)} className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-bold flex items-center gap-1 ml-auto">
                      <Eye className="w-3.5 h-3.5"/> Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TẠO PHIẾU KIỂM KÊ */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[60] flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-fadeIn my-8 flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><ClipboardCheck className="w-5 h-5 text-blue-400"/> Lập Biên Bản Kiểm Kê</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã phiếu</label>
                  <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-blue-600" value={form.stocktake_code} onChange={e => setForm({...form, stocktake_code: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ngày kiểm kê</label>
                  <input type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.stocktake_date} onChange={e => setForm({...form, stocktake_date: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Ghi chú</label>
                <input type="text" className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="VD: Kiểm kê định kỳ cuối tháng..." value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden mt-4">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold">Mặt hàng</th>
                      <th className="px-3 py-2 text-right font-semibold">Tồn Hệ Thống</th>
                      <th className="px-3 py-2 text-center font-semibold bg-blue-50 text-blue-700">Thực Tế (Nhập)</th>
                      <th className="px-3 py-2 text-center font-semibold">Chênh Lệch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {calculatedResult.processedItems.map((item, idx) => (
                      <tr key={item.ingredient_id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-medium">{item.name}</td>
                        <td className="px-3 py-2 text-right text-slate-500">{formatNum(item.system_qty)} {item.unit}</td>
                        <td className="px-3 py-2 text-center bg-blue-50/30">
                          <input 
                            type="number" 
                            step="0.1"
                            className="w-24 px-2 py-1 border border-slate-300 rounded text-center font-bold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                            value={item.actual_qty}
                            onChange={e => handleActualQtyChange(idx, e.target.value)}
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          {item.variance !== 0 && (
                            <span className={`font-bold ${item.variance < 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                              {item.variance > 0 ? '+' : ''}{formatNum(item.variance)} {item.unit}
                            </span>
                          )}
                          {item.variance === 0 && <span className="text-emerald-500 font-bold">Khớp</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-between items-center shrink-0">
              <div className="flex gap-4">
                <div className="text-sm">
                  <span className="text-slate-500">Thiếu hụt: </span>
                  <span className="font-bold text-rose-600">{calculatedResult.missingCount} mặt hàng</span>
                </div>
                <div className="text-sm">
                  <span className="text-slate-500">Thừa: </span>
                  <span className="font-bold text-amber-600">{calculatedResult.excessCount} mặt hàng</span>
                </div>
                <div className="text-sm border-l pl-4 border-slate-300">
                  <span className="text-slate-500">Tổng thiệt hại: </span>
                  <span className="font-black text-rose-600 text-lg">{formatMoney(calculatedResult.totalLossValue)}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg transition">Hủy</button>
                <button type="button" disabled className="px-5 py-2 text-sm font-bold text-white bg-slate-500 rounded-lg shadow-sm flex items-center gap-2 disabled:opacity-50">
                  <Save className="w-4 h-4"/> Chốt điều chỉnh đang khóa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XEM CHI TIẾT (Rút gọn) */}
      {viewStocktake && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fadeIn flex flex-col max-h-[80vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold text-lg flex items-center gap-2"><Eye className="w-5 h-5 text-emerald-400"/> Chi tiết: {viewStocktake.stocktake_code}</h3>
              <button onClick={() => setViewStocktake(null)} className="hover:text-red-400 transition"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4 grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-slate-500">Ngày kiểm kê:</span> <span className="font-bold">{formatDate(viewStocktake.stocktake_date)}</span></div>
                <div><span className="text-slate-500">Ghi chú:</span> <span className="font-medium">{viewStocktake.notes || '-'}</span></div>
              </div>
              
              <p className="text-center text-slate-500 italic text-sm mt-4">(Chi tiết các mặt hàng được lưu trong Database)</p>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end shrink-0">
              <button onClick={() => setViewStocktake(null)} className="px-5 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition">Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}