// Tổng hợp số suất bệnh lý (T-0208) từ các dòng view v_ward_meal_totals của MỘT ngày. Hàm thuần, không gọi DB.
export function summarizeWardMealCounts(rows) {
  const byDiet = new Map(), bySession = new Map();
  let total = 0, afterCutoff = 0;
  for (const r of rows ?? []) {
    const q = Number(r.qty) || 0, a = Number(r.qty_after_cutoff) || 0;
    total += q; afterCutoff += a;
    const d = byDiet.get(r.diet_code) ?? { diet_code: r.diet_code, qty: 0, afterCutoff: 0 };
    d.qty += q; d.afterCutoff += a; byDiet.set(r.diet_code, d);
    const s = bySession.get(r.meal_session) ?? { meal_session: r.meal_session, qty: 0, afterCutoff: 0 };
    s.qty += q; s.afterCutoff += a; bySession.set(r.meal_session, s);
  }
  const sorted = (m, key) => [...m.values()].filter((x) => x.qty !== 0 || x.afterCutoff !== 0).sort((x, y) => String(x[key]).localeCompare(String(y[key])));
  return { total, afterCutoff, byDiet: sorted(byDiet, 'diet_code'), bySession: sorted(bySession, 'meal_session') };
}

// Văn bản gửi bếp/Zalo: tổng theo khung giờ rồi theo mã; dòng "sau chốt" chỉ hiện khi có thay đổi.
export function formatKitchenSummary(date, rows, sessionLabel = {}) {
  const s = summarizeWardMealCounts(rows);
  const mark = (a) => (a ? ` (sau chốt ${a > 0 ? '+' : ''}${a})` : '');
  return [
    `SỐ SUẤT BỆNH LÝ ngày ${date}: ${s.total}${mark(s.afterCutoff)}`,
    ...s.bySession.map((x) => `- ${sessionLabel[x.meal_session] ?? x.meal_session}: ${x.qty}${mark(x.afterCutoff)}`),
    'Theo mã: ' + (s.byDiet.map((d) => `${d.diet_code} ${d.qty}${mark(d.afterCutoff)}`).join(', ') || 'chưa có'),
  ].join('\n');
}
