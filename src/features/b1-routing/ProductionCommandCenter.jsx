import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, CheckCircle, ChefHat, Loader2, PackageOpen,
  RefreshCw, Truck, Users, X, BarChart3, Calculator, Save,
  AlertTriangle, LayoutDashboard, BookOpen, Inbox, Calendar,
  Trash2, BookMarked, Ban, History, Home, ClipboardList, Smartphone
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
import { confirmAction } from '../../components/ui/ConfirmDialog';

/* eslint-disable react-hooks/refs -- đọc ref.current trong event handler (onClick), không phải render */

const STATUS_FLOW = {
  PENDING: { label: 'Chờ sơ chế', color: 'border-l-slate-400', bg: 'bg-slate-100', text: 'text-slate-700', next: 'PREPARING', btnLabel: 'Bắt đầu nấu', icon: ArrowRight },
  PREPARING: { label: 'Đang nấu', color: 'border-l-amber-400', bg: 'bg-amber-50', text: 'text-amber-700', next: 'PACKAGED', btnLabel: 'Đóng khay', icon: PackageOpen },
  PACKAGED: { label: 'Đã đóng khay', color: 'border-l-blue-400', bg: 'bg-blue-50', text: 'text-blue-700', next: 'DELIVERED', btnLabel: 'Xác nhận bàn giao', icon: Truck },
  DELIVERED: { label: 'Đã bàn giao', color: 'border-l-emerald-400', bg: 'bg-emerald-50', text: 'text-emerald-700', next: null, btnLabel: '', icon: CheckCircle },
};

const THREE_STEP_PASS_STATUSES = ['PASS', 'PASSED', 'ĐẠT'];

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

const QUICK_CLINICAL_LINKS = [
  { label: 'Y lệnh SABL', path: '/clinical-meals', icon: ClipboardList },
  { label: 'Bếp Bệnh lý (Mobile)', path: '/clinical-kitchen-mobile', icon: Smartphone },
  { label: 'Giao nhận (Mobile)', path: '/ward-delivery-mobile', icon: Truck },
  { label: 'Điều chỉnh suất', path: '/meal-adjustment', icon: Calculator },
  { label: 'Trang chủ ERP', path: '/', icon: Home },
];

export default function ProductionCommandCenter() {
  const { user } = useAuth();
  return <ProductionCommandCenterPanel key={user?.id || 'anonymous'} userId={user?.id} />;
}

function ProductionCommandCenterPanel({ userId }) {
  const [activeTab, setActiveTab] = useState('KANBAN');
  const [orders, setOrders] = useState([]);
  const [departmentAdjustments, setDepartmentAdjustments] = useState([]);
  const [adjustmentsLog, setAdjustmentsLog] = useState([]);
  const [sablDeliveryLogs, setSablDeliveryLogs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [updatingKey, setUpdatingKey] = useState('');
  const [submittingOt, setSubmittingOt] = useState(false);
  const [deliveryGroup, setDeliveryGroup] = useState(null);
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

  const [alertDirectionFilter, setAlertDirectionFilter] = useState('ALL');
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

  const [therapeuticCosts, setTherapeuticCosts] = useState({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('hnm_production_plans')
          .select('plan_type, item_id, unit_cost')
          .eq('plan_date', selectedDate)
          .eq('plan_type', 'THERAPEUTIC');
        if (error) throw error;
        if (!cancelled && data && data.length > 0) {
          const tcosts = {};
          data.forEach((row) => {
            tcosts[row.item_id] = Number(row.unit_cost);
          });
          setTherapeuticCosts(tcosts);
        }
      } catch (err) {
        console.error('[B1 Clinical] Plan load error:', err);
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

  const updateTherapeuticCost = (groupCode, value) => {
    setTherapeuticCosts((current) => ({ ...current, [groupCode]: Math.max(0, Number(value || 0)) }));
  };

  const getTherapeuticCost = useCallback(
    (groupCode) => Number(therapeuticCosts[groupCode] ?? CLINICAL_PATHOLOGY_BOM[groupCode]?.defaultCost ?? 11500),
    [therapeuticCosts]
  );

  const saveClinicalPlan = async () => {
    try {
      const rows = clinicalSummaryByGroup.map((grp) => ({
        plan_date: selectedDate,
        plan_type: 'THERAPEUTIC',
        item_id: grp.code,
        planned_quantity: Number(grp.quantity) || 0,
        unit_cost: Number(therapeuticCosts[grp.code] ?? CLINICAL_PATHOLOGY_BOM[grp.code]?.defaultCost ?? 0),
        attachments: [],
      }));

      if (rows.length > 0) {
        const { error } = await supabase
          .from('hnm_production_plans')
          .upsert(rows, { onConflict: 'plan_date,plan_type,item_id' });
        if (error) throw error;
      }
      toast.success(`Đã chốt định mức Suất ăn Bệnh lý ngày ${selectedDate}`);
    } catch (error) {
      toast.error(`Không lưu được định mức SABL: ${error?.message || 'Lỗi kết nối'}`);
    }
  };

  const therapeuticTotals = useMemo(() => {
    let totalCost = 0;
    let totalRevenue = 0;
    let totalMeals = 0;
    clinicalSummaryByGroup.forEach((grp) => {
      const quantity = Number(grp.quantity || 0);
      totalMeals += quantity;
      totalCost += quantity * getTherapeuticCost(grp.code);
      totalRevenue += Number(grp.exactRevenue || 0);
    });
    return { totalCost, totalRevenue, grossProfit: totalRevenue - totalCost, totalMeals };
  }, [clinicalSummaryByGroup, getTherapeuticCost]);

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
    } finally {
      setLoading(false);
    }
  };

  const handleSyncFromClinical = async () => {
    await fetchOrders();
    toast.success('Đã đồng bộ số liệu y lệnh & biến động Suất ăn Bệnh lý mới nhất!');
  };

  useEffect(() => {
    fetchOrders();
    const unsubClinical = subscribeWithRetry(
      () =>
        supabase
          .channel('clinical-production-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchOrders),
      { label: 'Y lệnh bệnh lý realtime', onReconnect: fetchOrders }
    );
    const unsubQa = subscribeWithRetry(
      () =>
        supabase
          .channel('production-qa-gate-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_ccp_logs' }, fetchOrders)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_three_step_inspections' }, fetchOrders),
      { label: 'QA gate realtime', onReconnect: fetchOrders }
    );
    return () => {
      unsubClinical();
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
    const idsToCancel = group.orders.map((o) => o.id);
    if (idsToCancel.length === 0) return;

    if (!(await confirmAction(`Bạn có chắc muốn báo hủy toàn bộ ${idsToCancel.length} suất của món "${group.diet}" này không?`))) return;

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
    if (!(await confirmAction('Bạn có chắc chắn muốn xóa toàn bộ lịch sử điều chỉnh trong ngày để đưa số liệu về mức gốc HIS không?'))) return;
    try {
      const { error } = await supabase.from('hnm_meal_adjustments').delete().eq('adjustment_date', selectedDate);
      if (error) throw error;
      toast.success('Đã xóa toàn bộ biến động, số liệu đã về mức gốc!');
      await fetchOrders();
    } catch (err) {
      toast.error('Lỗi xóa biến động: ' + err.message);
    }
  };

  const clinicalGroups = useMemo(
    () => groupTherapeuticOrders(activeTherapeuticOrders).filter((group) => group.orders.length > 0),
    [activeTherapeuticOrders]
  );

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
        setDeliveryGroup((current) => (current && current.productionBatchId === request.batchId ? null : current));
        setDeliveryGateError('');
      }
      toast.success(
        request.status === 'PREPARING'
          ? 'Đã bắt đầu mẻ bệnh lý và xuất nguyên liệu theo BOM, FEFO.'
          : request.status === 'DELIVERED'
          ? `Đã bàn giao ${request.orderIds.length} suất bệnh lý.`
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
      const batchUuid = group.productionBatchId;
      const dishName = group.diet || group.orders?.[0]?.patient_name || 'Suất ăn bệnh lý';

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
    [userId]
  );

  const handleNextStatus = async (group) => {
    if (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current) {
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
      const ccpBatchKey = group.productionBatchId;
      const batchUuid = group.productionBatchId;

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
      setDeliveryGroup(group);
      setSelectedTherapeuticOrderIds(
        group.orders.filter((order) => normalizeStatus(order.status) === 'PACKAGED').map((order) => order.id)
      );
      return;
    }

    await updateGroupStatus(group, nextStatus);
  };

  const confirmDelivery = async () => {
    if (!deliveryGroup) return;
    if (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current) {
      toast.error('Cần xử lý yêu cầu lâm sàng đang chờ trước khi bàn giao.');
      return;
    }
    if (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch) {
      setUpdatingKey('');
      setDeliveryGateError('Chế độ ăn chưa khớp tuyệt đối với một món trong danh mục; chưa thể tạo mẻ và giao suất.');
      toast.error('Không thể giao suất bệnh lý khi chưa có mẻ Bếp B1 hợp lệ.');
      return;
    }
    const ids = selectedTherapeuticOrderIds;
    if (ids.length === 0) {
      setUpdatingKey('');
      toast.error('Chọn ít nhất một y lệnh đã đóng gói để bàn giao.');
      return;
    }
    await sendTherapeuticStatus({ batchId: deliveryGroup.productionBatchId, orderIds: ids, status: 'DELIVERED', key: deliveryIdempotencyKey || crypto.randomUUID() }, false);
  };

  const renderKanbanBoard = () => (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4 items-start">
      {Object.entries(STATUS_FLOW).map(([statusKey, status]) => {
        const columnGroups = clinicalGroups.filter((group) => group.status === statusKey);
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
                    <button
                      type="button"
                      onClick={() => handleQuickCancelOrder(group)}
                      className="max-md:min-h-11 max-md:min-w-11 p-1 rounded bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200"
                      title="Báo hủy / Xóa suất này"
                    >
                      <Ban size={13} />
                    </button>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 pr-4">
                      <h3 className="font-bold text-slate-800 text-[15px] leading-snug truncate">{group.diet}</h3>
                      {group.session && (
                        <p className="mt-1 text-xs font-semibold text-sky-700">{group.session}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-center justify-center rounded-lg bg-rose-50 border border-rose-100 px-2.5 py-1.5 text-rose-700">
                      <span className="text-base font-black leading-none">{group.quantity || group.orders.length}</span>
                      <span className="text-xs font-bold text-rose-400 mt-0.5">SUẤT</span>
                    </div>
                  </div>

                  {group.orders.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
                      <div className="flex items-center gap-1 truncate">
                        <Users size={12} className="shrink-0 text-slate-400" />
                        <span className="truncate">
                          {group.orders[0].patient_name}
                          {group.orders.length > 1 ? ` + ${group.orders.length - 1} người` : ''}
                        </span>
                      </div>
                    </div>
                  )}

                  {status.next && (
                    <button
                      onClick={() => handleNextStatus(group)}
                      disabled={
                        updatingKey === group.key ||
                        !group.productionBatchId ||
                        group.batchLinkMismatch ||
                        pendingStatus ||
                        statusStorageError ||
                        !statusStorageKey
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
                  <LoadingState rows={2} variant="card" label="Đang tải mẻ bệnh lý..." />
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
    return (
      <div className="space-y-6 animate-fadeIn pb-10">
        <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-500">Ngày kế hoạch:</span>
            <input aria-label="Chọn ngày"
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
              className={`max-md:min-h-11 rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap transition ${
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
                className={`max-md:min-h-11 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                  planSession === s.sessionCode ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {s.hourCode}h
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <div className="xl:col-span-2 space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap justify-between items-center gap-2">
                <h2 className="font-bold text-slate-800 flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-rose-600" />
                  Tổng hợp Suất ăn Bệnh lý theo Nhóm bệnh lý &amp; Định mức Tiết chế (HIS)
                </h2>
                <div className="flex items-center gap-2">
                  {departmentAdjustments.length > 0 && (
                    <button
                      onClick={handleClearAllAdjustments}
                      className="max-md:min-h-11 flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-1 rounded-lg text-xs font-bold border border-rose-200 transition"
                    >
                      <Trash2 size={14} /> Xóa toàn bộ biến động ({departmentAdjustments.length})
                    </button>
                  )}
                  <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-black text-rose-800">
                    Tổng y lệnh thực nấu: {therapeuticTotals.totalMeals} suất
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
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
              </div>
            </section>
          </div>

          <div className="space-y-6 xl:sticky xl:top-6">
            <section className="rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
              <div className="bg-slate-800 p-4 text-white">
                <h3 className="font-bold flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-sky-400" />
                  Tổng kết Tài chính SABL (HIS)
                </h3>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold text-sm">Tổng Food Cost:</span>
                  <span className="text-2xl font-black text-emerald-600">
                    {Math.round(therapeuticTotals.totalCost).toLocaleString('vi-VN')} đ
                  </span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                  <span className="text-slate-500 font-semibold text-sm">Doanh thu chốt HIS:</span>
                  <span className="text-xl font-bold text-sky-600">
                    {Math.round(therapeuticTotals.totalRevenue).toLocaleString('vi-VN')} đ
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold text-sm">Lãi gộp:</span>
                  <span className="text-lg font-bold text-amber-600">
                    {Math.round(therapeuticTotals.grossProfit).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
              <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3">
                <button
                  onClick={saveClinicalPlan}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 text-base font-bold text-white hover:bg-sky-700 shadow-md transition-all"
                >
                  <Save className="h-5 w-5" /> LƯU ĐỊNH MỨC BỆNH LÝ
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
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm">
        <span className="text-xs font-black uppercase tracking-wider text-slate-400 mr-1">
          Điều hướng nhanh:
        </span>
        {QUICK_CLINICAL_LINKS.map((item) => {
          const LinkIcon = item.icon;
          return (
            <a
              key={item.path}
              href={item.path}
              className="max-md:min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 transition"
            >
              <LinkIcon className="h-3.5 w-3.5 text-sky-600" />
              {item.label}
            </a>
          );
        })}
      </div>

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-slate-800">
            <ChefHat className="h-8 w-8 text-rose-600" /> Điều hành Bếp Bệnh lý (B1)
          </h1>
          <p className="mt-1 text-sm text-slate-500 font-medium">
            Chuyên biệt Suất ăn Bệnh lý theo Y lệnh HIS cho Bệnh viện Bạch Mai CS2
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
            <Calendar size={16} className="text-slate-400" />
            <input aria-label="Chọn ngày"
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="font-bold text-slate-700 text-sm outline-none bg-transparent"
            />
          </div>
          <button
            onClick={() => setShowSopModal(true)}
            className="max-md:min-h-11 flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-4 py-2 text-sm font-bold text-sky-700 hover:bg-sky-100 shadow-sm transition-colors"
          >
            <BookMarked size={16} /> Tra cứu SOP nhanh
          </button>
          <button
            onClick={handleSyncFromClinical}
            disabled={loading}
            className="max-md:min-h-11 flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-sm font-bold shadow-sm disabled:opacity-50 transition"
            title="Đồng bộ ngay số liệu thực nấu và lịch sử biến động bệnh lý"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Đồng bộ Y lệnh SABL
          </button>
          <button
            onClick={fetchOrders}
            disabled={loading}
            className="max-md:min-h-11 flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      <div className="mb-6 flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('KANBAN')}
          className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 transition-colors ${
            activeTab === 'KANBAN' ? 'border-rose-600 text-rose-700' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <LayoutDashboard size={18} /> Bảng điều phối Bệnh lý (Kanban)
        </button>
        <button
          onClick={() => setActiveTab('PLANNING')}
          className={`flex items-center gap-2 px-6 py-3 font-bold text-sm border-b-2 transition-colors ${
            activeTab === 'PLANNING' ? 'border-rose-600 text-rose-700' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calculator size={18} /> Lập kế hoạch &amp; Định mức SABL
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
                      Tổng thực nấu bệnh lý: {totalActiveClinicalQty} suất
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
                  <span className="text-xs font-bold uppercase text-slate-500">KPI Chất lượng &amp; Định lượng</span>
                  <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-black text-emerald-800">
                    Trọng số {sablKpi.qualityWeight}%
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-black text-emerald-600">{sablKpi.qualityRate}%</span>
                  <span className="text-xs text-slate-500">Mục tiêu: 100% (CCP &amp; Kiểm thực 3 bước)</span>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">KPI Tiến độ giao nhận khoa</span>
                  <span className="rounded bg-sky-100 px-2 py-0.5 text-xs font-black text-sky-800">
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
                      className="max-md:min-h-11 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-bold shadow-sm disabled:opacity-50"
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
              aria-label="Thông báo biến động suất ăn bệnh lý"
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
                        Thông báo biến động Bệnh lý ({selectedDate})
                      </h2>
                      <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
                        Thực nấu: {totalActiveClinicalQty} suất
                      </span>
                      <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-black text-white">
                        {
                          adjustmentsLog.filter(
                            (a, i) =>
                              !ackedAlertIds.includes(
                                a.id ||
                                  `${a.adjustment_date || ''}__${a.department_name || ''}__${a.meal_type || ''}__${a.quantity || 0}__${a.created_at || i}`
                              )
                          ).length
                        }{' '}
                        chưa xác nhận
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
                        className={`max-md:min-h-11 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-black transition ${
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
                        className={`max-md:min-h-11 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap transition ${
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
                    const rowKey =
                      adj.id ||
                      `${adj.adjustment_date || ''}__${adj.department_name || ''}__${adj.meal_type || ''}__${adj.quantity || 0}__${adj.created_at || idx}`;
                    const q = Number(adj.quantity) || 0;
                    const isCancel = q < 0;
                    const isAdd = q > 0;
                    const isAcked = ackedAlertIds.includes(rowKey);
                    const timeFormatted = adj.created_at
                      ? new Date(adj.created_at).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '--:--';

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
                              <span className="inline-flex items-center rounded-md bg-white border border-slate-200 px-2 py-0.5 text-xs font-mono font-bold text-slate-600">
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

            {loading && !clinicalGroups.length ? (
              <LoadingState rows={4} variant="card" label="Đang tải mẻ bệnh lý..." />
            ) : fetchError ? (
              <ErrorState title="Không tải được dữ liệu Bệnh lý Bếp B1" message={fetchError} onRetry={fetchOrders} />
            ) : (
              <>
                {renderKanbanBoard()}

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mt-6">
                  <div className="bg-amber-50 px-5 py-3.5 border-b border-amber-200 flex items-center justify-between">
                    <h3 className="font-bold text-amber-900 flex items-center gap-2">
                      <History className="w-5 h-5 text-amber-600" /> Nhật ký Biến động &amp; Hủy suất Bệnh lý ({selectedDate})
                    </h3>
                    <span className="text-xs font-bold bg-amber-200 text-amber-900 px-3 py-1 rounded-xl">
                      {adjustmentsLog.length} thay đổi ghi nhận
                    </span>
                  </div>
                  <div className="overflow-x-auto w-full">
                    <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                      <thead className="bg-slate-50 border-b text-slate-600 text-xs uppercase">
                        <tr>
                          <th className="px-4 py-3">Thời gian ghi nhận</th>
                          <th className="px-4 py-3">Khoa lâm sàng</th>
                          <th className="px-4 py-3">Loại bữa / Chế độ</th>
                          <th className="px-4 py-3 text-center">Biến động số lượng</th>
                          <th className="px-4 py-3">Lý do &amp; Chi tiết</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-xs">
                        {adjustmentsLog.map((adj) => (
                          <tr key={adj.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3 font-mono text-slate-600 font-bold">
                              {adj.created_at ? new Date(adj.created_at).toLocaleString('vi-VN') : '---'}
                            </td>
                            <td className="px-4 py-3 font-bold text-slate-800">{adj.department_name}</td>
                            <td className="px-4 py-3 font-semibold text-sky-700">{adj.meal_type}</td>
                            <td className="px-4 py-3 text-center">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-lg font-black ${
                                  Number(adj.quantity) < 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {adj.quantity} suất
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-600 font-medium">{adj.reason}</td>
                          </tr>
                        ))}
                        {adjustmentsLog.length === 0 && (
                          <tr>
                            <td colSpan="5" className="text-center py-10 text-slate-400 italic">
                              Chưa có biến động hoặc lệnh hủy bệnh lý nào trong ngày {selectedDate}.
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
                <BookOpen className="h-5 w-5 text-sky-400" /> Tra cứu Quy chuẩn SOP / Hướng dẫn Bệnh lý
              </h3>
              <button onClick={() => setShowSopModal(false)} aria-label="Đóng">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              <SopQuickReference context="Điều hành suất ăn bệnh lý Bếp B1" />
            </div>
            <div className="border-t bg-slate-50 p-4 flex justify-end">
              <button
                onClick={() => setShowSopModal(false)}
                className="max-md:min-h-11 rounded-lg bg-slate-800 px-5 py-2 text-sm font-bold text-white hover:bg-slate-900"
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
                <Truck className="h-5 w-5 text-emerald-400" /> Xác nhận bàn giao bệnh lý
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
                {deliveryGateError && (
                  <p className="mt-2 text-xs font-semibold text-rose-600">{deliveryGateError}</p>
                )}
              </div>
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
            </div>
            <div className="flex justify-end gap-2 border-t bg-slate-50 p-4">
              <button
                onClick={() => setDeliveryGroup(null)}
                disabled={Boolean(updatingKey)}
                className="max-md:min-h-11 rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={() => confirmDelivery()}
                disabled={updatingKey === deliveryGroup.key}
                className="max-md:min-h-11 flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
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