import React, { useMemo, useState } from 'react';
import { RefreshCw, FileSpreadsheet, Layers, Utensils } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { exportBomRequisitionXLSX } from './bomRequisitionExportXlsx.mjs';
import { exportIngredientBreakdownXLSX } from './ingredientDemandSheetExport.mjs';

const SESSION_SLOTS = [
  { key: 'SESSION_01', shortName: '06h Sáng', fullLabel: 'Bữa sáng chính (06h)', suffixes: ['06'] },
  { key: 'SESSION_02', shortName: '09h Phụ sáng', fullLabel: 'Bữa phụ sáng (09h)', suffixes: ['09'] },
  { key: 'SESSION_03', shortName: '11-12h Trưa', fullLabel: 'Bữa trưa chính (11h–12h)', suffixes: ['11', '12'] },
  { key: 'SESSION_04', shortName: '15h Phụ chiều', fullLabel: 'Bữa phụ chiều (15h)', suffixes: ['15'] },
  { key: 'SESSION_05', shortName: '17-18h Chiều/Tối', fullLabel: 'Bữa chiều/tối chính (17h–18h)', suffixes: ['17', '18'] },
  { key: 'SESSION_06', shortName: '21h Phụ tối', fullLabel: 'Bữa phụ tối (21h)', suffixes: ['21'] },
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

export default function BomRequisitionTab({
  bomRequisition,
  loadingBomReq,
  fetchBomRequisition,
  filterDate,
  filterSession,
  formatDate,
}) {
  const [selectedMealView, setSelectedMealView] = useState('ALL_6_MEALS');
  const [sessionReqs, setSessionReqs] = useState({});
  const [loadingSessions, setLoadingSessions] = useState(false);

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

  // Tải dự trù chi tiết cho cả 6 bữa khi cần xem/xuất đủ 6 bữa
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

  // Tổng hợp nguyên liệu theo từng bữa từ RPC từng bữa (nếu có) hoặc suy ra từ dish_breakdown
  const mealMatrixByMaterial = useMemo(() => {
    const map = new Map();

    const ensureEntry = (matCode, matName, unit) => {
      const cleanCode = String(matCode || '').trim().toUpperCase();
      const cleanName = String(matName || '').trim();
      const cleanUnit = String(unit || 'kg').trim();
      const key = `${cleanCode || cleanName.toUpperCase()}__${cleanUnit.toLowerCase()}`;
      if (!map.has(key)) {
        map.set(key, {
          material_code: cleanCode,
          material_name: cleanName || cleanCode || '---',
          unit: cleanUnit,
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

    // Ưu tiên dữ liệu từ từng bữa nếu đã tải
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
      // Suy ra theo từng bữa từ dish_breakdown
      const seenDietPerMeal = new Map();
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
        if (dietCode) {
          entry.dietCodes.add(dietCode);
          const mKey = `${slotKey}__${dietCode}`;
          if (!seenDietPerMeal.has(mKey)) {
            seenDietPerMeal.set(mKey, true);
          }
        }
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
      toast.warning('Chưa có dữ liệu phân rã món & nguyên liệu (dish_breakdown) để xuất mẫu 7 cột.');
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
    toast.success(`Đã xuất bảng phân rã món & nguyên liệu (7 cột): ${outName}`);
  };

  const isBusy = loadingBomReq || loadingSessions;

  return (
    <div className="space-y-4 mb-6">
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
              onClick={handleExportMealBreakdown7Cols}
              disabled={breakdownRows.length === 0}
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              title="Xuất bảng phân rã từng món & thành phần (7 cột: BỮA ĂN, TÊN MÓN, Mã nguyên liệu, THÀNH PHẦN CHÍNH, Định Lượng, Số suất ăn, số lượng)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Bảng Tính Món (7 Cột)
            </button>
          </div>
        </div>

        {/* Bộ chuyển góc nhìn: Tổng hợp đặt hàng cả ngày hoặc từng bữa trong 6 bữa */}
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

        {missingDiets.length > 0 && (
          <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-950 font-semibold">
            Mã chế độ ăn chưa có định mức BOM:{' '}
            <span className="font-mono font-bold">{missingDiets.join(', ')}</span>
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
                      <td className="px-3 py-2.5 font-bold text-slate-800">{item.material_name}</td>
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
