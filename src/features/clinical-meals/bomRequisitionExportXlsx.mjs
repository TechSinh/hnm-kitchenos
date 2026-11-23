import XLSX from 'xlsx-js-style';

const getVietnameseWeekdayShort = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const map = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  return map[d.getDay()] || '';
};

const formatDateDdMmYyyy = (isoDate) => {
  if (!isoDate) return '';
  const parts = String(isoDate).split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const round3 = (num) => Math.round((Number(num) || 0) * 1000) / 1000;

const BORDER_THIN = {
  top: { style: 'thin', color: { rgb: 'CBD5E1' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

const BORDER_GROUP_TOP = {
  top: { style: 'medium', color: { rgb: '64748B' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

const BORDER_TOTAL = {
  top: { style: 'medium', color: { rgb: '1E293B' } },
  bottom: { style: 'double', color: { rgb: '1E293B' } },
  left: { style: 'thin', color: { rgb: '94A3B8' } },
  right: { style: 'thin', color: { rgb: '94A3B8' } },
};

const STYLES = {
  companyBanner: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '1E293B' } },
    fill: { fgColor: { rgb: 'F8FAFC' } },
    alignment: { horizontal: 'left', vertical: 'center' },
  },
  titleBanner: {
    font: { name: 'Times New Roman', sz: 14, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'F1F5F9' } },
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  subMeta: {
    font: { name: 'Times New Roman', sz: 11, italic: true, color: { rgb: '475569' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'right', vertical: 'center' },
  },
  badgeBlue: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '1E3A8A' } },
    fill: { fgColor: { rgb: 'EFF6FF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  badgeGreen: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '1E293B' } },
    fill: { fgColor: { rgb: 'F1F5F9' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  tableHeader: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '1E3A5F' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  },
  cellCode: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'F8FAFC' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  cellDishFirst: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '1E293B' } },
    fill: { fgColor: { rgb: 'F8FAFC' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  cellDishSub: {
    font: { name: 'Times New Roman', sz: 11, color: { rgb: '475569' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  cellMatCode: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '334155' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  cellText: {
    font: { name: 'Times New Roman', sz: 11, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  cellCenter: {
    font: { name: 'Times New Roman', sz: 11, color: { rgb: '334155' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  cellNumber: {
    font: { name: 'Times New Roman', sz: 11, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.###',
  },
  cellPortionFirst: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '1E3A8A' } },
    fill: { fgColor: { rgb: 'EFF6FF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
    numFmt: '#,##0',
  },
  cellPortionBlank: {
    font: { name: 'Times New Roman', sz: 11, color: { rgb: '94A3B8' } },
    fill: { fgColor: { rgb: 'FFFFFF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
    numFmt: '#,##0',
  },
  cellQtyResult: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'F8FAFC' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.000',
  },
  totalRowLabel: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'E2E8F0' } },
    border: BORDER_TOTAL,
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  },
  totalRowPortion: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '1E3A8A' } },
    fill: { fgColor: { rgb: 'DBEAFE' } },
    border: BORDER_TOTAL,
    alignment: { horizontal: 'center', vertical: 'center' },
    numFmt: '#,##0',
  },
  totalRowNumber: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'E2E8F0' } },
    border: BORDER_TOTAL,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.000',
  },
  reconcileLabel: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '1E293B' } },
    fill: { fgColor: { rgb: 'F8FAFC' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  },
  reconcilePortion: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '1E3A8A' } },
    fill: { fgColor: { rgb: 'EFF6FF' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center' },
    numFmt: '#,##0',
  },
  reconcileNote: {
    font: { name: 'Times New Roman', sz: 10, italic: true, color: { rgb: '475569' } },
    fill: { fgColor: { rgb: 'F8FAFC' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  warnBanner: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '7C2D12' } },
    fill: { fgColor: { rgb: 'FFF7ED' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
  },
  signTitle: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '0F172A' } },
    alignment: { horizontal: 'center', vertical: 'center' },
  },
  signSub: {
    font: { name: 'Times New Roman', sz: 10, italic: true, color: { rgb: '475569' } },
    alignment: { horizontal: 'center', vertical: 'center' },
  },
};

const withGroupTopBorder = (styleObj) => ({
  ...styleObj,
  border: BORDER_GROUP_TOP,
});

const applyStyleToRange = (ws, startRow, startCol, endRow, endCol, styleObj) => {
  for (let r = startRow; r <= endRow; r += 1) {
    for (let c = startCol; c <= endCol; c += 1) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (!ws[addr]) ws[addr] = { t: 's', v: '' };
      ws[addr].s = styleObj;
    }
  }
};

const resolveDishName = (row) => {
  const direct = String(row?.dish_name || '').trim();
  if (direct) return direct;
  const fallback = String(row?.diet_name || row?.meal_name || '').trim();
  return fallback || 'Chưa đặt tên món';
};

const dedupeBreakdownRows = (rows = []) => {
  const seen = new Set();
  const out = [];
  for (const r of rows) {
    const dietCode = String(r.diet_code || '').trim();
    const dishName = resolveDishName(r);
    const matCode = String(r.material_code || '').trim();
    const key = [
      dietCode.toUpperCase(),
      dishName.toUpperCase(),
      matCode.toUpperCase(),
    ].join('__');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      ...r,
      diet_code: dietCode,
      dish_name: dishName,
      material_code: matCode,
    });
  }

  return out.sort((a, b) => {
    const codeCmp = a.diet_code.localeCompare(b.diet_code, 'vi');
    if (codeCmp !== 0) return codeCmp;
    const dishCmp = a.dish_name.localeCompare(b.dish_name, 'vi');
    if (dishCmp !== 0) return dishCmp;
    return a.material_code.localeCompare(b.material_code, 'vi');
  });
};

const dedupeSummaryRows = (rows = []) => {
  const seen = new Set();
  const out = [];
  for (const item of rows) {
    const key = [
      String(item.material_code || '').trim().toUpperCase(),
      String(item.output_unit || 'kg').trim().toUpperCase(),
    ].join('__');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
};

export function exportBomRequisitionXLSX({
  bomRequisition,
  filterDate,
  filterSession = 'ALL',
}) {
  const breakdown = dedupeBreakdownRows(
    Array.isArray(bomRequisition?.dish_breakdown) ? bomRequisition.dish_breakdown : []
  );
  const summary = dedupeSummaryRows(
    Array.isArray(bomRequisition?.material_summary) ? bomRequisition.material_summary : []
  );
  const missingCodes = Array.isArray(bomRequisition?.missing_diet_codes)
    ? bomRequisition.missing_diet_codes
    : [];

  const wb = XLSX.utils.book_new();
  const weekdayLabel = getVietnameseWeekdayShort(filterDate);
  const dateLabel = formatDateDdMmYyyy(filterDate);
  const sessionLabel = filterSession === 'ALL' ? 'Tất cả 6 bữa' : filterSession;
  const totalPortions = Number(bomRequisition?.total_portions) || 0;

  const aoaDetail = [
    ['CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH', '', '', '', '', '', '', ''],
    ['BẢNG DỰ TRÙ ĐỊNH MỨC NGUYÊN LIỆU SUẤT ĂN BỆNH LÝ', '', '', '', '', '', '', ''],
    ['Thứ:', weekdayLabel, 'Ngày ăn:', dateLabel, 'Khung bữa:', sessionLabel, 'Tổng suất:', totalPortions],
    [
      'BỮA ĂN',
      'TÊN MÓN',
      'Mã Nguyên liệu',
      'THÀNH PHẦN CHÍNH',
      'Định lượng',
      'Số suất ăn',
      'Số lượng',
      'Đơn vị Tính',
    ],
  ];

  const headerRowIdx = 3;
  let prevDietKey = '';
  let prevGroupKey = '';
  let currentGroupPortions = 0;
  let totalBomPortions = 0;
  let totalCalculatedMass = 0;
  const rowMetaList = [];
  const seenDietCodes = new Set();

  breakdown.forEach((row) => {
    const dietCode = row.diet_code;
    const dishName = row.dish_name;
    const dietKey = String(dietCode || '').trim().toUpperCase();

    const isFirstRowOfDiet = Boolean(dietKey) && dietKey !== prevDietKey && !seenDietCodes.has(dietKey);
    const portionsVal = Number(row.portions) || 0;
    if (isFirstRowOfDiet) {
      seenDietCodes.add(dietKey);
      currentGroupPortions = portionsVal;
      totalBomPortions += portionsVal;
    } else if (portionsVal > 0 && currentGroupPortions === 0) {
      currentGroupPortions = portionsVal;
    }
    prevDietKey = dietKey;

    const groupKey = `${dietKey}__${dishName.toUpperCase()}`;
    const isFirstRowOfDish = groupKey !== prevGroupKey;
    prevGroupKey = groupKey;

    const qtyPerPortion = Number(row.qty_per_portion) || 0;
    const outputUnit = String(row.output_unit || 'kg').trim();
    const portionUnit = String(row.portion_unit || 'g').trim();

    const needDivide1000 =
      (portionUnit.toLowerCase() === 'g' && outputUnit.toLowerCase() === 'kg') ||
      (portionUnit.toLowerCase() === 'ml' &&
        ['lít', 'lit', 'l'].includes(outputUnit.toLowerCase()));

    // Tính trực tiếp giá trị số để tuyệt đối không xảy ra lỗi #VALUE! khi mở trên mọi phần mềm bảng tính
    const lineQty = needDivide1000
      ? round3((qtyPerPortion * currentGroupPortions) / 1000)
      : round3(qtyPerPortion * currentGroupPortions);

    totalCalculatedMass = round3(totalCalculatedMass + lineQty);
    rowMetaList.push({ isFirstRowOfDiet, isFirstRowOfDish });

    aoaDetail.push([
      isFirstRowOfDiet ? dietCode : '',
      dishName,
      row.material_code,
      String(row.material_name || '').trim(),
      qtyPerPortion,
      isFirstRowOfDiet ? portionsVal : '',
      lineQty,
      outputUnit,
    ]);
  });

  const totalRowIdx = aoaDetail.length;
  const missingPortionsTotal = missingCodes.reduce((acc, mc) => acc + (Number(mc.portions) || 0), 0);

  aoaDetail.push([
    'TỔNG SUẤT ĐÃ TÍNH ĐỊNH MỨC (BOM) & KHỐI LƯỢNG NVL',
    '',
    '',
    '',
    '',
    totalBomPortions,
    totalCalculatedMass,
    'suất / kg',
  ]);

  const hasMissingCodes = missingCodes.length > 0;
  const reconcileRowIdx = hasMissingCodes ? aoaDetail.length : -1;
  if (hasMissingCodes) {
    aoaDetail.push([
      'ĐỐI SOÁT TỔNG SUẤT TOÀN NGÀY (ĐÃ CÓ BOM + CHƯA CÓ BOM)',
      '',
      '',
      '',
      '',
      totalBomPortions + missingPortionsTotal,
      `Gồm ${seenDietCodes.size} mã có BOM + ${missingCodes.length} mã thiếu BOM (xem sheet Canh_Bao_Thieu_DM)`,
      '',
    ]);
  }

  const signStartIdx = aoaDetail.length + 1;
  aoaDetail.push(['', '', '', '', '', '', '', '']);
  aoaDetail.push(['NGƯỜI LẬP PHIẾU', '', 'THỦ KHO XUẤT', '', 'TỔ TRƯỞNG BẾP', '', 'QUẢN LÝ / QA DUYỆT', '']);
  aoaDetail.push(['(Ký, ghi rõ họ tên)', '', '(Ký, ghi rõ họ tên)', '', '(Ký, ghi rõ họ tên)', '', '(Ký, ghi rõ họ tên)', '']);

  const wsDetail = XLSX.utils.aoa_to_sheet(aoaDetail);

  const mergesDetail = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: totalRowIdx, c: 0 }, e: { r: totalRowIdx, c: 4 } },
    { s: { r: signStartIdx, c: 0 }, e: { r: signStartIdx, c: 1 } },
    { s: { r: signStartIdx, c: 2 }, e: { r: signStartIdx, c: 3 } },
    { s: { r: signStartIdx, c: 4 }, e: { r: signStartIdx, c: 5 } },
    { s: { r: signStartIdx, c: 6 }, e: { r: signStartIdx, c: 7 } },
    { s: { r: signStartIdx + 1, c: 0 }, e: { r: signStartIdx + 1, c: 1 } },
    { s: { r: signStartIdx + 1, c: 2 }, e: { r: signStartIdx + 1, c: 3 } },
    { s: { r: signStartIdx + 1, c: 4 }, e: { r: signStartIdx + 1, c: 5 } },
    { s: { r: signStartIdx + 1, c: 6 }, e: { r: signStartIdx + 1, c: 7 } },
  ];

  if (hasMissingCodes) {
    mergesDetail.push(
      { s: { r: reconcileRowIdx, c: 0 }, e: { r: reconcileRowIdx, c: 4 } },
      { s: { r: reconcileRowIdx, c: 6 }, e: { r: reconcileRowIdx, c: 7 } }
    );
  }
  wsDetail['!merges'] = mergesDetail;

  if (wsDetail['A1']) wsDetail['A1'].s = STYLES.companyBanner;
  if (wsDetail['A2']) wsDetail['A2'].s = STYLES.titleBanner;
  ['A3', 'C3', 'E3', 'G3'].forEach((addr) => {
    if (wsDetail[addr]) wsDetail[addr].s = STYLES.subMeta;
  });
  if (wsDetail['B3']) wsDetail['B3'].s = STYLES.badgeBlue;
  if (wsDetail['D3']) wsDetail['D3'].s = STYLES.badgeBlue;
  if (wsDetail['F3']) wsDetail['F3'].s = STYLES.badgeBlue;
  if (wsDetail['H3']) wsDetail['H3'].s = STYLES.badgeGreen;

  applyStyleToRange(wsDetail, headerRowIdx, 0, headerRowIdx, 7, STYLES.tableHeader);

  breakdown.forEach((_, idx) => {
    const r = headerRowIdx + 1 + idx;
    const meta = rowMetaList[idx] || {};
    const isGroupStart = Boolean(meta.isFirstRowOfDiet);
    const isFirstDish = Boolean(meta.isFirstRowOfDish);

    const wrap = (st) => (isGroupStart ? withGroupTopBorder(st) : st);
    const setCellStyle = (c, style) => {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (wsDetail[addr]) wsDetail[addr].s = wrap(style);
    };

    setCellStyle(0, STYLES.cellCode);
    setCellStyle(1, isFirstDish ? STYLES.cellDishFirst : STYLES.cellDishSub);
    setCellStyle(2, STYLES.cellMatCode);
    setCellStyle(3, STYLES.cellText);
    setCellStyle(4, STYLES.cellNumber);
    setCellStyle(5, isGroupStart ? STYLES.cellPortionFirst : STYLES.cellPortionBlank);
    setCellStyle(6, STYLES.cellQtyResult);
    setCellStyle(7, STYLES.cellCenter);
  });

  applyStyleToRange(wsDetail, totalRowIdx, 0, totalRowIdx, 4, STYLES.totalRowLabel);
  if (wsDetail[XLSX.utils.encode_cell({ r: totalRowIdx, c: 5 })]) {
    wsDetail[XLSX.utils.encode_cell({ r: totalRowIdx, c: 5 })].s = STYLES.totalRowPortion;
  }
  if (wsDetail[XLSX.utils.encode_cell({ r: totalRowIdx, c: 6 })]) {
    wsDetail[XLSX.utils.encode_cell({ r: totalRowIdx, c: 6 })].s = STYLES.totalRowNumber;
  }
  if (wsDetail[XLSX.utils.encode_cell({ r: totalRowIdx, c: 7 })]) {
    wsDetail[XLSX.utils.encode_cell({ r: totalRowIdx, c: 7 })].s = STYLES.totalRowLabel;
  }

  if (hasMissingCodes) {
    applyStyleToRange(wsDetail, reconcileRowIdx, 0, reconcileRowIdx, 4, STYLES.reconcileLabel);
    if (wsDetail[XLSX.utils.encode_cell({ r: reconcileRowIdx, c: 5 })]) {
      wsDetail[XLSX.utils.encode_cell({ r: reconcileRowIdx, c: 5 })].s = STYLES.reconcilePortion;
    }
    applyStyleToRange(wsDetail, reconcileRowIdx, 6, reconcileRowIdx, 7, STYLES.reconcileNote);
  }

  [0, 2, 4, 6].forEach((c) => {
    const addr1 = XLSX.utils.encode_cell({ r: signStartIdx, c });
    const addr2 = XLSX.utils.encode_cell({ r: signStartIdx + 1, c });
    if (wsDetail[addr1]) wsDetail[addr1].s = STYLES.signTitle;
    if (wsDetail[addr2]) wsDetail[addr2].s = STYLES.signSub;
  });

  wsDetail['!cols'] = [
    { wch: 13 },
    { wch: 32 },
    { wch: 17 },
    { wch: 30 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 13 },
  ];
  wsDetail['!rows'] = [{ hpt: 22 }, { hpt: 28 }, { hpt: 24 }, { hpt: 28 }];

  const totalSummaryMass = round3(
    summary.reduce((acc, item) => acc + (Number(item.total_required_qty) || 0), 0)
  );

  const aoaSummary = [
    ['CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH', '', '', '', '', ''],
    [`PHIẾU TỔNG HỢP XUẤT KHO NGUYÊN LIỆU (${weekdayLabel} - ${dateLabel})`, '', '', '', '', ''],
    [`Khung bữa: ${sessionLabel} · Tổng suất toàn ngày: ${totalPortions} suất`, '', '', '', '', ''],
    ['STT', 'Mã Nguyên liệu', 'Tên Nguyên liệu', 'Số chế độ dùng', 'Tổng cần xuất', 'Đơn vị Tính'],
    ...summary.map((item, idx) => [
      idx + 1,
      String(item.material_code || '').trim(),
      String(item.material_name || '').trim(),
      Number(item.diet_code_count) || 1,
      round3(Number(item.total_required_qty) || 0),
      String(item.output_unit || 'kg').trim(),
    ]),
  ];

  const sumTotalIdx = aoaSummary.length;
  aoaSummary.push([
    'TỔNG CỘNG XUẤT KHO',
    '',
    '',
    '',
    totalSummaryMass,
    'kg / ĐVT',
  ]);

  const wsSummary = XLSX.utils.aoa_to_sheet(aoaSummary);
  wsSummary['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 5 } },
    { s: { r: sumTotalIdx, c: 0 }, e: { r: sumTotalIdx, c: 3 } },
  ];

  if (wsSummary['A1']) wsSummary['A1'].s = STYLES.companyBanner;
  if (wsSummary['A2']) wsSummary['A2'].s = STYLES.titleBanner;
  if (wsSummary['A3']) wsSummary['A3'].s = STYLES.subMeta;
  applyStyleToRange(wsSummary, 3, 0, 3, 5, STYLES.tableHeader);

  summary.forEach((_, idx) => {
    const r = 4 + idx;
    const setCell = (c, style) => {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (wsSummary[addr]) wsSummary[addr].s = style;
    };
    setCell(0, STYLES.cellCenter);
    setCell(1, STYLES.cellMatCode);
    setCell(2, STYLES.cellText);
    setCell(3, STYLES.cellCenter);
    setCell(4, STYLES.cellQtyResult);
    setCell(5, STYLES.cellCenter);
  });

  applyStyleToRange(wsSummary, sumTotalIdx, 0, sumTotalIdx, 3, STYLES.totalRowLabel);
  if (wsSummary[XLSX.utils.encode_cell({ r: sumTotalIdx, c: 4 })]) {
    wsSummary[XLSX.utils.encode_cell({ r: sumTotalIdx, c: 4 })].s = STYLES.totalRowNumber;
  }
  if (wsSummary[XLSX.utils.encode_cell({ r: sumTotalIdx, c: 5 })]) {
    wsSummary[XLSX.utils.encode_cell({ r: sumTotalIdx, c: 5 })].s = STYLES.totalRowLabel;
  }

  wsSummary['!cols'] = [
    { wch: 8 },
    { wch: 18 },
    { wch: 36 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
  ];
  wsSummary['!rows'] = [{ hpt: 22 }, { hpt: 28 }, { hpt: 22 }, { hpt: 28 }];

  XLSX.utils.book_append_sheet(wb, wsDetail, 'Dinh_Muc_Chi_Tiet');
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Tong_Hop_Xuat_Kho');

  if (hasMissingCodes) {
    const aoaMissing = [
      ['CẢNH BÁO ĐỐI SOÁT: CÁC MÃ CHẾ ĐỘ ĂN CHƯA KHAI BÁO ĐỊNH MỨC NGUYÊN LIỆU', '', '', ''],
      [`Ngày ăn: ${dateLabel} (${weekdayLabel}) · Khung bữa: ${sessionLabel}`, '', '', ''],
      ['STT', 'Mã chế độ ăn', 'Số suất đang có', 'Ghi chú xử lý'],
      ...missingCodes.map((mc, idx) => [
        idx + 1,
        String(mc.diet_code || '').trim(),
        Number(mc.portions) || 0,
        'Chưa có trong bảng định mức chuẩn (hnm_diet_bom_items) — cần nhập bổ sung',
      ]),
    ];

    const missTotalIdx = aoaMissing.length;
    aoaMissing.push([
      'TỔNG SUẤT CHƯA TÍNH ĐỊNH MỨC',
      '',
      missingPortionsTotal,
      '',
    ]);

    const wsMissing = XLSX.utils.aoa_to_sheet(aoaMissing);
    wsMissing['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
      { s: { r: missTotalIdx, c: 0 }, e: { r: missTotalIdx, c: 1 } },
    ];

    if (wsMissing['A1']) wsMissing['A1'].s = STYLES.titleBanner;
    if (wsMissing['A2']) wsMissing['A2'].s = STYLES.warnBanner;
    applyStyleToRange(wsMissing, 2, 0, 2, 3, STYLES.tableHeader);

    missingCodes.forEach((_, idx) => {
      const r = 3 + idx;
      const setCell = (c, style) => {
        const addr = XLSX.utils.encode_cell({ r, c });
        if (wsMissing[addr]) wsMissing[addr].s = style;
      };
      setCell(0, STYLES.cellCenter);
      setCell(1, STYLES.cellCode);
      setCell(2, STYLES.cellPortionFirst);
      setCell(3, STYLES.cellText);
    });

    applyStyleToRange(wsMissing, missTotalIdx, 0, missTotalIdx, 1, STYLES.totalRowLabel);
    if (wsMissing[XLSX.utils.encode_cell({ r: missTotalIdx, c: 2 })]) {
      wsMissing[XLSX.utils.encode_cell({ r: missTotalIdx, c: 2 })].s = STYLES.cellPortionFirst;
    }
    if (wsMissing[XLSX.utils.encode_cell({ r: missTotalIdx, c: 3 })]) {
      wsMissing[XLSX.utils.encode_cell({ r: missTotalIdx, c: 3 })].s = STYLES.totalRowLabel;
    }

    wsMissing['!cols'] = [{ wch: 8 }, { wch: 24 }, { wch: 18 }, { wch: 56 }];
    wsMissing['!rows'] = [{ hpt: 26 }, { hpt: 24 }, { hpt: 26 }];

    XLSX.utils.book_append_sheet(wb, wsMissing, 'Canh_Bao_Thieu_DM');
  }

  const sessionTag = filterSession && filterSession !== 'ALL' ? `_${filterSession}` : '';
  const fileName = `Du_Tru_NVL_${filterDate || 'HNM'}${sessionTag}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
