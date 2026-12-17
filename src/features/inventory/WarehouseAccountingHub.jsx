import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Truck,
  ShoppingBag,
  FileSpreadsheet,
  AlertTriangle,
  Info,
  Package,
  Layers,
  ClipboardList,
  ArrowUpRight,
  Search,
  Send,
  ShieldAlert,
  Calendar,
  Building2,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { getIdempotencyKey, clearIdempotencyKey } from '../../lib/idempotencyKey';
import { toStockQty } from '../../lib/unitConvert';

const STATUS_META = {
  SUBMITTED: {
    label: 'Chờ phân bổ',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  REVIEWED: {
    label: 'Đã rà soát',
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  ALLOCATED: {
    label: 'Đã chốt phân bổ',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  ISSUED: {
    label: 'Đã xuất kho FEFO',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  RECEIVED_BY_DEPT: {
    label: 'Tổ đã nhận đủ',
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

const WAREHOUSE_OPTIONS = ['Kho khô', 'Kho mát', 'Kho đông', 'Kho tươi sống'];

function getTomorrowIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function formatNumber(val) {
  const n = Number(val || 0);
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n)
    ? n.toLocaleString('vi-VN')
    : n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
}

function formatCurrency(val) {
  const n = Number(val || 0);
  if (!Number.isFinite(n)) return '0 đ';
  return `${Math.round(n).toLocaleString('vi-VN')} đ`;
}

function normalizeItemCode(rawItem) {
  return String(
    rawItem?.ingredient_id ||
      rawItem?.material_code ||
      rawItem?.ingredient_code ||
      ''
  ).trim();
}

function compareBatchesOldestFirst(a, b) {
  const expA = a?.expiry_date ? String(a.expiry_date) : '9999-12-31';
  const expB = b?.expiry_date ? String(b.expiry_date) : '9999-12-31';
  if (expA !== expB) return expA.localeCompare(expB);

  const recA = a?.received_date || a?.inbound_date || a?.created_at || '9999-12-31T23:59:59Z';
  const recB = b?.received_date || b?.inbound_date || b?.created_at || '9999-12-31T23:59:59Z';
  if (String(recA) !== String(recB)) {
    return String(recA).localeCompare(String(recB));
  }

  return String(a?.id || '').localeCompare(String(b?.id || ''));
}

export default function WarehouseAccountingHub() {
  const navigate = useNavigate();

  // Bộ lọc chính: mặc định lọc theo ngày sử dụng ngày mai để tránh gom nhầm phiếu cũ
  const [usageDate, setUsageDate] = useState(() => getTomorrowIso());
  const [showAllDates, setShowAllDates] = useState(false);
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState('Kho khô');
  const [poDeliveryDate, setPoDeliveryDate] = useState(() => getTomorrowIso());

  // Tab hiển thị
  const [activeTab, setActiveTab] = useState('CONSOLIDATED'); // CONSOLIDATED | REQUISITIONS | LINKED_DOCS

  // Dữ liệu từ Supabase
  const [requisitions, setRequisitions] = useState([]);
  const [ingredientsMap, setIngredientsMap] = useState({});
  const [expiringMap, setExpiringMap] = useState({});
  const [oldestBatchInfoMap, setOldestBatchInfoMap] = useState({});
  const [linkedIssues, setLinkedIssues] = useState([]);
  const [linkedPOs, setLinkedPOs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Lựa chọn & chỉnh sửa phân bổ trên UI
  const [selectedReqIds, setSelectedReqIds] = useState({});
  const [draftAllocations, setDraftAllocations] = useState({});
  const [busyAction, setBusyAction] = useState('');
  const createPoKeyRef = useRef(null);

  // Gemini AI Agent state (thu gọn 1 dòng, chỉ mở khi bấm)
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState(null);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      let reqQuery = supabase
        .from('hnm_ingredient_requisitions')
        .select('*')
        .order('usage_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(100);

      if (!showAllDates && usageDate) {
        reqQuery = reqQuery.eq('usage_date', usageDate);
      }

      const in3Days = new Date();
      in3Days.setDate(in3Days.getDate() + 3);
      const in3DaysIso = in3Days.toISOString().slice(0, 10);

      const [reqRes, ingRes, batchRes, issueRes, poRes] = await Promise.all([
        reqQuery,
        supabase
          .from('hnm_ingredients')
          .select(
            'ingredient_id, item_name, unit, stock_quantity, reserved_qty, available_qty, standard_price, supplier_name, category'
          ),
        supabase
          .from('hnm_inventory_batches')
          .select(
            'id, ingredient_id, batch_code, qty, expiry_date, received_date, created_at, warehouse'
          )
          .gt('qty', 0)
          .order('expiry_date', { ascending: true, nullsFirst: false })
          .order('received_date', { ascending: true, nullsFirst: false })
          .limit(500),
        supabase
          .from('hnm_stock_issues')
          .select(
            'id, export_code, export_date, warehouse, total_amount, requisition_id, dept_code, confirmed_by_dept, created_at'
          )
          .not('requisition_id', 'is', null)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('hnm_purchase_orders')
          .select(
            'id, po_code, order_date, target_delivery_date, supplier_name, total_amount, status, fulfillment_status, source_type, requisition_ids, created_at'
          )
          .eq('source_type', 'FROM_REQUISITION')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      if (reqRes.error) throw reqRes.error;
      if (ingRes.error) throw ingRes.error;

      const reqList = reqRes.data || [];
      const ingList = ingRes.data || [];
      const batchList = Array.isArray(batchRes.data) ? [...batchRes.data] : [];
      batchList.sort(compareBatchesOldestFirst);

      const nextIngMap = {};
      for (const ing of ingList) {
        nextIngMap[ing.ingredient_id] = ing;
      }

      const nextExpMap = {};
      const batchesByIngredient = {};
      for (const b of batchList) {
        if (!b?.ingredient_id) continue;
        if (!batchesByIngredient[b.ingredient_id]) {
          batchesByIngredient[b.ingredient_id] = [];
        }
        batchesByIngredient[b.ingredient_id].push(b);

        if (b.expiry_date && String(b.expiry_date) <= in3DaysIso) {
          nextExpMap[b.ingredient_id] =
            (nextExpMap[b.ingredient_id] || 0) + Number(b.qty || 0);
        }
      }

      const nextOldestMap = {};
      for (const [ingId, list] of Object.entries(batchesByIngredient)) {
        const oldest = list[0];
        if (oldest) {
          nextOldestMap[ingId] = {
            batch_code: oldest.batch_code || oldest.id,
            warehouse: oldest.warehouse || '',
            expiry_date: oldest.expiry_date || null,
            received_date: oldest.received_date || oldest.created_at || null,
            qty: Number(oldest.qty || 0),
          };
        }
      }

      setRequisitions(reqList);
      setIngredientsMap(nextIngMap);
      setExpiringMap(nextExpMap);
      setOldestBatchInfoMap(nextOldestMap);
      setLinkedIssues(issueRes.data || []);
      setLinkedPOs(poRes.data || []);

      // Tính nháp phân bổ thông minh (ưu tiên tồn khả dụng + các phiếu ngày sớm/tạo sớm trước)
      const runningAvail = {};
      for (const ing of ingList) {
        runningAvail[ing.ingredient_id] = Math.max(
          0,
          Number(
            ing.available_qty ??
              Number(ing.stock_quantity || 0) - Number(ing.reserved_qty || 0)
          )
        );
      }

      const orderedReqsForDraft = [...reqList].sort((a, b) => {
        const dateA = String(a.usage_date || '9999-12-31');
        const dateB = String(b.usage_date || '9999-12-31');
        if (dateA !== dateB) return dateA.localeCompare(dateB);
        return String(a.created_at || '').localeCompare(String(b.created_at || ''));
      });

      const nextDrafts = {};
      const nextSelected = {};

      for (const req of orderedReqsForDraft) {
        const fStatus = req.fulfillment_status || 'SUBMITTED';
        if (fStatus === 'SUBMITTED' || fStatus === 'REVIEWED' || fStatus === 'ALLOCATED') {
          nextSelected[req.id] = true;
        }

        const savedAllocByCode = {};
        if (Array.isArray(req.allocated_items)) {
          for (const a of req.allocated_items) {
            const c = normalizeItemCode(a);
            if (c) savedAllocByCode[c] = a;
          }
        }

        nextDrafts[req.id] = {};
        const items = Array.isArray(req.items) ? req.items : [];
        items.forEach((it, idx) => {
          const code = normalizeItemCode(it);
          const reqQty = Math.max(
            0,
            toStockQty(it.approved_qty ?? it.requested_qty ?? 0, it.unit, nextIngMap[code]?.unit)
          );

          if (fStatus === 'ALLOCATED' || fStatus === 'ISSUED' || fStatus === 'RECEIVED_BY_DEPT') {
            const saved = savedAllocByCode[code];
            if (saved) {
              nextDrafts[req.id][idx] = {
                from_stock_qty: Math.max(0, Number(saved.from_stock_qty || 0)),
                order_more_qty: Math.max(0, Number(saved.order_more_qty || 0)),
              };
              return;
            }
          }

          const inCatalog = Boolean(code && nextIngMap[code]);
          const avail = inCatalog ? runningAvail[code] || 0 : 0;
          const takeFromStock = inCatalog ? Math.min(reqQty, avail) : 0;
          if (inCatalog && takeFromStock > 0) {
            runningAvail[code] = Math.max(0, avail - takeFromStock);
          }
          const orderMore = Math.max(0, Number((reqQty - takeFromStock).toFixed(3)));

          nextDrafts[req.id][idx] = {
            from_stock_qty: takeFromStock,
            order_more_qty: orderMore,
          };
        });
      }

      setDraftAllocations(nextDrafts);
      setSelectedReqIds(nextSelected);
    } catch (err) {
      console.error('Lỗi tải dữ liệu WarehouseAccountingHub:', err);
      toast.error(`Không thể tải dữ liệu phân bổ kho: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  }, [showAllDates, usageDate]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Lắng nghe Supabase Realtime khi tổ gửi phiếu mới, kho cập nhật, lô đổi hoặc sinh PO
  useEffect(() => {
    const channel = supabase
      .channel('warehouse-accounting-hub-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_ingredient_requisitions' },
        () => {
          loadAllData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_stock_issues' },
        () => {
          loadAllData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_inventory_batches' },
        () => {
          loadAllData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hnm_purchase_orders' },
        () => {
          loadAllData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadAllData]);

  // Danh sách tổ có trong phiếu
  const deptOptions = useMemo(() => {
    const map = new Map();
    for (const r of requisitions) {
      if (r.dept_code) {
        map.set(r.dept_code, r.dept_name || r.dept_code);
      }
    }
    return Array.from(map.entries());
  }, [requisitions]);

  // Lọc phiếu hiển thị
  const filteredRequisitions = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    return requisitions.filter((r) => {
      const fStatus = r.fulfillment_status || 'SUBMITTED';
      if (deptFilter !== 'ALL' && r.dept_code !== deptFilter) return false;
      if (statusFilter !== 'ALL' && fStatus !== statusFilter) return false;
      if (kw) {
        const matchHeader =
          String(r.requisition_code || '').toLowerCase().includes(kw) ||
          String(r.dept_name || '').toLowerCase().includes(kw) ||
          String(r.dept_code || '').toLowerCase().includes(kw);
        const matchItem = (Array.isArray(r.items) ? r.items : []).some(
          (it) =>
            normalizeItemCode(it).toLowerCase().includes(kw) ||
            String(it.material_name || it.item_name || '').toLowerCase().includes(kw)
        );
        if (!matchHeader && !matchItem) return false;
      }
      return true;
    });
  }, [requisitions, deptFilter, statusFilter, searchTerm]);

  // Tổng hợp theo mặt hàng (tự cộng dồn các phiếu/dòng trùng mã NVL + ưu tiên tồn lâu ngày)
  const consolidatedRows = useMemo(() => {
    const map = new Map();

    for (const req of filteredRequisitions) {
      if (!selectedReqIds[req.id]) continue;
      const items = Array.isArray(req.items) ? req.items : [];
      const reqDraft = draftAllocations[req.id] || {};

      items.forEach((it, idx) => {
        const code = normalizeItemCode(it) || `UNMAPPED-${idx}`;
        const ing = ingredientsMap[code];
        const reqQty = Math.max(
          0,
          toStockQty(it.approved_qty ?? it.requested_qty ?? 0, it.unit, ing?.unit)
        );
        const alloc = reqDraft[idx] || { from_stock_qty: 0, order_more_qty: reqQty };
        const oldestBatch = oldestBatchInfoMap[code] || null;

        if (!map.has(code)) {
          map.set(code, {
            code,
            name: ing?.item_name || it.material_name || it.item_name || code,
            unit: ing?.unit || it.unit || 'kg',
            in_catalog: Boolean(ing),
            stock_quantity: Number(ing?.stock_quantity || 0),
            reserved_qty: Number(ing?.reserved_qty || 0),
            available_qty: Number(
              ing?.available_qty ??
                Math.max(0, Number(ing?.stock_quantity || 0) - Number(ing?.reserved_qty || 0))
            ),
            expiring_3d_qty: Number(expiringMap[code] || 0),
            oldest_batch: oldestBatch,
            unit_price: Number(ing?.standard_price || it.unit_price || 0),
            supplier_name:
              (ing?.supplier_name && ing.supplier_name.trim()) ||
              (it.supplier_name && String(it.supplier_name).trim()) ||
              'NCC CHƯA PHÂN LOẠI',
            total_requested_qty: 0,
            from_stock_qty: 0,
            order_more_qty: 0,
            req_ids: new Set(),
            dept_breakdown: [],
          });
        }

        const entry = map.get(code);
        entry.req_ids.add(req.id);
        entry.total_requested_qty += reqQty;
        entry.from_stock_qty += Number(alloc.from_stock_qty || 0);
        entry.order_more_qty += Number(alloc.order_more_qty || 0);
        entry.dept_breakdown.push({
          req_id: req.id,
          req_code: req.requisition_code,
          dept_name: req.dept_name || req.dept_code,
          qty: reqQty,
          from_stock_qty: Number(alloc.from_stock_qty || 0),
          order_more_qty: Number(alloc.order_more_qty || 0),
        });
      });
    }

    return Array.from(map.values())
      .map((row) => ({
        ...row,
        merged_req_count: row.req_ids.size,
      }))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [
    filteredRequisitions,
    selectedReqIds,
    draftAllocations,
    ingredientsMap,
    expiringMap,
    oldestBatchInfoMap,
  ]);

  // Chỉ số KPI nhanh
  const kpiStats = useMemo(() => {
    const selectedReqs = filteredRequisitions.filter((r) => selectedReqIds[r.id]);
    const pendingCount = filteredRequisitions.filter(
      (r) => (r.fulfillment_status || 'SUBMITTED') === 'SUBMITTED'
    ).length;
    const allocatedCount = filteredRequisitions.filter(
      (r) => r.fulfillment_status === 'ALLOCATED'
    ).length;

    let totalFromStockValue = 0;
    let totalPoOrderValue = 0;
    let expiringWarningItems = 0;

    for (const row of consolidatedRows) {
      totalFromStockValue += row.from_stock_qty * row.unit_price;
      totalPoOrderValue += row.order_more_qty * row.unit_price;
      if (row.expiring_3d_qty > 0) expiringWarningItems += 1;
    }

    return {
      totalReqs: filteredRequisitions.length,
      selectedCount: selectedReqs.length,
      pendingCount,
      allocatedCount,
      totalFromStockValue,
      totalPoOrderValue,
      expiringWarningItems,
    };
  }, [filteredRequisitions, selectedReqIds, consolidatedRows]);

  // Cập nhật số lượng lấy từ kho trên từng dòng của phiếu
  const handleUpdateLineAllocation = (reqId, itemIdx, nextFromStockRaw, reqQty, maxAvailable) => {
    const parsed = Math.max(0, Number(nextFromStockRaw) || 0);
    const clampedFromStock = Math.min(parsed, reqQty, maxAvailable);
    const nextOrderMore = Math.max(0, Number((reqQty - clampedFromStock).toFixed(3)));

    setDraftAllocations((prev) => ({
      ...prev,
      [reqId]: {
        ...(prev[reqId] || {}),
        [itemIdx]: {
          from_stock_qty: clampedFromStock,
          order_more_qty: nextOrderMore,
        },
      },
    }));
  };

  // Build payload jsonb gửi vào fn_allocate_requisitions
  const buildAllocationPayload = (req) => {
    const items = Array.isArray(req.items) ? req.items : [];
    const reqDraft = draftAllocations[req.id] || {};
    return items.map((it, idx) => {
      const code = normalizeItemCode(it);
      const ing = ingredientsMap[code];
      const reqQty = Math.max(
        0,
        toStockQty(it.approved_qty ?? it.requested_qty ?? 0, it.unit, ing?.unit)
      );
      const alloc = reqDraft[idx] || { from_stock_qty: 0, order_more_qty: reqQty };
      return {
        ingredient_id: code,
        material_code: code,
        material_name: it.material_name || it.item_name || code,
        unit: ing?.unit || it.unit || 'kg',
        requested_qty: reqQty,
        from_stock_qty: Number(alloc.from_stock_qty || 0),
        order_more_qty: Number(alloc.order_more_qty || 0),
        supplier_name: it.supplier_name || ingredientsMap[code]?.supplier_name || '',
      };
    });
  };

  // 1. Chốt phân bổ hàng loạt phiếu đã chọn
  const handleAllocateSelected = async (singleReq = null) => {
    const targets = singleReq
      ? [singleReq]
      : filteredRequisitions.filter(
          (r) =>
            selectedReqIds[r.id] &&
            ['SUBMITTED', 'REVIEWED', 'ALLOCATED'].includes(r.fulfillment_status || 'SUBMITTED')
        );

    if (targets.length === 0) {
      toast.warning('Vui lòng chọn ít nhất 1 phiếu chưa xuất kho để chốt phân bổ.');
      return;
    }

    setBusyAction('ALLOCATE');
    try {
      for (const req of targets) {
        const payload = buildAllocationPayload(req);
        const { error } = await supabase.rpc('fn_allocate_requisitions', {
          p_requisition_id: req.id,
          p_allocations: payload,
        });
        if (error) throw new Error(`${req.requisition_code}: ${error.message}`);
      }
      toast.success(`Đã chốt phân bổ & giữ tồn khả dụng cho ${targets.length} phiếu!`);
      await loadAllData();
    } catch (err) {
      console.error('Lỗi chốt phân bổ:', err);
      toast.error(`Lỗi chốt phân bổ: ${err.message || err}`);
    } finally {
      setBusyAction('');
    }
  };

  // 2. Phát hành Phiếu xuất kho FEFO từ các phiếu đã ALLOCATED
  const handleCreateStockIssues = async (singleReq = null) => {
    const targets = singleReq
      ? [singleReq]
      : filteredRequisitions.filter(
          (r) => selectedReqIds[r.id] && r.fulfillment_status === 'ALLOCATED'
        );

    if (targets.length === 0) {
      toast.warning('Chỉ các phiếu ở trạng thái "Đã chốt phân bổ" mới có thể phát hành xuất kho FEFO.');
      return;
    }

    setBusyAction('ISSUE');
    let createdCount = 0;
    let skippedNoStockCount = 0;

    try {
      for (const req of targets) {
        const hasStockLine = (Array.isArray(req.allocated_items) ? req.allocated_items : []).some(
          (x) => Number(x.from_stock_qty || 0) > 0
        );
        if (!hasStockLine) {
          skippedNoStockCount += 1;
          continue;
        }

        const { error } = await supabase.rpc('fn_create_issues_from_allocation', {
          p_requisition_id: req.id,
          p_warehouse: selectedWarehouse,
          p_export_date: req.usage_date || new Date().toISOString().slice(0, 10),
          p_idempotency_key: crypto.randomUUID(),
        });
        if (error) throw new Error(`${req.requisition_code}: ${error.message}`);
        createdCount += 1;
      }

      if (createdCount > 0) {
        toast.success(
          `Đã phát hành ${createdCount} phiếu xuất kho FEFO từ ${selectedWarehouse}!` +
            (skippedNoStockCount > 0
              ? ` (${skippedNoStockCount} phiếu không có dòng lấy kho được bỏ qua)`
              : '')
        );
      } else if (skippedNoStockCount > 0) {
        toast.info(
          'Các phiếu được chọn đều có số lượng "Lấy từ kho = 0", hãy bấm "3. Sinh PO Phần Thiếu" để đặt hàng NCC.'
        );
      }

      await loadAllData();
    } catch (err) {
      console.error('Lỗi xuất kho FEFO:', err);
      toast.error(`Lỗi phát hành xuất kho FEFO: ${err.message || err}`);
    } finally {
      setBusyAction('');
    }
  };

  // 3. Sinh Đơn mua hàng (PO) gom theo NCC cho phần thiếu
  const handleCreatePOFromDeficit = async () => {
    const allocatedIds = filteredRequisitions
      .filter(
        (r) =>
          selectedReqIds[r.id] &&
          ['ALLOCATED', 'ISSUED'].includes(r.fulfillment_status || '') &&
          (!Array.isArray(r.po_ids) || r.po_ids.length === 0)
      )
      .map((r) => r.id);

    if (allocatedIds.length === 0) {
      toast.warning(
        'Vui lòng chọn các phiếu đã chốt phân bổ (chưa sinh PO) và có cột "Cần đặt NCC > 0".'
      );
      return;
    }

    setBusyAction('CREATE_PO');
    try {
      const deliveryDate = poDeliveryDate || getTomorrowIso();
      const notes = `PO tổng hợp tự động từ Kế toán Kho (${allocatedIds.length} phiếu tổ bếp)`;
      // Cùng bộ phiếu + ngày + ghi chú -> cùng khoá: bấm lại/mạng lỗi không sinh PO trùng.
      const idempotencyKey = getIdempotencyKey(
        createPoKeyRef,
        JSON.stringify([[...allocatedIds].sort(), deliveryDate, notes])
      );
      const { data, error } = await supabase.rpc('fn_create_po_from_deficit', {
        p_requisition_ids: allocatedIds,
        p_target_delivery_date: deliveryDate,
        p_notes: notes,
        p_idempotency_key: idempotencyKey,
      });

      if (error) throw error;
      clearIdempotencyKey(createPoKeyRef);
      const poCodes = Array.isArray(data?.po_codes) ? data.po_codes.join(', ') : '';
      toast.success(
        `Đã sinh ${data?.po_count || 0} Đơn mua hàng (PO) theo nhà cung cấp${poCodes ? `: ${poCodes}` : ''}!`
      );
      await loadAllData();
    } catch (err) {
      console.error('Lỗi sinh PO từ phần thiếu:', err);
      toast.error(`Không thể sinh PO: ${err.message || err}`);
    } finally {
      setBusyAction('');
    }
  };

  // 4. Xuất Excel Bảng Tổng Hợp Phân Bổ & Đặt Hàng
  const handleExportExcel = () => {
    if (consolidatedRows.length === 0) {
      toast.warning('Chưa có dữ liệu tổng hợp để xuất Excel.');
      return;
    }

    const summarySheetData = consolidatedRows.map((r, idx) => ({
      STT: idx + 1,
      'Mã NVL': r.code,
      'Tên nguyên liệu': r.name,
      ĐVT: r.unit,
      'Trạng thái danh mục': r.in_catalog ? 'Chuẩn danh mục' : 'Mã tạm tổ bếp',
      'Số phiếu gộp': r.merged_req_count,
      'Tồn thực tế': r.stock_quantity,
      'Đang giữ chỗ': r.reserved_qty,
      'Tồn khả dụng': r.available_qty,
      'Lô tồn lâu ngày / HSD sớm': r.oldest_batch
        ? `${r.oldest_batch.batch_code} (HSD: ${r.oldest_batch.expiry_date || 'N/A'})`
        : '-',
      'Cận hạn <=3 ngày': r.expiring_3d_qty,
      'Tổng tổ đặt': r.total_requested_qty,
      'Lấy từ kho': r.from_stock_qty,
      'Cần đặt thêm NCC': r.order_more_qty,
      'Đơn giá chuẩn': r.unit_price,
      'Thành tiền đặt NCC': Math.round(r.order_more_qty * r.unit_price),
      'Nhà cung cấp': r.supplier_name,
    }));

    const detailSheetData = [];
    for (const req of filteredRequisitions) {
      if (!selectedReqIds[req.id]) continue;
      const items = Array.isArray(req.items) ? req.items : [];
      const reqDraft = draftAllocations[req.id] || {};
      items.forEach((it, idx) => {
        const code = normalizeItemCode(it);
        const reqQty = Number(it.approved_qty ?? it.requested_qty ?? 0);
        const alloc = reqDraft[idx] || { from_stock_qty: 0, order_more_qty: reqQty };
        detailSheetData.push({
          'Mã phiếu': req.requisition_code,
          'Ngày sử dụng': req.usage_date,
          'Tổ / Bộ phận': req.dept_name || req.dept_code,
          'Trạng thái':
            STATUS_META[req.fulfillment_status || 'SUBMITTED']?.label || req.fulfillment_status,
          'Mã NVL': code,
          'Tên nguyên liệu': it.material_name || it.item_name || code,
          ĐVT: it.unit || 'kg',
          'Tổ yêu cầu': reqQty,
          'Xuất từ kho': alloc.from_stock_qty,
          'Đặt thêm NCC': alloc.order_more_qty,
          'Nhà cung cấp': it.supplier_name || ingredientsMap[code]?.supplier_name || '',
        });
      });
    }

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(summarySheetData);
    const ws2 = XLSX.utils.json_to_sheet(detailSheetData);
    XLSX.utils.book_append_sheet(wb, ws1, 'TongHop_PhanBo_Kho');
    XLSX.utils.book_append_sheet(wb, ws2, 'ChiTiet_TheoTo');

    const dateTag = showAllDates ? new Date().toISOString().slice(0, 10) : usageDate;
    XLSX.writeFile(wb, `Bang_Tong_Hop_Phan_Bo_Kho_${dateTag}.xlsx`);
    toast.success('Đã xuất file Excel bảng tổng hợp phân bổ & đặt hàng!');
  };

  // 5. Gọi Gemini AI Agent rà soát bảng tổng hợp (chỉ đọc, không chặn)
  const handleRunAiAudit = async () => {
    setAiLoading(true);
    try {
      const snapshot = {
        usage_date_filter: showAllDates ? 'ALL' : usageDate,
        selected_warehouse: selectedWarehouse,
        requisition_count: kpiStats.selectedCount,
        consolidated_items: consolidatedRows.slice(0, 60).map((r) => ({
          code: r.code,
          name: r.name,
          unit: r.unit,
          in_catalog: r.in_catalog,
          merged_req_count: r.merged_req_count,
          available_qty: r.available_qty,
          oldest_batch: r.oldest_batch,
          expiring_3d_qty: r.expiring_3d_qty,
          total_requested_qty: r.total_requested_qty,
          from_stock_qty: r.from_stock_qty,
          order_more_qty: r.order_more_qty,
          supplier_name: r.supplier_name,
        })),
      };

      const { data, error } = await supabase.functions.invoke('gemini-analyze', {
        body: {
          action: 'AGENT_WAREHOUSE_REQUISITION_AUDIT',
          question:
            aiQuestion.trim() ||
            'Rà soát bất thường số lượng tổ đặt, lô tồn lâu ngày/cận hạn FEFO chưa dùng và các mã NVL chưa chuẩn hóa danh mục.',
          warehouse_snapshot: snapshot,
        },
      });

      if (error) throw error;
      setAiReport(data?.data || null);
      toast.success('Đã hoàn tất rà soát bảng tổng hợp!');
    } catch (err) {
      console.error('Lỗi gọi Gemini AI Audit:', err);
      toast.error(`Không thể gọi trợ lý AI: ${err.message || err}`);
    } finally {
      setAiLoading(false);
    }
  };

  const toggleSelectAll = (checked) => {
    const next = {};
    for (const r of filteredRequisitions) {
      next[r.id] = checked;
    }
    setSelectedReqIds(next);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-5 space-y-4">
      {/* HEADER */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Layers className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Kế Toán Kho & Điều Phối Đặt Hàng
            </h1>
            <p className="text-xs text-slate-500">
              Gộp phiếu trùng mã NVL • Ưu tiên tồn lâu ngày / FEFO • Chốt phân bổ & Sinh PO tự động
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadAllData}
            disabled={loading}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Xuất Excel
          </button>

          <button
            type="button"
            onClick={() => handleAllocateSelected(null)}
            disabled={Boolean(busyAction)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {busyAction === 'ALLOCATE' ? 'Đang chốt...' : '1. Chốt Phân Bổ'}
          </button>

          <button
            type="button"
            onClick={() => handleCreateStockIssues(null)}
            disabled={Boolean(busyAction)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
          >
            <Truck className="h-3.5 w-3.5" />
            {busyAction === 'ISSUE' ? 'Đang xuất FEFO...' : '2. Xuất Kho FEFO'}
          </button>

          <button
            type="button"
            onClick={handleCreatePOFromDeficit}
            disabled={Boolean(busyAction)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {busyAction === 'CREATE_PO' ? 'Đang sinh PO...' : '3. Sinh PO Phần Thiếu'}
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Phiếu đặt hàng (Chọn / Tổng)
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-900">{kpiStats.selectedCount}</span>
            <span className="text-xs text-slate-500">/ {kpiStats.totalReqs} phiếu</span>
          </div>
          <div className="mt-0.5 text-xs text-amber-600 font-medium">
            {kpiStats.pendingCount} chờ phân bổ • {kpiStats.allocatedCount} đã chốt
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Giá trị xuất từ tồn kho
          </div>
          <div className="mt-1 text-xl font-bold text-emerald-600">
            {formatCurrency(kpiStats.totalFromStockValue)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Ưu tiên tồn lâu ngày • Kho: <strong className="text-slate-700">{selectedWarehouse}</strong>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Dự kiến đặt mua thêm (PO)
          </div>
          <div className="mt-1 text-xl font-bold text-indigo-600">
            {formatCurrency(kpiStats.totalPoOrderValue)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Tự động gom theo NCC</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Lô cận hạn (≤ 3 ngày)
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-xl font-bold ${
                kpiStats.expiringWarningItems > 0 ? 'text-rose-600' : 'text-slate-800'
              }`}
            >
              {kpiStats.expiringWarningItems}
            </span>
            <span className="text-xs text-slate-500">mặt hàng</span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Ưu tiên xuất trước FEFO</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Chứng từ liên thông
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-xl font-bold text-slate-900">{linkedIssues.length} PXK</span>
            <span className="text-slate-300">|</span>
            <span className="text-xl font-bold text-blue-600">{linkedPOs.length} PO</span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Đồng bộ Realtime 2 chiều</div>
        </div>
      </div>

      {/* FILTER & WAREHOUSE CONFIG BAR */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm md:grid-cols-2 lg:grid-cols-6">
        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Calendar className="h-3 w-3" /> Ngày sử dụng
          </label>
          <div className="flex items-center gap-1.5">
            <input aria-label="Chọn ngày"
              type="date"
              value={usageDate}
              disabled={showAllDates}
              onChange={(e) => setUsageDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
            />
            <button
              type="button"
              onClick={() => setShowAllDates((v) => !v)}
              className={`min-h-11 shrink-0 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                showAllDates
                  ? 'border-blue-200 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {showAllDates ? 'Tất cả' : 'Theo ngày'}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Building2 className="h-3 w-3" /> Tổ / Bộ phận
          </label>
          <select aria-label="Chọn giá trị lọc"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="ALL">Tất cả các tổ ({deptOptions.length})</option>
            {deptOptions.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Trạng thái phiếu
          </label>
          <select aria-label="Trạng thái phiếu"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="SUBMITTED">Chờ phân bổ</option>
            <option value="ALLOCATED">Đã chốt phân bổ</option>
            <option value="ISSUED">Đã xuất kho FEFO</option>
            <option value="RECEIVED_BY_DEPT">Tổ đã nhận đủ</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Kho xuất FEFO
          </label>
          <select aria-label="Kho xuất FEFO"
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
            className="w-full rounded-xl border border-emerald-200 bg-emerald-50/50 px-2.5 py-1.5 text-xs font-semibold text-emerald-900"
          >
            {WAREHOUSE_OPTIONS.map((wh) => (
              <option key={wh} value={wh}>
                {wh}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Ngày giao PO dự kiến
          </label>
          <input aria-label="Ngày giao PO dự kiến"
            type="date"
            value={poDeliveryDate}
            onChange={(e) => setPoDeliveryDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Search className="h-3 w-3" /> Tìm mã phiếu / NVL
          </label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="YCMH-, NVL-001, Bún..."
            className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800"
          />
        </div>
      </div>

      {/* THANH GEMINI AI THU GỌN 1 DÒNG (CHỈ MỞ RỘNG KHI BẤM RÀ SOÁT) */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-cyan-50/60 px-4 py-2.5 shadow-sm">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-bold text-slate-900">
              Trợ Lý Gemini AI Kế Toán Kho
            </span>
            <span className="hidden sm:inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
              Chỉ đọc • Không chặn thao tác
            </span>
          </div>

          <div className="flex flex-1 items-center gap-2 lg:max-w-xl">
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="Hỏi AI đối soát tồn cận hạn FEFO, mã NVL chưa khớp..."
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleRunAiAudit}
              disabled={aiLoading}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              {aiLoading ? 'Đang rà soát...' : 'AI Rà Soát'}
            </button>
          </div>
        </div>

        {aiReport && (
          <div className="mt-2.5 space-y-2 border-t border-indigo-100 pt-2.5">
            <div className="flex items-start justify-between gap-2 rounded-xl bg-white/90 p-2.5 text-xs text-slate-800 border border-indigo-100">
              <div>
                <strong className="text-indigo-700">Nhận định tổng hợp: </strong>
                {aiReport.executive_summary}
              </div>
              <button
                type="button"
                onClick={() => setAiReport(null)}
                title="Thu gọn kết quả AI"
                className="max-md:min-h-11 max-md:min-w-11 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {Array.isArray(aiReport.soft_alerts) && aiReport.soft_alerts.length > 0 && (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {aiReport.soft_alerts.map((al, i) => {
                  const isCrit = al.level === 'CRITICAL_SOFT';
                  const isWarn = al.level === 'WARN_SOFT';
                  return (
                    <div
                      key={`${al.code}-${i}`}
                      className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs ${
                        isCrit
                          ? 'border-rose-200 bg-rose-50 text-rose-900'
                          : isWarn
                            ? 'border-amber-200 bg-amber-50 text-amber-900'
                            : 'border-sky-200 bg-sky-50 text-sky-900'
                      }`}
                    >
                      {isCrit ? (
                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                      ) : isWarn ? (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      ) : (
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
                      )}
                      <div>
                        <div className="font-semibold">{al.message}</div>
                        {al.recommended_action && (
                          <div className="mt-0.5 text-xs opacity-85">
                            Gợi ý: {al.recommended_action}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* TABS NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('CONSOLIDATED')}
            className={`max-md:min-h-11 inline-flex items-center gap-1.5 border-b-2 px-4 py-2 text-xs font-bold transition-colors ${
              activeTab === 'CONSOLIDATED'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            Tổng hợp theo Mặt hàng ({consolidatedRows.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('REQUISITIONS')}
            className={`max-md:min-h-11 inline-flex items-center gap-1.5 border-b-2 px-4 py-2 text-xs font-bold transition-colors ${
              activeTab === 'REQUISITIONS'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            Chi tiết Phiếu từng Tổ ({filteredRequisitions.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('LINKED_DOCS')}
            className={`max-md:min-h-11 inline-flex items-center gap-1.5 border-b-2 px-4 py-2 text-xs font-bold transition-colors ${
              activeTab === 'LINKED_DOCS'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Truck className="h-3.5 w-3.5" />
            Phiếu Xuất Kho & PO Đã Sinh ({linkedIssues.length + linkedPOs.length})
          </button>
        </div>

        <div className="flex items-center gap-3 pb-1 text-xs text-slate-600">
          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
            <input
              type="checkbox"
              checked={
                filteredRequisitions.length > 0 &&
                filteredRequisitions.every((r) => Boolean(selectedReqIds[r.id]))
              }
              onChange={(e) => toggleSelectAll(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
            />
            Chọn tất cả ({kpiStats.selectedCount}/{filteredRequisitions.length} phiếu)
          </label>
        </div>
      </div>

      {/* TAB 1: BẢNG TỔNG HỢP THEO MẶT HÀNG */}
      {activeTab === 'CONSOLIDATED' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                  <th className="px-3 py-3">Mã NVL</th>
                  <th className="px-3 py-3">Tên nguyên liệu</th>
                  <th className="px-3 py-3 text-center">ĐVT</th>
                  <th className="px-3 py-3 text-right">Tồn thực</th>
                  <th className="px-3 py-3 text-right">Giữ chỗ</th>
                  <th className="px-3 py-3 text-right">Khả dụng</th>
                  <th className="px-3 py-3">Lô tồn lâu ngày / FEFO</th>
                  <th className="px-3 py-3 text-right">Cận hạn ≤3d</th>
                  <th className="px-3 py-3 text-right bg-amber-50/70">Tổng tổ đặt</th>
                  <th className="px-3 py-3 text-right bg-emerald-50/70">Lấy từ kho</th>
                  <th className="px-3 py-3 text-right bg-indigo-50/70">Cần đặt NCC</th>
                  <th className="px-3 py-3">Nhà cung cấp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {consolidatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-10 text-center text-slate-400">
                      Chưa có dòng nguyên liệu nào cho bộ lọc hiện tại. Bấm "Tất cả" ở ô Ngày sử dụng hoặc kiểm tra tab "Chi tiết Phiếu từng Tổ".
                    </td>
                  </tr>
                ) : (
                  consolidatedRows.map((row) => (
                    <tr key={row.code} className="hover:bg-slate-50/80">
                      <td className="px-3 py-2.5 font-mono font-semibold text-slate-800">
                        <div>{row.code}</div>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {row.merged_req_count > 1 && (
                            <span className="inline-block rounded bg-blue-100 px-1.5 py-0.5 text-xs font-sans font-semibold text-blue-800">
                              Gộp {row.merged_req_count} phiếu
                            </span>
                          )}
                          {!row.in_catalog && (
                            <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs font-sans font-semibold text-amber-800">
                              Mã tạm tổ
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{row.name}</div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {row.dept_breakdown
                            .map((d) => `${d.dept_name}: ${formatNumber(d.qty)}`)
                            .join(' • ')}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center text-slate-600">{row.unit}</td>
                      <td className="px-3 py-2.5 text-right font-medium text-slate-700">
                        {formatNumber(row.stock_quantity)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-amber-600">
                        {formatNumber(row.reserved_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                        {formatNumber(row.available_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">
                        {row.oldest_batch ? (
                          <div>
                            <span className="font-mono font-semibold text-slate-800">
                              {row.oldest_batch.batch_code}
                            </span>{' '}
                            ({formatNumber(row.oldest_batch.qty)})
                            <div className="text-xs text-slate-500">
                              HSD: {row.oldest_batch.expiry_date || 'Không ghi'}
                              {row.oldest_batch.warehouse ? ` • ${row.oldest_batch.warehouse}` : ''}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {row.expiring_3d_qty > 0 ? (
                          <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
                            {formatNumber(row.expiring_3d_qty)}
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-amber-800 bg-amber-50/40">
                        {formatNumber(row.total_requested_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-emerald-700 bg-emerald-50/40">
                        {formatNumber(row.from_stock_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-indigo-700 bg-indigo-50/40">
                        {formatNumber(row.order_more_qty)}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">{row.supplier_name}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CHI TIẾT TỪNG PHIẾU CỦA CÁC TỔ */}
      {activeTab === 'REQUISITIONS' && (
        <div className="space-y-4">
          {filteredRequisitions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
              Không có phiếu đặt hàng nào khớp bộ lọc hiện tại.
            </div>
          ) : (
            filteredRequisitions.map((req) => {
              const fStatus = req.fulfillment_status || 'SUBMITTED';
              const meta = STATUS_META[fStatus] || STATUS_META.SUBMITTED;
              const isLocked = fStatus === 'ISSUED' || fStatus === 'RECEIVED_BY_DEPT';
              const items = Array.isArray(req.items) ? req.items : [];
              const reqDraft = draftAllocations[req.id] || {};

              return (
                <div
                  key={req.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  {/* Header phiếu */}
                  <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/80 p-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedReqIds[req.id])}
                        onChange={(e) =>
                          setSelectedReqIds((prev) => ({ ...prev, [req.id]: e.target.checked }))
                        }
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900">
                            {req.requisition_code}
                          </span>
                          <span className="rounded-lg bg-slate-200/70 px-2 py-0.5 text-xs font-semibold text-slate-800">
                            {req.dept_name || req.dept_code}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          Ngày sử dụng: <strong>{req.usage_date}</strong> • Số dòng NVL:{' '}
                          <strong>{items.length}</strong>
                          {Array.isArray(req.issue_ids) && req.issue_ids.length > 0 && (
                            <span className="ml-2 text-emerald-700 font-semibold">
                              • Đã gắn {req.issue_ids.length} Phiếu xuất kho
                            </span>
                          )}
                          {Array.isArray(req.po_ids) && req.po_ids.length > 0 && (
                            <span className="ml-2 text-indigo-700 font-semibold">
                              • Đã gắn {req.po_ids.length} PO
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={() => handleAllocateSelected(req)}
                          disabled={Boolean(busyAction)}
                          className="max-md:min-h-11 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          Chốt phân bổ phiếu này
                        </button>
                      )}

                      {fStatus === 'ALLOCATED' && (
                        <button
                          type="button"
                          onClick={() => handleCreateStockIssues(req)}
                          disabled={Boolean(busyAction)}
                          className="max-md:min-h-11 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Xuất kho FEFO
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bảng chi tiết từng dòng của phiếu */}
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 bg-white text-xs font-semibold uppercase text-slate-500">
                          <th className="px-3 py-2">Mã NVL</th>
                          <th className="px-3 py-2">Tên nguyên liệu</th>
                          <th className="px-3 py-2 text-center">ĐVT</th>
                          <th className="px-3 py-2 text-right">Khả dụng kho</th>
                          <th className="px-3 py-2">Lô lâu ngày</th>
                          <th className="px-3 py-2 text-right">Tổ đặt</th>
                          <th className="px-3 py-2 text-right">Lấy từ kho (Sửa được)</th>
                          <th className="px-3 py-2 text-right">Đặt thêm NCC</th>
                          <th className="px-3 py-2">Nhà cung cấp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {items.map((it, idx) => {
                          const code = normalizeItemCode(it);
                          const ing = ingredientsMap[code];
                          const oldestBatch = oldestBatchInfoMap[code] || null;
                          const avail = ing
                            ? Math.max(
                                0,
                                Number(
                                  ing.available_qty ??
                                    Number(ing.stock_quantity || 0) - Number(ing.reserved_qty || 0)
                                )
                              )
                            : 0;
                          const reqQty = Math.max(
                            0,
                            toStockQty(it.approved_qty ?? it.requested_qty ?? 0, it.unit, ing?.unit)
                          );
                          const alloc = reqDraft[idx] || {
                            from_stock_qty: 0,
                            order_more_qty: reqQty,
                          };

                          return (
                            <tr key={`${req.id}-${idx}`} className="hover:bg-slate-50/70">
                              <td className="px-3 py-2 font-mono font-semibold text-slate-800">
                                {code}
                              </td>
                              <td className="px-3 py-2 font-medium text-slate-900">
                                {ing?.item_name || it.material_name || it.item_name}
                                {!ing && (
                                  <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                                    Chưa có trong kho
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2 text-center text-slate-600">
                                {ing?.unit || it.unit || 'kg'}
                              </td>
                              <td className="px-3 py-2 text-right font-semibold text-slate-700">
                                {ing ? formatNumber(avail) : '0'}
                              </td>
                              <td className="px-3 py-2 text-xs text-slate-500">
                                {oldestBatch
                                  ? `${oldestBatch.batch_code} • HSD ${oldestBatch.expiry_date || 'N/A'}`
                                  : '-'}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-slate-900">
                                {formatNumber(reqQty)}
                              </td>
                              <td className="px-3 py-2 text-right">
                                {isLocked || !ing ? (
                                  <span className="font-bold text-emerald-700">
                                    {formatNumber(alloc.from_stock_qty)}
                                  </span>
                                ) : (
                                  <input
                                    type="number"
                                    min={0}
                                    max={Math.min(reqQty, avail)}
                                    step="any"
                                    value={alloc.from_stock_qty}
                                    onChange={(e) =>
                                      handleUpdateLineAllocation(
                                        req.id,
                                        idx,
                                        e.target.value,
                                        reqQty,
                                        avail
                                      )
                                    }
                                    className="w-24 rounded-lg border border-emerald-300 bg-emerald-50/40 px-2 py-1 text-right font-bold text-emerald-800 focus:border-emerald-500 focus:outline-none"
                                  />
                                )}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-indigo-700">
                                {formatNumber(alloc.order_more_qty)}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {ing?.supplier_name || it.supplier_name || 'NCC CHƯA PHÂN LOẠI'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: PHIẾU XUẤT KHO & PO ĐÃ LIÊN THÔNG */}
      {activeTab === 'LINKED_DOCS' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Cột trái: Phiếu xuất kho FEFO */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 bg-emerald-50/60 px-4 py-3">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-emerald-600" />
                <h3 className="text-xs font-bold uppercase text-emerald-950">
                  Phiếu Xuất Kho FEFO Từ Đặt Hàng ({linkedIssues.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate('/export')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
              >
                Mở Sổ Xuất Kho <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {linkedIssues.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Chưa có phiếu xuất kho nào được sinh từ đặt hàng tổ bếp.
                </div>
              ) : (
                linkedIssues.map((iss) => (
                  <div key={iss.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div>
                      <div className="font-mono font-bold text-slate-900">{iss.export_code}</div>
                      <div className="text-slate-500">
                        Kho: <strong>{iss.warehouse}</strong> • Ngày: {iss.export_date} • Tổ:{' '}
                        {iss.dept_code || 'N/A'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-emerald-700">
                        {formatCurrency(iss.total_amount)}
                      </div>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                          iss.confirmed_by_dept
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {iss.confirmed_by_dept ? 'Tổ đã ký nhận' : 'Chờ tổ nhận'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Cột phải: Đơn mua hàng PO sinh từ phần thiếu */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 bg-indigo-50/60 px-4 py-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase text-indigo-950">
                  Đơn Mua Hàng (PO) Sinh Từ Phần Thiếu ({linkedPOs.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate('/po')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
              >
                Mở Quản Lý PO <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {linkedPOs.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Chưa có PO nào được sinh từ nhu cầu thiếu của tổ bếp.
                </div>
              ) : (
                linkedPOs.map((po) => (
                  <div key={po.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div>
                      <div className="font-mono font-bold text-slate-900">{po.po_code}</div>
                      <div className="font-medium text-slate-700">{po.supplier_name}</div>
                      <div className="text-xs text-slate-500">
                        Ngày đặt: {po.order_date} • Giao dự kiến: {po.target_delivery_date || 'N/A'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-indigo-700">
                        {formatCurrency(po.total_amount)}
                      </div>
                      <span className="inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800">
                        {po.status || 'DRAFT'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}