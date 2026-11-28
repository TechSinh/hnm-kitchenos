/**
 * @file ingredientDemandSheetExport.mjs
 * @description Xuất Bảng tính nhu cầu nguyên liệu chuẩn HNM (xlsx-js-style, Times New Roman, bảng sạch không gộp ô dọc, có công thức tính tự động)
 */
import XLSX from 'xlsx-js-style';

const formatViDate = (isoDate) => {
  if (!isoDate) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate).trim());
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const getWeekdayVi = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const labels = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return labels[d.getDay()] || '';
};

const THIN_BORDER = {
  top: { style: 'thin', color: { rgb: 'CBD5E1' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

const TOTAL_BORDER = {
  top: { style: 'medium', color: { rgb: '1E293B' } },
  bottom: { style: 'double', color: { rgb: '1E293B' } },
  left: { style: 'thin', color: { rgb: '94A3B8' } },
  right: { style: 'thin', color: { rgb: '94A3B8' } },
};

const STYLES = {
  metaText: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'F1F5F9' } },
    alignment: { horizontal: 'left', vertical: 'center' },
  },
  header: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '1E3A5F' } },
    border: THIN_BORDER,
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  },
  mealCode: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'F8FAFC' } },
    border: THIN_BORDER,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  dishFirst: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '991B1B' } },
    fill: { fgColor: { rgb: 'FFFBEB' } },
    border: THIN_BORDER,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  textLeft: {
    font: { name: 'Times New Roman', sz: 12, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: THIN_BORDER,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  textCenter: {
    font: { name: 'Times New Roman', sz: 12, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: THIN_BORDER,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  numRight: {
    font: { name: 'Times New Roman', sz: 12, bold: false, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: THIN_BORDER,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.###',
  },
  qtyBoldRight: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '1E3A8A' } },
    fill: { fgColor: { rgb: 'F8FAFC' } },
    border: THIN_BORDER,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.000',
  },
  totalLabel: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'E2E8F0' } },
    border: TOTAL_BORDER,
    alignment: { horizontal: 'left', vertical: 'center' },
  },
  totalNum: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'E2E8F0' } },
    border: TOTAL_BORDER,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.000',
  },
};

export function exportIngredientBreakdownXLSX({
  rows = [],
  orderDate = '',
  shiftLabel = 'tất cả các ca',
  fileName = '',
}) {
  const dateStr = formatViDate(orderDate) || '25/11/2026';
  const weekdayStr = getWeekdayVi(orderDate) || 'Thứ 4';

  const headers = [
    'BỮA ĂN',
    'TÊN MÓN',
    'Mã nguyên liệu',
    'THÀNH PHẦN CHÍNH',
    'Định Lượng',
    'Số suất ăn',
    'số lượng',
  ];

  const aoa = [
    [weekdayStr, dateStr, shiftLabel, 'HNM KitchenOS — BVBM CS2', '', '', ''],
    headers,
  ];

  const firstDataRow = 3;
  const matSummaryMap = new Map();

  rows.forEach((r, idx) => {
    const excelRow = firstDataRow + idx;
    const mealCode = String(r.mealCode || r.ma_bua_an || '').trim();
    const dishName = String(r.dishName || r.ten_mon || '').trim();
    const matCode = String(r.ingredientCode || r.ma_nvl || '').trim();
    const matName = String(r.ingredientName || r.ten_nvl || '').trim();
    const dose = Number(r.unitDose ?? r.dinh_luong ?? 0) || 0;
    const portions = Number(r.portionCount ?? r.so_suat ?? 0) || 0;
    const unit = String(r.unit || 'kg').trim();
    const isKg = unit.toLowerCase() === 'kg';

    const fallbackQty = isKg
      ? Math.round(((dose * portions) / 1000) * 1e6) / 1e6
      : Math.round(dose * portions * 1e6) / 1e6;
    const computedQty = r.totalQty !== undefined && r.totalQty !== null ? Number(r.totalQty) : fallbackQty;

    aoa.push([
      mealCode,
      dishName,
      matCode,
      matName,
      dose,
      portions,
      {
        f: isKg ? `ROUND((E${excelRow}*F${excelRow})/1000,6)` : `ROUND(E${excelRow}*F${excelRow},6)`,
        v: computedQty,
      },
    ]);

    const sKey = `${matCode || matName}__${unit}`;
    if (!matSummaryMap.has(sKey)) {
      matSummaryMap.set(sKey, {
        matCode,
        matName,
        unit,
        lineCount: 0,
        totalQty: 0,
      });
    }
    const agg = matSummaryMap.get(sKey);
    agg.lineCount += 1;
    agg.totalQty = Math.round((agg.totalQty + computedQty) * 1e6) / 1e6;
  });

  const lastDataRow = firstDataRow + rows.length - 1;
  const totalRow = lastDataRow + 1;

  if (rows.length > 0) {
    aoa.push([
      'TỔNG',
      `${rows.length} dòng thành phần`,
      '',
      '',
      '',
      { f: `SUM(F${firstDataRow}:F${lastDataRow})`, v: rows.reduce((s, x) => s + (Number(x.portionCount ?? x.so_suat ?? 0) || 0), 0) },
      { f: `SUM(G${firstDataRow}:G${lastDataRow})`, v: rows.reduce((s, x) => s + (Number(x.totalQty) || 0), 0) },
    ]);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  // Style row 1 & row 2
  for (let c = 0; c < 7; c++) {
    const addr1 = XLSX.utils.encode_cell({ r: 0, c });
    if (ws[addr1]) ws[addr1].s = STYLES.metaText;

    const addr2 = XLSX.utils.encode_cell({ r: 1, c });
    if (ws[addr2]) ws[addr2].s = STYLES.header;
  }

  // Style data rows
  for (let i = 0; i < rows.length; i++) {
    const rIdx = firstDataRow - 1 + i;
    const rowItem = rows[i];
    const hasDish = Boolean(String(rowItem.dishName || rowItem.ten_mon || '').trim());

    const cellMap = [
      { c: 0, s: STYLES.mealCode },
      { c: 1, s: hasDish ? STYLES.dishFirst : STYLES.textLeft },
      { c: 2, s: STYLES.textCenter },
      { c: 3, s: STYLES.textLeft },
      { c: 4, s: STYLES.numRight },
      { c: 5, s: STYLES.numRight },
      { c: 6, s: STYLES.qtyBoldRight },
    ];
    for (const cm of cellMap) {
      const ref = XLSX.utils.encode_cell({ r: rIdx, c: cm.c });
      if (ws[ref]) ws[ref].s = cm.s;
    }
  }

  // Style total row
  if (rows.length > 0) {
    const tIdx = totalRow - 1;
    for (let c = 0; c < 7; c++) {
      const ref = XLSX.utils.encode_cell({ r: tIdx, c });
      if (ws[ref]) {
        ws[ref].s = c >= 5 ? STYLES.totalNum : STYLES.totalLabel;
      }
    }
  }

  ws['!cols'] = [
    { wch: 14 },
    { wch: 32 },
    { wch: 18 },
    { wch: 32 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
  ];

  // Sheet 2: Tổng hợp theo nguyên liệu (chuẩn HNM)
  const sortedMat = Array.from(matSummaryMap.values()).sort((a, b) => b.totalQty - a.totalQty);
  const sumAoa = [
    ['CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH — TỔNG HỢP NGUYÊN LIỆU', '', '', '', ''],
    ['STT', 'Mã nguyên liệu', 'Tên thành phần / nguyên liệu', 'Số dòng món', 'Tổng khối lượng / SL'],
  ];

  const sFirst = 3;
  sortedMat.forEach((m, i) => {
    sumAoa.push([i + 1, m.matCode, m.matName, m.lineCount, m.totalQty]);
  });
  const sLast = sFirst + sortedMat.length - 1;
  const sTot = sLast + 1;
  if (sortedMat.length > 0) {
    sumAoa.push([
      '',
      'TỔNG CỘNG',
      `${sortedMat.length} mã nguyên liệu`,
      { f: `SUM(D${sFirst}:D${sLast})`, v: sortedMat.reduce((acc, x) => acc + x.lineCount, 0) },
      { f: `SUM(E${sFirst}:E${sLast})`, v: sortedMat.reduce((acc, x) => acc + x.totalQty, 0) },
    ]);
  }

  const wsSum = XLSX.utils.aoa_to_sheet(sumAoa);
  for (let c = 0; c < 5; c++) {
    const ref0 = XLSX.utils.encode_cell({ r: 0, c });
    if (wsSum[ref0]) wsSum[ref0].s = STYLES.metaText;
    const ref1 = XLSX.utils.encode_cell({ r: 1, c });
    if (wsSum[ref1]) wsSum[ref1].s = STYLES.header;
  }
  for (let i = 0; i < sortedMat.length; i++) {
    const rIdx = sFirst - 1 + i;
    const refs = [
      { c: 0, s: STYLES.textCenter },
      { c: 1, s: STYLES.mealCode },
      { c: 2, s: STYLES.textLeft },
      { c: 3, s: STYLES.numRight },
      { c: 4, s: STYLES.qtyBoldRight },
    ];
    for (const item of refs) {
      const addr = XLSX.utils.encode_cell({ r: rIdx, c: item.c });
      if (wsSum[addr]) wsSum[addr].s = item.s;
    }
  }
  if (sortedMat.length > 0) {
    const tIdx = sTot - 1;
    for (let c = 0; c < 5; c++) {
      const addr = XLSX.utils.encode_cell({ r: tIdx, c });
      if (wsSum[addr]) wsSum[addr].s = c >= 3 ? STYLES.totalNum : STYLES.totalLabel;
    }
  }
  wsSum['!cols'] = [
    { wch: 8 },
    { wch: 20 },
    { wch: 36 },
    { wch: 15 },
    { wch: 22 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bang_tinh_nguyen_lieu');
  XLSX.utils.book_append_sheet(wb, wsSum, 'Tong_hop_nguyen_lieu');

  const outName =
    fileName ||
    `Bang_Tinh_Nguyen_Lieu_${String(orderDate || '2026-11-25').replace(/[^0-9-]/g, '')}.xlsx`;
  XLSX.writeFile(wb, outName);
  return outName;
}
