import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { errorMessage } from '../../utils/errorMessage';
import { canDiscardFailedBomRequest } from './bomRequestDisposition.mjs';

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
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [recovery] = useState(() => recoverPending(storageKey));
  const [pending, setPending] = useState<Pending | null>(recovery.pending);
  const [storageError] = useState(recovery.error);
  const [working, setWorking] = useState(false);
  const inFlight = useRef(false);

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

  // The initial request synchronizes this panel with the remote BOM catalog.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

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
      input.push({ ingredient_id: ingredient.ingredient_id, unit: ingredient.unit, quantity_per_serving: Number(row.quantity), waste_percent: Number(row.waste) });
    }
    void execute({ kind: 'create', key: crypto.randomUUID(), dishId, items: input });
  };

  const updateRow = (index: number, patch: Partial<Row>) =>
    setRows(current => current.map((row, i) => i === index ? { ...row, ...patch } : row));
  const disabled = !storageKey || !canWrite || loading || !!loadError || !!storageError || !!pending || working;
  const selectedVersions = versions.filter(version => version.dish_id === dishId);

  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5" aria-labelledby="bom-heading">
      <h2 id="bom-heading" className="text-lg font-bold text-slate-800">Công thức BOM theo phiên bản</h2>
      <p className="mt-2 text-sm text-slate-600">
        Định lượng tính theo đơn vị kho cho một suất; hao hụt là phần trăm cộng thêm. Một ADMIN, CHEF hoặc QA duyệt.
        BOM chưa được nối với lệnh nấu hoặc tự động xuất kho; không coi đây là định mức lâm sàng đã nghiệm thu.
      </p>
      {loading && <p className="mt-3 text-sm">Đang tải BOM...</p>}
      {loadError && <div role="alert" className="mt-3 text-sm text-red-700">Không tải được BOM hoặc danh mục: {loadError}. Kiểm tra migration và quyền truy cập. <button type="button" className="underline" onClick={() => { setLoading(true); void load(); }}>Thử lại</button></div>}
      {storageError && <p role="alert" className="mt-3 text-sm text-red-700">{storageError}</p>}
      {pending && <div role="alert" className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm">
        Có yêu cầu {pending.kind === 'create' ? 'tạo BOM' : 'duyệt BOM'} chưa xác nhận. Không tạo yêu cầu mới; gửi lại bằng cùng mã để tránh trùng.
        Nếu gửi lại bị từ chối, yêu cầu vẫn được giữ vì lần trước có thể đã thành công; cần đối chiếu lịch sử và liên hệ quản trị viên.
        {!canWrite && ' Tài khoản hiện tại không có quyền gửi lại; liên hệ quản trị viên.'}
        <button type="button" disabled={!canWrite || working || !!storageError} onClick={() => void execute(pending)} className="ml-2 underline disabled:opacity-50">Gửi lại yêu cầu</button>
      </div>}
      {!canWrite && <p className="mt-3 text-sm text-slate-600">Tài khoản này chỉ có thể xem BOM; quyền ghi được kiểm tra lại tại cơ sở dữ liệu.</p>}
      {!loading && !loadError && <>
        <label className="mt-4 block text-sm font-semibold">Món ăn
          <select aria-label="Chọn món cho BOM" value={dishId} disabled={!!pending || working} onChange={event => { setDishId(event.target.value); setRows([emptyRow()]); }} className="mt-1 block w-full rounded border p-2 font-normal">
            <option value="">Chọn món ăn</option>
            {dishes.map(dish => <option key={dish.dish_id} value={dish.dish_id}>{dish.dish_name || dish.name || dish.dish_id}</option>)}
          </select>
        </label>
        {dishId && <>
          <h3 className="mt-5 font-semibold">Các phiên bản</h3>
          {selectedVersions.length === 0 && <p className="mt-2 text-sm text-slate-600">Chưa có phiên bản BOM.</p>}
          {selectedVersions.map(version => <article key={version.id} className="mt-3 rounded border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>Phiên bản {version.version} — {version.status === 'DRAFT' ? 'Nháp' : version.status === 'APPROVED' ? 'Đã duyệt' : 'Đã thay thế'}</strong>
              {version.status === 'DRAFT' && canWrite && <button type="button" disabled={disabled} onClick={() => {
                if (window.confirm(`Duyệt phiên bản ${version.version}? Bản được duyệt trước đó sẽ được thay thế.`)) void execute({ kind: 'approve', key: crypto.randomUUID(), bomId: version.id });
              }} className="rounded border border-blue-600 px-3 py-1 text-blue-700 disabled:opacity-50">Duyệt BOM</button>}
            </div>
            <p className="mt-1 text-xs text-slate-500">Tạo: {version.created_at} · Người tạo: {version.created_by}{version.approved_at && ` · Duyệt: ${version.approved_at} · Người duyệt: ${version.approved_by}`}</p>
            <ul className="mt-2 list-disc pl-5">
              {items.filter(item => item.bom_version_id === version.id).map(item => <li key={item.ingredient_id}>
                {ingredients.find(ingredient => ingredient.ingredient_id === item.ingredient_id)?.item_name || item.ingredient_id}: {item.quantity_per_serving} {item.unit}/suất; hao hụt {item.waste_percent}%
              </li>)}
            </ul>
          </article>)}
          {canWrite && <form onSubmit={create} className="mt-5 border-t pt-4">
            <h3 className="font-semibold">Tạo phiên bản nháp mới</h3>
            {rows.map((row, index) => <fieldset disabled={disabled} key={index} className="mt-3 grid gap-2 rounded border p-3 md:grid-cols-4">
              <label className="text-sm">Nguyên liệu
                <select aria-label={`Nguyên liệu ${index + 1}`} required value={row.ingredientId} onChange={event => updateRow(index, { ingredientId: event.target.value })} className="mt-1 block w-full rounded border p-2">
                  <option value="">Chọn nguyên liệu</option>
                  {ingredients.map(ingredient => <option key={ingredient.ingredient_id} value={ingredient.ingredient_id}>{ingredient.item_name} ({ingredient.unit})</option>)}
                </select>
              </label>
              <label className="text-sm">Định lượng/suất
                <input aria-label={`Định lượng ${index + 1}`} required inputMode="decimal" value={row.quantity} onChange={event => updateRow(index, { quantity: event.target.value })} className="mt-1 block w-full rounded border p-2" />
              </label>
              <label className="text-sm">Hao hụt cộng thêm (%)
                <input aria-label={`Hao hụt ${index + 1}`} required inputMode="decimal" value={row.waste} onChange={event => updateRow(index, { waste: event.target.value })} className="mt-1 block w-full rounded border p-2" />
              </label>
              <button type="button" disabled={rows.length === 1} onClick={() => setRows(current => current.filter((_, i) => i !== index))} className="self-end rounded border p-2 text-sm disabled:opacity-50">Xóa dòng {index + 1}</button>
            </fieldset>)}
            <div className="mt-3 flex gap-3">
              <button type="button" disabled={disabled} onClick={() => setRows(current => [...current, emptyRow()])} className="rounded border px-3 py-2 text-sm disabled:opacity-50">Thêm nguyên liệu</button>
              <button type="submit" disabled={disabled} className="rounded bg-blue-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{working ? 'Đang gửi...' : 'Tạo BOM nháp'}</button>
            </div>
          </form>}
        </>}
      </>}
    </section>
  );
}
