/**
 * @file ingredientDemandSheetExport.mjs
 * @description Xuất Bảng tính nhu cầu nguyên liệu (dạng phân rã từng món & thành phần: BỮA ĂN | TÊN MÓN | Mã nguyên liệu | THÀNH PHẦN CHÍNH | Định Lượng | Số suất ăn | số lượng)
 */
import * as XLSX from 'xlsx';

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

export function exportIngredientBreakdownXLSX({
  rows = [],
  orderDate = '',
  shiftLabel = 'ca sáng',
  fileName = '',
}) {
  const dateStr = formatViDate(orderDate) || '25/10/2026';
  const weekdayStr = getWeekdayVi(orderDate) || 'Thứ 4';

  const aoa = [
    [weekdayStr, dateStr, shiftLabel, '', '', '', ''],
    [
      'BỮA ĂN',
      'TÊN MÓN',
      'Mã nguyên liệu',
      'THÀNH PHẦN CHÍNH',
      'Định Lượng',
      'Số suất ăn',
      'số lượng',
    ],
  ];

  const firstDataRow = 3;
  rows.forEach((r, idx) => {
    const excelRow = firstDataRow + idx;
    const dose = Number(r.unitDose ?? r.dinh_luong ?? 0) || 0;
    const portions = Number(r.portionCount ?? r.so_suat ?? 0) || 0;
    const unit = String(r.unit || 'kg').trim().toLowerCase();
    const fallbackQty =
      unit === 'kg' ? Math.round(((dose * portions) / 1000) * 1e6) / 1e6 : Math.round(dose * portions * 1e6) / 1e6;
    const computedQty = r.totalQty !== undefined && r.totalQty !== null ? Number(r.totalQty) : fallbackQty;

    aoa.push([
      r.mealCode || r.ma_bua_an || '',
      r.dishName || r.ten_mon || '',
      r.ingredientCode || r.ma_nvl || '',
      r.ingredientName || r.ten_nvl || '',
      dose,
      portions,
      {
        f: unit === 'kg' ? `ROUND((E${excelRow}*F${excelRow})/1000,6)` : `ROUND(E${excelRow}*F${excelRow},6)`,
        v: computedQty,
      },
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [
    { wch: 13 },
    { wch: 28 },
    { wch: 15 },
    { wch: 28 },
    { wch: 12 },
    { wch: 13 },
    { wch: 13 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bang_tinh_nguyen_lieu');

  const outName =
    fileName ||
    `Bang_Tinh_Nguyen_Lieu_${String(orderDate || '2026-10-25').replace(/[^0-9-]/g, '')}.xlsx`;
  XLSX.writeFile(wb, outName);
  return outName;
}
