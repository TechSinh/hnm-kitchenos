import XLSX from 'xlsx-js-style';

const DEFAULT_SESSION_SLOTS = [
  { key: 'SESSION_01', shortName: '06h Sáng', fullLabel: 'Bữa sáng chính (06h)', suffixes: ['06'] },
  { key: 'SESSION_02', shortName: '09h Phụ sáng', fullLabel: 'Bữa phụ sáng (09h)', suffixes: ['09'] },
  { key: 'SESSION_03', shortName: '11-12h Trưa', fullLabel: 'Bữa trưa chính (11h–12h)', suffixes: ['11', '12'] },
  { key: 'SESSION_04', shortName: '15h Phụ chiều', fullLabel: 'Bữa phụ chiều (15h)', suffixes: ['15'] },
  { key: 'SESSION_05', shortName: '17-18h Chiều/Tối', fullLabel: 'Bữa chiều/tối chính (17h–18h)', suffixes: ['17', '18'] },
  { key: 'SESSION_06', shortName: '21h Phụ tối', fullLabel: 'Bữa phụ tối (21h)', suffixes: ['21'] },
];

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
  tableHeader: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '1E3A5F' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  },
  mealBanner: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '1E3A8A' } },
    fill: { fgColor: { rgb: 'EFF6FF' } },
    border: BORDER_GROUP_TOP,
    alignment: { horizontal: 'left', vertical: 'center' },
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
    numFmt: '#,##0.000',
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
  totalRowNumber: {
    font: { name: 'Times New Roman', sz: 12, bold: true, color: { rgb: '0F172A' } },
    fill: { fgColor: { rgb: 'E2E8F0' } },
    border: BORDER_TOTAL,
    alignment: { horizontal: 'right', vertical: 'center' },
    numFmt: '#,##0.000',
  },
  warnBanner: {
    font: { name: 'Times New Roman', sz: 11, bold: true, color: { rgb: '7C2D12' } },
    fill: { fgColor: { rgb: 'FFF7ED' } },
    border: BORDER_THIN,
    alignment: { horizontal: 'left', vertical: 'center', wrapText: true },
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

const inferSessionKey = (row) => {
  const s = String(row?.meal_session || row?.session_code || '').trim().toUpperCase();
  if (s.includes('SESSION_01') || s.includes('MORNING') || s.includes('06')) return 'SESSION_01';
  if (s.includes('SESSION_02') || s.includes('SNACK_MORNING') || s.includes('09')) return 'SESSION_02';
  if (s.includes('SESSION_03') || s.includes('LUNCH') || s.includes('11') || s.includes('12')) return 'SESSION_03';
  if (s.includes('SESSION_04') || s.includes('SNACK_AFTERNOON') || s.includes('15')) return 'SESSION_04';
  if (s.includes('SESSION_05') || s.includes('DINNER') || s.includes('17') || s.includes('18')) return 'SESSION_05';
  if (s.includes('SESSION_06') || s.includes('SNACK_EVENING') || s.includes('21')) return 'SESSION_06';

  const code = String(row?.diet_code || row?.hospital_diet_code || '').trim().toUpperCase();
  const m = /-(\d{2})/.exec(code);
  const suf = m ? m[1] : '';
  for (const slot of DEFAULT_SESSION_SLOTS) {
    if (slot.suffixes.includes(suf)) return slot.key;
  }
  return 'SESSION_03';
};

const computeLineQtyKg = (row) => {
  const qtyPerP = Number(row.qty_per_portion) || 0;
  const portions = Number(row.portions) || 0;
  const outUnit = String(row.output_unit || row.unit || 'kg').trim().toLowerCase();
  const pUnit = String(row.portion_unit || 'g').trim().toLowerCase();
  const needDiv1000 =
    (pUnit === 'g' && outUnit === 'kg') ||
    (pUnit === 'ml' && ['lít', 'lit', 'l'].includes(outUnit));
  return needDiv1000
    ? round3((qtyPerP * portions) / 1000)
    : round3(qtyPerP * portions);
};

export function exportBomRequisitionXLSX({
  bomRequisition,
  sessionRequisitions = {},
  mealMatrix = [],
  sessionSlots = DEFAULT_SESSION_SLOTS,
  filterDate,
}) {
  const slots = Array.isArray(sessionSlots) && sessionSlots.length > 0 ? sessionSlots : DEFAULT_SESSION_SLOTS;
  const breakdown = Array.isArray(bomRequisition?.dish_breakdown) ? bomRequisition.dish_breakdown : [];
  const summary = Array.isArray(bomRequisition?.material_summary) ? bomRequisition.material_summary : [];
  const missingCodes = Array.isArray(bomRequisition?.missing_diet_codes)
    ? bomRequisition.missing_diet_codes
    : [];

  const wb = XLSX.utils.book_new();
  const weekdayLabel = getVietnameseWeekdayShort(filterDate);
  const dateLabel = formatDateDdMmYyyy(filterDate);
  const totalPortions = Number(bomRequisition?.total_portions) || 0;

  // Xây dựng ma trận theo 6 bữa: ưu tiên dữ liệu có giá trị khác 0 từ mealMatrix/sessionRequisitions, đồng thời tính trực tiếp từ dish_breakdown
  const matrixMap = new Map();
  const ensureMat = (matCode, matName, unit) => {
    const cleanCode = String(matCode || '').trim().toUpperCase();
    const cleanName = String(matName || '').trim();
    const cleanUnit = String(unit || 'kg').trim();
    const key = `${cleanCode || cleanName.toUpperCase()}__${cleanUnit.toLowerCase()}`;
    if (!matrixMap.has(key)) {
      matrixMap.set(key, {
        material_code: cleanCode,
        material_name: cleanName || cleanCode || '---',
        unit: cleanUnit,
        byMeal: {
          SESSION_01: 0,
          SESSION_02: 0,
          SESSION_03: 0,
          SESSION_04: 0,
          SESSION_05: 0,
          SESSION_06: 0,
        },
        totalQty: 0,
      });
    }
    return matrixMap.get(key);
  };

  summary.forEach((item) => {
    const entry = ensureMat(
      item.material_code,
      item.material_name,
      item.output_unit || item.unit || 'kg'
    );
    const q = round3(Number(item.total_required_qty ?? item.total_qty ?? 0) || 0);
    if (q > entry.totalQty) entry.totalQty = q;
  });

  if (Array.isArray(mealMatrix) && mealMatrix.length > 0) {
    mealMatrix.forEach((m) => {
      const entry = ensureMat(m.material_code, m.material_name, m.unit || 'kg');
      slots.forEach((s) => {
        const val = round3(m.byMeal?.[s.key] || 0);
        if (val > 0) entry.byMeal[s.key] = val;
      });
      const tot = round3(m.totalQty || 0);
      if (tot > entry.totalQty) entry.totalQty = tot;
    });
  }

  // Luôn đối chiếu/bổ sung từ dish_breakdown nếu cột bữa vẫn đang là 0
  if (breakdown.length > 0) {
    // Khử trùng theo (diet_code, material_code, portions) trước khi cộng vào từng bữa
    const seenLine = new Set();
    breakdown.forEach((row) => {
      const dietCode = String(row.diet_code || '').trim().toUpperCase();
      const matCode = String(row.material_code || '').trim().toUpperCase();
      const matName = String(row.material_name || '').trim();
      const unit = String(row.output_unit || row.unit || 'kg').trim();
      const portions = Number(row.portions) || 0;
      const lineKey = `${dietCode}__${matCode}__${matName.toUpperCase()}__${portions}`;
      if (seenLine.has(lineKey)) return;
      seenLine.add(lineKey);

      const slotKey = inferSessionKey(row);
      const lineQty = computeLineQtyKg(row);
      const entry = ensureMat(matCode, matName, unit);
      if ((entry.byMeal[slotKey] || 0) === 0 && lineQty > 0) {
        entry.byMeal[slotKey] = round3((entry.byMeal[slotKey] || 0) + lineQty);
      }
    });
  }

  // Bổ sung từ sessionRequisitions nếu có
  slots.forEach((slot) => {
    const sReq = sessionRequisitions?.[slot.key];
    const sList = Array.isArray(sReq?.material_summary) ? sReq.material_summary : [];
    sList.forEach((item) => {
      const entry = ensureMat(
        item.material_code,
        item.material_name,
        item.output_unit || item.unit || 'kg'
      );
      const q = round3(Number(item.total_required_qty ?? item.total_qty ?? 0) || 0);
      if ((entry.byMeal[slot.key] || 0) === 0 && q > 0) {
        entry.byMeal[slot.key] = q;
      }
    });
  });

  const consolidatedRows = Array.from(matrixMap.values()).sort((a, b) =>
    a.material_name.localeCompare(b.material_name, 'vi')
  );

  // SHEET 1: TỔNG HỢP ĐẶT HÀNG (CÂN ĐỐI 6 BỮA + TỔNG CỘNG ĐẶT HÀNG)
  const totalColsOrder = 3 + slots.length + 1;
  const aoaOrder = [
    ['CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH', ...Array(totalColsOrder - 1).fill('')],
    [`PHIẾU TỔNG HỢP ĐẶT HÀNG NGUYÊN LIỆU THEO 6 BỮA (${weekdayLabel} - ${dateLabel})`, ...Array(totalColsOrder - 1).fill('')],
    [`Tổng suất toàn ngày: ${totalPortions} suất · Tách nhu cầu từng bữa để cân đối thực phẩm & gộp tổng đặt hàng`, ...Array(totalColsOrder - 1).fill('')],
    ['STT', 'Mã Nguyên liệu', 'Tên Nguyên liệu', ...slots.map((s) => s.shortName), 'Tổng đặt hàng'],
  ];

  const mealColumnTotals = {};
  slots.forEach((s) => {
    mealColumnTotals[s.key] = 0;
  });
  let grandOrderTotal = 0;

  consolidatedRows.forEach((item, idx) => {
    const mealVals = slots.map((s) => {
      const val = round3(item.byMeal?.[s.key] || 0);
      mealColumnTotals[s.key] = round3(mealColumnTotals[s.key] + val);
      return val;
    });
    const sumMeals = round3(mealVals.reduce((a, b) => a + b, 0));
    const rowSum = item.totalQty > 0 ? round3(item.totalQty) : sumMeals;
    grandOrderTotal = round3(grandOrderTotal + rowSum);

    aoaOrder.push([
      idx + 1,
      item.material_code,
      item.material_name,
      ...mealVals,
      rowSum,
    ]);
  });

  const orderTotalIdx = aoaOrder.length;
  aoaOrder.push([
    'TỔNG CỘNG ĐẶT HÀNG',
    '',
    '',
    ...slots.map((s) => mealColumnTotals[s.key]),
    grandOrderTotal,
  ]);

  const wsOrder = XLSX.utils.aoa_to_sheet(aoaOrder);
  wsOrder['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: totalColsOrder - 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: totalColsOrder - 1 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: totalColsOrder - 1 } },
    { s: { r: orderTotalIdx, c: 0 }, e: { r: orderTotalIdx, c: 2 } },
  ];

  if (wsOrder['A1']) wsOrder['A1'].s = STYLES.companyBanner;
  if (wsOrder['A2']) wsOrder['A2'].s = STYLES.titleBanner;
  if (wsOrder['A3']) wsOrder['A3'].s = STYLES.subMeta;
  applyStyleToRange(wsOrder, 3, 0, 3, totalColsOrder - 1, STYLES.tableHeader);

  consolidatedRows.forEach((_, idx) => {
    const r = 4 + idx;
    const setCell = (c, style) => {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (wsOrder[addr]) wsOrder[addr].s = style;
    };
    setCell(0, STYLES.cellCenter);
    setCell(1, STYLES.cellMatCode);
    setCell(2, STYLES.cellText);
    for (let c = 3; c < totalColsOrder - 1; c += 1) {
      setCell(c, STYLES.cellNumber);
    }
    setCell(totalColsOrder - 1, STYLES.cellQtyResult);
  });

  applyStyleToRange(wsOrder, orderTotalIdx, 0, orderTotalIdx, 2, STYLES.totalRowLabel);
  for (let c = 3; c < totalColsOrder; c += 1) {
    const addr = XLSX.utils.encode_cell({ r: orderTotalIdx, c });
    if (wsOrder[addr]) wsOrder[addr].s = STYLES.totalRowNumber;
  }

  wsOrder['!cols'] = [
    { wch: 7 },
    { wch: 16 },
    { wch: 32 },
    ...slots.map(() => ({ wch: 14 })),
    { wch: 16 },
  ];
  wsOrder['!rows'] = [{ hpt: 22 }, { hpt: 28 }, { hpt: 22 }, { hpt: 28 }];

  // SHEET 2: CHI TIẾT TÁCH RIÊNG TỪNG BỮA TRONG 6 BỮA
  const aoaByMeal = [
    ['CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH', '', '', '', '', '', '', ''],
    [`BẢNG DỰ TRÙ NGUYÊN LIỆU TÁCH THEO 6 BỮA (${weekdayLabel} - ${dateLabel})`, '', '', '', '', '', '', ''],
    ['BỮA / MÃ CĐ', 'TÊN MÓN', 'Mã Nguyên liệu', 'THÀNH PHẦN CHÍNH', 'Định lượng', 'Số suất ăn', 'Số lượng', 'Đơn vị Tính'],
  ];

  const byMealRowStyles = [];
  let runningMassAllMeals = 0;
  let runningPortionsAllMeals = 0;

  slots.forEach((slot) => {
    const slotBreakdown = breakdown.filter((r) => inferSessionKey(r) === slot.key);

    const bannerIdx = aoaByMeal.length;
    aoaByMeal.push([
      `=== ${slot.fullLabel.toUpperCase()} ===`,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
    ]);
    byMealRowStyles.push({ type: 'banner', rowIdx: bannerIdx });

    if (slotBreakdown.length > 0) {
      let prevDiet = '';
      let prevDish = '';
      let curPortions = 0;
      const seenCodesInSlot = new Set();

      slotBreakdown.forEach((row) => {
        const dietCode = String(row.diet_code || '').trim();
        const dishName = String(row.dish_name || row.diet_name || 'Chưa đặt tên món').trim();
        const dietKey = dietCode.toUpperCase();
        const isFirstDiet = Boolean(dietKey) && dietKey !== prevDiet && !seenCodesInSlot.has(dietKey);
        const pVal = Number(row.portions) || 0;
        if (isFirstDiet) {
          seenCodesInSlot.add(dietKey);
          curPortions = pVal;
          runningPortionsAllMeals += pVal;
        }
        prevDiet = dietKey;

        const dishKey = `${dietKey}__${dishName.toUpperCase()}`;
        const isFirstDish = dishKey !== prevDish;
        prevDish = dishKey;

        const qtyPerP = Number(row.qty_per_portion) || 0;
        const outUnit = String(row.output_unit || row.unit || 'kg').trim();
        const lineQty = computeLineQtyKg({ ...row, portions: curPortions });
        runningMassAllMeals = round3(runningMassAllMeals + lineQty);

        const rIdx = aoaByMeal.length;
        aoaByMeal.push([
          isFirstDiet ? dietCode : '',
          dishName,
          String(row.material_code || '').trim(),
          String(row.material_name || '').trim(),
          qtyPerP,
          isFirstDiet ? pVal : '',
          lineQty,
          outUnit,
        ]);
        byMealRowStyles.push({
          type: 'data',
          rowIdx: rIdx,
          isFirstDiet,
          isFirstDish,
        });
      });
    } else {
      const sReq = sessionRequisitions?.[slot.key];
      const sSummary = Array.isArray(sReq?.material_summary) ? sReq.material_summary : [];
      if (sSummary.length > 0) {
        sSummary.forEach((mItem) => {
          const q = round3(Number(mItem.total_required_qty ?? mItem.total_qty ?? 0) || 0);
          runningMassAllMeals = round3(runningMassAllMeals + q);
          const rIdx = aoaByMeal.length;
          aoaByMeal.push([
            slot.shortName,
            slot.fullLabel,
            String(mItem.material_code || '').trim(),
            String(mItem.material_name || '').trim(),
            '',
            '',
            q,
            String(mItem.output_unit || mItem.unit || 'kg').trim(),
          ]);
          byMealRowStyles.push({
            type: 'data',
            rowIdx: rIdx,
            isFirstDiet: true,
            isFirstDish: true,
          });
        });
      } else {
        const emptyIdx = aoaByMeal.length;
        aoaByMeal.push(['', 'Không có suất ăn / nguyên liệu ở bữa này', '', '', '', '', 0, 'kg']);
        byMealRowStyles.push({ type: 'data', rowIdx: emptyIdx, isFirstDiet: false, isFirstDish: false });
      }
    }
  });

  const detailTotalIdx = aoaByMeal.length;
  aoaByMeal.push([
    'TỔNG CỘNG TOÀN BỘ 6 BỮA',
    '',
    '',
    '',
    '',
    runningPortionsAllMeals > 0 ? runningPortionsAllMeals : totalPortions,
    runningMassAllMeals > 0 ? runningMassAllMeals : grandOrderTotal,
    'suất / kg',
  ]);

  const wsByMeal = XLSX.utils.aoa_to_sheet(aoaByMeal);
  const mergesByMeal = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
    { s: { r: detailTotalIdx, c: 0 }, e: { r: detailTotalIdx, c: 4 } },
  ];

  byMealRowStyles.forEach((st) => {
    if (st.type === 'banner') {
      mergesByMeal.push({ s: { r: st.rowIdx, c: 0 }, e: { r: st.rowIdx, c: 7 } });
    }
  });
  wsByMeal['!merges'] = mergesByMeal;

  if (wsByMeal['A1']) wsByMeal['A1'].s = STYLES.companyBanner;
  if (wsByMeal['A2']) wsByMeal['A2'].s = STYLES.titleBanner;
  applyStyleToRange(wsByMeal, 2, 0, 2, 7, STYLES.tableHeader);

  byMealRowStyles.forEach((st) => {
    if (st.type === 'banner') {
      applyStyleToRange(wsByMeal, st.rowIdx, 0, st.rowIdx, 7, STYLES.mealBanner);
    } else {
      const r = st.rowIdx;
      const wrap = (styleObj) => (st.isFirstDiet ? withGroupTopBorder(styleObj) : styleObj);
      const setCell = (c, styleObj) => {
        const addr = XLSX.utils.encode_cell({ r, c });
        if (wsByMeal[addr]) wsByMeal[addr].s = wrap(styleObj);
      };
      setCell(0, STYLES.cellCode);
      setCell(1, st.isFirstDish ? STYLES.cellDishFirst : STYLES.cellDishSub);
      setCell(2, STYLES.cellMatCode);
      setCell(3, STYLES.cellText);
      setCell(4, STYLES.cellNumber);
      setCell(5, st.isFirstDiet ? STYLES.cellPortionFirst : STYLES.cellPortionBlank);
      setCell(6, STYLES.cellQtyResult);
      setCell(7, STYLES.cellCenter);
    }
  });

  applyStyleToRange(wsByMeal, detailTotalIdx, 0, detailTotalIdx, 4, STYLES.totalRowLabel);
  if (wsByMeal[XLSX.utils.encode_cell({ r: detailTotalIdx, c: 5 })]) {
    wsByMeal[XLSX.utils.encode_cell({ r: detailTotalIdx, c: 5 })].s = STYLES.totalRowNumber;
  }
  if (wsByMeal[XLSX.utils.encode_cell({ r: detailTotalIdx, c: 6 })]) {
    wsByMeal[XLSX.utils.encode_cell({ r: detailTotalIdx, c: 6 })].s = STYLES.totalRowNumber;
  }
  if (wsByMeal[XLSX.utils.encode_cell({ r: detailTotalIdx, c: 7 })]) {
    wsByMeal[XLSX.utils.encode_cell({ r: detailTotalIdx, c: 7 })].s = STYLES.totalRowLabel;
  }

  wsByMeal['!cols'] = [
    { wch: 16 },
    { wch: 30 },
    { wch: 16 },
    { wch: 28 },
    { wch: 13 },
    { wch: 13 },
    { wch: 15 },
    { wch: 12 },
  ];
  wsByMeal['!rows'] = [{ hpt: 22 }, { hpt: 28 }, { hpt: 28 }];

  XLSX.utils.book_append_sheet(wb, wsOrder, 'Tong_Hop_Dat_Hang');
  XLSX.utils.book_append_sheet(wb, wsByMeal, 'Chi_Tiet_6_Bua');

  if (missingCodes.length > 0) {
    const missingPortionsTotal = missingCodes.reduce((acc, mc) => acc + (Number(mc.portions) || 0), 0);
    const aoaMissing = [
      ['CẢNH BÁO ĐỐI SOÁT: CÁC MÃ CHẾ ĐỘ ĂN CHƯA KHAI BÁO ĐỊNH MỨC NGUYÊN LIỆU', '', '', ''],
      [`Ngày ăn: ${dateLabel} (${weekdayLabel})`, '', '', ''],
      ['STT', 'Mã chế độ ăn', 'Số suất đang có', 'Ghi chú xử lý'],
      ...missingCodes.map((mc, idx) => [
        idx + 1,
        String(mc.diet_code || '').trim(),
        Number(mc.portions) || 0,
        'Chưa có trong bảng định mức chuẩn (hnm_diet_bom_items) — cần nhập bổ sung',
      ]),
    ];
    const missTotalIdx = aoaMissing.length;
    aoaMissing.push(['TỔNG SUẤT CHƯA TÍNH ĐỊNH MỨC', '', missingPortionsTotal, '']);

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
      if (wsMissing[XLSX.utils.encode_cell({ r, c: 0 })]) wsMissing[XLSX.utils.encode_cell({ r, c: 0 })].s = STYLES.cellCenter;
      if (wsMissing[XLSX.utils.encode_cell({ r, c: 1 })]) wsMissing[XLSX.utils.encode_cell({ r, c: 1 })].s = STYLES.cellCode;
      if (wsMissing[XLSX.utils.encode_cell({ r, c: 2 })]) wsMissing[XLSX.utils.encode_cell({ r, c: 2 })].s = STYLES.cellPortionFirst;
      if (wsMissing[XLSX.utils.encode_cell({ r, c: 3 })]) wsMissing[XLSX.utils.encode_cell({ r, c: 3 })].s = STYLES.cellText;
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

  const fileName = `Du_Tru_NVL_6_Bua_${filterDate || 'HNM'}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
