import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Package, Plus, Search, Edit, Trash2, X, Save, RefreshCw, 
  UploadCloud 
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { confirmAction } from '../../components/ui/ConfirmDialog';

export default function ProductManager() {
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tất cả');

  // State Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [form, setForm] = useState({
    product_name: '', product_code: '', selling_price: 0, category: 'Nước ngọt', unit: 'Chai', stock_quantity: 0, expiry_date: ''
  });

  // ==========================================
  // 1. KIỂM TRA QUYỀN & LẤY DỮ LIỆU
  // ==========================================
  const checkAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('user_roles').select('role').eq('id', user.id).single();
      setIsAdmin(data?.role === 'ADMIN');
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      // 🟢 ĐÃ SỬA: Gọi đúng bảng hnm_products
      const { data, error } = await supabase
        .from('hnm_products')
        .select('*')
        .order('product_name', { ascending: true });
      
      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAdmin();
    fetchProducts();
  }, []);

  // ==========================================
  // 2. HÀM PHÂN LOẠI & CHUẨN HÓA DỮ LIỆU
  // ==========================================
  const guessCategory = (name) => {
    const n = name.toLowerCase();
    if (n.includes('pepsi') || n.includes('coca') || n.includes('trà') || n.includes('sting') || n.includes('nước') || n.includes('mirinda') || n.includes('7up') || n.includes('twister') || n.includes('aquafina') || n.includes('rockstar') || n.includes('juicy')) return 'Nước ngọt';
    if (n.includes('yến')) return 'Yến sào';
    if (n.includes('sữa') || n.includes('fami') || n.includes('vinamilk')) return 'Sữa & Từ sữa';
    if (n.includes('bánh') || n.includes('kẹo') || n.includes('quẩy') || n.includes('đậu') || n.includes('hạt') || n.includes('bắp')) return 'Bánh kẹo';
    if (n.includes('cơm') || n.includes('phở') || n.includes('bún') || n.includes('cháo') || n.includes('miến')) return 'Đồ khô / Gia vị';
    return 'Khác';
  };

  const guessUnit = (name) => {
    const n = name.toLowerCase();
    if (n.includes('chai')) return 'Chai';
    if (n.includes('lon')) return 'Lon';
    if (n.includes('hộp')) return 'Hộp';
    if (n.includes('gói')) return 'Gói';
    if (n.includes('suất') || n.includes('tô') || n.includes('bát')) return 'Suất';
    return 'Cái';
  };

  // ==========================================
  // 3. XỬ LÝ IMPORT FILE CSV/EXCEL
  // ==========================================
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền Import!");

    setIsImporting(true);
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const XLSX = await import('xlsx');
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(worksheet);

        // Tiền xử lý dữ liệu - Map đúng cột của Database
        const rawData = json
          .filter(row => row['Tên sản phẩm'] || row['product_name']) 
          .map(row => {
            const priceStr = String(row['Giá bán'] || row['selling_price'] || '0');
            const cleanPrice = Number(priceStr.replace(/[^\d]/g, '')) || 0;
            const name = String(row['Tên sản phẩm'] || row['product_name']).trim();
            
            return {
              product_name: name,
              product_code: (row['Mã vạch'] || row['product_code']) ? String(row['Mã vạch'] || row['product_code']).trim() : `SP-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`,
              selling_price: cleanPrice,
              category: guessCategory(name),
              unit: guessUnit(name),
              stock_quantity: Number(row['Tồn kho'] || row['stock_quantity']) || 0,
              expiry_date: null,
              status: 'ACTIVE'
            };
          });

        if (rawData.length === 0) {
          throw new Error("Không tìm thấy dữ liệu hợp lệ trong file.");
        }

        // Lọc trùng lặp theo Mã sản phẩm (product_code)
        const uniqueData = Array.from(
          new Map(rawData.map(item => [item.product_code, item])).values()
        );

        // 🟢 GỌI UPSERT VÀO BẢNG hnm_products
        const { data: upsertData, error } = await supabase
          .from('hnm_products')
          .upsert(uniqueData, { onConflict: 'product_code' })
          .select();

        if (error) {
          console.error("Chi tiết lỗi Supabase:", error);
          throw new Error(error.message || error.details || "Lỗi không xác định từ Database");
        }

        toast.success(`Import thành công ${upsertData.length} sản phẩm!`);
        fetchProducts();
      } catch (err) {
        toast.error("Lỗi Import: " + err.message);
        console.error(err);
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // ==========================================
  // 4. CRUD SẢN PHẨM (CHỈ ADMIN)
  // ==========================================
  const handleSave = async (e) => {
    e.preventDefault();
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền lưu!");
    if (!form.product_name) return toast.error("Vui lòng nhập tên sản phẩm!");

    try {
      const payload = {
        product_name: form.product_name,
        product_code: form.product_code || `SP-${Date.now()}`,
        selling_price: Number(form.selling_price),
        category: form.category,
        unit: form.unit,
        stock_quantity: Number(form.stock_quantity),
        expiry_date: form.expiry_date || null,
        status: 'ACTIVE'
      };

      if (editingId) {
        const { error } = await supabase.from('hnm_products').update(payload).eq('id', editingId);
        if (error) throw error;
        toast.success('Cập nhật sản phẩm thành công!');
      } else {
        const { error } = await supabase.from('hnm_products').insert([payload]);
        if (error) throw error;
        toast.success('Thêm sản phẩm thành công!');
      }
      setShowModal(false);
      fetchProducts();
    } catch (err) {
      toast.error("Lỗi lưu: " + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền xóa!");
    if (!(await confirmAction("Bạn có chắc muốn xóa sản phẩm này?"))) return;

    try {
      const { error } = await supabase.from('hnm_products').delete().eq('id', id);
      if (error) throw error;
      toast.success("Đã xóa sản phẩm!");
      fetchProducts();
    } catch (err) {
      toast.error("Lỗi xóa: " + err.message);
    }
  };

  // ==========================================
  // 5. BỘ LỌC & TÌM KIẾM
  // ==========================================
  const categories = ['Tất cả', 'Nước ngọt', 'Yến sào', 'Sữa & Từ sữa', 'Bánh kẹo', 'Đồ khô / Gia vị', 'Khác'];

  const filteredProducts = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return products.filter(p => {
      const matchSearch =
        String(p.product_name || '').toLowerCase().includes(keyword) ||
        String(p.product_code || '').toLowerCase().includes(keyword);
      const matchCategory = activeCategory === 'Tất cả' || p.category === activeCategory;
      return matchSearch && matchCategory;
    });
  }, [products, searchTerm, activeCategory]);

  const nearExpiryCount = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const limit = new Date(today);
    limit.setDate(limit.getDate() + 30);

    return products.filter(p => {
      if (!p.expiry_date) return false;
      const expiryDate = new Date(`${p.expiry_date}T00:00:00`);
      return expiryDate <= limit;
    }).length;
  }, [products]);

  const formatVND = (amount) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  const openEditModal = (product) => {
    setForm({
      product_name: product.product_name || '',
      product_code: product.product_code || '',
      selling_price: Number(product.selling_price || 0),
      category: product.category || 'Nước ngọt',
      unit: product.unit || 'Cái',
      stock_quantity: Number(product.stock_quantity || 0),
      expiry_date: product.expiry_date || ''
    });
    setEditingId(product.id);
    setShowModal(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      
      {/* HEADER */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Package className="w-7 h-7 text-blue-600" /> Hàng hóa Siêu thị
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý danh mục FMCG, Đồ uống & Bánh kẹo cho POS T1 & T4</p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-3">
            <input aria-label="Chọn tệp" 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept=".csv, .xlsx, .xls" 
              className="hidden" 
            />
            <button 
              onClick={() => fileInputRef.current?.click()} 
              disabled={isImporting}
              className="max-md:min-h-11 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center gap-2 shadow-sm transition-colors"
            >
              {isImporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
              {isImporting ? 'Đang Import...' : 'Import CSV/Excel'}
            </button>
            
            <button 
              onClick={() => { setForm({ product_name: '', product_code: '', selling_price: 0, category: 'Nước ngọt', unit: 'Chai', stock_quantity: 0, expiry_date: '' }); setEditingId(null); setShowModal(true); }} 
              className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" /> Thêm Hàng hóa
            </button>
          </div>
        )}
      </div>

      {/* THỐNG KÊ NHANH */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-500">
          <div className="text-sm font-semibold text-slate-500 mb-1">TỔNG MẶT HÀNG</div>
          <div className="text-2xl font-bold text-blue-600">{products.length} <span className="text-sm font-normal text-slate-500">sản phẩm</span></div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-500">
          <div className="text-sm font-semibold text-slate-500 mb-1">GIÁ TRỊ TỒN KHO</div>
          <div className="text-2xl font-bold text-emerald-600">
            {formatVND(products.reduce((sum, p) => sum + (p.selling_price * p.stock_quantity), 0))}
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
          <div className="text-sm font-semibold text-slate-500 mb-1">CẬN DATE (&lt;30 NGÀY)</div>
          <div className="text-2xl font-bold text-amber-600">{nearExpiryCount} <span className="text-sm font-normal text-slate-500">mặt hàng</span></div>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-6 flex flex-col md:flex-row justify-between gap-4">
        <div className="flex overflow-x-auto space-x-2 pb-2 md:pb-0">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`max-md:min-h-11 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                activeCategory === cat ? 'bg-blue-100 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        
        <div className="relative w-full md:w-96 shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Tìm theo Tên hoặc Mã vạch (SKU)..." 
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã vạch (SKU)</th>
                <th className="px-4 py-3 font-semibold">Tên hàng hóa</th>
                <th className="px-4 py-3 font-semibold text-center">Phân loại</th>
                <th className="px-4 py-3 font-semibold text-right">Giá bán</th>
                <th className="px-4 py-3 font-semibold text-center">Tồn kho</th>
                <th className="px-4 py-3 font-semibold text-center">Hạn sử dụng</th>
                {isAdmin && <th className="px-4 py-3 font-semibold text-center">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="7" className="p-8 text-center text-slate-500">Đang tải dữ liệu...</td></tr>
              ) : filteredProducts.length === 0 ? (
                <tr><td colSpan="7" className="p-8 text-center text-slate-500">Không tìm thấy sản phẩm nào. Hãy Import file CSV.</td></tr>
              ) : (
                filteredProducts.map(p => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.product_code || '---'}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{p.product_name}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${
                        p.category === 'Nước ngọt' ? 'bg-blue-100 text-blue-700' :
                        p.category === 'Yến sào' ? 'bg-amber-100 text-amber-700' :
                        p.category === 'Sữa & Từ sữa' ? 'bg-emerald-100 text-emerald-700' :
                        'bg-slate-100 text-slate-600'
                      }`}>
                        {p.category || 'Khác'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-blue-600">{formatVND(p.selling_price)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-semibold text-slate-700">{p.stock_quantity}</span> {p.unit}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {p.expiry_date ? (
                        <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded">
                          {new Date(p.expiry_date).toLocaleDateString('vi-VN')}
                        </span>
                      ) : '-'}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-center">
                        <button 
                          onClick={() => openEditModal(p)}
                          className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-blue-600 hover:bg-blue-50 rounded mr-1" 
                          title="Sửa"
                        >
                          <Edit className="w-4 h-4"/>
                        </button>
                        <button 
                          onClick={() => handleDelete(p.id)} 
                          className="max-md:min-h-11 max-md:min-w-11 p-1.5 text-rose-600 hover:bg-rose-50 rounded" 
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4"/>
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL THÊM/SỬA (CHỈ ADMIN) */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">{editingId ? 'Sửa Hàng hóa' : 'Thêm Hàng hóa Mới'}</h3>
              <button onClick={() => setShowModal(false)} className="hover:text-red-400 transition-colors">
                <X className="w-5 h-5"/>
              </button>
            </div>
            
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên sản phẩm <span className="text-red-500">*</span></label>
                <input aria-label="Tên sản phẩm" type="text" required value={form.product_name} onChange={e => setForm({...form, product_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Mã vạch (SKU)</label>
                  <input aria-label="Mã vạch (SKU)" type="text" value={form.product_code} onChange={e => setForm({...form, product_code: e.target.value})} placeholder="Để trống tự sinh" className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Giá bán (VNĐ)</label>
                  <input aria-label="Giá bán (VNĐ)" type="number" required value={form.selling_price} onChange={e => setForm({...form, selling_price: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phân loại</label>
                  <select aria-label="Phân loại" value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                    {categories.filter(c => c !== 'Tất cả').map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Đơn vị tính</label>
                  <select aria-label="Đơn vị tính" value={form.unit} onChange={e => setForm({...form, unit: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
                    <option value="Chai">Chai</option>
                    <option value="Lon">Lon</option>
                    <option value="Hộp">Hộp</option>
                    <option value="Gói">Gói</option>
                    <option value="Suất">Suất</option>
                    <option value="Cái">Cái</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tồn kho</label>
                  <input aria-label="Tồn kho" type="number" value={form.stock_quantity} onChange={e => setForm({...form, stock_quantity: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Hạn sử dụng</label>
                  <input aria-label="Hạn sử dụng" type="date" value={form.expiry_date || ''} onChange={e => setForm({...form, expiry_date: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="max-md:min-h-11 px-4 py-2 border rounded-lg font-semibold hover:bg-slate-50">Hủy</button>
                <button type="submit" className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 flex items-center gap-2">
                  <Save className="w-4 h-4"/> Lưu sản phẩm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}