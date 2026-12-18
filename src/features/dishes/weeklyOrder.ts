// Tính bảng gọi đồ cả tuần: suất của món trong ngày × định lượng, theo công thức sheet Goi_Do_Tu_Dong.
export const normName = (s: unknown) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
export const isKg = (u: unknown) => String(u ?? '').trim().toLowerCase() === 'kg';
// Định lượng BOM tính gam: kho tính kg chia 1000, kho tính g giữ nguyên (gia vị sau T-0187).
export const qtyDiv = (u: unknown) => (isKg(u) ? 1000 : 1);
// BOM lưu khối lượng theo gam như BOM nhập Excel: nguyên liệu kho tính kg -> nhập gam, lưu unit 'g'; đơn vị khác giữ nguyên.
export const bomUnit = (stockUnit: string) => (isKg(stockUnit) ? 'g' : stockUnit);

export interface WeeklyMenu { menu_date: string; dish_id: string; servings?: number | null }
export interface BomItem { ingredient_id: string; quantity_per_serving: number }
export interface IngInfo { name: string; unit: string; price: number }
export interface OrderRow { ingredient_id: string; name: string; unit: string; price: number; perDay: number[]; total: number; cost: number }

export function computeWeeklyOrder(
  menus: WeeklyMenu[],
  days: string[],
  bomByDish: Record<string, BomItem[]>,
  ings: Record<string, IngInfo>
) {
  const rows = new Map<string, OrderRow>();
  const noBom = new Set<string>();
  const unknownIngredients = new Set<string>();
  let noServings = 0;

  for (const m of menus) {
    const d = days.indexOf(m.menu_date);
    if (d < 0) continue;
    const servings = Number(m.servings);
    if (!(servings > 0)) { noServings++; continue; }
    const items = bomByDish[m.dish_id];
    if (!items?.length) { noBom.add(m.dish_id); continue; }
    for (const it of items) {
      const ing = ings[it.ingredient_id];
      if (!ing) { unknownIngredients.add(it.ingredient_id); continue; }
      const row = rows.get(it.ingredient_id) ?? { ingredient_id: it.ingredient_id, ...ing, perDay: days.map(() => 0), total: 0, cost: 0 };
      row.perDay[d] += (servings * Number(it.quantity_per_serving)) / qtyDiv(ing.unit);
      rows.set(it.ingredient_id, row);
    }
  }
  const list = [...rows.values()].map((r) => {
    const total = r.perDay.reduce((a, b) => a + b, 0);
    return { ...r, total, cost: total * r.price };
  });
  list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  return { rows: list, noBom: [...noBom], noServings, unknownIngredients: [...unknownIngredients] };
}
