/**
 * @file weeklyMenuCostExport.mjs
 * @description Xuất bảng dự trù thực đơn & chi phí nguyên liệu 1 tuần theo cấu trúc BẢN DỰ KIẾN + bảng phân rã món/thành phần (xlsx-js-style)
 */
import XLSX from 'xlsx-js-style';

const BORDER_THIN = {
  top: { style: 'thin', color: { rgb: 'CBD5E1' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

const BORDER_HDR = {
  top: { style: 'medium', color: { rgb: '1E293B' } },
  bottom: { style: 'medium', color: { rgb: '1E293B' } },
  left: { style: 'thin', color: { rgb: '94A3B8' } },
  right: { style: 'thin', color: { rgb: '94A3B8' } },
};

const STYLES = {
  planBoxTitle: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  planHdr: {
    font: { name: 'Times New Roman', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'DBEAFE' } },
    border: BORDER_HDR,
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  },
  planCellText: {
    font: { name: 'Times New Roman', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center' },
  },
  planCellNum: {
    font: { name: 'Times New Roman', sz: 10, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0',
  },
  tableHdr: {
    font: { name: 'Times New Roman', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'DBEAFE' } },
    border: BORDER_HDR,
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  },
  mealCode: {
    font: { name: 'Times New Roman', sz: 10, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  dishRed: {
    font: { name: 'Times New Roman', sz: 10, bold: true, color: { rgb: 'C00000' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  textLeft: {
    font: { name: 'Times New Roman', sz: 10, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  textCenter: {
    font: { name: 'Times New Roman', sz: 10, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  numDose: {
    font: { name: 'Times New Roman', sz: 10, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
    numFmt: '#,##0.##',
  },
  numQty: {
    font: { name: 'Times New Roman', sz: 10, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.###',
  },
  numPrice: {
    font: { name: 'Times New Roman', sz: 10, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0',
  },
  numLineTotal: {
    font: { name: 'Times New Roman', sz: 10, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.##',
  },
  blankSpacer: {
    font: { name: 'Times New Roman', sz: 10, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
  },
};

const DEFAULT_DAY_GROUPS = [
  { sheetName: 'Thứ 2+6', label: 'Thứ 2 + Thứ 6' },
  { sheetName: 'Thứ 3+7', label: 'Thứ 3 + Thứ 7' },
  { sheetName: 'Thứ 4+CN', label: 'Thứ 4 + Chủ nhật' },
  { sheetName: 'Thứ 5', label: 'Thứ 5' },
];

const sanitizeSheetTitle = (rawTitle, fallback = 'Sheet') => {
  const cleaned = String(rawTitle || fallback)
    .replace(/[\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || fallback).slice(0, 31);
};

const buildDaySheet = (dayGroup, items = []) => {
  // Gom nhóm theo mã bữa ăn / ca ăn cho bảng BẢN DỰ KIẾN phía trên
  const mealSummaryMap = new Map();
  items.forEach((it) => {
    const mealCode = String(it.mealCode || it.ma_bua_an || 'BT10-06').trim();
    const portions = Number(it.portionCount ?? it.so_suat ?? 1) || 1;
    const dose = Number(it.unitDose ?? it.dinh_luong ?? 0) || 0;
    const unit = String(it.unit || 'kg').trim().toLowerCase();
    const qtyKg =
      it.qty !== undefined && it.qty !== null
        ? Number(it.qty)
        : unit === 'kg'
          ? (dose * portions) / 1000
          : dose * portions;
    const unitPrice = Number(it.unitPrice ?? it.don_gia ?? 0) || 0;
    const lineTotal =
      it.lineTotal !== undefined && it.lineTotal !== null
        ? Number(it.lineTotal)
        : qtyKg * unitPrice;

    if (!mealSummaryMap.has(mealCode)) {
      mealSummaryMap.set(mealCode, {
        mealCode,
        portions,
        rawCost: 0,
        adjCost: 0,
      });
    }
    const ms = mealSummaryMap.get(mealCode);
    ms.portions = Math.max(ms.portions, portions);
    ms.rawCost += lineTotal;
    ms.adjCost += lineTotal;
  });

  const summaryList = Array.from(mealSummaryMap.values());
  const aoa = [];

  // Hàng 0: Header của bảng BẢN DỰ KIẾN (cột B..E)
  aoa.push(['', 'BỮA ĂN', 'SỐ SUẤT ĂN (SUẤT)', 'TIỀN NHẬP VNĐ', '', '', '', '', '']);
  const planRowsCount = Math.max(3, summaryList.length);
  for (let i = 0; i < planRowsCount; i++) {
    const m = summaryList[i];
    const rowArr = ['', '', '', '', '', '', '', '', ''];
    if (i === 0) rowArr[0] = 'BẢN DỰ KIẾN';
    if (m) {
      rowArr[1] = m.mealCode;
      rowArr[2] = m.portions;
      rowArr[3] = Math.round(m.rawCost);
      rowArr[4] = Math.round(m.adjCost);
    }
    aoa.push(rowArr);
  }

  // Hàng trống tách bảng
  aoa.push(['', '', '', '', '', '', '', '', '']);

  // Hàng tiêu đề bảng chính (9 cột giống ảnh mẫu)
  const mainHeaders = [
    'BỮA ĂN',
    'TÊN MÓN',
    'Mã hàng',
    'THÀNH PHẦN CHÍNH',
    'định lượng',
    'số suất ăn',
    'số lượng',
    'Đơn giá (K)',
    'thành tiền',
  ];
  const mainHeaderRowIdx = aoa.length;
  aoa.push(mainHeaders);

  const firstDataRowIdx = mainHeaderRowIdx + 1;
  const seenMeals = new Set();

  items.forEach((it, idx) => {
    const excelRow = firstDataRowIdx + idx;
    const mealCode = String(it.mealCode || it.ma_bua_an || '').trim();
    const dishName = String(it.dishName || it.ten_mon || '').trim();
    const matCode = String(it.ingredientCode || it.ma_hàng || it.ma_nvl || '').trim();
    const matName = String(it.ingredientName || it.ten_nvl || '').trim();
    const dose = Number(it.unitDose ?? it.dinh_luong ?? 0) || 0;
    const portions = Number(it.portionCount ?? it.so_suat ?? 1) || 1;
    const unit = String(it.unit || 'kg').trim().toLowerCase();
    const qtyKg =
      it.qty !== undefined && it.qty !== null
        ? Number(it.qty)
        : unit === 'kg'
          ? Math.round(((dose * portions) / 1000) * 1e6) / 1e6
          : Math.round(dose * portions * 1e6) / 1e6;
    const unitPrice = Number(it.unitPrice ?? it.don_gia ?? 0) || 0;
    const lineTotal =
      it.lineTotal !== undefined && it.lineTotal !== null
        ? Number(it.lineTotal)
        : Math.round(qtyKg * unitPrice * 100) / 100;

    const isNewMeal = mealCode && !seenMeals.has(mealCode);
    if (mealCode) seenMeals.add(mealCode);

    aoa.push([
      mealCode,
      isNewMeal ? dishName : '',
      matCode,
      matName,
      dose,
      portions,
      {
        f: unit === 'kg' ? `ROUND((E${excelRow}*F${excelRow})/1000,6)` : `ROUND(E${excelRow}*F${excelRow},6)`,
        v: qtyKg,
      },
      unitPrice,
      {
        f: `ROUND(G${excelRow}*H${excelRow},2)`,
        v: lineTotal,
      },
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Áp dụng style cho phần BẢN DỰ KIẾN
  for (let c = 1; c <= 4; c++) {
    const hdrAddr = XLSX.utils.encode_cell({ r: 0, c });
    if (ws[hdrAddr]) ws[hdrAddr].s = STYLES.planHdr;
  }
  for (let r = 1; r <= planRowsCount; r++) {
    const aAddr = XLSX.utils.encode_cell({ r, c: 0 });
    if (ws[aAddr] && ws[aAddr].v) ws[aAddr].s = STYLES.planBoxTitle;

    const bAddr = XLSX.utils.encode_cell({ r, c: 1 });
    if (ws[bAddr]) ws[bAddr].s = STYLES.planCellText;

    const cAddr = XLSX.utils.encode_cell({ r, c: 2 });
    if (ws[cAddr]) ws[cAddr].s = STYLES.planCellNum;

    const dAddr = XLSX.utils.encode_cell({ r, c: 3 });
    if (ws[dAddr]) ws[dAddr].s = STYLES.planCellNum;

    const eAddr = XLSX.utils.encode_cell({ r, c: 4 });
    if (ws[eAddr]) ws[eAddr].s = STYLES.planCellNum;
  }

  // Style tiêu đề bảng chính
  for (let c = 0; c < 9; c++) {
    const addr = XLSX.utils.encode_cell({ r: mainHeaderRowIdx, c });
    if (ws[addr]) ws[addr].s = STYLES.tableHdr;
  }

  // Style các dòng dữ liệu
  for (let i = 0; i < items.length; i++) {
    const rIdx = firstDataRowIdx + i;
    const it = items[i];
    const hasDish = Boolean(String(it.dishName || it.ten_mon || '').trim());

    const styleRow = [
      { c: 0, s: STYLES.mealCode },
      { c: 1, s: hasDish ? STYLES.dishRed : STYLES.textLeft },
      { c: 2, s: STYLES.textLeft },
      { c: 3, s: STYLES.textLeft },
      { c: 4, s: STYLES.numDose },
      { c: 5, s: STYLES.numDose },
      { c: 6, s: STYLES.numQty },
      { c: 7, s: STYLES.numPrice },
      { c: 8, s: STYLES.numLineTotal },
    ];
    for (const sr of styleRow) {
      const ref = XLSX.utils.encode_cell({ r: rIdx, c: sr.c });
      if (ws[ref]) ws[ref].s = sr.s;
    }
  }

  ws['!cols'] = [
    { wch: 13 },
    { wch: 28 },
    { wch: 13 },
    { wch: 28 },
    { wch: 12 },
    { wch: 11 },
    { wch: 11 },
    { wch: 13 },
    { wch: 14 },
  ];

  return {
    ws,
    sheetName: sanitizeSheetTitle(dayGroup.sheetName || dayGroup.label, 'Thuc_don'),
    totalCost: Math.round(summaryList.reduce((acc, x) => acc + x.rawCost, 0)),
    totalPortions: summaryList.reduce((acc, x) => acc + x.portions, 0),
    rowCount: items.length,
  };
};

/**
 * Xuất workbook dự trù thực đơn & nguyên liệu 1 tuần theo cấu trúc bảng dự kiến + chi tiết món.
 * @param {Object} params
 * @param {Array} params.rows - danh sách dòng nguyên liệu theo món (có thể kèm `dayGroup` / `weekday`)
 * @param {Array} [params.dayGroups] - danh sách các ngày/nhóm ngày trong tuần
 * @param {string} [params.fileName]
 */
export function exportWeeklyMenuForecastXLSX({
  rows = [],
  dayGroups = DEFAULT_DAY_GROUPS,
  fileName = '',
}) {
  const list = Array.isArray(rows) ? rows : [];
  const groups = Array.isArray(dayGroups) && dayGroups.length > 0 ? dayGroups : DEFAULT_DAY_GROUPS;

  const wb = XLSX.utils.book_new();
  const overviewAoa = [
    ['CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH — DỰ TRÙ THỰC ĐƠN & NGUYÊN LIỆU 1 TUẦN', '', '', ''],
    ['Nhóm ngày / Thứ', 'Số dòng nguyên liệu', 'Tổng suất dự kiến', 'Tổng tiền dự kiến (VNĐ)'],
  ];

  groups.forEach((dg, idx) => {
    const keyNorm = String(dg.sheetName || dg.label || '').trim().toLowerCase();
    const matchedItems = list.filter((r) => {
      const rDay = String(r.dayGroup || r.weekday || r.day_of_week || '').trim().toLowerCase();
      if (!rDay) return idx === 0;
      return rDay === keyNorm || rDay.includes(keyNorm) || keyNorm.includes(rDay);
    });

    const built = buildDaySheet(dg, matchedItems.length > 0 ? matchedItems : (idx === 0 ? list : []));
    XLSX.utils.book_append_sheet(wb, built.ws, built.sheetName);

    overviewAoa.push([
      dg.label || dg.sheetName,
      built.rowCount,
      built.totalPortions,
      built.totalCost,
    ]);
  });

  const wsOverview = XLSX.utils.aoa_to_sheet(overviewAoa);
  for (let c = 0; c < 4; c++) {
    const r0 = XLSX.utils.encode_cell({ r: 0, c });
    if (wsOverview[r0]) wsOverview[r0].s = STYLES.planHdr;
    const r1 = XLSX.utils.encode_cell({ r: 1, c });
    if (wsOverview[r1]) wsOverview[r1].s = STYLES.tableHdr;
  }
  for (let i = 0; i < groups.length; i++) {
    const rIdx = 2 + i;
    const c0 = XLSX.utils.encode_cell({ r: rIdx, c: 0 });
    if (wsOverview[c0]) wsOverview[c0].s = STYLES.planCellText;
    for (let c = 1; c <= 3; c++) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c });
      if (wsOverview[addr]) wsOverview[addr].s = c === 3 ? STYLES.numLineTotal : STYLES.numQty;
    }
  }
  wsOverview['!cols'] = [
    { wch: 26 },
    { wch: 22 },
    { wch: 20 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsOverview, 'Tong_Hop_Tuan');

  const outFile = fileName || 'HNM_Du_Tru_Thuc_Don_1_Tuan.xlsx';
  XLSX.writeFile(wb, outFile);
  return outFile;
}
