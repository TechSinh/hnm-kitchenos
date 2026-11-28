export type BomSoftAlertLevel = 'INFO' | 'WARN_SOFT' | 'CRITICAL_SOFT';

export interface BomSoftAlert {
  code: string;
  level: BomSoftAlertLevel;
  message: string;
  /** Luôn giữ false: không chặn cứng luồng chia/phát suất ăn cho người bệnh */
  blocksPatientMealDelivery: false;
  suggestedAction: string;
}

export interface DishBomSnapshotDish {
  dish_id: string;
  dish_name: string | null;
  name: string | null;
}

export interface DishBomSnapshotIngredient {
  ingredient_id: string;
  item_name: string;
  unit: string;
}

export interface DishBomSnapshotVersion {
  id: string;
  dish_id: string;
  version: number;
  status: 'DRAFT' | 'APPROVED' | 'SUPERSEDED';
  created_by: string;
  created_at: string;
  approved_by: string | null;
  approved_at: string | null;
}

export interface DishBomSnapshotItem {
  bom_version_id: string;
  ingredient_id: string;
  quantity_per_serving: number;
  unit: string;
  waste_percent: number;
}

export interface DishBomSnapshot {
  dishes: DishBomSnapshotDish[];
  ingredients: DishBomSnapshotIngredient[];
  versions: DishBomSnapshotVersion[];
  items: DishBomSnapshotItem[];
}

export interface ReadBomRequirementsInput {
  dishId: string;
  servings: number;
  preferredStatus?: 'APPROVED' | 'DRAFT' | 'LATEST';
}

export interface BomCalculatedLine {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  quantityPerServing: number;
  wastePercent: number;
  netQuantity: number;
  grossQuantityWithWaste: number;
}

export interface ReadBomRequirementsOutput {
  toolName: 'read_bom_requirements';
  readOnly: true;
  checkedAtIso: string;
  dishId: string;
  dishName: string;
  servings: number;
  selectedVersion: DishBomSnapshotVersion | null;
  items: BomCalculatedLine[];
  alerts: BomSoftAlert[];
  schemaNotes: string[];
}

function round6(value: number): number {
  return Math.round((value + Number.EPSILON) * 1_000_000) / 1_000_000;
}

/**
 * Công cụ chỉ đọc định mức BOM từ snapshot của DishBomManager.
 * Không thực hiện bất kỳ thao tác ghi hoặc gọi RPC tạo/duyệt BOM nào.
 */
export function buildReadBomRequirementsFromSnapshot(snapshot: DishBomSnapshot) {
  return function read_bom_requirements(
    input: ReadBomRequirementsInput
  ): ReadBomRequirementsOutput {
    const alerts: BomSoftAlert[] = [];
    const cleanDishId = input.dishId.trim();
    const servings = Number.isFinite(input.servings) ? input.servings : 0;
    const preferredStatus = input.preferredStatus ?? 'APPROVED';

    const dish = snapshot.dishes.find((d) => d.dish_id === cleanDishId) ?? null;
    const dishName = dish?.dish_name || dish?.name || cleanDishId || 'Món chưa rõ tên';

    if (!cleanDishId || !dish) {
      alerts.push({
        code: 'BOM_DISH_NOT_FOUND',
        level: 'WARN_SOFT',
        message: `Không tìm thấy món "${cleanDishId || '(trống)'}" trong danh sách snapshot BOM.`,
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Kiểm tra mã món trên thực đơn ca trực và đối chiếu Bếp trưởng; giữ luồng phục vụ suất ăn bình thường.',
      });
    }

    if (servings <= 0) {
      alerts.push({
        code: 'BOM_SERVINGS_INVALID',
        level: 'WARN_SOFT',
        message: `Số suất (${servings}) chưa lớn hơn 0 để quy đổi định mức nguyên liệu.`,
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Nhập số suất dự kiến (> 0) hoặc dùng số suất thực tế trên phiếu chia suất để kiểm tra định lượng.',
      });
    }

    const dishVersions = [...snapshot.versions]
      .filter((v) => v.dish_id === cleanDishId)
      .sort((a, b) => b.version - a.version);

    let selectedVersion: DishBomSnapshotVersion | null = null;
    if (preferredStatus === 'APPROVED') {
      selectedVersion = dishVersions.find((v) => v.status === 'APPROVED') ?? null;
      if (!selectedVersion && dishVersions.length > 0) {
        selectedVersion = dishVersions[0];
        alerts.push({
          code: 'BOM_NO_APPROVED_VERSION',
          level: 'WARN_SOFT',
          message: `Món "${dishName}" chưa có phiên bản BOM trạng thái APPROVED; đang tham chiếu phiên bản v${selectedVersion.version} (${selectedVersion.status}).`,
          blocksPatientMealDelivery: false,
          suggestedAction:
            'Đề nghị Bếp trưởng/QA rà soát và duyệt phiên bản BOM chính thức; không chặn phát suất ăn bệnh nhân.',
        });
      }
    } else if (preferredStatus === 'DRAFT') {
      selectedVersion = dishVersions.find((v) => v.status === 'DRAFT') ?? dishVersions[0] ?? null;
    } else {
      selectedVersion = dishVersions[0] ?? null;
    }

    if (!selectedVersion) {
      alerts.push({
        code: 'BOM_VERSION_MISSING',
        level: 'CRITICAL_SOFT',
        message: `Món "${dishName}" chưa có phiên bản BOM nào trong hệ thống.`,
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Báo Bếp trưởng và QA lập định mức BOM cho món này; vẫn duy trì phục vụ suất ăn cho người bệnh.',
      });
      return {
        toolName: 'read_bom_requirements',
        readOnly: true,
        checkedAtIso: new Date().toISOString(),
        dishId: cleanDishId,
        dishName,
        servings,
        selectedVersion: null,
        items: [],
        alerts,
        schemaNotes: [
          'DishBomManager dùng RPC fn_get_dish_bom_snapshot và ghi nguyên liệu vào hnm_ingredients.',
          'bom_schema_preflight.sql kiểm tra các bảng dishes, ingredients, inventory_batches, dish_bom_versions, dish_bom_items.',
        ],
      };
    }

    const versionItems = snapshot.items.filter(
      (item) => item.bom_version_id === selectedVersion!.id
    );

    if (versionItems.length === 0) {
      alerts.push({
        code: 'BOM_ITEMS_EMPTY',
        level: 'CRITICAL_SOFT',
        message: `Phiên bản BOM v${selectedVersion.version} của "${dishName}" không có dòng nguyên liệu nào.`,
        blocksPatientMealDelivery: false,
        suggestedAction:
          'Kiểm tra lại dữ liệu định mức phiên bản BOM với Bếp trưởng; không khóa cứng suất ăn bệnh nhân.',
      });
    }

    const items: BomCalculatedLine[] = versionItems.map((item) => {
      const ing = snapshot.ingredients.find((i) => i.ingredient_id === item.ingredient_id);
      const ingredientName = ing?.item_name || item.ingredient_id;
      const unit = item.unit || ing?.unit || '';
      const validServings = servings > 0 ? servings : 0;
      const netQuantity = round6(item.quantity_per_serving * validServings);
      const grossQuantityWithWaste = round6(
        netQuantity * (1 + Math.max(0, item.waste_percent) / 100)
      );

      if (!unit) {
        alerts.push({
          code: 'BOM_MISSING_UNIT',
          level: 'WARN_SOFT',
          message: `Nguyên liệu "${ingredientName}" thiếu đơn vị tính.`,
          blocksPatientMealDelivery: false,
          suggestedAction: 'Đối chiếu đơn vị tính trong danh mục nguyên liệu và phiếu kho.',
        });
      }

      return {
        ingredientId: item.ingredient_id,
        ingredientName,
        unit,
        quantityPerServing: item.quantity_per_serving,
        wastePercent: item.waste_percent,
        netQuantity,
        grossQuantityWithWaste,
      };
    });

    if (alerts.length === 0) {
      alerts.push({
        code: 'BOM_READ_OK',
        level: 'INFO',
        message: `Đã tính định mức BOM v${selectedVersion.version} cho ${servings} suất món "${dishName}".`,
        blocksPatientMealDelivery: false,
        suggestedAction: 'Đối chiếu khối lượng gộp hao hụt với tồn kho FEFO trước khi xuất kho.',
      });
    }

    return {
      toolName: 'read_bom_requirements',
      readOnly: true,
      checkedAtIso: new Date().toISOString(),
      dishId: cleanDishId,
      dishName,
      servings,
      selectedVersion,
      items,
      alerts,
      schemaNotes: [
        'DishBomManager dùng RPC fn_get_dish_bom_snapshot và ghi nguyên liệu vào hnm_ingredients.',
        'bom_schema_preflight.sql kiểm tra các bảng dishes, ingredients, inventory_batches, dish_bom_versions, dish_bom_items.',
      ],
    };
  };
}
