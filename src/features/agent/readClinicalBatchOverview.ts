export type ClinicalSoftAlertLevel = 'INFO' | 'WARN_SOFT' | 'CRITICAL_SOFT';

export interface ClinicalSoftAlert {
  code: string;
  level: ClinicalSoftAlertLevel;
  message: string;
  /** Luôn giữ false: không chặn cứng luồng chia/phát suất ăn cho người bệnh */
  blocksPatientMealDelivery: false;
  suggestedAction: string;
}

export interface TherapeuticOrderRecord {
  id: string;
  order_date?: string | null;
  meal_session?: string | null;
  diet_code?: string | null;
  hospital_diet_code?: string | null;
  status?: string | null;
  quantity?: number | null;
  unit_price?: number | null;
  total_price?: number | null;
  production_batch_id?: string | null;
  patient_pid?: string | null;
  patient_name?: string | null;
  department?: string | null;
  room_bed?: string | null;
  doctor?: string | null;
  diagnosis?: string | null;
  formula?: string | null;
  nutrition_info?: string | null;
  details?: string | null;
  notes?: string | null;
  ticket_number?: string | null;
  order_key?: string | null;
}

export interface ProductionBatchRecord {
  batch_id: string;
  dish_name: string;
  name?: string | null;
  phase?: string | null;
  target_qty: number;
  delivered_qty: number;
  quantity?: number | null;
  qty?: number | null;
  unit?: string | null;
  status: string;
  deadline?: string | null;
  batch_date: string;
  estimated_cost: number;
  therapeutic_meal_session?: string | null;
  therapeutic_diet_code?: string | null;
  therapeutic_recipe_id?: string | null;
  therapeutic_group_revision: number;
  delivery_idempotency_key?: string | null;
  batch_code?: string | null;
}

export interface ReadClinicalBatchOverviewInput {
  orderDate?: string | null;
  batchDate?: string | null;
  mealSession?: string | null;
  department?: string | null;
  dietCode?: string | null;
  therapeuticOnly?: boolean;
}

export interface DepartmentOrderSummary {
  department: string;
  orderCount: number;
  totalServings: number;
  unlinkedBatchOrders: number;
}

export interface BatchProgressSummary {
  batchId: string;
  batchCode: string | null;
  dishName: string;
  batchDate: string;
  phase: string | null;
  status: string;
  targetQty: number;
  deliveredQty: number;
  remainingQty: number;
  linkedOrderCount: number;
  linkedOrderServings: number;
  therapeuticDietCode: string | null;
  therapeuticMealSession: string | null;
}

export interface ReadClinicalBatchOverviewOutput {
  toolName: 'read_clinical_batch_overview';
  readOnly: true;
  checkedAtIso: string;
  filters: {
    orderDate: string | null;
    batchDate: string | null;
    mealSession: string | null;
    department: string | null;
    dietCode: string | null;
    therapeuticOnly: boolean;
  };
  totals: {
    orderCount: number;
    totalOrderServings: number;
    unlinkedBatchOrders: number;
    batchCount: number;
    totalTargetQty: number;
    totalDeliveredQty: number;
    totalRemainingQty: number;
  };
  byDepartment: DepartmentOrderSummary[];
  batches: BatchProgressSummary[];
  alerts: ClinicalSoftAlert[];
  schemaNotes: string[];
}

function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

function normalizeDateOnly(val?: string | null): string | null {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  return match ? match[1] : trimmed;
}

function normalizeStr(val?: string | null): string | null {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed ? trimmed : null;
}

/**
 * Công cụ chỉ đọc tổng quan lô chế biến và đơn suất ăn bệnh lý.
 * Không thực hiện bất kỳ thao tác ghi, cập nhật trạng thái đơn/lô hay can thiệp giao nhận.
 */
export function buildReadClinicalBatchOverview(params: {
  orders: TherapeuticOrderRecord[];
  batches: ProductionBatchRecord[];
}) {
  return function read_clinical_batch_overview(
    input: ReadClinicalBatchOverviewInput = {}
  ): ReadClinicalBatchOverviewOutput {
    const orderDateFilter = normalizeDateOnly(input.orderDate ?? input.batchDate);
    const batchDateFilter = normalizeDateOnly(input.batchDate ?? input.orderDate);
    const mealSessionFilter = normalizeStr(input.mealSession);
    const departmentFilter = normalizeStr(input.department);
    const dietCodeFilter = normalizeStr(input.dietCode);
    const therapeuticOnly = input.therapeuticOnly ?? false;

    const alerts: ClinicalSoftAlert[] = [];

    const filteredOrders = params.orders.filter((order) => {
      if (orderDateFilter && normalizeDateOnly(order.order_date) !== orderDateFilter) {
        return false;
      }
      if (mealSessionFilter) {
        const s = normalizeStr(order.meal_session);
        if (!s || s.toLowerCase() !== mealSessionFilter.toLowerCase()) return false;
      }
      if (departmentFilter) {
        const d = normalizeStr(order.department);
        if (!d || d.toLowerCase() !== departmentFilter.toLowerCase()) return false;
      }
      if (dietCodeFilter) {
        const dc = normalizeStr(order.diet_code);
        const hdc = normalizeStr(order.hospital_diet_code);
        const target = dietCodeFilter.toLowerCase();
        if (dc?.toLowerCase() !== target && hdc?.toLowerCase() !== target) return false;
      }
      return true;
    });

    const filteredBatches = params.batches.filter((batch) => {
      if (batchDateFilter && normalizeDateOnly(batch.batch_date) !== batchDateFilter) {
        return false;
      }
      if (mealSessionFilter) {
        const bs = normalizeStr(batch.therapeutic_meal_session);
        if (bs && bs.toLowerCase() !== mealSessionFilter.toLowerCase()) return false;
      }
      if (dietCodeFilter) {
        const bdc = normalizeStr(batch.therapeutic_diet_code);
        if (!bdc || bdc.toLowerCase() !== dietCodeFilter.toLowerCase()) return false;
      }
      if (therapeuticOnly) {
        const isTherapeutic = Boolean(
          batch.therapeutic_diet_code ||
            batch.therapeutic_meal_session ||
            batch.therapeutic_recipe_id ||
            (typeof batch.therapeutic_group_revision === 'number' &&
              batch.therapeutic_group_revision > 0)
        );
        if (!isTherapeutic) return false;
      }
      return true;
    });

    const deptMap = new Map<string, DepartmentOrderSummary>();
    const batchOrderStats = new Map<
      string,
      { linkedOrderCount: number; linkedOrderServings: number }
    >();

    let totalOrderServings = 0;
    let unlinkedBatchOrders = 0;

    for (const order of filteredOrders) {
      const dept = normalizeStr(order.department) || 'Chưa rõ khoa/phòng';
      const qty =
        typeof order.quantity === 'number' && Number.isFinite(order.quantity) && order.quantity > 0
          ? order.quantity
          : 1;

      totalOrderServings += qty;

      const hasBatch = Boolean(normalizeStr(order.production_batch_id));
      if (!hasBatch) {
        unlinkedBatchOrders += 1;
      } else {
        const bId = String(order.production_batch_id).trim();
        const prev = batchOrderStats.get(bId) ?? {
          linkedOrderCount: 0,
          linkedOrderServings: 0,
        };
        prev.linkedOrderCount += 1;
        prev.linkedOrderServings = round3(prev.linkedOrderServings + qty);
        batchOrderStats.set(bId, prev);
      }

      const currentDept = deptMap.get(dept) ?? {
        department: dept,
        orderCount: 0,
        totalServings: 0,
        unlinkedBatchOrders: 0,
      };
      currentDept.orderCount += 1;
      currentDept.totalServings = round3(currentDept.totalServings + qty);
      if (!hasBatch) {
        currentDept.unlinkedBatchOrders += 1;
      }
      deptMap.set(dept, currentDept);
    }

    let totalTargetQty = 0;
    let totalDeliveredQty = 0;
    let totalRemainingQty = 0;

    const batches: BatchProgressSummary[] = filteredBatches.map((b) => {
      const targetQty =
        typeof b.target_qty === 'number' && Number.isFinite(b.target_qty) ? b.target_qty : 0;
      const deliveredQty =
        typeof b.delivered_qty === 'number' && Number.isFinite(b.delivered_qty)
          ? b.delivered_qty
          : 0;
      const remainingQty = round3(Math.max(0, targetQty - deliveredQty));

      totalTargetQty = round3(totalTargetQty + targetQty);
      totalDeliveredQty = round3(totalDeliveredQty + deliveredQty);
      totalRemainingQty = round3(totalRemainingQty + remainingQty);

      if (deliveredQty > targetQty && targetQty > 0) {
        alerts.push({
          code: 'CLINICAL_BATCH_OVER_DELIVERED',
          level: 'WARN_SOFT',
          message: `Lô ${b.batch_code || b.batch_id} (${b.dish_name}) có số lượng đã giao (${deliveredQty}) vượt mục tiêu (${targetQty}).`,
          blocksPatientMealDelivery: false,
          suggestedAction:
            'Đối chiếu phiếu giao và đơn bệnh lý cùng Bếp trưởng/QA; không chặn luồng phát suất ăn cho người bệnh.',
        });
      }

      const linked = batchOrderStats.get(String(b.batch_id).trim()) ?? {
        linkedOrderCount: 0,
        linkedOrderServings: 0,
      };

      return {
        batchId: b.batch_id,
        batchCode: b.batch_code ?? null,
        dishName: b.dish_name || b.name || b.batch_id,
        batchDate: b.batch_date,
        phase: b.phase ?? null,
        status: b.status,
        targetQty: round3(targetQty),
        deliveredQty: round3(deliveredQty),
        remainingQty,
        linkedOrderCount: linked.linkedOrderCount,
        linkedOrderServings: linked.linkedOrderServings,
        therapeuticDietCode: b.therapeutic_diet_code ?? null,
        therapeuticMealSession: b.therapeutic_meal_session ?? null,
      };
    });

    if (filteredOrders.length > 0 && unlinkedBatchOrders > 0) {
      alerts.push({
        code: 'CLINICAL_ORDERS_UNLINKED_BATCH',
        level: 'WARN_SOFT',
        message: `Có ${unlinkedBatchOrders}/${filteredOrders.length} đơn suất ăn bệnh lý chưa gắn production_batch_id.`,
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Rà soát phân lô chế biến với Bếp trưởng và tổ chia suất; giữ cảnh báo mềm, tuyệt đối không khóa cứng phát suất ăn cho người bệnh.',
      });
    }

    if (filteredOrders.length > 0 && filteredBatches.length === 0) {
      alerts.push({
        code: 'CLINICAL_ORDERS_NO_BATCH_FOUND',
        level: 'CRITICAL_SOFT',
        message: `Có ${filteredOrders.length} đơn suất ăn bệnh lý nhưng không tìm thấy lô chế biến phù hợp bộ lọc hiện tại.`,
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Báo ngay Bếp trưởng, QA và bộ phận điều phối ca trực để kiểm tra lô chế biến; không chặn việc giao/phát suất ăn cho người bệnh.',
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        code: 'CLINICAL_BATCH_OVERVIEW_OK',
        level: 'INFO',
        message: `Đã tổng hợp ${filteredOrders.length} đơn (${totalOrderServings} suất) và ${batches.length} lô chế biến.`,
        blocksPatientMealDelivery: false,
        suggestedAction: 'Tiếp tục theo dõi tiến độ chế biến và bàn giao theo ca trực.',
      });
    }

    return {
      toolName: 'read_clinical_batch_overview',
      readOnly: true,
      checkedAtIso: new Date().toISOString(),
      filters: {
        orderDate: orderDateFilter,
        batchDate: batchDateFilter,
        mealSession: mealSessionFilter,
        department: departmentFilter,
        dietCode: dietCodeFilter,
        therapeuticOnly,
      },
      totals: {
        orderCount: filteredOrders.length,
        totalOrderServings: round3(totalOrderServings),
        unlinkedBatchOrders,
        batchCount: batches.length,
        totalTargetQty,
        totalDeliveredQty,
        totalRemainingQty,
      },
      byDepartment: Array.from(deptMap.values()).sort((a, b) =>
        a.department.localeCompare(b.department, 'vi')
      ),
      batches,
      alerts,
      schemaNotes: [
        'Khớp cột hnm_therapeutic_orders (id, order_date, meal_session, diet_code, hospital_diet_code, status, quantity, production_batch_id, department...).',
        'Khớp cột production_batches (batch_id, dish_name, phase, target_qty, delivered_qty, status, batch_date, therapeutic_meal_session, therapeutic_diet_code, therapeutic_recipe_id, therapeutic_group_revision...).',
        'Các giá trị enum cụ thể của status, meal_session, phase cần đối chiếu thêm từ dữ liệu hoặc RPC khi lọc sâu.',
      ],
    };
  };
}