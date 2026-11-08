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
  effective_date: string;
  originalDate: number;
  [supplier: string]: string | number;
};
type PriceRecord = { supplier_id: string; ingredient_key: string; price: number; effective_date: string };
type Supplier = { supplier_id: string; supplier_name: string };

export default function PricingAndPOAutomation() {
  const { user } = useAuth();
  const [prices, setPrices] = useState<PriceRecord[]>([]);
  const [supplierRecords, setSupplierRecords] = useState<Supplier[]>([]);
  const [selectedIngredient, setSelectedIngredient] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [isGeneratingPO, setIsGeneratingPO] = useState(false);

  const fetchChartData = async () => {
    setLoading(true);
    try {
      const [priceResult, supplierResult] = await Promise.all([
        supabase.from('supplier_prices').select('supplier_id,ingredient_key,price,effective_date').order('effective_date', { ascending: true }),
        supabase.from('suppliers').select('supplier_id,supplier_name'),
      ]);
      if (priceResult.error) throw priceResult.error;
      if (supplierResult.error) throw supplierResult.error;
      const records: PriceRecord[] = priceResult.data || [];
      if (records.some(row => !row.ingredient_key || !row.supplier_id || row.price == null || !Number.isFinite(Number(row.price)) || !row.effective_date || !Number.isFinite(Date.parse(row.effective_date)))) {
        throw new Error('Dữ liệu báo giá thiếu mã, ngày hoặc giá hợp lệ; cần đối chiếu bảng supplier_prices.');
      }
      const uniquePrices = new Set(records.map(row => JSON.stringify([row.ingredient_key, row.supplier_id, row.effective_date])));
      if (uniquePrices.size !== records.length) throw new Error('Có nhiều báo giá cùng nguyên liệu, nhà cung cấp và ngày; cần đối chiếu trước khi hiển thị biểu đồ.');
      setPrices(records);
      setSupplierRecords(supplierResult.data || []);
      setSelectedIngredient(current => records.some(row => row.ingredient_key === current) ? current : records[0]?.ingredient_key || '');
      setLoadError('');
    } catch (err: unknown) {
      setPrices([]); setSupplierRecords([]); setLoadError(errorMessage(err));
      toast.error('Lỗi tải dữ liệu biểu đồ: ' + errorMessage(err));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChartData();
  }, []);
  const ingredientKeys = useMemo(() => [...new Set(prices.map(row => row.ingredient_key))], [prices]);
  const suppliers = useMemo(() => [...new Set(prices.filter(row => row.ingredient_key === selectedIngredient).map(row => row.supplier_id))], [prices, selectedIngredient]);
  const chartData = useMemo(() => {
    const grouped: Record<string, PriceChartRow> = {};
    for (const row of prices.filter(item => item.ingredient_key === selectedIngredient)) {
      const key = row.effective_date;
      if (!grouped[key]) grouped[key] = { effective_date: key, originalDate: Date.parse(key) };
      grouped[key][row.supplier_id] = Number(row.price);
    }
    return Object.values(grouped).sort((a, b) => a.originalDate - b.originalDate);
  }, [prices, selectedIngredient]);

  const handleGeneratePO = async () => {
    if (!user) return;
    setIsGeneratingPO(true);

    try {
      const { data, error } = await supabase.rpc('fn_generate_po_draft', {
        p_user_id: user.id
      });

      if (error) throw error;

      const result = data as { success: boolean; message: string; items_count?: number };
      
      if (result.success) {
        toast.success(`Tuyệt vời! Đã tạo Đơn mua hàng nháp tự động gồm ${result.items_count} mặt hàng cần nhập.`);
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
          <p className="text-sm text-slate-500 mt-1">Kiểm soát biến động giá & Tự động hóa Đơn đặt hàng (PO)</p>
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
            <TrendingUp className="text-blue-600" /> Biến động giá Nguyên liệu (Theo NCC)
          </h2>
          <label className="mb-4 block text-sm font-medium">Mã nguyên liệu
            <select className="ml-2 rounded border p-2" value={selectedIngredient} onChange={event => setSelectedIngredient(event.target.value)} disabled={!ingredientKeys.length}>
              {!ingredientKeys.length && <option value="">Chưa có báo giá</option>}
              {ingredientKeys.map(key => <option key={key} value={key}>{key}</option>)}
            </select>
          </label>
          
          <div className="h-[400px] w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center text-slate-400">
                <Loader2 className="animate-spin mr-2" /> Đang tải dữ liệu...
              </div>
            ) : loadError ? (
              <div role="alert" className="p-4 text-red-700">Không tải được báo giá: {loadError}</div>
            ) : chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 italic">
                Chưa có báo giá cho nguyên liệu này trong supplier_prices.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="effective_date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(val) => `${val/1000}k`} />
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: number) => new Intl.NumberFormat('vi-VN').format(value) + ' đ'}
                  />
                  <Legend wrapperStyle={{ paddingTop: '20px' }}/>
                  {suppliers.map((supplier, index) => (
                    <Line 
                      key={supplier} 
                      type="monotone" 
                      dataKey={supplier} 
                      name={supplierRecords.find(item => String(item.supplier_id) === String(supplier))?.supplier_name || `NCC ${supplier}`}
                      stroke={['#3b82f6', '#10b981', '#f59e0b', '#ef4444'][index % 4]}
                      strokeWidth={3}
                      dot={{ r: 4, strokeWidth: 2 }}
                      activeDot={{ r: 6 }}
                    />
                  ))}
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
                Mẹo: Hãy cập nhật giá mới vào bảng <b>supplier_price_history</b> mỗi khi NCC báo giá, biểu đồ sẽ giúp bạn phát hiện NCC nào đang tăng giá bất thường.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}