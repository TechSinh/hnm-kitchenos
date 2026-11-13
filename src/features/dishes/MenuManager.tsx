import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Utensils, Plus, Search, Edit, Trash2, X, Save, RefreshCw, 
  UploadCloud, Coffee, Power, Calendar, List, ChevronLeft, ChevronRight,
  FileSpreadsheet, Calculator, Download
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { vietnamDate } from '../../utils/vietnamDate.mjs';

interface Dish {
  id: string;
  dish_name: string;
  category: string;
  standard_price: number;
  status: string;
}

interface DailyMenu {
  id: string;
  menu_date: string;
  dish_id: string;
  meal_type: string;
}

// Mock data cấu trúc BOM (Định mức nguyên liệu) để test giao diện
const MOCK_BOM = [
  { dish_name: 'Thịt ba chỉ rang cháy cạnh', ingredient_code: 'BT005', ingredient_name: 'Thịt lợn ba chỉ', dinh_luong: 50, price: 105000 },
  { dish_name: 'Thịt ba chỉ rang cháy cạnh', ingredient_code: 'bt082', ingredient_name: 'Nạc vai đông lạnh', dinh_luong: 70, price: 72500 },
  { dish_name: 'Thịt chân giò luộc', ingredient_code: 'BT012', ingredient_name: 'Thịt lợn chân giò', dinh_luong: 90, price: 115000 },
  { dish_name: 'Canh bắp cải', ingredient_code: 'BR002', ingredient_name: 'Bắp cải', dinh_luong: 180, price: 8500 },
  { dish_name: 'Com trắng', ingredient_code: 'BGA12', ingredient_name: 'Gạo Đài Thơm', dinh_luong: 120, price: 15900 },
];

export default function MenuManager() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<'LIST' | 'CALENDAR' | 'BOM_MATRIX'>('LIST');
  
  // --- STATE CHO DANH SÁCH (LIST) ---
  const [loading, setLoading] = useState(true);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  
  // --- STATE CHO LỊCH (CALENDAR) ---
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  });
  const [dailyMenus, setDailyMenus] = useState<DailyMenu[]>([]);
  const [showAddMenuModal, setShowAddMenuModal] = useState<{ date: string, meal: string } | null>(null);
  const [selectedDishToAdd, setSelectedDishToAdd] = useState('');

  // --- STATE CHO BẢNG DỰ TRÙ (BOM_MATRIX) ---
  const [matrixDate, setMatrixDate] = useState(vietnamDate());
  const [matrixData, setMatrixData] = useState<any[]>([]);
  const [loadingMatrix, setLoadingMatrix] = useState(false);

  // --- STATE CRUD CƠ BẢN ---
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ dish_name: '', category: 'Món chính', standard_price: 0, status: 'ACTIVE' });

  const categories = ['Tất cả', 'Món chính', 'Món canh', 'Món xào', 'Món tráng miệng', 'Đồ uống', 'Khác'];

  // ================= FETCH DATA =================
  const fetchDishes = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('dishes').select('*').order('dish_name', { ascending: true });
      if (error) throw error;
      setDishes(data || []);
    } catch (err: any) {
      toast.error("Lỗi tải thực đơn: " + (err?.message || 'Lỗi không xác định'));
    } finally {
      setLoading(false);
    }
  };

  const fetchWeeklyMenus = async () => {
    try {
      const startStr = currentWeekStart.toISOString().split('T')[0];
      const end = new Date(currentWeekStart);
      end.setDate(end.getDate() + 6);
      const endStr = end.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('hnm_daily_menus')
        .select('*')
        .gte('menu_date', startStr)
        .lte('menu_date', endStr);

      if (error && error.code !== '42P01') throw error; 
      setDailyMenus(data || []);
    } catch (err: any) {
      console.error(err);
    }
  };

  const fetchMatrixData = async () => {
    setLoadingMatrix(true);
    try {
      const { data: menus, error } = await supabase
        .from('hnm_daily_menus')
        .select('dish_id, meal_type')
        .eq('menu_date', matrixDate);
      
      if (error) throw error;

      if (menus && menus.length > 0) {
        const calculated = menus.map(menu => {
          const dish = dishes.find(d => d.id === menu.dish_id);
          const bomItems = MOCK_BOM.filter(b => b.dish_name === dish?.dish_name);
          
          return {
            dish_name: dish?.dish_name || 'Món không xác định',
            meal_type: menu.meal_type,
            servings: 200, // Giả lập
            t2_servings: 150,
            t4_servings: 50,
            ingredients: bomItems.length > 0 ? bomItems : [{ ingredient_code: '-', ingredient_name: 'Chưa có định mức', dinh_luong: 0, price: 0 }]
          };
        });
        setMatrixData(calculated);
      } else {
        setMatrixData([]);
      }
    } catch (err: any) {
      toast.error('Lỗi tải dự trù: ' + (err?.message || 'Lỗi không xác định'));
    } finally {
      setLoadingMatrix(false);
    }
  };

  useEffect(() => { fetchDishes(); }, []);
  useEffect(() => { if (activeTab === 'CALENDAR') fetchWeeklyMenus(); }, [activeTab, currentWeekStart]);
  useEffect(() => { if (activeTab === 'BOM_MATRIX') fetchMatrixData(); }, [activeTab, matrixDate, dishes]);

  // ================= XỬ LÝ LỊCH & CRUD =================
  const handleAddToCalendar = async () => {
    if (!showAddMenuModal || !selectedDishToAdd) return;
    try {
      const { error } = await supabase.from('hnm_daily_menus').insert([{
        menu_date: showAddMenuModal.date,
        dish_id: selectedDishToAdd,
        meal_type: showAddMenuModal.meal
      }]);
      if (error) throw error;
      
      toast.success("Đã thêm món vào thực đơn tuần!");
      setShowAddMenuModal(null);
      setSelectedDishToAdd('');
      fetchWeeklyMenus();
    } catch (err: any) {
      toast.error("Lỗi thêm thực đơn: " + (err?.message || "Lỗi không xác định"));
    }
  };

  const handleRemoveFromCalendar = async (id: string) => {
    if (!window.confirm("Bỏ món này khỏi thực đơn tuần?")) return;
    try {
      const { error } = await supabase.from('hnm_daily_menus').delete().eq('id', id);
      if (error) throw error;
      toast.success("Đã xóa khỏi lịch!");
      fetchWeeklyMenus();
    } catch (err: any) {
      toast.error("Lỗi xóa: " + (err?.message || 'Lỗi không xác định'));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.dish_name) return toast.error("Vui lòng nhập tên món ăn!");
    try {
      const payload = { dish_name: form.dish_name, category: form.category, standard_price: Number(form.standard_price), status: form.status };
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
    } catch (err: any) { 
      toast.error("Lỗi lưu: " + (err?.message || 'Lỗi không xác định')); 
    }
  };

  const handleHardDelete = async (id: string) => {
    if (!window.confirm("Xóa vĩnh viễn món này?")) return;
    try {
      const { error } = await supabase.from('dishes').delete().eq('id', id);
      if (error) {
        if (error.code === '23503') return toast.error("Không thể xóa: Món này đã có lịch sử nấu.");
        throw error;
      }
      toast.success("Đã xóa món ăn!");
      fetchDishes();
    } catch (err: any) { 
      toast.error("Lỗi xóa: " + (err?.message || 'Lỗi không xác định')); 
    }
  };

  // 🟢 HÀM XUẤT EXCEL BẢNG DỰ TRÙ
  const exportMatrixToExcel = async () => {
    if (matrixData.length === 0) {
      return toast.warning("Không có dữ liệu dự trù để xuất Excel!");
    }
    try {
      const XLSX = await import('xlsx');
      
      // Làm phẳng dữ liệu (Flatten) để đưa vào Excel
      const excelRows: any[] = [];
      
      matrixData.forEach(dishGroup => {
        // Bỏ qua món chưa có định mức
        if (dishGroup.ingredients.length === 1 && dishGroup.ingredients[0].ingredient_name === 'Chưa có định mức') {
          excelRows.push({
            'Món': dishGroup.dish_name,
            'Mã NVL': '-',
            'Nguyên Liệu': 'Chưa có định mức',
            'Định Lượng (g)': 0,
            'Số suất': dishGroup.servings,
            'Đặt Hàng (kg)': 0,
            'T2 (150)': 0,
            'T4 (50)': 0,
            'Giá NVL': 0
          });
          return;
        }

        dishGroup.ingredients.forEach((ing: any) => {
          const orderQty = (ing.dinh_luong * dishGroup.servings) / 1000;
          const t2Qty = (ing.dinh_luong * dishGroup.t2_servings) / 1000;
          const t4Qty = (ing.dinh_luong * dishGroup.t4_servings) / 1000;

          excelRows.push({
            'Món': dishGroup.dish_name,
            'Mã NVL': ing.ingredient_code,
            'Nguyên Liệu': ing.ingredient_name,
            'Định Lượng (g)': ing.dinh_luong,
            'Số suất': dishGroup.servings,
            'Đặt Hàng (kg)': orderQty > 0 ? Number(orderQty.toFixed(2)) : 0,
            'T2 (150)': t2Qty > 0 ? Number(t2Qty.toFixed(2)) : 0,
            'T4 (50)': t4Qty > 0 ? Number(t4Qty.toFixed(2)) : 0,
            'Giá NVL': ing.price
          });
        });
      });

      const worksheet = XLSX.utils.json_to_sheet(excelRows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "DuTru_NVL");
      
      // Tự động điều chỉnh độ rộng cột
      const colWidths = [
        { wch: 30 }, // Món
        { wch: 10 }, // Mã NVL
        { wch: 25 }, // Nguyên Liệu
        { wch: 15 }, // Định lượng
        { wch: 10 }, // Số suất
        { wch: 15 }, // Đặt hàng
        { wch: 10 }, // T2
        { wch: 10 }, // T4
        { wch: 15 }, // Giá
      ];
      worksheet['!cols'] = colWidths;

      XLSX.writeFile(workbook, `DuTru_NVL_${matrixDate}.xlsx`);
      toast.success("Xuất file Excel thành công!");
    } catch (err: any) {
      toast.error("Lỗi xuất Excel: " + (err?.message || 'Lỗi không xác định'));
    }
  };

  const filteredDishes = useMemo(() => {
    return dishes.filter(d => (activeCategory === 'Tất cả' || d.category === activeCategory) && d.dish_name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [dishes, searchTerm, activeCategory]);

  const formatVND = (amount: number) => new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
  const weekDays = Array.from({ length: 7 }).map((_, i) => { const d = new Date(currentWeekStart); d.setDate(d.getDate() + i); return d; });

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER & TABS */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Utensils className="w-7 h-7 text-indigo-600" /> Quản lý Thực đơn & Dự trù
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white border rounded-lg p-1 flex shadow-sm">
            <button onClick={() => setActiveTab('LIST')} className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'LIST' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}><List size={16}/> Danh mục Món</button>
            <button onClick={() => setActiveTab('CALENDAR')} className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'CALENDAR' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}><Calendar size={16}/> Lịch tuần</button>
            <button onClick={() => setActiveTab('BOM_MATRIX')} className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'BOM_MATRIX' ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'}`}><Calculator size={16}/> Bảng Dự trù NVL</button>
          </div>
        </div>
      </div>

      {/* ================= TAB 1: DANH SÁCH MÓN ================= */}
      {activeTab === 'LIST' && (
        <>
          <div className="mb-4 flex justify-end gap-2">
             <button onClick={() => { setForm({ dish_name: '', category: 'Món chính', standard_price: 0, status: 'ACTIVE' }); setEditingId(null); setShowModal(true); }} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-2 shadow-sm"><Plus size={16}/> Thêm Món</button>
          </div>
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-white">
                <tr><th className="px-4 py-3 w-16 text-center">STT</th><th className="px-4 py-3">Tên món ăn</th><th className="px-4 py-3 text-center">Phân loại</th><th className="px-4 py-3 text-right">Giá bán</th><th className="px-4 py-3 text-center">Thao tác</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDishes.map((dish, index) => (
                  <tr key={dish.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-center">{index + 1}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{dish.dish_name}</td>
                    <td className="px-4 py-3 text-center"><span className="px-2 py-1 rounded text-xs font-bold bg-slate-100">{dish.category}</span></td>
                    <td className="px-4 py-3 text-right font-bold text-indigo-600">{formatVND(dish.standard_price)}</td>
                    <td className="px-4 py-3 text-center flex justify-center gap-2">
                       <button onClick={() => { setForm(dish); setEditingId(dish.id); setShowModal(true); }} className="text-indigo-600 hover:bg-indigo-50 p-1.5 rounded"><Edit size={16}/></button>
                       <button onClick={() => handleHardDelete(dish.id)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded"><Trash2 size={16}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ================= TAB 2: LỊCH TUẦN ================= */}
      {activeTab === 'CALENDAR' && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">
          <div className="p-4 border-b flex justify-between items-center bg-slate-50">
             <h2 className="font-bold text-slate-800 text-lg">Thực đơn tuần</h2>
             <div className="flex items-center gap-4">
               <button onClick={() => { const d = new Date(currentWeekStart); d.setDate(d.getDate() - 7); setCurrentWeekStart(d); }} className="p-2 border rounded hover:bg-slate-200"><ChevronLeft size={18}/></button>
               <span className="font-bold text-slate-700">{currentWeekStart.toLocaleDateString('vi-VN')} - {weekDays[6].toLocaleDateString('vi-VN')}</span>
               <button onClick={() => { const d = new Date(currentWeekStart); d.setDate(d.getDate() + 7); setCurrentWeekStart(d); }} className="p-2 border rounded hover:bg-slate-200"><ChevronRight size={18}/></button>
             </div>
          </div>
          <div className="flex-1 grid grid-cols-7 divide-x divide-slate-200 overflow-y-auto">
             {weekDays.map((dateObj, idx) => {
               const dateStr = dateObj.toISOString().split('T')[0];
               const isToday = new Date().toISOString().split('T')[0] === dateStr;
               const dayMeals = dailyMenus.filter(m => m.menu_date === dateStr);
               return (
                 <div key={dateStr} className={`flex flex-col ${isToday ? 'bg-indigo-50/30' : ''}`}>
                   <div className={`p-3 text-center border-b ${isToday ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-50'}`}>
                     <div className="font-bold text-sm uppercase">{['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'][idx]}</div>
                     <div className="text-xl font-black">{dateObj.getDate()}</div>
                   </div>
                   <div className="flex-1 p-2 space-y-2">
                     {dayMeals.map(menu => {
                       const dish = dishes.find(d => d.id === menu.dish_id);
                       if (!dish) return null;
                       return (
                         <div key={menu.id} className="group relative bg-white border rounded-lg p-2 text-xs shadow-sm">
                           <span className="absolute -top-2 -left-1 text-[9px] font-bold bg-indigo-100 text-indigo-700 px-1.5 rounded uppercase">{menu.meal_type}</span>
                           <div className="font-bold text-slate-800 line-clamp-2 mt-1">{dish.dish_name}</div>
                           <button onClick={() => handleRemoveFromCalendar(menu.id)} className="absolute -top-2 -right-2 bg-white text-red-500 rounded-full p-1 shadow border opacity-0 group-hover:opacity-100"><X size={12}/></button>
                         </div>
                       );
                     })}
                   </div>
                   <div className="p-2 border-t mt-auto">
                     <button onClick={() => setShowAddMenuModal({ date: dateStr, meal: 'Trưa' })} className="w-full py-1.5 border border-dashed rounded-lg text-xs font-bold text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"><Plus size={14} className="inline mr-1"/> Thêm món</button>
                   </div>
                 </div>
               );
             })}
          </div>
        </div>
      )}

      {/* ================= TAB 3: BẢNG DỰ TRÙ NVL (BOM MATRIX) ================= */}
      {activeTab === 'BOM_MATRIX' && (
        <div className="bg-white rounded-xl border shadow-sm flex flex-col h-[80vh]">
          <div className="p-4 border-b flex justify-between items-center bg-emerald-50">
            <div className="flex items-center gap-4">
              <h2 className="font-bold text-emerald-900 text-lg flex items-center gap-2"><Calculator/> Bảng Dự trù Nguyên vật liệu</h2>
              <input type="date" value={matrixDate} onChange={e => setMatrixDate(e.target.value)} className="border-emerald-300 border rounded-lg px-3 py-1.5 font-bold text-emerald-800 outline-none" />
            </div>
            {/* 🟢 ĐÃ GẮN HÀM XUẤT EXCEL VÀO NÚT */}
            <button onClick={exportMatrixToExcel} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold text-sm hover:bg-emerald-700 shadow-sm transition-all">
              <Download size={16}/> Xuất Excel
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4">
            {loadingMatrix ? (
              <div className="text-center py-10 text-slate-500">Đang tính toán định mức...</div>
            ) : matrixData.length === 0 ? (
              <div className="text-center py-10 text-slate-400 italic bg-slate-50 rounded-xl border border-dashed">
                Chưa có thực đơn cho ngày {new Date(matrixDate).toLocaleDateString('vi-VN')}. Vui lòng vào Lịch tuần để chọn món trước.
              </div>
            ) : (
              <table className="w-full text-left text-sm border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-emerald-100 text-emerald-900 text-xs uppercase">
                    <th className="border border-slate-300 p-2 text-center w-32">Món</th>
                    <th className="border border-slate-300 p-2 text-center w-20">Mã NVL</th>
                    <th className="border border-slate-300 p-2">Nguyên Liệu</th>
                    <th className="border border-slate-300 p-2 text-center w-24">Định Lượng (g)</th>
                    <th className="border border-slate-300 p-2 text-center w-24">Số suất</th>
                    <th className="border border-slate-300 p-2 text-center w-24 bg-yellow-100">Đặt Hàng (kg)</th>
                    <th className="border border-slate-300 p-2 text-center w-20">T2 (150)</th>
                    <th className="border border-slate-300 p-2 text-center w-20">T4 (50)</th>
                    <th className="border border-slate-300 p-2 text-right w-28 bg-yellow-100">Giá NVL</th>
                  </tr>
                </thead>
                <tbody>
                  {matrixData.map((dishGroup, dIdx) => {
                    if (dishGroup.ingredients.length === 1 && dishGroup.ingredients[0].ingredient_name === 'Chưa có định mức') {
                      return (
                        <tr key={dIdx} className="hover:bg-slate-50">
                          <td className="border border-slate-300 p-2 font-bold text-slate-800 bg-emerald-50 align-top">{dishGroup.dish_name}</td>
                          <td colSpan={8} className="border border-slate-300 p-2 text-center text-rose-500 italic">Món này chưa được cài đặt Định mức (BOM).</td>
                        </tr>
                      );
                    }

                    return dishGroup.ingredients.map((ing: any, iIdx: number) => {
                      const orderQty = (ing.dinh_luong * dishGroup.servings) / 1000;
                      const t2Qty = (ing.dinh_luong * dishGroup.t2_servings) / 1000;
                      const t4Qty = (ing.dinh_luong * dishGroup.t4_servings) / 1000;

                      return (
                        <tr key={`${dIdx}-${iIdx}`} className="hover:bg-slate-50">
                          {iIdx === 0 && (
                            <td rowSpan={dishGroup.ingredients.length} className="border border-slate-300 p-2 font-bold text-slate-800 bg-emerald-50 align-top">
                              {dishGroup.dish_name}
                            </td>
                          )}
                          
                          <td className="border border-slate-300 p-2 text-center font-mono text-xs">{ing.ingredient_code}</td>
                          <td className="border border-slate-300 p-2 font-semibold text-slate-700">{ing.ingredient_name}</td>
                          <td className="border border-slate-300 p-2 text-center">{ing.dinh_luong}</td>
                          <td className="border border-slate-300 p-2 text-center font-bold text-indigo-600">{dishGroup.servings}</td>
                          <td className="border border-slate-300 p-2 text-center font-black text-rose-600 bg-yellow-50">{orderQty > 0 ? orderQty.toFixed(2) : '-'}</td>
                          <td className="border border-slate-300 p-2 text-center">{t2Qty > 0 ? t2Qty.toFixed(2) : '-'}</td>
                          <td className="border border-slate-300 p-2 text-center">{t4Qty > 0 ? t4Qty.toFixed(2) : '-'}</td>
                          <td className="border border-slate-300 p-2 text-right text-slate-600 font-medium bg-yellow-50">{formatVND(ing.price)}</td>
                        </tr>
                      );
                    });
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* MODAL THÊM MÓN VÀO LỊCH */}
      {showAddMenuModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
            <div className="bg-indigo-600 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">Thêm vào Thực đơn</h3>
              <button onClick={() => setShowAddMenuModal(null)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm font-semibold text-slate-600">Ngày: {new Date(showAddMenuModal.date).toLocaleDateString('vi-VN')}</p>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Chọn Buổi</label>
                <select value={showAddMenuModal.meal} onChange={(e) => setShowAddMenuModal({...showAddMenuModal, meal: e.target.value})} className="w-full border p-2 rounded-lg">
                  <option value="Sáng">Bữa Sáng</option>
                  <option value="Trưa">Bữa Trưa</option>
                  <option value="Chiều">Bữa Chiều</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Chọn Món</label>
                <select value={selectedDishToAdd} onChange={e => setSelectedDishToAdd(e.target.value)} className="w-full border p-2 rounded-lg">
                  <option value="">-- Chọn món ăn --</option>
                  {dishes.filter(d => d.status === 'ACTIVE').map(d => <option key={d.id} value={d.id}>{d.dish_name}</option>)}
                </select>
              </div>
              <button onClick={handleAddToCalendar} disabled={!selectedDishToAdd} className="w-full py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 disabled:opacity-50">Lưu vào lịch</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL THÊM/SỬA MÓN ĂN */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">{editingId ? 'Sửa Món ăn' : 'Thêm Món ăn Mới'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div><label className="block text-xs font-bold text-slate-600 mb-1">Tên món ăn</label><input type="text" required value={form.dish_name} onChange={e => setForm({...form, dish_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold text-slate-600 mb-1">Phân loại</label><select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg bg-white">{categories.filter(c => c !== 'Tất cả').map(cat => <option key={cat} value={cat}>{cat}</option>)}</select></div>
                <div><label className="block text-xs font-bold text-slate-600 mb-1">Giá bán</label><input type="number" required value={form.standard_price} onChange={e => setForm({...form, standard_price: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg font-bold text-indigo-600" /></div>
              </div>
              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg hover:bg-slate-50">Hủy</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg flex items-center gap-2"><Save className="w-4 h-4"/> Lưu</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}