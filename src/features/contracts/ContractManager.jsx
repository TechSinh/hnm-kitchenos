import { Fragment, useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Briefcase, Plus, Search, Loader2, X, 
  AlertTriangle, CheckCircle2, Clock, 
  Trash2, Edit2, FileText, TrendingUp, DollarSign
} from 'lucide-react';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const INITIAL_FORM_DATA = {
  contract_code: '',
  partner_name: 'Bệnh viện Bạch Mai cơ sở 2',
  contract_type: 'Cung cấp suất ăn',
  sign_date: new Date().toISOString().split('T')[0],
  expiry_date: '',
  total_value: '',
  paid_amount: '0',
  status: 'Active',
  description: ''
};

export default function ContractManager() {
  const { user, role } = useAuth(); 
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [expandedContractId, setExpandedContractId] = useState(null);
  const [addendaByContract, setAddendaByContract] = useState({});
  const [addendaError, setAddendaError] = useState('');
  const [addendaBusy, setAddendaBusy] = useState(false);
  const [addendumForm, setAddendumForm] = useState(() => ({
    code: '', title: '', effectiveFrom: new Date().toISOString().slice(0, 10),
    effectiveTo: '', valueDelta: '0', description: '', key: crypto.randomUUID(),
  }));

  // --- FETCH DATA ---
  const fetchContracts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_contracts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setContracts(data || []);
    } catch (err) {
      console.error('Lỗi tải hợp đồng:', err);
      toast.error('Lỗi tải dữ liệu: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => { void fetchContracts(); }, 0);
    return () => clearTimeout(timer);
  }, []);

  // --- COMPUTED DATA & STATS ---
  const processedContracts = useMemo(() => {
    const today = new Date();
    
    return contracts.map(c => {
      const expiry = new Date(c.expiry_date);
      const diffTime = expiry - today;
      const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const remainingAmount = Number(c.total_value) - Number(c.paid_amount);
      
      return {
        ...c,
        daysLeft,
        remainingAmount,
        isExpiringSoon: daysLeft >= 0 && daysLeft <= 30,
        isExpired: daysLeft < 0
      };
    });
  }, [contracts]);

  const stats = useMemo(() => {
    const totalValue = contracts.reduce((sum, c) => sum + Number(c.total_value), 0);
    const totalPaid = contracts.reduce((sum, c) => sum + Number(c.paid_amount), 0);
    const totalDebt = totalValue - totalPaid;
    const expiringCount = processedContracts.filter(c => c.isExpiringSoon || c.isExpired).length;

    return { totalValue, totalPaid, totalDebt, expiringCount };
  }, [contracts, processedContracts]);

  const filteredContracts = useMemo(() => {
    return processedContracts.filter(c => 
      (c.contract_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.partner_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [processedContracts, searchTerm]);

  const fetchAddenda = async (contractId) => {
    const { data, error } = await supabase.from('hnm_contract_addenda')
      .select('id,addendum_code,title,effective_from,effective_to,value_delta,description,status,created_at')
      .eq('contract_id', contractId).order('effective_from', { ascending: false });
    if (error) setAddendaError(`Không tải được phụ lục: ${error.message}`);
    else setAddendaByContract(current => ({ ...current, [contractId]: data || [] }));
  };

  const toggleAddenda = async (contractId) => {
    if (expandedContractId === contractId) { setExpandedContractId(null); return; }
    setExpandedContractId(contractId);
    setAddendaError('');
    await fetchAddenda(contractId);
  };

  const saveAddendum = async (event, contractId) => {
    event.preventDefault();
    const valueDelta = Number(addendumForm.valueDelta);
    if (!isAdmin || !addendumForm.code.trim() || !addendumForm.title.trim()
      || !addendumForm.effectiveFrom || !addendumForm.description.trim()
      || !Number.isFinite(valueDelta) || Math.abs(valueDelta) >= 1e12
      || (addendumForm.effectiveTo && addendumForm.effectiveTo < addendumForm.effectiveFrom)) {
      setAddendaError('Nhập mã, tiêu đề, ngày hiệu lực, nội dung và giá trị điều chỉnh hợp lệ.');
      return;
    }
    setAddendaBusy(true);
    setAddendaError('');
    try {
      const { error } = await supabase.rpc('fn_record_contract_addendum', {
        p_contract_id: contractId, p_key: addendumForm.key,
        p_code: addendumForm.code.trim(), p_title: addendumForm.title.trim(),
        p_effective_from: addendumForm.effectiveFrom,
        p_effective_to: addendumForm.effectiveTo || null,
        p_value_delta: valueDelta, p_description: addendumForm.description.trim(),
      });
      if (error) throw error;
      toast.success('Đã lưu phụ lục ở trạng thái nháp; chưa thay đổi giá trị hoặc thời hạn hợp đồng gốc.');
      setAddendumForm({ code: '', title: '', effectiveFrom: new Date().toISOString().slice(0, 10), effectiveTo: '', valueDelta: '0', description: '', key: crypto.randomUUID() });
      await fetchAddenda(contractId);
    } catch (error) {
      setAddendaError(`Không lưu được phụ lục: ${error.message}`);
    } finally {
      setAddendaBusy(false);
    }
  };

  // --- HANDLERS ---
  const handleOpenModal = (contract = null) => {
    if (contract) {
      setEditingId(contract.id);
      setFormData({
        contract_code: contract.contract_code,
        partner_name: contract.partner_name,
        contract_type: contract.contract_type,
        sign_date: contract.sign_date,
        expiry_date: contract.expiry_date,
        total_value: contract.total_value,
        paid_amount: contract.paid_amount,
        status: contract.status,
        description: contract.description || ''
      });
    } else {
      setEditingId(null);
      setFormData(INITIAL_FORM_DATA);
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.contract_code || !formData.partner_name || !formData.expiry_date || !formData.total_value) {
      toast.error('Vui lòng nhập đầy đủ thông tin bắt buộc (*)');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        total_value: Number(formData.total_value),
        paid_amount: Number(formData.paid_amount) || 0,
        created_by: user?.id
      };

      if (editingId) {
        const { error } = await supabase.from('hnm_contracts').update(payload).eq('id', editingId);
        if (error) throw error;
        toast.success('Đã cập nhật hợp đồng!');
      } else {
        const { error } = await supabase.from('hnm_contracts').insert([payload]);
        if (error) throw error;
        toast.success('Đã thêm hợp đồng mới!');
      }
      
      setIsModalOpen(false);
      fetchContracts();
    } catch (err) {
      toast.error('Lỗi lưu dữ liệu: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return toast.error('Bạn không có quyền xóa!');
    if (!(await confirmAction('Bạn có chắc chắn muốn xóa hợp đồng này?'))) return;
    try {
      const { error } = await supabase.from('hnm_contracts').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa hợp đồng');
      fetchContracts();
    } catch (err) {
      toast.error('Lỗi khi xóa: ' + err.message);
    }
  };

  // --- RENDER HELPERS ---
  const getStatusBadge = (status, isExpired, isExpiringSoon) => {
    if (status === 'Completed') return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700"><CheckCircle2 size={12}/> Đã thanh lý</span>;
    if (status === 'Cancelled') return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700"><X size={12}/> Đã hủy</span>;
    
    if (isExpired) return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200"><AlertTriangle size={12}/> Đã hết hạn</span>;
    if (isExpiringSoon) return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200"><Clock size={12}/> Sắp hết hạn</span>;
    
    return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700"><CheckCircle2 size={12}/> Đang hiệu lực</span>;
  };

  const formatVND = (amount) => {
    return Number(amount).toLocaleString('vi-VN') + ' đ';
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Briefcase className="text-blue-600" /> Quản lý Hợp đồng Kinh tế & Đấu thầu
          </h1>
          <p className="text-sm text-slate-500 mt-1">Theo dõi giá trị hợp đồng, tiến độ thanh toán và thời hạn đấu thầu</p>
        </div>
        {isAdmin && (
          <button 
            onClick={() => handleOpenModal()}
            className="max-md:min-h-11 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm shadow-blue-200 transition flex items-center gap-2"
          >
            <Plus size={18} /> Thêm Hợp đồng
          </button>
        )}
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wide flex items-center gap-1"><FileText size={14}/> Tổng giá trị HĐ</p>
          <p className="text-xl font-black text-slate-800">{formatVND(stats.totalValue)}</p>
        </div>
        <div className="bg-emerald-50 p-5 rounded-2xl shadow-sm border border-emerald-200">
          <p className="text-xs font-semibold text-emerald-600 mb-1 uppercase tracking-wide flex items-center gap-1"><DollarSign size={14}/> Đã thanh toán</p>
          <p className="text-xl font-black text-emerald-700">{formatVND(stats.totalPaid)}</p>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl shadow-sm border border-amber-200">
          <p className="text-xs font-semibold text-amber-600 mb-1 uppercase tracking-wide flex items-center gap-1"><TrendingUp size={14}/> Công nợ còn lại</p>
          <p className="text-xl font-black text-amber-700">{formatVND(stats.totalDebt)}</p>
        </div>
        <div className={`p-5 rounded-2xl shadow-sm border ${stats.expiringCount > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
          <p className={`text-xs font-semibold mb-1 uppercase tracking-wide flex items-center gap-1 ${stats.expiringCount > 0 ? 'text-red-600' : 'text-slate-500'}`}><AlertTriangle size={14}/> HĐ sắp/đã hết hạn</p>
          <p className={`text-xl font-black ${stats.expiringCount > 0 ? 'text-red-700' : 'text-slate-800'}`}>{stats.expiringCount} Hợp đồng</p>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm mã hợp đồng, tên đối tác..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 text-slate-600 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-4 font-semibold">Mã HĐ / Đối tác</th>
                <th className="p-4 font-semibold">Thời hạn</th>
                <th className="p-4 font-semibold text-right">Giá trị HĐ</th>
                <th className="p-4 font-semibold text-right">Đã thu (Nợ)</th>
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
              ) : filteredContracts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-slate-400">
                    <Briefcase size={48} className="mx-auto mb-3 opacity-20" />
                    Chưa có hợp đồng nào.
                  </td>
                </tr>
              ) : (
                filteredContracts.map((contract) => (
                  <Fragment key={contract.id}>
                  <tr key={contract.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    <td className="p-4">
                      <div className="font-mono text-sm font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded w-fit border border-blue-100 mb-1">
                        {contract.contract_code}
                      </div>
                      <div className="font-semibold text-slate-800 text-xs truncate max-w-[200px]" title={contract.partner_name}>
                        {contract.partner_name}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="text-xs text-slate-500">Ký: {new Date(contract.sign_date).toLocaleDateString('vi-VN')}</div>
                      <div className={`text-xs font-bold mt-1 ${contract.isExpired ? 'text-red-600' : contract.isExpiringSoon ? 'text-amber-600' : 'text-slate-700'}`}>
                        Hết hạn: {new Date(contract.expiry_date).toLocaleDateString('vi-VN')}
                        {contract.isExpiringSoon && !contract.isExpired && ` (Còn ${contract.daysLeft} ngày)`}
                      </div>
                    </td>
                    <td className="p-4 text-right font-bold text-slate-800">
                      {formatVND(contract.total_value)}
                    </td>
                    <td className="p-4 text-right">
                      <div className="font-bold text-emerald-600">{formatVND(contract.paid_amount)}</div>
                      <div className="text-xs font-semibold text-red-500 mt-1">Nợ: {formatVND(contract.remainingAmount)}</div>
                    </td>
                    <td className="p-4 text-center">
                      {getStatusBadge(contract.status, contract.isExpired, contract.isExpiringSoon)}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button type="button" onClick={() => toggleAddenda(contract.id)} className="max-md:min-h-11 rounded border px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50" title="Xem phụ lục">Phụ lục</button>
                        <button onClick={() => handleOpenModal(contract)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition" title="Sửa">
                          <Edit2 size={18} />
                        </button>
                        {isAdmin && (
                          <button onClick={() => handleDelete(contract.id)} className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition" title="Xóa">
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedContractId === contract.id && <tr className="border-b bg-slate-50"><td colSpan={6} className="p-4">
                    <div className="space-y-3">
                      <div><h3 className="font-bold">Phụ lục · {contract.contract_code}</h3><p className="text-xs text-amber-800">Các dòng bên dưới là bản nháp tham chiếu; chưa cập nhật hợp đồng gốc, tổng giá trị, ngày hết hạn hoặc trạng thái pháp lý.</p></div>
                      {addendaError && <p role="alert" className="text-sm text-red-700">{addendaError}</p>}
                      {(addendaByContract[contract.id] || []).length === 0 ? <p className="text-sm text-slate-600">Chưa có phụ lục đã lưu.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th>Mã phụ lục</th><th>Nội dung</th><th>Hiệu lực</th><th>Điều chỉnh giá trị</th><th>Trạng thái</th></tr></thead><tbody>{addendaByContract[contract.id].map(addendum => <tr key={addendum.id} className="border-t"><td>{addendum.addendum_code}</td><td>{addendum.title}<p className="text-xs text-slate-500">{addendum.description}</p></td><td>{addendum.effective_from} – {addendum.effective_to || 'Không xác định'}</td><td>{formatVND(addendum.value_delta)}</td><td>{addendum.status}</td></tr>)}</tbody></table></div>}
                      {isAdmin && <form onSubmit={event => saveAddendum(event, contract.id)} className="grid gap-3 rounded border bg-white p-3 md:grid-cols-3">
                        <label className="text-sm">Mã phụ lục<input required maxLength={80} value={addendumForm.code} onChange={event => setAddendumForm(current => ({ ...current, code: event.target.value }))} className="mt-1 w-full rounded border p-2" /></label>
                        <label className="text-sm">Tiêu đề<input required maxLength={200} value={addendumForm.title} onChange={event => setAddendumForm(current => ({ ...current, title: event.target.value }))} className="mt-1 w-full rounded border p-2" /></label>
                        <label className="text-sm">Giá trị tăng/giảm (đ)<input required type="number" step="0.01" value={addendumForm.valueDelta} onChange={event => setAddendumForm(current => ({ ...current, valueDelta: event.target.value }))} className="mt-1 w-full rounded border p-2" /></label>
                        <label className="text-sm">Hiệu lực từ<input aria-label="Chọn ngày" required type="date" value={addendumForm.effectiveFrom} onChange={event => setAddendumForm(current => ({ ...current, effectiveFrom: event.target.value }))} className="mt-1 w-full rounded border p-2" /></label>
                        <label className="text-sm">Đến ngày (nếu có)<input aria-label="Chọn ngày" type="date" min={addendumForm.effectiveFrom} value={addendumForm.effectiveTo} onChange={event => setAddendumForm(current => ({ ...current, effectiveTo: event.target.value }))} className="mt-1 w-full rounded border p-2" /></label>
                        <label className="text-sm md:col-span-3">Nội dung<input required maxLength={4000} value={addendumForm.description} onChange={event => setAddendumForm(current => ({ ...current, description: event.target.value }))} className="mt-1 w-full rounded border p-2" /></label>
                        <button disabled={addendaBusy} className="max-md:min-h-11 rounded bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{addendaBusy ? 'Đang lưu…' : 'Lưu phụ lục nháp'}</button>
                      </form>}
                    </div>
                  </td></tr>}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-800 p-5 text-white flex justify-between items-center">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Briefcase className="text-blue-400" /> 
                {editingId ? 'Cập nhật Hợp đồng' : 'Thêm Hợp đồng Mới'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition">
                <X size={20}/>
              </button>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Cột 1 */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Mã hợp đồng <span className="text-red-500">*</span></label>
                  <input aria-label="Mã hợp đồng" 
                    type="text" 
                    value={formData.contract_code}
                    onChange={(e) => setFormData({...formData, contract_code: e.target.value})}
                    placeholder="VD: 02/HĐDV/2025/BVBM-HNM"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Đối tác (Khách hàng) <span className="text-red-500">*</span></label>
                  <input aria-label="Đối tác (Khách hàng)" 
                    type="text" 
                    value={formData.partner_name}
                    onChange={(e) => setFormData({...formData, partner_name: e.target.value})}
                    placeholder="VD: Bệnh viện Bạch Mai cơ sở 2"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Loại hợp đồng</label>
                  <input aria-label="Loại hợp đồng" 
                    type="text" 
                    value={formData.contract_type}
                    onChange={(e) => setFormData({...formData, contract_type: e.target.value})}
                    placeholder="VD: Cung cấp suất ăn"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Trạng thái</label>
                  <select aria-label="Trạng thái" 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="Active">Đang hiệu lực</option>
                    <option value="Completed">Đã thanh lý</option>
                    <option value="Cancelled">Đã hủy</option>
                  </select>
                </div>
              </div>

              {/* Cột 2 */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày ký</label>
                    <input aria-label="Ngày ký" 
                      type="date" 
                      value={formData.sign_date}
                      onChange={(e) => setFormData({...formData, sign_date: e.target.value})}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày hết hạn <span className="text-red-500">*</span></label>
                    <input aria-label="Ngày hết hạn" 
                      type="date" 
                      value={formData.expiry_date}
                      onChange={(e) => setFormData({...formData, expiry_date: e.target.value})}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-red-600 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Tổng giá trị hợp đồng (VNĐ) <span className="text-red-500">*</span></label>
                  <input aria-label="Tổng giá trị hợp đồng (VNĐ)" 
                    type="number" 
                    value={formData.total_value}
                    onChange={(e) => setFormData({...formData, total_value: e.target.value})}
                    placeholder="VD: 5000000000"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Số tiền đã thanh toán (VNĐ)</label>
                  <input aria-label="Số tiền đã thanh toán (VNĐ)" 
                    type="number" 
                    value={formData.paid_amount}
                    onChange={(e) => setFormData({...formData, paid_amount: e.target.value})}
                    placeholder="VD: 1000000000"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-emerald-600 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1">Ghi chú / Mô tả</label>
                <textarea aria-label="Ghi chú / Mô tả" 
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Thông tin thêm về hợp đồng..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 border-t flex justify-end gap-3">
              <button onClick={() => setIsModalOpen(false)} className="max-md:min-h-11 px-5 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition">Hủy</button>
              <button 
                onClick={handleSave}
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