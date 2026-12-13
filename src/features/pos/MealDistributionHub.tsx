import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  UserCheck, ScanLine, Utensils, History, 
  CheckCircle2, RefreshCw, AlertCircle, XCircle, 
  Search, User, Coffee, Trash2 
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { errorMessage } from '../../utils/errorMessage';
import { assertOk } from '../../lib/assertOk';
import { useConfirm } from '../../components/ui/ConfirmDialog';

// DTO khớp hnm_staff_profiles / hnm_menu_items / hnm_meal_distributions
interface EmployeeInfo {
  id: string;
  full_name: string;
  employee_code?: string | null;
  job_title?: string | null;
  status?: string | null;
}

interface AttendanceStatus {
  isLate: boolean;
  isVeryEarly: boolean;
  checkInTime: string | null;
  lateMinutes: number;
}

interface MenuItemRow {
  id: string;
  item_name: string;
  category?: string | null;
  price?: number | null;
  is_active?: boolean;
}

type SelectedMenuItem = MenuItemRow & { selectedMealType: string };

interface DistributionLog {
  id: string;
  staff_id: string;
  staff_name: string;
  meal_type?: string | null;
  items_json?: SelectedMenuItem[] | null;
  total_deduction: number;
  distributed_at: string;
}

export default function MealDistributionHub() {
  const inputRef = useRef<HTMLInputElement>(null);
  
  const [employeeCode, setEmployeeCode] = useState('');
  const [employee, setEmployee] = useState<EmployeeInfo | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const [attendanceStatus, setAttendanceStatus] = useState<AttendanceStatus>({
    isLate: false,
    isVeryEarly: false,
    checkInTime: null,
    lateMinutes: 0
  });

  const [menuItems, setMenuItems] = useState<MenuItemRow[]>([]);
  const [selectedItems, setSelectedItems] = useState<SelectedMenuItem[]>([]);
  const [activeCategory, setActiveCategory] = useState('Món Chính');

  const [history, setHistory] = useState<DistributionLog[]>([]);
  const [isDistributing, setIsDistributing] = useState(false);
  const [selectedLogIds, setSelectedLogIds] = useState<string[]>([]);

  const checkAdmin = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('user_roles').select('role').eq('id', user.id).single();
      setIsAdmin(data?.role === 'ADMIN');
    }
  };

  const fetchHistory = async () => {
    try {
      const { data } = await supabase
        .from('hnm_meal_distributions')
        .select('*')
        .order('distributed_at', { ascending: false })
        .limit(20);
      setHistory(data || []);
      setSelectedLogIds([]);
    } catch (err: unknown) {
      console.error("Lỗi tải lịch sử:", err);
    }
  };

  const fetchMenu = async () => {
    try {
      const { data } = await supabase
        .from('hnm_menu_items')
        .select('*')
        .eq('is_active', true);
      setMenuItems(data || []);
    } catch (err: unknown) {
      console.error("Lỗi tải thực đơn:", err);
    }
  };

  useEffect(() => {
    checkAdmin();
    fetchHistory();
    fetchMenu();
    if (inputRef.current) inputRef.current.focus();
  }, []);

  const handleSearchEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeCode.trim()) return toast.error("Vui lòng nhập mã nhân viên!");

    setIsSearching(true);
    setSelectedItems([]);
    setEmployee(null);

    try {
      const code = employeeCode.trim().toUpperCase();

      let empData = null;
      const { data: profileData } = await supabase
        .from('hnm_staff_profiles')
        .select('id, employee_code, full_name, department, job_title, status')
        .eq('status', 'Active')
        .ilike('employee_code', code)
        .single();

      empData = profileData;

      if (!empData) {
        const { data: staffData } = await supabase
          .from('staff')
          .select('id, staff_code, full_name, position, status')
          .ilike('staff_code', code)
          .maybeSingle();

        if (staffData) {
          empData = {
            ...staffData,
            employee_code: staffData.staff_code,
            job_title: staffData.position || 'Nhân viên',
            status: staffData.status || 'Active'
          };
        }
      }

      if (!empData) throw new Error("Không tìm thấy mã nhân viên hoặc nhân viên đã nghỉ việc.");
      setEmployee(empData);

      const todayStr = new Date().toISOString().split('T')[0];
      const { data: attData } = await supabase
        .from('hnm_attendance')
        .select('*')
        .eq('staff_id', empData.id)
        .eq('work_date', todayStr)
        .maybeSingle();

      let isLate = false;
      let isVeryEarly = false;
      let checkInTime = null;
      let lateMinutes = 0;

      if (attData && attData.check_in_time) {
        const checkInDate = new Date(attData.check_in_time);
        checkInTime = checkInDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

        const standardStart = new Date(); standardStart.setHours(6, 0, 0, 0); 
        const veryEarlyTime = new Date(); veryEarlyTime.setHours(4, 30, 0, 0);

        if (checkInDate > standardStart) {
          isLate = true;
          lateMinutes = Math.floor((checkInDate.getTime() - standardStart.getTime()) / 60000);
        }

        if (checkInDate <= veryEarlyTime) {
          isVeryEarly = true;
        }
      } else {
        isLate = true; 
      }

      setAttendanceStatus({ isLate, isVeryEarly, checkInTime, lateMinutes });
      setActiveCategory(isVeryEarly ? 'Điểm tâm sáng' : 'Món Chính');

      toast.success(`Xin chào, ${empData.full_name}!`);
    } catch (err: unknown) {
      toast.error(errorMessage(err));
    } finally {
      setIsSearching(false);
    }
  };

  const handleReset = () => {
    setEmployee(null);
    setEmployeeCode('');
    setSelectedItems([]);
    setAttendanceStatus({ isLate: false, isVeryEarly: false, checkInTime: null, lateMinutes: 0 });
    if (inputRef.current) inputRef.current.focus();
  };

  const getOriginalPrice = (item: MenuItemRow) => Number(item.price) || 0;

  const toggleItem = (item: MenuItemRow) => {
    if (!employee) return toast.warning("Vui lòng xác thực nhân viên trước!");
    
    const isSelected = selectedItems.find(i => i.id === item.id);
    if (isSelected) {
      setSelectedItems(prev => prev.filter(i => i.id !== item.id));
    } else {
      setSelectedItems(prev => [...prev, { ...item, selectedMealType: activeCategory }]);
    }
  };

  const totalDeduction = useMemo(() => {
    if (selectedItems.length === 0) return 0;
    
    let breakfastTotal = 0;
    let lunchTotal = 0;
    
    selectedItems.forEach((item: SelectedMenuItem) => {
      const price = getOriginalPrice(item);
      if (item.selectedMealType === 'Điểm tâm sáng') {
        breakfastTotal += price;
      } else {
        lunchTotal += price;
      }
    });

    let finalDeduction = 0;

    if (breakfastTotal > 0) {
      const allowance = attendanceStatus.isVeryEarly ? 15000 : 0;
      finalDeduction += Math.max(0, breakfastTotal - allowance);
    }

    if (lunchTotal > 0) {
      const allowance = !attendanceStatus.isLate ? 40000 : 0;
      finalDeduction += Math.max(0, lunchTotal - allowance);
    }
    
    return finalDeduction;
  }, [selectedItems, attendanceStatus]);

  const handleConfirmDistribution = async () => {
    if (!employee) return toast.error("Chưa xác thực nhân viên!");
    if (selectedItems.length === 0) return toast.error("Vui lòng chọn ít nhất 1 món ăn!");

    setIsDistributing(true);
    try {
      const payload = {
        staff_id: employee.id,
        staff_name: employee.full_name,
        meal_type: activeCategory,
        items_json: selectedItems,
        total_deduction: totalDeduction
      };

      const { error } = await supabase.from('hnm_meal_distributions').insert([payload]);
      if (error) throw error;

      toast.success(`Đã cấp phát thành công cho ${employee.full_name}!`);
      handleReset();
      fetchHistory();
    } catch (err: unknown) {
      toast.error("Lỗi cấp phát: " + errorMessage(err));
    } finally {
      setIsDistributing(false);
    }
  };

  const toggleLogSelection = (id: string) => {
    setSelectedLogIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const { confirm, confirmDialog } = useConfirm();
  const handleDeleteSelectedLogs = async () => {
    if (!isAdmin) return toast.error("Chỉ Admin mới có quyền xóa!");
    const ok = await confirm({
      title: `Xóa ${selectedLogIds.length} dòng lịch sử cấp phát?`,
      description: 'Không hoàn tác được.',
      confirmLabel: 'Xóa',
      tone: 'danger',
    });
    if (!ok) return;

    try {
      assertOk(await supabase.from('hnm_meal_distributions').delete().in('id', selectedLogIds));
      toast.success(`Đã xóa lịch sử!`);
      fetchHistory();
    } catch (err: unknown) {
      toast.error("Lỗi xóa: " + errorMessage(err));
    }
  };

  const getDisplayMenu = () => {
    if (activeCategory === 'Điểm tâm sáng') {
      return menuItems.filter(item => 
        ['Điểm tâm', 'Đồ uống'].includes(item.category ?? '') || item.item_name.includes('Phở') || item.item_name.includes('Bún')
      );
    }
    return menuItems.filter(item => item.category !== 'Đồ uống');
  };

  const currentMenuList = getDisplayMenu();
  const formatVND = (amount: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans flex flex-col h-screen overflow-hidden">
      {confirmDialog}
      <div className="mb-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Utensils className="w-7 h-7 text-blue-600" /> Trạm Cấp Phát Suất Ăn
          </h1>
          <p className="text-slate-500 text-sm">Hệ thống tính tiền tự động dựa trên giờ chấm công</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        
        {/* CỘT 1: XÁC THỰC NHÂN VIÊN */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b bg-blue-50 flex items-center gap-2 text-blue-700 font-bold">
            <ScanLine className="w-5 h-5" /> Trạm Xác Thực
          </div>
          
          <div className="p-6 flex-1 flex flex-col overflow-y-auto">
            {!employee ? (
              <form onSubmit={handleSearchEmployee} className="space-y-4 mt-10">
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2 uppercase">Quét / Nhập mã nhân viên</label>
                  <div className="relative">
                    <Search className="w-5 h-5 absolute left-3 top-3 text-slate-400" />
                    <input 
                      ref={inputRef}
                      type="text" 
                      value={employeeCode}
                      onChange={(e) => setEmployeeCode(e.target.value.toUpperCase())}
                      placeholder="Nhập mã nhân viên..." 
                      className="w-full pl-10 pr-4 py-3 border-2 border-blue-200 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none text-lg font-bold text-slate-800 transition-all uppercase"
                      disabled={isSearching}
                    />
                  </div>
                </div>
                <button 
                  type="submit" 
                  disabled={isSearching}
                  className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                >
                  {isSearching ? <RefreshCw className="w-5 h-5 animate-spin" /> : <UserCheck className="w-5 h-5" />}
                  Xác Nhận
                </button>
              </form>
            ) : (
              <div className="flex flex-col items-center animate-fadeIn pb-4">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${attendanceStatus.isLate ? 'bg-rose-100' : 'bg-emerald-100'}`}>
                  <User className={`w-10 h-10 ${attendanceStatus.isLate ? 'text-rose-600' : 'text-emerald-600'}`} />
                </div>
                <h3 className="text-xl font-bold text-slate-800 text-center">{employee.full_name}</h3>
                <p className="text-sm text-slate-500 mb-1">{employee.job_title}</p>
                <p className="text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-600 mb-4">{employee.employee_code}</p>
                
                <div className={`w-full p-3 rounded-lg text-sm font-semibold text-center border mb-4 ${attendanceStatus.isLate ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                  {attendanceStatus.isLate ? (
                    <div className="flex flex-col items-center gap-1">
                      <AlertCircle className="w-5 h-5 mb-1" />
                      <span>Đi muộn {attendanceStatus.lateMinutes} phút</span>
                      <span className="text-xs font-normal text-rose-600">Không được miễn phí. Tính giá 100%.</span>
                    </div>
                  ) : attendanceStatus.isVeryEarly ? (
                    <div className="flex flex-col items-center gap-1">
                      <Coffee className="w-5 h-5 mb-1" />
                      <span>Đi làm sớm (Vào ca: {attendanceStatus.checkInTime})</span>
                      <span className="text-xs font-normal text-emerald-600">Được miễn phí tối đa 15.000đ (Điểm tâm)</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <CheckCircle2 className="w-5 h-5 mb-1" />
                      <span>Đúng giờ (Vào ca: {attendanceStatus.checkInTime || 'Chưa chấm'})</span>
                      <span className="text-xs font-normal text-emerald-600">Được miễn phí tối đa 40.000đ (Suất ăn)</span>
                    </div>
                  )}
                </div>

                <div className={`w-full p-4 rounded-xl text-center mb-4 border ${totalDeduction > 0 ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'}`}>
                  <div className="text-xs uppercase font-bold text-slate-500 mb-1">Tổng tiền trừ lương</div>
                  <div className={`text-2xl font-black ${totalDeduction > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {totalDeduction > 0 ? `- ${formatVND(totalDeduction)}` : 'Miễn phí (0 đ)'}
                  </div>
                </div>

                <div className="mt-auto w-full">
                  <button 
                    onClick={handleReset}
                    className="max-md:min-h-11 w-full py-2 bg-slate-100 text-slate-600 font-semibold rounded-lg border border-slate-300 hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-4 h-4" /> Hủy & Quét người khác
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CỘT 2: THỰC ĐƠN HÔM NAY */}
        <div className={`lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden transition-opacity ${!employee ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="p-4 border-b bg-amber-50 flex items-center gap-2 text-amber-700 font-bold">
            <Utensils className="w-5 h-5" /> Thực Đơn Cấp Phát
          </div>
          
          <div className="p-4 flex-1 flex flex-col min-h-0">
            <div className="flex bg-slate-100 p-1 rounded-lg mb-4 shrink-0">
              <button
                onClick={() => setActiveCategory('Điểm tâm sáng')}
                className={`max-md:min-h-11 flex-1 py-2 text-sm font-bold rounded-md transition-colors ${activeCategory === 'Điểm tâm sáng' ? 'bg-white shadow-sm text-amber-600' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Điểm tâm sáng
              </button>
              <button
                onClick={() => setActiveCategory('Món Chính')}
                className={`max-md:min-h-11 flex-1 py-2 text-sm font-bold rounded-md transition-colors ${activeCategory === 'Món Chính' ? 'bg-white shadow-sm text-amber-600' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Món Chính (Suất Ăn)
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {currentMenuList.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                  <AlertCircle className="w-10 h-10 mb-2 opacity-50" />
                  <p>Không có món nào trong mục này</p>
                </div>
              ) : (
                currentMenuList.map(item => {
                  const isSelected = selectedItems.find(i => i.id === item.id);
                  const price = getOriginalPrice(item);

                  return (
                    <div 
                      key={item.id}
                      onClick={() => toggleItem(item)}
                      className={`p-3 rounded-lg border-2 transition-all flex justify-between items-center cursor-pointer ${
                        isSelected ? 'border-amber-500 bg-amber-50' : 'border-slate-100 hover:border-amber-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className={`font-bold flex items-center gap-2 ${isSelected ? 'text-amber-700' : 'text-slate-700'}`}>
                          {item.item_name}
                        </div>
                        <div className="text-xs text-slate-500">{item.category}</div>
                      </div>
                      
                      <div className="text-right flex items-center gap-3">
                        <div className="text-sm font-bold text-slate-600">
                          {formatVND(price)}
                        </div>
                        {isSelected && <CheckCircle2 className="w-5 h-5 text-amber-500" />}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-4 pt-4 border-t shrink-0">
              <button 
                onClick={handleConfirmDistribution}
                disabled={isDistributing || selectedItems.length === 0}
                className="w-full py-3 bg-amber-600 text-white font-bold rounded-xl hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-amber-200"
              >
                {isDistributing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                Xác Nhận Cấp Phát ({selectedItems.length} món)
              </button>
            </div>
          </div>
        </div>

        {/* CỘT 3: LỊCH SỬ */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
              <History className="w-5 h-5" /> Lịch Sử
            </div>
            {isAdmin && selectedLogIds.length > 0 && (
              <button 
                onClick={handleDeleteSelectedLogs}
                className="max-md:min-h-11 px-2 py-1 bg-rose-100 text-rose-700 font-bold text-xs rounded hover:bg-rose-200 transition-colors flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Xóa ({selectedLogIds.length})
              </button>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <UserCheck className="w-12 h-12 mb-2 opacity-20" />
                <p className="text-sm text-center">Chưa có lịch sử</p>
              </div>
            ) : (
              history.map((log) => (
                <div key={log.id} className="flex gap-3 relative before:absolute before:left-3.5 before:top-8 before:bottom-0 before:w-0.5 before:bg-slate-200 last:before:hidden pb-4">
                  {isAdmin && (
                    <input 
                      type="checkbox" 
                      checked={selectedLogIds.includes(log.id)}
                      onChange={() => toggleLogSelection(log.id)}
                      className="w-4 h-4 mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0 z-10"
                    />
                  )}
                  <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 z-10 border-2 border-white">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-800">{log.staff_name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {new Date(log.distributed_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {new Date(log.distributed_at).toLocaleDateString('vi-VN')}
                    </div>
                    <div className="text-xs text-slate-600 mt-1 bg-slate-50 p-1.5 rounded border border-slate-100 line-clamp-2">
                      {log.items_json?.map((i: SelectedMenuItem) => i.item_name).join(', ')}
                    </div>
                    {log.total_deduction > 0 && (
                      <div className="text-xs font-bold text-rose-600 mt-1">
                        - {formatVND(log.total_deduction)}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}