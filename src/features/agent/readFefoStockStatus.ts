export type FefoSoftAlertLevel = 'INFO' | 'WARN_SOFT' | 'CRITICAL_SOFT';

export interface FefoSoftAlert {
  code: string;
  level: FefoSoftAlertLevel;
  message: string;
  /** Luôn giữ false: không chặn cứng luồng chia/phát suất ăn cho người bệnh */
  blocksPatientMealDelivery: false;
  suggestedAction: string;
}

export interface InventoryBatchRecord {
  id: string;
  ingredient_id: string;
  batch_code?: string | null;
  warehouse?: string | null;
  qty: number;
  expiry_date?: string | null;
  received_at?: string | null;
  unit_cost?: number | null;
  ingredient_name?: string | null;
  unit?: string | null;
  source_table?: 'hnm_inventory_batches' | 'inventory_batches' | 'UNKNOWN';
}

export interface ReadFefoStockStatusInput {
  ingredientId: string;
  warehouse?: string | null;
  referenceDateIso?: string;
  nearExpiryDays?: number;
  excludeExpiredFromAvailable?: boolean;
}

export interface FefoRankedBatch {
  fefoRank: number;
  id: string;
  ingredientId: string;
  batchCode: string | null;
  warehouse: string | null;
  qty: number;
  usableQty: number;
  expiryDate: string | null;
  daysToExpiry: number | null;
  isExpired: boolean;
  isNearExpiry: boolean;
  receivedAt: string | null;
  unitCost: number | null;
  unit: string | null;
}

export interface ReadFefoStockStatusOutput {
  toolName: 'read_fefo_stock_status';
  readOnly: true;
  checkedAtIso: string;
  referenceDate: string;
  ingredientId: string;
  ingredientName: string;
  warehouseFilter: string | null;
  nearExpiryDays: number;
  totalPositiveQty: number;
  totalUsableQty: number;
  expiredQty: number;
  rankedBatches: FefoRankedBatch[];
  alerts: FefoSoftAlert[];
  schemaNotes: string[];
}

export interface BomRequirementForFefoCheck {
  ingredientId: string;
  ingredientName?: string;
  requiredQty: number;
  unit?: string | null;
}

export interface BomFefoComparisonItem {
  ingredientId: string;
  ingredientName: string;
  unit: string | null;
  requiredQty: number;
  usableFefoQty: number;
  shortageQty: number;
  fefoStatus: ReadFefoStockStatusOutput;
}

export interface BomFefoComparisonOutput {
  toolName: 'compare_bom_with_fefo_readonly';
  readOnly: true;
  checkedAtIso: string;
  comparisons: BomFefoComparisonItem[];
  alerts: FefoSoftAlert[];
}

function round6(value: number): number {
  return Math.round((value + Number.EPSILON) * 1_000_000) / 1_000_000;
}

function parseDateToStartOfDayUtcMs(dateInput?: string | null): number | null {
  if (!dateInput || typeof dateInput !== 'string') return null;
  const trimmed = dateInput.trim();
  if (!trimmed) return null;

  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    const utcMs = Date.UTC(year, month - 1, day);
    const check = new Date(utcMs);
    if (
      check.getUTCFullYear() === year &&
      check.getUTCMonth() === month - 1 &&
      check.getUTCDate() === day
    ) {
      return utcMs;
    }
    return null;
  }

  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  const d = new Date(parsed);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

function parseTimestampMs(ts?: string | null): number | null {
  if (!ts || typeof ts !== 'string' || !ts.trim()) return null;
  const ms = Date.parse(ts.trim());
  return Number.isNaN(ms) ? null : ms;
}

function toIsoDateOnlyUtc(utcMs: number): string {
  return new Date(utcMs).toISOString().slice(0, 10);
}

/**
 * Sắp xếp lô theo nguyên tắc FEFO khớp với RPC:
 * expiry_date asc nulls last, received_at asc nulls last, id asc.
 */
export function sortBatchesFefo(batches: InventoryBatchRecord[]): InventoryBatchRecord[] {
  return [...batches].sort((a, b) => {
    const expA = parseDateToStartOfDayUtcMs(a.expiry_date);
    const expB = parseDateToStartOfDayUtcMs(b.expiry_date);

    if (expA !== null && expB !== null && expA !== expB) {
      return expA - expB;
    }
    if (expA !== null && expB === null) return -1;
    if (expA === null && expB !== null) return 1;

    const recA = parseTimestampMs(a.received_at);
    const recB = parseTimestampMs(b.received_at);

    if (recA !== null && recB !== null && recA !== recB) {
      return recA - recB;
    }
    if (recA !== null && recB === null) return -1;
    if (recA === null && recB !== null) return 1;

    return String(a.id).localeCompare(String(b.id), 'vi');
  });
}

/**
 * Công cụ chỉ đọc trạng thái lô tồn kho theo FEFO.
 * Không ghi/cập nhật/xóa lô hoặc gọi RPC xuất kho.
 */
export function buildReadFefoStockStatus(batches: InventoryBatchRecord[]) {
  return function read_fefo_stock_status(
    input: ReadFefoStockStatusInput
  ): ReadFefoStockStatusOutput {
    const ingredientId = (input.ingredientId || '').trim();
    const warehouseFilter = input.warehouse?.trim() ? input.warehouse.trim() : null;
    const nearExpiryDays =
      typeof input.nearExpiryDays === 'number' &&
      Number.isFinite(input.nearExpiryDays) &&
      input.nearExpiryDays >= 0
        ? Math.floor(input.nearExpiryDays)
        : 3;
    const excludeExpiredFromAvailable = input.excludeExpiredFromAvailable ?? true;

    const refDayMs =
      parseDateToStartOfDayUtcMs(input.referenceDateIso) ??
      parseDateToStartOfDayUtcMs(new Date().toISOString())!;
    const referenceDate = toIsoDateOnlyUtc(refDayMs);
    const msPerDay = 24 * 60 * 60 * 1000;

    const alerts: FefoSoftAlert[] = [];

    if (!ingredientId) {
      alerts.push({
        code: 'FEFO_MISSING_INGREDIENT_ID',
        level: 'WARN_SOFT',
        message: 'Chưa truyền mã nguyên liệu cần kiểm tra tồn kho FEFO.',
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Chọn nguyên liệu cần kiểm tra hoặc đối chiếu trực tiếp với kho/bếp; giữ luồng phát suất ăn bình thường.',
      });
    }

    const matchingBatches = batches.filter((b) => {
      const matchIng = String(b.ingredient_id || '').trim() === ingredientId;
      const matchWh = !warehouseFilter || String(b.warehouse || '').trim() === warehouseFilter;
      const positiveQty = typeof b.qty === 'number' && Number.isFinite(b.qty) && b.qty > 0;
      return matchIng && matchWh && positiveQty;
    });

    const sorted = sortBatchesFefo(matchingBatches);
    const firstMatch = sorted[0] ?? batches.find((b) => String(b.ingredient_id || '').trim() === ingredientId);
    const ingredientName = firstMatch?.ingredient_name?.trim() || ingredientId || 'Nguyên liệu chưa rõ tên';

    let totalPositiveQty = 0;
    let totalUsableQty = 0;
    let expiredQty = 0;

    const rankedBatches: FefoRankedBatch[] = sorted.map((b, idx) => {
      const qty = round6(b.qty);
      totalPositiveQty = round6(totalPositiveQty + qty);

      const expDayMs = parseDateToStartOfDayUtcMs(b.expiry_date);
      const daysToExpiry =
        expDayMs !== null ? Math.round((expDayMs - refDayMs) / msPerDay) : null;
      const isExpired = daysToExpiry !== null && daysToExpiry < 0;
      const isNearExpiry =
        daysToExpiry !== null && daysToExpiry >= 0 && daysToExpiry <= nearExpiryDays;

      let usableQty = qty;
      if (isExpired) {
        expiredQty = round6(expiredQty + qty);
        if (excludeExpiredFromAvailable) {
          usableQty = 0;
        }
        alerts.push({
          code: 'FEFO_BATCH_EXPIRED',
          level: 'CRITICAL_SOFT',
          message: `Lô ${b.batch_code || b.id} (${ingredientName}) đã quá hạn (${b.expiry_date}), tồn ${qty} ${b.unit || ''}.`,
          blocksPatientMealDelivery: false,
          suggestedAction:
            'Báo QA và Thủ kho tách kiểm tra lô quá hạn; cảnh báo mềm và không khóa cứng luồng phát suất ăn cho người bệnh.',
        });
      } else if (isNearExpiry) {
        alerts.push({
          code: 'FEFO_BATCH_NEAR_EXPIRY',
          level: 'WARN_SOFT',
          message: `Lô ${b.batch_code || b.id} (${ingredientName}) còn ${daysToExpiry} ngày đến hạn (${b.expiry_date}), tồn ${qty} ${b.unit || ''}.`,
          blocksPatientMealDelivery: false,
          suggestedAction:
            'Ưu tiên dùng trước theo thứ tự FEFO và theo dõi sát trong ca; không chặn phát suất ăn bệnh nhân.',
        });
      }

      totalUsableQty = round6(totalUsableQty + usableQty);

      return {
        fefoRank: idx + 1,
        id: b.id,
        ingredientId: b.ingredient_id,
        batchCode: b.batch_code ?? null,
        warehouse: b.warehouse ?? null,
        qty,
        usableQty,
        expiryDate: b.expiry_date ?? null,
        daysToExpiry,
        isExpired,
        isNearExpiry,
        receivedAt: b.received_at ?? null,
        unitCost: typeof b.unit_cost === 'number' ? b.unit_cost : null,
        unit: b.unit ?? null,
      };
    });

    if (ingredientId && rankedBatches.length === 0) {
      alerts.push({
        code: 'FEFO_NO_POSITIVE_BATCH',
        level: 'WARN_SOFT',
        message: `Không tìm thấy lô có tồn > 0 cho nguyên liệu "${ingredientName}"${warehouseFilter ? ` tại kho "${warehouseFilter}"` : ''}.`,
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Kiểm tra lại sổ kho/phiếu nhập/chuyển kho với Thủ kho và Kế toán kho; vẫn ưu tiên duy trì phục vụ suất ăn bệnh nhân.',
      });
    } else if (ingredientId && totalUsableQty <= 0) {
      alerts.push({
        code: 'FEFO_ZERO_USABLE_QTY',
        level: 'CRITICAL_SOFT',
        message: `Tổng số lượng khả dụng theo FEFO của "${ingredientName}" hiện bằng 0 (tồn quá hạn: ${expiredQty}).`,
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Báo ngay Bếp trưởng, Thủ kho và QA để điều phối phương án nguyên liệu; cảnh báo mềm, không khóa cứng suất ăn bệnh nhân.',
      });
    } else if (alerts.length === 0) {
      alerts.push({
        code: 'FEFO_STOCK_OK',
        level: 'INFO',
        message: `Đã kiểm tra ${rankedBatches.length} lô FEFO cho "${ingredientName}"; tồn khả dụng: ${totalUsableQty}.`,
        blocksPatientMealDelivery: false,
        suggestedAction: 'Ưu tiên xuất lần lượt theo thứ tự FEFO từ lô hạng 1.',
      });
    }

    return {
      toolName: 'read_fefo_stock_status',
      readOnly: true,
      checkedAtIso: new Date().toISOString(),
      referenceDate,
      ingredientId,
      ingredientName,
      warehouseFilter,
      nearExpiryDays,
      totalPositiveQty,
      totalUsableQty,
      expiredQty,
      rankedBatches,
      alerts,
      schemaNotes: [
        'UI kho (ExpiryWarningManager, StocktakeManager, WarehouseTransfer, v_hnm_stock_ledger) dùng hnm_inventory_batches & hnm_ingredients.',
        'RPC xuất kho (fn_process_export, fn_process_export_fefo_internal) ưu tiên expiry_date asc nulls last, received_at asc nulls last, id asc.',
        'Danh sách cột đầy đủ của hnm_inventory_batches và inventory_batches chưa được đối chiếu hết từ information_schema.columns ở lượt trước.',
      ],
    };
  };
}

/**
 * Hàm đối chiếu định mức nguyên liệu BOM với trạng thái lô FEFO ở chế độ chỉ đọc.
 * Chỉ phát cảnh báo mềm (blocksPatientMealDelivery: false), không tự động trừ kho.
 */
export function buildCompareBomWithFefoReadonly(batches: InventoryBatchRecord[]) {
  const readFefo = buildReadFefoStockStatus(batches);

  return function compare_bom_with_fefo_readonly(params: {
    requirements: BomRequirementForFefoCheck[];
    warehouse?: string | null;
    referenceDateIso?: string;
    nearExpiryDays?: number;
  }): BomFefoComparisonOutput {
    const alerts: FefoSoftAlert[] = [];
    const comparisons: BomFefoComparisonItem[] = [];

    for (const req of params.requirements) {
      const cleanIngId = (req.ingredientId || '').trim();
      const requiredQty =
        typeof req.requiredQty === 'number' && Number.isFinite(req.requiredQty) && req.requiredQty > 0
          ? round6(req.requiredQty)
          : 0;

      const fefoStatus = readFefo({
        ingredientId: cleanIngId,
        warehouse: params.warehouse,
        referenceDateIso: params.referenceDateIso,
        nearExpiryDays: params.nearExpiryDays,
        excludeExpiredFromAvailable: true,
      });

      const shortageQty = round6(Math.max(0, requiredQty - fefoStatus.totalUsableQty));
      const ingredientName =
        req.ingredientName?.trim() || fefoStatus.ingredientName || cleanIngId || 'Nguyên liệu chưa rõ tên';
      const unit = req.unit ?? fefoStatus.rankedBatches[0]?.unit ?? null;

      if (shortageQty > 0) {
        alerts.push({
          code: 'BOM_FEFO_SHORTAGE_SOFT',
          level: 'CRITICAL_SOFT',
          message: `Nguyên liệu "${ingredientName}" thiếu ${shortageQty} ${unit || ''} so với định mức (${requiredQty}) theo lô khả dụng FEFO (${fefoStatus.totalUsableQty}).`,
          blocksPatientMealDelivery: false,
          suggestedAction:
            'Báo Bếp trưởng, Thủ kho và Kế toán kho xử lý/bổ sung; cảnh báo mềm và không chặn phát suất ăn cho người bệnh.',
        });
      }

      for (const batchAlert of fefoStatus.alerts) {
        if (batchAlert.level !== 'INFO') {
          alerts.push(batchAlert);
        }
      }

      comparisons.push({
        ingredientId: cleanIngId,
        ingredientName,
        unit,
        requiredQty,
        usableFefoQty: fefoStatus.totalUsableQty,
        shortageQty,
        fefoStatus,
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        code: 'BOM_FEFO_COMPARISON_OK',
        level: 'INFO',
        message: `Đã đối chiếu ${comparisons.length} dòng định mức với tồn lô FEFO khả dụng; không phát hiện thiếu hụt hoặc cảnh báo hạn dùng.`,
        blocksPatientMealDelivery: false,
        suggestedAction: 'Thực hiện quy trình lập/kiểm tra phiếu xuất kho theo phân quyền hiện hành.',
      });
    }

    return {
      toolName: 'compare_bom_with_fefo_readonly',
      readOnly: true,
      checkedAtIso: new Date().toISOString(),
      comparisons,
      alerts,
    };
  };
}