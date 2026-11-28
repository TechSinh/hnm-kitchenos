export type SoftAlertLevel = 'INFO' | 'WARN_SOFT' | 'CRITICAL_SOFT';

export interface SoftAlert {
  code: string;
  level: SoftAlertLevel;
  message: string;
  /** Luôn giữ false cho luồng phát suất ăn bệnh nhân ở chế độ cảnh báo mềm */
  blocksPatientMealDelivery: false;
  suggestedAction?: string;
}

export interface AgentToolResult<T> {
  toolName: 'read_bom_requirements' | 'read_fefo_stock_status' | 'read_clinical_batch_overview';
  readOnly: true;
  checkedAtIso: string;
  data: T;
  alerts: SoftAlert[];
  unconfirmedFields?: string[];
}

export interface BomRequirementInput {
  dishId?: string;
  bomVersionId?: string;
  mealServings?: number;
}

export interface BomRequirementData {
  dishId: string | null;
  bomVersionId: string | null;
  mealServings: number;
  items: Array<{
    ingredientKey: string;
    ingredientName: string;
    requiredQty: number | null;
    unit: string | null;
  }>;
}

export interface FefoStockStatusInput {
  ingredientKeys?: string[];
  nearExpiryDays?: number;
}

export interface FefoStockStatusData {
  nearExpiryDays: number;
  batches: Array<{
    batchKey: string;
    ingredientKey: string;
    availableQty: number | null;
    unit: string | null;
    expiryDate: string | null;
    fefoRank: number | null;
  }>;
}

export interface ClinicalBatchOverviewInput {
  batchDate?: string;
  shiftCode?: string;
  streamCode?: string;
}

export interface ClinicalBatchOverviewData {
  batchDate: string | null;
  shiftCode: string | null;
  streamCode: string | null;
  totalOrders: number | null;
  totalBatches: number | null;
  notes: string[];
}

export interface ReadOnlyAgentDataSources {
  loadBomRequirements: (input: BomRequirementInput) => Promise<BomRequirementData>;
  loadFefoStockStatus: (input: FefoStockStatusInput) => Promise<FefoStockStatusData>;
  loadClinicalBatchOverview: (input: ClinicalBatchOverviewInput) => Promise<ClinicalBatchOverviewData>;
}

export function createKitchenReadOnlyAgentTools(sources: ReadOnlyAgentDataSources) {
  /**
   * 1. Đọc định mức nguyên liệu (BOM) theo món/phiên bản/số suất.
   * Chỉ đọc dữ liệu; cảnh báo khi thiếu dữ liệu định mức hoặc số suất không dương.
   */
  async function read_bom_requirements(
    input: BomRequirementInput
  ): Promise<AgentToolResult<BomRequirementData>> {
    const mealServings = typeof input.mealServings === 'number' ? input.mealServings : 0;
    const alerts: SoftAlert[] = [];

    if (mealServings <= 0) {
      alerts.push({
        code: 'BOM_SERVINGS_NOT_POSITIVE',
        level: 'WARN_SOFT',
        message: 'Số suất ăn đầu vào chưa lớn hơn 0; cần kiểm tra lại kế hoạch nấu trước khi cân chia.',
        blocksPatientMealDelivery: false,
        suggestedAction: 'Xác nhận số suất dự kiến trên kế hoạch ca trước khi tổng hợp khối lượng.',
      });
    }

    const data = await sources.loadBomRequirements({ ...input, mealServings });

    if (!data.items || data.items.length === 0) {
      alerts.push({
        code: 'BOM_ITEMS_EMPTY',
        level: 'WARN_SOFT',
        message: 'Chưa tìm thấy dòng định mức nguyên liệu cho truy vấn hiện tại.',
        blocksPatientMealDelivery: false,
        suggestedAction: 'Kiểm tra phiên bản BOM đã duyệt hoặc đối chiếu thực đơn với Bếp trưởng.',
      });
    }

    return {
      toolName: 'read_bom_requirements',
      readOnly: true,
      checkedAtIso: new Date().toISOString(),
      data,
      alerts,
    };
  }

  /**
   * 2. Đọc trạng thái lô tồn kho theo nguyên tắc FEFO và mức cảnh báo hạn dùng.
   * Chỉ đọc dữ liệu; nâng mức cảnh báo mềm theo ngày hết hạn nhưng không tự xuất/khóa suất ăn.
   */
  async function read_fefo_stock_status(
    input: FefoStockStatusInput = {}
  ): Promise<AgentToolResult<FefoStockStatusData>> {
    const nearExpiryDays =
      typeof input.nearExpiryDays === 'number' && input.nearExpiryDays >= 0
        ? input.nearExpiryDays
        : 3;
    const alerts: SoftAlert[] = [];
    const data = await sources.loadFefoStockStatus({
      ingredientKeys: input.ingredientKeys,
      nearExpiryDays,
    });

    const nowMs = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    for (const batch of data.batches) {
      if (typeof batch.availableQty === 'number' && batch.availableQty <= 0) {
        alerts.push({
          code: 'FEFO_BATCH_ZERO_QTY',
          level: 'WARN_SOFT',
          message: `Lô ${batch.batchKey} (${batch.ingredientKey}) có tồn khả dụng bằng 0 hoặc âm.`,
          blocksPatientMealDelivery: false,
          suggestedAction: 'Đối chiếu sổ kho/phiếu nhập-xuất trước khi lên lệnh xuất.',
        });
      }

      if (batch.expiryDate) {
        const expMs = Date.parse(batch.expiryDate);
        if (!Number.isNaN(expMs)) {
          const daysLeft = Math.ceil((expMs - nowMs) / dayMs);
          if (daysLeft < 0) {
            alerts.push({
              code: 'FEFO_BATCH_EXPIRED',
              level: 'CRITICAL_SOFT',
              message: `Lô ${batch.batchKey} (${batch.ingredientKey}) đã quá hạn sử dụng (${batch.expiryDate}).`,
              blocksPatientMealDelivery: false,
              suggestedAction: 'Tách lô cảnh báo mềm, báo QA & Thủ kho kiểm tra ngay; không chặn luồng phát suất bệnh nhân.',
            });
          } else if (daysLeft <= nearExpiryDays) {
            alerts.push({
              code: 'FEFO_BATCH_NEAR_EXPIRY',
              level: 'WARN_SOFT',
              message: `Lô ${batch.batchKey} (${batch.ingredientKey}) còn ${daysLeft} ngày đến hạn (${batch.expiryDate}).`,
              blocksPatientMealDelivery: false,
              suggestedAction: 'Ưu tiên xếp thứ tự FEFO và theo dõi sát trong ca.',
            });
          }
        }
      }
    }

    if (alerts.length === 0) {
      alerts.push({
        code: 'FEFO_STATUS_OK',
        level: 'INFO',
        message: 'Đã kiểm tra trạng thái lô FEFO; không phát hiện cảnh báo hạn dùng hoặc tồn kho bất thường.',
        blocksPatientMealDelivery: false,
      });
    }

    return {
      toolName: 'read_fefo_stock_status',
      readOnly: true,
      checkedAtIso: new Date().toISOString(),
      data,
      alerts,
    };
  }

  /**
   * 3. Đọc tổng quan lô chế biến và đơn suất ăn bệnh lý/lâm sàng.
   * Chỉ đọc dữ liệu; ưu tiên giữ liên tục việc phục vụ suất ăn bệnh nhân với cảnh báo mềm.
   */
  async function read_clinical_batch_overview(
    input: ClinicalBatchOverviewInput = {}
  ): Promise<AgentToolResult<ClinicalBatchOverviewData>> {
    const data = await sources.loadClinicalBatchOverview(input);
    const alerts: SoftAlert[] = [];

    if ((data.totalOrders ?? 0) > 0 && (data.totalBatches ?? 0) === 0) {
      alerts.push({
        code: 'CLINICAL_ORDERS_WITHOUT_BATCH',
        level: 'WARN_SOFT',
        message: 'Có đơn suất ăn bệnh lý nhưng chưa ghi nhận lô/mẻ chế biến tương ứng.',
        blocksPatientMealDelivery: false,
        suggestedAction: 'Rà soát tiến độ chế biến cùng Bếp trưởng và QA; vẫn giữ luồng phát suất bệnh nhân thông suốt.',
      });
    } else {
      alerts.push({
        code: 'CLINICAL_BATCH_OVERVIEW_OK',
        level: 'INFO',
        message: 'Đã tải tổng quan lô chế biến và đơn suất ăn bệnh lý.',
        blocksPatientMealDelivery: false,
      });
    }

    return {
      toolName: 'read_clinical_batch_overview',
      readOnly: true,
      checkedAtIso: new Date().toISOString(),
      data,
      alerts,
    };
  }

  return {
    read_bom_requirements,
    read_fefo_stock_status,
    read_clinical_batch_overview,
  };
}