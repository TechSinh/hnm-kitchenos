import { supabase } from '../lib/supabase';
import { errorMessage } from '../utils/errorMessage';

export type FoodCostRow = {
  dish_id: string;
  dish_name: string | null;
  name: string | null;
  selling_price: number | null;
  target_food_cost_pct: number | null;
  approved_bom_id: string | null;
  approved_bom_version: number | null;
  cost_per_serving: number;
  food_cost_pct: number | null;
  line_count: number;
};

export type ForecastEntry = {
  id: string;
  forecast_date: string;
  dish_id: string;
  expected_servings: number;
  actual_servings: number | null;
  source: 'MANUAL' | 'POS' | 'CONTRACT';
  note: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type PriceHistoryEntry = {
  id: string;
  ingredient_id: string;
  price: number;
  effective_date: string;
  supplier_id: string | null;
  invoice_ref: string | null;
  note: string | null;
  created_by: string;
  created_at: string;
};

export type IngredientNeedRow = {
  ingredient_id: string;
  item_name: string;
  unit: string;
  effective_price: number;
  required_quantity: number;
  required_cost: number;
};

export type FoodCostSnapshot = {
  generated_at: string;
  core: FoodCostRow[];
  forecast: ForecastEntry[];
  price_history: PriceHistoryEntry[];
};

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNullableText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function parseFoodCostRow(entry: unknown): FoodCostRow {
  const row = entry as Record<string, unknown>;
  return {
    dish_id: asText(row.dish_id),
    dish_name: asNullableText(row.dish_name),
    name: asNullableText(row.name),
    selling_price: asNumber(row.selling_price),
    target_food_cost_pct: asNumber(row.target_food_cost_pct),
    approved_bom_id: asNullableText(row.approved_bom_id),
    approved_bom_version: asNumber(row.approved_bom_version),
    cost_per_serving: asNumber(row.cost_per_serving) ?? 0,
    food_cost_pct: asNumber(row.food_cost_pct),
    line_count: asNumber(row.line_count) ?? 0,
  };
}

function parseForecastEntry(entry: unknown): ForecastEntry {
  const row = entry as Record<string, unknown>;
  const sourceRaw = asText(row.source);
  const source: ForecastEntry['source'] =
    sourceRaw === 'POS' || sourceRaw === 'CONTRACT' ? sourceRaw : 'MANUAL';
  return {
    id: asText(row.id),
    forecast_date: asText(row.forecast_date),
    dish_id: asText(row.dish_id),
    expected_servings: asNumber(row.expected_servings) ?? 0,
    actual_servings: asNumber(row.actual_servings),
    source,
    note: asNullableText(row.note),
    created_by: asText(row.created_by),
    created_at: asText(row.created_at),
    updated_at: asText(row.updated_at),
  };
}

function parsePriceHistoryEntry(entry: unknown): PriceHistoryEntry {
  const row = entry as Record<string, unknown>;
  return {
    id: asText(row.id),
    ingredient_id: asText(row.ingredient_id),
    price: asNumber(row.price) ?? 0,
    effective_date: asText(row.effective_date),
    supplier_id: asNullableText(row.supplier_id),
    invoice_ref: asNullableText(row.invoice_ref),
    note: asNullableText(row.note),
    created_by: asText(row.created_by),
    created_at: asText(row.created_at),
  };
}

function parseIngredientNeedRow(entry: unknown): IngredientNeedRow {
  const row = entry as Record<string, unknown>;
  return {
    ingredient_id: asText(row.ingredient_id),
    item_name: asText(row.item_name),
    unit: asText(row.unit),
    effective_price: asNumber(row.effective_price) ?? 0,
    required_quantity: asNumber(row.required_quantity) ?? 0,
    required_cost: asNumber(row.required_cost) ?? 0,
  };
}

export async function getFoodCostSnapshot(): Promise<FoodCostSnapshot> {
  const { data, error } = await supabase.rpc('fn_get_food_cost_snapshot');
  if (error) throw new Error(errorMessage(error));
  if (!data || typeof data !== 'object') {
    throw new Error('Snapshot Food Cost không hợp lệ.');
  }

  const raw = data as Record<string, unknown>;
  const core = Array.isArray(raw.core) ? raw.core : [];
  const forecast = Array.isArray(raw.forecast) ? raw.forecast : [];
  const priceHistory = Array.isArray(raw.price_history) ? raw.price_history : [];

  return {
    generated_at: asText(raw.generated_at),
    core: core.map(parseFoodCostRow),
    forecast: forecast.map(parseForecastEntry),
    price_history: priceHistory.map(parsePriceHistoryEntry),
  };
}

export async function updateDishPricing(
  dishId: string,
  sellingPrice: number | null,
  targetFoodCostPct: number | null,
): Promise<void> {
  if (!dishId) throw new Error('Thiếu mã món ăn để cập nhật giá bán.');
  const { error } = await supabase.rpc('fn_update_dish_pricing', {
    p_dish_id: dishId,
    p_selling_price: sellingPrice,
    p_target_food_cost_pct: targetFoodCostPct,
  });
  if (error) throw new Error(errorMessage(error));
}

export async function upsertMenuForecast(input: {
  forecastDate: string;
  dishId: string;
  expectedServings: number;
  note?: string | null;
}): Promise<string> {
  if (!input.forecastDate) throw new Error('Thiếu ngày dự báo.');
  if (!input.dishId) throw new Error('Thiếu mã món ăn.');
  if (!Number.isInteger(input.expectedServings) || input.expectedServings < 0) {
    throw new Error('Số suất dự báo phải là số nguyên không âm.');
  }
  const { data, error } = await supabase.rpc('fn_upsert_menu_forecast', {
    p_forecast_date: input.forecastDate,
    p_dish_id: input.dishId,
    p_expected_servings: input.expectedServings,
    p_note: input.note ?? null,
  });
  if (error) throw new Error(errorMessage(error));
  if (typeof data !== 'string' || !data) {
    throw new Error('RPC không trả mã dự báo.');
  }
  return data;
}

export async function getForecastIngredientNeed(
  startDate: string,
  endDate: string,
): Promise<IngredientNeedRow[]> {
  if (!startDate || !endDate) throw new Error('Thiếu khoảng ngày tính nhu cầu NVL.');
  const { data, error } = await supabase.rpc('fn_get_forecast_ingredient_need', {
    p_start: startDate,
    p_end: endDate,
  });
  if (error) throw new Error(errorMessage(error));
  if (!Array.isArray(data)) return [];
  return data.map(parseIngredientNeedRow);
}