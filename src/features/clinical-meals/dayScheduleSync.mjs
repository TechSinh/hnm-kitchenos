/**
 * @file dayScheduleSync.mjs
 * @description Đồng bộ thực đơn & định mức theo ngày áp dụng (Thứ 2 - Chủ nhật) cho HNM KitchenOS
 */

const VI_WEEKDAYS = [
  'Chủ nhật',
  'Thứ 2',
  'Thứ 3',
  'Thứ 4',
  'Thứ 5',
  'Thứ 6',
  'Thứ 7',
];

export function resolveVietnameseWeekday(isoDate) {
  if (!isoDate) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate).trim());
  const d = m
    ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    : new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return VI_WEEKDAYS[d.getDay()] || '';
}

export function normalizeAuditText(val) {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Đối chiếu dữ liệu dự trù / phân rã món (`dish_breakdown`) theo ngày chế biến (`orderDate`)
 * và phát hiện sớm các điểm cần rà soát:
 * - Món có số thành phần ít (ví dụ BT01-06 chỉ có 2-3 dòng thay vì đủ thành phần món chính/nước dùng/rau gia vị)
 * - Tên món lệch so với thực đơn tuần theo thứ trong tuần (nếu có truyền `weeklyScheduleRows`)
 * - Mã nguyên liệu đang ở dạng mã tạm / mã nhóm `NL_...` hoặc chưa có NCC
 */
export function buildDailyMenuSyncAudit({
  orderDate = '',
  breakdownRows = [],
  summaryRows = [],
  weeklyScheduleRows = [],
}) {
  const weekdayLabel = resolveVietnameseWeekday(orderDate);
  const rows = Array.isArray(breakdownRows) ? breakdownRows : [];

  const byMeal = new Map();
  const placeholderCodes = new Set();

  for (const r of rows) {
    const mealCode = String(r.diet_code || r.hospital_diet_code || r.meal_code || '').trim().toUpperCase();
    const dishName = String(r.dish_name || r.meal_name || r.diet_name || mealCode).trim();
    const matCode = String(r.material_code || r.ingredient_id || '').trim();
    const matName = String(r.material_name || r.item_name || '').trim();

    if (/^NL[_-]/i.test(matCode) || matCode.toUpperCase().startsWith('NL_')) {
      placeholderCodes.add(matCode);
    }

    if (!mealCode) continue;
    if (!byMeal.has(mealCode)) {
      byMeal.set(mealCode, {
        mealCode,
        dishName,
        ingredientCount: 0,
        ingredients: [],
      });
    }
    const entry = byMeal.get(mealCode);
    if (!entry.dishName && dishName) entry.dishName = dishName;
    entry.ingredientCount += 1;
    if (matName) entry.ingredients.push(matName);
  }

  // Đối chiếu theo thứ trong tuần nếu có danh sách thực đơn tuần
  const scheduleByDayAndCode = new Map();
  if (Array.isArray(weeklyScheduleRows) && weekdayLabel) {
    const targetDayNorm = normalizeAuditText(weekdayLabel);
    for (const w of weeklyScheduleRows) {
      const wDayNorm = normalizeAuditText(w.day_of_week || w.weekday || '');
      const wCode = String(w.diet_code || '').trim().toUpperCase();
      if (wDayNorm === targetDayNorm && wCode) {
        scheduleByDayAndCode.set(wCode, String(w.dish_name || '').trim());
      }
    }
  }

  const thinMeals = [];
  const scheduleMismatches = [];

  for (const [code, info] of byMeal.entries()) {
    // Cảnh báo món chính phổ biến (BT01, DD01, GM01, TM01, TN01) có ít hơn 4 dòng nguyên liệu
    const isMainDish = /^(BT01|DD01|GM01|TM01|TN01)-/i.test(code);
    if (isMainDish && info.ingredientCount < 4) {
      thinMeals.push({
        mealCode: code,
        dishName: info.dishName || code,
        ingredientCount: info.ingredientCount,
      });
    }

    if (scheduleByDayAndCode.has(code)) {
      const expectedDish = scheduleByDayAndCode.get(code);
      const aNorm = normalizeAuditText(info.dishName);
      const bNorm = normalizeAuditText(expectedDish);
      if (aNorm && bNorm && aNorm !== bNorm && !aNorm.includes(bNorm) && !bNorm.includes(aNorm)) {
        scheduleMismatches.push({
          mealCode: code,
          actualDish: info.dishName,
          expectedDish,
        });
      }
    }
  }

  // Kiểm tra thêm trong summaryRows nếu dish_breakdown trống
  if (rows.length === 0 && Array.isArray(summaryRows)) {
    for (const s of summaryRows) {
      const mc = String(s.material_code || '').trim();
      if (mc.toUpperCase().startsWith('NL_')) placeholderCodes.add(mc);
    }
  }

  const isSynced =
    rows.length > 0 &&
    thinMeals.length === 0 &&
    scheduleMismatches.length === 0;

  return {
    orderDate,
    weekdayLabel,
    totalMeals: byMeal.size,
    totalBreakdownRows: rows.length,
    thinMeals,
    scheduleMismatches,
    placeholderCodes: Array.from(placeholderCodes),
    isSynced,
  };
}
