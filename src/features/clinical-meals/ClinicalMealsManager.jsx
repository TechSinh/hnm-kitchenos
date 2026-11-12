import React, { useState, useEffect, useMemo } from 'react';
import { Syringe, Activity, Soup, CheckCircle, Clock, Plus, Search, Edit2, Printer, X, Save, Truck, AlertTriangle, FileText } from 'lucide-react';
import { Trash2, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { isMockDataEnabled } from '../../lib/supabase';
import { toast } from 'sonner';
import { printThermalLabel } from '../../utils/thermalLabel.mjs';
import SablDeliveryDialog from './SablDeliveryDialog';
import {
  deleteMockTherapeuticOrder,
  listMockTherapeuticOrders,
  saveMockTherapeuticOrder
} from './sablMockStore.mjs';

// 🟢 IMPORT BỘ 3 COMPONENTS VÀ ERROR BOUNDARY
import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const DIET_TYPES = {
  BOM_XONG: { label: 'Bơm xông Xilanh', color: 'bg-red-100 text-red-700 border-red-300', icon: Syringe },
  AN_NHAT: { label: 'Muối nhạt < 1.5g', color: 'bg-amber-100 text-amber-700 border-amber-300', icon: Activity },
  CHAO_XAY: { label: 'Cháo xay mịn', color: 'bg-blue-100 text-blue-700 border-blue-300', icon: Soup },
  TIEU_DUONG: { label: 'Đái tháo đường', color: 'bg-purple-100 text-purple-700 border-purple-300', icon: Clock },
  BINH_THUONG: { label: 'Bình thường', color: 'bg-emerald-100 text-emerald-700 border-emerald-300', icon: CheckCircle },
};

const STATUS = {
  PENDING: { label: 'Chờ xử lý', color: 'text-slate-600 bg-slate-100' },
  PREPARING: { label: 'Đang chế biến', color: 'text-amber-600 bg-amber-100' },
  PACKAGED: { label: 'Đã đóng gói', color: 'text-blue-600 bg-blue-100' },
  DELIVERED: { label: 'Đã giao khoa', color: 'text-emerald-600 bg-emerald-100' },
};

const EMPTY_FORM = { patient_pid: '', patient_name: '', bed: '', dept: 'ICU', doctor: '', diagnosis: '', diet: 'BINH_THUONG', formula: '', recipe_id: '', details: '', time: '11:30', meal_session: 'SESSION_03' };
const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';
const MEAL_SESSIONS = [
  { code: 'SESSION_01', label: 'Bữa sáng chính (~06:00)', time: '06:00' },
  { code: 'SESSION_02', label: 'Bữa phụ sáng (~09:00)', time: '09:00' },
  { code: 'SESSION_03', label: 'Bữa trưa chính (~11:00)', time: '11:00' },
  { code: 'SESSION_04', label: 'Bữa phụ chiều (~14:30)', time: '14:30' },
  { code: 'SESSION_05', label: 'Bữa tối chính (~17:00)', time: '17:00' },
  { code: 'SESSION_06', label: 'Bữa phụ tối (~21:00)', time: '21:00' }
];

const DIET_CODE_MAP = {
  BOM_XONG: ['bơm', 'xông', 'xilanh'],
  AN_NHAT: ['nhạt', 'ít muối'],
  CHAO_XAY: ['cháo', 'xay', 'mịn'],
  TIEU_DUONG: ['đái tháo đường', 'tiểu đường'],
  BINH_THUONG: ['bình thường']
};

const normalizeTherapeuticOrder = (order) => {
  const dietText = String(order.diet_code || '').toLowerCase();
  const diet = Object.entries(DIET_CODE_MAP).find(([, keywords]) => keywords.some(keyword => dietText.includes(keyword)))?.[0] || 'BINH_THUONG';
  const bed = String(order.room_bed || '').replace(/^.*[-/]\s*[Gg]\.?/, '').trim() || order.room_bed || '';
  const statusMap = { Pending: 'PENDING', Processing: 'PREPARING', PREPARING: 'PREPARING', PACKAGED: 'PACKAGED', Delivered: 'DELIVERED', DELIVERED: 'DELIVERED', Cancelled: 'PENDING' };

  return {
    ...order,
    patient_name: order.patient_name || '',
    bed,
    dept: order.department || '',
    doctor: '',
    diagnosis: '',
    diet,
    formula: order.diet_code || '',
    details: `${order.meal_session || ''} - Mã BN: ${order.patient_pid || ''}`,
    time: MEAL_SESSIONS.find(session => session.code === order.meal_session)?.time
      || (order.meal_session === 'Sáng' ? '06:30' : order.meal_session === 'Trưa' ? '11:30' : '16:30'),
    status: statusMap[order.status] || 'PENDING'
  };
};

export default function ClinicalMealsManager() {
  const [meals, setMeals] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null); // 🟢 State lỗi Fetch
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  
  const [showLabelModal, setShowLabelModal] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [deliveryOrder, setDeliveryOrder] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // States cho tính năng Dị ứng
  const [allergyWarning, setAllergyWarning] = useState(null);
  const [checkingAllergy, setCheckingAllergy] = useState(false);

  const fetchMeals = async () => {
    setLoading(true);
    setFetchError(null); // Reset lỗi mỗi lần fetch
    try {
      if (isMockDataEnabled) {
        setMeals(listMockTherapeuticOrders().map(normalizeTherapeuticOrder));
        return;
      }
      const { data, error } = await supabase.from('hnm_therapeutic_orders').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setMeals((data || []).map(normalizeTherapeuticOrder));
    } catch (error) {
      setFetchError(error.message); // Lưu lỗi vào state thay vì toast
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipes = async () => {
    if (isMockDataEnabled) return;
    const { data } = await supabase.from('hnm_dishes').select('id, dish_name');
    if (data) {
      setRecipes(data.map(d => ({ id: d.id, name: d.dish_name })));
    }
  };

  useEffect(() => {
    fetchMeals();
    fetchRecipes();
    
    if (isMockDataEnabled) return undefined;

    const channel = supabase.channel('clinical-meals-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchMeals)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // TỰ ĐỘNG KIỂM TRA DỊ ỨNG KHI CHỌN BỆNH NHÂN & MÓN ĂN
  useEffect(() => {
    const checkAllergy = async () => {
      if (!form.patient_pid || !form.recipe_id || isMockDataEnabled) {
        setAllergyWarning(null);
        return;
      }
      setCheckingAllergy(true);
      try {
        const { data, error } = await supabase.rpc('check_allergy_conflict', {
          p_patient_code: form.patient_pid,
          p_dish_id: form.recipe_id
        });
        if (error) throw error;

        if (data && data.has_allergy) {
          setAllergyWarning(data.message);
        } else {
          setAllergyWarning(null);
        }
      } catch (err) {
        console.error("Lỗi check dị ứng:", err);
      } finally {
        setCheckingAllergy(false);
      }
    };

    checkAllergy();
  }, [form.patient_pid, form.recipe_id]);

  const filteredMeals = useMemo(() => {
    return meals.filter(m => {
      const matchSearch = m.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) || m.bed?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = filterDept === 'ALL' || m.dept === filterDept;
      return matchSearch && matchDept;
    });
  }, [meals, searchTerm, filterDept]);

  const handleSave = async () => {
    if (allergyWarning) {
      toast.error("Không thể lưu: Bệnh nhân bị dị ứng với món ăn này!");
      return;
    }

    if (!form.patient_name || !form.bed) {
      toast.error('Nhập tên bệnh nhân và giường');
      return;
    }
    const therapeuticForm = {
      patient_pid: form.patient_pid || `BN-${form.id || Date.now()}`,
      patient_name: form.patient_name,
      department: form.dept,
      room_bed: form.bed,
      diet_code: form.formula || DIET_TYPES[form.diet]?.label || form.diet,
      meal_session: form.meal_session || (form.time < '12:00' ? 'Sáng' : form.time < '16:00' ? 'Trưa' : 'Chiều'),
      order_date: form.order_date || new Date().toISOString().split('T')[0]
    };
    try {
      if (isMockDataEnabled) {
        saveMockTherapeuticOrder(editingId, therapeuticForm);
      } else {
        const { error } = editingId
          ? await supabase.from('hnm_therapeutic_orders').update(therapeuticForm).eq('id', editingId)
          : await supabase.from('hnm_therapeutic_orders').insert([{ ...therapeuticForm, status: 'Pending' }]);
        if (error) throw error;
      }
      toast.success(editingId ? 'Đã cập nhật y lệnh' : 'Đã thêm y lệnh');
      setShowOrderModal(false);
      fetchMeals();
    } catch (error) {
      toast.error(`Không lưu được y lệnh: ${error.message}`);
    }
  };

  const handleDelete = async (meal) => {
    if (!window.confirm(`Xóa y lệnh của bệnh nhân ${meal.patient_name}?`)) return;
    try {
      if (isMockDataEnabled) {
        deleteMockTherapeuticOrder(meal.id);
      } else {
        const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', meal.id);
        if (error) throw error;
      }
      toast.success(isMockDataEnabled ? 'Đã xóa y lệnh mẫu' : 'Đã xóa y lệnh khỏi nguồn dữ liệu chung');
      fetchMeals();
    } catch (error) {
      toast.error(`Không xóa được y lệnh: ${error.message}`);
    }
  };

  const handlePrintLabel = () => {
    try {
      printThermalLabel('SUẤT ĂN BỆNH LÝ', [
        ['Bệnh nhân', showLabelModal.patient_name],
        ['Mã bệnh nhân', showLabelModal.patient_pid],
        ['Khoa', showLabelModal.department],
        ['Phòng / giường', showLabelModal.room_bed],
        ['Chế độ ăn', showLabelModal.diet_code],
        ['Ngày / khung bữa', `${showLabelModal.order_date || ''} / ${showLabelModal.meal_session || ''}`],
        ['Mã y lệnh', showLabelModal.id],
      ], showLabelModal.id);
      setShowLabelModal(null);
    } catch (error) {
      toast.error(`Không mở được cửa sổ in: ${error.message}`);
    }
  };

  const handleEdit = (meal) => {
    const matchedRecipe = recipes.find(r => r.name === meal.formula);
    setForm({ ...meal, recipe_id: matchedRecipe?.id || '' });
    setEditingId(meal.id);
    setShowOrderModal(true);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6">
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Syringe className="w-7 h-7 text-rose-600" /> Quản lý Suất ăn Bệnh lý</h1>
            <p className="text-slate-500 mt-1 text-sm">Y lệnh dinh dưỡng chuyên biệt & In tem nhãn nhiệt</p>
          </div>
          {isMockDataEnabled && (
            <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>MOCK DATA — chỉ lưu trong bộ nhớ trình duyệt.</strong>
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={fetchMeals}
              disabled={loading}
              className="px-3 py-2 bg-white text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
              title="Đồng bộ dữ liệu mới nhất"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setAllergyWarning(null); setShowOrderModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition"><Plus className="w-4 h-4" /> Thêm Y lệnh</button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex gap-4">
          <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="px-3 py-2 border rounded-lg text-sm bg-slate-50 outline-none">
            <option value="ALL">Tất cả Khoa</option><option value="ICU">ICU</option><option value="Tim Mạch">Tim Mạch</option><option value="Nội Thận">Nội Thận</option>
          </select>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Tìm tên, giường..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
        </div>

        {/* 🟢 XỬ LÝ 3 TRẠNG THÁI TẠI ĐÂY */}
        {fetchError ? (
          <ErrorState 
            title="Không thể tải danh sách y lệnh" 
            message={fetchError} 
            onRetry={fetchMeals} 
            className="bg-white rounded-xl border-slate-200 shadow-sm"
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Bệnh nhân / Khoa</th>
                  <th className="px-4 py-3 font-semibold">Bác sĩ / Chẩn đoán</th>
                  <th className="px-4 py-3 font-semibold">Chế độ</th>
                  <th className="px-4 py-3 font-semibold">Công thức</th>
                  <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="p-8">
                      <LoadingState rows={5} variant="row" label="Đang tải y lệnh..." />
                    </td>
                  </tr>
                ) : filteredMeals.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-12">
                      <EmptyState 
                        icon={FileText} 
                        title="Chưa có y lệnh nào" 
                        description={searchTerm ? "Không tìm thấy y lệnh phù hợp với từ khóa." : "Bấm 'Thêm Y lệnh' để tạo chỉ định dinh dưỡng mới."} 
                      />
                    </td>
                  </tr>
                ) : filteredMeals.map(meal => {
                  const diet = DIET_TYPES[meal.diet] || DIET_TYPES.BINH_THUONG;
                  const DietIcon = diet.icon;
                  return (
                    <tr key={meal.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800">{meal.patient_name}</div>
                        <div className="text-xs text-blue-600 font-semibold">{meal.dept} - G.{meal.bed}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-slate-700">{meal.doctor}</div>
                        <div className="text-slate-500 italic mt-1">{meal.diagnosis}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${diet.color}`}><DietIcon className="w-3.5 h-3.5" /> {diet.label}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-normal">
                        <div className="font-semibold text-slate-800">{meal.formula}</div>
                        <div className="text-xs text-red-600 font-medium">{meal.details}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex rounded-md px-2 py-1.5 text-xs font-bold ${STATUS[meal.status]?.color}`}>
                          {STATUS[meal.status]?.label || meal.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setShowLabelModal(meal)} className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100" title="In tem"><Printer className="w-4 h-4" /></button>
                          <button onClick={() => setDeliveryOrder(meal)} className="p-2 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50" title="Giao nhận SABL"><Truck className="w-4 h-4" /></button>
                          <button onClick={() => handleEdit(meal)} className="p-2 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50" title="Sửa y lệnh"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete(meal)} className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50" title="Xóa y lệnh"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {showOrderModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden animate-fadeIn">
              <div className="bg-slate-900 px-4 py-3 flex justify-between text-white"><h3 className="font-bold">{editingId ? 'Sửa' : 'Thêm'} Y lệnh</h3><button onClick={() => setShowOrderModal(false)}><X className="w-5 h-5"/></button></div>
              <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                 <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="Mã bệnh nhân (PID) - VD: BN001" className={INPUT_CLS} value={form.patient_pid || ''} onChange={e => setForm({...form, patient_pid: e.target.value})} />
                    <input type="text" placeholder="Tên BN" className={INPUT_CLS} value={form.patient_name} onChange={e => setForm({...form, patient_name: e.target.value})} />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="Giường (VD: G.12)" className={INPUT_CLS} value={form.bed} onChange={e => setForm({...form, bed: e.target.value})} />
                    <select className={INPUT_CLS} value={form.dept} onChange={e => setForm({...form, dept: e.target.value})}><option>ICU</option><option>Tim Mạch</option><option>Nội Thận</option></select>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <select className={INPUT_CLS} value={form.diet} onChange={e => setForm({...form, diet: e.target.value})}>{Object.entries(DIET_TYPES).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                    <div className={`${INPUT_CLS} flex items-center bg-slate-50 text-slate-600`}>
                      Trạng thái do Bếp B1 quản lý
                    </div>
                 </div>
                 
                 <label className="block text-sm font-medium text-slate-700">Khung bữa ăn
                   <select className={INPUT_CLS} value={form.meal_session || MEAL_SESSIONS[2].code} onChange={e => setForm({...form, meal_session: e.target.value})}>
                     {form.meal_session && !MEAL_SESSIONS.some(session => session.code === form.meal_session) && (
                       <option value={form.meal_session}>{form.meal_session} (dữ liệu cũ)</option>
                     )}
                     {MEAL_SESSIONS.map(session => (
                       <option key={session.code} value={session.code}>{session.code} — {session.label}</option>
                     ))}
                   </select>
                 </label>
                 
                 <input type="text" placeholder="Bác sĩ chỉ định" className={INPUT_CLS} value={form.doctor} onChange={e => setForm({...form, doctor: e.target.value})} />
                 
                 {/* KHỐI CHỌN MÓN ĂN ĐỂ CHECK DỊ ỨNG */}
                 <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
                   <label className="block text-sm font-bold text-blue-800">Kiểm tra Dị ứng (Bắt buộc)</label>
                   <select 
                     className={INPUT_CLS} 
                     value={form.recipe_id || ''} 
                     onChange={(e) => {
                       const selected = recipes.find(r => r.id === e.target.value);
                       setForm({...form, recipe_id: selected?.id || '', formula: selected?.name || form.formula});
                     }}
                   >
                     <option value="">-- Chọn món ăn từ danh mục --</option>
                     {recipes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                   </select>
                   <input type="text" placeholder="Hoặc nhập công thức thủ công..." className={INPUT_CLS} value={form.formula} onChange={e => setForm({...form, formula: e.target.value})} />

                   {/* HIỂN THỊ CẢNH BÁO ĐỎ NẾU CÓ DỊ ỨNG */}
                   {checkingAllergy && <p className="text-xs text-blue-600 italic animate-pulse">Đang quét dữ liệu dị ứng bệnh nhân...</p>}
                   {allergyWarning && (
                     <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-start gap-2 animate-pulse">
                       <AlertTriangle className="w-5 h-5 shrink-0" />
                       <div className="text-sm font-bold">{allergyWarning}</div>
                     </div>
                   )}
                 </div>

                 <textarea placeholder="Ghi chú chi tiết cho Bếp..." className={INPUT_CLS} value={form.details} onChange={e => setForm({...form, details: e.target.value})} />
              </div>
              
              <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
                <button onClick={() => setShowOrderModal(false)} className="px-4 py-2 border rounded-lg">Hủy</button>
                <button 
                  onClick={handleSave} 
                  disabled={!!allergyWarning || checkingAllergy}
                  className={`px-4 py-2 text-white font-bold rounded-lg flex gap-1 ${allergyWarning || checkingAllergy ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                  <Save className="w-4 h-4"/> Lưu Y Lệnh
                </button>
              </div>
            </div>
          </div>
        )}
        
        {showLabelModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
              <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white"><h3 className="font-bold flex items-center gap-2"><Printer className="w-5 h-5 text-emerald-400"/> Xem trước Tem</h3><button onClick={() => setShowLabelModal(null)}><X className="w-5 h-5"/></button></div>
              <div className="p-6 bg-slate-200 flex justify-center">
                <div className="bg-white w-[300px] h-[180px] shadow-lg p-2.5 flex flex-col justify-between border border-slate-300">
                  <div className="border-b-2 border-black pb-1 flex justify-between items-start">
                    <div><div className="font-black text-[14px] uppercase">{showLabelModal.patient_name}</div><div className="text-[10px] font-bold">Mã BN: {showLabelModal.patient_pid}</div></div>
                    <div className="text-[9px] font-black text-white bg-black px-1.5 py-0.5 rounded">BỆNH LÝ</div>
                  </div>
                  <div className="flex-1">
                    <div className="text-[11px] font-black bg-red-600 text-white px-1 py-0.5 inline-block mb-1 rounded-sm uppercase">{DIET_TYPES[showLabelModal.diet]?.label}</div>
                    <div className="text-[10px] font-bold leading-tight mt-1 line-clamp-2">{showLabelModal.formula}</div>
                  </div>
                  <div className="flex justify-between items-end border-t pt-1 mt-1">
                    <div><div className="text-[9px] font-bold">Vị trí: {showLabelModal.dept} - {showLabelModal.room_bed}</div><div className="text-[9px] font-bold">Bữa: {showLabelModal.meal_session}</div></div>
                  </div>
                </div>
              </div>
              <div className="p-4 flex gap-2"><button onClick={() => setShowLabelModal(null)} className="flex-1 py-2 border rounded-lg font-semibold">Đóng</button><button onClick={handlePrintLabel} className="flex-[2] py-2 bg-emerald-600 text-white rounded-lg font-bold flex justify-center gap-2"><Printer className="w-4 h-4"/> Mở hộp thoại in</button></div>
            </div>
          </div>
        )}

        {deliveryOrder && (
          <SablDeliveryDialog
            order={deliveryOrder}
            onClose={() => setDeliveryOrder(null)}
            onUpdated={fetchMeals}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}