import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { 
  Users, Search, Plus, Filter, Loader2, X, 
  CheckCircle2, Clock, Truck, XCircle, FileText, 
  Utensils
} from 'lucide-react';

// Đã xóa Interface vì đây là file JSX (JavaScript thuần)

const INITIAL_FORM_DATA = {
  patient_pid: '',
  patient_name: '',
  department: '',
  room_bed: '',
  diet_code: '',
  meal_session: 'Trưa',
  order_date: new Date().toISOString().split('T')[0],
  status: 'Pending'
};

export default function PatientManager() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);

  // --- FETCH DATA ---
  const fetchOrders = async () => {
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
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // --- FILTER DATA ---
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchSearch = 
        order.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.patient_pid.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.room_bed.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchStatus = filterStatus === 'ALL' || order.status === filterStatus;
      
      return matchSearch && matchStatus;
    });
  }, [orders, searchTerm, filterStatus]);

  // --- STATS ---
  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter(o => o.status === 'Pending').length,
      processing: orders.filter(o => o.status === 'Processing').length,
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
    if (!formData.patient_pid || !formData.patient_name || !formData.department || !formData.room_bed) {
      toast.error('Vui lòng nhập đầy đủ thông tin bắt buộc (*)');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .update(formData)
          .eq('id', editingId);
        if (error) throw error;
        toast.success('Đã cập nhật suất ăn!');
      } else {
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .insert([formData]);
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

  const handleUpdateStatus = async (id, newStatus) => {
    try {
      const { error } = await supabase
        .from('hnm_therapeutic_orders')
        .update({ status: newStatus })
        .eq('id', id);
      
      if (error) throw error;
      
      // Cập nhật state local để không cần load lại bảng
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status: newStatus } : o));
      toast.success('Đã cập nhật trạng thái');
    } catch (err) {
      toast.error('Lỗi cập nhật trạng thái: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa suất ăn này?')) return;
    try {
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa suất ăn');
      fetchOrders();
    } catch (err) {
      toast.error('Lỗi khi xóa: ' + err.message);
    }
  };

  // --- RENDER HELPERS ---
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Pending':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700"><Clock size={12}/> Chờ xử lý</span>;
      case 'Processing':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700"><Truck size={12}/> Đang giao</span>;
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
        <button 
          onClick={() => handleOpenModal()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-blue-200 transition flex items-center gap-2"
        >
          <Plus size={18} /> Thêm Suất ăn
        </button>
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
          <p className="text-xs font-semibold text-blue-600 mb-1 uppercase tracking-wide">Đang giao</p>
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
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-slate-300 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="Pending">Chờ xử lý</option>
              <option value="Processing">Đang giao</option>
              <option value="Delivered">Đã giao</option>
              <option value="Cancelled">Đã hủy</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase tracking-wider border-b border-slate-200">
              <tr>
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
                  <td colSpan={6} className="text-center py-10 text-slate-500">
                    <Loader2 className="animate-spin inline mr-2 text-blue-600" size={24} />
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    <FileText size={48} className="mx-auto mb-3 opacity-20" />
                    Chưa có dữ liệu suất ăn nào.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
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
                        {order.status === 'Pending' && (
                          <button onClick={() => handleUpdateStatus(order.id, 'Processing')} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition" title="Bắt đầu giao">
                            <Truck size={18} />
                          </button>
                        )}
                        {order.status === 'Processing' && (
                          <button onClick={() => handleUpdateStatus(order.id, 'Delivered')} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded transition" title="Xác nhận đã giao">
                            <CheckCircle2 size={18} />
                          </button>
                        )}
                        
                        <button onClick={() => handleOpenModal(order)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded transition" title="Sửa">
                          <FileText size={18} />
                        </button>
                        <button onClick={() => handleDelete(order.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition" title="Xóa">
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
                  <input 
                    type="text" 
                    value={formData.patient_pid}
                    onChange={(e) => setFormData({...formData, patient_pid: e.target.value})}
                    placeholder="VD: BN-2026-001"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Tên bệnh nhân <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    value={formData.patient_name}
                    onChange={(e) => setFormData({...formData, patient_name: e.target.value})}
                    placeholder="VD: Nguyễn Văn A"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Khoa lâm sàng <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    value={formData.department}
                    onChange={(e) => setFormData({...formData, department: e.target.value})}
                    placeholder="VD: Khoa Nội Tiết"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Phòng / Giường <span className="text-red-500">*</span></label>
                  <input 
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
                  <input 
                    type="text" 
                    value={formData.diet_code}
                    onChange={(e) => setFormData({...formData, diet_code: e.target.value})}
                    placeholder="VD: Đái tháo đường, Cháo xay..."
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Buổi ăn <span className="text-red-500">*</span></label>
                  <select 
                    value={formData.meal_session}
                    onChange={(e) => setFormData({...formData, meal_session: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="Sáng">Sáng</option>
                    <option value="Trưa">Trưa</option>
                    <option value="Tối">Tối</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày đặt <span className="text-red-500">*</span></label>
                  <input 
                    type="date" 
                    value={formData.order_date}
                    onChange={(e) => setFormData({...formData, order_date: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Trạng thái</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="Pending">Chờ xử lý</option>
                    <option value="Processing">Đang giao</option>
                    <option value="Delivered">Đã giao</option>
                    <option value="Cancelled">Đã hủy</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition"
              >
                Hủy
              </button>
              <button 
                onClick={handleSaveOrder}
                disabled={submitting}
                className="px-6 py-2 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 disabled:opacity-50 transition flex items-center gap-2"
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