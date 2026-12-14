import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { ShieldAlert, Search, History, Database, RefreshCw, Loader2, ArrowRight, Trash2, Filter, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import { confirmAction } from '../../components/ui/ConfirmDialog';

// HÀM TRÍCH XUẤT CHI TIẾT THAY ĐỔI
const getChangeDetails = (log) => {
  const { action, old_data, new_data } = log;
  
  if (action === 'DELETE' && old_data) {
    const name = old_data.full_name || old_data.name || old_data.item_name || old_data.supplier_name || old_data.id;
    const code = old_data.staff_code || old_data.sku || old_data.product_id || old_data.batch_code || '';
    return `Đã xóa: ${name} ${code ? `(${code})` : ''}`;
  }

  if (action === 'INSERT' && new_data) {
    const name = new_data.full_name || new_data.name || new_data.item_name || new_data.supplier_name || new_data.po_code || new_data.id;
    return `Đã tạo mới: ${name}`;
  }

  if (action === 'UPDATE' && old_data && new_data) {
    const changes = [];
    const ignoreKeys = ['id', 'created_at', 'updated_at']; 

    Object.keys(new_data).forEach((key) => {
      if (ignoreKeys.includes(key)) return;
      
      const oldVal = old_data[key];
      const newVal = new_data[key];

      if (String(oldVal) !== String(newVal)) {
        const format = (v) => v === null || v === undefined || v === '' ? '(Trống)' : v;
        
        const fieldLabels = {
          full_name: 'Họ tên', agree_income: 'Lương HĐ', net_income: 'Thực lĩnh',
          department: 'Khoa phòng', position: 'Chức vụ', bank_account: 'Số TK',
          stock_quantity: 'Tồn kho', price: 'Giá bán', standard_price: 'Giá nhập',
          qty: 'Số lượng', batch_code: 'Mã lô', expiry_date: 'Hạn sử dụng',
          warehouse: 'Kho', unit: 'Đơn vị', cost: 'Giá vốn', status: 'Trạng thái',
          total_amount: 'Tổng tiền', supplier_name: 'Tên NCC'
        };
        const label = fieldLabels[key] || key;

        changes.push(
          <span key={key} className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded text-xs mr-2 mb-1 border">
            <span className="font-semibold text-slate-700">{label}:</span>
            <span className="text-rose-500 line-through">{format(oldVal)}</span>
            <ArrowRight size={12} className="text-slate-400" />
            <span className="text-emerald-600 font-bold">{format(newVal)}</span>
          </span>
        );
      }
    });

    if (changes.length === 0) return <span className="italic text-slate-400">Không có thay đổi giá trị</span>;
    
    if (changes.length > 3) {
        return (
            <div className="flex flex-wrap">
                {changes.slice(0, 3)}
                <span className="text-slate-500 text-xs font-semibold self-center">+{changes.length - 3} thay đổi khác...</span>
            </div>
        );
    }
    return <div className="flex flex-wrap max-w-2xl">{changes}</div>;
  }
  return '---';
};

export default function AuditLogManager() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('ALL');
  const [filterTable, setFilterTable] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState([]);
  const queryClient = useQueryClient();

  const { data: logs = [], isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);
      if (error) throw error;
      return data || [];
    },
    refetchOnMount: 'always',
  });

  const deleteMutation = useMutation({
    mutationFn: async (ids) => {
      const { error } = await supabase.from('audit_logs').delete().in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Đã xóa nhật ký thành công!');
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    },
    onError: (err) => toast.error('Lỗi xóa nhật ký: ' + err.message),
  });

  const handleDeleteSelected = async () => {
    if (!selectedIds.length) return;
    if ((await confirmAction(`Bạn có chắc chắn muốn xóa ${selectedIds.length} bản ghi nhật ký này?\nThao tác này không thể hoàn tác!`))) {
      deleteMutation.mutate(selectedIds);
    }
  };

  const handleDeleteOne = async (id) => {
    if ((await confirmAction('Bạn có chắc chắn muốn xóa bản ghi nhật ký này?'))) {
      deleteMutation.mutate([id]);
    }
  };

  // LẤY DANH SÁCH CÁC BẢNG ĐỂ LÀM BỘ LỌC
  const uniqueTables = useMemo(() => {
    const tables = new Set(logs.map(l => l.table_name));
    return Array.from(tables).sort();
  }, [logs]);

  // ÁP DỤNG BỘ LỌC
  const filteredLogs = useMemo(() => {
    return logs.filter(l => {
      const safeEmail = l.user_email || 'Hệ thống';
      
      const matchSearch = !searchTerm || 
        safeEmail.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (l.table_name && l.table_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (l.action && l.action.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchAction = filterAction === 'ALL' || l.action === filterAction;
      const matchTable = filterTable === 'ALL' || l.table_name === filterTable;

      return matchSearch && matchAction && matchTable;
    });
  }, [logs, searchTerm, filterAction, filterTable]);

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedIds(filteredLogs.map(l => l.id));
    else setSelectedIds([]);
  };

  const handleSelectOne = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setFilterAction('ALL');
    setFilterTable('ALL');
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'INSERT': return 'bg-emerald-100 text-emerald-700';
      case 'UPDATE': return 'bg-amber-100 text-amber-700';
      case 'DELETE': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-6 p-6 max-w-[1700px] mx-auto animate-fadeIn">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ShieldAlert className="text-rose-600" size={28} /> Nhật Ký Hoạt Động
          </h1>
          <p className="mt-1 text-sm text-slate-500">Theo dõi mọi thay đổi dữ liệu trên hệ thống (Audit Trail)</p>
        </div>
        <div className="flex gap-2">
          {selectedIds.length > 0 && (
            <Button variant="danger" onClick={handleDeleteSelected} isLoading={deleteMutation.isPending}>
              <Trash2 size={16} className="mr-2" /> Xóa đã chọn ({selectedIds.length})
            </Button>
          )}
          <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 size={16} className="mr-2 animate-spin" /> : <RefreshCw size={16} className="mr-2" />} Làm mới
          </Button>
        </div>
      </div>

      {/* BỘ LỌC VÀ TÌM KIẾM */}
      <div className="bg-white p-4 rounded-xl border shadow-sm flex flex-col xl:flex-row items-center gap-4">
        <div className="relative w-full xl:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm theo Email, Hành động, Tên bảng..." 
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)} 
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-100 outline-none text-sm transition-shadow" 
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <Filter size={18} className="text-slate-400" />
          
          <select aria-label="Chọn giá trị lọc" 
            value={filterAction} 
            onChange={e => setFilterAction(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-100 font-semibold text-slate-700 min-w-[150px]"
          >
            <option value="ALL">Tất cả Hành động</option>
            <option value="INSERT">Thêm mới (INSERT)</option>
            <option value="UPDATE">Chỉnh sửa (UPDATE)</option>
            <option value="DELETE">Xóa (DELETE)</option>
          </select>

          <select aria-label="Chọn giá trị lọc" 
            value={filterTable} 
            onChange={e => setFilterTable(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-100 font-semibold text-slate-700 min-w-[150px]"
          >
            <option value="ALL">Tất cả Dữ liệu</option>
            {uniqueTables.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          {(searchTerm || filterAction !== 'ALL' || filterTable !== 'ALL') && (
            <button onClick={resetFilters} className="max-md:min-h-11 flex items-center gap-1 text-xs font-bold text-rose-500 hover:text-rose-700 bg-rose-50 px-3 py-2 rounded-lg transition">
              <XCircle size={14} /> Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6">
            <LoadingState rows={6} variant="row" label="Đang tải nhật ký..." />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState title="Không thể tải nhật ký" message={error.message} onRetry={refetch} />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12">
             <EmptyState 
              icon={History} 
              title="Không tìm thấy nhật ký" 
              description="Không có bản ghi nào phù hợp với bộ lọc hoặc từ khóa hiện tại." 
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0f172a] text-white">
                <tr>
                  <th className="px-4 py-3 w-10 text-center">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 cursor-pointer accent-blue-500" 
                      checked={filteredLogs.length > 0 && selectedIds.length === filteredLogs.length}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Thời Gian</th>
                  <th className="px-4 py-3 whitespace-nowrap">Người Thực Hiện</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Hành Động</th>
                  <th className="px-4 py-3 whitespace-nowrap">Bảng Dữ Liệu</th>
                  <th className="px-4 py-3 min-w-[400px]">Chi Tiết Thay Đổi</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-center align-top">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 cursor-pointer accent-blue-500" 
                        checked={selectedIds.includes(log.id)}
                        onChange={() => handleSelectOne(log.id)}
                      />
                    </td>
                    <td className="px-4 py-3 text-slate-600 font-mono text-xs whitespace-nowrap align-top">
                      {new Date(log.created_at).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap align-top">{log.user_email || 'Hệ thống'}</td>
                    <td className="px-4 py-3 text-center align-top">
                      <span className={`px-2 py-1 rounded text-xs font-bold whitespace-nowrap ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-600 font-semibold align-top whitespace-nowrap">
                      <div className="flex items-center gap-1"><Database size={14}/> {log.table_name}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 align-top">
                      {getChangeDetails(log)}
                    </td>
                    <td className="px-4 py-3 text-center align-top">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleDeleteOne(log.id)}
                        className="text-red-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}