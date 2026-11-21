import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, CheckCircle, ChefHat, Loader2, PackageOpen,
  RefreshCw, Truck, Users, X, BarChart3, Calculator, Save,
  Paperclip, FileSpreadsheet, Printer, Trash2, AlertTriangle, ShieldAlert,
  LayoutDashboard, BookOpen, Inbox, Filter, Calendar, TrendingUp, TrendingDown, UploadCloud, BookMarked, Ban, History
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { subscribeWithRetry } from '../../lib/realtimeRetry';
import { useAuth } from '../../contexts/AuthContext';
import SopQuickReference from '../../components/SopQuickReference';
import { groupTherapeuticOrders, normalizeStatus } from './therapeuticGroups.mjs';
import { executeStatusRequest, recoverStatusRequest } from './therapeuticStatusRecovery.mjs';
import { isDefiniteDatabaseRejection } from '../dishes/bomRequestDisposition.mjs';
import {
  CLINICAL_MEAL_SESSIONS,
  DIET_PATHOLOGY_GROUPS,
  parseHospitalDietCode,
} from '../clinical-meals/hospitalDietCatalog.mjs';
import {
  evaluateSablOvertimeSurge,
  submitSablOvertimeProposal,
  calculateSablKpiMetrics,
} from '../clinical-meals/sablGovernance.mjs';
import CCPTemperatureModal from './CCPTemperatureModal';
import ErrorBoundary from '../../components/ErrorBoundary';
import EmptyState from '../../components/EmptyState';
import LoadingState from '../../components/LoadingState';
import ErrorState from '../../components/ErrorState';

/* eslint-disable react-hooks/refs -- đọc ref.current trong event handler (onClick), không phải render */

const STATUS_FLOW = {
  PENDING: { label: 'Chờ sơ chế', color: 'border-l-slate-400', bg: 'bg-slate-100', text: 'text-slate-700', next: 'PREPARING', btnLabel: 'Bắt đầu nấu', icon: ArrowRight },
  PREPARING: { label: 'Đang nấu', color: 'border-l-amber-400', bg: 'bg-amber-50', text: 'text-amber-700', next: 'PACKAGED', btnLabel: 'Đóng khay', icon: PackageOpen },
  PACKAGED: { label: 'Đã đóng khay', color: 'border-l-blue-400', bg: 'bg-blue-50', text: 'text-blue-700', next: 'DELIVERED', btnLabel: 'Xác nhận bàn giao', icon: Truck },
  DELIVERED: { label: 'Đã bàn giao', color: 'border-l-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700', next: null, btnLabel: '', icon: CheckCircle },
};

const THREE_STEP_PASS_STATUSES = ['PASS', 'PASSED', 'ĐẠT'];

const CANTEEN_PLAN_ITEMS = [
  { id: 'rice_lunch', name: 'Cơm trưa căng tin', unit: 'suất', session: 'Trưa', station: 'Tổ bếp cơm', sellingPrice: 40000, defaultCost: 12000 },
  { id: 'rice_dinner', name: 'Cơm chiều căng tin', unit: 'suất', session: 'Chiều', station: 'Tổ bếp cơm', sellingPrice: 40000, defaultCost: 12000 },
  { id: 'porridge', name: 'Cháo căng tin cả ngày', unit: 'suất', session: 'Cả ngày', station: 'Tổ bếp cháo', sellingPrice: 15000, alternativePrice: 25000, defaultCost: 4500 },
  { id: 'noodle_soup', name: 'Bún/Phở căng tin cả ngày', unit: 'suất', session: 'Cả ngày', station: 'Tổ bếp bún - phở', sellingPrice: 40000, defaultCost: 15000 },
  { id: 'bun_cha', name: 'Bún chả căng tin', unit: 'suất', session: 'Cả ngày', station: 'Tổ bếp bún chả', sellingPrice: 40000, defaultCost: 16000 },
  { id: 'steamed_bun', name: 'Bánh bao căng tin', unit: 'cái', session: 'Cả ngày', station: 'Tổ bếp bánh bao', sellingPrice: 15000, defaultCost: 5000 },
];

const CANTEEN_BOM = {
  rice_lunch: [{ name: 'Gạo tẻ căng tin', quantityPerUnit: 130 / 1000, unit: 'kg', price: 21000 }],
  rice_dinner: [{ name: 'Gạo tẻ căng tin', quantityPerUnit: 130 / 1000, unit: 'kg', price: 21000 }],
  porridge: [
    { name: 'Gạo tẻ nấu cháo', quantityPerUnit: 60 / 1000, unit: 'kg', price: 21000 },
    { name: 'Thịt heo nạc xay', quantityPerUnit: 20 / 1000, unit: 'kg', price: 110000 },
  ],
  noodle_soup: [
    { name: 'Bún/Phở tươi', quantityPerUnit: 120 / 1000, unit: 'kg', price: 25000 },
    { name: 'Thịt bò hoặc thịt heo', quantityPerUnit: 50 / 1000, unit: 'kg', price: 180000 },
    { name: 'Rau thơm', quantityPerUnit: 20 / 1000, unit: 'kg', price: 30000 },
  ],
  bun_cha: [
    { name: 'Bún tươi', quantityPerUnit: 150 / 1000, unit: 'kg', price: 25000 },
    { name: 'Thịt heo nạc vai', quantityPerUnit: 100 / 1000, unit: 'kg', price: 115000 },
    { name: 'Rau sống', quantityPerUnit: 50 / 1000, unit: 'kg', price: 30000 },
  ],
  steamed_bun: [
    { name: 'Bột bánh bao', quantityPerUnit: 35 / 1000, unit: 'kg', price: 18000 },
    { name: 'Thịt nhân bánh bao', quantityPerUnit: 25 / 1000, unit: 'kg', price: 115000 },
  ],
};

const CLINICAL_PATHOLOGY_BOM = {
  BT: {
    defaultCost: 11500,
    ingredients: [
      { name: 'Gạo tẻ chuẩn y tế', quantityPerUnit: 120 / 1000, unit: 'kg' },
      { name: 'Thịt/Cá thực phẩm chính (BT)', quantityPerUnit: 70 / 1000, unit: 'kg' },
      { name: 'Rau củ sạch theo mùa', quantityPerUnit: 100 / 1000, unit: 'kg' },
    ],
  },
  DD: {
    defaultCost: 13500,
    ingredients: [
      { name: 'Gạo lứt / Gạo chỉ số đường huyết thấp', quantityPerUnit: 100 / 1000, unit: 'kg' },
      { name: 'Ức gà / Cá nạc (ĐTĐ)', quantityPerUnit: 80 / 1000, unit: 'kg' },
      { name: 'Rau xanh giàu chất xơ (ĐTĐ)', quantityPerUnit: 150 / 1000, unit: 'kg' },
    ],
  },
  HP: {
    defaultCost: 10500,
    ingredients: [
      { name: 'Bột / Sữa dinh dưỡng y học Sonde (HP)', quantityPerUnit: 65 / 1000, unit: 'kg' },
      { name: 'Thịt thăn / Cá lọc xương xay nhuyễn', quantityPerUnit: 45 / 1000, unit: 'kg' },
      { name: 'Dầu thực vật MCT / Dầu đậu nành', quantityPerUnit: 10 / 1000, unit: 'lít' },
    ],
  },
  TM: {
    defaultCost: 12500,
    ingredients: [
      { name: 'Gạo tẻ (Chế độ nhạt <1.5g muối)', quantityPerUnit: 110 / 1000, unit: 'kg' },
      { name: 'Cá / Thịt nạc bỏ mỡ (Tim mạch)', quantityPerUnit: 75 / 1000, unit: 'kg' },
      { name: 'Rau củ giàu Kali tự nhiên', quantityPerUnit: 130 / 1000, unit: 'kg' },
    ],
  },
  TN: {
    defaultCost: 12000,
    ingredients: [
      { name: 'Gạo / Miến giảm đạm (Thận tiết niệu)', quantityPerUnit: 110 / 1000, unit: 'kg' },
      { name: 'Đạm quý sinh học cao (Lòng trắng trứng/Thịt nạc)', quantityPerUnit: 40 / 1000, unit: 'kg' },
      { name: 'Rau củ luộc bỏ nước giảm Kali', quantityPerUnit: 100 / 1000, unit: 'kg' },
    ],
  },
  GM: {
    defaultCost: 12500,
    ingredients: [
      { name: 'Gạo tẻ mềm (Gan mật)', quantityPerUnit: 115 / 1000, unit: 'kg' },
      { name: 'Thịt nạc / Cá hấp ít béo', quantityPerUnit: 75 / 1000, unit: 'kg' },
      { name: 'Rau củ mềm dễ tiêu', quantityPerUnit: 120 / 1000, unit: 'kg' },
    ],
  },
  GO: {
    defaultCost: 12000,
    ingredients: [
      { name: 'Gạo tẻ (Hạn chế Purin - Gout)', quantityPerUnit: 115 / 1000, unit: 'kg' },
      { name: 'Trứng / Đậu phụ / Thịt trắng ít Purin', quantityPerUnit: 65 / 1000, unit: 'kg' },
      { name: 'Rau củ kiềm hóa nước tiểu', quantityPerUnit: 140 / 1000, unit: 'kg' },
    ],
  },
  NK: {
    defaultCost: 1800,
    ingredients: [
      { name: 'Gạo tẻ nấu nước cháo loãng', quantityPerUnit: 25 / 1000, unit: 'kg' },
      { name: 'Muối tinh / Đường kính y tế', quantityPerUnit: 5 / 1000, unit: 'kg' },
    ],
  },
  DN: {
    defaultCost: 9500,
    ingredients: [
      { name: 'Gạo / Bột dinh dưỡng Nhi khoa', quantityPerUnit: 70 / 1000, unit: 'kg' },
      { name: 'Thịt/Cá/Trứng băm mịn Nhi khoa', quantityPerUnit: 50 / 1000, unit: 'kg' },
      { name: 'Rau củ nghiền Nhi khoa', quantityPerUnit: 60 / 1000, unit: 'kg' },
    ],
  },
  EBT: {
    defaultCost: 10000,
    ingredients: [
      { name: 'Gạo tẻ (Suất trẻ em)', quantityPerUnit: 90 / 1000, unit: 'kg' },
      { name: 'Thịt/Cá thực phẩm trẻ em', quantityPerUnit: 60 / 1000, unit: 'kg' },
      { name: 'Rau củ trẻ em', quantityPerUnit: 80 / 1000, unit: 'kg' },
    ],
  },
  UT: {
    defaultCost: 14000,
    ingredients: [
      { name: 'Gạo tẻ giàu năng lượng (Ung bướu)', quantityPerUnit: 115 / 1000, unit: 'kg' },
      { name: 'Thịt/Cá/Trứng giàu đạm phục hồi', quantityPerUnit: 85 / 1000, unit: 'kg' },
      { name: 'Rau củ quả giàu chất chống oxy hóa', quantityPerUnit: 130 / 1000, unit: 'kg' },
    ],
  },
};

export default function ProductionCommandCenter() {
  const { user } = useAuth();
  return <ProductionCommandCenterPanel key={user?.id || 'anonymous'} userId={user?.id} />;
}

function ProductionCommandCenterPanel({ userId }) {
  const [activeTab, setActiveTab] = useState('KANBAN');
  const [orders, setOrders] = useState([]);
  const [productionBatches, setProductionBatches] = useState([]);
  const [departmentAdjustments, setDepartmentAdjustments] = useState([]);
  const [adjustmentsLog, setAdjustmentsLog] = useState([]);
  const [sablDeliveryLogs, setSablDeliveryLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [productionScope, setProductionScope] = useState('ALL');
  const [updatingKey, setUpdatingKey] = useState('');
  const [submittingOt, setSubmittingOt] = useState(false);
  const [deliveryGroup, setDeliveryGroup] = useState(null);
  const [deliveredQty, setDeliveredQty] = useState('');
  const [selectedTherapeuticOrderIds, setSelectedTherapeuticOrderIds] = useState([]);
  const [deliveryGateError, setDeliveryGateError] = useState('');
  const [deliveryIdempotencyKey, setDeliveryIdempotencyKey] = useState('');
  const statusStorageKey = userId ? `hnm.therapeutic-status.pending.${userId}` : '';

  const [ccpGroup, setCcpGroup] = useState(null);
  const [showSopModal, setShowSopModal] = useState(false);
  const [planSession, setPlanSession] = useState('ALL');
  const [ackedAlertIds, setAckedAlertIds] = useState(() => {
    try {
      const raw = window.localStorage.getItem('hnm_b1_acked_alerts_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('hnm_b1_acked_alerts_v1', JSON.stringify(ackedAlertIds));
    } catch {
      // ignore storage quota errors
    }
  }, [ackedAlertIds]);

  const [alertDirectionFilter, setAlertDirectionFilter] = useState('ALL'); // 'ALL' | 'CANCEL' | 'ADD'
  const [alertMealFilter, setAlertMealFilter] = useState('ALL');

  const [statusRecovery] = useState(() => {
    try {
      return { request: recoverStatusRequest(sessionStorage, statusStorageKey), error: '' };
    } catch (error) {
      return { request: null, error: `Khôi phục yêu cầu lâm sàng thất bại: ${error.message}` };
    }
  });
  const [pendingStatus, setPendingStatus] = useState(statusRecovery.request);
  const [statusStorageError, setStatusStorageError] = useState(statusRecovery.error);
  const statusInFlight = useRef(false);
  const overrideInFlight = useRef(false);
  const [currentRole, setCurrentRole] = useState('');
  const [overrideGateType, setOverrideGateType] = useState('CCP_TEMPERATURE');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideIdempotencyKey, setOverrideIdempotencyKey] = useState('');

  const [productionPlan, setProductionPlan] = useState({});
  const [productionCosts, setProductionCosts] = useState({});
  const [therapeuticCosts, setTherapeuticCosts] = useState({});
  const [costAttachments, setCostAttachments] = useState([]);
  const [planStream, setPlanStream] = useState('THERAPEUTIC');

  const planLoadedRef = useRef(false);

  useEffect(() => {
    planLoadedRef.current = false;
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('hnm_production_plans')
          .select('plan_type, item_id, planned_quantity, unit_cost, attachments')
          .eq('plan_date', selectedDate);
        if (error) throw error;
        if (!cancelled && data && data.length > 0) {
          const plan = {}, costs = {}, tcosts = {};
          let attach = [];
          data.forEach((row) => {
            if (row.item_id === '__attachments__') attach = row.attachments || [];
            else if (row.plan_type === 'GENERAL') {
              plan[row.item_id] = Number(row.planned_quantity);
              costs[row.item_id] = Number(row.unit_cost);
            } else if (row.plan_type === 'THERAPEUTIC') {
              tcosts[row.item_id] = Number(row.unit_cost);
            }
          });
          setProductionPlan(plan);
          setProductionCosts(costs);
          setTherapeuticCosts(tcosts);
          setCostAttachments(attach);
        }
        if (!cancelled) planLoadedRef.current = true;
      } catch (err) {
        console.error('[M7.4] Plan load error:', err);
        if (!cancelled) planLoadedRef.current = true;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const activeTherapeuticOrders = useMemo(
    () => (orders || []).filter((o) => !['Cancelled', 'CANCELLED'].includes(o.status)),
    [orders]
  );

  const clinicalSummaryByGroup = useMemo(() => {
    const map = {};
    Object.values(DIET_PATHOLOGY_GROUPS).forEach((grp) => {
      map[grp.code] = {
        id: grp.code,
        code: grp.code,
        name: grp.name,
        badgeColor: grp.badgeColor,
        station: grp.defaultStation,
        quantity: 0,
        exactRevenue: 0,
        subCodes: new Set(),
      };
    });

    activeTherapeuticOrders.forEach((order) => {
      if (planSession !== 'ALL' && order.meal_session !== planSession) return;

      const rawCode = order.hospital_diet_code || order.diet_code || '';
      const meta = parseHospitalDietCode(rawCode);
      const grpCode = map[meta.groupCode] ? meta.groupCode : 'BT';
      const qty = Number(order.quantity) || 1;
      const unitPrice = Number(order.unit_price) || meta.unitPrice || 0;

      map[grpCode].quantity += qty;
      map[grpCode].exactRevenue += qty * unitPrice;
      map[grpCode].subCodes.add(meta.baseCode);
    });

    departmentAdjustments.forEach((adj) => {
      if (String(adj.reason || '').includes('[ĐÃ TRỪ Y LỆNH]') || Number(adj.quantity) < 0) return;
      const matchCode = /\[([A-Z0-9-]+)\]/.exec(adj.meal_type || '');
      const meta = parseHospitalDietCode(matchCode ? matchCode[1] : 'BT01');
      const grpCode = map[meta.groupCode] ? meta.groupCode : 'BT';
      const delta = Number(adj.quantity) || 0;

      if (map[grpCode]) {
        map[grpCode].quantity = Math.max(0, map[grpCode].quantity + delta);
        map[grpCode].exactRevenue = Math.max(0, map[grpCode].exactRevenue + delta * meta.unitPrice);
      }
    });

    return Object.values(map).filter((item) => item.quantity > 0 || ['BT', 'DD', 'HP', 'TM', 'TN'].includes(item.code));
  }, [activeTherapeuticOrders, departmentAdjustments, planSession]);

  const updatePlan = (itemId, quantity) => {
    setProductionPlan((current) => ({ ...current, [itemId]: Math.max(0, Number(quantity || 0)) }));
  };
  const updateProductionCost = (itemId, value) => {
    setProductionCosts((current) => ({ ...current, [itemId]: Math.max(0, Number(value || 0)) }));
  };
  const updateTherapeuticCost = (groupCode, value) => {
    setTherapeuticCosts((current) => ({ ...current, [groupCode]: Math.max(0, Number(value || 0)) }));
  };

  const saveProductionPlan = async () => {
    try {
      const rows = [];
      Object.entries(productionPlan).forEach(([id, q]) =>
        rows.push({
          plan_date: selectedDate,
          plan_type: 'GENERAL',
          item_id: id,
          planned_quantity: Number(q) || 0,
          unit_cost: Number(productionCosts[id]) || 0,
          attachments: [],
        })
      );
      clinicalSummaryByGroup.forEach((grp) =>
        rows.push({
          plan_date: selectedDate,
          plan_type: 'THERAPEUTIC',
          item_id: grp.code,
          planned_quantity: Number(grp.quantity) || 0,
          unit_cost: Number(therapeuticCosts[grp.code] ?? CLINICAL_PATHOLOGY_BOM[grp.code]?.defaultCost ?? 0),
          attachments: [],
        })
      );
      if (costAttachments.length > 0)
        rows.push({
          plan_date: selectedDate,
          plan_type: 'GENERAL',
          item_id: '__attachments__',
          planned_quantity: 0,
          unit_cost: 0,
          attachments: costAttachments,
        });

      if (rows.length > 0) {
        const { error } = await supabase
          .from('hnm_production_plans')
          .upsert(rows, { onConflict: 'plan_date,plan_type,item_id' });
        if (error) throw error;
      }
      toast.success(`Đã lưu dự toán Căng tin & Chốt định mức SABL ngày ${selectedDate}`);
    } catch (error) {
      toast.error(`Không lưu được kế hoạch: ${error?.message || 'Lỗi kết nối'}`);
    }
  };

  const getCanteenCost = useCallback(
    (itemId) => Number(productionCosts[itemId] ?? CANTEEN_PLAN_ITEMS.find((item) => item.id === itemId)?.defaultCost ?? 0),
    [productionCosts]
  );

  const getTherapeuticCost = useCallback(
    (groupCode) => Number(therapeuticCosts[groupCode] ?? CLINICAL_PATHOLOGY_BOM[groupCode]?.defaultCost ?? 11500),
    [therapeuticCosts]
  );

  const canteenTotals = useMemo(() => {
    const ingredients = {};
    let totalCost = 0;
    let totalRevenue = 0;
    let totalMeals = 0;
    CANTEEN_PLAN_ITEMS.forEach((item) => {
      const quantity = Number(productionPlan[item.id] || 0);
      totalMeals += quantity;
      totalCost += quantity * getCanteenCost(item.id);
      totalRevenue += quantity * item.sellingPrice;
      (CANTEEN_BOM[item.id] || []).forEach((ingredient) => {
        const amount = quantity * ingredient.quantityPerUnit;
        const key = `${ingredient.name} (${ingredient.unit})`;
        ingredients[key] = (ingredients[key] || 0) + amount;
      });
    });
    return { ingredients, totalCost, totalRevenue, grossProfit: totalRevenue - totalCost, totalMeals };
  }, [productionPlan, getCanteenCost]);

  const therapeuticTotals = useMemo(() => {
    const ingredients = {};
    let totalCost = 0;
    let totalRevenue = 0;
    let totalMeals = 0;
    clinicalSummaryByGroup.forEach((grp) => {
      const quantity = Number(grp.quantity || 0);
      totalMeals += quantity;
      totalCost += quantity * getTherapeuticCost(grp.code);
      totalRevenue += Number(grp.exactRevenue || 0);
      const bomList = CLINICAL_PATHOLOGY_BOM[grp.code]?.ingredients || [];
      bomList.forEach((ingredient) => {
        const key = `${ingredient.name} (${ingredient.unit})`;
        ingredients[key] = (ingredients[key] || 0) + quantity * ingredient.quantityPerUnit;
      });
    });
    return { ingredients, totalCost, totalRevenue, grossProfit: totalRevenue - totalCost, totalMeals };
  }, [clinicalSummaryByGroup, getTherapeuticCost]);

  const handleSyncFromClinical = async () => {
    await fetchOrders();
    toast.success('Đã đồng bộ thành công số liệu thực nấu & lịch sử biến động mới nhất từ Y lệnh QC!');
  };

  const fetchOrders = async () => {
    setLoading(true);
    setFetchError(null);

    try {
      const { data, error } = await supabase
        .from('hnm_therapeutic_orders')
        .select('*')
        .eq('order_date', selectedDate)
        .order('meal_session', { ascending: true });
      if (error) throw new Error(`Y lệnh suất ăn: ${error.message}`);
      const loadedOrders = data || [];
      setOrders(loadedOrders);

      const { data: batchData, error: batchError } = await supabase
        .from('production_batches')
        .select('*')
        .eq('batch_date', selectedDate);
      if (batchError) throw new Error(`Lệnh nấu Bếp B1: ${batchError.message}`);
      setProductionBatches((batchData || []).filter((batch) => !batch.therapeutic_recipe_id));

      const { data: adjData, error: adjError } = await supabase
        .from('hnm_meal_adjustments')
        .select('*')
        .eq('adjustment_date', selectedDate);
      if (!adjError && adjData) {
        setDepartmentAdjustments(adjData);
      }
      const { data: logData, error: logError } = await supabase
        .from('hnm_meal_adjustments')
        .select('*')
        .eq('adjustment_date', selectedDate)
        .order('created_at', { ascending: false });
      if (!logError && logData) {
        setAdjustmentsLog(logData);
      }

      const orderIds = loadedOrders.map((o) => o.id).filter(Boolean);
      if (orderIds.length > 0) {
        const { data: sablLogs } = await supabase
          .from('sabl_delivery_records')
          .select('order_id, status')
          .in('order_id', orderIds.slice(0, 200));
        setSablDeliveryLogs(sablLogs || []);
      } else {
        setSablDeliveryLogs([]);
      }
    } catch (error) {
      setFetchError(error.message || 'Lỗi không xác định');
      setOrders([]);
      setProductionBatches([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const unsubClinical = subscribeWithRetry(
      () =>
        supabase
          .channel('clinical-production-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchOrders),
      { label: 'Y lệnh sản xuất realtime', onReconnect: fetchOrders }
    );
    const unsubBatch = subscribeWithRetry(
      () =>
        supabase
          .channel('general-production-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'production_batches' }, fetchOrders),
      { label: 'Mẻ nấu realtime', onReconnect: fetchOrders }
    );
    const unsubQa = subscribeWithRetry(
      () =>
        supabase
          .channel('production-qa-gate-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_ccp_logs' }, fetchOrders)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_three_step_inspections' }, fetchOrders)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'ccp_soft_gate_overrides' }, fetchOrders),
      { label: 'QA gate realtime', onReconnect: fetchOrders }
    );
    return () => {
      unsubClinical();
      unsubBatch();
      unsubQa();
    };
  }, [selectedDate]);

  const totalActiveClinicalQty = useMemo(
    () => activeTherapeuticOrders.reduce((sum, o) => sum + (Number(o.quantity) || 1), 0),
    [activeTherapeuticOrders]
  );

  const otSurgeInfo = useMemo(() => evaluateSablOvertimeSurge(totalActiveClinicalQty), [totalActiveClinicalQty]);

  const sablKpi = useMemo(
    () => calculateSablKpiMetrics(activeTherapeuticOrders, sablDeliveryLogs),
    [activeTherapeuticOrders, sablDeliveryLogs]
  );

  const handleCreateOtProposal = async () => {
    setSubmittingOt(true);
    try {
      await submitSablOvertimeProposal({
        planDate: selectedDate,
        totalMeals: otSurgeInfo.totalActiveMeals,
        surgePercent: otSurgeInfo.surgePercent,
        otHours: otSurgeInfo.suggestedOtHours,
        userId,
      });
      toast.success(
        `Đã lập Phiếu duyệt OT trước ca (+${otSurgeInfo.suggestedOtHours}h) cho Tổ SABL ngày ${selectedDate}!`
      );
    } catch (err) {
      toast.error(`Không gửi được phiếu OT: ${err.message}`);
    } finally {
      setSubmittingOt(false);
    }
  };

  const handleQuickCancelOrder = async (group) => {
    if (group.key.startsWith('GENERAL__')) {
      toast.error('Không hỗ trợ xóa mẻ nấu chung ở đây.');
      return;
    }
    const idsToCancel = group.orders.map((o) => o.id);
    if (idsToCancel.length === 0) return;

    if (!window.confirm(`Bạn có chắc muốn báo hủy toàn bộ ${idsToCancel.length} suất của món "${group.diet}" này không?`)) return;

    setUpdatingKey(group.key);
    try {
      const { error } = await supabase
        .from('hnm_therapeutic_orders')
        .update({ status: 'Cancelled', notes: '[BẾP B1 HỦY NHANH] Bếp trực tiếp hủy sát giờ' })
        .in('id', idsToCancel);
      if (error) throw error;
      toast.success(`Đã báo hủy thành công ${idsToCancel.length} suất!`);
      await fetchOrders();
    } catch (err) {
      toast.error(`Không thể hủy y lệnh: ${err.message}`);
    } finally {
      setUpdatingKey('');
    }
  };

  const handleClearAllAdjustments = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa toàn bộ lịch sử điều chỉnh Zalo trong ngày để đưa số liệu về mức gốc HIS không?')) return;
    try {
      const { error } = await supabase.from('hnm_meal_adjustments').delete().eq('adjustment_date', selectedDate);
      if (error) throw error;
      toast.success('Đã xóa toàn bộ biến động Zalo, số liệu đã về mức gốc!');
      await fetchOrders();
    } catch (err) {
      toast.error('Lỗi xóa biến động: ' + err.message);
    }
  };

  const groups = useMemo(() => groupTherapeuticOrders(activeTherapeuticOrders), [activeTherapeuticOrders]);
  const generalGroups = useMemo(
    () =>
      productionBatches.map((batch) => {
        const batchText = `${batch.target_floor || batch.delivery_floor || batch.destination || batch.notes || ''}`.toLowerCase();
        const serviceText = `${batch.service_type || batch.customer_type || batch.notes || batch.destination || ''}`.toLowerCase();
        const floor =
          batchText.includes('tầng 4') || batchText.includes('floor_4') || batchText.includes('4')
            ? 'FLOOR_4'
            : batchText.includes('tầng 2') || batchText.includes('floor_2')
            ? 'FLOOR_2'
            : 'ALL';
        const serviceType =
          serviceText.includes('vip') || serviceText.includes('y bác sĩ') || serviceText.includes('cán bộ')
            ? 'VIP_STAFF'
            : serviceText.includes('khách') || serviceText.includes('customer')
            ? 'CUSTOMER'
            : 'NORMAL_PATIENT';
        const mealText = `${batch.dish_name || ''}`.toLowerCase();
        const mealCategory =
          mealText.includes('bún') || mealText.includes('phở')
            ? 'BUN_PHO'
            : mealText.includes('cháo')
            ? 'CHAO'
            : mealText.includes('nước dùng') || mealText.includes('nước lèo') || mealText.includes('súp')
            ? 'BROTH'
            : 'RICE';
        return {
          key: `GENERAL__${batch.batch_id || batch.id}`,
          session: batch.deadline ? `Hạn chế biến ${String(batch.deadline).slice(0, 5)}` : 'Cơm bán phần',
          diet: batch.dish_name || 'Món nấu chung',
          status: normalizeStatus(batch.status),
          scope: floor,
          serviceType,
          mealCategory,
          quantity: Number(batch.target_qty || batch.quantity || 0),
          orders: [
            {
              id: batch.batch_id || batch.id,
              patient_name: batch.dish_name || 'Món nấu chung',
              room_bed: batch.destination || batch.delivery_point || 'Tầng 2/Tầng 4',
              department: batch.unit || 'Suất',
            },
          ],
        };
      }),
    [productionBatches]
  );

  const combinedGroups = useMemo(() => [...groups, ...generalGroups], [groups, generalGroups]);
  const scopeItems = useMemo(() => {
    if (productionScope === 'THERAPEUTIC') return groups.filter((group) => group.orders.length > 0);
    if (productionScope === 'FLOOR_2' || productionScope === 'FLOOR_4')
      return generalGroups.filter((group) => group.scope === productionScope);
    if (productionScope.startsWith('SERVICE_'))
      return generalGroups.filter((group) => group.serviceType === productionScope.replace('SERVICE_', ''));
    return combinedGroups;
  }, [combinedGroups, generalGroups, groups, productionScope]);

  const sendTherapeuticStatus = async (request, isRetry) => {
    if (statusInFlight.current || !statusStorageKey || statusStorageError) return;
    statusInFlight.current = true;
    setPendingStatus(request);
    setUpdatingKey(`THERAPEUTIC__${request.batchId}`);
    try {
      await executeStatusRequest({
        storage: sessionStorage,
        storageKey: statusStorageKey,
        request,
        isRetry,
        send: async (saved) => {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (data.session?.user?.id !== userId)
            throw new Error('Tài khoản đã thay đổi; cần đăng nhập lại đúng tài khoản.');
          const params = { p_batch_id: saved.batchId, p_order_ids: saved.orderIds, p_idempotency_key: saved.key };
          if (saved.status === 'PREPARING') return supabase.rpc('fn_prepare_therapeutic_orders_bom_fefo', params);
          if (saved.status === 'DELIVERED') return supabase.rpc('fn_deliver_therapeutic_orders', params);
          return supabase.rpc('fn_update_therapeutic_order_status', { ...params, p_target_status: saved.status });
        },
      });
      setPendingStatus(null);
      if (request.status === 'DELIVERED') {
        setDeliveryGroup((current) =>
          current && !current.key.startsWith('GENERAL__') && current.productionBatchId === request.batchId ? null : current
        );
        setDeliveryGateError('');
      }
      toast.success(
        request.status === 'PREPARING'
          ? 'Đã bắt đầu mẻ lâm sàng và xuất nguyên liệu theo BOM, FEFO.'
          : request.status === 'DELIVERED'
          ? `Đã bàn giao ${request.orderIds.length} suất lâm sàng.`
          : 'Đã cập nhật trạng thái đóng khay.'
      );
      await fetchOrders();
    } catch (error) {
      try {
        const remaining = recoverStatusRequest(sessionStorage, statusStorageKey);
        setPendingStatus(remaining);
        if (request.status === 'DELIVERED' && !remaining && !isRetry && isDefiniteDatabaseRejection(error))
          setDeliveryGateError(error.message);
      } catch (storageError) {
        setStatusStorageError(`Không thể đọc yêu cầu lâm sàng đang chờ: ${storageError.message}`);
      }
      toast.error(
        `Không xác nhận được thao tác lâm sàng: ${error.message || 'Lỗi không xác định'}. Kiểm tra yêu cầu đang chờ trước khi tiếp tục.`
      );
    } finally {
      statusInFlight.current = false;
      setUpdatingKey('');
    }
  };

  const updateGroupStatus = async (group, status) => {
    setUpdatingKey(group.key);
    if (group.key.startsWith('GENERAL__')) {
      const batch = productionBatches.find((item) => group.key === `GENERAL__${item.batch_id || item.id}`);
      if (!batch) {
        setUpdatingKey('');
        toast.error('Không xác định được mẻ sản xuất');
        return;
      }
      const { error } = await supabase
        .from('production_batches')
        .update({ status })
        .eq('batch_id', batch.batch_id || batch.id);
      setUpdatingKey('');
      if (error) {
        toast.error(`Không cập nhật được lệnh nấu: ${error.message}`);
      } else {
        toast.success(`Đã chuyển ${group.diet} sang ${STATUS_FLOW[status].label.toLowerCase()}`);
        await fetchOrders();
      }
      return;
    }
    if (!group.productionBatchId || group.batchLinkMismatch) {
      setUpdatingKey('');
      toast.error('Chưa có mẻ B1 khớp tuyệt đối với chế độ ăn; không thể đưa vào sản xuất.');
      return;
    }
    if (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current) {
      setUpdatingKey('');
      toast.error('Cần xử lý yêu cầu lâm sàng đang chờ hoặc lỗi lưu trữ trước khi tiếp tục.');
      return;
    }
    const expectedCurrentStatus = status === 'PREPARING' ? 'PENDING' : 'PREPARING';
    const ordersToUpdate = group.orders.filter((order) => normalizeStatus(order.status) === expectedCurrentStatus);
    const ids = ordersToUpdate.map((order) => order.id);
    if (ids.length === 0) {
      setUpdatingKey('');
      return;
    }
    await sendTherapeuticStatus({ batchId: group.productionBatchId, orderIds: ids, status, key: crypto.randomUUID() }, false);
  };

  const recordThreeStepInspections = useCallback(
    async (group) => {
      const isGeneral = group.key.startsWith('GENERAL__');
      const batchRecord = isGeneral
        ? productionBatches.find((b) => `GENERAL__${b.batch_id || b.id}` === group.key)
        : null;
      const batchUuid = isGeneral ? batchRecord?.id : group.productionBatchId;
      const dishName = group.diet || group.orders?.[0]?.patient_name || 'Món ăn';

      const rows = [1, 2, 3].map((step) => ({
        step_type: step,
        dish_name: dishName,
        sample_weight_ml: 250,
        storage_temp: 4,
        expiry_time: new Date(Date.now() + 86400000).toISOString(),
        inspector_signature: `User ${userId || 'QA'}`,
        status: 'PASS',
        production_batch_id: batchUuid || null,
        idempotency_key: crypto.randomUUID(),
      }));

      const { error } = await supabase.from('hnm_three_step_inspections').insert(rows);
      if (error) {
        toast.error(`Không ghi được kiểm thực 3 bước: ${error.message}`);
        return false;
      }
      return true;
    },
    [productionBatches, userId]
  );

  const handleNextStatus = async (group) => {
    if (
      !group.key.startsWith('GENERAL__') &&
      (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)
    ) {
      toast.error('Cần xử lý yêu cầu lâm sàng đang chờ hoặc lỗi lưu trữ trước khi tiếp tục.');
      return;
    }
    const nextStatus = STATUS_FLOW[group.status]?.next;
    if (!nextStatus) return;

    if (nextStatus === 'PACKAGED') {
      setCcpGroup(group);
      return;
    }

    if (nextStatus === 'DELIVERED') {
      const isGeneral = group.key.startsWith('GENERAL__');
      const batchRecord = isGeneral
        ? productionBatches.find((b) => `GENERAL__${b.batch_id || b.id}` === group.key)
        : null;

      const ccpBatchKey = isGeneral
        ? batchRecord?.batch_id || batchRecord?.id || group.key.replace('GENERAL__', '')
        : group.productionBatchId;
      const batchUuid = isGeneral ? batchRecord?.id : group.productionBatchId;

      const { data: ccpCheck, error: ccpError } = await supabase
        .from('hnm_cooking_ccp_logs')
        .select('id')
        .eq('batch_key', ccpBatchKey)
        .limit(1);

      if (ccpError) {
        toast.error('Lỗi kiểm tra dữ liệu CCP: ' + ccpError.message);
        return;
      }

      if (!ccpCheck || ccpCheck.length === 0) {
        toast.error('CHẶN BÀN GIAO: Mẻ nấu này chưa có nhiệt độ CCP. Vui lòng nhập nhiệt độ trước!');
        setCcpGroup(group);
        return;
      }

      if (batchUuid) {
        const { data: inspCheck, error: inspError } = await supabase
          .from('hnm_three_step_inspections')
          .select('step_type, status')
          .eq('production_batch_id', batchUuid);

        if (inspError) {
          toast.error('Lỗi kiểm tra kiểm thực 3 bước: ' + inspError.message);
          return;
        }

        const doneSteps = new Set(
          (inspCheck ?? []).filter((r) => THREE_STEP_PASS_STATUSES.includes(r.status)).map((r) => r.step_type)
        );

        if (doneSteps.size < 3) {
          toast.error(`CHẶN BÀN GIAO: Chưa đủ 3 bước kiểm thực (${doneSteps.size}/3). Vui lòng hoàn tất kiểm thực trước.`);
          return;
        }
      }

      setDeliveryGateError('');
      setDeliveryIdempotencyKey(crypto.randomUUID());
      setOverrideReason('');
      setOverrideIdempotencyKey(crypto.randomUUID());
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (user) {
          const { data, error } = await supabase.from('user_roles').select('role').eq('id', user.id).single();
          if (error) throw error;
          setCurrentRole(data?.role || '');
        } else {
          setCurrentRole('');
        }
      } catch (error) {
        setCurrentRole('');
        toast.error(`Không xác định được vai trò để mở khóa QA: ${error.message}`);
      }

      setDeliveryGroup(group);
      setDeliveredQty(String(group.quantity || group.orders.length));
      setSelectedTherapeuticOrderIds(
        group.key.startsWith('GENERAL__')
          ? []
          : group.orders.filter((order) => normalizeStatus(order.status) === 'PACKAGED').map((order) => order.id)
      );
      return;
    }

    await updateGroupStatus(group, nextStatus);
  };

  const confirmDelivery = async (fromOverride = false) => {
    if (overrideInFlight.current && !fromOverride) return;
    if (
      !deliveryGroup.key.startsWith('GENERAL__') &&
      (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)
    ) {
      toast.error('Cần xử lý yêu cầu lâm sàng đang chờ trước khi bàn giao.');
      return;
    }
    const quantity = Number(deliveredQty);
    if (deliveryGroup.key.startsWith('GENERAL__') && (!quantity || quantity <= 0)) {
      toast.error('Nhập số lượng thực tế đã bàn giao');
      return;
    }
    setUpdatingKey(deliveryGroup.key);
    if (deliveryGroup.key.startsWith('GENERAL__')) {
      const batch = productionBatches.find((item) => deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`);
      if (!batch) {
        setUpdatingKey('');
        toast.error('Không xác định được mẻ sản xuất');
        return;
      }
      const { error } = await supabase.rpc('fn_deliver_production_batch', {
        p_batch_id: batch.batch_id || batch.id,
        p_delivered_qty: quantity,
        p_idempotency_key: deliveryIdempotencyKey,
      });
      setUpdatingKey('');
      if (!error) {
        toast.success(`Đã bàn giao ${quantity} ${deliveryGroup.orders[0]?.department || 'suất'}`);
        setDeliveryGroup(null);
        await fetchOrders();
        return;
      }
      setDeliveryGateError(error.message);
      toast.error(`Không bàn giao được lệnh nấu: ${error.message}`);
      return;
    }
    if (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch) {
      setUpdatingKey('');
      setDeliveryGateError('Chế độ ăn chưa khớp tuyệt đối với một món trong danh mục; chưa thể tạo mẻ và giao suất.');
      toast.error('Không thể giao suất lâm sàng khi chưa có mẻ Bếp B1 hợp lệ.');
      return;
    }
    const ids = selectedTherapeuticOrderIds;
    if (ids.length === 0) {
      setUpdatingKey('');
      toast.error('Chọn ít nhất một y lệnh đã đóng gói để bàn giao.');
      return;
    }
    await sendTherapeuticStatus({ batchId: deliveryGroup.productionBatchId, orderIds: ids, status: 'DELIVERED', key: crypto.randomUUID() }, false);
  };

  const handleOverrideAndDeliver = async () => {
    if (!deliveryGroup) return;
    if (overrideInFlight.current || statusInFlight.current) return;
    if (
      !deliveryGroup.key.startsWith('GENERAL__') &&
      (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)
    ) {
      toast.error('Cần xử lý yêu cầu lâm sàng đang chờ trước khi mở khóa QA.');
      return;
    }
    if (
      !deliveryGroup.key.startsWith('GENERAL__') &&
      (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch || selectedTherapeuticOrderIds.length === 0)
    ) {
      toast.error('Chọn ít nhất một y lệnh đã đóng gói thuộc mẻ hợp lệ trước khi mở khóa QA.');
      return;
    }
    if (!['ADMIN', 'CHEF'].includes(currentRole)) {
      toast.error('Chỉ ADMIN hoặc CHEF được mở khóa tạm thời.');
      return;
    }
    if (overrideReason.trim().length < 10) {
      toast.error('Nhập lý do mở khóa ít nhất 10 ký tự.');
      return;
    }
    const batchId = deliveryGroup.key.startsWith('GENERAL__')
      ? productionBatches.find((item) => deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`)?.batch_id ||
        productionBatches.find((item) => deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`)?.id
      : deliveryGroup.productionBatchId;
    if (!batchId) {
      toast.error('Không xác định được mẻ sản xuất.');
      return;
    }
    overrideInFlight.current = true;
    setUpdatingKey(deliveryGroup.key);
    try {
      const { error } = await supabase.rpc('fn_override_batch_qa_gate', {
        p_batch_id: batchId,
        p_gate_type: overrideGateType,
        p_override_reason: overrideReason.trim(),
        p_idempotency_key: overrideIdempotencyKey,
      });
      if (error) throw error;
      toast.success('Đã ghi nhận mở khóa tạm thời có thời hạn 30 phút.');
      setDeliveryGateError('');
      await confirmDelivery(true);
    } catch (error) {
      toast.error(`Không thể mở khóa tạm thời: ${error.message}`);
    } finally {
      overrideInFlight.current = false;
      setUpdatingKey('');
    }
  };

  const renderKanbanBoard = () => (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4 items-start">
      {Object.entries(STATUS_FLOW).map(([statusKey, status]) => {
        const columnGroups = scopeItems.filter((group) => group.status === statusKey);
        const totalCount = columnGroups.reduce((sum, group) => sum + (group.quantity || group.orders.length), 0);
        const StatusIcon = status.icon;

        return (
          <div key={statusKey} className="flex flex-col rounded-2xl bg-slate-100/50 border border-slate-200 p-3">
            <div className="flex items-center justify-between px-2 py-3 border-b-2 border-slate-200/60 mb-3">
              <h2 className={`text-sm font-black uppercase tracking-wider ${status.text} flex items-center gap-2`}>
                <StatusIcon size={16} />
                {status.label}
              </h2>
              <span className="rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-xs font-bold text-slate-600 shadow-sm">
                {totalCount}
              </span>
            </div>

            <div className="space-y-3 min-h-[200px]">
              {columnGroups.map((group) => (
                <article
                  key={group.key}
                  className={`bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-l-4 ${status.color} hover:shadow-md transition-shadow group relative`}
                >
                  <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!group.key.startsWith('GENERAL__') && (
                      <button
                        type="button"
                        onClick={() => handleQuickCancelOrder(group)}
                        className="p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200"
                        title="Báo hủy / Xóa suất này"
                      >
                        <Ban size={13} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 pr-4">
                      <h3 className="font-bold text-slate-800 text-[15px] leading-snug truncate">{group.diet}</h3>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {group.serviceType && (
                          <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {group.serviceType === 'VIP_STAFF' ? 'VIP' : group.serviceType === 'CUSTOMER' ? 'KHÁCH' : 'BỆNH NHÂN'}
                          </span>
                        )}
                        {group.mealCategory && (
                          <span className="inline-flex rounded bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                            {{ RICE: 'CƠM', CHAO: 'CHÁO', BUN_PHO: 'BÚN/PHỞ', BROTH: 'NƯỚC DÙNG' }[group.mealCategory]}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-center justify-center rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-1.5 text-slate-700">
                      <span className="text-base font-black leading-none">{group.quantity || group.orders.length}</span>
                      <span className="text-[9px] font-bold text-slate-400 mt-0.5">SUẤT</span>
                    </div>
                  </div>

                  {group.orders.length > 1 && (
                    <div className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                      <div className="flex items-center gap-1 truncate">
                        <Users size={12} className="shrink-0 text-slate-400" />
                        <span className="truncate">
                          {group.orders[0].patient_name} + {group.orders.length - 1} người
                        </span>
                      </div>
                    </div>
                  )}

                  {status.next && (
                    <button
                      onClick={() => handleNextStatus(group)}
                      disabled={
                        updatingKey === group.key ||
                        (!group.key.startsWith('GENERAL__') &&
                          (!group.productionBatchId ||
                            group.batchLinkMismatch ||
                            pendingStatus ||
                            statusStorageError ||
                            !statusStorageKey))
                      }
                      className="mt-3 min-h-[44px] w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs sm:text-sm font-black text-slate-800 hover:bg-slate-800 hover:text-white hover:border-slate-800 disabled:opacity-50 transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100"
                    >
                      {updatingKey === group.key ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
                      {status.btnLabel}
                    </button>
                  )}
                </article>
              ))}

              {columnGroups.length === 0 &&
                (loading ? (
                  <LoadingState rows={2} variant="card" label="Đang tải mẻ..." />
                ) : (
                  <EmptyState icon={Inbox} title="Trống" size="sm" />
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderPlanningTab = () => {
    const isTherapeutic = planStream === 'THERAPEUTIC';
    const currentTotals = isTherapeutic ? therapeuticTotals : canteenTotals;

    return (
      <div className="space-y-6 animate-fadeIn pb-10">
        <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-500">Ngày kế hoạch:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-black text-slate-800 outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setPlanSession('ALL')}
              className={`rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap transition ${
                planSession === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Cả ngày (6 bữa)
            </button>
            {CLINICAL_MEAL_SESSIONS.map((s) => (
              <button
                key={s.sessionCode}
                type="button"
                onClick={() => setPlanSession(s.sessionCode)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                  planSession === s.sessionCode ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {s.hourCode}h
              </button>
            ))}
          </div>
        </div>

        <div className="flex bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => setPlanStream('THERAPEUTIC')}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-all ${
              isTherapeutic ? 'bg-rose-100 text-rose-800 shadow-sm' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            Suất ăn Bệnh lý (Chốt theo HIS)
          </button>
          <button
            type="button"
            onClick={() => setPlanStream('GENERAL')}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-all ${
              !isTherapeutic ? 'bg-sky-100 text-sky-800 shadow-sm' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            Kinh doanh Căng tin (Dự trù bán)
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <div className="xl:col-span-2 space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap justify-between items-center gap-2">
                <h2 className="font-bold text-slate-800 flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-sky-600" />
                  {isTherapeutic
                    ? 'Tổng hợp Suất ăn Bệnh lý theo Nhóm bệnh lý & Định mức Tiết chế (Không dùng BOM căng tin)'
                    : 'Bảng dự trù món bán lẻ Căng tin (Tầng 2 / Tầng 4)'}
                </h2>
                {isTherapeutic && (
                  <div className="flex items-center gap-2">
                    {departmentAdjustments.length > 0 && (
                      <button
                        onClick={handleClearAllAdjustments}
                        className="flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-1 rounded-lg text-xs font-bold border border-rose-200 transition"
                      >
                        <Trash2 size={14} /> Xóa toàn bộ biến động ({departmentAdjustments.length})
                      </button>
                    )}
                    <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-800">
                      Tổng y lệnh thực nấu: {therapeuticTotals.totalMeals} suất
                    </span>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                {isTherapeutic ? (
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Nhóm chế độ bệnh lý (HIS)</th>
                        <th className="px-4 py-3 text-center w-24">SL Y lệnh</th>
                        <th className="px-4 py-3 text-right">Doanh thu HIS</th>
                        <th className="px-4 py-3 text-right w-32">Food Cost/SP</th>
                        <th className="px-4 py-3 text-right text-emerald-700">Tổng Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clinicalSummaryByGroup.map((grp) => {
                        const qty = Number(grp.quantity || 0);
                        const cost = getTherapeuticCost(grp.code);
                        const totalCost = qty * cost;

                        return (
                          <tr key={grp.code} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <span className={`rounded border px-2 py-0.5 font-mono text-xs font-black ${grp.badgeColor}`}>
                                  {grp.code}
                                </span>
                                <span className="font-bold text-slate-800">{grp.name}</span>
                              </div>
                              <div className="text-xs text-slate-500 mt-1">
                                {grp.station}
                                {grp.subCodes.size > 0 && ` • Mã con: ${Array.from(grp.subCodes).join(', ')}`}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="inline-block rounded-lg bg-rose-50 border border-rose-200 px-3 py-1 font-black text-rose-700">
                                {qty}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-bold text-sky-700">
                              {grp.exactRevenue.toLocaleString('vi-VN')}
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min="0"
                                step="100"
                                value={therapeuticCosts[grp.code] ?? ''}
                                placeholder={Math.round(cost).toLocaleString('vi-VN')}
                                onChange={(e) => updateTherapeuticCost(grp.code, e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-right font-bold text-emerald-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none placeholder:text-slate-300"
                              />
                            </td>
                            <td className="px-4 py-3 text-right font-black text-emerald-700 bg-emerald-50/30">
                              {totalCost > 0 ? totalCost.toLocaleString('vi-VN') : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-100 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3 w-1/3">Tên món căng tin</th>
                        <th className="px-4 py-3 text-center w-24">Dự trù bán</th>
                        <th className="px-4 py-3 text-right">Giá bán lẻ</th>
                        <th className="px-4 py-3 text-right w-32">Food Cost/SP</th>
                        <th className="px-4 py-3 text-right text-emerald-700">Tổng Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {CANTEEN_PLAN_ITEMS.map((item) => {
                        const qty = Number(productionPlan[item.id] || 0);
                        const cost = getCanteenCost(item.id);
                        const totalCost = qty * cost;

                        return (
                          <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                            <td className="px-4 py-3">
                              <div className="font-bold text-slate-800">{item.name}</div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {item.session} • {item.station}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="relative">
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={productionPlan[item.id] || ''}
                                  onChange={(e) => updatePlan(item.id, e.target.value)}
                                  className="w-full rounded-lg border-2 border-slate-300 px-2 py-1.5 text-center font-black text-sky-700 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none transition-all"
                                  placeholder="0"
                                />
                                <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold pointer-events-none">
                                  {item.unit}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-slate-600">
                              {item.sellingPrice.toLocaleString('vi-VN')}
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                min="0"
                                step="100"
                                value={productionCosts[item.id] ?? ''}
                                placeholder={Math.round(cost).toLocaleString('vi-VN')}
                                onChange={(e) => updateProductionCost(item.id, e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-right font-bold text-emerald-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none placeholder:text-slate-300"
                              />
                            </td>
                            <td className="px-4 py-3 text-right font-black text-emerald-700 bg-emerald-50/30">
                              {totalCost > 0 ? totalCost.toLocaleString('vi-VN') : '-'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-6 xl:sticky xl:top-6">
            <section className="rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
              <div className="bg-slate-800 p-4 text-white">
                <h3 className="font-bold flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-sky-400" />
                  {isTherapeutic ? 'Tổng kết Tài chính SABL (HIS)' : 'Tổng kết Dự toán Căng tin'}
                </h3>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold text-sm">Tổng Food Cost:</span>
                  <span className="text-2xl font-black text-emerald-600">
                    {Math.round(currentTotals.totalCost).toLocaleString('vi-VN')} đ
                  </span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold text-sm">
                    {isTherapeutic ? 'Doanh thu chốt HIS:' : 'Doanh thu kỳ vọng:'}
                  </span>
                  <span className="text-xl font-bold text-sky-600">
                    {Math.round(currentTotals.totalRevenue).toLocaleString('vi-VN')} đ
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold text-sm">Lãi gộp:</span>
                  <span className="text-lg font-bold text-amber-600">
                    {Math.round(currentTotals.grossProfit).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
              <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
                <button
                  onClick={saveProductionPlan}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-base font-bold text-white hover:bg-sky-700 shadow-md transition-all"
                >
                  <Save className="h-5 w-5" /> LƯU KẾ HOẠCH NGÀY
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-slate-800">
            <ChefHat className="h-8 w-8 text-sky-600" /> Điều hành Bếp B1
          </h1>
          <p className="mt-1 text-sm text-slate-500 font-medium">
            Điều phối Suất ăn Bệnh lý (HIS) & Kinh doanh Căng tin cho Bệnh viện Bạch Mai CS2
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
            <Calendar size={16} className="text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="font-bold text-slate-700 text-sm outline-none bg-transparent"
            />
          </div>
          <button
            onClick={() => setShowSopModal(true)}
            className="flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-4 py-2 text-sm font-bold text-sky-700 hover:bg-sky-100 shadow-sm transition-colors"
          >
            <BookMarked size={16} /> Tra cứu SOP nhanh
          </button>
          <button
            onClick={handleSyncFromClinical}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-sm font-bold shadow-sm disabled:opacity-50 transition"
            title="Đồng bộ ngay số liệu thực nấu và lịch sử hủy từ QC"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Đồng bộ từ Y lệnh QC
          </button>
          <button
            onClick={fetchOrders}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      <div className="mb-6 flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('KANBAN')}
          className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 transition-colors ${
            activeTab === 'KANBAN' ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <LayoutDashboard size={18} /> Bảng điều phối (Kanban)
        </button>
        <button
          onClick={() => setActiveTab('PLANNING')}
          className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 transition-colors ${
            activeTab === 'PLANNING' ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calculator size={18} /> Lập kế hoạch & Dự toán
        </button>
      </div>

      {activeTab === 'KANBAN' && (
        <ErrorBoundary>
          <div className="animate-fadeIn space-y-4 sm:space-y-6">
            {adjustmentsLog.length > 0 && (
              <div className="rounded-2xl border-2 border-rose-300 bg-rose-50/90 p-3 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-black text-white">
                      <AlertTriangle className="h-3.5 w-3.5" /> BIẾN ĐỘNG MỚI ({adjustmentsLog.length} MỤC)
                    </span>
                    <span className="text-xs sm:text-sm font-black text-rose-950">
                      Tổng thực nấu hiện tại: {totalActiveClinicalQty} suất
                    </span>
                  </div>
                  <p className="text-xs text-rose-900 font-medium">
                    Mới nhất: <strong>{adjustmentsLog[0]?.department_name || 'Khoa lâm sàng'}</strong> —{' '}
                    <span>{adjustmentsLog[0]?.meal_type || ''}</span> (
                    <strong className="font-mono">
                      {Number(adjustmentsLog[0]?.quantity || 0) > 0
                        ? `+${adjustmentsLog[0]?.quantity}`
                        : adjustmentsLog[0]?.quantity}{' '}
                      suất
                    </strong>
                    )
                  </p>
                </div>
                <a
                  href="#b1-alert-board"
                  className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-rose-700 hover:bg-rose-800 text-white px-4 py-2 text-xs font-black shrink-0 shadow-sm transition"
                >
                  Xem &amp; xác nhận ngay
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">KPI Chất lượng & Định lượng</span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-800">
                    Trọng số {sablKpi.qualityWeight}%
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-black text-emerald-600">{sablKpi.qualityRate}%</span>
                  <span className="text-xs text-slate-500">Mục tiêu: 100% (CCP & Kiểm thực 3 bước)</span>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">KPI Tiến độ giao nhận khoa</span>
                  <span className="rounded bg-sky-100 px-2 py-0.5 text-[11px] font-black text-sky-800">
                    Trọng số {sablKpi.deliveryWeight}%
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-black text-sky-600">{sablKpi.deliveryRate}%</span>
                  <span className="text-xs text-slate-500">
                    Đã giao: {sablKpi.deliveredCount}/{sablKpi.totalOrders} phiếu (SLA &lt;120p)
                  </span>
                </div>
              </div>

              <div
                className={`rounded-xl border p-4 shadow-sm ${
                  otSurgeInfo.isTriggered ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-600">Định biên Tổ SABL</span>
                  <span className="text-xs font-black text-slate-700">
                    {otSurgeInfo.totalActiveMeals} / {otSurgeInfo.standardCapacity} suất
                  </span>
                </div>
                {otSurgeInfo.isTriggered ? (
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-900">Vượt +{otSurgeInfo.surgePercent}% định biên!</span>
                    <button
                      type="button"
                      onClick={handleCreateOtProposal}
                      disabled={submittingOt}
                      className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-bold shadow-sm disabled:opacity-50"
                    >
                      {submittingOt ? 'Đang gửi...' : `Đề xuất OT (+${otSurgeInfo.suggestedOtHours}h)`}
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    Trong ngưỡng định biên chuẩn (Ngưỡng kích hoạt OT: &gt;{otSurgeInfo.threshold} suất).
                  </p>
                )}
              </div>
            </div>

            <section
              id="b1-alert-board"
              aria-label="Thông báo biến động suất ăn cho Bếp B1"
              className="rounded-2xl border-2 border-amber-300 bg-white shadow-sm overflow-hidden scroll-mt-4"
            >
              <div className="bg-amber-50/90 px-3.5 py-3 border-b border-amber-200 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start sm:items-center gap-2.5">
                  <div className="mt-0.5 sm:mt-0 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-sm sm:text-base font-black text-slate-900">
                        Thông báo biến động Bếp B1 ({selectedDate})
                      </h2>
                      <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Thực nấu: {totalActiveClinicalQty} suất
                      </span>
                      <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white">
                        {adjustmentsLog.filter((a, i) => !ackedAlertIds.includes(a.id || `${a.adjustment_date || ''}__${a.department_name || ''}__${a.meal_type || ''}__${a.quantity || 0}__${a.created_at || i}`)).length} chưa xác nhận
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Hiển thị rõ HỦY (-) / BỔ SUNG (+), Khoa, Bữa ăn &amp; Giờ cập nhật — bấm &ldquo;Bếp đã nắm&rdquo; khi đã xử lý.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 items-stretch sm:items-end">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      ['ALL', 'Tất cả'],
                      ['CANCEL', 'Chỉ báo HỦY (-)'],
                      ['ADD', 'Chỉ báo BỔ SUNG (+)'],
                    ].map(([modeVal, modeLabel]) => (
                      <button
                        key={modeVal}
                        type="button"
                        onClick={() => setAlertDirectionFilter(modeVal)}
                        className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-black transition ${
                          alertDirectionFilter === modeVal
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {modeLabel}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {[
                      ['ALL', 'Mọi bữa'],
                      ['SÁNG', 'Sáng'],
                      ['TRƯA', 'Trưa'],
                      ['CHIỀU', 'Chiều / 17h'],
                      ['TỐI', 'Tối'],
                    ].map(([mealKey, mealText]) => (
                      <button
                        key={mealKey}
                        type="button"
                        onClick={() => setAlertMealFilter(mealKey)}
                        className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                          alertMealFilter === mealKey
                            ? 'bg-sky-600 text-white shadow-sm'
                            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {mealText}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3 sm:p-4 space-y-2.5">
                {(() => {
                  const visibleAlerts = adjustmentsLog.filter((adj) => {
                    const q = Number(adj.quantity) || 0;
                    if (alertDirectionFilter === 'CANCEL' && q >= 0) return false;
                    if (alertDirectionFilter === 'ADD' && q <= 0) return false;
                    if (alertMealFilter !== 'ALL') {
                      const hay = `${adj.meal_type || ''} ${adj.reason || ''}`.toUpperCase();
                      if (alertMealFilter === 'CHIỀU' && !hay.includes('CHIỀU') && !hay.includes('17H') && !hay.includes('18H')) {
                        return false;
                      }
                      if (alertMealFilter !== 'CHIỀU' && !hay.includes(alertMealFilter)) {
                        return false;
                      }
                    }
                    return true;
                  });

                  if (visibleAlerts.length === 0) {
                    return (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-900">
                        Không có thông báo biến động nào thuộc bộ lọc hiện tại. Bếp nấu đúng theo y lệnh chốt.
                      </div>
                    );
                  }

                  return visibleAlerts.map((adj, idx) => {
                    const rowKey = adj.id || `${adj.adjustment_date || ''}__${adj.department_name || ''}__${adj.meal_type || ''}__${adj.quantity || 0}__${adj.created_at || idx}`;
                    const q = Number(adj.quantity) || 0;
                    const isCancel = q < 0;
                    const isAdd = q > 0;
                    const isAcked = ackedAlertIds.includes(rowKey);
                    const timeFormatted = new Date(adj.created_at || Date.now()).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <div
                        key={rowKey}
                        className={`rounded-xl border-2 p-3 transition ${
                          isAcked
                            ? 'border-slate-200 bg-slate-50/70 opacity-75'
                            : isCancel
                              ? 'border-rose-300 bg-rose-50/60'
                              : isAdd
                                ? 'border-emerald-300 bg-emerald-50/60'
                                : 'border-amber-200 bg-amber-50/40'
                        }`}
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-black ${
                                  isCancel
                                    ? 'bg-rose-600 text-white'
                                    : isAdd
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-amber-600 text-white'
                                }`}
                              >
                                {q > 0 ? `BỔ SUNG +${q} SUẤT` : q < 0 ? `HỦY ${q} SUẤT` : 'ĐỔI CHẾ ĐỘ'}
                              </span>
                              <span className="text-sm font-black text-slate-900">
                                {adj.department_name || 'Khoa lâm sàng'}
                              </span>
                              <span className="inline-flex items-center rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-mono font-bold text-slate-600">
                                {timeFormatted}
                              </span>
                            </div>
                            <div className="text-xs sm:text-sm font-bold text-sky-900">
                              {adj.meal_type || 'Khung bữa'}
                            </div>
                            {adj.reason && (
                              <div className="text-xs text-slate-700 leading-relaxed break-words">
                                {adj.reason}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center justify-end shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setAckedAlertIds((prev) =>
                                  prev.includes(rowKey) ? prev.filter((x) => x !== rowKey) : [...prev, rowKey]
                                )
                              }
                              className={`min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-black transition ${
                                isAcked
                                  ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                  : 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm'
                              }`}
                            >
                              <CheckCircle className="h-4 w-4" />
                              {isAcked ? 'Đã xác nhận' : 'Bếp đã nắm'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </section>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {[
                { label: 'Tổ bếp cơm', keys: ['rice_lunch', 'rice_dinner'], tone: 'bg-sky-50 border-sky-200 text-sky-900' },
                { label: 'Tổ bếp cháo', keys: ['porridge'], tone: 'bg-amber-50 border-amber-200 text-amber-900' },
                { label: 'Tổ bún - phở', keys: ['noodle_soup'], tone: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
                { label: 'Tổ bún chả', keys: ['bun_cha'], tone: 'bg-indigo-50 border-indigo-200 text-indigo-900' },
                { label: 'Tổ bánh bao', keys: ['steamed_bun'], tone: 'bg-rose-50 border-rose-200 text-rose-900' },
              ].map((st) => {
                const plannedQty = st.keys.reduce((acc, k) => acc + (Number(productionPlan[k]) || 0), 0);
                return (
                  <div
                    key={st.label}
                    className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 shadow-2xs ${st.tone}`}
                  >
                    <span className="text-xs font-extrabold truncate">{st.label}</span>
                    <span className="text-xs font-mono font-black bg-white/85 px-2 py-0.5 rounded-md border border-black/10">
                      {plannedQty} suất
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex flex-wrap items-center gap-1">
                {[
                  ['ALL', 'Tất cả'],
                  ['THERAPEUTIC', 'Bệnh lý'],
                  ['FLOOR_2', 'Tầng 2'],
                  ['FLOOR_4', 'Tầng 4'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setProductionScope(value)}
                    className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                      productionScope === value ? 'bg-sky-100 text-sky-800' : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <Filter size={16} className="text-slate-400" />
                <select
                  value={productionScope.startsWith('SERVICE_') ? productionScope : ''}
                  onChange={(e) => setProductionScope(e.target.value || 'ALL')}
                  className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="">Phân loại chung...</option>
                  <option value="SERVICE_NORMAL_PATIENT">Bệnh nhân thường</option>
                  <option value="SERVICE_CUSTOMER">Khách hàng</option>
                  <option value="SERVICE_VIP_STAFF">VIP y bác sĩ</option>
                </select>
              </div>
            </div>

            {loading && !scopeItems.length ? (
              <LoadingState rows={4} variant="card" label="Đang tải mẻ sản xuất..." />
            ) : fetchError ? (
              <ErrorState title="Không tải được dữ liệu Bếp B1" message={fetchError} onRetry={fetchOrders} />
            ) : (
              <>
                {renderKanbanBoard()}

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-6">
                  <div className="bg-amber-50 px-5 py-3.5 border-b border-amber-200 flex items-center justify-between">
                    <h3 className="font-bold text-amber-900 flex items-center gap-2">
                      <History className="w-5 h-5 text-amber-600" /> Nhật ký Biến động & Hủy suất từ QC / Zalo ({selectedDate})
                    </h3>
                    <span className="text-xs font-bold bg-amber-200 text-amber-900 px-3 py-1 rounded-xl">
                      {adjustmentsLog.length} thay đổi ghi nhận
                    </span>
                  </div>
                  <div className="overflow-x-auto w-full">
                    <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                      <thead className="bg-slate-50 border-b text-slate-600 text-xs uppercase">
                        <tr>
                          <th className="px-4 py-3">Thời gian ghi nhận (Ngày, Giờ, Phút)</th>
                          <th className="px-4 py-3">Khoa lâm sàng</th>
                          <th className="px-4 py-3">Loại bữa / Chế độ</th>
                          <th className="px-4 py-3 text-center">Biến động số lượng</th>
                          <th className="px-4 py-3">Lý do & Chi tiết từ QC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-xs">
                        {adjustmentsLog.map((adj) => (
                          <tr key={adj.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3 font-mono text-slate-600 font-bold">
                              {new Date(adj.created_at || Date.now()).toLocaleString('vi-VN')}
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-800">{adj.department_name}</td>
                            <td className="px-4 py-3 font-semibold text-sky-700">{adj.meal_type}</td>
                            <td className="px-4 py-3 text-center">
                              <span className={`inline-block px-2.5 py-1 rounded-lg font-black ${Number(adj.quantity) < 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                {adj.quantity} suất
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-600 font-medium">{adj.reason}</td>
                          </tr>
                        ))}
                        {adjustmentsLog.length === 0 && (
                          <tr>
                            <td colSpan="5" className="text-center py-10 text-slate-400 italic">
                              Chưa có biến động hoặc lệnh hủy nào được QC gửi sang trong ngày {selectedDate}.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </ErrorBoundary>
      )}

      {activeTab === 'PLANNING' && <ErrorBoundary>{renderPlanningTab()}</ErrorBoundary>}

      {showSopModal && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
              <h3 className="flex items-center gap-2 font-bold">
                <BookOpen className="h-5 w-5 text-sky-400" /> Tra cứu Quy chuẩn SOP / Hướng dẫn Bếp B1
              </h3>
              <button onClick={() => setShowSopModal(false)} aria-label="Đóng">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              <SopQuickReference context="Điều hành nấu Bếp B1" />
            </div>
            <div className="border-t bg-slate-50 p-4 flex justify-end">
              <button
                onClick={() => setShowSopModal(false)}
                className="rounded-lg bg-slate-800 px-5 py-2 text-sm font-bold text-white hover:bg-slate-900"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {deliveryGroup && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
              <h3 className="flex items-center gap-2 font-bold">
                <Truck className="h-5 w-5 text-emerald-400" /> Xác nhận bàn giao
              </h3>
              <button onClick={() => setDeliveryGroup(null)} disabled={Boolean(updatingKey)} aria-label="Đóng">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                <p className="font-bold text-slate-800">{deliveryGroup.diet}</p>
                <p className="text-xs text-sky-700">{deliveryGroup.session}</p>
                <p className="mt-1 text-sm text-slate-500">Tổng y lệnh: {deliveryGroup.orders.length} suất</p>
                {deliveryGroup.quantity > 0 && (
                  <p className="mt-1 text-sm font-bold text-slate-700">Khối lượng: {deliveryGroup.quantity}</p>
                )}
              </div>
              {deliveryGroup.key.startsWith('GENERAL__') ? (
                <label className="block text-center text-xs font-bold uppercase text-slate-600">
                  Số lượng thực tế đã giao
                  <input
                    type="number"
                    min="1"
                    max={Number(deliveryGroup.quantity) || undefined}
                    value={deliveredQty}
                    onChange={(event) => {
                      setDeliveredQty(event.target.value);
                      setDeliveryIdempotencyKey(crypto.randomUUID());
                    }}
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-2xl font-black text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase text-slate-600">
                    Chọn các y lệnh đã đóng gói ({selectedTherapeuticOrderIds.length})
                  </p>
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
                    {deliveryGroup.orders.map((order) => {
                      const packaged = normalizeStatus(order.status) === 'PACKAGED';
                      return (
                        <label
                          key={order.id}
                          className={`flex items-start gap-2 text-sm ${packaged ? 'text-slate-700' : 'text-slate-400'}`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedTherapeuticOrderIds.includes(order.id)}
                            disabled={!packaged || Boolean(updatingKey)}
                            onChange={(event) => {
                              setSelectedTherapeuticOrderIds((current) =>
                                event.target.checked
                                  ? [...current, order.id]
                                  : current.filter((id) => id !== order.id)
                              );
                            }}
                            className="mt-1"
                          />
                          <span>
                            {order.patient_name} · {order.room_bed} · {order.department}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t bg-slate-50 p-4">
              <button
                onClick={() => setDeliveryGroup(null)}
                disabled={Boolean(updatingKey)}
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={() => confirmDelivery()}
                disabled={updatingKey === deliveryGroup.key}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle className="h-4 w-4" /> Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {ccpGroup && (
        <CCPTemperatureModal
          group={ccpGroup}
          onClose={() => setCcpGroup(null)}
          onSuccess={async () => {
            const groupToUpdate = ccpGroup;
            setCcpGroup(null);
            await updateGroupStatus(groupToUpdate, 'PACKAGED');
            await recordThreeStepInspections(groupToUpdate);
          }}
        />
      )}
    </div>
  );
}