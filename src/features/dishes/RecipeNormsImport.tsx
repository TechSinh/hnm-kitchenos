import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { errorMessage } from '../../utils/errorMessage';
import { normName } from './weeklyOrder';
import { readNormFile, buildPayload, allNames, type Category, type NormDish, type PriceRow, type WeighRow } from './recipeNormsExcel';

type Ing = { ingredient_id: string; item_name: string };
type Result = {
  ok: boolean; error_count: number; errors?: { section: string; row: number | null; message: string }[];
  summary?: Record<string, number>;
};
const LABEL: Record<string, string> = {
  dishes_new: 'Món mới', boms_new: 'BOM nháp mới', boms_unchanged: 'BOM giữ nguyên', weekday_patterns: 'Mẫu thứ',
  prices_new: 'Giá mới', prices_existing: 'Giá đã có', weighings_new: 'Phiếu cân mới', weighings_existing: 'Phiếu cân đã có', mappings_new: 'Ghép tên mới', mappings_updated: 'Ghép tên cập nhật',
};

export default function RecipeNormsImport({ ingredients, onSaved }: { ingredients: Ing[]; onSaved: () => void }) {
  const { role } = useAuth();
  const canImport = ['ADMIN', 'QUẢN TRỊ VIÊN', 'CHEF'].includes(String(role).toUpperCase());
  const fileRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<Category>('Bệnh lý');
  const [dishes, setDishes] = useState<NormDish[]>([]);
  const [prices, setPrices] = useState<PriceRow[]>([]);
  const [weighings, setWeighings] = useState<WeighRow[]>([]);
  const [fileMsgs, setFileMsgs] = useState<string[]>([]);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [working, setWorking] = useState(false);
  const [saved, setSaved] = useState(false);

  const names = useMemo(() => allNames(dishes, prices, weighings).sort((a, b) => a.localeCompare(b, 'vi')), [dishes, prices, weighings]);
  const candidates = useMemo(() => {
    const m: Record<string, Ing[]> = {};
    for (const i of ingredients) (m[normName(i.item_name)] ??= []).push(i);
    return m;
  }, [ingredients]);
  // Tên khớp đúng 1 mã thì tự nhận; còn lại người duyệt chọn (không đoán).
  const idByName = useMemo(() => {
    const out: Record<string, string> = {};
    for (const n of names) out[n] = pick[n] || (candidates[normName(n)]?.length === 1 ? candidates[normName(n)][0].ingredient_id : '');
    return out;
  }, [names, pick, candidates]);
  const unmapped = names.filter((n) => !idByName[n]);
  const payload = useMemo(() => buildPayload(dishes, idByName, prices, weighings), [dishes, idByName, prices, weighings]);

  const call = async (dry: boolean) => {
    const { data, error } = await supabase.rpc('fn_import_recipe_norms', { p_payload: payload, p_dry_run: dry });
    if (error) throw error;
    return data as Result;
  };

  useEffect(() => {
    setResult(null); setSaved(false);
    if (!names.length || unmapped.length) return;
    let live = true;
    setWorking(true);
    call(true).then((r) => live && setResult(r)).catch((e) => live && toast.error(errorMessage(e))).finally(() => live && setWorking(false));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload]);

  if (!canImport) return null;

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const r = await readNormFile(await f.arrayBuffer(), category);
      setDishes(r.dishes); setPrices(r.prices); setWeighings(r.weighings); setPick({}); setFileMsgs([...r.errors, ...r.warnings]);
    } catch (err) { setDishes([]); setPrices([]); setWeighings([]); setFileMsgs([`Không đọc được file Excel: ${errorMessage(err)}`]); }
  };

  const save = async () => {
    if (working || !result?.ok || unmapped.length) return;
    setWorking(true);
    try {
      const r = await call(false);
      if (!r.ok) { setResult(r); return; }
      setResult(r); setSaved(true); toast.success('Đã lưu BOM nháp. Duyệt BOM ở danh sách bên dưới.'); onSaved();
    } catch (err) { toast.error(errorMessage(err)); } finally { setWorking(false); }
  };

  return (
    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="recipe-norms-import">
      <h2 className="text-lg font-bold text-slate-800">Nhập định mức từ Excel (file V5)</h2>
      <p className="text-sm text-slate-500">Chọn nhóm và file, xem trước, sửa lỗi theo từng dòng rồi mới lưu. BOM lưu ở trạng thái nháp, chưa duyệt.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className="rounded-lg border px-3 py-2 text-sm">
          <option>Bệnh lý</option><option>Căn tin</option>
        </select>
        <input ref={fileRef} type="file" accept=".xlsx" onChange={onFile} className="text-sm" />
      </div>
      {fileMsgs.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-amber-700" data-testid="norms-file-msgs">{fileMsgs.map((m) => <li key={m}>{m}</li>)}</ul>}
      {names.length > 0 && <p className="mt-3 text-sm text-slate-600">{dishes.length} món/mã-bữa ({dishes.reduce((s, d) => s + d.rows.length, 0)} dòng), {prices.length} dòng giá, {weighings.length} dòng cân, {names.length} tên nguyên liệu.</p>}
      {unmapped.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-semibold text-red-700">{unmapped.length} tên nguyên liệu cần chọn mã (khớp nhiều mã hoặc không khớp):</p>
          <div className="mt-2 max-h-64 space-y-1 overflow-auto">
            {unmapped.map((n) => (
              <label key={n} className="flex items-center gap-2 text-sm">
                <span className="w-64 shrink-0 truncate" title={n}>{n}</span>
                <select value={pick[n] ?? ''} onChange={(e) => setPick((p) => ({ ...p, [n]: e.target.value }))} className="min-w-0 flex-1 rounded border px-2 py-1">
                  <option value="">-- chọn mã --</option>
                  {(candidates[normName(n)] ?? ingredients).map((i) => <option key={i.ingredient_id} value={i.ingredient_id}>{i.ingredient_id} - {i.item_name}</option>)}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}
      {result && !result.ok && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <p className="font-bold">{result.error_count} lỗi, chưa lưu được:</p>
          <ul className="mt-1 max-h-64 list-disc space-y-0.5 overflow-auto pl-5">
            {result.errors?.map((e, i) => <li key={i}>{e.section}{e.row ? `, dòng ${e.row}` : ''}: {e.message}</li>)}
          </ul>
          {result.error_count > (result.errors?.length ?? 0) && <p className="mt-1">Chỉ hiện {result.errors?.length} lỗi đầu.</p>}
        </div>
      )}
      {result?.ok && result.summary && (
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <p className="font-bold">{saved ? 'Đã lưu:' : 'Xem trước, chưa lưu gì:'}</p>
          <p>{Object.entries(LABEL).map(([k, l]) => `${l}: ${result.summary![k] ?? 0}`).join(' · ')}</p>
        </div>
      )}
      <button type="button" onClick={save} disabled={working || saved || !result?.ok || unmapped.length > 0}
        className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
        {working ? 'Đang xử lý...' : 'Lưu BOM nháp'}
      </button>
    </section>
  );
}
