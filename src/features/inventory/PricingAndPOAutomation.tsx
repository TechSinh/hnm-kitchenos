import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { errorMessage } from '../../utils/errorMessage';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { 
  TrendingUp, Sparkles, CheckCircle2, Loader2, PackagePlus, DollarSign
} from 'lucide-react';

type PriceChartRow = {
  date_label: string;
  originalDate: number;
  [ingredient: string]: string | number;
};
type PriceRecord = { ingredient_id: string; item_name: string; price: number; receipt_date: string };
type Ingredient = { ingredient_id: string; item_name: string };

export default function PricingAndPOAutomation() {
  const { user } = useAuth();
  const [prices, setPrices] = useState<PriceRecord[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [selectedIngredient, setSelectedIngredient] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [isGeneratingPO, setIsGeneratingPO] = useState(false);

  const fetchChartData = async () => {
    setLoading(true);
    try {
      // 🟢 Đã sửa import_date -> receipt_date
      const [priceResult, ingredientResult] = await Promise.all([
        supabase
          .from('hnm_stock_receipt_items')
          .select('ingredient_id, unit_price, hnm_stock_receipts!inner(receipt_date)')
          .order('hnm_stock_receipts(receipt_date)', { ascending: true }),
        supabase.from('hnm_ingredients').select('ingredient_id, item_name').order('item_name')
      ]);

      if (priceResult.error) throw priceResult.error;
      if (ingredientResult.error) throw ingredientResult.error;

      const ingData = ingredientResult.data || [];
      setIngredients(ingData);

      const records: PriceRecord[] = (priceResult.data || []).map((row: any) => {
        const ing = ingData.find(i => i.ingredient_id === row.ingredient_id);
        return {
          ingredient_id: row.ingredient_id,
          item_name: ing ? ing.item_name : row.ingredient_id,
          price: row.unit_price,
          receipt_date: row.hnm_stock_receipts?.receipt_date || '' // 🟢 Đã sửa
        };
      }).filter(r => r.receipt_date && r.price > 0);

      setPrices(records);
      setSelectedIngredient(current => 
        ingData.some(row => row.ingredient_id === current) ? current : ingData[0]?.ingredient_id || ''
      );
      setLoadError('');
    } catch (err: unknown) {
      setPrices([]); setIngredients([]); setLoadError(errorMessage(err));
      toast.error('Lỗi tải dữ liệu biểu đồ: ' + errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChartData();
  }, []);

  const chartData = useMemo(() => {
    const grouped: Record<string, PriceChartRow> = {};
    const filtered = prices.filter(item => item.ingredient_id === selectedIngredient);
    
    filtered.forEach(row => {
      // 🟢 Đã sửa receipt_date
      const dateObj = new Date(row.receipt_date);
      const dateLabel = `${dateObj.getDate()}/${dateObj.getMonth() + 1}`;
      const key = row.receipt_date;

      if (!grouped[key]) {
        grouped[key] = { date_label: dateLabel, originalDate: dateObj.getTime() };
      }
      
      const ingName = row.item_name;
      const currentVal = grouped[key][ingName];
      if (typeof currentVal === 'number') {
        grouped[key][ingName] = (currentVal + row.price) / 2;
      } else {
        grouped[key][ingName] = row.price;
      }
    });

    return Object.values(grouped).sort((a, b) => a.originalDate - b.originalDate);
  }, [prices, selectedIngredient]);

  const selectedIngName = ingredients.find(i => i.ingredient_id === selectedIngredient)?.item_name || '';

  const handleGeneratePO = async () => {
    if (!user) return;
    setIsGeneratingPO(true);
    try {
      const { data, error } = await supabase.rpc('fn_generate_po_draft', { p_user_id: user.id });
      if (error) throw error;
      const result = data as { success: boolean; message: string; items_count?: number };
      if (result.success) {
        toast.success(`Đã tạo Đơn mua hàng nháp tự động gồm ${result.items_count} mặt hàng cần nhập.`);
      } else {
        toast.info(result.message);
      }
    } catch (err: unknown) {
      toast.error('Lỗi tạo PO: ' + errorMessage(err));
    } finally {
      setIsGeneratingPO(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Trung tâm Thu mua Thông minh</h1>
          <p className="text-sm text-slate-500 mt-1">Kiểm soát biến động giá nhập kho & Tự động hóa Đơn đặt hàng (PO)</p>
        </div>
        
        <button 
          onClick={handleGeneratePO}
          disabled={isGeneratingPO}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-200 hover:shadow-xl hover:scale-105 transition-all disabled:opacity-70"
        >
          {isGeneratingPO ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} className="text-yellow-300" />}
          {isGeneratingPO ? 'Đang phân tích kho...' : 'Quét & Tự động tạo PO'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* CỘT TRÁI: BIỂU ĐỒ */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
            <TrendingUp className="text-blue-600" /> Biến động giá Nhập kho Thực tế
          </h2>
          <div className="mb-4 flex items-center gap-4">
            <label className="text-sm font-medium">Chọn nguyên liệu:</label>
            <select aria-label="Chọn nguyên liệu" 
              className="rounded-lg border-slate-300 border px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500" 
              value={selectedIngredient} 
              onChange={event => setSelectedIngredient(event.target.value)} 
              disabled={!ingredients.length}
            >
              {!ingredients.length && <option value="">Chưa có dữ liệu</option>}
              {ingredients.map(ing => (
                <option key={ing.ingredient_id} value={ing.ingredient_id}>{ing.item_name}</option>
              ))}
            </select>
          </div>
          
          <div className="h-[400px] w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center text-slate-400">
                <Loader2 className="animate-spin mr-2" /> Đang tải dữ liệu...
              </div>
            ) : loadError ? (
              <div role="alert" className="p-4 text-red-700 bg-red-50 rounded-lg">{loadError}</div>
            ) : chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 italic bg-slate-50 rounded-xl border border-dashed border-slate-300">
                Chưa có lịch sử nhập kho cho nguyên liệu này.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date_label" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(val) => `${val/1000}k`} />
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: number) => new Intl.NumberFormat('vi-VN').format(value) + ' đ'}
                    labelFormatter={(label) => `Ngày nhập: ${label}`}
                  />
                  <Legend wrapperStyle={{ paddingTop: '20px' }}/>
                  <Line 
                    type="monotone" 
                    dataKey={selectedIngName} 
                    name={selectedIngName}
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* CỘT PHẢI */}
        <div className="bg-white rounded-2xl shadow-sm border p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <PackagePlus className="text-green-600" /> Quy trình Tạo PO Tự động
            </h2>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">1</div>
                <div>
                  <p className="font-semibold text-slate-700 text-sm">Quét tồn kho</p>
                  <p className="text-xs text-slate-500">Hệ thống kiểm tra số lượng thực tế của toàn bộ nguyên liệu.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">2</div>
                <div>
                  <p className="font-semibold text-slate-700 text-sm">Tính toán Điểm đặt hàng</p>
                  <p className="text-xs text-slate-500">So sánh với mức tiêu hao trung bình và thời gian giao hàng.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">3</div>
                <div>
                  <p className="font-semibold text-slate-700 text-sm">Chọn NCC Tối ưu</p>
                  <p className="text-xs text-slate-500">Tự động điền NCC có giá rẻ nhất tại thời điểm hiện tại.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center font-bold shrink-0"><CheckCircle2 size={16}/></div>
                <div>
                  <p className="font-semibold text-slate-700 text-sm">Sinh Đơn nháp</p>
                  <p className="text-xs text-slate-500">Quản lý chỉ cần vào duyệt và bấm gửi NCC.</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-orange-50 border border-orange-100 rounded-xl">
            <div className="flex items-start gap-2">
              <DollarSign size={16} className="text-orange-500 mt-0.5 shrink-0" />
              <p className="text-xs text-orange-700 font-medium">
                Mẹo: Dữ liệu biểu đồ được lấy trực tiếp từ Phiếu nhập kho. Hãy đảm bảo bộ phận kho luôn nhập đúng giá tiền khi nhận hàng để biểu đồ phản ánh chính xác nhất.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}