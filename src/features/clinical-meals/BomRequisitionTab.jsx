<<<<<<< HEAD
import React, { useCallback, useEffect, useMemo, useState } from 'react';
=======
import React, { useMemo, useState } from 'react';
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
import { RefreshCw, FileSpreadsheet, Layers, Utensils } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { exportBomRequisitionXLSX } from './bomRequisitionExportXlsx.mjs';
<<<<<<< HEAD
import { exportIngredientBreakdownXLSX } from './ingredientDemandSheetExport.mjs';
import AutoIngredientExportPanel from './AutoIngredientExportPanel.jsx';
import { classifyIngredientControlStatus } from './autoIngredientExportScheduler.mjs';

const TAB_WORKSPACE_STORAGE_KEY = 'hnm_bom_requisition_tab_workspace_v1';

const SESSION_SLOTS = [
  { key: 'SESSION_01', windowCode: '06h', shortName: '06h Sáng', fullLabel: 'Bữa sáng chính (06h)', suffixes: ['06'] },
  { key: 'SESSION_02', windowCode: '09h', shortName: '09h Phụ sáng', fullLabel: 'Bữa phụ sáng (09h)', suffixes: ['09'] },
  { key: 'SESSION_03', windowCode: '11-12h', shortName: '11-12h Trưa', fullLabel: 'Bữa trưa chính (11h–12h)', suffixes: ['11', '12'] },
  { key: 'SESSION_04', windowCode: '15h', shortName: '15h Phụ chiều', fullLabel: 'Bữa phụ chiều (15h)', suffixes: ['15'] },
  { key: 'SESSION_05', windowCode: '17-18h', shortName: '17-18h Chiều/Tối', fullLabel: 'Bữa chiều/tối chính (17h–18h)', suffixes: ['17', '18'] },
  { key: 'SESSION_06', windowCode: '21h', shortName: '21h Phụ tối', fullLabel: 'Bữa phụ tối (21h)', suffixes: ['21'] },
=======
import { exportWeeklyMenuForecastXLSX } from './weeklyMenuCostExport.mjs';

const SESSION_SLOTS = [
  { key: 'SESSION_01', shortName: '06h Sáng', fullLabel: 'Bữa sáng chính (06h)', suffixes: ['06'] },
  { key: 'SESSION_02', shortName: '09h Phụ sáng', fullLabel: 'Bữa phụ sáng (09h)', suffixes: ['09'] },
  { key: 'SESSION_03', shortName: '11-12h Trưa', fullLabel: 'Bữa trưa chính (11h–12h)', suffixes: ['11', '12'] },
  { key: 'SESSION_04', shortName: '15h Phụ chiều', fullLabel: 'Bữa phụ chiều (15h)', suffixes: ['15'] },
  { key: 'SESSION_05', shortName: '17-18h Chiều/Tối', fullLabel: 'Bữa chiều/tối chính (17h–18h)', suffixes: ['17', '18'] },
  { key: 'SESSION_06', shortName: '21h Phụ tối', fullLabel: 'Bữa phụ tối (21h)', suffixes: ['21'] },
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
];

const formatMissingDietLabel = (entry) => {
  if (typeof entry === 'string' || typeof entry === 'number') {
    return String(entry).trim();
  }
  if (entry && typeof entry === 'object') {
    return (
      entry.diet_code ||
      entry.hospital_diet_code ||
      entry.code ||
      entry.name ||
      ''
    );
  }
  return '';
};

const parseNumericLoose = (raw) => {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const normalized =
      trimmed.includes(',') && !trimmed.includes('.')
        ? trimmed.replace(',', '.')
        : trimmed.replace(/\s+/g, '');
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }
  return null;
};

const resolveMaterialQty = (item) => {
  if (!item || typeof item !== 'object') return 0;

  const priorityKeys = [
    'total_qty',
    'total_required_qty',
    'required_qty',
    'total_quantity',
    'total_needed',
    'needed_qty',
    'total_amount',
    'sum_qty',
    'quantity',
    'qty',
    'amount',
    'value',
  ];

  for (const key of priorityKeys) {
    if (key in item) {
      const parsed = parseNumericLoose(item[key]);
      if (parsed !== null) return parsed;
    }
  }

  for (const [key, val] of Object.entries(item)) {
    if (/qty|quantity|need|total|weight|mass|amount/i.test(key)) {
      const parsed = parseNumericLoose(val);
      if (parsed !== null) return parsed;
    }
  }

  return 0;
};

const inferSessionSlotKey = (row) => {
  const explicitSession = String(row?.meal_session || row?.session_code || '').trim().toUpperCase();
  if (explicitSession.includes('SESSION_01') || explicitSession.includes('MORNING') || explicitSession.includes('06')) return 'SESSION_01';
  if (explicitSession.includes('SESSION_02') || explicitSession.includes('SNACK_MORNING') || explicitSession.includes('09')) return 'SESSION_02';
  if (explicitSession.includes('SESSION_03') || explicitSession.includes('LUNCH') || explicitSession.includes('11') || explicitSession.includes('12')) return 'SESSION_03';
  if (explicitSession.includes('SESSION_04') || explicitSession.includes('SNACK_AFTERNOON') || explicitSession.includes('15')) return 'SESSION_04';
  if (explicitSession.includes('SESSION_05') || explicitSession.includes('DINNER') || explicitSession.includes('17') || explicitSession.includes('18')) return 'SESSION_05';
  if (explicitSession.includes('SESSION_06') || explicitSession.includes('SNACK_EVENING') || explicitSession.includes('21')) return 'SESSION_06';

  const code = String(row?.diet_code || row?.hospital_diet_code || '').trim().toUpperCase();
  const m = /-(\d{2})/.exec(code);
  const suffix = m ? m[1] : '';
  for (const slot of SESSION_SLOTS) {
    if (slot.suffixes.includes(suffix)) return slot.key;
  }
  return 'SESSION_03';
};

const round3 = (num) => Math.round((Number(num) || 0) * 1000) / 1000;

<<<<<<< HEAD
const loadSavedMealView = () => {
  if (typeof window === 'undefined' || !window.localStorage) return 'ALL_6_MEALS';
  try {
    const raw = window.localStorage.getItem(TAB_WORKSPACE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.selectedMealView || 'ALL_6_MEALS';
  } catch {
    return 'ALL_6_MEALS';
  }
};

=======
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
export default function BomRequisitionTab({
  bomRequisition,
  loadingBomReq,
  fetchBomRequisition,
  filterDate,
  filterSession,
  formatDate,
}) {
<<<<<<< HEAD
  const [selectedMealView, setSelectedMealView] = useState(loadSavedMealView);
  const [sessionReqs, setSessionReqs] = useState({});
  const [loadingSessions, setLoadingSessions] = useState(false);

  const persistTabWorkspace = useCallback((mealView) => {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        TAB_WORKSPACE_STORAGE_KEY,
        JSON.stringify({ selectedMealView: mealView, savedAt: new Date().toISOString() })
      );
    } catch {
      // ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    persistTabWorkspace(selectedMealView);
  }, [selectedMealView, persistTabWorkspace]);

=======
  const [selectedMealView, setSelectedMealView] = useState('ALL_6_MEALS');
  const [sessionReqs, setSessionReqs] = useState({});
  const [loadingSessions, setLoadingSessions] = useState(false);

>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
  const summaryRows = Array.isArray(bomRequisition?.material_summary)
    ? bomRequisition.material_summary
    : [];

  const breakdownRows = Array.isArray(bomRequisition?.dish_breakdown)
    ? bomRequisition.dish_breakdown
    : [];

  const missingDiets = Array.from(
    new Set(
      (Array.isArray(bomRequisition?.missing_diet_codes)
        ? bomRequisition.missing_diet_codes
        : []
      )
        .map(formatMissingDietLabel)
        .map((s) => String(s || '').trim())
        .filter(Boolean)
    )
  );

<<<<<<< HEAD
=======
  // Tải dự trù chi tiết cho cả 6 bữa khi cần xem/xuất đủ 6 bữa
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
  const loadAllSixSessions = async () => {
    if (!filterDate) return {};
    setLoadingSessions(true);
    try {
      const results = {};
      await Promise.all(
        SESSION_SLOTS.map(async (slot) => {
          const { data, error } = await supabase.rpc('calculate_material_requisition', {
            p_order_date: filterDate,
            p_meal_session: slot.key,
          });
          if (!error && data) {
            results[slot.key] = data;
          }
        })
      );
      setSessionReqs(results);
      return results;
    } catch {
      return {};
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleRefreshAll = async () => {
    await fetchBomRequisition?.();
    await loadAllSixSessions();
  };

<<<<<<< HEAD
  const fetchScheduledDemandData = useCallback(async ({ targetDate, windowCodes }) => {
    const activeSlots = SESSION_SLOTS.filter(
      (slot) => !Array.isArray(windowCodes) || windowCodes.length === 0 || windowCodes.includes(slot.windowCode)
    );
    const slotsToQuery = activeSlots.length > 0 ? activeSlots : SESSION_SLOTS;

    const [sessionResponses, ingRes, contractRes, supRes] = await Promise.all([
      Promise.all(
        slotsToQuery.map(async (slot) => {
          const { data, error } = await supabase.rpc('calculate_material_requisition', {
            p_order_date: targetDate,
            p_meal_session: slot.key,
          });
          return { slot, data: error ? null : data };
        })
      ),
      supabase
        .from('hnm_ingredients')
        .select('ingredient_id, item_name, unit, standard_price, category_large, category_small'),
      supabase
        .from('confidential_supplier_contracts')
        .select('supplier_id, ingredient_id, contract_unit_price, is_active')
        .eq('is_active', true),
      supabase
        .from('suppliers')
        .select('supplier_id, supplier_name, supplier_code')
        .eq('status', 'ACTIVE'),
    ]);

    const ingMap = new Map();
    (ingRes.data || []).forEach((ing) => {
      ingMap.set(String(ing.ingredient_id || '').trim().toUpperCase(), ing);
    });

    const supMap = new Map();
    (supRes.data || []).forEach((sup) => {
      supMap.set(String(sup.supplier_id), sup);
    });

    const supplierByIngredient = new Map();
    if (!contractRes.error && Array.isArray(contractRes.data)) {
      contractRes.data.forEach((c) => {
        const key = String(c.ingredient_id || '').trim().toUpperCase();
        if (!key || supplierByIngredient.has(key)) return;
        const supInfo = supMap.get(String(c.supplier_id));
        supplierByIngredient.set(key, {
          supplier_id: c.supplier_id,
          supplier_name: supInfo?.supplier_name || '',
          supplier_code: supInfo?.supplier_code || '',
          contract_unit_price: Number(c.contract_unit_price) || 0,
        });
      });
    }

    const itemAggregate = new Map();
    const dishBreakdowns = [];

    sessionResponses.forEach(({ slot, data }) => {
      if (!data) return;
      const matList = Array.isArray(data.material_summary) ? data.material_summary : [];
      const bList = Array.isArray(data.dish_breakdown) ? data.dish_breakdown : [];

      matList.forEach((m) => {
        const code = String(m.material_code || '').trim().toUpperCase();
        const name = String(m.material_name || '').trim();
        const unit = String(m.output_unit || m.unit || 'kg').trim();
        const key = `${code || name.toUpperCase()}__${unit.toLowerCase()}`;
        const qty = resolveMaterialQty(m);
        const ingMeta = ingMap.get(code);
        const supMeta = supplierByIngredient.get(code);

        if (!itemAggregate.has(key)) {
          itemAggregate.set(key, {
            ingredient_code: code,
            ingredient_name: name || ingMeta?.item_name || code,
            unit,
            category: ingMeta?.category_large || ingMeta?.category_small || '',
            supplier_id: supMeta?.supplier_id ?? null,
            supplier_name: supMeta?.supplier_name || '',
            supplier_code: supMeta?.supplier_code || '',
            dishes: new Set(),
            raw_quantity: 0,
            conversion_factor: 1,
            unit_price: supMeta?.contract_unit_price || Number(ingMeta?.standard_price) || 0,
          });
        }

        const curr = itemAggregate.get(key);
        curr.raw_quantity = round3(curr.raw_quantity + qty);
        curr.dishes.add(slot.shortName);
      });

      bList.forEach((row) => {
        const unit = String(row.output_unit || row.unit || 'kg').trim();
        const portionUnit = String(row.portion_unit || 'g').trim().toLowerCase();
        const divideFactor =
          (portionUnit === 'g' && unit.toLowerCase() === 'kg') ||
          (portionUnit === 'ml' && ['lít', 'lit', 'l'].includes(unit.toLowerCase()))
            ? 1000
            : 1;

        dishBreakdowns.push({
          menu_date: targetDate,
          window_code: slot.windowCode,
          diet_code: String(row.diet_code || '').trim(),
          dish_name: String(row.dish_name || row.meal_name || row.diet_code || '').trim(),
          servings: Number(row.portions ?? row.quantity ?? 0) || 0,
          ingredient_code: String(row.material_code || '').trim(),
          ingredient_name: String(row.material_name || '').trim(),
          component_role: String(row.component_role || 'Thành phần món').trim(),
          bom_qty: Number(row.qty_per_portion ?? row.unit_dose ?? 0) || 0,
          divide_factor: divideFactor,
          unit,
        });
      });
    });

    const items = Array.from(itemAggregate.values())
      .map((entry) => ({
        ...entry,
        dishes: Array.from(entry.dishes),
      }))
      .sort((a, b) => a.ingredient_name.localeCompare(b.ingredient_name, 'vi'));

    return {
      items,
      dishBreakdowns,
      meta: {
        note: items.length === 0 ? `Chưa có y lệnh bệnh lý cho ngày ${targetDate}` : '',
      },
    };
  }, []);

=======
  // Tổng hợp nguyên liệu theo từng bữa từ RPC từng bữa (nếu có) hoặc suy ra từ dish_breakdown
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
  const mealMatrixByMaterial = useMemo(() => {
    const map = new Map();

    const ensureEntry = (matCode, matName, unit) => {
      const cleanCode = String(matCode || '').trim().toUpperCase();
      const cleanName = String(matName || '').trim();
      const cleanUnit = String(unit || 'kg').trim();
      const key = `${cleanCode || cleanName.toUpperCase()}__${cleanUnit.toLowerCase()}`;
      if (!map.has(key)) {
<<<<<<< HEAD
        const control = classifyIngredientControlStatus({ ingredient_code: cleanCode });
=======
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
        map.set(key, {
          material_code: cleanCode,
          material_name: cleanName || cleanCode || '---',
          unit: cleanUnit,
<<<<<<< HEAD
          isTempCode: control.isTempOrGroupCode || control.isMissingCode,
=======
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
          totalQty: 0,
          byMeal: {
            SESSION_01: 0,
            SESSION_02: 0,
            SESSION_03: 0,
            SESSION_04: 0,
            SESSION_05: 0,
            SESSION_06: 0,
          },
          dietCodes: new Set(),
        });
      }
      return map.get(key);
    };

    summaryRows.forEach((item) => {
      const entry = ensureEntry(
        item.material_code,
        item.material_name,
        item.output_unit || item.unit || 'kg'
      );
      entry.totalQty = round3(entry.totalQty + resolveMaterialQty(item));
      if (Array.isArray(item.diet_codes)) {
        item.diet_codes.forEach((dc) => dc && entry.dietCodes.add(String(dc).trim()));
      }
    });

<<<<<<< HEAD
=======
    // Ưu tiên dữ liệu từ từng bữa nếu đã tải
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
    const hasRpcPerMeal = Object.keys(sessionReqs).length > 0;
    if (hasRpcPerMeal) {
      SESSION_SLOTS.forEach((slot) => {
        const sData = sessionReqs[slot.key];
        const sList = Array.isArray(sData?.material_summary) ? sData.material_summary : [];
        sList.forEach((item) => {
          const entry = ensureEntry(
            item.material_code,
            item.material_name,
            item.output_unit || item.unit || 'kg'
          );
          entry.byMeal[slot.key] = round3((entry.byMeal[slot.key] || 0) + resolveMaterialQty(item));
        });
      });
    } else if (breakdownRows.length > 0) {
<<<<<<< HEAD
=======
      // Suy ra theo từng bữa từ dish_breakdown
      const seenDietPerMeal = new Map();
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
      breakdownRows.forEach((row) => {
        const slotKey = inferSessionSlotKey(row);
        const dietCode = String(row.diet_code || '').trim().toUpperCase();
        const matCode = String(row.material_code || '').trim();
        const matName = String(row.material_name || '').trim();
        const unit = String(row.output_unit || row.unit || 'kg').trim();
        const qtyPerPortion = Number(row.qty_per_portion) || 0;
        const portions = Number(row.portions) || 0;
        const portionUnit = String(row.portion_unit || 'g').trim().toLowerCase();
        const divide1000 =
          (portionUnit === 'g' && unit.toLowerCase() === 'kg') ||
          (portionUnit === 'ml' && ['lít', 'lit', 'l'].includes(unit.toLowerCase()));

        const rowQty = divide1000
          ? round3((qtyPerPortion * portions) / 1000)
          : round3(qtyPerPortion * portions);

        const entry = ensureEntry(matCode, matName, unit);
        entry.byMeal[slotKey] = round3((entry.byMeal[slotKey] || 0) + rowQty);
<<<<<<< HEAD
        if (dietCode) entry.dietCodes.add(dietCode);
=======
        if (dietCode) {
          entry.dietCodes.add(dietCode);
          const mKey = `${slotKey}__${dietCode}`;
          if (!seenDietPerMeal.has(mKey)) {
            seenDietPerMeal.set(mKey, true);
          }
        }
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
      });
    }

    return Array.from(map.values()).sort((a, b) =>
      a.material_name.localeCompare(b.material_name, 'vi')
    );
  }, [summaryRows, breakdownRows, sessionReqs]);

  const activeSingleSlot = SESSION_SLOTS.find((s) => s.key === selectedMealView) || null;

  const singleMealRows = useMemo(() => {
    if (!activeSingleSlot) return [];
    return mealMatrixByMaterial
      .map((m) => ({
        material_code: m.material_code,
        material_name: m.material_name,
        unit: m.unit,
        mealQty: m.byMeal[activeSingleSlot.key] || 0,
        totalDayQty: m.totalQty,
      }))
      .filter((r) => r.mealQty > 0);
  }, [activeSingleSlot, mealMatrixByMaterial]);

  const handleExportSixMeals = async () => {
    let latestSessionReqs = sessionReqs;
    if (Object.keys(latestSessionReqs).length === 0) {
      latestSessionReqs = await loadAllSixSessions();
    }
    exportBomRequisitionXLSX({
      bomRequisition,
      sessionRequisitions: latestSessionReqs,
      mealMatrix: mealMatrixByMaterial,
      sessionSlots: SESSION_SLOTS,
      filterDate,
      filterSession,
      formatDate,
    });
  };

<<<<<<< HEAD
  const handleExportMealBreakdown7Cols = () => {
    const activeSlotObj = SESSION_SLOTS.find((s) => s.key === selectedMealView);
    const shiftLabel = activeSlotObj
      ? activeSlotObj.shortName.toLowerCase()
      : filterSession && filterSession !== 'ALL'
        ? (SESSION_SLOTS.find((s) => s.key === filterSession)?.shortName || 'tất cả các ca').toLowerCase()
        : 'tất cả các ca';

    const sourceRows = breakdownRows.filter((row) => {
      if (!activeSlotObj) return true;
      return inferSessionSlotKey(row) === activeSlotObj.key;
    });

    if (!sourceRows.length) {
      toast.warning('Chưa có dữ liệu phân rã món & nguyên liệu (dish_breakdown) để xuất bảng tính.');
      return;
    }

    const seenMealFirstRow = new Set();
    const formattedRows = sourceRows.map((row) => {
      const mealCode = String(row.diet_code || row.hospital_diet_code || '').trim();
      const isFirstOfMeal = !seenMealFirstRow.has(mealCode);
      if (mealCode) seenMealFirstRow.add(mealCode);

      const dishRaw = String(row.dish_name || row.meal_name || row.diet_name || mealCode).trim();
      const unitDose = Number(row.qty_per_portion ?? row.unit_dose ?? 0) || 0;
      const portionCount = Number(row.portions ?? row.quantity ?? 0) || 0;
      const unit = String(row.output_unit || row.unit || 'kg').trim();
      const portionUnit = String(row.portion_unit || 'g').trim().toLowerCase();
      const divide1000 =
        (portionUnit === 'g' && unit.toLowerCase() === 'kg') ||
        (portionUnit === 'ml' && ['lít', 'lit', 'l'].includes(unit.toLowerCase()));
      const totalQty =
        row.total_qty !== undefined && row.total_qty !== null
          ? Number(row.total_qty)
          : divide1000
            ? round3((unitDose * portionCount) / 1000)
            : round3(unitDose * portionCount);

      return {
        mealCode,
        dishName: isFirstOfMeal ? dishRaw : '',
        ingredientCode: String(row.material_code || '').trim(),
        ingredientName: String(row.material_name || '').trim(),
        unitDose,
        portionCount,
        totalQty,
        unit,
      };
    });

    const outName = exportIngredientBreakdownXLSX({
      rows: formattedRows,
      orderDate: filterDate,
      shiftLabel,
    });
    toast.success(`Đã xuất bảng tính nguyên liệu chuẩn HNM: ${outName}`);
  };

  const isBusy = loadingBomReq || loadingSessions;
  const tempCodeCount = mealMatrixByMaterial.filter((m) => m.isTempCode).length;
=======
  const handleExportWeeklyForecast = () => {
    if (!breakdownRows.length && !summaryRows.length) {
      toast.warning('Chưa có dữ liệu dự trù để xuất bảng thực đơn 1 tuần.');
      return;
    }
    const sourceList = breakdownRows.length > 0
      ? breakdownRows.map((row) => ({
          mealCode: String(row.diet_code || row.hospital_diet_code || '').trim(),
          dishName: String(row.dish_name || row.meal_name || row.diet_name || '').trim(),
          ingredientCode: String(row.material_code || '').trim(),
          ingredientName: String(row.material_name || '').trim(),
          unitDose: Number(row.qty_per_portion ?? row.unit_dose ?? 0) || 0,
          portionCount: Number(row.portions ?? row.quantity ?? 1) || 1,
          unit: String(row.output_unit || row.unit || 'kg').trim(),
          unitPrice: Number(row.unit_price ?? row.standard_price ?? 0) || 0,
          dayGroup: String(row.day_group || row.weekday || row.day_of_week || '').trim(),
        }))
      : summaryRows.map((item) => ({
          mealCode: Array.isArray(item.diet_codes) && item.diet_codes[0] ? String(item.diet_codes[0]) : 'BT10-06',
          dishName: String(item.dish_name || item.material_name || '').trim(),
          ingredientCode: String(item.material_code || '').trim(),
          ingredientName: String(item.material_name || '').trim(),
          unitDose: 0,
          portionCount: 1,
          qty: resolveMaterialQty(item),
          unit: String(item.output_unit || item.unit || 'kg').trim(),
          unitPrice: Number(item.unit_price ?? item.standard_price ?? 0) || 0,
        }));

    const outName = exportWeeklyMenuForecastXLSX({ rows: sourceList });
    toast.success(`Đã xuất bảng dự trù thực đơn 1 tuần: ${outName}`);
  };

  const isBusy = loadingBomReq || loadingSessions;
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6

  return (
    <div className="space-y-4 mb-6">
      <AutoIngredientExportPanel
        fetchDemandData={fetchScheduledDemandData}
        workspaceKey="bom_requisition_tab"
        onSaveParentWorkspace={() => persistTabWorkspace(selectedMealView)}
        onResetParentWorkspace={() => setSelectedMealView('ALL_6_MEALS')}
      />

      <div className="bg-white rounded-2xl border border-indigo-300 shadow-sm overflow-hidden">
        <div className="bg-indigo-50 px-4 py-3 border-b border-indigo-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              Dự trù Nguyên liệu theo 6 Bữa &amp; Tổng hợp Đặt hàng ({formatDate ? formatDate(filterDate) : filterDate})
            </h3>
            <p className="text-xs text-slate-600">
              Cân đối thực phẩm từng bữa (06h, 09h, 11–12h, 15h, 17–18h, 21h) và gộp tổng nhu cầu đặt hàng trong ngày.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={isBusy}
              className="rounded-xl bg-white border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
              {isBusy ? 'Đang tính 6 bữa...' : 'Tính lại 6 bữa'}
            </button>
            <button
              type="button"
              onClick={handleExportSixMeals}
              disabled={mealMatrixByMaterial.length === 0 && summaryRows.length === 0}
              className="rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất XLSX 6 Bữa + Đặt hàng
            </button>
            <button
              type="button"
<<<<<<< HEAD
              onClick={handleExportMealBreakdown7Cols}
              disabled={breakdownRows.length === 0}
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              title="Xuất bảng phân rã từng món & thành phần chuẩn HNM"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Bảng Tính HNM
=======
              onClick={handleExportWeeklyForecast}
              disabled={breakdownRows.length === 0 && summaryRows.length === 0}
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              title="Xuất đầy đủ các món dự trù trong 1 tuần theo cấu trúc bảng dự kiến + phân rã món"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Dự Trù 1 Tuần
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
            </button>
          </div>
        </div>

<<<<<<< HEAD
=======
        {/* Bộ chuyển góc nhìn: Tổng hợp đặt hàng cả ngày hoặc từng bữa trong 6 bữa */}
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-xs font-bold">
          <button
            type="button"
            onClick={() => setSelectedMealView('ALL_6_MEALS')}
            className={`rounded-lg px-2.5 py-1.5 whitespace-nowrap inline-flex items-center gap-1 transition ${
              selectedMealView === 'ALL_6_MEALS'
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Tổng hợp 6 bữa &amp; Đặt hàng</span>
          </button>

          {SESSION_SLOTS.map((slot) => (
            <button
              key={slot.key}
              type="button"
              onClick={() => setSelectedMealView(slot.key)}
              className={`rounded-lg px-2.5 py-1.5 whitespace-nowrap inline-flex items-center gap-1 transition ${
                selectedMealView === slot.key
                  ? 'bg-indigo-700 text-white'
                  : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>{slot.shortName}</span>
            </button>
          ))}
        </div>

<<<<<<< HEAD
        {(missingDiets.length > 0 || tempCodeCount > 0) && (
          <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-950 font-semibold space-y-1">
            {missingDiets.length > 0 && (
              <div>
                Mã chế độ ăn chưa có định mức BOM:{' '}
                <span className="font-mono font-bold">{missingDiets.join(', ')}</span>
              </div>
            )}
            {tempCodeCount > 0 && (
              <div>
                Cảnh báo kiểm soát PO: có{' '}
                <span className="font-bold text-rose-700">{tempCodeCount} nguyên liệu</span>{' '}
                đang dùng mã tạm/nhóm (NL001–NL056, NL_...) cần chuẩn hóa trước khi chốt đặt hàng.
              </div>
            )}
=======
        {missingDiets.length > 0 && (
          <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-950 font-semibold">
            Mã chế độ ăn chưa có định mức BOM:{' '}
            <span className="font-mono font-bold">{missingDiets.join(', ')}</span>
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
          </div>
        )}

        <div className="overflow-x-auto w-full">
          {selectedMealView === 'ALL_6_MEALS' ? (
            <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
              <thead className="bg-slate-50 border-b text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-3 py-3 w-12 text-center">STT</th>
                  <th className="px-3 py-3">Nguyên liệu</th>
                  <th className="px-2 py-3 text-center">ĐVT</th>
                  {SESSION_SLOTS.map((slot) => (
                    <th key={slot.key} className="px-3 py-3 text-right">
                      {slot.shortName}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right bg-indigo-50/70 text-indigo-950">
                    Tổng đặt hàng
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs">
                {isBusy ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-500">
                      Đang tổng hợp dự trù nguyên liệu theo 6 bữa...
                    </td>
                  </tr>
                ) : mealMatrixByMaterial.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-slate-400 italic">
                      Chưa có dữ liệu dự trù nguyên liệu cho ngày đã chọn.
                    </td>
                  </tr>
                ) : (
                  mealMatrixByMaterial.map((item, idx) => (
                    <tr key={`${item.material_code}_${item.material_name}_${idx}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 text-center font-semibold text-slate-500">{idx + 1}</td>
<<<<<<< HEAD
                      <td className="px-3 py-2.5 font-bold text-slate-800">
                        <span>{item.material_name}</span>
                        {item.material_code && (
                          <span
                            className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-mono ${
                              item.isTempCode
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.material_code}
                          </span>
                        )}
                      </td>
=======
                      <td className="px-3 py-2.5 font-bold text-slate-800">{item.material_name}</td>
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
                      <td className="px-2 py-2.5 text-center font-semibold text-slate-600">{item.unit}</td>
                      {SESSION_SLOTS.map((slot) => {
                        const v = item.byMeal[slot.key] || 0;
                        return (
                          <td key={slot.key} className="px-3 py-2.5 text-right font-mono text-slate-700">
                            {v > 0 ? v.toLocaleString('vi-VN', { maximumFractionDigits: 3 }) : '—'}
                          </td>
                        );
                      })}
                      <td className="px-4 py-2.5 text-right font-mono font-black text-indigo-800 bg-indigo-50/40">
                        {item.totalQty.toLocaleString('vi-VN', { maximumFractionDigits: 3 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
              <thead className="bg-slate-50 border-b text-slate-600 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 w-12 text-center">STT</th>
                  <th className="px-4 py-3">Nguyên liệu ({activeSingleSlot?.fullLabel})</th>
                  <th className="px-4 py-3 text-center">Đơn vị</th>
                  <th className="px-4 py-3 text-right">Nhu cầu bữa này</th>
                  <th className="px-4 py-3 text-right">Tổng cả ngày</th>
                </tr>
              </thead>
              <tbody className="divide-y text-xs">
                {singleMealRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400 italic">
                      Không có nguyên liệu phát sinh cho {activeSingleSlot?.fullLabel}.
                    </td>
                  </tr>
                ) : (
                  singleMealRows.map((r, idx) => (
                    <tr key={`${r.material_name}_${idx}`} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-center font-semibold text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-800">{r.material_name}</td>
                      <td className="px-4 py-2.5 text-center font-semibold text-slate-600">{r.unit}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-black text-indigo-800">
                        {r.mealQty.toLocaleString('vi-VN', { maximumFractionDigits: 3 })}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                        {r.totalDayQty.toLocaleString('vi-VN', { maximumFractionDigits: 3 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
