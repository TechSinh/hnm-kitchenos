import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Utensils, Plus, Search, Edit, Trash2, X, Save, RefreshCw, 
  UploadCloud, Coffee, Power
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

// Định nghĩa kiểu dữ liệu cho Món ăn để thay thế any
interface Dish {
  id: string;
  dish_name: string;
  category: string;
  standard_price: number;
  status: string;
}

export default function MenuManager() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  
  // State Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [form, setForm] = useState({
    dish_name: '', category: 'Món chính', standard_price: 0, status: 'ACTIVE'
  });

  const categories = ['Tất cả', 'Món chính', 'Món canh', 'Món xào', 'Món tráng miệng', 'Đồ uống', 'Khác'];

  const fetchDishes = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('dishes')
        .select('*')
        .order('dish_name', { ascending: true });
      
      if (error) throw error;
      setDishes(data || []);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      toast.error("Lỗi tải thực đơn: " + msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDishes(); }, []);

  // Xử lý Import Excel/CSV
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const reader = new FileReader();

    reader.onload = async (event: ProgressEvent<FileReader>) => {
      try {
        const XLSX = await import('xlsx');
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

        const rawData = json
          .filter((row) => row['Tên món'] || row['dish_name']) 
          .map((row) => {
            const priceStr = String(row['Giá bán'] || row['standard_price'] || '0');
            const cleanPrice = Number(priceStr.replace(/[^\d]/g, '')) || 0;
            return {
              dish_name: String(row['Tên món'] || row['dish_name']).trim(),
              category: String(row['Phân loại'] || row['category'] || 'Khác'),
              standard_price: cleanPrice,
              status: 'ACTIVE'
            };
          });

        if (rawData.length === 0) throw new Error("Không tìm thấy dữ liệu hợp lệ.");

        const { data: upsertData, error } = await supabase
          .from('dishes')
          .upsert(rawData, { onConflict: 'dish_name' })
          .select();

        if (error) throw error;
        toast.success(`Import thành công ${upsertData.length} món ăn!`);
        fetchDishes();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
        toast.error("Lỗi Import: " + msg);
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Lưu món ăn (Thêm/Sửa)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.dish_name) return toast.error("Vui lòng nhập tên món ăn!");

    try {
      const payload = {
        dish_name: form.dish_name,
        category: form.category,
        standard_price: Number(form.standard_price),
        status: form.status
      };

      if (editingId) {
        const { error } = await supabase.from('dishes').update(payload).eq('id', editingId);
        if (error) throw error;
        toast.success('Cập nhật thành công!');
      } else {
        const { error } = await supabase.from('dishes').insert([payload]);
        if (error) throw error;
        toast.success('Thêm món mới thành công!');
      }
      setShowModal(false);
      fetchDishes();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      toast.error("Lỗi lưu: " + msg);
    }
  };

  // HÀM XÓA MỀM: Chuyển trạng thái thay vì xóa vĩnh viễn
  const handleToggleStatus = async (dish: Dish) => {
    const newStatus = dish.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const { error } = await supabase.from('dishes').update({ status: newStatus }).eq('id', dish.id);
      if (error) throw error;
      toast.success(newStatus === 'ACTIVE' ? 'Đã mở bán lại món này!' : 'Đã ngừng bán món này!');
      fetchDishes();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      toast.error("Lỗi cập nhật trạng thái: " + msg);
    }
  };

  // HÀM XÓA VĨNH VIỄN: Chỉ dùng khi thực sự cần xóa data test
  const handleHardDelete = async (id: string) => {
    if (!window.confirm("CẢNH BÁO: Xóa vĩnh viễn món này khỏi hệ thống? Nếu món đã có lịch sử nấu, bạn nên dùng nút 'Ngừng bán' thay vì xóa.")) return;
    try {
      const { error } = await supabase.from('dishes').delete().eq('id', id);
      if (error) {
        if (error.code === '23503') {
          return toast.error("Không thể xóa: Món này đã có lịch sử nấu. Hãy dùng chức năng 'Ngừng bán' thay vì xóa vĩnh viễn.");
        }
        throw error;
      }
      toast.success("Đã xóa món ăn!");
      fetchDishes();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      toast.error("Lỗi xóa: " + msg);
    }
  };

  const filteredDishes = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();
    return dishes.filter(d => {
      const matchSearch = String(d.dish_name || '').toLowerCase().includes(keyword);
      const matchCategory = activeCategory === 'Tất cả' || d.category === activeCategory;
      return matchSearch && matchCategory;
    });
  }, [dishes, searchTerm, activeCategory]);

  const formatVND = (amount: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  const openEditModal = (dish: Dish) => {
    setForm({
      dish_name: dish.dish_name || '',
      category: dish.category || 'Món chính',
      standard_price: Number(dish.standard_price || 0),
      status: dish.status || 'ACTIVE'
    });
    setEditingId(dish.id);
    setShowModal(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Utensils className="w-7 h-7 text-indigo-600" /> Quản lý Thực đơn
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Danh sách các món ăn phục vụ tại Căng tin</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv, .xlsx, .xls" className="hidden" />
          <button 
            onClick={() => fileInputRef.current?.click()} 
            disabled={isImporting}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 flex items-center gap-2 shadow-sm transition-colors"
          >
            {isImporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            {isImporting ? 'Đang Import...' : 'Import Excel/CSV'}
          </button>
          
          <button 
            onClick={() => { setForm({ dish_name: '', category: 'Món chính', standard_price: 0, status: 'ACTIVE' }); setEditingId(null); setShowModal(true); }} 
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-2 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" /> Thêm Món mới
          </button>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-6 flex flex-col md:flex-row justify-between gap-4">
        <div className="flex overflow-x-auto space-x-2 pb-2 md:pb-0">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                activeCategory === cat ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        
        <div className="relative w-full md:w-96 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" placeholder="Tìm tên món ăn..." 
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm" 
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} 
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold w-16 text-center">STT</th>
                <th className="px-4 py-3 font-semibold">Tên món ăn</th>
                <th className="px-4 py-3 font-semibold text-center">Phân loại</th>
                <th className="px-4 py-3 font-semibold text-right">Giá bán</th>
                <th className="px-4 py-3 font-semibold text-center">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredDishes.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-500">Không tìm thấy món ăn nào. Hãy thêm mới hoặc Import.</td></tr>
              ) : (
                filteredDishes.map((dish, index) => (
                  <tr key={dish.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-center text-slate-500 font-medium">{index + 1}</td>
                    <td className="px-4 py-3 font-bold text-slate-800 flex items-center gap-2">
                      {dish.category === 'Đồ uống' ? <Coffee className="w-4 h-4 text-amber-500"/> : <Utensils className="w-4 h-4 text-emerald-500"/>}
                      {dish.dish_name}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-block px-2 py-1 rounded text-xs font-bold bg-slate-100 text-slate-600">
                        {dish.category || 'Khác'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-indigo-600">{formatVND(dish.standard_price)}</td>
                    <td className="px-4 py-3 text-center">
                       <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${dish.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                        {dish.status === 'ACTIVE' ? 'Đang bán' : 'Ngừng bán'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex justify-center gap-1">
                        <button onClick={() => openEditModal(dish)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded" title="Sửa"><Edit className="w-4 h-4"/></button>
                        
                        <button onClick={() => handleToggleStatus(dish)} className={`p-1.5 rounded ${dish.status === 'ACTIVE' ? 'text-amber-600 hover:bg-amber-50' : 'text-emerald-600 hover:bg-emerald-50'}`} title={dish.status === 'ACTIVE' ? 'Ngừng bán' : 'Mở bán lại'}>
                          <Power className="w-4 h-4"/>
                        </button>

                        <button onClick={() => handleHardDelete(dish.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded" title="Xóa vĩnh viễn"><Trash2 className="w-4 h-4"/></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">{editingId ? 'Sửa Món ăn' : 'Thêm Món ăn Mới'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition-colors"><X className="w-5 h-5"/></button>
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên món ăn <span className="text-red-500">*</span></label>
                <input type="text" required value={form.dish_name} onChange={e => setForm({...form, dish_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="VD: Cơm thịt kho trứng" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phân loại</label>
                  <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
                    {categories.filter(c => c !== 'Tất cả').map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ)</label>
                  <input type="number" required value={form.standard_price} onChange={e => setForm({...form, standard_price: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-indigo-600" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Trạng thái</label>
                <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white">
                  <option value="ACTIVE">Đang bán (Hiện trên POS)</option>
                  <option value="INACTIVE">Ngừng bán (Ẩn)</option>
                </select>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg font-semibold hover:bg-slate-50">Hủy</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 flex items-center gap-2">
                  <Save className="w-4 h-4"/> Lưu món ăn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}