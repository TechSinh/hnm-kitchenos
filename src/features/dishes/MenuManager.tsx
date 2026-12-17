import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getIdempotencyKey, clearIdempotencyKey } from '../../lib/idempotencyKey';
import {
  Utensils,
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Save,
  Calendar,
  List,
  ChevronLeft,
  ChevronRight,
  Calculator,
  Download,
  AlertTriangle,
  Stethoscope,
  Store,
  ShoppingCart,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { assertOk } from '../../lib/assertOk';
import { toast } from 'sonner';
import { vietnamDate } from '../../utils/vietnamDate.mjs';
import WeeklyOrderPanel from './WeeklyOrderPanel';
import { qtyDiv } from './weeklyOrder';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const THERAPEUTIC_CATEGORIES = ['Bệnh lý'];
const CANTEEN_CATEGORIES = [
  'T2 - Cơm',
  'T2 - Phở/Bún',
  'T2 - Bún chả',
  'T2 - Cháo',
  'T2 - Quầy nước',
  'T2 - Teabreak (YB)',
  'T4 - Cơm/Phở/Cháo chay',
  'T4 - Phòng ăn YB',
];

const MEAL_TYPE_TO_SESSIONS: Record<string, string[]> = {
  'Sáng': ['SESSION_01'],
  'Phụ sáng': ['SESSION_02'],
  'Trưa': ['SESSION_03'],
  'Phụ chiều': ['SESSION_04'],
  'Chiều': ['SESSION_05'],
  'Phụ tối': ['SESSION_06'],
  'Cả ngày': ['SESSION_01', 'SESSION_02', 'SESSION_03', 'SESSION_04', 'SESSION_05', 'SESSION_06'],
};

const getDishKey = (dish: any) => dish?.id || dish?.dish_id || '';

// Lưới thực đơn tuần theo tài liệu "Thực đơn tuần và gọi đồ": hàng = Ca ăn × Nhóm món, cột = Thứ.
const DAY_LABELS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];
const MEAL_LABELS: Record<string, string> = { Trưa: 'Ca Trưa', Chiều: 'Ca Tối' };
const COURSE_GROUPS: Record<string, string[]> = {
  Trưa: ['Món chính 1', 'Món chính 2', 'Món chính 3', 'Món chính 4', 'Món phụ 1', 'Món phụ 2', 'Món phụ 3', 'Món rau 1', 'Món canh', 'Cơm'],
  Chiều: ['Món chính 1', 'Món chính 2', 'Món chính 3', 'Món phụ 1', 'Món phụ 2', 'Món rau', 'Món canh', 'Cơm'],
};
const UNGROUPED = 'Chưa phân nhóm';
const isKnownGroup = (m: any) => (COURSE_GROUPS[m.meal_type] || []).includes(m.course_group);

export default function MenuManager() {
  const poRequest = useRef<{ key: string; fingerprint: string } | null>(null);
  const [activeModule, setActiveModule] = useState<'THERAPEUTIC' | 'CANTEEN'>('THERAPEUTIC');
  const [activeTab, setActiveTab] = useState<'CALENDAR' | 'BOM_MATRIX' | 'LIST'>('CALENDAR');

  const [dishes, setDishes] = useState<any[]>([]);
  const [allBoms, setAllBoms] = useState<any[]>([]);
  const [allVersions, setAllVersions] = useState<any[]>([]);
  const [allIngredients, setAllIngredients] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  });
  const [dailyMenus, setDailyMenus] = useState<any[]>([]);
  const [addServings, setAddServings] = useState('');
  const [calMeal, setCalMeal] = useState('Trưa');
  const [showAddMenuModal, setShowAddMenuModal] = useState<{ date: string; meal: string; group?: string } | null>(
    null
  );
  const [selectedDishToAdd, setSelectedDishToAdd] = useState('');

  const [matrixDate, setMatrixDate] = useState(vietnamDate());
  const [rawMatrixData, setRawMatrixData] = useState<any[]>([]);
  const [loadingMatrix, setLoadingMatrix] = useState(false);

  const [canteenServings, setCanteenServings] = useState<Record<string, any>>({});

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<any>(null);
  const [form, setForm] = useState({
    dish_name: '',
    category: 'Bệnh lý',
    standard_price: 0,
    status: 'ACTIVE',
  });

  const currentCategories = useMemo(
    () => (activeModule === 'THERAPEUTIC' ? THERAPEUTIC_CATEGORIES : CANTEEN_CATEGORIES),
    [activeModule]
  );

  // ================= FETCH DATA =================
  const fetchDishes = useCallback(async () => {
    try {
      const [resDishes, resVersions, resBoms, resIngredients] = await Promise.all([
        supabase.from('hnm_dishes').select('*').order('dish_name', { ascending: true }),
        supabase.from('hnm_bom_versions').select('*'),
        supabase.from('hnm_dish_bom').select('*'),
        supabase.from('hnm_ingredients').select('ingredient_id, item_name, standard_price, unit'),
      ]);

      if (resDishes.error) throw resDishes.error;
      if (resVersions.error) throw resVersions.error;
      if (resBoms.error) throw resBoms.error;
      if (resIngredients.error) throw resIngredients.error;

      setDishes(resDishes.data || []);
      setAllVersions(resVersions.data || []);
      setAllBoms(resBoms.data || []);
      setAllIngredients(resIngredients.data || []);
    } catch (err: any) {
      toast.error('Lỗi tải dữ liệu: ' + (err?.message || 'Lỗi không xác định'));
    }
  }, []);

  const fetchWeeklyMenus = useCallback(async () => {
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
    } catch (err) {
      console.error(err);
    }
  }, [currentWeekStart]);

  const fetchMatrixData = useCallback(async () => {
    setLoadingMatrix(true);
    try {
      const { data: menus, error: menuErr } = await supabase
        .from('hnm_daily_menus')
        .select('dish_id, meal_type')
        .eq('menu_date', matrixDate);

      if (menuErr) throw menuErr;

      if (!menus || menus.length === 0) {
        setRawMatrixData([]);
        return;
      }

      const activeDishes = dishes.filter((d) =>
        activeModule === 'THERAPEUTIC'
          ? THERAPEUTIC_CATEGORIES.includes(d.category)
          : CANTEEN_CATEGORIES.includes(d.category)
      );

      const menuDishes = menus
        .map((m) => {
          const dish = activeDishes.find((d) => getDishKey(d) === m.dish_id);
          if (!dish) return null;
          return { ...m, dish_name: dish.dish_name, category: dish.category };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (menuDishes.length === 0) {
        setRawMatrixData([]);
        return;
      }

      let orders: any[] = [];
      if (activeModule === 'THERAPEUTIC') {
        const { data: orderData } = await supabase
          .from('hnm_therapeutic_orders')
          .select('*')
          .eq('order_date', matrixDate);
        orders = (orderData || []).filter(
          (o) => !['Cancelled', 'CANCELLED'].includes(String(o.status || ''))
        );
      }

      const calculated = menuDishes.map((menu) => {
        const dishObj = dishes.find((d) => getDishKey(d) === menu.dish_id);
        const dishKey = getDishKey(dishObj);

        const approvedVersion = allVersions.find(
          (v) => v.dish_id === dishKey && v.status === 'APPROVED'
        );
        const dishBoms = approvedVersion
          ? allBoms.filter((b) => b.bom_version_id === approvedVersion.id)
          : [];

        let t2_servings = 0;
        let t4_servings = 0;

        if (activeModule === 'THERAPEUTIC') {
          const targetSessions = MEAL_TYPE_TO_SESSIONS[menu.meal_type] || [];
          const mealOrders = orders.filter((o) => {
            if (targetSessions.length > 0 && targetSessions.includes(o.meal_session)) {
              return true;
            }
            return String(o.diet_code || '')
              .toLowerCase()
              .includes(String(menu.meal_type || '').toLowerCase());
          });

          mealOrders.forEach((order) => {
            const qty = Number(order.quantity) || 1;
            const dep = String(order.department || '').toLowerCase();
            if (dep.includes(' 4') || dep.includes('t4') || dep.includes('tầng 4')) {
              t4_servings += qty;
            } else {
              t2_servings += qty;
            }
          });
        }

        return {
          dish_name: menu.dish_name,
          category: menu.category,
          meal_type: menu.meal_type,
          raw_t2_servings: t2_servings,
          raw_t4_servings: t4_servings,
          ingredients:
            dishBoms.length > 0
              ? dishBoms.map((b) => {
                  const ingInfo = allIngredients.find((i) => i.ingredient_id === b.ingredient_id);
                  return {
                    ingredient_code: (ingInfo?.ingredient_id || b.ingredient_id || 'N/A')
                      .substring(0, 8)
                      .toUpperCase(),
                    ingredient_name: ingInfo?.item_name || 'Không rõ',
                    dinh_luong: Number(b.quantity_per_serving) || 0,
                    price: Number(ingInfo?.standard_price) || 0,
                    qty_div: qtyDiv(ingInfo?.unit),
                  };
                })
              : [
                  {
                    ingredient_code: '-',
                    ingredient_name: 'Chưa có định mức',
                    dinh_luong: 0,
                    price: 0,
                    qty_div: 1000,
                  },
                ],
        };
      });

      setRawMatrixData(calculated);
    } catch (err: any) {
      toast.error('Lỗi tải dự trù: ' + (err?.message || 'Lỗi không xác định'));
    } finally {
      setLoadingMatrix(false);
    }
  }, [activeModule, allBoms, allIngredients, allVersions, dishes, matrixDate]);

  const getCalculatedServings = useCallback(
    (dishGroup: any) => {
      if (activeModule === 'THERAPEUTIC') {
        return {
          t2_guest: dishGroup.raw_t2_servings,
          t2_yb: 0,
          t4_guest: dishGroup.raw_t4_servings,
          t4_yb: 0,
          total: dishGroup.raw_t2_servings + dishGroup.raw_t4_servings,
        };
      } else {
        const saved = canteenServings[dishGroup.dish_name];
        let t2_guest = 0;
        let t2_yb = 0;
        let t4_guest = 0;
        let t4_yb = 0;

        if (
          saved &&
          (saved.t2_guest > 0 || saved.t2_yb > 0 || saved.t4_guest > 0 || saved.t4_yb > 0)
        ) {
          t2_guest = saved.t2_guest;
          t2_yb = saved.t2_yb;
          t4_guest = saved.t4_guest;
          t4_yb = saved.t4_yb;
        } else {
          if (dishGroup.category === 'T2 - Teabreak (YB)') t2_yb = 20;
          else if (dishGroup.category === 'T4 - Phòng ăn YB') t4_yb = 20;
          else if (dishGroup.category.startsWith('T2')) t2_guest = 50;
          else if (dishGroup.category.startsWith('T4')) t4_guest = 50;
        }

        return {
          t2_guest,
          t2_yb,
          t4_guest,
          t4_yb,
          total: t2_guest + t2_yb + t4_guest + t4_yb,
        };
      }
    },
    [activeModule, canteenServings]
  );

  const dishFinancials = useMemo(() => {
    const financials: Record<string, any> = {};
    dishes.forEach((dish) => {
      const dishKey = getDishKey(dish);
      const approvedVersion = allVersions.find(
        (v) => v.dish_id === dishKey && v.status === 'APPROVED'
      );
      const dishBoms = approvedVersion
        ? allBoms.filter((b) => b.bom_version_id === approvedVersion.id)
        : [];
      let totalCost = 0;

      dishBoms.forEach((b) => {
        const ingInfo = allIngredients.find((i) => i.ingredient_id === b.ingredient_id);
        const dinh_luong = Number(b.quantity_per_serving) || 0;
        const price = Number(ingInfo?.standard_price) || 0;
        totalCost += (dinh_luong * price) / qtyDiv(ingInfo?.unit);
      });

      const selling = Number(dish.standard_price) || 0;
      const profit = selling - totalCost;
      const foodCostPercent = selling > 0 ? (totalCost / selling) * 100 : 0;

      financials[dish.dish_name] = { cost: totalCost, profit, foodCostPercent };
    });
    return financials;
  }, [dishes, allBoms, allVersions, allIngredients]);

  const grandTotalCost = useMemo(() => {
    let total = 0;
    rawMatrixData.forEach((dishGroup) => {
      if (
        dishGroup.ingredients.length === 1 &&
        dishGroup.ingredients[0].ingredient_name === 'Chưa có định mức'
      ) {
        return;
      }
      const calc = getCalculatedServings(dishGroup);
      dishGroup.ingredients.forEach((ing: any) => {
        const orderQty = (ing.dinh_luong * calc.total) / ing.qty_div;
        total += orderQty * ing.price;
      });
    });
    return total;
  }, [rawMatrixData, getCalculatedServings]);

  useEffect(() => {
    fetchDishes();
  }, [fetchDishes]);

  useEffect(() => {
    if (activeTab === 'CALENDAR') fetchWeeklyMenus();
  }, [activeTab, fetchWeeklyMenus]);

  useEffect(() => {
    if (activeTab === 'BOM_MATRIX') fetchMatrixData();
  }, [activeTab, fetchMatrixData]);

  // ================= ACTIONS =================
  const handleAddToCalendar = async () => {
    if (!showAddMenuModal || !selectedDishToAdd) return;
    try {
      const { error } = await supabase.from('hnm_daily_menus').insert([
        {
          menu_date: showAddMenuModal.date,
          dish_id: selectedDishToAdd,
          meal_type: showAddMenuModal.meal,
          ...(showAddMenuModal.group ? { course_group: showAddMenuModal.group } : {}),
          ...(addServings ? { servings: Number(addServings) } : {}),
        },
      ]);
      if (error) throw error;
      toast.success('Đã thêm món vào thực đơn!');
      setShowAddMenuModal(null);
      setSelectedDishToAdd('');
      setAddServings('');
      fetchWeeklyMenus();
    } catch (err: any) {
      toast.error('Lỗi thêm thực đơn: ' + (err?.message || 'Lỗi không xác định'));
    }
  };

  const handleRemoveFromCalendar = async (id: any) => {
    if (!(await confirmAction('Bỏ món này khỏi thực đơn?'))) return;
    try {
      assertOk(await supabase.from('hnm_daily_menus').delete().eq('id', id));
      toast.success('Đã xóa khỏi lịch!');
      fetchWeeklyMenus();
    } catch (err: any) {
      toast.error('Lỗi xóa: ' + (err?.message || 'Lỗi'));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.dish_name) return toast.error('Vui lòng nhập tên món ăn!');
    try {
      const payload = {
        dish_name: form.dish_name,
        category: form.category,
        standard_price: Number(form.standard_price),
        status: form.status,
      };
      if (editingId) assertOk(await supabase.from('hnm_dishes').update(payload).eq('id', editingId));
      else assertOk(await supabase.from('hnm_dishes').insert([payload]));
      toast.success('Lưu thành công!');
      setShowModal(false);
      fetchDishes();
    } catch (err: any) {
      toast.error('Lỗi lưu: ' + (err?.message || 'Lỗi'));
    }
  };

  const handleHardDelete = async (id: any) => {
    if (!(await confirmAction('Xóa vĩnh viễn món này?'))) return;
    try {
      assertOk(await supabase.from('hnm_dishes').delete().eq('id', id));
      toast.success('Đã xóa món ăn!');
      fetchDishes();
    } catch (err: any) {
      toast.error('Lỗi xóa: ' + (err?.message || 'Lỗi'));
    }
  };

  const handleCreatePO = async () => {
    if (rawMatrixData.length === 0) return toast.warning('Không có dữ liệu để tạo PO!');

    const itemsToPO: Record<string, { quantity: number; price: number }> = {};
    rawMatrixData.forEach((dishGroup) => {
      if (
        dishGroup.ingredients.length === 1 &&
        dishGroup.ingredients[0].ingredient_name === 'Chưa có định mức'
      ) {
        return;
      }
      const calc = getCalculatedServings(dishGroup);

      dishGroup.ingredients.forEach((ing: any) => {
        const orderQty = (ing.dinh_luong * calc.total) / ing.qty_div;
        if (orderQty > 0) {
          if (!itemsToPO[ing.ingredient_name]) {
            itemsToPO[ing.ingredient_name] = { quantity: 0, price: ing.price };
          }
          itemsToPO[ing.ingredient_name].quantity += orderQty;
        }
      });
    });

    const poPayload = Object.keys(itemsToPO).map((name) => ({
      ingredient_name: name,
      quantity: Number(itemsToPO[name].quantity.toFixed(2)),
      unit_price: itemsToPO[name].price,
      total_price: Math.round(itemsToPO[name].quantity * itemsToPO[name].price),
    }));

    if (poPayload.length === 0) return toast.warning('Chưa có nguyên liệu nào cần đặt hàng!');

    try {
      // Khoá ổn định theo nội dung: bấm lại/mạng chập chờn -> cùng khoá, server không tạo PO thứ hai.
      const key = getIdempotencyKey(poRequest, JSON.stringify(poPayload));
      const { data, error } = await supabase.rpc('fn_create_po_from_requisition_v2', {
        p_items: poPayload,
        p_idempotency_key: key,
      });
      if (error) throw error;
      if (data && data.success) {
        clearIdempotencyKey(poRequest);
        toast.success(`Đã tạo Đơn mua hàng nháp thành công! Mã PO: ${data.po_code}`);
      } else {
        throw new Error('Lỗi không xác định từ Database');
      }
    } catch (err: any) {
      toast.error('Lỗi tạo PO: ' + err.message);
    }
  };

  const exportMatrixToExcel = async () => {
    if (rawMatrixData.length === 0) {
      return toast.warning('Chưa có dữ liệu dự trù để xuất Excel!');
    }
    try {
      const XLSX = await import('xlsx');
      const rows: any[] = [];

      rawMatrixData.forEach((dishGroup) => {
        const calc = getCalculatedServings(dishGroup);
        dishGroup.ingredients.forEach((ing: any) => {
          const orderQty = (ing.dinh_luong * calc.total) / ing.qty_div;
          const rowCost = Math.round(orderQty * ing.price);
          rows.push({
            'Ngày': matrixDate,
            'Phân hệ': activeModule === 'THERAPEUTIC' ? 'Bệnh lý' : 'Căng tin',
            'Bữa': dishGroup.meal_type,
            'Tên món': dishGroup.dish_name,
            'Nhóm / Khu vực': dishGroup.category,
            'Mã NVL': ing.ingredient_code,
            'Nguyên liệu': ing.ingredient_name,
            'Định lượng (g/suất)': ing.dinh_luong,
            'Tổng suất': calc.total,
            'Đặt hàng (kg)': Number(orderQty.toFixed(3)),
            'Đơn giá (đ)': ing.price,
            'Thành tiền (đ)': rowCost,
          });
        });
      });

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'DuTruNVL');
      const fileName = `Du_Tru_NVL_${activeModule}_${matrixDate}.xlsx`;
      XLSX.writeFile(wb, fileName);
      toast.success(`Đã xuất file ${fileName}`);
    } catch (err: any) {
      toast.error('Lỗi xuất Excel: ' + (err?.message || 'Không xác định'));
    }
  };

  const filteredDishes = useMemo(() => {
    return dishes.filter(
      (d) =>
        currentCategories.includes(d.category) &&
        String(d.dish_name || '')
          .toLowerCase()
          .includes(searchTerm.toLowerCase())
    );
  }, [dishes, searchTerm, currentCategories]);

  const formatVND = (amount: number) => new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  const weekMenus = dailyMenus
    .map((m) => {
      const dish = dishes.find((d) => getDishKey(d) === m.dish_id);
      return dish && currentCategories.includes(dish.category) ? { ...m, dish_name: dish.dish_name } : null;
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);
  const calendarMeals = [
    ...Object.keys(COURSE_GROUPS),
    ...Array.from(new Set(weekMenus.map((m) => m.meal_type))).filter((t) => !COURSE_GROUPS[t]),
  ];
  const activeMeal = calendarMeals.includes(calMeal) ? calMeal : calendarMeals[0];
  const calendarRows = (() => {
    const groups = [...(COURSE_GROUPS[activeMeal] || [])];
    if (!COURSE_GROUPS[activeMeal] || weekMenus.some((m) => m.meal_type === activeMeal && !isKnownGroup(m))) groups.push(UNGROUPED);
    return groups.map((group) => ({ meal: activeMeal, group }));
  })();

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* BỘ CHUYỂN ĐỔI PHÂN HỆ */}
      <div className="mb-6 flex bg-white rounded-xl shadow-sm border border-slate-200 p-1.5 max-w-lg mx-auto">
        <button
          onClick={() => setActiveModule('THERAPEUTIC')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold transition-all ${
            activeModule === 'THERAPEUTIC'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          <Stethoscope size={20} /> Suất ăn Bệnh lý
        </button>
        <button
          onClick={() => setActiveModule('CANTEEN')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold transition-all ${
            activeModule === 'CANTEEN'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          <Store size={20} /> Kinh doanh Căng tin
        </button>
      </div>

      {/* HEADER & TABS CON */}
      <div className="mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Utensils
              className={`w-7 h-7 ${
                activeModule === 'THERAPEUTIC' ? 'text-indigo-600' : 'text-emerald-600'
              }`}
            />
            Quản lý {activeModule === 'THERAPEUTIC' ? 'Bệnh lý' : 'Căng tin'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white border rounded-lg p-1 flex shadow-sm">
            <button
              onClick={() => setActiveTab('CALENDAR')}
              className={`max-md:min-h-11 px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'CALENDAR'
                  ? 'bg-slate-200 text-slate-800'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Calendar size={16} /> Lịch Thực đơn
            </button>
            <button
              onClick={() => setActiveTab('BOM_MATRIX')}
              className={`max-md:min-h-11 px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'BOM_MATRIX'
                  ? 'bg-slate-200 text-slate-800'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <Calculator size={16} /> Bảng Dự trù NVL
            </button>
            <button
              onClick={() => setActiveTab('LIST')}
              className={`max-md:min-h-11 px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'LIST'
                  ? 'bg-slate-200 text-slate-800'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <List size={16} /> Danh mục Món
            </button>
          </div>
        </div>
      </div>

      {/* ================= TAB 1: DANH SÁCH MÓN ================= */}
      {activeTab === 'LIST' && (
        <>
          <div className="mb-4 flex justify-between items-center">
            <div className="relative w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm tên món..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 outline-none"
              />
            </div>
            <button
              onClick={() => {
                setForm({
                  dish_name: '',
                  category: currentCategories[0],
                  standard_price: 0,
                  status: 'ACTIVE',
                });
                setEditingId(null);
                setShowModal(true);
              }}
              className={`max-md:min-h-11 px-4 py-2 text-white rounded-lg text-sm font-semibold flex items-center gap-2 shadow-sm ${
                activeModule === 'THERAPEUTIC'
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <Plus size={16} /> Thêm Món
            </button>
          </div>
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="px-4 py-3 w-16 text-center">STT</th>
                  <th className="px-4 py-3">Tên món ăn</th>
                  <th className="px-4 py-3 text-center">Phân loại</th>
                  <th className="px-4 py-3 text-right">Giá bán</th>
                  <th className="px-4 py-3 text-right text-yellow-400">Giá vốn (BOM)</th>
                  <th className="px-4 py-3 text-right text-emerald-400">Lãi gộp</th>
                  <th className="px-4 py-3 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDishes.map((dish, index) => {
                  const financials = dishFinancials[dish.dish_name] || {
                    cost: 0,
                    profit: dish.standard_price,
                    foodCostPercent: 0,
                  };
                  return (
                    <tr key={getDishKey(dish) || index} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-center">{index + 1}</td>
                      <td className="px-4 py-3 font-bold text-slate-800">{dish.dish_name}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-1 rounded text-xs font-bold bg-slate-100">
                          {dish.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-600">
                        {formatVND(dish.standard_price)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-amber-600">
                        {financials.cost > 0 ? formatVND(Math.round(financials.cost)) : 'Chưa có BOM'}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">
                        {formatVND(Math.round(financials.profit))}
                        <span className="block text-xs font-normal text-slate-400">
                          (Tỷ lệ chiếm: {financials.foodCostPercent.toFixed(1)}%)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center flex justify-center gap-2">
                        <button
                          onClick={() => {
                            setForm(dish);
                            setEditingId(getDishKey(dish));
                            setShowModal(true);
                          }}
                          className="max-md:min-h-11 max-md:min-w-11 text-indigo-600 hover:bg-indigo-50 p-1.5 rounded"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleHardDelete(getDishKey(dish))}
                          className="max-md:min-h-11 max-md:min-w-11 text-rose-600 hover:bg-rose-50 p-1.5 rounded"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ================= TAB 2: LỊCH THỰC ĐƠN ================= */}
      {activeTab === 'CALENDAR' && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col h-[75vh]">
          <div className="p-4 border-b flex justify-between items-center bg-slate-50">
            <h2 className="font-bold text-slate-800 text-lg">
              Lịch Thực đơn {activeModule === 'THERAPEUTIC' ? 'Bệnh lý' : 'Căng tin'}
            </h2>
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  const d = new Date(currentWeekStart);
                  d.setDate(d.getDate() - 7);
                  setCurrentWeekStart(d);
                }}
                aria-label="Tuần trước"
                className="max-md:min-h-11 max-md:min-w-11 p-2 border rounded hover:bg-slate-200"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="font-bold text-slate-700">
                {currentWeekStart.toLocaleDateString('vi-VN')} -{' '}
                {weekDays[6].toLocaleDateString('vi-VN')}
              </span>
              <button
                onClick={() => {
                  const d = new Date(currentWeekStart);
                  d.setDate(d.getDate() + 7);
                  setCurrentWeekStart(d);
                }}
                aria-label="Tuần sau"
                className="max-md:min-h-11 max-md:min-w-11 p-2 border rounded hover:bg-slate-200"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
          {activeModule === 'THERAPEUTIC' ? (
            <>
          <div className="flex gap-2 p-2 border-b">
            {calendarMeals.map((meal) => (
              <button
                key={meal}
                onClick={() => setCalMeal(meal)}
                className={`max-md:min-h-11 px-4 py-1.5 rounded-lg text-sm font-bold ${
                  meal === activeMeal ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {MEAL_LABELS[meal] || meal}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-auto">
            <table className="w-full min-w-[1100px] border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100">
                <tr>
                  <th rowSpan={2} className="border p-2 w-28">NHÓM MÓN</th>
                  {weekDays.map((dateObj, idx) => (
                    <th key={idx} colSpan={2} className="border p-2 text-center">
                      <div className="font-bold uppercase">{DAY_LABELS[idx]}</div>
                      <div className="font-normal text-slate-500">{dateObj.toLocaleDateString('vi-VN')}</div>
                    </th>
                  ))}
                </tr>
                <tr>
                  {weekDays.map((_, idx) => (
                    <React.Fragment key={idx}>
                      <th className="border p-1 text-center font-semibold">Tên món ăn</th>
                      <th className="border p-1 text-center font-semibold w-12">Suất</th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {calendarRows.map((row) => (
                  <tr key={`${row.meal}-${row.group}`}>
                    <td className="border p-2 font-semibold text-slate-600">{row.group}</td>
                    {weekDays.map((dateObj, idx) => {
                      const dateStr = dateObj.toISOString().split('T')[0];
                      const cell = weekMenus.filter(
                        (m) =>
                          m.menu_date === dateStr &&
                          m.meal_type === row.meal &&
                          (row.group === UNGROUPED ? !isKnownGroup(m) : m.course_group === row.group)
                      );
                      return (
                        <React.Fragment key={idx}>
                          <td className="border p-1 align-top">
                            {cell.map((menu) => (
                              <div key={menu.id} className="group relative pr-5">
                                {menu.dish_name}
                                <button
                                  aria-label="Xóa món khỏi thực đơn"
                                  onClick={() => handleRemoveFromCalendar(menu.id)}
                                  className="max-md:min-h-11 max-md:min-w-11 absolute top-0 right-0 text-red-500 opacity-0 group-hover:opacity-100 max-md:opacity-100"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ))}
                            <button
                              aria-label="Thêm món"
                              onClick={() => setShowAddMenuModal({ date: dateStr, meal: row.meal, group: row.group === UNGROUPED ? undefined : row.group })}
                              className="max-md:min-h-11 max-md:min-w-11 w-full text-left text-slate-300 hover:text-indigo-600"
                            >
                              <Plus size={12} />
                            </button>
                          </td>
                          <td className="border p-1 text-center align-top text-slate-600">
                            {cell.map((menu) => (
                              <div key={menu.id}>{menu.servings ?? ''}</div>
                            ))}
                          </td>
                        </React.Fragment>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            </>
          ) : (
          <div className="flex-1 grid grid-cols-7 max-md:grid-cols-[repeat(7,minmax(120px,1fr))] divide-x divide-slate-200 overflow-auto">
            {weekDays.map((dateObj, idx) => {
              const dateStr = dateObj.toISOString().split('T')[0];
              const isToday = new Date().toISOString().split('T')[0] === dateStr;
              const dayMeals = dailyMenus.filter((m) => {
                if (m.menu_date !== dateStr) return false;
                const dish = dishes.find((d) => getDishKey(d) === m.dish_id);
                return dish && currentCategories.includes(dish.category);
              });

              return (
                <div key={dateStr} className={`flex flex-col ${isToday ? 'bg-indigo-50/30' : ''}`}>
                  <div
                    className={`p-3 text-center border-b ${
                      isToday ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-sm uppercase">
                      {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'][idx]}
                    </div>
                    <div className="text-xl font-black">{dateObj.getDate()}</div>
                  </div>
                  <div className="flex-1 p-2 space-y-2">
                    {dayMeals.map((menu) => {
                      const dish = dishes.find((d) => getDishKey(d) === menu.dish_id);
                      if (!dish) return null;
                      return (
                        <div
                          key={menu.id}
                          className="group relative bg-white border rounded-lg p-2 text-xs shadow-sm"
                        >
                          <span className="absolute -top-2 -left-1 text-xs font-bold bg-slate-100 text-slate-600 px-1.5 rounded uppercase">
                            {menu.meal_type}
                          </span>
                          <div className="font-bold text-slate-800 line-clamp-2 mt-1">
                            {dish.dish_name}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">{dish.category}</div>
                          <button
                            onClick={() => handleRemoveFromCalendar(menu.id)}
                            className="max-md:min-h-11 max-md:min-w-11 absolute -top-2 -right-2 bg-white text-red-500 rounded-full p-1 shadow border opacity-0 group-hover:opacity-100"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <div className="p-2 border-t mt-auto">
                    <button
                      onClick={() => setShowAddMenuModal({ date: dateStr, meal: 'Trưa' })}
                      className="max-md:min-h-11 w-full py-1.5 border border-dashed rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-100"
                    >
                      <Plus size={14} className="inline mr-1" /> Thêm món
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: BẢNG DỰ TRÙ NVL ================= */}
      {activeTab === 'BOM_MATRIX' && activeModule === 'THERAPEUTIC' && (
        <WeeklyOrderPanel
          days={weekDays.map((d) => d.toISOString().split('T')[0])}
          weekMenus={weekMenus}
          dishes={dishes}
          versions={allVersions}
          boms={allBoms}
          ingredients={allIngredients}
          onImported={fetchDishes}
        />
      )}
      {activeTab === 'BOM_MATRIX' && String(activeModule) !== 'THERAPEUTIC' && (
        <div className="bg-white rounded-xl border shadow-sm flex flex-col h-[80vh]">
          <div
            className={`p-4 border-b flex justify-between items-center ${
              activeModule === 'THERAPEUTIC' ? 'bg-indigo-50' : 'bg-emerald-50'
            }`}
          >
            <div className="flex items-center gap-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <Calculator
                  className={
                    activeModule === 'THERAPEUTIC' ? 'text-indigo-600' : 'text-emerald-600'
                  }
                />
                Bảng Dự trù {activeModule === 'THERAPEUTIC' ? 'Bệnh lý' : 'Căng tin'}
              </h2>
              <input aria-label="Chọn ngày"
                type="date"
                value={matrixDate}
                onChange={(e) => setMatrixDate(e.target.value)}
                className="border-slate-300 border rounded-lg px-3 py-1.5 font-bold text-slate-800 outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleCreatePO}
                className="max-md:min-h-11 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 shadow-sm transition-all"
              >
                <ShoppingCart size={16} /> Tạo Đơn Mua Hàng
              </button>
              <button
                onClick={exportMatrixToExcel}
                className="max-md:min-h-11 flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg font-bold text-sm hover:bg-slate-900 shadow-sm transition-all"
              >
                <Download size={16} /> Xuất Excel
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4">
            {loadingMatrix ? (
              <div className="text-center py-10 text-slate-500">Đang tính toán định mức...</div>
            ) : rawMatrixData.length === 0 ? (
              <div className="text-center py-10 text-slate-400 italic bg-slate-50 rounded-xl border border-dashed">
                Chưa có thực đơn cho ngày {new Date(matrixDate).toLocaleDateString('vi-VN')} thuộc
                phân hệ này.
              </div>
            ) : (
              <table className="w-full text-left text-sm border-collapse border border-slate-300">
                <thead>
                  <tr
                    className={`text-xs uppercase ${
                      activeModule === 'THERAPEUTIC'
                        ? 'bg-indigo-100 text-indigo-900'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    <th className="border border-slate-300 p-2 text-center w-32">Món</th>
                    <th className="border border-slate-300 p-2 text-center w-20">Mã NVL</th>
                    <th className="border border-slate-300 p-2">Nguyên Liệu</th>
                    <th className="border border-slate-300 p-2 text-center w-24">Định Lượng (g)</th>
                    <th className="border border-slate-300 p-2 text-center w-24">Tổng Suất</th>

                    {activeModule === 'CANTEEN' ? (
                      <>
                        <th className="border border-slate-300 p-2 text-center bg-slate-50 text-xs">
                          T2 Khách
                        </th>
                        <th className="border border-slate-300 p-2 text-center bg-sky-50 text-xs text-sky-800">
                          T2 YB
                        </th>
                        <th className="border border-slate-300 p-2 text-center bg-slate-50 text-xs">
                          T4 Khách
                        </th>
                        <th className="border border-slate-300 p-2 text-center bg-sky-50 text-xs text-sky-800">
                          T4 YB
                        </th>
                      </>
                    ) : (
                      <>
                        <th className="border border-slate-300 p-2 text-center w-20">T2</th>
                        <th className="border border-slate-300 p-2 text-center w-20">T4</th>
                      </>
                    )}
                    <th className="border border-slate-300 p-2 text-center w-24 bg-yellow-100 text-yellow-900">
                      Đặt Hàng (kg)
                    </th>
                    <th className="border border-slate-300 p-2 text-right w-32 bg-yellow-100 text-yellow-900">
                      Giá Nhập Gần Nhất
                    </th>
                    <th className="border border-slate-300 p-2 text-right w-32 bg-yellow-100 text-yellow-900">
                      Thành Tiền
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rawMatrixData.map((dishGroup, dIdx) => {
                    if (
                      dishGroup.ingredients.length === 1 &&
                      dishGroup.ingredients[0].ingredient_name === 'Chưa có định mức'
                    ) {
                      return (
                        <tr key={dIdx} className="hover:bg-slate-50">
                          <td className="border border-slate-300 p-2 font-bold text-slate-800 bg-slate-50 align-top">
                            {dishGroup.dish_name}
                            <div className="text-xs text-indigo-600 font-normal mt-0.5">
                              {dishGroup.meal_type}
                            </div>
                          </td>
                          <td
                            colSpan={activeModule === 'CANTEEN' ? 11 : 9}
                            className="border border-slate-300 p-2 text-center text-rose-500 italic"
                          >
                            <span className="inline-flex items-center gap-2">
                              <AlertTriangle size={16} /> Món này chưa được cài đặt Định mức (BOM).
                            </span>
                          </td>
                        </tr>
                      );
                    }

                    const calc = getCalculatedServings(dishGroup);

                    const handleCanteenChange = (field: string, val: number) => {
                      setCanteenServings((prev) => ({
                        ...prev,
                        [dishGroup.dish_name]: {
                          ...(prev[dishGroup.dish_name] || {
                            t2_guest: 0,
                            t2_yb: 0,
                            t4_guest: 0,
                            t4_yb: 0,
                          }),
                          [field]: val,
                        },
                      }));
                    };

                    return dishGroup.ingredients.map((ing: any, iIdx: number) => {
                      const orderQty = (ing.dinh_luong * calc.total) / ing.qty_div;
                      const rowCost = orderQty * ing.price;

                      return (
                        <tr key={`${dIdx}-${iIdx}`} className="hover:bg-slate-50">
                          {iIdx === 0 && (
                            <td
                              rowSpan={dishGroup.ingredients.length}
                              className="border border-slate-300 p-2 font-bold text-slate-800 bg-slate-50 align-top"
                            >
                              {dishGroup.dish_name}
                              <div className="text-xs text-indigo-600 font-semibold mt-0.5">
                                {dishGroup.meal_type}
                              </div>
                              <div className="text-xs text-emerald-600 font-normal mt-0.5">
                                {dishGroup.category}
                              </div>
                            </td>
                          )}

                          <td className="border border-slate-300 p-2 text-center font-mono text-xs">
                            {ing.ingredient_code}
                          </td>
                          <td className="border border-slate-300 p-2 font-semibold text-slate-700">
                            {ing.ingredient_name}
                          </td>
                          <td className="border border-slate-300 p-2 text-center">
                            {ing.dinh_luong}
                          </td>
                          <td className="border border-slate-300 p-2 text-center font-bold text-indigo-600">
                            {calc.total}
                          </td>

                          {activeModule === 'CANTEEN' && (
                            <>
                              <td className="border border-slate-300 p-1 text-center bg-slate-50">
                                <input
                                  type="number"
                                  min="0"
                                  value={calc.t2_guest}
                                  onChange={(e) =>
                                    handleCanteenChange('t2_guest', Number(e.target.value))
                                  }
                                  className="w-12 text-center border rounded text-xs py-1 outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="border border-slate-300 p-1 text-center bg-sky-50">
                                <input
                                  type="number"
                                  min="0"
                                  value={calc.t2_yb}
                                  onChange={(e) =>
                                    handleCanteenChange('t2_yb', Number(e.target.value))
                                  }
                                  className="w-12 text-center border rounded text-xs py-1 text-sky-800 font-bold outline-none focus:ring-1 focus:ring-sky-500"
                                />
                              </td>
                              <td className="border border-slate-300 p-1 text-center bg-slate-50">
                                <input
                                  type="number"
                                  min="0"
                                  value={calc.t4_guest}
                                  onChange={(e) =>
                                    handleCanteenChange('t4_guest', Number(e.target.value))
                                  }
                                  className="w-12 text-center border rounded text-xs py-1 outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                              </td>
                              <td className="border border-slate-300 p-1 text-center bg-sky-50">
                                <input
                                  type="number"
                                  min="0"
                                  value={calc.t4_yb}
                                  onChange={(e) =>
                                    handleCanteenChange('t4_yb', Number(e.target.value))
                                  }
                                  className="w-12 text-center border rounded text-xs py-1 text-sky-800 font-bold outline-none focus:ring-1 focus:ring-sky-500"
                                />
                              </td>
                            </>
                          )}

                          {activeModule === 'THERAPEUTIC' && (
                            <>
                              <td className="border border-slate-300 p-2 text-center">
                                {((ing.dinh_luong * calc.t2_guest) / ing.qty_div).toFixed(2)}
                              </td>
                              <td className="border border-slate-300 p-2 text-center">
                                {((ing.dinh_luong * calc.t4_guest) / ing.qty_div).toFixed(2)}
                              </td>
                            </>
                          )}

                          <td className="border border-slate-300 p-2 text-center font-black text-rose-600 bg-yellow-50">
                            {orderQty > 0 ? orderQty.toFixed(2) : '-'}
                          </td>
                          <td className="border border-slate-300 p-2 text-right text-slate-600 font-medium bg-yellow-50">
                            {formatVND(ing.price)}
                          </td>
                          <td className="border border-slate-300 p-2 text-right font-black text-slate-800 bg-yellow-50">
                            {rowCost > 0 ? formatVND(Math.round(rowCost)) : '-'}
                          </td>
                        </tr>
                      );
                    });
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-800 text-white font-bold text-base">
                    <td
                      colSpan={activeModule === 'CANTEEN' ? 11 : 9}
                      className="border border-slate-300 p-3 text-right uppercase tracking-wider"
                    >
                      Tổng chi phí dự kiến:
                    </td>
                    <td className="border border-slate-300 p-3 text-right text-yellow-400 text-xl bg-slate-900">
                      {formatVND(Math.round(grandTotalCost))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        </div>
      )}

      {/* MODAL THÊM MÓN VÀO LỊCH */}
      {showAddMenuModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
            <div
              className={`px-5 py-4 flex justify-between items-center text-white ${
                activeModule === 'THERAPEUTIC' ? 'bg-indigo-600' : 'bg-emerald-600'
              }`}
            >
              <h3 className="font-bold text-lg">
                Thêm vào {activeModule === 'THERAPEUTIC' ? 'Bệnh lý' : 'Căng tin'}
              </h3>
              <button onClick={() => setShowAddMenuModal(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm font-semibold text-slate-600">
                Ngày: {new Date(showAddMenuModal.date).toLocaleDateString('vi-VN')}
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Chọn Khung Bữa</label>
                <select aria-label="Chọn Khung Bữa"
                  value={showAddMenuModal.meal}
                  onChange={(e) => setShowAddMenuModal({ ...showAddMenuModal, meal: e.target.value })}
                  className="w-full border p-2 rounded-lg"
                >
                  <option value="Sáng">Bữa Sáng chính (06h · SESSION_01)</option>
                  <option value="Phụ sáng">Bữa Phụ sáng (09h · SESSION_02)</option>
                  <option value="Trưa">Bữa Trưa chính (11–12h · SESSION_03)</option>
                  <option value="Phụ chiều">Bữa Phụ chiều (15h · SESSION_04)</option>
                  <option value="Chiều">Bữa Chiều/Tối chính (17–18h · SESSION_05)</option>
                  <option value="Phụ tối">Bữa Phụ tối (21h · SESSION_06)</option>
                  <option value="Cả ngày">Cả ngày (6 khung)</option>
                </select>
              </div>
              {activeModule === 'THERAPEUTIC' && COURSE_GROUPS[showAddMenuModal.meal] && (
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-600 mb-1">Nhóm món</label>
                    <select aria-label="Nhóm món"
                      value={showAddMenuModal.group || ''}
                      onChange={(e) => setShowAddMenuModal({ ...showAddMenuModal, group: e.target.value || undefined })}
                      className="w-full border p-2 rounded-lg"
                    >
                      <option value="">-- Chưa phân nhóm --</option>
                      {COURSE_GROUPS[showAddMenuModal.meal].map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Suất</label>
                    <input aria-label="Suất" type="number" min={0} max={100000} inputMode="numeric"
                      value={addServings}
                      onChange={(e) => setAddServings(e.target.value)}
                      className="w-full border p-2 rounded-lg"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Chọn Món (Thuộc phân hệ hiện tại)
                </label>
                <select aria-label="Chọn Món (Thuộc phân hệ hiện tại)"
                  value={selectedDishToAdd}
                  onChange={(e) => setSelectedDishToAdd(e.target.value)}
                  className="w-full border p-2 rounded-lg"
                >
                  <option value="">-- Chọn món ăn --</option>
                  {filteredDishes.map((d) => (
                    <option key={getDishKey(d)} value={getDishKey(d)}>
                      {d.dish_name} ({d.category})
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleAddToCalendar}
                disabled={!selectedDishToAdd}
                className={`max-md:min-h-11 w-full py-2 text-white font-bold rounded-lg disabled:opacity-50 ${
                  activeModule === 'THERAPEUTIC'
                    ? 'bg-indigo-600 hover:bg-indigo-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                Lưu vào lịch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL THÊM/SỬA MÓN ĂN */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">
                {editingId ? 'Sửa Món ăn' : 'Thêm Món ăn Mới'}
              </h3>
              <button onClick={() => setShowModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Tên món ăn</label>
                <input aria-label="Tên món ăn"
                  type="text"
                  required
                  value={form.dish_name}
                  onChange={(e) => setForm({ ...form, dish_name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Phân loại (Khu vực)
                  </label>
                  <select aria-label="Phân loại (Khu vực)"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg bg-white"
                  >
                    {currentCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Giá bán</label>
                  <input aria-label="Giá bán"
                    type="number"
                    required
                    value={form.standard_price}
                    onChange={(e) => setForm({ ...form, standard_price: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-lg font-bold text-indigo-600"
                  />
                </div>
              </div>
              <div className="pt-4 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="max-md:min-h-11 px-4 py-2 border rounded-lg hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="max-md:min-h-11 px-4 py-2 bg-slate-800 text-white font-bold rounded-lg flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}