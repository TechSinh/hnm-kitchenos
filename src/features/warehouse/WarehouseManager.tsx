import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Loader2, Package, ArrowDownToLine, Calculator, Calendar as CalendarIcon, Tag } from 'lucide-react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { vi } from 'date-fns/locale';
import { registerLocale } from 'react-datepicker';

registerLocale('vi', vi);

const generateBatchCode = () => {
  const now = new Date();
  const dateStr = `${now.getFullYear().toString().slice(-2)}${(now.getMonth() + 1).toString().padStart(2, '0')}${now.getDate().toString().padStart(2, '0')}`;
  return `LOT-${dateStr}-${Math.floor(Math.random() * 1000)}`;
};

export default function WarehouseManager() {
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedIng, setSelectedIng] = useState('');
  const [quantity, setQuantity] = useState('10');
  const [unitPrice, setUnitPrice] = useState('0');
  const [batchCode, setBatchCode] = useState('');
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchIngredients();
  }, []);

  async function fetchIngredients() {
    setLoading(true);
    const { data, error } = await supabase.from('ingredients').select('*').order('item_name');
    if (data) {
      setIngredients(data);
      if (data.length > 0) {
        setSelectedIng(data[0].ingredient_id);
        setUnitPrice(data[0].standard_price.toString());
      }
    } else if (error) {
      toast.error("Lỗi tải danh mục nguyên liệu: " + error.message);
    }
    setLoading(false);
  }

  const handleIngredientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedIng(id);
    const ing = ingredients.find(i => i.ingredient_id === id);
    if (ing) setUnitPrice(ing.standard_price.toString());
  };

  const totalCost = Number(quantity) * Number(unitPrice);
  const currentIngData = ingredients.find(i => i.ingredient_id === selectedIng);

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedIng || Number(quantity) <= 0 || !expiryDate) {
      return toast.warning('Vui lòng nhập đầy đủ thông tin hợp lệ!');
    }

    setIsSubmitting(true);
    try {
      const formattedExpiryDate = expiryDate.toISOString().split('T')[0];
      const finalBatchCode = batchCode.trim() || generateBatchCode();

      // GỌI RPC XỬ LÝ TRỌN GÓI (NHẬP KHO + TẠO LÔ)
      const { data, error } = await supabase.rpc('fn_process_import', {
        p_ingredient_id: selectedIng,
        p_name: currentIngData?.item_name || '',
        p_batch_code: finalBatchCode,
        p_qty: Number(quantity),
        p_unit: currentIngData?.unit || '',
        p_cost: Number(unitPrice),
        p_expiry_date: formattedExpiryDate,
        p_warehouse: 'Hầm B1'
      });

      if (error) throw error;
      
      toast.success(`Nhập kho thành công! Tồn kho mới: ${data.new_stock} ${currentIngData?.unit}`);
      setQuantity('10');
      setBatchCode('');
      setExpiryDate(null);
      fetchIngredients(); 
    } catch (error: any) {
      toast.error("Lỗi: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center font-sans">
      <div className="w-full max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Package className="w-7 h-7 text-blue-600" /> Nhập kho Nguyên vật liệu
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Ghi nhận số lượng, giá mua, số Lô và Hạn sử dụng</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 bg-blue-600 text-white flex items-center gap-2">
            <ArrowDownToLine size={20} />
            <h2 className="font-bold">Tạo Phiếu Nhập Kho</h2>
          </div>
          
          <form onSubmit={handleImport} className="p-6 grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-slate-700 block mb-1">Nguyên liệu</label>
              <select value={selectedIng} onChange={handleIngredientChange} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                {ingredients.map(i => <option key={i.ingredient_id} value={i.ingredient_id}>{i.item_name} ({i.unit})</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Số lượng nhập</label>
              <input type="number" step="0.1" min="0.1" value={quantity} onChange={e => setQuantity(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" required />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Đơn giá (VNĐ)</label>
              <input type="number" min="0" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" required />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1 flex items-center gap-1"><Tag size={14}/> Mã Lô</label>
              <input type="text" value={batchCode} onChange={e => setBatchCode(e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Tự tạo" />
            </div>
            <div className="relative">
              <label className="text-sm font-medium text-slate-700 block mb-1 flex items-center gap-1"><CalendarIcon size={14}/> Hạn sử dụng <span className="text-red-500">*</span></label>
              <DatePicker selected={expiryDate} onChange={(date) => setExpiryDate(date)} dateFormat="dd/MM/yyyy" locale="vi" placeholderText="dd/mm/yyyy" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-800" wrapperClassName="w-full" required />
            </div>

            <div className="md:col-span-6 flex justify-end mt-2">
              <button type="submit" disabled={isSubmitting} className="px-8 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg transition flex items-center justify-center gap-2 disabled:opacity-50">
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Xác nhận Nhập Kho"}
              </button>
            </div>
          </form>

          {currentIngData && (
            <div className="bg-slate-50 border-t border-slate-200 p-4 grid grid-cols-3 gap-4 rounded-b-2xl">
              <div className="text-sm"><span className="text-slate-500 block">Tồn kho hiện tại:</span><span className="font-bold text-slate-800 text-lg">{currentIngData.stock_quantity || 0} {currentIngData.unit}</span></div>
              <div className="text-sm"><span className="text-slate-500 block">Tồn kho sau khi nhập:</span><span className="font-bold text-blue-600 text-lg">{(currentIngData.stock_quantity || 0) + Number(quantity || 0)} {currentIngData.unit}</span></div>
              <div className="text-sm text-right"><span className="text-slate-500 block flex items-center justify-end gap-1"><Calculator size={14}/> Tổng tiền phiếu:</span><span className="font-bold text-rose-600 text-lg">{totalCost.toLocaleString('vi-VN')} đ</span></div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-800 text-white flex justify-between items-center">
            <h2 className="font-bold">Danh mục Nguyên liệu & Tồn kho Tổng</h2>
          </div>
          {loading ? (
            <div className="p-10 text-center text-slate-500 flex flex-col items-center"><Loader2 className="w-6 h-6 animate-spin mb-2" /> Đang tải...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-600 border-b">
                <tr>
                  <th className="p-4 font-semibold">Mã NVL</th>
                  <th className="p-4 font-semibold">Tên nguyên liệu</th>
                  <th className="p-4 font-semibold text-right">Giá nhập mới nhất</th>
                  <th className="p-4 font-semibold text-center">Đơn vị</th>
                  <th className="p-4 font-semibold text-right text-blue-700">Tồn kho Tổng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ingredients.map((ing) => (
                  <tr key={ing.ingredient_id} className="hover:bg-slate-50 transition">
                    <td className="p-4 text-xs font-mono text-slate-400">{ing.item_code}</td>
                    <td className="p-4 font-bold text-slate-800">{ing.item_name}</td>
                    <td className="p-4 text-right font-bold text-emerald-600">{Number(ing.standard_price).toLocaleString('vi-VN')} đ</td>
                    <td className="p-4 text-center text-slate-500">{ing.unit}</td>
                    <td className="p-4 text-right"><span className={`px-3 py-1 rounded-md font-black ${ing.stock_quantity > 0 ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>{ing.stock_quantity || 0}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}