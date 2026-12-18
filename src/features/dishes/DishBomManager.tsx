import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { errorMessage } from '../../utils/errorMessage';
import { canDiscardFailedBomRequest } from './bomRequestDisposition.mjs';
import { 
  Utensils, Coffee, Plus, Save, Trash2, Search, 
  Layers, FileText, ChevronRight, Loader2, AlertTriangle, CheckCircle2, X
} from 'lucide-react';
import { confirmAction } from '../../components/ui/ConfirmDialog';
import RecipeNormsImport from './RecipeNormsImport';
import { bomUnit, isKg } from './weeklyOrder';

type Dish = { dish_id: string; dish_name: string | null; name: string | null };
type Ingredient = { ingredient_id: string; item_name: string; unit: string };
type Version = {
  id: string; dish_id: string; version: number; status: 'DRAFT' | 'APPROVED' | 'SUPERSEDED';
  created_by: string; created_at: string; approved_by: string | null; approved_at: string | null;
};
type BomItem = {
  bom_version_id: string; ingredient_id: string; quantity_per_serving: number;
  unit: string; waste_percent: number;
};
type Row = { ingredientId: string; quantity: string; waste: string };
type BomInput = { ingredient_id: string; unit: string; quantity_per_serving: number; waste_percent: number };
type Pending =
  | { kind: 'create'; key: string; dishId: string; items: BomInput[] }
  | { kind: 'approve'; key: string; bomId: string };

const SPICE_GROUP = 'Gia vị & Phụ gia'; // khớp migration 20261217100000: nhóm này tồn kho tính g
const emptyRow = (): Row => ({ ingredientId: '', quantity: '', waste: '0' });
const decimal = (value: string) => {
  if (!/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/.test(value)) return false;
  const [whole, fraction = ''] = value.split('.');
  return Number(value).toFixed(6) === `${whole}.${fraction.padEnd(6, '0')}`;
};

function recoverPending(storageKey: string): { pending: Pending | null; error: string } {
  if (!storageKey) return { pending: null, error: '' };
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (!saved) return { pending: null, error: '' };
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || !('kind' in parsed) || !('key' in parsed)
      || typeof parsed.key !== 'string'
      || (parsed.kind === 'create' && (!('dishId' in parsed) || typeof parsed.dishId !== 'string'
        || !('items' in parsed) || !Array.isArray(parsed.items)))
      || (parsed.kind === 'approve' && (!('bomId' in parsed) || typeof parsed.bomId !== 'string'))
      || (parsed.kind !== 'create' && parsed.kind !== 'approve')) {
      throw new Error('Dữ liệu yêu cầu đang chờ không hợp lệ.');
    }
    return { pending: parsed as Pending, error: '' };
  } catch (error) {
    return { pending: null, error: `Không thể khôi phục yêu cầu BOM: ${errorMessage(error)}. Không gửi yêu cầu mới; liên hệ quản trị viên.` };
  }
}

export default function DishBomManager() {
  const { user, role } = useAuth();
  const userId: string | undefined = user?.id;
  const canWrite = ['ADMIN', 'CHEF', 'QA'].includes(String(role).toUpperCase());
  const storageKey = userId ? `hnm.dish-bom.pending.${userId}` : '';
  return <DishBomPanel key={storageKey} storageKey={storageKey} canWrite={canWrite} />;
}

function DishBomPanel({ storageKey, canWrite }: { storageKey: string; canWrite: boolean }) {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
  const [items, setItems] = useState<BomItem[]>([]);
  
  const [dishId, setDishId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [recovery] = useState(() => recoverPending(storageKey));
  const [pending, setPending] = useState<Pending | null>(recovery.pending);
  const [storageError] = useState(recovery.error);
  const [working, setWorking] = useState(false);
  const inFlight = useRef(false);

  // 🟢 STATE CHO MODAL THÊM NGUYÊN LIỆU MỚI
  const [showAddIngModal, setShowAddIngModal] = useState(false);
  const [newIngForm, setNewIngForm] = useState({ ingredient_id: '', item_name: '', unit: 'kg', standard_price: 0, spice: false });
  const [savingIng, setSavingIng] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data, error } = await supabase.rpc('fn_get_dish_bom_snapshot');
      if (error) throw error;
      if (!data || !Array.isArray(data.dishes) || !Array.isArray(data.ingredients)
        || !Array.isArray(data.versions) || !Array.isArray(data.items)) {
        throw new Error('Dữ liệu snapshot BOM không hợp lệ.');
      }
      const snapshot: { dishes: Dish[]; ingredients: Ingredient[]; versions: Version[]; items: BomItem[] } = data;
      setDishes(snapshot.dishes.sort((a, b) => (a.dish_name || a.name || a.dish_id).localeCompare(b.dish_name || b.name || b.dish_id, 'vi')));
      setIngredients(snapshot.ingredients.sort((a, b) => a.item_name.localeCompare(b.item_name, 'vi')));
      setVersions(snapshot.versions.sort((a, b) => b.version - a.version));
      setItems(snapshot.items);
      setLoadError('');
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  // 🟢 HÀM LƯU NGUYÊN LIỆU MỚI
  const handleCreateIngredient = async (e: FormEvent) => {
    e.preventDefault();
    if (!newIngForm.ingredient_id || !newIngForm.item_name || !newIngForm.unit) {
      return toast.error("Vui lòng nhập đủ Mã, Tên và Đơn vị tính!");
    }
    setSavingIng(true);
    try {
      const { error } = await supabase.from('hnm_ingredients').insert([{
        ingredient_id: newIngForm.ingredient_id.trim().toUpperCase(),
        item_name: newIngForm.item_name.trim(),
        unit: newIngForm.unit.trim(),
        standard_price: Number(newIngForm.standard_price) || 0,
        stock_quantity: 0,
        ...(newIngForm.spice ? { category_large: SPICE_GROUP } : {}),
      }]);
      if (error) throw error;
      
      toast.success("Đã thêm nguyên liệu mới!");
      setShowAddIngModal(false);
      setNewIngForm({ ingredient_id: '', item_name: '', unit: 'kg', standard_price: 0, spice: false });
      await load(); // Load lại để cập nhật Dropdown
    } catch (err: any) {
      toast.error("Lỗi thêm nguyên liệu: " + err.message);
    } finally {
      setSavingIng(false);
    }
  };

  const execute = async (request: Pending) => {
    if (!storageKey || !canWrite || inFlight.current) return;
    const isRetry = pending !== null;
    inFlight.current = true;
    setWorking(true);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(request));
      setPending(request);
      const response = request.kind === 'create'
        ? await supabase.rpc('fn_create_dish_bom', {
          p_dish_id: request.dishId, p_items: request.items, p_idempotency_key: request.key
        })
        : await supabase.rpc('fn_approve_dish_bom', {
          p_bom_id: request.bomId, p_idempotency_key: request.key
        });
      if (response.error) {
        if (canDiscardFailedBomRequest(response.error, isRetry)) {
          sessionStorage.removeItem(storageKey);
          setPending(null);
        }
        throw response.error;
      }
      if (typeof response.data !== 'string' || !response.data) {
        throw new Error('RPC không trả mã BOM; cần gửi lại cùng yêu cầu.');
      }
      sessionStorage.removeItem(storageKey);
      setPending(null);
      if (request.kind === 'create') {
        setDishId(request.dishId);
        setRows([emptyRow()]);
      }
      toast.success(request.kind === 'create' ? 'Đã tạo BOM nháp.' : 'Đã duyệt phiên bản BOM.');
      await load();
    } catch (error) {
      toast.error(`Không xác nhận được thao tác BOM: ${errorMessage(error)}. Nếu còn yêu cầu chờ, hãy gửi lại cùng yêu cầu.`);
    } finally {
      inFlight.current = false;
      setWorking(false);
    }
  };

  const create = (event: FormEvent) => {
    event.preventDefault();
    if (!dishId || !rows.length) return toast.error('Chọn món và ít nhất một nguyên liệu.');
    const seen = new Set<string>();
    const input: BomInput[] = [];
    for (const row of rows) {
      const ingredient = ingredients.find(entry => entry.ingredient_id === row.ingredientId);
      if (!ingredient || !ingredient.unit.trim()) return toast.error('Chọn nguyên liệu có đơn vị kho hợp lệ.');
      if (seen.has(row.ingredientId)) return toast.error('Không được chọn trùng nguyên liệu.');
      if (!decimal(row.quantity) || Number(row.quantity) <= 0 || !decimal(row.waste)) {
        return toast.error('Định lượng phải lớn hơn 0; hao hụt không âm, tối đa 6 chữ số thập phân.');
      }
      seen.add(row.ingredientId);
      input.push({ ingredient_id: ingredient.ingredient_id, unit: bomUnit(ingredient.unit), quantity_per_serving: Number(row.quantity), waste_percent: Number(row.waste) });
    }
    void execute({ kind: 'create', key: crypto.randomUUID(), dishId, items: input });
  };

  const updateRow = (index: number, patch: Partial<Row>) =>
    setRows(current => current.map((row, i) => i === index ? { ...row, ...patch } : row));
    
  const addRow = () => setRows(current => [...current, emptyRow()]);
  const removeRow = (index: number) => setRows(current => current.filter((_, i) => i !== index));

  const disabled = !storageKey || !canWrite || loading || !!loadError || !!storageError || !!pending || working;
  
  const filteredDishes = dishes.filter(d => 
    (d.dish_name || d.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const selectedDish = dishes.find(d => d.dish_id === dishId);
  const selectedVersions = versions.filter(version => version.dish_id === dishId);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans">
      {/* HEADER */}
      <div className="mb-8 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-xl">
              <Layers className="w-8 h-8 text-indigo-600" />
            </div>
            Quản lý Công thức (BOM)
          </h1>
          <p className="text-slate-500 mt-2">Thiết lập định lượng nguyên liệu, tỷ lệ hao hụt cho từng món ăn</p>
        </div>
      </div>

      <RecipeNormsImport ingredients={ingredients} onSaved={() => void load()} />

      {/* CẢNH BÁO LỖI / PENDING */}
      {loadError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5" />
          <div>
            <p className="font-bold">Không tải được BOM hoặc danh mục</p>
            <p className="text-sm">{loadError}. Kiểm tra migration và quyền truy cập.</p>
            <button type="button" className="mt-2 inline-flex items-center max-md:min-h-11 text-sm font-semibold underline hover:text-red-900" onClick={() => { setLoading(true); void load(); }}>Thử tải lại</button>
          </div>
        </div>
      )}
      
      {storageError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <p className="font-bold">Lỗi lưu trữ cục bộ</p>
          <p className="text-sm">{storageError}</p>
        </div>
      )}

      {pending && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 flex justify-between items-center">
          <div>
            <p className="font-bold">Có yêu cầu {pending.kind === 'create' ? 'tạo BOM' : 'duyệt BOM'} chưa xác nhận.</p>
            <p className="text-sm">Không tạo yêu cầu mới; gửi lại bằng cùng mã để tránh trùng lặp dữ liệu.</p>
          </div>
          <div className="flex gap-2">
            {/* 🟢 NÚT HỦY YÊU CẦU ĐỂ GỠ KẸT GIAO DIỆN */}
            <button 
              type="button" 
              disabled={working}
              onClick={async () => {
                if ((await confirmAction('Bạn có chắc muốn hủy yêu cầu này? Dữ liệu chưa lưu sẽ bị mất.'))) {
                  sessionStorage.removeItem(storageKey);
                  setPending(null);
                  toast.info('Đã hủy yêu cầu đang chờ.');
                }
              }} 
              className="max-md:min-h-11 px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300 disabled:opacity-50"
            >
              Hủy bỏ
            </button>
            
            <button 
              type="button" 
              disabled={!canWrite || working || !!storageError} 
              onClick={() => void execute(pending)} 
              className="max-md:min-h-11 px-4 py-2 bg-amber-600 text-white font-bold rounded-lg disabled:opacity-50 hover:bg-amber-700"
            >
              {working ? <Loader2 className="w-4 h-4 animate-spin inline mr-1"/> : null}
              Gửi lại yêu cầu
            </button>
          </div>
        </div>
      )}

      {!canWrite && (
        <div className="mb-6 p-4 bg-slate-100 border border-slate-300 rounded-xl text-slate-600">
          Tài khoản này chỉ có thể xem BOM; quyền ghi được kiểm tra lại tại cơ sở dữ liệu.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CỘT TRÁI: DANH SÁCH MÓN ĂN */}
        <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[calc(100vh-160px)]">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 rounded-t-2xl">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Tìm món ăn..." 
                className="w-full pl-9 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm transition-all"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loading ? (
              <div className="p-4 text-center text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Đang tải...
              </div>
            ) : filteredDishes.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-sm">Không tìm thấy món ăn nào.</div>
            ) : filteredDishes.map(dish => {
              const isSelected = dishId === dish.dish_id;
              const isDrink = (dish.dish_name || dish.name || '').toLowerCase().includes('cafe') || (dish.dish_name || dish.name || '').toLowerCase().includes('trà');
              
              return (
                <button
                  key={dish.dish_id}
                  onClick={() => { setDishId(dish.dish_id); setRows([emptyRow()]); }}
                  disabled={!!pending || working}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-all disabled:opacity-50 ${
                    isSelected 
                      ? 'bg-indigo-50 border border-indigo-200 shadow-sm' 
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isDrink ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                      {isDrink ? <Coffee size={18} /> : <Utensils size={18} />}
                    </div>
                    <div className="text-left">
                      <div className={`font-bold text-sm ${isSelected ? 'text-indigo-700' : 'text-slate-700'}`}>
                        {dish.dish_name || dish.name || 'Món chưa đặt tên'}
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={16} className={isSelected ? 'text-indigo-500' : 'text-slate-300'} />
                </button>
              );
            })}
          </div>
        </div>

        {/* CỘT PHẢI: CHI TIẾT BOM */}
        <div className="lg:col-span-2 space-y-6">
          
          {!dishId ? (
             <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 flex flex-col items-center justify-center text-center h-[300px]">
              <Layers className="w-16 h-16 text-slate-200 mb-4" />
              <h3 className="text-lg font-bold text-slate-600 mb-1">Vui lòng chọn một món ăn</h3>
              <p className="text-slate-400">Chọn một món từ danh sách bên trái để bắt đầu thiết lập BOM.</p>
            </div>
          ) : (
            <>
              {/* THÔNG TIN MÓN ĐANG CHỌN */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex justify-between items-center">
                <div>
                  <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">Đang thao tác</div>
                  <h2 className="text-2xl font-bold text-slate-800">{selectedDish?.dish_name || selectedDish?.name}</h2>
                </div>
                <div className="px-4 py-2 bg-slate-100 rounded-xl text-sm font-bold text-slate-600">
                  Trạng thái: {selectedVersions.some(v => v.status === 'APPROVED') ? (
                    <span className="text-emerald-600 flex items-center gap-1 inline-flex"><CheckCircle2 size={14}/> Đã duyệt</span>
                  ) : (
                    <span className="text-amber-600 flex items-center gap-1 inline-flex"><FileText size={14}/> Chưa duyệt</span>
                  )}
                </div>
              </div>

              {/* KHU VỰC CÁC PHIÊN BẢN CŨ */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <h3 className="font-bold text-slate-700 flex items-center gap-2">
                    <FileText size={18} className="text-indigo-500" /> Các phiên bản BOM đã tạo
                  </h3>
                </div>
                {selectedVersions.length === 0 ? (
                  <div className="p-10 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                      <Layers className="w-8 h-8 text-slate-300" />
                    </div>
                    <h4 className="text-slate-600 font-bold mb-1">Chưa có phiên bản BOM nào</h4>
                    <p className="text-sm text-slate-400">Hãy tạo phiên bản nhập mới ở bên dưới để bắt đầu định lượng.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {selectedVersions.map(version => (
                      <div key={version.id} className="p-4 hover:bg-slate-50/50 transition-colors">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div>
                            <strong className="text-slate-800 text-lg">Phiên bản {version.version}</strong>
                            <span className={`ml-2 px-2 py-0.5 text-xs font-bold rounded-full ${
                              version.status === 'DRAFT' ? 'bg-amber-100 text-amber-700' : 
                              version.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                            }`}>
                              {version.status === 'DRAFT' ? 'Nháp' : version.status === 'APPROVED' ? 'Đã duyệt' : 'Đã thay thế'}
                            </span>
                          </div>
                          {version.status === 'DRAFT' && canWrite && (
                            <button type="button" disabled={disabled} onClick={async () => {
                              if ((await confirmAction(`Duyệt phiên bản ${version.version}? Bản được duyệt trước đó sẽ được thay thế.`))) 
                                void execute({ kind: 'approve', key: crypto.randomUUID(), bomId: version.id });
                            }} className="max-md:min-h-11 px-3 py-1.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50 transition-colors shadow-sm">
                              Duyệt BOM này
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mb-3">
                          Tạo lúc: {new Date(version.created_at).toLocaleString('vi-VN')} · Người tạo: {version.created_by}
                          {version.approved_at && ` · Duyệt lúc: ${new Date(version.approved_at).toLocaleString('vi-VN')} · Người duyệt: ${version.approved_by}`}
                        </p>
                        <div className="bg-white rounded-lg border border-slate-200 p-3 text-sm">
                          <ul className="space-y-1">
                            {items.filter(item => item.bom_version_id === version.id).map(item => (
                              <li key={item.ingredient_id} className="flex justify-between border-b border-slate-50 pb-1 last:border-0 last:pb-0">
                                <span className="text-slate-600 font-medium">
                                  {ingredients.find(ing => ing.ingredient_id === item.ingredient_id)?.item_name || item.ingredient_id}
                                </span>
                                <span className="text-slate-800 font-bold">
                                  {item.quantity_per_serving} {item.unit} 
                                  <span className="text-amber-600 text-xs font-normal ml-1">(+{item.waste_percent}% hao hụt)</span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* FORM TẠO MỚI - DẠNG BẢNG CHUYÊN NGHIỆP */}
              {canWrite && (
                <form onSubmit={create} className="bg-white rounded-2xl shadow-sm border-2 border-indigo-100 overflow-hidden">
                  <div className="bg-indigo-50/50 p-4 border-b border-indigo-100 flex justify-between items-center">
                    <h3 className="font-bold text-indigo-800 flex items-center gap-2">
                      <Plus size={18} /> Tạo phiên bản nhập mới
                    </h3>
                    {/* 🟢 NÚT THÊM NGUYÊN LIỆU MỚI */}
                    <button type="button" onClick={() => setShowAddIngModal(true)} className="max-md:min-h-11 text-xs font-bold text-indigo-600 bg-indigo-100 px-3 py-1.5 rounded-lg hover:bg-indigo-200 flex items-center gap-1">
                      <Plus size={14}/> Thêm NVL mới
                    </button>
                  </div>
                  
                  <div className="p-6">
                    <div className="overflow-x-auto mb-4">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                            <th className="pb-3 font-semibold w-2/5">Nguyên liệu</th>
                            <th className="pb-3 font-semibold w-1/4">Định lượng / Suất</th>
                            <th className="pb-3 font-semibold w-1/4">Hao hụt (%)</th>
                            <th className="pb-3 font-semibold text-center w-16">Xóa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {rows.map((row, index) => {
                            const selectedIng = ingredients.find(i => i.ingredient_id === row.ingredientId);
                            return (
                              <tr key={index} className="group">
                                <td className="py-3 pr-4">
                                  <select 
                                    aria-label={`Nguyên liệu ${index + 1}`} 
                                    required 
                                    value={row.ingredientId} 
                                    onChange={event => updateRow(index, { ingredientId: event.target.value })} 
                                    disabled={disabled}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-medium disabled:opacity-50"
                                  >
                                    <option value="">-- Chọn nguyên liệu --</option>
                                    {ingredients.map(ing => (
                                      <option key={ing.ingredient_id} value={ing.ingredient_id}>{ing.item_name} ({ing.unit})</option>
                                    ))}
                                  </select>
                                </td>
                                <td className="py-3 pr-4">
                                  <div className="relative">
                                    <input 
                                      aria-label={`Định lượng ${index + 1}`} 
                                      required 
                                      inputMode="decimal" 
                                      value={row.quantity} 
                                      onChange={event => updateRow(index, { quantity: event.target.value })} 
                                      disabled={disabled}
                                      placeholder={isKg(selectedIng?.unit) ? 'VD: 150 (gam)' : 'VD: 0.15'}
                                      className="w-full pl-3 pr-10 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-semibold text-indigo-600 disabled:opacity-50" 
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">
                                      {selectedIng ? bomUnit(selectedIng.unit) : '...'}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 pr-4">
                                  <div className="relative">
                                    <input 
                                      aria-label={`Hao hụt ${index + 1}`} 
                                      required 
                                      inputMode="decimal" 
                                      value={row.waste} 
                                      onChange={event => updateRow(index, { waste: event.target.value })} 
                                      disabled={disabled}
                                      className="w-full pl-3 pr-8 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm disabled:opacity-50" 
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">%</span>
                                  </div>
                                </td>
                                <td className="py-3 text-center">
                                  <button 
                                    type="button"
                                    disabled={rows.length === 1 || disabled}
                                    onClick={() => removeRow(index)}
                                    className="max-md:min-h-11 max-md:min-w-11 p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-30"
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

                    {/* ACTION BUTTONS */}
                    <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                      <button 
                        type="button"
                        onClick={addRow}
                        disabled={disabled}
                        className="max-md:min-h-11 px-4 py-2 text-sm font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50"
                      >
                        <Plus size={16} /> Thêm nguyên liệu
                      </button>
                      
                      <div className="flex gap-3">
                        <button type="button" onClick={() => setRows([emptyRow()])} disabled={disabled} className="max-md:min-h-11 px-5 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors disabled:opacity-50">
                          Hủy bỏ
                        </button>
                        <button 
                          type="submit" 
                          disabled={disabled}
                          className="max-md:min-h-11 px-6 py-2.5 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-md shadow-indigo-200 transition-all flex items-center gap-2"
                        >
                          {working ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                          {working ? 'Đang gửi...' : 'Lưu BOM nháp'}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* 🟢 MODAL THÊM NGUYÊN LIỆU MỚI */}
      {showAddIngModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[70] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg">Thêm Nguyên liệu mới</h3>
              <button onClick={() => setShowAddIngModal(false)}><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={handleCreateIngredient} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Mã nguyên liệu (VD: NL-TRA-01)</label>
                <input aria-label="Mã nguyên liệu (VD: NL-TRA-01)" type="text" required value={newIngForm.ingredient_id} onChange={e => setNewIngForm({...newIngForm, ingredient_id: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Tên nguyên liệu</label>
                <input aria-label="Tên nguyên liệu" type="text" required value={newIngForm.item_name} onChange={e => setNewIngForm({...newIngForm, item_name: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <input type="checkbox" checked={newIngForm.spice} onChange={e => setNewIngForm({...newIngForm, spice: e.target.checked, unit: e.target.checked ? 'g' : 'kg'})} />
                Gia vị &amp; Phụ gia (tồn kho tính bằng g)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Đơn vị tính</label>
                  <input type="text" required placeholder="kg, gói, hộp..." value={newIngForm.unit} onChange={e => setNewIngForm({...newIngForm, unit: e.target.value})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Giá chuẩn (VNĐ)</label>
                  <input aria-label="Giá chuẩn (VNĐ)" type="number" min="0" value={newIngForm.standard_price} onChange={e => setNewIngForm({...newIngForm, standard_price: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>
              <div className="pt-4 border-t flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddIngModal(false)} className="max-md:min-h-11 px-4 py-2 border rounded-lg hover:bg-slate-50 text-slate-600 font-bold">Hủy</button>
                <button type="submit" disabled={savingIng} className="max-md:min-h-11 px-5 py-2 bg-indigo-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-indigo-700 disabled:opacity-50">
                  {savingIng ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu NVL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}