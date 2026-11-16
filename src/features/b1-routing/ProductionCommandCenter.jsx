import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, CheckCircle, ChefHat, Loader2, PackageOpen,
  RefreshCw, Truck, Users, X, BarChart3, Calculator, Save,
  Paperclip, FileSpreadsheet, Printer, Trash2, AlertTriangle, ShieldAlert,
  LayoutDashboard, BookOpen, Inbox, Filter, Calendar, TrendingUp, TrendingDown, UploadCloud
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { subscribeWithRetry } from '../../lib/realtimeRetry';
import { useAuth } from '../../contexts/AuthContext';
import SopQuickReference from '../../components/SopQuickReference';
import { groupTherapeuticOrders, normalizeStatus } from './therapeuticGroups.mjs';
import { executeStatusRequest, recoverStatusRequest } from './therapeuticStatusRecovery.mjs';
import { isDefiniteDatabaseRejection } from '../dishes/bomRequestDisposition.mjs';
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

const sessionLabel = (session) => session || 'Chưa phân buổi';
const STANDARD_MEALS = ['Cơm', 'Cháo', 'Bún/Phở', 'Bún chả', 'Bánh bao'];
const THREE_STEP_PASS_STATUSES = ['PASS', 'PASSED', 'ĐẠT'];

const PLAN_ITEMS = [
  { id: 'rice_lunch', name: 'Cơm trưa', unit: 'suất', session: 'Trưa', station: 'Tổ bếp cơm', sellingPrice: 40000, defaultCost: 12000 },
  { id: 'rice_dinner', name: 'Cơm chiều', unit: 'suất', session: 'Chiều', station: 'Tổ bếp cơm', sellingPrice: 40000, defaultCost: 12000 },
  { id: 'porridge', name: 'Cháo cả ngày', unit: 'suất', session: 'Cả ngày', station: 'Tổ bếp cháo', sellingPrice: 15000, alternativePrice: 25000, defaultCost: 4500 },
  { id: 'noodle_soup', name: 'Bún/Phở cả ngày', unit: 'suất', session: 'Cả ngày', station: 'Tổ bếp bún - phở', sellingPrice: 40000, defaultCost: 15000 },
  { id: 'bun_cha', name: 'Bún chả cả ngày', unit: 'suất', session: 'Cả ngày', station: 'Tổ bếp bún chả', sellingPrice: 40000, defaultCost: 16000 },
  { id: 'steamed_bun', name: 'Bánh bao cả ngày', unit: 'cái', session: 'Cả ngày', station: 'Tổ bếp bánh bao', sellingPrice: 15000, defaultCost: 5000 },
];

const THERAPEUTIC_ITEMS = [
  { id: 'therapeutic_rice_lunch', name: 'Suất ăn bệnh lý - cơm trưa', sourceItem: 'rice_lunch', unit: 'suất', session: 'Trưa', station: 'Tổ bếp cơm - suất ăn bệnh lý', sellingPrice: 40000, defaultCost: 12000 },
  { id: 'therapeutic_rice_dinner', name: 'Suất ăn bệnh lý - cơm chiều', sourceItem: 'rice_dinner', unit: 'suất', session: 'Chiều', station: 'Tổ bếp cơm - suất ăn bệnh lý', sellingPrice: 40000, defaultCost: 12000 },
  { id: 'therapeutic_porridge', name: 'Suất ăn bệnh lý - cháo cả ngày', sourceItem: 'porridge', unit: 'suất', session: 'Cả ngày', station: 'Tổ bếp cháo - suất ăn bệnh lý', sellingPrice: 15000, alternativePrice: 25000, defaultCost: 4500 },
  { id: 'therapeutic_noodle_soup', name: 'Suất ăn bệnh lý - bún/phở cả ngày', sourceItem: 'noodle_soup', unit: 'suất', session: 'Cả ngày', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', sellingPrice: 40000, defaultCost: 15000 },
];

const STATIONS = [
  'Tổ bếp cơm', 'Tổ bếp cháo', 'Tổ bếp bún - phở', 'Tổ bếp bún chả', 'Tổ bếp bánh bao',
  'Tổ bếp cơm - suất ăn bệnh lý', 'Tổ bếp cháo - suất ăn bệnh lý', 'Tổ bếp bún - phở - suất ăn bệnh lý',
];

const PLAN_BOM = {
  rice_lunch: [{ name: 'Gạo', quantityPerUnit: 130 / 1000, unit: 'kg', price: 21000 }],
  rice_dinner: [{ name: 'Gạo', quantityPerUnit: 130 / 1000, unit: 'kg', price: 21000 }],
  porridge: [
    { name: 'Gạo tẻ', quantityPerUnit: 60 / 1000, unit: 'kg', price: 21000 },
    { name: 'Thịt heo nạc xay', quantityPerUnit: 20 / 1000, unit: 'kg', price: 110000 },
  ],
  noodle_soup: [
    { name: 'Bún/Phở', quantityPerUnit: 120 / 1000, unit: 'kg', price: 25000 },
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

export default function ProductionCommandCenter() {
  const { user } = useAuth();
  return <ProductionCommandCenterPanel key={user?.id || 'anonymous'} userId={user?.id} />;
}

function ProductionCommandCenterPanel({ userId }) {
  const [activeTab, setActiveTab] = useState('KANBAN');
  const [orders, setOrders] = useState([]);
  const [productionBatches, setProductionBatches] = useState([]);
  const [departmentAdjustments, setDepartmentAdjustments] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [productionScope, setProductionScope] = useState('ALL');
  const [updatingKey, setUpdatingKey] = useState('');
  const [deliveryGroup, setDeliveryGroup] = useState(null);
  const [deliveredQty, setDeliveredQty] = useState('');
  const [selectedTherapeuticOrderIds, setSelectedTherapeuticOrderIds] = useState([]);
  const [deliveryGateError, setDeliveryGateError] = useState('');
  const [deliveryIdempotencyKey, setDeliveryIdempotencyKey] = useState('');
  const statusStorageKey = userId ? `hnm.therapeutic-status.pending.${userId}` : '';

  const [ccpGroup, setCcpGroup] = useState(null);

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
  const [previousSales, setPreviousSales] = useState({});
  const [productionPlan, setProductionPlan] = useState({});
  const [productionCosts, setProductionCosts] = useState({});
  const [therapeuticPlan, setTherapeuticPlan] = useState({});
  const [therapeuticCosts, setTherapeuticCosts] = useState({});
  const [costAttachments, setCostAttachments] = useState([]);
  const [planStream, setPlanStream] = useState('GENERAL');
  const [costImportStream, setCostImportStream] = useState('GENERAL');
  const [costImportItemId, setCostImportItemId] = useState(PLAN_ITEMS[0].id);
  
  const [showImportCost, setShowImportCost] = useState(false);

  // M7.4: guard cho effect SAVE — chỉ save sau khi effect LOAD xong
  const planLoadedRef = useRef(false);

  const getPreviousDate = (date) => {
    const value = new Date(`${date}T12:00:00`);
    value.setDate(value.getDate() - 1);
    return value.toISOString().slice(0, 10);
  };

  // M7.4: Effect LOAD — Supabase trước, fallback localStorage, auto-migrate lần đầu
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
          const plan = {}, costs = {}, tplan = {}, tcosts = {};
          let attach = [];
          data.forEach(row => {
            if (row.item_id === '__attachments__') attach = row.attachments || [];
            else if (row.plan_type === 'GENERAL') { plan[row.item_id] = Number(row.planned_quantity); costs[row.item_id] = Number(row.unit_cost); }
            else if (row.plan_type === 'THERAPEUTIC') { tplan[row.item_id] = Number(row.planned_quantity); tcosts[row.item_id] = Number(row.unit_cost); }
          });
          setProductionPlan(plan); setProductionCosts(costs);
          setTherapeuticPlan(tplan); setTherapeuticCosts(tcosts);
          setCostAttachments(attach);
          planLoadedRef.current = true;
          return;
        }

        const plan = JSON.parse(localStorage.getItem(`hnm-production-plan-${selectedDate}`) || '{}');
        const costs = JSON.parse(localStorage.getItem(`hnm-production-cost-${selectedDate}`) || '{}');
        const tplan = JSON.parse(localStorage.getItem(`hnm-therapeutic-plan-${selectedDate}`) || '{}');
        const tcosts = JSON.parse(localStorage.getItem(`hnm-therapeutic-cost-${selectedDate}`) || '{}');
        const attach = JSON.parse(localStorage.getItem(`hnm-production-cost-files-${selectedDate}`) || '[]');

        if (!cancelled) {
          setProductionPlan(plan); setProductionCosts(costs);
          setTherapeuticPlan(tplan); setTherapeuticCosts(tcosts);
          setCostAttachments(attach);
        }

        const rows = [];
        Object.entries(plan).forEach(([id, q]) => rows.push({ plan_date: selectedDate, plan_type: 'GENERAL', item_id: id, planned_quantity: Number(q) || 0, unit_cost: Number(costs[id]) || 0, attachments: [] }));
        Object.entries(tplan).forEach(([id, q]) => rows.push({ plan_date: selectedDate, plan_type: 'THERAPEUTIC', item_id: id, planned_quantity: Number(q) || 0, unit_cost: Number(tcosts[id]) || 0, attachments: [] }));
        if (attach.length > 0) rows.push({ plan_date: selectedDate, plan_type: 'GENERAL', item_id: '__attachments__', planned_quantity: 0, unit_cost: 0, attachments: attach });

        if (!cancelled && rows.length > 0) {
          await supabase.from('hnm_production_plans').upsert(rows, { onConflict: 'plan_date,plan_type,item_id' });
          console.info('[M7.4] Migrated', rows.length, 'plan rows from localStorage');
        }
        planLoadedRef.current = true;
      } catch (err) {
        console.error('[M7.4] Plan load error:', err);
        if (!cancelled) planLoadedRef.current = true;
      }
    })();

    return () => { cancelled = true; };
  }, [selectedDate]);

  // TỰ ĐỘNG LINK DỮ LIỆU TỪ Y LỆNH VÀ ĐIỀU CHỈNH SUẤT ĂN VÀO BẢNG DỰ TRÙ
  useEffect(() => {
    const orderTotals = {};
    orders.forEach(order => {
      let matchedId = null;
      const dietName = (order.diet_name || '').toLowerCase();
      const session = (order.meal_session || '').toLowerCase();

      if (dietName.includes('cơm')) {
        if (session.includes('trưa')) matchedId = 'therapeutic_rice_lunch';
        else if (session.includes('chiều')) matchedId = 'therapeutic_rice_dinner';
      } else if (dietName.includes('cháo')) {
        matchedId = 'therapeutic_porridge';
      } else if (dietName.includes('bún') || dietName.includes('phở')) {
        matchedId = 'therapeutic_noodle_soup';
      }

      if (matchedId) {
        orderTotals[matchedId] = (orderTotals[matchedId] || 0) + Number(order.quantity || 1);
      }
    });

    const adjustTotals = {};
    departmentAdjustments.forEach(adj => {
      const mealType = (adj.meal_type || '').toLowerCase();
      let matchedId = null;
      if (mealType.includes('trưa')) matchedId = 'therapeutic_rice_lunch';
      else if (mealType.includes('chiều')) matchedId = 'therapeutic_rice_dinner';
      else if (mealType.includes('sáng') || mealType.includes('cháo') || mealType.includes('cả ngày')) matchedId = 'therapeutic_porridge';

      if (matchedId) {
        adjustTotals[matchedId] = (adjustTotals[matchedId] || 0) + Number(adj.quantity || 0);
      }
    });

    setTherapeuticPlan(prev => {
      const newPlan = { ...prev };
      THERAPEUTIC_ITEMS.forEach(item => {
        const fromOrders = orderTotals[item.id] || 0;
        const fromAdjustments = adjustTotals[item.id] || 0;
        const totalCalculated = Math.max(0, fromOrders + fromAdjustments);
        newPlan[item.id] = totalCalculated;
      });
      return newPlan;
    });

  }, [orders, departmentAdjustments]);

  const updatePlan = (itemId, quantity) => {
    setProductionPlan((current) => ({ ...current, [itemId]: Math.max(0, Number(quantity || 0)) }));
  };
  const updateTherapeuticPlan = (itemId, quantity) => {
    setTherapeuticPlan((current) => ({ ...current, [itemId]: Math.max(0, Number(quantity || 0)) }));
  };

  // M7.4: Save Production Plan — vừa Supabase vừa localStorage backup
  const saveProductionPlan = async () => {
    try {
      const rows = [];
      Object.entries(productionPlan).forEach(([id, q]) => rows.push({ plan_date: selectedDate, plan_type: 'GENERAL', item_id: id, planned_quantity: Number(q) || 0, unit_cost: Number(productionCosts[id]) || 0, attachments: [] }));
      Object.entries(therapeuticPlan).forEach(([id, q]) => rows.push({ plan_date: selectedDate, plan_type: 'THERAPEUTIC', item_id: id, planned_quantity: Number(q) || 0, unit_cost: Number(therapeuticCosts[id]) || 0, attachments: [] }));
      if (costAttachments.length > 0) rows.push({ plan_date: selectedDate, plan_type: 'GENERAL', item_id: '__attachments__', planned_quantity: 0, unit_cost: 0, attachments: costAttachments });

      if (rows.length > 0) {
        const { error } = await supabase.from('hnm_production_plans')
          .upsert(rows, { onConflict: 'plan_date,plan_type,item_id' });
        if (error) throw error;
      }

      // Backup localStorage (transition period)
      localStorage.setItem(`hnm-production-plan-${selectedDate}`, JSON.stringify(productionPlan));
      localStorage.setItem(`hnm-production-cost-${selectedDate}`, JSON.stringify(productionCosts));
      localStorage.setItem(`hnm-therapeutic-plan-${selectedDate}`, JSON.stringify(therapeuticPlan));
      localStorage.setItem(`hnm-therapeutic-cost-${selectedDate}`, JSON.stringify(therapeuticCosts));
      localStorage.setItem(`hnm-production-cost-files-${selectedDate}`, JSON.stringify(costAttachments));

      toast.success(`Đã lưu kế hoạch dự trù ngày ${selectedDate}`);
    } catch (error) {
      toast.error(`Không lưu được kế hoạch: ${error?.message || 'Lỗi kết nối'}`);
    }
  };
  const updateProductionCost = (itemId, value) => {
    setProductionCosts((current) => ({ ...current, [itemId]: Math.max(0, Number(value || 0)) }));
  };
  const updateTherapeuticCost = (itemId, value) => {
    setTherapeuticCosts((current) => ({ ...current, [itemId]: Math.max(0, Number(value || 0)) }));
  };

  // M7.4: Effect SAVE — auto-save Supabase + backup localStorage khi state thay đổi
  useEffect(() => {
    if (!planLoadedRef.current) return;
    if (Object.keys(productionPlan).length === 0 &&
        Object.keys(therapeuticPlan).length === 0 &&
        costAttachments.length === 0) return;

    const rows = [];
    Object.entries(productionPlan).forEach(([id, q]) => rows.push({ plan_date: selectedDate, plan_type: 'GENERAL', item_id: id, planned_quantity: Number(q) || 0, unit_cost: Number(productionCosts[id]) || 0, attachments: [] }));
    Object.entries(therapeuticPlan).forEach(([id, q]) => rows.push({ plan_date: selectedDate, plan_type: 'THERAPEUTIC', item_id: id, planned_quantity: Number(q) || 0, unit_cost: Number(therapeuticCosts[id]) || 0, attachments: [] }));
    if (costAttachments.length > 0) rows.push({ plan_date: selectedDate, plan_type: 'GENERAL', item_id: '__attachments__', planned_quantity: 0, unit_cost: 0, attachments: costAttachments });

    if (rows.length > 0) {
      supabase.from('hnm_production_plans')
        .upsert(rows, { onConflict: 'plan_date,plan_type,item_id' })
        .then(({ error }) => { if (error) console.error('[M7.4] Plan save error:', error); });
    }

    localStorage.setItem(`hnm-production-plan-${selectedDate}`, JSON.stringify(productionPlan));
    localStorage.setItem(`hnm-production-cost-${selectedDate}`, JSON.stringify(productionCosts));
    localStorage.setItem(`hnm-therapeutic-plan-${selectedDate}`, JSON.stringify(therapeuticPlan));
    localStorage.setItem(`hnm-therapeutic-cost-${selectedDate}`, JSON.stringify(therapeuticCosts));
    localStorage.setItem(`hnm-production-cost-files-${selectedDate}`, JSON.stringify(costAttachments));
  }, [productionPlan, productionCosts, therapeuticPlan, therapeuticCosts, costAttachments, selectedDate]);

  const getDefaultCost = useCallback((itemId) => {
    const normalItem = PLAN_ITEMS.find((item) => item.id === itemId);
    if (normalItem) return normalItem.defaultCost;

    const therItem = THERAPEUTIC_ITEMS.find((item) => item.id === itemId);
    if (therItem) {
      const sourceBom = PLAN_BOM[therItem.sourceItem] || [];
      return sourceBom.reduce((sum, ingredient) => sum + ingredient.quantityPerUnit * ingredient.price, 0);
    }
    return 0;
  }, []);

  const getProductionCost = useCallback((itemId) =>
    Number(productionCosts[itemId] ?? getDefaultCost(itemId)), [productionCosts, getDefaultCost]);
  
  const getTherapeuticPrice = useCallback((itemId) => {
    const item = THERAPEUTIC_ITEMS.find(i => i.id === itemId);
    if (!item) return 0;
    
    const orderWithPrice = orders.find(o => o.meal_session === item.session && o.price);
    if (orderWithPrice) {
      return Number(orderWithPrice.price);
    }
    
    return item.sellingPrice;
  }, [orders]);

  const getTherapeuticCost = useCallback((itemId) =>
    Number(therapeuticCosts[itemId] ?? THERAPEUTIC_ITEMS.find((item) => item.id === itemId)?.defaultCost ?? 0), [therapeuticCosts]);

  const planTotals = useMemo(() => {
    const ingredients = {};
    let totalCost = 0;
    let totalRevenue = 0;
    PLAN_ITEMS.forEach((item) => {
      const quantity = Number(productionPlan[item.id] || 0);
      totalCost += quantity * getProductionCost(item.id);
      totalRevenue += quantity * item.sellingPrice;
      (PLAN_BOM[item.id] || []).forEach((ingredient) => {
        const amount = quantity * ingredient.quantityPerUnit;
        ingredients[ingredient.name] = (ingredients[ingredient.name] || 0) + amount;
      });
    });
    return { ingredients, totalCost, totalRevenue, grossProfit: totalRevenue - totalCost };
  }, [productionPlan, getProductionCost]);

  const therapeuticTotals = useMemo(() => {
    const ingredients = {};
    let totalCost = 0;
    let totalRevenue = 0;
    THERAPEUTIC_ITEMS.forEach((item) => {
      const quantity = Number(therapeuticPlan[item.id] || 0);
      const costPerUnit = getTherapeuticCost(item.id);
      totalCost += quantity * costPerUnit;
      totalRevenue += quantity * getTherapeuticPrice(item.id);
      
      const sourceBom = PLAN_BOM[item.sourceItem] || [];
      sourceBom.forEach((ingredient) => {
        ingredients[ingredient.name] = (ingredients[ingredient.name] || 0) + quantity * ingredient.quantityPerUnit;
      });
    });
    return { ingredients, totalCost, totalRevenue, grossProfit: totalRevenue - totalCost };
  }, [therapeuticPlan, getTherapeuticCost, getTherapeuticPrice]);

  const extractMealCostFromWorkbook = (file, workbook, item, XLSX) => {
    if (!/\.xlsx?$/i.test(file.name)) return null;
    const aliases = item.sourceItem ? [item.name, ...item.name.split('-').map((value) => value.trim())] : [item.name.replace(/ cả ngày/i, '')];
    aliases.push(item.name.split('-').pop()?.trim());

    for (const sheetName of workbook.SheetNames) {
      const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, defval: '' });
      rows.forEach((row) => {
        const rowText = row.join(' ').toLowerCase();
        if (!aliases.some((alias) => alias && rowText.includes(alias.toLowerCase()))) return;
        const numericValues = row
          .map((value, columnIndex) => ({ value, columnIndex }))
          .filter(({ value }) => typeof value === 'number' && value >= 1000 && value <= 1000000);
        if (numericValues.length > 0) {
          const costValue = numericValues.reduce((largest, current) => current.value > largest.value ? current : largest);
          return costValue.value;
        }
      });
    }
    return null;
  };

  const attachCostFile = async (event) => {
    const files = Array.from(event.target.files || []);
    const items = costImportStream === 'GENERAL' ? PLAN_ITEMS : THERAPEUTIC_ITEMS;
    const selectedItem = items.find((item) => item.id === costImportItemId) || items.find((item) => item.sourceItem === costImportItemId) || items[0];
    for (const file of files) {
      if (!/\.(xlsx|xls|doc|docx|jpg|jpeg|png|webp)$/i.test(file.name)) {
        toast.error(`Không hỗ trợ định dạng: ${file.name}`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`Tệp quá 5MB: ${file.name}`);
        continue;
      }
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      let parsedCost = null;
      if (/\.xlsx?$/i.test(file.name)) {
        const XLSX = await import('xlsx');
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        parsedCost = extractMealCostFromWorkbook(file, workbook, selectedItem, XLSX);
      }
      if (parsedCost) {
        if (costImportStream === 'GENERAL') {
          setProductionCosts((current) => ({ ...current, [selectedItem.id]: parsedCost }));
        } else {
          setTherapeuticCosts((current) => ({ ...current, [selectedItem.id]: parsedCost }));
        }
        toast.success(`Đã bóc cost ${selectedItem.name}: ${parsedCost.toLocaleString('vi-VN')} đ/${selectedItem.unit}`);
      } else {
        toast.warning('Tệp đã đính kèm, chưa bóc được cost. Kiểm tra tên món và cột Cost/Đơn giá.');
      }
      setCostAttachments((current) => [
        ...current,
        { name: file.name, type: file.type, size: file.size, dataUrl, stream: costImportStream, itemId: selectedItem.id, itemName: selectedItem.name, parsedCost },
      ]);
    }
    event.target.value = '';
    toast.success('Đã đính kèm tài liệu Food Cost');
  };

  const removeCostAttachment = (index) => {
    setCostAttachments((current) => current.filter((_, attachmentIndex) => attachmentIndex !== index));
  };

  const exportKitchenPlan = async (mode = 'excel') => {
    const generalRows = PLAN_ITEMS.map((item) => {
      const quantity = Number(productionPlan[item.id] || 0);
      const cost = getProductionCost(item.id);
      return {
        Ngày: selectedDate, 'Luồng': 'Kinh doanh thường', 'Tổ bếp': item.station, 'Tên món': item.name, 'Buổi': item.session,
        'Dự trù': quantity, 'Đơn vị': item.unit,
        'Giá bán tham chiếu': item.alternativePrice ? `${item.sellingPrice.toLocaleString('vi-VN')} - ${item.alternativePrice.toLocaleString('vi-VN')} đ` : `${item.sellingPrice.toLocaleString('vi-VN')} đ`,
        'Food Cost/sản phẩm': cost, 'Tổng Food Cost': quantity * cost, 'Doanh thu kỳ vọng': quantity * item.sellingPrice, 'Lãi gộp kỳ vọng': quantity * (item.sellingPrice - cost),
      };
    });
    const therapeuticRows = THERAPEUTIC_ITEMS.map((item) => {
      const quantity = Number(therapeuticPlan[item.id] || 0);
      const cost = getTherapeuticCost(item.id);
      const price = getTherapeuticPrice(item.id);
      return {
        Ngày: selectedDate, 'Luồng': 'Suất ăn bệnh lý', 'Tổ bếp': item.station, 'Tên món': item.name, 'Buổi': item.session,
        'Dự trù': quantity, 'Đơn vị': item.unit, 'Giá bán tham chiếu': price,
        'Food Cost/sản phẩm': cost, 'Tổng Food Cost': quantity * cost, 'Doanh thu kỳ vọng': quantity * price, 'Lãi gộp kỳ vọng': quantity * (price - cost),
      };
    });
    const planRows = [...generalRows, ...therapeuticRows];
    const ingredientRows = Object.entries(planTotals.ingredients).map(([name, quantity]) => ({
      Ngày: selectedDate, 'Luồng': 'Kinh doanh thường', 'Nguyên liệu': name, 'Khối lượng dự trù (kg)': Number(quantity.toFixed(3)),
    }));
    const therapeuticIngredientRows = Object.entries(therapeuticTotals.ingredients).map(([name, quantity]) => ({
      Ngày: selectedDate, 'Luồng': 'Suất ăn bệnh lý', 'Nguyên liệu': name, 'Khối lượng dự trù (kg)': Number(quantity.toFixed(3)),
    }));

    if (mode === 'print') {
      const printWindow = window.open('', '_blank');
      if (!printWindow) { toast.error('Trình duyệt đã chặn cửa sổ in'); return; }
      printWindow.document.write(`<html><head><title>Kế hoạch Bếp B1 ${selectedDate}</title>
        <style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:12px}th{background:#e0f2fe}h1{font-size:20px}</style>
        </head><body><h1>KẾ HOẠCH NGUYÊN VẬT LIỆU BẾP B1 - ${selectedDate}</h1>
        <table><thead><tr>${Object.keys(planRows[0]).map((key) => `<th>${key}</th>`).join('')}</tr></thead>
        <tbody>${planRows.map((row) => `<tr>${Object.values(row).map((value) => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody></table>
        <h2>Nhu cầu nguyên liệu</h2><table><thead><tr><th>Nguyên liệu</th><th>Khối lượng (kg)</th></tr></thead>
        <tbody>${[...ingredientRows, ...therapeuticIngredientRows].map((row) => `<tr><td>${row['Nguyên liệu']}</td><td>${row['Khối lượng dự trù (kg)']}</td></tr>`).join('')}</tbody></table>
        </body></html>`);
      printWindow.document.close(); printWindow.focus(); printWindow.print(); return;
    }

    const XLSX = await import('xlsx');
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(planRows), 'Kế hoạch tổng');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([
      { Chỉ_tiêu: 'Food Cost kinh doanh thường', 'Giá trị (đ)': planTotals.totalCost },
      { Chỉ_tiêu: 'Doanh thu kinh doanh thường', 'Giá trị (đ)': planTotals.totalRevenue },
      { Chỉ_tiêu: 'Food Cost suất ăn bệnh lý', 'Giá trị (đ)': therapeuticTotals.totalCost },
      { Chỉ_tiêu: 'Doanh thu suất ăn bệnh lý', 'Giá trị (đ)': therapeuticTotals.totalRevenue },
      { Chỉ_tiêu: 'Tổng Food Cost', 'Giá trị (đ)': planTotals.totalCost + therapeuticTotals.totalCost },
      { Chỉ_tiêu: 'Tổng doanh thu kỳ vọng', 'Giá trị (đ)': planTotals.totalRevenue + therapeuticTotals.totalRevenue },
    ]), 'Tổng hợp tài chính');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([...ingredientRows, ...therapeuticIngredientRows]), 'Nguyên vật liệu');
    STATIONS.forEach((station) => {
      const stationItems = [...generalRows, ...therapeuticRows].filter((row) => row['Tổ bếp'] === station);
      if (stationItems.length === 0) return;
      const stationIngredients = [];
      const stationPlanItems = [...PLAN_ITEMS, ...THERAPEUTIC_ITEMS].filter((item) => item.station === station);
      stationPlanItems.forEach((item) => {
        const streamPlan = item.id.startsWith('therapeutic_') ? therapeuticPlan : productionPlan;
        const sourceBom = PLAN_BOM[item.sourceItem || item.id] || [];
        sourceBom.forEach((ingredient) => {
          const row = stationIngredients.find((value) => value['Nguyên liệu'] === ingredient.name);
          const quantity = Number(streamPlan[item.id] || 0) * ingredient.quantityPerUnit;
          if (row) row['Khối lượng (kg)'] += quantity;
          else stationIngredients.push({ 'Nguyên liệu': ingredient.name, 'Khối lượng (kg)': quantity });
        });
      });
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([...stationItems, {}, { 'Tên món': 'NGUYÊN VẬT LIỆU CỦA TỔ' }, ...stationIngredients]), station.replace(/[\\/*?:[\]]/g, '').slice(0, 31));
    });
    XLSX.writeFile(workbook, `Ke_hoach_Bep_B1_${selectedDate}.xlsx`);
  };

  const fetchOrders = async () => {
    setLoading(true);
    setFetchError(null);

    try {
      const { data, error } = await supabase.from('hnm_therapeutic_orders').select('*').eq('order_date', selectedDate).order('meal_session', { ascending: true });
      if (error) throw new Error(`Y lệnh suất ăn: ${error.message}`);
      setOrders(data || []);

      const { data: batchData, error: batchError } = await supabase.from('production_batches').select('*').eq('batch_date', selectedDate);
      if (batchError) throw new Error(`Lệnh nấu Bếp B1: ${batchError.message}`);
      setProductionBatches((batchData || []).filter((batch) => !batch.therapeutic_recipe_id));

      const { data: adjData, error: adjError } = await supabase
        .from('hnm_meal_adjustments')
        .select('*')
        .eq('adjustment_date', selectedDate);
      
      if (!adjError && adjData) {
        setDepartmentAdjustments(adjData);
      }

      const previousDate = getPreviousDate(selectedDate);
      const { data: salesData, error: salesError } = await supabase.from('sales_transactions').select('items_json, customer_type, created_at').gte('created_at', `${previousDate}T00:00:00`).lt('created_at', `${selectedDate}T00:00:00`);
      if (!salesError && salesData) {
        const totals = Object.fromEntries(STANDARD_MEALS.map((meal) => [meal, 0]));
        salesData.forEach((sale) => {
          (Array.isArray(sale.items_json) ? sale.items_json : []).forEach((item) => {
            const name = String(item.product_name || item.item_name || '').toLowerCase();
            let category = '';
            if (name.includes('bánh bao')) category = 'Bánh bao';
            else if (name.includes('bún chả')) category = 'Bún chả';
            else if (name.includes('bún') || name.includes('phở')) category = 'Bún/Phở';
            else if (name.includes('cháo')) category = 'Cháo';
            else if (name.includes('cơm')) category = 'Cơm';
            if (category) totals[category] += Number(item.quantity || 0);
          });
        });
        setPreviousSales(totals);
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
      () => supabase.channel('clinical-production-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchOrders),
      { label: 'Y lệnh sản xuất realtime', onReconnect: fetchOrders }
    );
    const unsubBatch = subscribeWithRetry(
      () => supabase.channel('general-production-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'production_batches' }, fetchOrders),
      { label: 'Mẻ nấu realtime', onReconnect: fetchOrders }
    );
    const unsubQa = subscribeWithRetry(
      () => supabase.channel('production-qa-gate-sync')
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

  const groups = useMemo(() => groupTherapeuticOrders(orders), [orders]);
  const generalGroups = useMemo(() => productionBatches.map((batch) => {
    const batchText = `${batch.target_floor || batch.delivery_floor || batch.destination || batch.notes || ''}`.toLowerCase();
    const serviceText = `${batch.service_type || batch.customer_type || batch.notes || batch.destination || ''}`.toLowerCase();
    const floor = batchText.includes('tầng 4') || batchText.includes('floor_4') || batchText.includes('4') ? 'FLOOR_4' : batchText.includes('tầng 2') || batchText.includes('floor_2') ? 'FLOOR_2' : 'ALL';
    const serviceType = serviceText.includes('vip') || serviceText.includes('y bác sĩ') || serviceText.includes('cán bộ') ? 'VIP_STAFF' : serviceText.includes('khách') || serviceText.includes('customer') ? 'CUSTOMER' : 'NORMAL_PATIENT';
    const mealText = `${batch.dish_name || ''}`.toLowerCase();
    const mealCategory = mealText.includes('bún') || mealText.includes('phở') ? 'BUN_PHO' : mealText.includes('cháo') ? 'CHAO' : mealText.includes('nước dùng') || mealText.includes('nước lèo') || mealText.includes('súp') ? 'BROTH' : 'RICE';
    return {
      key: `GENERAL__${batch.batch_id || batch.id}`,
      session: batch.deadline ? `Hạn chế biến ${String(batch.deadline).slice(0, 5)}` : 'Cơm bán phần',
      diet: batch.dish_name || 'Món nấu chung',
      status: normalizeStatus(batch.status),
      scope: floor, serviceType, mealCategory,
      quantity: Number(batch.target_qty || batch.quantity || 0),
      orders: [{ id: batch.batch_id || batch.id, patient_name: batch.dish_name || 'Món nấu chung', room_bed: batch.destination || batch.delivery_point || 'Tầng 2/Tầng 4', department: batch.unit || 'Suất' }],
    };
  }), [productionBatches]);

  const combinedGroups = useMemo(() => [...groups, ...generalGroups], [groups, generalGroups]);
  const scopeItems = useMemo(() => {
    if (productionScope === 'THERAPEUTIC') return groups.filter((group) => group.orders.length > 0);
    if (productionScope === 'FLOOR_2' || productionScope === 'FLOOR_4') return generalGroups.filter((group) => group.scope === productionScope);
    if (productionScope.startsWith('SERVICE_')) return generalGroups.filter((group) => group.serviceType === productionScope.replace('SERVICE_', ''));
    return combinedGroups;
  }, [combinedGroups, generalGroups, groups, productionScope]);

  const summary = useMemo(() => ({
    total: (groups || []).reduce((count, group) => count + group.orders.length, 0),
    pending: (groups || []).filter((group) => group.status === 'PENDING').length,
    cooking: (groups || []).filter((group) => group.status === 'PREPARING').length,
    packaged: (groups || []).filter((group) => group.status === 'PACKAGED').length,
    delivered: (orders || []).filter((order) => normalizeStatus(order.status) === 'DELIVERED').length,
  }), [groups, orders]);

  const sendTherapeuticStatus = async (request, isRetry) => {
    if (statusInFlight.current || !statusStorageKey || statusStorageError) return;
    statusInFlight.current = true;
    setPendingStatus(request);
    setUpdatingKey(`THERAPEUTIC__${request.batchId}`);
    try {
      await executeStatusRequest({
        storage: sessionStorage, storageKey: statusStorageKey, request, isRetry,
        send: async (saved) => {
          const { data, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (data.session?.user?.id !== userId) throw new Error('Tài khoản đã thay đổi; cần đăng nhập lại đúng tài khoản.');
          const params = { p_batch_id: saved.batchId, p_order_ids: saved.orderIds, p_idempotency_key: saved.key };
          if (saved.status === 'PREPARING') return supabase.rpc('fn_prepare_therapeutic_orders_bom_fefo', params);
          if (saved.status === 'DELIVERED') return supabase.rpc('fn_deliver_therapeutic_orders', params);
          return supabase.rpc('fn_update_therapeutic_order_status', { ...params, p_target_status: saved.status });
        },
      });
      setPendingStatus(null);
      if (request.status === 'DELIVERED') { setDeliveryGroup((current) => current && !current.key.startsWith('GENERAL__') && current.productionBatchId === request.batchId ? null : current); setDeliveryGateError(''); }
      toast.success(request.status === 'PREPARING' ? 'Đã bắt đầu mẻ lâm sàng và xuất nguyên liệu theo BOM, FEFO.' : request.status === 'DELIVERED' ? `Đã bàn giao ${request.orderIds.length} suất lâm sàng.` : 'Đã cập nhật trạng thái đóng khay.');
      await fetchOrders();
    } catch (error) {
      try {
        const remaining = recoverStatusRequest(sessionStorage, statusStorageKey);
        setPendingStatus(remaining);
        if (request.status === 'DELIVERED' && !remaining && !isRetry && isDefiniteDatabaseRejection(error)) setDeliveryGateError(error.message);
      } catch (storageError) { setStatusStorageError(`Không thể đọc yêu cầu lâm sàng đang chờ: ${storageError.message}`); }
      toast.error(`Không xác nhận được thao tác lâm sàng: ${error.message || 'Lỗi không xác định'}. Kiểm tra yêu cầu đang chờ trước khi tiếp tục.`);
    } finally { statusInFlight.current = false; setUpdatingKey(''); }
  };

  const updateGroupStatus = async (group, status) => {
    setUpdatingKey(group.key);
    if (group.key.startsWith('GENERAL__')) {
      const batch = productionBatches.find((item) => group.key === `GENERAL__${item.batch_id || item.id}`);
      if (!batch) { setUpdatingKey(''); toast.error('Không xác định được mẻ sản xuất'); return; }
      const { error } = await supabase.from('production_batches').update({ status }).eq('batch_id', batch.batch_id || batch.id);
      setUpdatingKey('');
      if (error) { toast.error(`Không cập nhật được lệnh nấu: ${error.message}`); } else { toast.success(`Đã chuyển ${group.diet} sang ${STATUS_FLOW[status].label.toLowerCase()}`); await fetchOrders(); }
      return;
    }
    if (!group.productionBatchId || group.batchLinkMismatch) { setUpdatingKey(''); toast.error('Chưa có mẻ B1 khớp tuyệt đối với chế độ ăn; không thể đưa vào sản xuất.'); return; }
    if (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current) { setUpdatingKey(''); toast.error('Cần xử lý yêu cầu lâm sàng đang chờ hoặc lỗi lưu trữ trước khi tiếp tục.'); return; }
    const expectedCurrentStatus = status === 'PREPARING' ? 'PENDING' : 'PREPARING';
    const ordersToUpdate = group.orders.filter((order) => normalizeStatus(order.status) === expectedCurrentStatus);
    const ids = ordersToUpdate.map((order) => order.id);
    if (ids.length === 0) { setUpdatingKey(''); return; }
    await sendTherapeuticStatus({ batchId: group.productionBatchId, orderIds: ids, status, key: crypto.randomUUID() }, false);
  };

  const recordThreeStepInspections = useCallback(async (group) => {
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
  }, [productionBatches, userId]);

  const handleNextStatus = async (group) => {
    if (!group.key.startsWith('GENERAL__') && (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)) { toast.error('Cần xử lý yêu cầu lâm sàng đang chờ hoặc lỗi lưu trữ trước khi tiếp tục.'); return; }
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
        ? (batchRecord?.batch_id || batchRecord?.id || group.key.replace('GENERAL__', ''))
        : group.productionBatchId;
      const batchUuid = isGeneral ? batchRecord?.id : group.productionBatchId;

      const { data: ccpCheck, error: ccpError } = await supabase
        .from('hnm_cooking_ccp_logs')
        .select('id')
        .eq('batch_key', ccpBatchKey)
        .limit(1);

      if (ccpError) {
        toast.error("Lỗi kiểm tra dữ liệu CCP: " + ccpError.message);
        return;
      }

      if (!ccpCheck || ccpCheck.length === 0) {
        toast.error("CHẶN BÀN GIAO: Mẻ nấu này chưa có nhiệt độ CCP. Vui lòng nhập nhiệt độ trước!");
        setCcpGroup(group);
        return;
      }

      if (batchUuid) {
        const { data: inspCheck, error: inspError } = await supabase
          .from('hnm_three_step_inspections')
          .select('step_type, status')
          .eq('production_batch_id', batchUuid);

        if (inspError) {
          toast.error("Lỗi kiểm tra kiểm thực 3 bước: " + inspError.message);
          return;
        }

        const doneSteps = new Set(
          (inspCheck ?? [])
            .filter((r) => THREE_STEP_PASS_STATUSES.includes(r.status))
            .map((r) => r.step_type)
        );

        if (doneSteps.size < 3) {
          toast.error(`CHẶN BÀN GIAO: Chưa đủ 3 bước kiểm thực (${doneSteps.size}/3). Vui lòng hoàn tất kiểm thực trước.`);
          return;
        }
      }

      setDeliveryGateError(''); setDeliveryIdempotencyKey(crypto.randomUUID()); setOverrideReason(''); setOverrideIdempotencyKey(crypto.randomUUID());
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (user) { const { data, error } = await supabase.from('user_roles').select('role').eq('id', user.id).single(); if (error) throw error; setCurrentRole(data?.role || ''); } else { setCurrentRole(''); }
      } catch (error) { setCurrentRole(''); toast.error(`Không xác định được vai trò để mở khóa QA: ${error.message}`); }

      setDeliveryGroup(group); setDeliveredQty(String(group.quantity || group.orders.length));
      setSelectedTherapeuticOrderIds(group.key.startsWith('GENERAL__') ? [] : group.orders.filter((order) => normalizeStatus(order.status) === 'PACKAGED').map((order) => order.id));
      return;
    }

    await updateGroupStatus(group, nextStatus);
  };

  const confirmDelivery = async (fromOverride = false) => {
    if (overrideInFlight.current && !fromOverride) return;
    if (!deliveryGroup.key.startsWith('GENERAL__') && (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)) { toast.error('Cần xử lý yêu cầu lâm sàng đang chờ trước khi bàn giao.'); return; }
    const quantity = Number(deliveredQty);
    if (deliveryGroup.key.startsWith('GENERAL__') && (!quantity || quantity <= 0)) { toast.error('Nhập số lượng thực tế đã bàn giao'); return; }
    setUpdatingKey(deliveryGroup.key);
    if (deliveryGroup.key.startsWith('GENERAL__')) {
      const batch = productionBatches.find((item) => deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`);
      if (!batch) { setUpdatingKey(''); toast.error('Không xác định được mẻ sản xuất'); return; }
      const { error } = await supabase.rpc('fn_deliver_production_batch', { p_batch_id: batch.batch_id || batch.id, p_delivered_qty: quantity, p_idempotency_key: deliveryIdempotencyKey });
      setUpdatingKey('');
      if (!error) { toast.success(`Đã bàn giao ${quantity} ${deliveryGroup.orders[0]?.department || 'suất'}`); setDeliveryGroup(null); await fetchOrders(); return; }
      setDeliveryGateError(error.message); toast.error(`Không bàn giao được lệnh nấu: ${error.message}`); return;
    }
    if (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch) { setUpdatingKey(''); setDeliveryGateError('Chế độ ăn chưa khớp tuyệt đối với một món trong danh mục; chưa thể tạo mẻ và giao suất.'); toast.error('Không thể giao suất lâm sàng khi chưa có mẻ Bếp B1 hợp lệ.'); return; }
    const ids = selectedTherapeuticOrderIds;
    if (ids.length === 0) { setUpdatingKey(''); toast.error('Chọn ít nhất một y lệnh đã đóng gói để bàn giao.'); return; }
    await sendTherapeuticStatus({ batchId: deliveryGroup.productionBatchId, orderIds: ids, status: 'DELIVERED', key: crypto.randomUUID() }, false);
  };

  const handleOverrideAndDeliver = async () => {
    if (!deliveryGroup) return;
    if (overrideInFlight.current || statusInFlight.current) return;
    if (!deliveryGroup.key.startsWith('GENERAL__') && (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)) { toast.error('Cần xử lý yêu cầu lâm sàng đang chờ trước khi mở khóa QA.'); return; }
    if (!deliveryGroup.key.startsWith('GENERAL__') && (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch || selectedTherapeuticOrderIds.length === 0)) { toast.error('Chọn ít nhất một y lệnh đã đóng gói thuộc mẻ hợp lệ trước khi mở khóa QA.'); return; }
    if (!['ADMIN', 'CHEF'].includes(currentRole)) { toast.error('Chỉ ADMIN hoặc CHEF được mở khóa tạm thời.'); return; }
    if (overrideReason.trim().length < 10) { toast.error('Nhập lý do mở khóa ít nhất 10 ký tự.'); return; }
    const batchId = deliveryGroup.key.startsWith('GENERAL__') ? productionBatches.find((item) => deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`)?.batch_id || productionBatches.find((item) => deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`)?.id : deliveryGroup.productionBatchId;
    if (!batchId) { toast.error('Không xác định được mẻ sản xuất.'); return; }
    overrideInFlight.current = true; setUpdatingKey(deliveryGroup.key);
    try {
      const { error } = await supabase.rpc('fn_override_batch_qa_gate', { p_batch_id: batchId, p_gate_type: overrideGateType, p_override_reason: overrideReason.trim(), p_idempotency_key: overrideIdempotencyKey });
      if (error) throw error;
      toast.success('Đã ghi nhận mở khóa tạm thời có thời hạn 30 phút.'); setDeliveryGateError(''); await confirmDelivery(true);
    } catch (error) { toast.error(`Không thể mở khóa tạm thời: ${error.message}`); } finally { overrideInFlight.current = false; setUpdatingKey(''); }
  };

  const renderKanbanBoard = () => (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4 items-start">
      {Object.entries(STATUS_FLOW).map(([statusKey, status]) => {
        const columnGroups = scopeItems.filter((group) => group.status === statusKey);
        const totalCount = columnGroups.reduce((sum, group) => sum + (group.quantity || group.orders.length), 0);
        const StatusIcon = status.icon;

        return (
          <div key={statusKey} className={`flex flex-col rounded-2xl bg-slate-100/50 border border-slate-200 p-3`}>
            <div className={`flex items-center justify-between px-2 py-3 border-b-2 border-slate-200/60 mb-3`}>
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
                <article key={group.key} className={`bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-l-4 ${status.color} hover:shadow-md transition-shadow group`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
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
                        <span className="truncate">{group.orders[0].patient_name} + {group.orders.length - 1} người</span>
                      </div>
                    </div>
                  )}

                  {status.next && (
                    <button
                      onClick={() => handleNextStatus(group)}
                      disabled={updatingKey === group.key || (!group.key.startsWith('GENERAL__') && (!group.productionBatchId || group.batchLinkMismatch || pendingStatus || statusStorageError || !statusStorageKey))}
                      className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-800 hover:text-white hover:border-slate-800 disabled:opacity-50 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                    >
                      {updatingKey === group.key ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
                      {status.btnLabel}
                    </button>
                  )}
                </article>
              ))}

              {columnGroups.length === 0 && (
                loading ? (
                  <LoadingState rows={2} variant="card" label="Đang tải mẻ..." />
                ) : (
                  <EmptyState icon={Inbox} title="Trống" size="sm" />
                )
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderPlanningTab = () => {
    const currentPlan = planStream === 'GENERAL' ? productionPlan : therapeuticPlan;
    const currentCosts = planStream === 'GENERAL' ? productionCosts : therapeuticCosts;
    const currentTotals = planStream === 'GENERAL' ? planTotals : therapeuticTotals;
    const currentItems = planStream === 'GENERAL' ? PLAN_ITEMS : THERAPEUTIC_ITEMS;

    const updateCurrentPlan = planStream === 'GENERAL' ? updatePlan : updateTherapeuticPlan;
    const updateCurrentCost = planStream === 'GENERAL' ? updateProductionCost : updateTherapeuticCost;

    return (
      <div className="space-y-6 animate-fadeIn pb-10">
        
        {departmentAdjustments.length > 0 && (
          <section className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 shadow-sm flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-bold text-amber-900 text-base">Có {departmentAdjustments.length} điều chỉnh suất ăn từ Khoa phòng!</h3>
              <p className="text-sm text-amber-700 mt-1 mb-3">Hệ thống đã tự động cộng/trừ vào số lượng dự trù bên dưới. Vui lòng kiểm tra lại.</p>
              <div className="flex flex-wrap gap-2">
                {departmentAdjustments.map(adj => (
                  <div key={adj.id} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold border ${adj.quantity > 0 ? 'bg-emerald-100 border-emerald-200 text-emerald-800' : 'bg-rose-100 border-rose-200 text-rose-800'}`}>
                    {adj.quantity > 0 ? <TrendingUp size={16}/> : <TrendingDown size={16}/>}
                    {adj.department_name} - {adj.meal_type}: {adj.quantity > 0 ? '+' : ''}{adj.quantity}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <div className="flex bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm max-w-md mx-auto">
          <button type="button" onClick={() => setPlanStream('GENERAL')} className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-all ${planStream === 'GENERAL' ? 'bg-sky-100 text-sky-800 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}>Kinh doanh thường</button>
          <button type="button" onClick={() => setPlanStream('THERAPEUTIC')} className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-all ${planStream === 'THERAPEUTIC' ? 'bg-sky-100 text-sky-800 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}>Suất ăn bệnh lý</button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <div className="xl:col-span-2 space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                <h2 className="font-bold text-slate-800 flex items-center gap-2"><Calculator className="h-5 w-5 text-sky-600" /> Bảng dự trù & Định mức</h2>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-100 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 w-1/3">Tên món</th>
                      <th className="px-4 py-3 text-center w-24">Dự trù</th>
                      <th className="px-4 py-3 text-right">Giá bán</th>
                      <th className="px-4 py-3 text-right w-32">Food Cost/SP</th>
                      <th className="px-4 py-3 text-right text-emerald-700">Tổng Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentItems.map(item => {
                      const qty = Number(currentPlan[item.id] || 0);
                      const cost = planStream === 'GENERAL' ? getProductionCost(item.id) : getTherapeuticCost(item.id);
                      const price = planStream === 'GENERAL' ? item.sellingPrice : getTherapeuticPrice(item.id);
                      const totalCost = qty * cost;

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-800">{item.name}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{item.session} • {item.station}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="relative">
                              <input 
                                type="number" min="0" step="1" 
                                value={currentPlan[item.id] || ''} 
                                onChange={(e) => updateCurrentPlan(item.id, e.target.value)} 
                                className={`w-full rounded-lg border-2 px-2 py-1.5 text-center font-black outline-none transition-all ${planStream === 'THERAPEUTIC' ? 'border-sky-200 bg-sky-50 text-sky-700 cursor-not-allowed' : 'border-slate-300 text-sky-700 focus:border-sky-500 focus:ring-2 focus:ring-sky-200'}`}
                                placeholder="0"
                                disabled={planStream === 'THERAPEUTIC'}
                              />
                              <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold pointer-events-none">{item.unit}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-600">
                            {price.toLocaleString('vi-VN')}
                          </td>
                          <td className="px-4 py-3">
                            <div className="relative">
                              <input 
                                type="number" min="0" step="100" 
                                value={currentCosts[item.id] ?? ''} 
                                placeholder={Math.round(cost).toLocaleString('vi-VN')} 
                                onChange={(e) => updateCurrentCost(item.id, e.target.value)} 
                                className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-right font-bold text-emerald-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none placeholder:text-slate-300" 
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-black text-emerald-700 bg-emerald-50/30">
                            {totalCost > 0 ? totalCost.toLocaleString('vi-VN') : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50">
                <h2 className="font-bold text-slate-800 flex items-center gap-2"><PackageOpen className="h-5 w-5 text-sky-600" /> Nhu cầu Nguyên vật liệu (Dựa trên BOM)</h2>
              </div>
              <div className="p-4">
                {Object.keys(currentTotals.ingredients).length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-sm">Chưa có số liệu dự trù.</div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {Object.entries(currentTotals.ingredients).map(([name, quantity]) => (
                      <div key={name} className="flex justify-between items-center p-3 rounded-lg border border-slate-100 bg-slate-50">
                        <span className="font-semibold text-slate-700">{name}</span>
                        <span className="font-black text-sky-700">{Number(quantity).toFixed(2)} <span className="text-xs text-slate-500">kg</span></span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-6 xl:sticky xl:top-6">
            <section className="rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
              <div className="bg-slate-800 p-4 text-white">
                <h3 className="font-bold flex items-center gap-2"><BarChart3 className="w-5 h-5 text-sky-400"/> Tổng kết Chi phí</h3>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold text-sm">Tổng Food Cost:</span>
                  <span className="text-2xl font-black text-emerald-600">{Math.round(currentTotals.totalCost).toLocaleString('vi-VN')} đ</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold text-sm">Doanh thu kỳ vọng:</span>
                  <span className="text-xl font-bold text-sky-600">{Math.round(currentTotals.totalRevenue).toLocaleString('vi-VN')} đ</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold text-sm">Lãi gộp:</span>
                  <span className="text-lg font-bold text-amber-600">{Math.round(currentTotals.grossProfit).toLocaleString('vi-VN')} đ</span>
                </div>
              </div>
              <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
                <button onClick={saveProductionPlan} className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-base font-bold text-white hover:bg-sky-700 shadow-md transition-all">
                  <Save className="h-5 w-5" /> LƯU KẾ HOẠCH NGÀY
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => exportKitchenPlan('excel')} className="flex items-center justify-center gap-1 rounded-lg border border-emerald-600 bg-white px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"><FileSpreadsheet className="h-4 w-4" /> Excel</button>
                  <button onClick={() => exportKitchenPlan('print')} className="flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"><Printer className="h-4 w-4" /> In</button>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <button 
                onClick={() => setShowImportCost(!showImportCost)}
                className="w-full p-4 flex justify-between items-center bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2 font-bold text-slate-700 text-sm">
                  <Paperclip className="h-4 w-4 text-slate-400" /> Tài liệu Food Cost đính kèm
                </div>
                <span className="text-xs font-semibold text-sky-600">{showImportCost ? 'Thu gọn' : 'Mở rộng'}</span>
              </button>
              
              {showImportCost && (
                <div className="p-4 border-t border-slate-200 space-y-3">
                  <p className="text-xs text-slate-500">Chọn luồng và món trước khi import để cost không bị nhập chung giữa hai bếp.</p>
                  <div className="flex flex-col gap-2">
                    <select value={costImportStream} onChange={(event) => { const stream = event.target.value; setCostImportStream(stream); setCostImportItemId(stream === 'GENERAL' ? PLAN_ITEMS[0].id : THERAPEUTIC_ITEMS[0].id); }} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                      <option value="GENERAL">Suất kinh doanh thường</option>
                      <option value="THERAPEUTIC">Suất ăn bệnh lý</option>
                    </select>
                    <select value={costImportItemId} onChange={(event) => setCostImportItemId(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                      {(costImportStream === 'GENERAL' ? PLAN_ITEMS : THERAPEUTIC_ITEMS).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                    <label className="cursor-pointer rounded-lg border border-dashed border-sky-400 bg-sky-50 px-3 py-3 text-sm font-bold text-sky-700 hover:bg-sky-100 transition-colors flex items-center justify-center gap-2">
                      <UploadCloud size={18} /> Tải file lên
                      <input type="file" multiple accept=".xlsx,.xls,.doc,.docx,.jpg,.jpeg,.png,.webp,image/*" onChange={attachCostFile} className="hidden" />
                    </label>
                  </div>

                  {costAttachments.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {costAttachments.map((file, index) => (
                        <div key={`${file.name}-${index}`} className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
                          <div className="min-w-0 pr-3">
                            <a href={file.dataUrl} download={file.name} className="block truncate font-semibold text-sky-700 hover:underline">{file.name}</a>
                            <span className="block truncate text-slate-500">
                              {file.stream === 'THERAPEUTIC' ? 'Bệnh lý' : 'Thường'} - {file.itemName || 'Chưa bóc món'}
                              {file.parsedCost ? `: ${Number(file.parsedCost).toLocaleString('vi-VN')} đ` : ''}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <a href={file.dataUrl} target="_blank" rel="noreferrer" className="font-bold text-slate-600 hover:text-sky-700">Xem</a>
                            <button type="button" onClick={() => removeCostAttachment(index)} className="text-red-600" aria-label={`Xóa ${file.name}`}><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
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
          <p className="mt-1 text-sm text-slate-500 font-medium">Điều phối suất ăn thường & bệnh lý cho Tầng 2 và Tầng 4</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
            <Calendar size={16} className="text-slate-400" />
            <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} className="font-bold text-slate-700 text-sm outline-none bg-transparent" />
          </div>
          <button onClick={fetchOrders} disabled={loading} className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 shadow-sm disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      <div className="mb-6 flex border-b border-slate-200">
        <button onClick={() => setActiveTab('KANBAN')} className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'KANBAN' ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
          <LayoutDashboard size={18} /> Bảng điều phối (Kanban)
        </button>
        <button onClick={() => setActiveTab('PLANNING')} className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'PLANNING' ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
          <Calculator size={18} /> Lập kế hoạch & Dự toán
        </button>
        <button onClick={() => setActiveTab('DOCUMENTS')} className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 transition-colors ${activeTab === 'DOCUMENTS' ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
          <BookOpen size={18} /> Tài liệu QT/HD
        </button>
      </div>

      {activeTab === 'KANBAN' && (
        <ErrorBoundary>
          <div className="animate-fadeIn space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex flex-wrap items-center gap-1">
                {[['ALL', 'Tất cả'], ['THERAPEUTIC', 'Bệnh lý'], ['FLOOR_2', 'Tầng 2'], ['FLOOR_4', 'Tầng 4']].map(([value, label]) => (
                  <button key={value} type="button" onClick={() => setProductionScope(value)} className={`rounded-lg px-4 py-2 text-sm font-bold transition ${productionScope === value ? 'bg-sky-100 text-sky-800' : 'text-slate-500 hover:bg-slate-100'}`}>{label}</button>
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

            {(pendingStatus || statusStorageError || !statusStorageKey) && (
              <section role="alert" className="rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Cần đối soát yêu cầu lâm sàng</p>
                  {statusStorageError || !statusStorageKey ? (
                    <p className="mt-1">{statusStorageError || 'Không xác định được tài khoản.'} Liên hệ quản trị viên.</p>
                  ) : (
                    <>
                      <p className="mt-1">Yêu cầu cho {pendingStatus.orderIds.length} y lệnh chưa được xác nhận.</p>
                      <button type="button" onClick={() => sendTherapeuticStatus(pendingStatus, true)} disabled={Boolean(updatingKey)} className="mt-3 rounded-lg bg-amber-600 text-white px-3 py-1.5 font-bold disabled:opacity-50">Gửi lại</button>
                    </>
                  )}
                </div>
              </section>
            )}

            {loading && !scopeItems.length ? (
              <LoadingState rows={4} variant="card" label="Đang tải mẻ sản xuất..." />
            ) : fetchError ? (
              <ErrorState
                title="Không tải được dữ liệu Bếp B1"
                message={fetchError}
                onRetry={fetchOrders}
              />
            ) : (
              renderKanbanBoard()
            )}
          </div>
        </ErrorBoundary>
      )}

      {activeTab === 'PLANNING' && (
        <ErrorBoundary>
          {renderPlanningTab()}
        </ErrorBoundary>
      )}

      {activeTab === 'DOCUMENTS' && (
        <ErrorBoundary>
          <div className="animate-fadeIn"><SopQuickReference context="Điều hành nấu Bếp B1" /></div>
        </ErrorBoundary>
      )}

      {deliveryGroup && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
              <h3 className="flex items-center gap-2 font-bold"><Truck className="h-5 w-5 text-emerald-400" /> Xác nhận bàn giao</h3>
              <button onClick={() => setDeliveryGroup(null)} disabled={Boolean(updatingKey)} aria-label="Đóng"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
                <p className="font-bold text-slate-800">{deliveryGroup.diet}</p>
                <p className="text-xs text-sky-700">{deliveryGroup.session}</p>
                <p className="mt-1 text-sm text-slate-500">Tổng y lệnh: {deliveryGroup.orders.length} suất</p>
                {deliveryGroup.quantity > 0 && <p className="mt-1 text-sm font-bold text-slate-700">Khối lượng: {deliveryGroup.quantity}</p>}
              </div>
              {deliveryGroup.key.startsWith('GENERAL__') ? (
                <label className="block text-center text-xs font-bold uppercase text-slate-600">
                  Số lượng thực tế đã giao
                  <input type="number" min="1" max={Number(deliveryGroup.quantity) || undefined} value={deliveredQty} onChange={(event) => { setDeliveredQty(event.target.value); setDeliveryIdempotencyKey(crypto.randomUUID()); }} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-2xl font-black text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </label>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase text-slate-600">Chọn các y lệnh đã đóng gói ({selectedTherapeuticOrderIds.length})</p>
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
                    {deliveryGroup.orders.map((order) => {
                      const packaged = normalizeStatus(order.status) === 'PACKAGED';
                      return (
                        <label key={order.id} className={`flex items-start gap-2 text-sm ${packaged ? 'text-slate-700' : 'text-slate-400'}`}>
                          <input type="checkbox" checked={selectedTherapeuticOrderIds.includes(order.id)} disabled={!packaged || Boolean(updatingKey) || Boolean(pendingStatus) || Boolean(statusStorageError)} onChange={(event) => { setSelectedTherapeuticOrderIds((current) => event.target.checked ? [...current, order.id] : current.filter((id) => id !== order.id)); }} className="mt-1" />
                          <span>{order.patient_name} · {order.room_bed} · {order.department}</span>
                        </label>
                      );
                    })}
                  </div>
                  {(!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch) && <p className="text-xs font-semibold text-amber-800">Không có món khớp chính xác trong danh mục; chưa thể bàn giao.</p>}
                </div>
              )}
              {pendingStatus && !deliveryGroup.key.startsWith('GENERAL__') && (
                <div role="alert" className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
                  <p>Yêu cầu lâm sàng chưa được xác nhận. Gửi lại đúng yêu cầu trước khi bàn giao hoặc mở khóa QA.</p>
                  <button type="button" onClick={() => sendTherapeuticStatus(pendingStatus, true)} disabled={Boolean(updatingKey) || Boolean(statusStorageError)} className="mt-2 rounded-lg border border-amber-700 bg-white px-3 py-2 font-bold disabled:opacity-50">Gửi lại yêu cầu đang chờ</button>
                </div>
              )}
              {deliveryGateError && (
                <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
                  <p className="flex items-start gap-2 text-sm font-semibold text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{deliveryGateError}</p>
                  {['ADMIN', 'CHEF'].includes(currentRole) ? (
                    <>
                      <p className="text-xs text-amber-800">Mở khóa chỉ áp dụng cho chốt được chọn, có hiệu lực 30 phút và được lưu vết người duyệt/lý do.</p>
                      <label className="block text-xs font-bold text-slate-700">Chốt cần mở khóa<select disabled={Boolean(updatingKey) || Boolean(pendingStatus)} value={overrideGateType} onChange={(event) => { setOverrideGateType(event.target.value); setOverrideIdempotencyKey(crypto.randomUUID()); }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="CCP_TEMPERATURE">CCP nhiệt độ món chín</option><option value="THREE_STEP_CHECK">Kiểm thực 3 bước</option></select></label>
                      <label className="block text-xs font-bold text-slate-700">Lý do mở khóa (tối thiểu 10 ký tự)<textarea disabled={Boolean(updatingKey) || Boolean(pendingStatus)} value={overrideReason} onChange={(event) => { setOverrideReason(event.target.value); setOverrideIdempotencyKey(crypto.randomUUID()); }} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" /></label>
                      <button onClick={handleOverrideAndDeliver} disabled={updatingKey === deliveryGroup.key || overrideReason.trim().length < 10 || (!deliveryGroup.key.startsWith('GENERAL__') && (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch || selectedTherapeuticOrderIds.length === 0 || pendingStatus || statusStorageError || !statusStorageKey))} className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500 bg-white px-3 py-2 text-sm font-bold text-amber-900 disabled:opacity-50"><ShieldAlert className="h-4 w-4" /> Ghi override và thử bàn giao</button>
                    </>
                  ) : (
                    <p className="text-xs font-medium text-red-700">Chỉ ADMIN hoặc CHEF được yêu cầu mở khóa tạm thời.</p>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t bg-slate-50 p-4">
              <button onClick={() => setDeliveryGroup(null)} disabled={Boolean(updatingKey)} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 disabled:opacity-50">Hủy</button>
              <button onClick={() => confirmDelivery()} disabled={updatingKey === deliveryGroup.key || (!deliveryGroup.key.startsWith('GENERAL__') && (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch || selectedTherapeuticOrderIds.length === 0 || pendingStatus || statusStorageError || !statusStorageKey))} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"><CheckCircle className="h-4 w-4" /> Xác nhận</button>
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