import React, { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { computeWeeklyOrder, type BomItem, type IngInfo } from './weeklyOrder';
import { readDinhLuong, findMissingCodes, type ImportRow } from './weeklyMenuExcel';

const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const fmt = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 3 });

interface Props {
  days: string[]; // yyyy-mm-dd, 7 ngày của tuần đang xem
  weekMenus: any[];
  dishes: any[];
  versions: any[];
  boms: any[];
  ingredients: any[];
  onImported: () => void;
}

export default function WeeklyOrderPanel({ days, weekMenus, dishes, versions, boms, ingredients, onImported }: Props) {
  const { role } = useAuth();
  const canImport = ['ADMIN', 'QUẢN TRỊ VIÊN', 'CHEF'].includes(String(role).toUpperCase());
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ items: ImportRow[]; errors: string[]; missing: string[] } | null>(null);
  const [working, setWorking] = useState(false);

  const result = useMemo(() => {
    const bomByDish: Record<string, BomItem[]> = {};
    for (const v of versions) {
      if (v.status === 'APPROVED') bomByDish[v.dish_id] = boms.filter((b) => b.bom_version_id === v.id);
    }
    const ings: Record<string, IngInfo> = {};
    for (const i of ingredients) {
      ings[i.ingredient_id] = { name: i.item_name, unit: i.unit ?? '', price: Number(i.standard_price) || 0 };
    }
    return computeWeeklyOrder(weekMenus, days, bomByDish, ings);
  }, [weekMenus, days, versions, boms, ingredients]);

  const dishName = (id: string) => dishes.find((d) => (d.id || d.dish_id) === id)?.dish_name || id;
  const totalCost = result.rows.reduce((s, r) => s + r.cost, 0);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const { items, errors } = await readDinhLuong(await file.arrayBuffer());
      const known = new Set<string>(ingredients.map((i) => i.ingredient_id));
      setPreview({ items, errors, missing: findMissingCodes(items, known) });
    } catch {
      setPreview({ items: [], errors: ['Không đọc được file Excel'], missing: [] });
    }
  };

  const doImport = async () => {
    if (!preview || working || preview.errors.length || preview.missing.length) return;
    setWorking(true);
    try {
      const { data, error } = await supabase.rpc('fn_import_weekly_bom', { p_items: preview.items });
      if (error) throw error;
      toast.success(`Đã nhập: ${data.dishes_created} món mới, ${data.boms_created} bản nháp, ${data.unchanged} món không đổi. Duyệt ở mục Định mức (BOM).`);
      setPreview(null);
      onImported();
    } catch (err: any) {
      toast.error('Lỗi nhập định lượng: ' + (err?.message || 'Lỗi không xác định'));
    } finally {
      setWorking(false);
    }
  };

  const exportExcel = async () => {
    const XLSX = await import('xlsx');
    const head = ['Mã NVL', 'Tên Nguyên Vật Liệu', 'ĐVT', 'Đơn giá (+VAT)', ...days.map((d, i) => `${DAY_LABELS[i]} (${d.slice(8)}/${d.slice(5, 7)})`), 'Tổng cả tuần', 'Thành tiền dự kiến'];
    const body = result.rows.map((r) => [r.ingredient_id, r.name, r.unit, r.price, ...r.perDay, r.total, r.cost]);
    const ws = XLSX.utils.aoa_to_sheet([head, ...body, ['TỔNG CỘNG', '', '', '', ...days.map(() => ''), '', totalCost]]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Goi_Do_Tu_Dong');
    XLSX.writeFile(wb, `Goi_Do_Tuan_${days[0]}.xlsx`);
  };

  return (
    <div className="bg-white rounded-xl border shadow-sm p-4 space-y-3">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <h3 className="font-bold text-slate-800">Gọi đồ cả tuần (Bệnh lý)</h3>
        <div className="flex gap-2">
          {canImport && (
            <>
              <input ref={fileRef} type="file" accept=".xlsx" className="hidden" aria-label="Chọn file Excel định lượng" onChange={onPick} />
              <button onClick={() => fileRef.current?.click()} className="max-md:min-h-11 px-3 py-1.5 border rounded-lg text-sm font-bold">
                Nhập định lượng từ Excel
              </button>
            </>
          )}
          <button onClick={exportExcel} disabled={!result.rows.length} className="max-md:min-h-11 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm font-bold disabled:opacity-40">
            Xuất Excel
          </button>
        </div>
      </div>

      {preview && (
        <div className="border rounded-lg p-3 text-sm space-y-2 bg-slate-50">
          <p>{new Set(preview.items.map((i) => i.dish_name.toLowerCase())).size} món, {preview.items.length} dòng định lượng.</p>
          {preview.errors.slice(0, 10).map((e) => <p key={e} className="text-red-600">{e}</p>)}
          {preview.errors.length > 10 && <p className="text-red-600">…và {preview.errors.length - 10} lỗi khác</p>}
          {preview.missing.length > 0 && <p className="text-red-600">Mã chưa có trong hệ thống: {preview.missing.join(', ')}</p>}
          <div className="flex gap-2">
            <button onClick={doImport} disabled={working || preview.errors.length > 0 || preview.missing.length > 0 || !preview.items.length}
              className="max-md:min-h-11 px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold disabled:opacity-40">
              {working ? 'Đang nhập…' : 'Nhập (tạo bản nháp)'}
            </button>
            <button onClick={() => setPreview(null)} className="max-md:min-h-11 px-3 py-1.5 border rounded-lg">Hủy</button>
          </div>
        </div>
      )}

      {result.noServings > 0 && <p className="text-sm text-amber-700">{result.noServings} ô món chưa nhập suất, chưa được tính.</p>}
      {result.noBom.length > 0 && (
        <p className="text-sm text-amber-700">Chưa có định mức đã duyệt: {result.noBom.map(dishName).join(', ')}</p>
      )}
      {result.unknownIngredients.length > 0 && (
        <p className="text-sm text-amber-700">Định mức có mã nguyên liệu không tìm thấy: {result.unknownIngredients.join(', ')}</p>
      )}

      {result.rows.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">Chưa có dữ liệu để gọi đồ: cần món có số suất trong lưới và định mức đã duyệt.</p>
      ) : (
        <div className="overflow-auto">
          <table className="w-full text-xs border-collapse min-w-[900px]">
            <thead className="bg-slate-100">
              <tr>
                <th className="border p-1 text-left">Nguyên vật liệu</th>
                <th className="border p-1">ĐVT</th>
                {days.map((d, i) => <th key={d} className="border p-1">{DAY_LABELS[i]}</th>)}
                <th className="border p-1">Tổng tuần</th>
                <th className="border p-1">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((r) => (
                <tr key={r.ingredient_id}>
                  <td className="border p-1">{r.name}</td>
                  <td className="border p-1 text-center">{r.unit}</td>
                  {r.perDay.map((q, i) => <td key={i} className="border p-1 text-right">{q ? fmt(q) : ''}</td>)}
                  <td className="border p-1 text-right font-bold">{fmt(r.total)}</td>
                  <td className="border p-1 text-right">{fmt(Math.round(r.cost))}</td>
                </tr>
              ))}
              <tr className="font-bold bg-slate-50">
                <td className="border p-1" colSpan={2 + days.length + 1}>TỔNG CỘNG</td>
                <td className="border p-1 text-right">{fmt(Math.round(totalCost))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
