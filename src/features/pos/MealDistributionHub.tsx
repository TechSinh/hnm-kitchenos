import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import { 
  Search, CreditCard, CheckCircle2, AlertTriangle, 
  Coffee, Utensils, ChevronRight, UserCheck,
  Minus, Plus, Loader2, Banknote, History, Clock
} from 'lucide-react';

// 🟢 Thêm category để phân biệt món Sáng/Ca
type Dish = { id: string; name: string; selling_price: number; food_cost_percentage: number; category: string; };
type HistoryLog = { 
  id: string; 
  dishName: string; 
  mealType: 'SÁNG' | 'CA'; 
  time: string; 
  amountDeducted: number;
};
type Staff = { id: string; name: string; email: string; check_in_time: string; total_hours: number; };

export default function MealDistributionHub() {
  const { user } = useAuth();
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [isLoadingMenu, setIsLoadingMenu] = useState(true);
  
  const [staffCode, setStaffCode] = useState('');
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  
  const [activeMealType, setActiveMealType] = useState<'SÁNG' | 'CA'>('CA');
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [quantity, setQuantity] = useState<number>(1); 
  
  const [history, setHistory] = useState<HistoryLog[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    fetchMenu();
  }, []);

  const fetchMenu = async () => {
    setIsLoadingMenu(true);
    try {
      const today = new Date();
      const offset = today.getTimezoneOffset();
      const localDate = new Date(today.getTime() - (offset * 60 * 1000));
      const todayStr = localDate.toISOString().split('T')[0];
      
      // 🟢 Lấy thêm category
      const { data, error } = await supabase
        .from('daily_menus')
        .select(`dish_id, products (product_id, product_name, selling_price, category)`)
        .eq('serve_date', todayStr);

      if (error) throw error;

      const formattedData = (data || []).map((item: any) => ({
        id: item.products?.product_id || item.dish_id,
        name: item.products?.product_name || 'Món ăn không xác định',
        selling_price: item.products?.selling_price || 0,
        category: item.products?.category || 'Món chính',
        food_cost_percentage: Math.floor(Math.random() * 50) + 20 
      }));
      setDishes(formattedData);
    } catch (err: any) {
      toast.error('Lỗi tải thực đơn: ' + err.message);
    } finally {
      setIsLoadingMenu(false);
    }
  };

  const handleScanStaff = () => {
    if (staffCode !== 'NV001') {
      toast.error('Mã nhân viên không hợp lệ!');
      return;
    }

    const mockStaff: Staff = {
      id: 'staff-uuid-123',
      name: 'Nguyễn Văn A (Khoa Dinh Dưỡng)',
      email: 'nva@hnm.vn',
      check_in_time: '04:55', 
      total_hours: 8.5,       
    };

    setSelectedStaff(mockStaff);
    setHistory([]); 
    setSelectedDish(null);
    
    // Mặc định mở tab Ca
    setActiveMealType('CA');
    toast.success(`Đã nhận diện: ${mockStaff.name}`);
  };

  const getMealQuota = (type: 'SÁNG' | 'CA') => {
    if (!selectedStaff) return { isEligible: false, maxAmount: 0, usedCount: 0 };
    
    let isEligible = false;
    let maxAmount = 0;

    if (type === 'SÁNG' && selectedStaff.check_in_time <= '05:00') {
      isEligible = true; maxAmount = 15000;
    } else if (type === 'CA' && selectedStaff.total_hours >= 8) {
      isEligible = true; maxAmount = 40000;
    }

    const usedCount = history.filter(h => h.mealType === type).length;
    return { isEligible, maxAmount, usedCount };
  };

  // 🟢 HÀM TÍNH TIỀN THÔNG MINH (Tự động nhận diện Sáng/Ca dựa trên Category)
  const calculatePayment = (dish: Dish, qty: number) => {
    // Nếu là Món nước (Cháo, Phở, Bún) -> Tính vào Suất Sáng (15k)
    // Nếu là Món chính (Cơm) -> Tính vào Suất Ca (40k)
    const mealType: 'SÁNG' | 'CA' = dish.category === 'Món nước' ? 'SÁNG' : 'CA';
    
    const quota = getMealQuota(mealType);
    const totalPrice = dish.selling_price * qty;

    // Nếu không đủ điều kiện hoặc đã dùng hết suất của loại đó -> Trả full giá
    if (!quota.isEligible || quota.usedCount >= 1) {
      return { amount: totalPrice, type: mealType }; 
    }

    // Nếu còn suất: Chỉ trả phần vượt quá định mức
    const amountOver = totalPrice - quota.maxAmount;
    return { amount: amountOver > 0 ? amountOver : 0, type: mealType };
  };

  const paymentInfo = selectedDish ? calculatePayment(selectedDish, quantity) : { amount: 0, type: 'CA' as const };

  const handleDistribute = async () => {
    if (!selectedStaff || !selectedDish || !user) return;

    setIsProcessing(true);
    
    try {
      await new Promise(resolve => setTimeout(resolve, 600));

      const newLog: HistoryLog = {
        id: Date.now().toString(),
        dishName: selectedDish.name,
        mealType: paymentInfo.type, // Ghi nhận đúng loại suất đã bị trừ
        time: new Date().toLocaleTimeString('vi-VN', { hour12: false }), // 🟢 Giờ chính xác
        amountDeducted: paymentInfo.amount
      };

      setHistory(prev => [newLog, ...prev]);

      const actionText = paymentInfo.amount > 0 
        ? `Trừ lương: ${new Intl.NumberFormat('vi-VN').format(paymentInfo.amount)} đ` 
        : 'Miễn phí 100%';

      toast.success(`Cấp phát: ${selectedDish.name} (${actionText})`);
      
      setSelectedDish(null);
      setQuantity(1);
    } catch (err: any) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  // Lọc món hiển thị theo Tab (Sáng chỉ hiện món nước, Ca chỉ hiện món chính)
  const filteredDishes = dishes.filter(d => 
    activeMealType === 'SÁNG' ? d.category === 'Món nước' : d.category === 'Món chính'
  );

  const isDishHidden = (dishName: string) => {
    return history.some(h => h.dishName === dishName);
  };

  return (
    <div className="h-[calc(100vh-64px)] p-4 bg-slate-100 flex gap-4 font-sans">
      
      {/* CỘT 1: XÁC THỰC & VÍ SUẤT ĂN */}
      <div className="w-[30%] flex flex-col gap-4">
        <div className="bg-white rounded-2xl shadow-sm border p-5">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <UserCheck className="text-blue-600" /> Trạm Xác Thực
          </h2>
          
          <div className="flex gap-2 mb-4">
            <input 
              type="text" 
              placeholder="Nhập mã NV (VD: NV001)" 
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-500 font-medium"
              value={staffCode}
              onChange={(e) => setStaffCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && handleScanStaff()}
            />
            <button onClick={handleScanStaff} className="bg-slate-800 text-white px-4 rounded-xl hover:bg-slate-700 transition">
              <CreditCard size={20} />
            </button>
          </div>

          {selectedStaff && (
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
              <p className="text-sm text-slate-500 font-medium">Nhân viên</p>
              <p className="text-lg font-bold text-slate-800 mb-2">{selectedStaff.name}</p>
              <div className="flex justify-between text-xs text-slate-500 font-medium">
                <span>Vào: {selectedStaff.check_in_time}</span>
                <span>Tổng: {selectedStaff.total_hours}h</span>
              </div>
            </div>
          )}
        </div>

        {/* VÍ SUẤT ĂN */}
        {selectedStaff && (
          <div className="bg-white rounded-2xl shadow-sm border p-5 flex-1">
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Banknote className="text-green-600" /> Ví Suất Ăn
            </h3>
            
            <div className="space-y-3">
              {/* Suất Sáng */}
              <div className={`p-3 rounded-lg border ${getMealQuota('SÁNG').isEligible ? 'border-green-200 bg-green-50' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-sm text-slate-700">Suất Sáng (Món nước)</span>
                  <span className="text-xs font-bold text-green-600">Max 15k</span>
                </div>
                <p className="text-xs text-slate-500">
                  {getMealQuota('SÁNG').isEligible ? 'Đủ điều kiện (Vào trước 5h)' : 'Không đủ điều kiện'}
                </p>
                <p className="text-xs font-bold mt-1 text-slate-700">
                  Đã dùng: {getMealQuota('SÁNG').usedCount}/1
                </p>
              </div>

              {/* Suất Ca */}
              <div className={`p-3 rounded-lg border ${getMealQuota('CA').isEligible ? 'border-blue-200 bg-blue-50' : 'border-slate-200 bg-slate-50 opacity-60'}`}>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-sm text-slate-700">Suất Ca (Món chính)</span>
                  <span className="text-xs font-bold text-blue-600">Max 40k</span>
                </div>
                <p className="text-xs text-slate-500">
                  {getMealQuota('CA').isEligible ? 'Đủ điều kiện (Làm >= 8h)' : 'Không đủ điều kiện'}
                </p>
                <p className="text-xs font-bold mt-1 text-slate-700">
                  Đã dùng: {getMealQuota('CA').usedCount}/1
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CỘT 2: THỰC ĐƠN */}
      <div className="w-[40%] bg-white rounded-2xl shadow-sm border flex flex-col">
        <div className="p-5 border-b">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
            <Utensils className="text-orange-500" /> Thực Đơn Hôm Nay
          </h2>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button 
              onClick={() => { setActiveMealType('SÁNG'); setSelectedDish(null); }}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeMealType === 'SÁNG' ? 'bg-white text-green-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Món Nước (Suất Sáng)
            </button>
            <button 
              onClick={() => { setActiveMealType('CA'); setSelectedDish(null); }}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeMealType === 'CA' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Món Chính (Suất Ca)
            </button>
          </div>
        </div>

        <div className="p-4 grid grid-cols-2 gap-3 overflow-y-auto content-start flex-1 bg-slate-50">
          {isLoadingMenu ? (
            <div className="col-span-full text-center py-10 text-slate-400"><Loader2 className="animate-spin mx-auto mb-2"/> Đang tải...</div>
          ) : filteredDishes.length === 0 ? (
            <div className="col-span-full text-center py-10 text-slate-400 italic">Không có món nào trong mục này</div>
          ) : filteredDishes.map(dish => {
            const isHidden = isDishHidden(dish.name);
            const isSelected = selectedDish?.id === dish.id;

            return (
              <div 
                key={dish.id} 
                onClick={() => !isHidden && setSelectedDish(dish)}
                className={`relative p-3 rounded-xl border-2 transition-all duration-200 flex flex-col ${
                  isHidden ? 'opacity-40 bg-slate-200 border-slate-200 cursor-not-allowed grayscale' :
                  isSelected ? 'border-blue-500 bg-blue-50 shadow-md scale-[1.02] cursor-pointer' : 
                  'border-white bg-white hover:border-blue-200 hover:shadow-sm cursor-pointer'
                }`}
              >
                {isHidden && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50 z-10 rounded-xl">
                    <span className="bg-slate-800 text-white text-[10px] px-2 py-1 rounded font-bold -rotate-12">ĐÃ CHỌN</span>
                  </div>
                )}
                
                <h3 className={`font-bold text-sm line-clamp-2 ${isHidden ? 'text-slate-500' : 'text-slate-800'}`}>{dish.name}</h3>
                <p className={`font-semibold mt-auto pt-2 text-sm ${isHidden ? 'text-slate-500' : 'text-blue-600'}`}>
                  {new Intl.NumberFormat('vi-VN').format(dish.selling_price)} đ
                </p>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t bg-white rounded-b-2xl">
           {selectedDish && (
             <div className="flex justify-between items-center mb-3">
               <div className="text-sm font-semibold text-slate-700">Số lượng:</div>
               <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
                  <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="p-1 hover:bg-white rounded shadow-sm"><Minus size={16}/></button>
                  <span className="font-bold w-8 text-center">{quantity}</span>
                  <button onClick={() => setQuantity(quantity + 1)} className="p-1 hover:bg-white rounded shadow-sm"><Plus size={16}/></button>
               </div>
             </div>
           )}
           
           <button 
            onClick={handleDistribute}
            disabled={!selectedStaff || !selectedDish || isProcessing}
            className="w-full bg-blue-600 text-white px-6 py-3 rounded-xl font-bold text-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 transition-all"
          >
            {isProcessing ? <><Loader2 className="animate-spin" size={20}/> Đang xử lý...</> : 'Xác Nhận Cấp Phát'}
            {!isProcessing && <ChevronRight size={20} />}
          </button>
        </div>
      </div>

      {/* CỘT 3: LỊCH SỬ CẤP PHÁT */}
      <div className="w-[30%] bg-white rounded-2xl shadow-sm border p-5 flex flex-col">
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <History className="text-purple-600" /> Lịch Sử Cấp Phát
        </h2>

        {!selectedStaff ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <UserCheck size={40} className="mb-2 opacity-20" />
            <p className="text-sm">Vui lòng quẹt thẻ nhân viên</p>
          </div>
        ) : history.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
            <Clock size={40} className="mb-2 opacity-20" />
            <p className="text-sm">Chưa có giao dịch nào</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-3">
            {history.map((log) => (
              <div key={log.id} className="p-3 bg-slate-50 border rounded-xl relative overflow-hidden">
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${log.mealType === 'CA' ? 'bg-blue-500' : 'bg-green-500'}`}></div>
                <div className="flex justify-between items-start mb-1 pl-2">
                  <span className="font-bold text-slate-800 text-sm">{log.dishName}</span>
                  <span className="text-[10px] font-bold bg-slate-200 px-1.5 py-0.5 rounded text-slate-600 flex items-center gap-1">
                    <Clock size={10} /> {log.time}
                  </span>
                </div>
                <div className="pl-2 flex justify-between items-center mt-2">
                  <span className="text-xs font-semibold text-slate-500">Trừ vào: Suất {log.mealType}</span>
                  {log.amountDeducted > 0 ? (
                    <span className="text-xs font-bold text-orange-600">- {new Intl.NumberFormat('vi-VN').format(log.amountDeducted)} đ</span>
                  ) : (
                    <span className="text-xs font-bold text-green-600">Miễn phí</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        
        {history.length > 0 && (
          <div className="pt-4 border-t mt-2">
            <div className="flex justify-between text-sm font-bold text-slate-700">
              <span>Tổng trừ lương:</span>
              <span className="text-orange-600">
                {new Intl.NumberFormat('vi-VN').format(history.reduce((sum, item) => sum + item.amountDeducted, 0))} đ
              </span>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}