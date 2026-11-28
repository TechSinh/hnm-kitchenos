/**
 * @file kitchenosGovernance.mjs
 * @description Bộ quy tắc kiểm soát, đối soát chênh lệch, cảnh báo đặt hàng/mã lô & chuẩn hóa in ấn cho HNM KitchenOS
 */

export function normalizeAuditKey(str = '') {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

/**
 * 1. Đối soát chênh lệch đa tầng:
 * - Tổng suất báo ăn / y lệnh trong ngày
 * - Biến động tăng (+), giảm (-)
 * - Thực tế đã bàn giao (DELIVERED) & còn chờ giao
 * - Thức ăn thừa / hao hụt ghi nhận
 */
export function buildReconciliationAudit({
  orders = [],
  adjustments = [],
  leftovers = [],
  orderDate = '',
}) {
  const dayOrders = (Array.isArray(orders) ? orders : []).filter(
    (o) => !orderDate || o.order_date === orderDate
  );
  const activeOrders = dayOrders.filter(
    (o) => o.status !== 'CANCELLED' && (Number(o.quantity) || 0) > 0
  );

  const currentOrderMeals = activeOrders.reduce((s, o) => s + (Number(o.quantity) || 0), 0);
  const deliveredMeals = activeOrders
    .filter((o) => o.status === 'DELIVERED')
    .reduce((s, o) => s + (Number(o.quantity) || 0), 0);
  const pendingDeliveryMeals = Math.max(0, currentOrderMeals - deliveredMeals);

  const dayAdj = (Array.isArray(adjustments) ? adjustments : []).filter(
    (a) => !orderDate || a.adjustment_date === orderDate
  );

  let plusMeals = 0;
  let minusMeals = 0;
  for (const a of dayAdj) {
    const q = Number(a.quantity) || 0;
    const reasonStr = String(a.reason || '');
    // Tránh cộng đúp dòng phiếu thêm PDF đã chèn trực tiếp vào hnm_therapeutic_orders
    if (q > 0 && reasonStr.includes('[ĐÃ ĐỒNG BỘ Y LỆNH]')) continue;
    if (q > 0) plusMeals += q;
    if (q < 0) minusMeals += Math.abs(q);
  }

  const netAdjustment = plusMeals - minusMeals;
  const baselineBeforeNet = Math.max(0, currentOrderMeals - netAdjustment);

  const dayLeftovers = (Array.isArray(leftovers) ? leftovers : []).filter((l) => {
    const dt = l.report_date || l.order_date || l.date || '';
    return !orderDate || !dt || String(dt).startsWith(String(orderDate));
  });
  const totalLeftoverQty = dayLeftovers.reduce((s, l) => {
    const val = Number(l.leftover_qty ?? l.waste_qty ?? l.quantity ?? 0);
    return s + (Number.isFinite(val) ? val : 0);
  }, 0);

  const hasVarianceAlert = pendingDeliveryMeals > 0 && currentOrderMeals > 0 && deliveredMeals > 0;

  return {
    baselineBeforeNet,
    plusMeals,
    minusMeals,
    netAdjustment,
    currentOrderMeals,
    deliveredMeals,
    pendingDeliveryMeals,
    totalLeftoverQty,
    hasVarianceAlert,
  };
}

/**
 * 2. Kiểm tra chất lượng dữ liệu đặt hàng / nguyên liệu trước khi xuất PO:
 * - Thiếu nhà cung cấp
 * - Thiếu đơn giá chuẩn (<= 0)
 * - Mã tạm / mã chưa chuẩn hóa
 */
export function auditPurchaseMaterials(materials = []) {
  const list = Array.isArray(materials) ? materials : [];
  const missingSupplier = [];
  const missingPrice = [];
  const nonStandardCode = [];

  for (const m of list) {
    const code = String(m.ingredient_id || m.material_code || m.code || '').trim();
    const name = String(m.item_name || m.material_name || m.name || '').trim();
    const sup = String(m.supplier_name || m.category_small || m.supplier || '').trim();
    const price = Number(m.standard_price ?? m.unit_price ?? 0) || 0;
    const label = `${code || 'NO-CODE'} — ${name || 'Không tên'}`;

    if (!sup || sup.toLowerCase() === 'chung' || sup.toLowerCase() === 'nan') {
      missingSupplier.push(label);
    }
    if (price <= 0) {
      missingPrice.push(label);
    }
    if (!code || /^NL\d+/i.test(code) || code.includes(' ')) {
      nonStandardCode.push(label);
    }
  }

  return {
    totalItems: list.length,
    missingSupplier,
    missingPrice,
    nonStandardCode,
    totalWarnings: missingSupplier.length + missingPrice.length + nonStandardCode.length,
  };
}

/**
 * 3. Sinh mã lô gợi ý chuẩn cho truy xuất 3 bước (Lô NVL -> Mẻ nấu -> Bệnh nhân)
 */
export function buildSuggestedBatchCode(ingredientCode, orderDateIso = '', sessionCode = '') {
  const cleanCode = String(ingredientCode || 'NVL')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9._-]/g, '');
  const compactDate = String(orderDateIso || new Date().toISOString().split('T')[0]).replace(/-/g, '');
  const hourMap = {
    SESSION_01: '06H',
    SESSION_02: '09H',
    SESSION_03: '11H',
    SESSION_04: '15H',
    SESSION_05: '17H',
    SESSION_06: '21H',
  };
  const slotTag = hourMap[String(sessionCode || '').toUpperCase()] || 'CA1';
  return `${cleanCode}-${compactDate}-${slotTag}-01`;
}

/**
 * 4. Khởi tạo HTML in tem 75x50mm chuẩn xác (không tràn trang / không phình thành hàng trăm trang trống)
 */
export function buildStrictLabelPrintHtml({ title = 'In tem suất ăn', cardsHtml = '' }) {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: 75mm 50mm; margin: 0; }
    * { box-sizing: border-box; }
    html, body {
      width: 75mm;
      margin: 0;
      padding: 0;
      font-family: 'Times New Roman', Times, serif;
      font-size: 10.5px;
      line-height: 1.25;
      color: #000;
    }
    .label-card {
      width: 75mm;
      height: 50mm;
      padding: 2.2mm 3mm;
      page-break-after: always;
      break-after: page;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .label-card:last-child {
      page-break-after: auto;
      break-after: auto;
    }
  </style>
</head>
<body>${cardsHtml}</body>
</html>`;
}
