import * as XLSXModule from 'xlsx';

const XLSX = XLSXModule.default?.utils ? XLSXModule.default : XLSXModule;

export const DEFAULT_AUTO_EXPORT_STORAGE_KEY =
  'hnm_kitchenos_auto_ingredient_export_config_v1';
export const DEFAULT_AUTO_EXPORT_LOGS_KEY =
  'hnm_kitchenos_auto_ingredient_export_logs_v1';
export const DEFAULT_AUTO_EXPORT_WORKSPACE_KEY =
  'hnm_kitchenos_auto_ingredient_export_workspace_v1';

export const BACH_MAI_CS2_WINDOWS = [
  '06h',
  '09h',
  '11-12h',
  '15h',
  '17-18h',
  '21h',
];

export const DEFAULT_AUTO_EXPORT_CONFIG = {
  enabled: false,
  targetDayOffset: 1, // 0 = Hôm nay (T+0), 1 = Ngày mai (T+1)
  scheduleTimes: ['05:30', '14:00', '16:30'],
  activeWeekdays: [1, 2, 3, 4, 5, 6, 0], // 0 = CN, 1..6 = T2..T7
  graceWindowMinutes: 20,
  windowCodes: [...BACH_MAI_CS2_WINDOWS],
  includeSubIngredients: true,
  blockOnCriticalWarnings: false,
  skipIfEmpty: false,
  autoDownloadInBrowser: true,
  maxLogs: 30,
};

export const DEFAULT_WORKSPACE_STATE = {
  isPanelCollapsed: true,
  openSections: {
    schedule: true,
    rules: false,
    history: true,
  },
  draftTimeInput: '06:00',
  historyFilter: 'all',
  lastSavedAt: null,
};

const WEEKDAY_LABELS_VI = [
  'Chủ nhật',
  'Thứ 2',
  'Thứ 3',
  'Thứ 4',
  'Thứ 5',
  'Thứ 6',
  'Thứ 7',
];

function resolveStorage(customStorage) {
  if (customStorage) return customStorage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function getVietnamDateInfo(dateInput = new Date()) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = part.value;
    }
  }

  const hour = parts.hour === '24' ? '00' : parts.hour;
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
  const timeStr = `${hour}:${parts.minute}`;
  const [y, m, d] = dateStr.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();

  return {
    dateStr,
    timeStr,
    hour: Number(hour),
    minute: Number(parts.minute),
    minutesOfDay: Number(hour) * 60 + Number(parts.minute),
    dayOfWeek: weekday,
    dayLabelVi: WEEKDAY_LABELS_VI[weekday],
  };
}

export function addDaysToDateStr(dateStr, offsetDays = 0) {
  const [year, month, day] = String(dateStr).split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day + Number(offsetDays || 0)));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const weekday = dt.getUTCDay();

  return {
    dateStr: `${y}-${m}-${d}`,
    dayOfWeek: weekday,
    dayLabelVi: WEEKDAY_LABELS_VI[weekday],
  };
}

export function normalizeTimeHHMM(value) {
  const match = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function timeHHMMToMinutes(hhmm) {
  const normalized = normalizeTimeHHMM(hhmm);
  if (!normalized) return null;
  const [hh, mm] = normalized.split(':').map(Number);
  return hh * 60 + mm;
}

export function classifyIngredientControlStatus(item = {}) {
  const rawCode = String(
    item.ingredient_code ??
      item.ingredientCode ??
      item.material_code ??
      item.code ??
      ''
  ).trim();
  const upperCode = rawCode.toUpperCase();

  const supplierName = String(
    item.supplier_name ?? item.supplierName ?? item.supplier ?? ''
  ).trim();
  const supplierId = item.supplier_id ?? item.supplierId ?? null;
  const supplierCode = String(
    item.supplier_code ?? item.supplierCode ?? ''
  ).trim();

  const isMissingCode =
    !upperCode || upperCode === 'N/A' || upperCode === 'NULL';
  const isTempPrefix = /^NL_/.test(upperCode);

  let isTempRangeNL001To056 = false;
  const nlNumericMatch = upperCode.match(/^NL(\d{2,3})$/);
  if (nlNumericMatch) {
    const num = Number(nlNumericMatch[1]);
    if (num >= 1 && num <= 56) {
      isTempRangeNL001To056 = true;
    }
  }

  const isTempOrGroupCode =
    Boolean(item.is_temp_code) || isTempPrefix || isTempRangeNL001To056;
  const isMissingSupplier = !supplierId && !supplierName && !supplierCode;

  let codeCategory = 'Mã chuẩn';
  if (isMissingCode) {
    codeCategory = 'Thiếu mã NL';
  } else if (isTempOrGroupCode) {
    codeCategory = 'Mã tạm / Mã nhóm';
  }

  const warnings = [];
  if (isMissingCode) warnings.push('Chưa có mã nguyên liệu');
  if (isTempOrGroupCode) {
    warnings.push(
      `Mã tạm/nhóm (${upperCode}) cần ánh xạ mã chuẩn trước khi chốt PO`
    );
  }
  if (isMissingSupplier) warnings.push('Chưa gắn Nhà cung cấp');

  return {
    ingredientCode: upperCode,
    codeCategory,
    isMissingCode,
    isTempOrGroupCode,
    isMissingSupplier,
    hasWarning: warnings.length > 0,
    warningText: warnings.join('; '),
    supplierDisplay:
      supplierName ||
      supplierCode ||
      (supplierId ? `NCC #${supplierId}` : 'CHƯA GẮN NCC'),
  };
}

export function summarizeIngredientWarnings(items = []) {
  const safeItems = Array.isArray(items) ? items : [];
  const warningRows = [];
  let missingCodeCount = 0;
  let tempCodeCount = 0;
  let missingSupplierCount = 0;

  for (const item of safeItems) {
    const status = classifyIngredientControlStatus(item);
    if (status.isMissingCode) missingCodeCount += 1;
    if (status.isTempOrGroupCode) tempCodeCount += 1;
    if (status.isMissingSupplier) missingSupplierCount += 1;

    if (status.hasWarning) {
      warningRows.push({
        ingredientCode: status.ingredientCode || '(Trống)',
        ingredientName:
          item.ingredient_name ??
          item.ingredientName ??
          item.material_name ??
          item.name ??
          'Không rõ tên',
        unit: item.unit ?? item.output_unit ?? '',
        quantity: Number(
          item.raw_quantity ??
            item.total_quantity ??
            item.quantity ??
            item.qty ??
            0
        ),
        codeCategory: status.codeCategory,
        supplierDisplay: status.supplierDisplay,
        warningText: status.warningText,
      });
    }
  }

  return {
    totalItems: safeItems.length,
    missingCodeCount,
    tempCodeCount,
    missingSupplierCount,
    totalWarningItems: warningRows.length,
    hasCriticalWarnings: warningRows.length > 0,
    warningRows,
  };
}

export function evaluateScheduleDue(
  config = {},
  historyLogs = [],
  now = new Date()
) {
  const merged = { ...DEFAULT_AUTO_EXPORT_CONFIG, ...config };
  const vnNow = getVietnamDateInfo(now);
  const targetDay = addDaysToDateStr(vnNow.dateStr, merged.targetDayOffset);
  const validTimes = (merged.scheduleTimes || [])
    .map(normalizeTimeHHMM)
    .filter(Boolean)
    .sort();

  const activeWeekdays = Array.isArray(merged.activeWeekdays)
    ? merged.activeWeekdays
    : DEFAULT_AUTO_EXPORT_CONFIG.activeWeekdays;

  const isTodayActive = activeWeekdays.includes(vnNow.dayOfWeek);
  const graceMinutes = Math.max(1, Number(merged.graceWindowMinutes || 20));
  const executedRunKeys = new Set(
    (Array.isArray(historyLogs) ? historyLogs : [])
      .filter((log) => log && log.runKey && log.status !== 'failed')
      .map((log) => log.runKey)
  );

  let dueSlot = null;
  let nextSlotToday = null;

  if (merged.enabled && isTodayActive) {
    for (const slotTime of validTimes) {
      const slotMinutes = timeHHMMToMinutes(slotTime);
      const diffMinutes = vnNow.minutesOfDay - slotMinutes;
      const runKey = `${vnNow.dateStr}@${slotTime}-->${targetDay.dateStr}`;

      if (
        diffMinutes >= 0 &&
        diffMinutes <= graceMinutes &&
        !executedRunKeys.has(runKey)
      ) {
        dueSlot = {
          slotTime,
          runKey,
          runDateStr: vnNow.dateStr,
          targetDate: targetDay.dateStr,
          targetDayLabelVi: targetDay.dayLabelVi,
          delayMinutes: diffMinutes,
        };
      }

      if (diffMinutes < 0 && !nextSlotToday) {
        nextSlotToday = {
          slotTime,
          runDateStr: vnNow.dateStr,
          targetDate: targetDay.dateStr,
          minutesUntil: Math.abs(diffMinutes),
        };
      }
    }
  }

  return {
    due: Boolean(dueSlot),
    dueSlot,
    nextSlotToday,
    vnNow,
    targetDay,
  };
}

export function buildDailyIngredientWorkbook(payload = {}, options = {}) {
  const xlsxLib = options.xlsxLib || XLSX;
  const {
    targetDate,
    targetDayLabelVi = '',
    generatedAtText = '',
    windowCodes = BACH_MAI_CS2_WINDOWS,
    items = [],
    dishBreakdowns = [],
    warningSummary: providedWarningSummary = null,
    meta = {},
  } = payload;

  const safeItems = Array.isArray(items) ? items : [];
  const safeBreakdowns = Array.isArray(dishBreakdowns) ? dishBreakdowns : [];
  const warningSummary =
    providedWarningSummary || summarizeIngredientWarnings(safeItems);

  const wb = xlsxLib.utils.book_new();

  const sheet1HeaderRows = [
    [
      'CÔNG TY CP THƯƠNG MẠI HOÀNG NHẬT MINH (HNM KITCHENOS) - DỰ ÁN BV BẠCH MAI CS2',
    ],
    [
      `BẢNG DỰ TRÙ NGUYÊN LIỆU THEO NGÀY CHẾ BIẾN: ${targetDate} (${targetDayLabelVi})`,
    ],
    [
      `Khung giờ: ${(windowCodes || []).join(', ')} | Xuất lúc: ${
        generatedAtText || new Date().toISOString()
      } | Cảnh báo mã tạm/nhóm: ${warningSummary.tempCodeCount} | Thiếu NCC: ${
        warningSummary.missingSupplierCount
      }`,
    ],
    [
      'STT',
      'Mã NL',
      'Phân loại mã',
      'Tên nguyên liệu',
      'ĐVT',
      'Nhóm hàng',
      'Nhà cung cấp',
      'Món ăn / Khung giờ sử dụng',
      'Nhu cầu thô',
      'Hệ số quy đổi',
      'SL Dự trù chốt (ROUND)',
      'Đơn giá tham khảo (VNĐ)',
      'Thành tiền dự kiến (VNĐ)',
      'Kiểm soát HNM',
    ],
  ];

  const startDataRow = 5;
  const aoaSheet1 = [...sheet1HeaderRows];

  safeItems.forEach((item, index) => {
    const excelRow = startDataRow + index;
    const status = classifyIngredientControlStatus(item);
    const rawQty = Number(
      item.raw_quantity ?? item.total_quantity ?? item.quantity ?? item.qty ?? 0
    );
    const factor = Number(item.conversion_factor ?? item.loss_factor ?? 1) || 1;
    const unitPrice =
      Number(item.unit_price ?? item.unitPrice ?? item.price ?? 0) || 0;
    const dishRefs = Array.isArray(item.dishes)
      ? item.dishes.join('; ')
      : String(
          item.dish_summary ?? item.used_in_dishes ?? item.meal_slots ?? ''
        );

    aoaSheet1.push([
      index + 1,
      status.ingredientCode || '(TRỐNG)',
      status.codeCategory,
      item.ingredient_name ??
        item.ingredientName ??
        item.material_name ??
        item.name ??
        '',
      item.unit ?? item.output_unit ?? item.uom ?? '',
      item.category ?? item.group_name ?? '',
      status.supplierDisplay,
      dishRefs,
      rawQty,
      factor,
      { f: `ROUND(I${excelRow}*J${excelRow},3)` },
      unitPrice,
      { f: `ROUND(K${excelRow}*L${excelRow},0)` },
      status.hasWarning ? status.warningText : 'Đạt chuẩn đối soát',
    ]);
  });

  const endDataRow = startDataRow + safeItems.length - 1;
  if (safeItems.length > 0) {
    aoaSheet1.push([
      '',
      '',
      '',
      'TỔNG CỘNG',
      '',
      '',
      '',
      `Tổng ${safeItems.length} dòng nguyên liệu`,
      { f: `SUM(I${startDataRow}:I${endDataRow})` },
      '',
      { f: `SUM(K${startDataRow}:K${endDataRow})` },
      '',
      { f: `SUM(M${startDataRow}:M${endDataRow})` },
      warningSummary.hasCriticalWarnings
        ? `Cần rà soát ${warningSummary.totalWarningItems} dòng cảnh báo trước khi chốt PO`
        : 'Sẵn sàng chốt PO',
    ]);
  } else {
    aoaSheet1.push([
      '',
      '',
      '',
      'KHÔNG CÓ DỮ LIỆU SUẤT ĂN / NGUYÊN LIỆU CHO NGÀY NÀY',
      '',
      '',
      '',
      meta?.note || '',
      0,
      1,
      0,
      0,
      0,
      'Kiểm tra đồng bộ thực đơn & báo suất HIS',
    ]);
  }

  const ws1 = xlsxLib.utils.aoa_to_sheet(aoaSheet1);
  ws1['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 18 },
    { wch: 32 },
    { wch: 10 },
    { wch: 18 },
    { wch: 26 },
    { wch: 36 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 34 },
  ];

  const lastRowSheet1 = aoaSheet1.length;
  for (let r = startDataRow; r <= lastRowSheet1; r += 1) {
    for (const colIdx of [8, 9, 10]) {
      const addr = xlsxLib.utils.encode_cell({ r: r - 1, c: colIdx });
      if (ws1[addr]) ws1[addr].z = '#,##0.000';
    }
    for (const colIdx of [11, 12]) {
      const addr = xlsxLib.utils.encode_cell({ r: r - 1, c: colIdx });
      if (ws1[addr]) ws1[addr].z = '#,##0';
    }
  }

  xlsxLib.utils.book_append_sheet(wb, ws1, 'Du_Tru_NL_Ngay');

  const sheet2HeaderRows = [
    [
      `CHI TIẾT ĐỊNH MỨC THEO NGÀY CHẾ BIẾN & THỰC ĐƠN: ${targetDate} (${targetDayLabelVi})`,
    ],
    [
      'Bao gồm món chính, nước hầm/xương/hành tây và rau gia vị (chanh, hành lá, mùi tàu...)',
    ],
    [
      'STT',
      'Ngày chế biến',
      'Khung giờ',
      'Mã chế độ ăn / Bữa',
      'Tên món ăn trong ngày',
      'Số suất',
      'Mã NL',
      'Tên nguyên liệu',
      'Nhóm thành phần',
      'Định mức / 1 suất',
      'ĐVT',
      'Tổng nhu cầu thành phần (ROUND)',
    ],
  ];

  const aoaSheet2 = [...sheet2HeaderRows];
  const s2StartRow = 4;
  safeBreakdowns.forEach((row, idx) => {
    const excelRow = s2StartRow + idx;
    const servings = Number(row.servings ?? row.portions ?? row.meal_count ?? 0);
    const bomQty = Number(
      row.bom_qty ?? row.qty_per_portion ?? row.qty_per_serving ?? 0
    );
    const divideFactor = Number(row.divide_factor ?? 1) || 1;
    const formulaExpr =
      divideFactor > 1
        ? `ROUND(F${excelRow}*J${excelRow}/${divideFactor},3)`
        : `ROUND(F${excelRow}*J${excelRow},3)`;

    aoaSheet2.push([
      idx + 1,
      row.menu_date ?? targetDate,
      row.window_code ?? row.time_slot ?? '',
      row.diet_code ?? row.meal_code ?? '',
      row.dish_name ?? '',
      servings,
      row.ingredient_code ?? row.material_code ?? '',
      row.ingredient_name ?? row.material_name ?? '',
      row.component_role ?? 'Thành phần món',
      bomQty,
      row.unit ?? row.output_unit ?? '',
      { f: formulaExpr },
    ]);
  });

  if (safeBreakdowns.length > 0) {
    const s2EndRow = s2StartRow + safeBreakdowns.length - 1;
    aoaSheet2.push([
      '',
      '',
      '',
      '',
      'TỔNG CỘNG CHI TIẾT',
      { f: `SUM(F${s2StartRow}:F${s2EndRow})` },
      '',
      '',
      '',
      '',
      '',
      { f: `SUM(L${s2StartRow}:L${s2EndRow})` },
    ]);
  }

  const ws2 = xlsxLib.utils.aoa_to_sheet(aoaSheet2);
  ws2['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 12 },
    { wch: 16 },
    { wch: 30 },
    { wch: 10 },
    { wch: 14 },
    { wch: 28 },
    { wch: 20 },
    { wch: 16 },
    { wch: 10 },
    { wch: 22 },
  ];
  xlsxLib.utils.book_append_sheet(wb, ws2, 'Chi_Tiet_Theo_Mon');

  if (warningSummary.hasCriticalWarnings) {
    const aoaSheet3 = [
      [
        `DANH SÁCH NGUYÊN LIỆU CẦN RÀ SOÁT MÃ CHUẨN / NHÀ CUNG CẤP - NGÀY ${targetDate}`,
      ],
      [
        'STT',
        'Mã NL hiện tại',
        'Phân loại',
        'Tên nguyên liệu',
        'SL dự kiến',
        'ĐVT',
        'Nhà cung cấp',
        'Chi tiết cảnh báo',
      ],
    ];

    warningSummary.warningRows.forEach((w, idx) => {
      aoaSheet3.push([
        idx + 1,
        w.ingredientCode,
        w.codeCategory,
        w.ingredientName,
        w.quantity,
        w.unit,
        w.supplierDisplay,
        w.warningText,
      ]);
    });

    const ws3 = xlsxLib.utils.aoa_to_sheet(aoaSheet3);
    ws3['!cols'] = [
      { wch: 6 },
      { wch: 16 },
      { wch: 18 },
      { wch: 32 },
      { wch: 14 },
      { wch: 10 },
      { wch: 24 },
      { wch: 44 },
    ];
    xlsxLib.utils.book_append_sheet(wb, ws3, 'Canh_Bao_Ma_NCC');
  }

  return { workbook: wb, warningSummary };
}

export function buildDailyIngredientExportFileName({
  targetDate,
  slotTime,
  hasWarnings,
}) {
  const safeSlot = String(slotTime || 'manual').replace(':', 'h');
  const flag = hasWarnings ? '_CAN_RA_SOAT_MA_NCC' : '';
  return `HNM_DuTru_NguyenLieu_${targetDate}_Ca_${safeSlot}${flag}.xlsx`;
}

export function triggerBrowserDownload(blob, fileName) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

export async function executeScheduledIngredientExport({
  config = {},
  slotInfo = null,
  triggerType = 'scheduled',
  now = new Date(),
  fetchDemandData,
  customBuildWorkbook = null,
  downloadFile = triggerBrowserDownload,
  xlsxLib = XLSX,
} = {}) {
  if (typeof fetchDemandData !== 'function') {
    throw new Error(
      'Thiếu hàm fetchDemandData để lấy dữ liệu nhu cầu nguyên liệu theo ngày.'
    );
  }

  const mergedConfig = { ...DEFAULT_AUTO_EXPORT_CONFIG, ...config };
  const vnNow = getVietnamDateInfo(now);
  const targetDay = slotInfo?.targetDate
    ? {
        dateStr: slotInfo.targetDate,
        dayLabelVi: slotInfo.targetDayLabelVi || '',
      }
    : addDaysToDateStr(vnNow.dateStr, mergedConfig.targetDayOffset);

  const targetDateInfo = addDaysToDateStr(targetDay.dateStr, 0);
  const runKey =
    slotInfo?.runKey || `${vnNow.dateStr}@manual-->${targetDateInfo.dateStr}`;

  const demandResult = await fetchDemandData({
    targetDate: targetDateInfo.dateStr,
    dayOfWeek: targetDateInfo.dayOfWeek,
    dayLabelVi: targetDateInfo.dayLabelVi,
    windowCodes: mergedConfig.windowCodes,
    includeSubIngredients: mergedConfig.includeSubIngredients,
  });

  const items = Array.isArray(demandResult?.items) ? demandResult.items : [];
  const dishBreakdowns = Array.isArray(demandResult?.dishBreakdowns)
    ? demandResult.dishBreakdowns
    : [];
  const warningSummary = summarizeIngredientWarnings(items);

  if (mergedConfig.skipIfEmpty && items.length === 0) {
    return {
      status: 'skipped',
      runKey,
      triggerType,
      executedAt: new Date(now).toISOString(),
      executedAtVn: `${vnNow.dateStr} ${vnNow.timeStr}`,
      targetDate: targetDateInfo.dateStr,
      targetDayLabelVi: targetDateInfo.dayLabelVi,
      slotTime: slotInfo?.slotTime || vnNow.timeStr,
      totalItems: 0,
      warningSummary,
      fileName: null,
      message: `Bỏ qua xuất ngày ${targetDateInfo.dateStr} vì chưa có dữ liệu y lệnh.`,
    };
  }

  if (mergedConfig.blockOnCriticalWarnings && warningSummary.hasCriticalWarnings) {
    return {
      status: 'blocked',
      runKey,
      triggerType,
      executedAt: new Date(now).toISOString(),
      executedAtVn: `${vnNow.dateStr} ${vnNow.timeStr}`,
      targetDate: targetDateInfo.dateStr,
      targetDayLabelVi: targetDateInfo.dayLabelVi,
      slotTime: slotInfo?.slotTime || vnNow.timeStr,
      totalItems: items.length,
      warningSummary,
      fileName: null,
      message: `Tạm chặn xuất tự động do còn ${warningSummary.tempCodeCount} mã tạm/nhóm và ${warningSummary.missingSupplierCount} dòng chưa gắn NCC.`,
    };
  }

  const payload = {
    targetDate: targetDateInfo.dateStr,
    targetDayLabelVi: targetDateInfo.dayLabelVi,
    generatedAtText: `${vnNow.dateStr} ${vnNow.timeStr} (VN)`,
    windowCodes: mergedConfig.windowCodes,
    items,
    dishBreakdowns,
    warningSummary,
    meta: demandResult?.meta || {},
  };

  let workbook;
  if (typeof customBuildWorkbook === 'function') {
    workbook = await customBuildWorkbook(payload);
  } else {
    workbook = buildDailyIngredientWorkbook(payload, { xlsxLib }).workbook;
  }

  const fileName = buildDailyIngredientExportFileName({
    targetDate: targetDateInfo.dateStr,
    slotTime: slotInfo?.slotTime || vnNow.timeStr,
    hasWarnings: warningSummary.hasCriticalWarnings,
  });

  const arrayBuffer = xlsxLib.write(workbook, {
    bookType: 'xlsx',
    type: 'array',
  });
  const blob =
    typeof Blob !== 'undefined'
      ? new Blob([arrayBuffer], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        })
      : null;

  let downloaded = false;
  if (
    mergedConfig.autoDownloadInBrowser &&
    blob &&
    typeof downloadFile === 'function'
  ) {
    downloaded = Boolean(downloadFile(blob, fileName));
  }

  return {
    status: 'success',
    runKey,
    triggerType,
    executedAt: new Date(now).toISOString(),
    executedAtVn: `${vnNow.dateStr} ${vnNow.timeStr}`,
    targetDate: targetDateInfo.dateStr,
    targetDayLabelVi: targetDateInfo.dayLabelVi,
    slotTime: slotInfo?.slotTime || vnNow.timeStr,
    totalItems: items.length,
    warningSummary,
    fileName,
    downloaded,
    blob,
    arrayBuffer,
    message: warningSummary.hasCriticalWarnings
      ? `Đã xuất ${fileName} (${warningSummary.totalWarningItems} dòng cảnh báo mã tạm/NCC).`
      : `Đã xuất ${fileName} thành công (${items.length} nguyên liệu đạt chuẩn).`,
  };
}

export function loadAutoExportConfig(
  storageKey = DEFAULT_AUTO_EXPORT_STORAGE_KEY,
  customStorage = null
) {
  const storage = resolveStorage(customStorage);
  if (!storage) return { ...DEFAULT_AUTO_EXPORT_CONFIG };
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return { ...DEFAULT_AUTO_EXPORT_CONFIG };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_AUTO_EXPORT_CONFIG,
      ...parsed,
      scheduleTimes: Array.isArray(parsed?.scheduleTimes)
        ? parsed.scheduleTimes.map(normalizeTimeHHMM).filter(Boolean)
        : [...DEFAULT_AUTO_EXPORT_CONFIG.scheduleTimes],
      windowCodes: Array.isArray(parsed?.windowCodes)
        ? parsed.windowCodes
        : [...DEFAULT_AUTO_EXPORT_CONFIG.windowCodes],
    };
  } catch {
    return { ...DEFAULT_AUTO_EXPORT_CONFIG };
  }
}

export function saveAutoExportConfig(
  config,
  storageKey = DEFAULT_AUTO_EXPORT_STORAGE_KEY,
  customStorage = null
) {
  const merged = { ...DEFAULT_AUTO_EXPORT_CONFIG, ...config };
  const storage = resolveStorage(customStorage);
  if (storage) {
    storage.setItem(storageKey, JSON.stringify(merged));
  }
  return merged;
}

export function loadAutoExportLogs(
  storageKey = DEFAULT_AUTO_EXPORT_LOGS_KEY,
  customStorage = null
) {
  const storage = resolveStorage(customStorage);
  if (!storage) return [];
  try {
    const raw = storage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendAutoExportLog(
  logEntry,
  {
    storageKey = DEFAULT_AUTO_EXPORT_LOGS_KEY,
    maxLogs = 30,
    customStorage = null,
  } = {}
) {
  const storage = resolveStorage(customStorage);
  const existing = loadAutoExportLogs(storageKey, storage);
  const serializable = {
    runKey: logEntry.runKey,
    status: logEntry.status,
    triggerType: logEntry.triggerType,
    executedAt: logEntry.executedAt,
    executedAtVn: logEntry.executedAtVn,
    targetDate: logEntry.targetDate,
    targetDayLabelVi: logEntry.targetDayLabelVi,
    slotTime: logEntry.slotTime,
    totalItems: logEntry.totalItems || 0,
    tempCodeCount: logEntry.warningSummary?.tempCodeCount || 0,
    missingSupplierCount: logEntry.warningSummary?.missingSupplierCount || 0,
    fileName: logEntry.fileName || null,
    message: logEntry.message || '',
  };

  const nextLogs = [
    serializable,
    ...existing.filter((x) => x.runKey !== serializable.runKey),
  ].slice(0, maxLogs);

  if (storage) {
    storage.setItem(storageKey, JSON.stringify(nextLogs));
  }
  return nextLogs;
}

export function loadWorkspaceState(
  workspaceKey = DEFAULT_AUTO_EXPORT_WORKSPACE_KEY,
  customStorage = null
) {
  const storage = resolveStorage(customStorage);
  const fallback = {
    ...DEFAULT_WORKSPACE_STATE,
    openSections: { ...DEFAULT_WORKSPACE_STATE.openSections },
  };
  if (!storage) return fallback;

  try {
    const raw = storage.getItem(workspaceKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_WORKSPACE_STATE,
      ...parsed,
      openSections: {
        ...DEFAULT_WORKSPACE_STATE.openSections,
        ...(parsed?.openSections || {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveWorkspaceState(
  workspaceState,
  workspaceKey = DEFAULT_AUTO_EXPORT_WORKSPACE_KEY,
  customStorage = null
) {
  const storage = resolveStorage(customStorage);
  const nextState = {
    ...DEFAULT_WORKSPACE_STATE,
    ...workspaceState,
    openSections: {
      ...DEFAULT_WORKSPACE_STATE.openSections,
      ...(workspaceState?.openSections || {}),
    },
    lastSavedAt: workspaceState?.lastSavedAt ?? new Date().toISOString(),
  };
  if (storage) {
    storage.setItem(workspaceKey, JSON.stringify(nextState));
  }
  return nextState;
}

export function resetWorkspaceState(
  workspaceKey = DEFAULT_AUTO_EXPORT_WORKSPACE_KEY,
  customStorage = null
) {
  const storage = resolveStorage(customStorage);
  if (storage) {
    storage.removeItem(workspaceKey);
  }
  return {
    ...DEFAULT_WORKSPACE_STATE,
    openSections: { ...DEFAULT_WORKSPACE_STATE.openSections },
  };
}

export function createAutoExportPoller({
  getConfig,
  getLogs,
  onDue,
  intervalMs = 30000,
} = {}) {
  let timerId = null;
  let isTicking = false;

  const tick = async () => {
    if (isTicking) return;
    isTicking = true;
    try {
      const config =
        typeof getConfig === 'function'
          ? getConfig()
          : DEFAULT_AUTO_EXPORT_CONFIG;
      const logs = typeof getLogs === 'function' ? getLogs() : [];
      const evaluation = evaluateScheduleDue(config, logs, new Date());
      if (evaluation.due && evaluation.dueSlot && typeof onDue === 'function') {
        await onDue(evaluation.dueSlot, evaluation);
      }
    } finally {
      isTicking = false;
    }
  };

  const start = () => {
    if (timerId) return;
    tick();
    timerId = setInterval(tick, intervalMs);
  };

  const stop = () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  };

  return { start, stop, tick };
}