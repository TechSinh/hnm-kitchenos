import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { normalizePatientImport } from './patientImport.mjs';
import { subscribeWithRetry } from '../../lib/realtimeRetry';import { 
  Users, Search, Plus, Filter, Loader2, X, 
  CheckCircle2, Clock, Truck, XCircle, FileText, 
  Utensils, UploadCloud, Download, RefreshCw, Trash2, CheckSquare
} from 'lucide-react';
import { confirmAction, promptAction } from '../../components/ui/ConfirmDialog';

// Đã xóa Interface vì đây là file JSX (JavaScript thuần)

const INITIAL_FORM_DATA = {
  patient_pid: '',
  patient_name: '',
  department: '',
  room_bed: '',
  diet_code: '',
  meal_session: '',
  order_date: '',
  status: 'Pending'
};

export default function PatientManager() {
  const { role, user } = useAuth();
  const isAdmin = role === 'ADMIN';
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleting, setDeleting] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [importResult, setImportResult] = useState('');
  const fileInputRef = useRef(null);
  const GOOGLE_SHEET_ID = '1ZX-cJdNIDpxjJ-p9FGh2uQMpqEI1yFrPIrHe7_UMA78';
  const [syncSource, setSyncSource] = useState(() => localStorage.getItem('patient-sync-source') || '');
  const [lastSyncAt, setLastSyncAt] = useState(() => localStorage.getItem('patient-sync-time') || '');

  // --- FETCH DATA ---
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_therapeutic_orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách bệnh nhân:', err);
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const unsubscribe = subscribeWithRetry(
      () => supabase.channel('patient-orders-management')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchOrders),
      { label: 'Bệnh nhân realtime', onReconnect: fetchOrders }
    );
    return () => {
      unsubscribe();
    };
  }, [fetchOrders]);
  // --- FILTER DATA ---
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchSearch = 
        String(order.patient_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(order.patient_pid || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(order.department || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(order.room_bed || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchStatus = filterStatus === 'ALL' || order.status === filterStatus;
      
      return matchSearch && matchStatus;
    });
  }, [orders, searchTerm, filterStatus]);

  // --- STATS ---
  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter(o => o.status === 'Pending').length,
      processing: orders.filter(o => ['Processing', 'PACKAGED'].includes(o.status)).length,
      delivered: orders.filter(o => o.status === 'Delivered').length,
    };
  }, [orders]);

  // --- HANDLERS ---
  const handleOpenModal = (order) => {
    if (order) {
      setEditingId(order.id);
      setFormData({
        patient_pid: order.patient_pid,
        patient_name: order.patient_name,
        department: order.department,
        room_bed: order.room_bed,
        diet_code: order.diet_code,
        meal_session: order.meal_session,
        order_date: order.order_date,
        status: order.status
      });
    } else {
      setEditingId(null);
      setFormData(INITIAL_FORM_DATA);
    }
    setIsModalOpen(true);
  };

  const handleSaveOrder = async () => {
    let validated;
    try {
      validated = normalizePatientImport([{ 'Mã bệnh nhân': formData.patient_pid, 'Tên bệnh nhân': formData.patient_name, 'Khoa lâm sàng': formData.department, 'Phòng / Giường': formData.room_bed, 'Chế độ ăn': formData.diet_code, 'Buổi ăn': formData.meal_session, 'Ngày đặt': formData.order_date }])[0];
      validated.patient_pid = formData.patient_pid.trim();
    } catch (error) {
      toast.error(error.message);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const editableFields = { ...validated };
        delete editableFields.status;
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .update(editableFields)
          .eq('id', editingId);
        if (error) throw error;
        toast.success('Đã cập nhật suất ăn!');
      } else {
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .insert([validated]);
        if (error) throw error;
        toast.success('Đã thêm suất ăn mới!');
      }
      setIsModalOpen(false);
      fetchOrders();
    } catch (err) {
      toast.error('Lỗi lưu dữ liệu: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirmAction('Bạn có chắc chắn muốn xóa suất ăn này?'))) return;
    try {
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa suất ăn');
      fetchOrders();
    } catch (err) {
      toast.error('Lỗi khi xóa: ' + err.message);
    }
  };

  const handleFileImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    setImportResult('');
    toast.info(`Đang đọc file: ${file.name}`);

    setImporting(true);
    const reader = new FileReader();

    reader.onload = async (loadEvent) => {
      try {
        const inputBytes = new Uint8Array(loadEvent.target.result);
        let rows = [];
        let workbook;

        const parseCsvText = (text) => {
          const cleanText = text.replace(/^\uFEFF/, '');
          const lines = cleanText.split(/\r?\n/);
          let headers = null;
          const parsedRows = [];

          for (const line of lines) {
            if (!line.trim() || line.startsWith('--- SHEET:')) continue;
            const cells = [];
            let cell = '';
            let quoted = false;

            for (let index = 0; index < line.length; index++) {
              const char = line[index];
              if (char === '"') {
                if (quoted && line[index + 1] === '"') {
                  cell += '"';
                  index++;
                } else {
                  quoted = !quoted;
                }
              } else if (char === ',' && !quoted) {
                cells.push(cell.trim());
                cell = '';
              } else {
                cell += char;
              }
            }
            cells.push(cell.trim());

            if (cells[0]?.includes('Mã bệnh nhân') && cells.includes('Tên bệnh nhân')) {
              headers = cells;
              continue;
            }
            if (!headers || cells.every(value => !value)) continue;
            parsedRows.push(Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ''])));
          }

          return parsedRows;
        };

        if (file.name.toLowerCase().endsWith('.csv')) {
          const text = new TextDecoder('utf-8').decode(inputBytes);
          rows = parseCsvText(text);
          if (rows.length === 0) throw new Error('Không đọc được header CSV hợp lệ: Mã bệnh nhân, Tên bệnh nhân...');
        } else {
          const XLSX = await import('xlsx');
          workbook = XLSX.read(inputBytes, { type: 'array' });
          rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
        }
        const uniqueRows = normalizePatientImport(rows);
        if (!(await confirmAction(`Đã kiểm tra ${uniqueRows.length} y lệnh. Việc ghi có thể cập nhật y lệnh hiện có và không thực hiện trong một giao dịch. Tiếp tục?`))) return;
        const { data: existingRows, error: fetchError } = await supabase
          .from('hnm_therapeutic_orders')
          .select('id,patient_pid,order_date,meal_session,diet_code');
        if (fetchError) throw fetchError;

        const existingByKey = new Map(
          (existingRows || []).map(row => [`${row.patient_pid}|${row.order_date}|${row.meal_session}|${row.diet_code}`, row.id])
        );
        const rowsToInsert = [];

        for (const row of uniqueRows) {
          const key = `${row.patient_pid}|${row.order_date}|${row.meal_session}|${row.diet_code}`;
          const existingId = existingByKey.get(key);
          if (existingId) {
            const orderFields = { ...row };
            delete orderFields.status;
            const { error } = await supabase.from('hnm_therapeutic_orders').update(orderFields).eq('id', existingId);
            if (error) throw error;
          } else {
            rowsToInsert.push(row);
          }
        }

        if (rowsToInsert.length > 0) {
          const { error } = await supabase.from('hnm_therapeutic_orders').insert(rowsToInsert);
          if (error) throw error;
        }
        toast.success(`Đã import ${uniqueRows.length} suất ăn và đồng bộ dữ liệu hệ thống`);
        setImportResult(`Thành công: ${uniqueRows.length} suất ăn`);
        const syncTime = new Date().toLocaleString('vi-VN');
        localStorage.setItem('patient-sync-source', file.name);
        localStorage.setItem('patient-sync-time', syncTime);
        setSyncSource(file.name);
        setLastSyncAt(syncTime);
        await fetchOrders();
      } catch (error) {
        setImportResult(`Lỗi: ${error.message}. Nếu lỗi khi ghi, cần đối chiếu các dòng đã lưu trước khi thử lại.`);
        toast.error('Lỗi import: ' + error.message);
      } finally {
        setImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    reader.onerror = () => {
      setImportResult('Không thể đọc tệp y lệnh; chưa gửi dữ liệu.');
      toast.error('Không thể đọc tệp y lệnh; chưa gửi dữ liệu.');
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsArrayBuffer(file);
  };

  const handleGoogleSheetSync = async () => {
    setImporting(true);
    try {
      const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/export?format=xlsx`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Không tải được Google Sheets (${response.status})`);

      const XLSX = await import('xlsx');
      const workbook = XLSX.read(new Uint8Array(await response.arrayBuffer()), { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval: '' });
      const normalizedRows = normalizePatientImport(rows);
      if (!(await confirmAction(`Đã kiểm tra ${normalizedRows.length} y lệnh. Việc ghi không thực hiện trong một giao dịch. Tiếp tục?`))) return;

      const { data: existingRows, error: fetchError } = await supabase
        .from('hnm_therapeutic_orders')
        .select('id,patient_pid,order_date,meal_session,diet_code');
      if (fetchError) throw fetchError;

      const existingByKey = new Map(
        (existingRows || []).map(row => [`${row.patient_pid}|${row.order_date}|${row.meal_session}|${row.diet_code}`, row.id])
      );
      let inserted = 0;
      let updated = 0;

      for (const row of normalizedRows) {
        const key = `${row.patient_pid}|${row.order_date}|${row.meal_session}|${row.diet_code}`;
        const existingId = existingByKey.get(key);
        if (existingId) {
          const orderFields = { ...row };
          delete orderFields.status;
          const { error } = await supabase.from('hnm_therapeutic_orders').update(orderFields).eq('id', existingId);
          if (error) throw error;
          updated++;
        } else {
          const { error } = await supabase.from('hnm_therapeutic_orders').insert([row]);
          if (error) throw error;
          existingByKey.set(key, true);
          inserted++;
        }
      }

      toast.success(`Đã đồng bộ Google Sheets: thêm ${inserted}, cập nhật ${updated}`);
      const syncTime = new Date().toLocaleString('vi-VN');
      localStorage.setItem('patient-sync-source', `Google Sheets: ${GOOGLE_SHEET_ID}`);
      localStorage.setItem('patient-sync-time', syncTime);
      setSyncSource(`Google Sheets: ${GOOGLE_SHEET_ID}`);
      setLastSyncAt(syncTime);
      await fetchOrders();
    } catch (error) {
      toast.error('Lỗi đồng bộ Google Sheets: ' + error.message + '. Nếu lỗi khi ghi, cần đối chiếu các dòng đã lưu trước khi thử lại.');
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async () => {
    const rows = filteredOrders.map(order => ({
      'Mã bệnh nhân': order.patient_pid,
      'Tên bệnh nhân': order.patient_name,
      'Khoa lâm sàng': order.department,
      'Phòng / Giường': order.room_bed,
      'Chế độ ăn': order.diet_code,
      'Buổi ăn': order.meal_session,
      'Ngày đặt': order.order_date,
      'Trạng thái': order.status
    }));
    try {
      const XLSX = await import('xlsx');
      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Suất ăn bệnh lý');
      XLSX.writeFile(workbook, `Suat_an_benh_ly_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (error) {
      toast.error(`Không thể xuất Excel: ${error.message}`);
    }
  };

  const handleBulkDelete = async () => {
    if (!isAdmin || selectedIds.length === 0) return;
    if (!(await confirmAction(`Xóa ${selectedIds.length} suất ăn đã chọn? Thao tác không thể hoàn tác.`))) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().in('id', selectedIds);
      if (error) throw error;
      setSelectedIds([]);
      toast.success(`Đã xóa ${selectedIds.length} suất ăn`);
      await fetchOrders();
    } catch (error) {
      toast.error('Lỗi xóa dữ liệu: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!isAdmin) return toast.error('Chức năng này chỉ dành cho quản trị viên');
    const confirmation = await promptAction({
      title: 'Xóa TOÀN BỘ suất ăn bệnh lý?',
      description: 'Thao tác này xóa mọi y lệnh trong hệ thống và không thể hoàn tác.',
      label: 'Gõ XOA TAT CA để xác nhận',
      placeholder: 'XOA TAT CA',
      confirmLabel: 'Xóa toàn bộ',
      tone: 'danger',
      validate: (value) => (value === 'XOA TAT CA' ? null : 'Phải gõ đúng: XOA TAT CA'),
    });
    if (confirmation !== 'XOA TAT CA') return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('hnm_therapeutic_orders')
        .delete()
        .not('id', 'is', null);
      if (error) throw error;
      setSelectedIds([]);
      toast.success('Đã xóa toàn bộ suất ăn bệnh lý');
      await fetchOrders();
    } catch (error) {
      toast.error('Lỗi xóa toàn bộ: ' + error.message);
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelected = (id) => {
    setSelectedIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  };

  const toggleAllFiltered = () => {
    const ids = filteredOrders.map(order => order.id);
    const allSelected = ids.length > 0 && ids.every(id => selectedIds.includes(id));
    setSelectedIds(current => allSelected ? current.filter(id => !ids.includes(id)) : Array.from(new Set([...current, ...ids])));
  };

  // --- RENDER HELPERS ---
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Pending':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700"><Clock size={12}/> Chờ xử lý</span>;
      case 'Processing':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700"><Truck size={12}/> Đang giao</span>;
      case 'PACKAGED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-700"><CheckCircle2 size={12}/> Đã đóng khay</span>;
      case 'Delivered':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700"><CheckCircle2 size={12}/> Đã giao</span>;
      case 'Cancelled':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700"><XCircle size={12}/> Đã hủy</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users className="text-blue-600" /> Quản lý Suất ăn Bệnh lý
          </h1>
          <p className="text-sm text-slate-500 mt-1">Hệ thống định danh người bệnh & điều phối suất ăn (SABL)</p>
        </div>
        {selectedFileName && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            <span className="font-bold">File đã chọn:</span> {selectedFileName}
            {importing && <span className="ml-2">Đang xử lý dữ liệu...</span>}
            {!importing && importResult && (
              <span className={`ml-2 ${importResult.startsWith('Lỗi') ? 'font-bold text-red-700' : 'font-bold text-emerald-700'}`}>
                {importResult}
              </span>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchOrders}
            disabled={loading}
            className="max-md:min-h-11 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2.5 rounded-xl border border-slate-300 transition"
            title="Làm mới dữ liệu"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="max-md:min-h-11 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl font-bold text-sm border border-slate-300 transition flex items-center gap-2"
          >
            <Download size={18} /> Xuất Excel
          </button>
          <input aria-label="Chọn tệp"
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="max-md:min-h-11 bg-white hover:bg-slate-50 text-slate-700 px-5 py-2.5 rounded-xl font-bold text-sm border border-slate-300 transition flex items-center gap-2 disabled:opacity-50"
          >
            {importing ? <Loader2 className="animate-spin" size={18} /> : <UploadCloud size={18} />}
            {importing ? 'Đang import...' : 'Tải file Excel/CSV lên'}
          </button>
          <button
            type="button"
            onClick={handleGoogleSheetSync}
            disabled={importing}
            className="max-md:min-h-11 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition flex items-center gap-2 disabled:opacity-50"
          >
            <UploadCloud size={18} />
            Đồng bộ Google Sheets
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={handleDeleteAll}
              disabled={deleting || orders.length === 0}
              className="max-md:min-h-11 bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm transition flex items-center gap-2 disabled:opacity-50"
            >
              <Trash2 size={18} /> Xóa toàn bộ
            </button>
          )}
          <button 
            onClick={() => handleOpenModal()}
            className="max-md:min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-blue-200 transition flex items-center gap-2"
          >
            <Plus size={18} /> Thêm Suất ăn
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <p className="text-xs font-bold text-slate-500 uppercase">Nguồn dữ liệu gần nhất</p>
          <p className="mt-1 text-sm font-bold text-slate-800 break-all">
            {syncSource || 'Google Sheets: chưa đồng bộ'}
          </p>
          {lastSyncAt && <p className="mt-1 text-xs text-slate-500">Lần cuối: {lastSyncAt}</p>}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <p className="text-xs font-bold text-slate-500 uppercase">Tài khoản đang thao tác</p>
          <p className="mt-1 text-sm font-bold text-slate-800">{user?.email || 'Chưa xác định'}</p>
          <p className="mt-1 text-xs text-slate-500">Phiên HNM-KitchenOS</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
          <p className="text-xs font-bold text-slate-500 uppercase">Google Sheets hiện hành</p>
          <a
            href={`https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/edit`}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center max-md:min-h-11 text-sm font-bold text-blue-600 hover:underline break-all"
          >
            Mở sheet nguồn
          </a>
          <p className="mt-1 text-xs text-slate-500">Chủ sở hữu sheet không thể xác định từ liên kết công khai.</p>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide">Tổng suất ăn</p>
          <p className="text-2xl font-black text-slate-800">{stats.total}</p>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl shadow-sm border border-amber-200">
          <p className="text-xs font-semibold text-amber-600 mb-1 uppercase tracking-wide">Chờ xử lý</p>
          <p className="text-2xl font-black text-amber-700">{stats.pending}</p>
        </div>
        <div className="bg-blue-50 p-5 rounded-2xl shadow-sm border border-blue-200">
          <p className="text-xs font-semibold text-blue-600 mb-1 uppercase tracking-wide">Đang sản xuất</p>
          <p className="text-2xl font-black text-blue-700">{stats.processing}</p>
        </div>
        <div className="bg-emerald-50 p-5 rounded-2xl shadow-sm border border-emerald-200">
          <p className="text-xs font-semibold text-emerald-600 mb-1 uppercase tracking-wide">Đã giao</p>
          <p className="text-2xl font-black text-emerald-700">{stats.delivered}</p>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm theo Mã PID, Tên, Khoa, Phòng..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-500" />
            <select aria-label="Chọn giá trị lọc" 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="Pending">Chờ xử lý</option>
              <option value="Processing">Đang chế biến</option>
              <option value="PACKAGED">Đã đóng khay</option>
              <option value="Delivered">Đã giao</option>
              <option value="Cancelled">Đã hủy</option>
            </select>
          </div>
        </div>
        {isAdmin && selectedIds.length > 0 && (
          <div className="px-4 py-3 bg-blue-50 border-b border-blue-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-blue-800">
              <CheckSquare size={18} /> Đã chọn {selectedIds.length} suất ăn
            </div>
            <div className="flex gap-2">
              <button onClick={() => setSelectedIds([])} className="max-md:min-h-11 px-3 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-lg">
                Bỏ chọn
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={deleting}
                className="max-md:min-h-11 px-3 py-2 text-sm font-bold text-white bg-red-600 rounded-lg flex items-center gap-2 disabled:opacity-50"
              >
                <Trash2 size={16} /> Xóa đã chọn
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                {isAdmin && (
                  <th className="p-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={filteredOrders.length > 0 && filteredOrders.every(order => selectedIds.includes(order.id))}
                      onChange={toggleAllFiltered}
                      aria-label="Chọn tất cả suất ăn đang hiển thị"
                      className="h-4 w-4 rounded border-slate-300"
                    />
                  </th>
                )}
                <th className="p-4 font-semibold">Bệnh nhân</th>
                <th className="p-4 font-semibold">Khoa / Phòng</th>
                <th className="p-4 font-semibold">Chế độ ăn</th>
                <th className="p-4 font-semibold text-center">Buổi</th>
                <th className="p-4 font-semibold text-center">Trạng thái</th>
                <th className="p-4 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                <td colSpan={isAdmin ? 7 : 6} className="text-center py-10 text-slate-500">
                    <Loader2 className="animate-spin inline mr-2 text-blue-600" size={24} />
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="text-center py-10 text-slate-400">
                    <FileText size={48} className="mx-auto mb-3 opacity-20" />
                    Chưa có dữ liệu suất ăn nào.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    {isAdmin && (
                      <td className="p-4 text-center">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(order.id)}
                          onChange={() => toggleSelected(order.id)}
                          aria-label={`Chọn ${order.patient_name}`}
                          className="h-4 w-4 rounded border-slate-300"
                        />
                      </td>
                    )}
                    <td className="p-4">
                      <div className="font-bold text-slate-800">{order.patient_name}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">PID: {order.patient_pid}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-700">{order.department}</div>
                      <div className="text-xs text-slate-500">Phòng: {order.room_bed}</div>
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 px-2.5 py-1 rounded-md text-xs font-bold border border-orange-100">
                        <Utensils size={12} /> {order.diet_code}
                      </span>
                    </td>
                    <td className="p-4 text-center font-bold text-slate-700">
                      {order.meal_session}
                    </td>
                    <td className="p-4 text-center">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => handleOpenModal(order)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded transition" title="Sửa">
                          <FileText size={18} />
                        </button>
                        <button onClick={() => handleDelete(order.id)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition" title="Xóa">
                          <XCircle size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM / SỬA */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Users className="text-blue-400" /> 
                {editingId ? 'Cập nhật Suất ăn' : 'Thêm Suất ăn Mới'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Cột 1 */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Mã bệnh nhân (PID) <span className="text-red-500">*</span></label>
                  <input aria-label="Mã bệnh nhân (PID)" 
                    type="text" 
                    value={formData.patient_pid}
                    onChange={(e) => setFormData({...formData, patient_pid: e.target.value})}
                    placeholder="VD: BN-2026-001"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Tên bệnh nhân <span className="text-red-500">*</span></label>
                  <input aria-label="Tên bệnh nhân" 
                    type="text" 
                    value={formData.patient_name}
                    onChange={(e) => setFormData({...formData, patient_name: e.target.value})}
                    placeholder="VD: Nguyễn Văn A"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Khoa lâm sàng <span className="text-red-500">*</span></label>
                  <input aria-label="Khoa lâm sàng" 
                    type="text" 
                    value={formData.department}
                    onChange={(e) => setFormData({...formData, department: e.target.value})}
                    placeholder="VD: Khoa Nội Tiết"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Phòng / Giường <span className="text-red-500">*</span></label>
                  <input aria-label="Phòng / Giường" 
                    type="text" 
                    value={formData.room_bed}
                    onChange={(e) => setFormData({...formData, room_bed: e.target.value})}
                    placeholder="VD: P.302 - G.12"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Cột 2 */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Chế độ ăn (Diet Code) <span className="text-red-500">*</span></label>
                  <input aria-label="Chế độ ăn (Diet Code)" 
                    type="text" 
                    value={formData.diet_code}
                    onChange={(e) => setFormData({...formData, diet_code: e.target.value})}
                    placeholder="VD: Đái tháo đường, Cháo xay..."
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Buổi ăn <span className="text-red-500">*</span></label>
                  <select aria-label="Buổi ăn" 
                    value={formData.meal_session}
                    onChange={(e) => setFormData({...formData, meal_session: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">Chọn buổi ăn</option>
                    <option value="Sáng">Sáng</option>
                    <option value="Trưa">Trưa</option>
                    <option value="Chiều">Chiều</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày đặt <span className="text-red-500">*</span></label>
                  <input aria-label="Ngày đặt" 
                    type="date" 
                    value={formData.order_date}
                    onChange={(e) => setFormData({...formData, order_date: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="max-md:min-h-11 px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
              >
                Hủy
              </button>
              <button 
                onClick={handleSaveOrder}
                disabled={submitting}
                className="max-md:min-h-11 px-6 py-2 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition flex items-center gap-2"
              >
                {submitting ? <Loader2 className="animate-spin" size={18} /> : null}
                {submitting ? 'Đang lưu...' : (editingId ? 'Lưu thay đổi' : 'Thêm mới')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}