import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Syringe, CheckCircle, Plus, Search, Printer, ClipboardCheck,
  X, Save, Truck, FileText, Upload, Receipt, Trash2,
  RefreshCw, FileSpreadsheet, Lock, ExternalLink, ArrowLeftRight
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { printThermalLabel } from '../../utils/thermalLabel.mjs';
import SablDeliveryDialog from './SablDeliveryDialog';
import DeliveryHandoverInfoModal from './DeliveryHandoverInfoModal';
import HandoverAndLabelsPro, { printHandoverSlipWindow } from './HandoverAndLabelsPro';
import { subscribeWithRetry } from '../../lib/realtimeRetry';
import { parseClinicalPdfOrZipFiles } from './clinicalMealsPdf.mjs';
import { parseHisMatrixExcel } from './clinicalMealsExcel.mjs';
import { exportClinicalMealsXLSX } from './clinicalMealsExportXlsx.mjs';
import { exportBomRequisitionXLSX } from './bomRequisitionExportXlsx.mjs';
import { sendTelegramMessage } from '../../lib/telegramNotifier.mjs';
import BomRequisitionTab from './BomRequisitionTab.jsx';
import {
  normalizeVietnameseName,
  matchHospitalDepartment,
  buildDefaultTelegramSummary,
  parseNutritionMessageRows,
} from './nutritionMessageParser.mjs';
import {
  buildReconciliationAudit,
  buildSuggestedBatchCode,
} from './kitchenosGovernance.mjs';
import {
  formatViDateShort,
  buildBartenderSingleCardHtml,
  buildBartenderLabelsDocumentHtml,
} from './bartenderLabelTemplate.mjs';
import {
  HOSPITAL_DEPARTMENTS,
  CLINICAL_MEAL_SESSIONS,
  HOSPITAL_DIET_ITEMS,
  parseHospitalDietCode,
} from './hospitalDietCatalog.mjs';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const DEPARTMENT_ORDER = HOSPITAL_DEPARTMENTS.map((d) => d.name);

const STATUS = {
  PENDING: { label: 'Chờ xử lý', color: 'text-slate-700 bg-slate-100 border-slate-200' },
  PREPARING: { label: 'Đang chế biến', color: 'text-amber-700 bg-amber-100 border-amber-200' },
  PACKAGED: { label: 'Đã đóng khay', color: 'text-blue-700 bg-blue-100 border-blue-200' },
  DELIVERED: { label: 'Đã giao', color: 'text-emerald-800 bg-emerald-100 border-emerald-300' },
  CANCELLED: { label: 'Đã báo hủy', color: 'text-rose-700 bg-rose-100 border-rose-200 line-through' },
};

const todayIso = () => new Date().toISOString().split('T')[0];

const EMPTY_FORM = {
  patient_pid: '',
  patient_name: '',
  bed: '',
  dept: DEPARTMENT_ORDER[0],
  formula: '',
  time: '11:00',
  meal_session: 'SESSION_03',
  hospital_diet_code: 'BT01-11',
  quantity: 1,
  date_of_birth: '',
  unit_price: 30700,
  notes: '',
  ticket_number: '',
  order_date: todayIso(),
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const formatDate = (dateString) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return dateString;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const formatMoney = (amount) => Number(amount || 0).toLocaleString('vi-VN');

const dedupeImportedRecords = (records = []) => {
  const seen = new Set();
  const unique = [];
  let duplicateCount = 0;

  for (const r of records) {
    const dietPrefix = String(r.hospital_diet_code || r.diet_code || '')
      .split('-E:')[0]
      .trim()
      .toUpperCase();
    const key = [
      String(r.order_date || '').trim(),
      String(r.meal_session || '').trim(),
      String(r.patient_pid || '').trim(),
      dietPrefix,
    ].join('__');

    if (seen.has(key)) {
      duplicateCount += 1;
      continue;
    }
    seen.add(key);
    unique.push(r);
  }

  return { unique, duplicateCount };
};

const normalizeTherapeuticOrder = (order) => {
  const bed = String(order.room_bed || '').replace(/^.*[-/]\s*[Gg]\.?/, '').trim() || order.room_bed || '';
  const statusMap = {
    Pending: 'PENDING',
    PENDING: 'PENDING',
    Processing: 'PREPARING',
    PREPARING: 'PREPARING',
    PACKAGED: 'PACKAGED',
    Delivered: 'DELIVERED',
    DELIVERED: 'DELIVERED',
    Cancelled: 'CANCELLED',
    CANCELLED: 'CANCELLED',
  };

  const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === order.meal_session);
  const rawName = String(order.patient_name || '').trim();
  const pid = String(order.patient_pid || '').trim();
  const isAggregated = rawName.includes('[Tổng hợp HIS]') || rawName.includes('Khoa ') || pid.startsWith('TH-') || !pid;

  return {
    ...order,
    isAggregated,
    patient_name: isAggregated ? (rawName || 'Tổng hợp y lệnh khoa lâm sàng') : rawName,
    patient_pid: pid || (isAggregated ? 'TH-KHOA' : 'BN-001'),
    bed: bed || (isAggregated ? 'Tổng hợp toàn khoa' : 'Chưa xếp giường'),
    dept: order.department || order.dept || (isAggregated ? rawName.replace('[Tổng hợp HIS]', '').trim() : 'Khoa lâm sàng'),
    time: sessionObj?.defaultTime || '11:00',
    status: statusMap[order.status] || 'PENDING',
    quantity: Number(order.quantity) || 1,
    date_of_birth: order.date_of_birth || '',
    unit_price: Number(order.unit_price) || 0,
    notes: order.notes || order.diet_code || '',
    ticket_number: order.ticket_number || '',
  };
};

const getBatchTargetQty = (batch) => {
  if (!batch || typeof batch !== 'object') return 0;
  const raw = batch.target_qty ?? batch.planned_qty ?? batch.quantity ?? batch.qty ?? 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
};

const getBatchDeliveredQty = (batch) => {
  if (!batch || typeof batch !== 'object') return 0;
  const raw = batch.delivered_qty ?? batch.completed_qty ?? 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
};

const getBatchDateValue = (batch) => {
  if (!batch || typeof batch !== 'object') return '';
  return String(batch.batch_date || batch.order_date || '').slice(0, 10);
};

const matchActiveBatchesForPdfRecords = (
  productionBatches = [],
  records = [],
  fallbackDate = ''
) => {
  return (productionBatches || []).filter((b) => {
    const statusUpper = String(b.status || '').trim().toUpperCase();
    if (statusUpper === 'CANCELLED') return false;

    const bDate = getBatchDateValue(b);
    const sameDate =
      !bDate ||
      records.some((r) => (r.order_date || fallbackDate) === bDate);
    if (!sameDate) return false;

    const bSess = String(b.therapeutic_meal_session || b.meal_session || '').trim();
    const bDiet = String(b.therapeutic_diet_code || b.diet_code || '')
      .trim()
      .toLowerCase();

    if (!bSess && !bDiet) return false;

    const matchSess =
      !bSess ||
      records.some((r) => String(r.meal_session || '').trim() === bSess);

    const matchDiet =
      !bDiet ||
      records.some((r) =>
        [r.hospital_diet_code, r.diet_code]
          .filter(Boolean)
          .some((c) => String(c).trim().toLowerCase() === bDiet)
      );

    return matchSess && matchDiet;
  });
};

const buildPdfBatchSoftAlert = (matchedBatches = []) => {
  if (!matchedBatches.length) {
    return {
      blocksPatientMealDelivery: false,
      matchedCount: 0,
      message: '',
    };
  }

  const labels = matchedBatches
    .slice(0, 3)
    .map((b) => b.batch_code || b.batch_id || b.dish_name)
    .filter(Boolean)
    .join(', ');

  return {
    blocksPatientMealDelivery: false,
    matchedCount: matchedBatches.length,
    message: `Cảnh báo mềm (blocksPatientMealDelivery: false): Khung ngày/bữa đã có ${matchedBatches.length} lô chế biến (${labels}) — cần rà soát bổ sung với Bếp trưởng, không chặn phát suất ăn.`,
  };
};

export default function ClinicalMealsManager() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [reconciliation, setReconciliation] = useState(null);
  const [qcAdjustments, setQcAdjustments] = useState([]);
  const [productionBatches, setProductionBatches] = useState([]);
  const [handoverSlips, setHandoverSlips] = useState([]);
  const [selectedDeliveryMeal, setSelectedDeliveryMeal] = useState(null);
  const [recentHandoverAlerts, setRecentHandoverAlerts] = useState([]);
  const [dismissedHandoverIds, setDismissedHandoverIds] = useState(() => {
    try {
      const raw = window.localStorage.getItem('hnm_qc_dismissed_handovers_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('hnm_qc_dismissed_handovers_v1', JSON.stringify(dismissedHandoverIds));
    } catch {
      // ignore storage quota errors
    }
  }, [dismissedHandoverIds]);
  const [fetchError, setFetchError] = useState(null);

  const [qaTab, setQaTab] = useState('ORDERS');
  const [planView, setPlanView] = useState('NONE'); // 'NONE' | 'BY_DEPT' | 'BY_DIET'

  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterSession, setFilterSession] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterDate, setFilterDate] = useState(todayIso);
  const [bomRequisition, setBomRequisition] = useState(null);
  const [loadingBomReq, setLoadingBomReq] = useState(false);

  const fetchBomRequisition = useCallback(async () => {
    if (!filterDate) return;
    setLoadingBomReq(true);
    try {
      const { data, error } = await supabase.rpc('calculate_material_requisition', {
        p_order_date: filterDate,
        p_meal_session: filterSession || 'ALL',
      });
      if (error) throw error;
      setBomRequisition(data || null);
    } catch (err) {
      toast.error('Lỗi tính dự trù nguyên liệu: ' + (err?.message || 'Không xác định'));
    } finally {
      setLoadingBomReq(false);
    }
  }, [filterDate, filterSession]);

  useEffect(() => {
    if (qaTab === 'BOM_REQUISITION') {
      fetchBomRequisition();
    }
  }, [qaTab, fetchBomRequisition]);

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [deliveryOrder, setDeliveryOrder] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [swapDietMeal, setSwapDietMeal] = useState(null);
  const [swapDietCode, setSwapDietCode] = useState('');
  const [swapRoomBed, setSwapRoomBed] = useState('');
  const [swapNote, setSwapNote] = useState('');
  const [swapSaving, setSwapSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const [modalMode, setModalMode] = useState('SINGLE');
  const [charityForm, setCharityForm] = useState(() => ({
    order_date: todayIso(),
    meal_session: 'SESSION_03',
    sponsor_name: '',
    dept: DEPARTMENT_ORDER[0],
    hospital_diet_code: 'BT01-11',
    quantity: 1,
    unit_price: 0,
    notes: '',
  }));
  const [charitySaving, setCharitySaving] = useState(false);

  const [modalPdfFiles, setModalPdfFiles] = useState([]);
  const [modalPdfBusy, setModalPdfBusy] = useState(false);
  const [lastPdfBatch, setLastPdfBatch] = useState(null);
  const [deletingPdfBatch, setDeletingPdfBatch] = useState(false);
  const [pdfImportHistory, setPdfImportHistory] = useState(() => {
    try {
      const raw = window.localStorage.getItem('hnm_pdf_import_history_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('hnm_pdf_import_history_v1', JSON.stringify(pdfImportHistory));
    } catch {
      // ignore storage quota errors
    }
  }, [pdfImportHistory]);

  const [nutritionRawText, setNutritionRawText] = useState('');
  const [parsedNutritionRows, setParsedNutritionRows] = useState([]);
  const [nutritionSaving, setNutritionSaving] = useState(false);
  const [telegramPreviewText, setTelegramPreviewText] = useState('');
  const [lastNutritionSnapshot, setLastNutritionSnapshot] = useState(null);
  const [restoringSnapshot, setRestoringSnapshot] = useState(false);
  const [editingNutritionIndex, setEditingNutritionIndex] = useState(null);
  const [parseTimestampLabel, setParseTimestampLabel] = useState('');
  const [showAddMissingPatient, setShowAddMissingPatient] = useState(false);
  const [extraPatientName, setExtraPatientName] = useState('');
  const [extraPatientDietCode, setExtraPatientDietCode] = useState('GO01');
  const [extraPatientSession, setExtraPatientSession] = useState('SESSION_05');
  const [extraPatientQty, setExtraPatientQty] = useState(-1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [activeQaDept, setActiveQaDept] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const topScrollRef = useRef(null);
  const tableScrollRef = useRef(null);
  const syncingScrollRef = useRef(false);
  const [tableScrollWidth, setTableScrollWidth] = useState(1200);

  const handleTopScroll = () => {
    if (syncingScrollRef.current) return;
    syncingScrollRef.current = true;
    if (tableScrollRef.current && topScrollRef.current) {
      tableScrollRef.current.scrollLeft = topScrollRef.current.scrollLeft;
    }
    requestAnimationFrame(() => {
      syncingScrollRef.current = false;
    });
  };

  const handleTableScroll = () => {
    if (syncingScrollRef.current) return;
    syncingScrollRef.current = true;
    if (topScrollRef.current && tableScrollRef.current) {
      topScrollRef.current.scrollLeft = tableScrollRef.current.scrollLeft;
    }
    requestAnimationFrame(() => {
      syncingScrollRef.current = false;
    });
  };

  const fetchProductionBatchesReadOnly = useCallback(async (targetDate) => {
    try {
      const { data, error } = await supabase
        .from('production_batches')
        .select('*');
      if (error) {
        console.warn('Không đọc được production_batches (chế độ cảnh báo mềm):', error.message);
        setProductionBatches([]);
        return;
      }
      const list = Array.isArray(data) ? data : [];
      if (!targetDate) {
        setProductionBatches(list);
        return;
      }
      const byDate = list.filter((b) => {
        const dVal = getBatchDateValue(b);
        return !dVal || dVal === targetDate;
      });
      setProductionBatches(byDate.length > 0 ? byDate : list);
    } catch (err) {
      console.warn('Lỗi đọc chỉ đọc production_batches:', err);
      setProductionBatches([]);
    }
  }, []);

  const fetchQcAdjustments = useCallback(async (targetDate) => {
    try {
      let query = supabase.from('hnm_meal_adjustments').select('*');
      if (targetDate) query = query.eq('adjustment_date', targetDate);
      const { data, error } = await query;
      if (error) throw error;
      setQcAdjustments(data || []);

      let slipQuery = supabase
        .from('hnm_handover_slips')
        .select('*')
        .order('created_at', { ascending: false });
      if (targetDate) slipQuery = slipQuery.eq('handover_date', targetDate);
      const { data: slipData, error: slipErr } = await slipQuery;
      if (!slipErr) {
        const slips = slipData || [];
        setHandoverSlips(slips);
        setRecentHandoverAlerts(slips);
      }

      await fetchProductionBatchesReadOnly(targetDate);
    } catch (err) {
      console.error('Lỗi tải biến động QC / biên bản giao nhận:', err);
    }
  }, [fetchProductionBatchesReadOnly]);

  const fetchMeals = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    setSelectedIds([]);
    try {
      const { data, error } = await supabase
        .from('hnm_therapeutic_orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setMeals((data || []).map(normalizeTherapeuticOrder));
      await fetchQcAdjustments(filterDate);
    } catch (error) {
      setFetchError(error.message);
    } finally {
      setLoading(false);
    }
  }, [fetchQcAdjustments, filterDate]);

  useEffect(() => {
    fetchMeals();
    const unsubscribe = subscribeWithRetry(
      () =>
        supabase
          .channel('clinical-meals-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchMeals)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'hnm_handover_slips' },
            (payload) => {
              const rec = payload?.new;
              if (rec && (!filterDate || rec.handover_date === filterDate)) {
                const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === rec.meal_session);
                const sessName = sessObj?.label || rec.meal_session || 'Khung giờ';
                const cleanRecBy = String(rec.received_by || '').replace(/(\s*\[Đã ký điện tử\]){2,}/gi, ' [Đã ký điện tử]');
                toast.success(
                  `Tổ giao nhận đã bàn giao thành công: ${rec.department_name} (${sessName}) · ${rec.total_delivered || rec.total_reported || 0} suất · Nhận: ${cleanRecBy || 'Khoa LS'}`,
                  { duration: 7000 }
                );
              }
              fetchMeals();
            }
          ),
      { label: 'Y lệnh & Giao nhận realtime', onReconnect: fetchMeals }
    );
    return () => unsubscribe();
  }, [fetchMeals, filterDate]);

  const sendTelegramRawMessage = async (customText) => {
    await sendTelegramMessage(customText);
  };

  const sendTelegramOrderAlert = async ({ orderDate, ...rest }) => {
    await sendTelegramRawMessage(
      buildDefaultTelegramSummary({
        ...rest,
        orderDateStr: formatDate(orderDate),
      })
    );
  };

  const dateMeals = useMemo(
    () => meals.filter((m) => !filterDate || m.order_date === filterDate),
    [meals, filterDate]
  );

  const sessionMeals = useMemo(
    () =>
      dateMeals.filter(
        (m) => filterSession === 'ALL' || m.meal_session === filterSession
      ),
    [dateMeals, filterSession]
  );

  const deliveredCount = useMemo(
    () => sessionMeals.filter((m) => m.status === 'DELIVERED').length,
    [sessionMeals]
  );

  const undeliveredCount = useMemo(
    () => sessionMeals.filter((m) => m.status !== 'DELIVERED').length,
    [sessionMeals]
  );

  const deliverySummaryStats = useMemo(() => {
    const activeOrders = sessionMeals.filter(
      (m) => !['CANCELLED'].includes(m.status) && Number(m.quantity || 0) > 0
    );
    const totalMeals = activeOrders.reduce((s, m) => s + (Number(m.quantity) || 0), 0);
    const deliveredMeals = activeOrders
      .filter((m) => m.status === 'DELIVERED')
      .reduce((s, m) => s + (Number(m.quantity) || 0), 0);
    const pendingMeals = Math.max(0, totalMeals - deliveredMeals);

    const deptStatusMap = {};
    activeOrders.forEach((m) => {
      const dKey = m.dept || 'Khoa lâm sàng';
      if (!deptStatusMap[dKey]) deptStatusMap[dKey] = { totalQty: 0, deliveredQty: 0 };
      const q = Number(m.quantity) || 0;
      deptStatusMap[dKey].totalQty += q;
      if (m.status === 'DELIVERED') deptStatusMap[dKey].deliveredQty += q;
    });

    const deptEntries = Object.values(deptStatusMap);
    const totalWards = deptEntries.length;
    const pendingWards = deptEntries.filter((d) => d.deliveredQty < d.totalQty).length;

    return {
      totalMeals,
      deliveredMeals,
      pendingMeals,
      totalWards,
      pendingWards,
      rowCount: sessionMeals.length,
    };
  }, [sessionMeals]);

  const filteredMeals = useMemo(() => {
    const rank = (index) => (index === -1 ? Number.MAX_SAFE_INTEGER : index);
    const keyword = searchTerm.trim().toLowerCase();

    const filtered = meals.filter((m) => {
      const matchSearch =
        !keyword ||
        m.patient_name?.toLowerCase().includes(keyword) ||
        m.patient_pid?.toLowerCase().includes(keyword) ||
        m.bed?.toLowerCase().includes(keyword) ||
        m.hospital_diet_code?.toLowerCase().includes(keyword);
      const matchDept = filterDept === 'ALL' || m.dept === filterDept;
      const matchSession = filterSession === 'ALL' || m.meal_session === filterSession;
      const matchDate = !filterDate || m.order_date === filterDate;
      const matchStatus =
        filterStatus === 'ALL' ||
        (filterStatus === 'DELIVERED' && m.status === 'DELIVERED') ||
        (filterStatus === 'UNDELIVERED' && m.status !== 'DELIVERED');

      return matchSearch && matchDept && matchSession && matchDate && matchStatus;
    });

    return [...filtered].sort(
      (a, b) => rank(DEPARTMENT_ORDER.indexOf(a.dept)) - rank(DEPARTMENT_ORDER.indexOf(b.dept))
    );
  }, [meals, searchTerm, filterDept, filterSession, filterDate, filterStatus]);

  useEffect(() => {
    const el = tableScrollRef.current;
    if (el) {
      setTableScrollWidth(el.scrollWidth || 1200);
    }
  }, [filteredMeals.length, loading, qaTab]);

  const deptAuditInfo = useMemo(() => {
    const currentQtyMap = {};
    meals.forEach((m) => {
      const matchDate = !filterDate || m.order_date === filterDate;
      const matchSession = filterSession === 'ALL' || m.meal_session === filterSession;
      if (!matchDate || !matchSession) return;
      const deptKey = m.dept || '';
      if (!deptKey) return;
      currentQtyMap[deptKey] = (currentQtyMap[deptKey] || 0) + (Number(m.quantity) || 0);
    });

    const decreaseStepsMap = {};
    let totalDecreaseSum = 0;

    (qcAdjustments || []).forEach((adj) => {
      const matchDate = !filterDate || adj.adjustment_date === filterDate;
      if (!matchDate) return;
      const q = Number(adj.quantity) || 0;
      if (q >= 0) return;

      if (filterSession !== 'ALL') {
        const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === filterSession);
        const mealTypeStr = String(adj.meal_type || '');
        if (sessObj && mealTypeStr && !mealTypeStr.includes(sessObj.label) && !mealTypeStr.includes(filterSession)) {
          return;
        }
      }

      const deptKey = adj.department_name || '';
      if (!deptKey) return;
      const absDrop = Math.abs(q);
      if (!decreaseStepsMap[deptKey]) decreaseStepsMap[deptKey] = [];
      decreaseStepsMap[deptKey].push(absDrop);
      totalDecreaseSum += absDrop;
    });

    const patientChangesMap = {};
    (qcAdjustments || []).forEach((adj) => {
      const matchDate = !filterDate || adj.adjustment_date === filterDate;
      if (!matchDate) return;
      const q = Number(adj.quantity) || 0;
      if (q === 0) return;

      if (filterSession !== 'ALL') {
        const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === filterSession);
        const mealTypeStr = String(adj.meal_type || '');
        if (sessObj && mealTypeStr && !mealTypeStr.includes(sessObj.label) && !mealTypeStr.includes(filterSession)) {
          return;
        }
      }

      const deptKey = adj.department_name || '';
      if (!deptKey) return;
      const reasonStr = String(adj.reason || '');
      const bnMatch = /BN:\s*([^·]+)/i.exec(reasonStr);
      const patientLabel = bnMatch ? bnMatch[1].trim() : (adj.meal_type || 'Bệnh nhân');
      const codeMatch = /Mã:\s*([^·]+)/i.exec(reasonStr);
      const dietCodeLabel = codeMatch ? codeMatch[1].trim() : '';

      if (!patientChangesMap[deptKey]) patientChangesMap[deptKey] = [];
      patientChangesMap[deptKey].push({
        patientName: patientLabel,
        dietCode: dietCodeLabel,
        mealType: adj.meal_type || '',
        delta: q,
        rawReason: reasonStr,
      });
    });

    const result = {};
    DEPARTMENT_ORDER.forEach((deptKey) => {
      const curr = currentQtyMap[deptKey] || 0;
      const steps = decreaseStepsMap[deptKey] || [];
      const changes = patientChangesMap[deptKey] || [];
      if (steps.length > 0) {
        const droppedTotal = steps.reduce((acc, n) => acc + n, 0);
        const initialBeforeDrops = curr + droppedTotal;
        result[deptKey] = {
          count: curr,
          hasReduction: true,
          formula: `${initialBeforeDrops}-${steps.join('-')}`,
          patientChanges: changes,
        };
      } else {
        result[deptKey] = {
          count: curr,
          hasReduction: false,
          formula: `${curr}`,
          patientChanges: changes,
        };
      }
    });

    return {
      byDept: result,
      hasAnyReduction: totalDecreaseSum > 0,
      totalDecreaseSum,
    };
  }, [meals, qcAdjustments, filterDate, filterSession]);

  const remainingTableMeals = useMemo(
    () => sessionMeals.reduce((sum, m) => sum + (Number(m.quantity) || 0), 0),
    [sessionMeals]
  );

  const qcDeltaQty = useMemo(
    () =>
      qcAdjustments
        .filter((a) => !filterDate || a.adjustment_date === filterDate)
        .reduce((sum, a) => sum + (Number(a.quantity) || 0), 0),
    [qcAdjustments, filterDate]
  );

  const reconciliationAudit = useMemo(
    () =>
      buildReconciliationAudit({
        orders: meals,
        adjustments: qcAdjustments,
        orderDate: filterDate,
      }),
    [meals, qcAdjustments, filterDate]
  );

  const sessionMealTotals = useMemo(() => {
    const map = {};
    CLINICAL_MEAL_SESSIONS.forEach((s) => {
      map[s.sessionCode] = { rows: 0, portions: 0, deliveredPortions: 0 };
    });
    dateMeals.forEach((m) => {
      if (m.status === 'CANCELLED' || Number(m.quantity || 0) <= 0) return;
      const code = m.meal_session;
      if (!map[code]) map[code] = { rows: 0, portions: 0, deliveredPortions: 0 };
      const q = Number(m.quantity) || 0;
      map[code].rows += 1;
      map[code].portions += q;
      if (m.status === 'DELIVERED') map[code].deliveredPortions += q;
    });
    return map;
  }, [dateMeals]);

  const planByDeptRows = useMemo(() => {
    const targetMeals = dateMeals.filter(
      (m) =>
        m.status !== 'CANCELLED' &&
        Number(m.quantity || 0) > 0 &&
        (filterDept === 'ALL' || m.dept === filterDept)
    );
    const deptMap = new Map();
    DEPARTMENT_ORDER.forEach((d) => {
      if (filterDept !== 'ALL' && d !== filterDept) return;
      const sessions = {};
      CLINICAL_MEAL_SESSIONS.forEach((s) => {
        sessions[s.sessionCode] = 0;
      });
      deptMap.set(d, {
        dept: d,
        sessions,
        totalPortions: 0,
        deliveredPortions: 0,
        pendingPortions: 0,
      });
    });

    targetMeals.forEach((m) => {
      const d = m.dept || 'Khoa lâm sàng';
      if (!deptMap.has(d)) {
        const sessions = {};
        CLINICAL_MEAL_SESSIONS.forEach((s) => {
          sessions[s.sessionCode] = 0;
        });
        deptMap.set(d, {
          dept: d,
          sessions,
          totalPortions: 0,
          deliveredPortions: 0,
          pendingPortions: 0,
        });
      }
      const row = deptMap.get(d);
      const q = Number(m.quantity) || 0;
      if (m.meal_session && row.sessions[m.meal_session] !== undefined) {
        row.sessions[m.meal_session] += q;
      }
      row.totalPortions += q;
      if (m.status === 'DELIVERED') row.deliveredPortions += q;
      else row.pendingPortions += q;
    });

    return Array.from(deptMap.values()).filter(
      (r) => filterDept !== 'ALL' || r.totalPortions > 0
    );
  }, [dateMeals, filterDept]);

  const planByDietRows = useMemo(() => {
    const targetMeals = dateMeals.filter(
      (m) =>
        m.status !== 'CANCELLED' &&
        Number(m.quantity || 0) > 0 &&
        (filterDept === 'ALL' || m.dept === filterDept)
    );
    const dietMap = new Map();

    targetMeals.forEach((m) => {
      const code = String(m.hospital_diet_code || m.diet_code || 'CHUA_MA').trim() || 'CHUA_MA';
      const dietMeta = parseHospitalDietCode(code);
      if (!dietMap.has(code)) {
        const sessions = {};
        CLINICAL_MEAL_SESSIONS.forEach((s) => {
          sessions[s.sessionCode] = 0;
        });
        dietMap.set(code, {
          code,
          station: dietMeta.station || 'Bếp B1',
          nutrition: m.notes || dietMeta.nutrition || '',
          sessions,
          totalPortions: 0,
        });
      }
      const row = dietMap.get(code);
      const q = Number(m.quantity) || 0;
      if (m.meal_session && row.sessions[m.meal_session] !== undefined) {
        row.sessions[m.meal_session] += q;
      }
      row.totalPortions += q;
    });

    return Array.from(dietMap.values()).sort((a, b) => b.totalPortions - a.totalPortions);
  }, [dateMeals, filterDept]);

  // Khối tổng quan chỉ đọc: ghép y lệnh với lô (production_batches), cảnh báo mềm, không chặn phát suất ăn
  const clinicalReadOnlyOverview = useMemo(() => {
    const scopeOrders = sessionMeals.filter(
      (m) => filterDept === 'ALL' || m.dept === filterDept
    );
    const activeOrders = scopeOrders.filter(
      (m) => m.status !== 'CANCELLED' && Number(m.quantity || 0) > 0
    );
    const totalPortions = activeOrders.reduce((s, m) => s + (Number(m.quantity) || 0), 0);
    const unlinkedBatchOrders = activeOrders.filter((m) => !m.production_batch_id);
    const missingDietOrders = activeOrders.filter(
      (m) => !String(m.hospital_diet_code || m.diet_code || '').trim()
    );
    const linkedBatchIds = Array.from(
      new Set(activeOrders.map((m) => m.production_batch_id).filter(Boolean))
    );

    const batchById = new Map();
    (productionBatches || []).forEach((b) => {
      const bId = b.batch_id ?? b.id;
      if (bId != null) batchById.set(String(bId), b);
    });

    const matchedBatches = linkedBatchIds
      .map((id) => batchById.get(String(id)))
      .filter(Boolean);

    const batchTargetQty = matchedBatches.reduce((sum, b) => sum + getBatchTargetQty(b), 0);
    const batchDeliveredQty = matchedBatches.reduce((sum, b) => sum + getBatchDeliveredQty(b), 0);
    const variancePortions = totalPortions - batchTargetQty;

    const alerts = [];
    if (scopeOrders.length === 0) {
      alerts.push({
        code: 'CLINICAL_ORDERS_EMPTY',
        level: 'WARN_SOFT',
        message: 'Chưa có y lệnh suất ăn bệnh lý nào trong ngày/bữa/khoa đang chọn.',
        blocksPatientMealDelivery: false,
        suggestedAction: 'Kiểm tra lại ngày ăn, khung bữa hoặc file nhập HIS; giữ nguyên luồng phục vụ.',
      });
    } else {
      if (matchedBatches.length > 0 && variancePortions !== 0) {
        alerts.push({
          code: 'CLINICAL_BATCH_TARGET_VARIANCE',
          level: 'WARN_SOFT',
          message: `Lệch giữa thực tế y lệnh (${totalPortions} suất) và cần nấu theo lô (${batchTargetQty} suất): ${variancePortions > 0 ? `+${variancePortions}` : variancePortions} suất.`,
          blocksPatientMealDelivery: false,
          suggestedAction: 'Bếp trưởng & QA đối chiếu số lượng lô chế biến; tiếp tục chia và phát suất ăn cho người bệnh bình thường.',
        });
      }
      if (missingDietOrders.length > 0) {
        alerts.push({
          code: 'CLINICAL_DIET_CODE_MISSING',
          level: 'WARN_SOFT',
          message: `Có ${missingDietOrders.length} y lệnh thiếu mã chế độ ăn (hospital_diet_code / diet_code).`,
          blocksPatientMealDelivery: false,
          suggestedAction: 'Đối chiếu Dinh dưỡng lâm sàng / Bếp trưởng; vẫn phục vụ suất ăn bình thường.',
        });
      }
      if (unlinkedBatchOrders.length > 0) {
        alerts.push({
          code: 'CLINICAL_BATCH_UNLINKED',
          level: 'INFO',
          message: `Có ${unlinkedBatchOrders.length}/${activeOrders.length} y lệnh chưa gắn mã lô chế biến (production_batch_id).`,
          blocksPatientMealDelivery: false,
          suggestedAction: 'Theo dõi gắn lô khi tổng hợp chế biến; không chặn chia hoặc giao suất ăn cho người bệnh.',
        });
      }
      if (alerts.length === 0) {
        alerts.push({
          code: 'CLINICAL_READ_OK',
          level: 'INFO',
          message: `Đang theo dõi ${activeOrders.length} y lệnh (${totalPortions} suất) · ${matchedBatches.length}/${linkedBatchIds.length} lô khớp dữ liệu.`,
          blocksPatientMealDelivery: false,
          suggestedAction: 'Đối chiếu danh sách giao nhận và tem khay trước giờ phát suất.',
        });
      }
    }

    return {
      readOnly: true,
      orderCount: scopeOrders.length,
      activeOrderCount: activeOrders.length,
      totalPortions,
      linkedBatchCount: linkedBatchIds.length,
      matchedBatchCount: matchedBatches.length,
      unlinkedBatchCount: unlinkedBatchOrders.length,
      missingDietCount: missingDietOrders.length,
      batchTargetQty,
      batchDeliveredQty,
      variancePortions,
      alerts,
    };
  }, [sessionMeals, filterDept, productionBatches]);

  const selectableFilteredMeals = useMemo(
    () => filteredMeals.filter((m) => m.status !== 'DELIVERED'),
    [filteredMeals]
  );

  const allSelectableChecked =
    selectableFilteredMeals.length > 0 &&
    selectableFilteredMeals.every((m) => selectedIds.includes(m.id));

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const ids = selectableFilteredMeals.map((m) => m.id);
      setSelectedIds(ids);
      if (deliveredCount > 0) {
        toast.info(`Đã bỏ qua ${deliveredCount} y lệnh ĐÃ GIAO để tránh lỗi khóa dữ liệu.`);
      }
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (meal) => {
    if (meal.status === 'DELIVERED') {
      toast.warning('Y lệnh đã giao đang được bảo vệ; không nên xóa gộp.');
      return;
    }
    setSelectedIds((prev) => (prev.includes(meal.id) ? prev.filter((i) => i !== meal.id) : [...prev, meal.id]));
  };

  const handleSelectUndeliveredOfDate = () => {
    const ids = dateMeals.filter((m) => m.status !== 'DELIVERED').map((m) => m.id);
    setSelectedIds(ids);
    if (ids.length === 0) {
      toast.info('Tất cả y lệnh của ngày này đã giao.');
    } else {
      toast.success(`Đã chọn ${ids.length} y lệnh chưa giao của ngày ${formatDate(filterDate)}.`);
    }
  };

  const syncAdjustmentsOnDelete = async (removedMeals, isDeletingAllForDate) => {
    if (isDeletingAllForDate && filterDate) {
      const { error: dropAllErr } = await supabase.from('hnm_meal_adjustments').delete().eq('adjustment_date', filterDate);
      if (dropAllErr) throw new Error(`Đã xóa y lệnh nhưng chưa đồng bộ được biến động suất ăn: ${dropAllErr.message}`);
      return;
    }
    const removedNames = new Set(
      removedMeals
        .filter((m) => !m.isAggregated && m.patient_name)
        .map((m) => normalizeVietnameseName(m.patient_name))
    );
    const targetDate = filterDate || removedMeals[0]?.order_date;
    if (!targetDate || removedNames.size === 0) return;

    const { data: adjList, error: adjListErr } = await supabase
      .from('hnm_meal_adjustments')
      .select('id, reason')
      .eq('adjustment_date', targetDate);
    if (adjListErr) throw new Error(`Đã xóa y lệnh nhưng chưa đồng bộ được biến động suất ăn: ${adjListErr.message}`);

    const idsToDrop = (adjList || [])
      .filter((a) => {
        const normR = normalizeVietnameseName(a.reason || '');
        return Array.from(removedNames).some((nm) => nm && normR.includes(nm));
      })
      .map((a) => a.id);

    if (idsToDrop.length > 0) {
      const { error: dropErr } = await supabase.from('hnm_meal_adjustments').delete().in('id', idsToDrop);
      if (dropErr) throw new Error(`Đã xóa y lệnh nhưng chưa đồng bộ được biến động suất ăn: ${dropErr.message}`);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    const deliveredInSelection = meals.filter((m) => selectedIds.includes(m.id) && m.status === 'DELIVERED');
    const deletableIds = selectedIds.filter((id) => !deliveredInSelection.some((d) => d.id === id));

    if (deletableIds.length === 0) {
      toast.warning('Các y lệnh đang chọn đều đã giao nên hệ thống chặn xóa.');
      return;
    }

    const isDeletingAllForDate = undeliveredCount > 0 && deletableIds.length >= undeliveredCount;
    const msg = isDeletingAllForDate
      ? `Xóa ${deletableIds.length} y lệnh chưa giao của ngày ${formatDate(filterDate)} (giữ lại ${deliveredCount} y lệnh đã giao)?`
      : `Xóa ${deletableIds.length} y lệnh đã chọn${deliveredInSelection.length > 0 ? ` (bỏ qua ${deliveredInSelection.length} y lệnh đã giao)` : ''}?`;

    if (!(await confirmAction(msg))) return;

    setIsDeleting(true);
    try {
      const removedMeals = meals.filter((m) => deletableIds.includes(m.id));
      const chunkSize = 80;
      for (let i = 0; i < deletableIds.length; i += chunkSize) {
        const chunk = deletableIds.slice(i, i + chunkSize);
        const { error } = await supabase.from('hnm_therapeutic_orders').delete().in('id', chunk);
        if (error) throw error;
      }

      await syncAdjustmentsOnDelete(removedMeals, isDeletingAllForDate && deliveredCount === 0);
      toast.success(`Đã xóa ${deletableIds.length} y lệnh.`);
      setSelectedIds([]);
      await fetchMeals();
    } catch (error) {
      toast.error(`Lỗi xóa: ${error.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDelete = async (meal) => {
    if (meal.status === 'DELIVERED') {
      toast.warning('Y lệnh này đã giao. Vui lòng kiểm tra kỹ trước khi thao tác.');
    }
    if (!(await confirmAction('Xóa y lệnh này và đồng bộ biến động liên quan ở Bếp B1 / Điều chỉnh?'))) return;
    try {
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', meal.id);
      if (error) throw error;
      await syncAdjustmentsOnDelete([meal], false);
      toast.success('Đã xóa y lệnh & đồng bộ dữ liệu.');
      setSelectedIds((prev) => prev.filter((id) => id !== meal.id));
      await fetchMeals();
    } catch (error) {
      toast.error(`Không xóa được: ${error.message}`);
    }
  };

  const handleOpenSwapDiet = (meal) => {
    setSwapDietMeal(meal);
    setSwapDietCode(meal.hospital_diet_code || '');
    setSwapRoomBed(meal.room_bed || '');
    setSwapNote(meal.notes || '');
  };

  const handleConfirmSwapDiet = async () => {
    if (!swapDietMeal?.id) return;
    const rawCode = String(swapDietCode || '').trim().toUpperCase();
    if (!rawCode) {
      toast.error('Vui lòng nhập hoặc chọn mã suất ăn mới');
      return;
    }
    setSwapSaving(true);
    try {
      const oldHospitalCode = String(swapDietMeal.hospital_diet_code || '').trim().toUpperCase();
      const matchedItem = HOSPITAL_DIET_ITEMS[rawCode];
      const dietMeta = parseHospitalDietCode(rawCode);
      const nextHospitalCode = matchedItem ? rawCode : (dietMeta.fullCode || rawCode);
      const nextDietLabel = matchedItem
        ? `${nextHospitalCode} (${dietMeta.groupName || 'Chế độ ăn'})`
        : `${rawCode} (Chuyển mã ăn)`;
      const nextPrice = matchedItem
        ? matchedItem.unitPrice
        : (Number(swapDietMeal.unit_price) || dietMeta.unitPrice || 0);
      const nextRoomBed = String(swapRoomBed || swapDietMeal.room_bed || '').trim();
      const nextNote = String(swapNote || '').trim() || dietMeta.nutrition || swapDietMeal.notes || null;

      const updatePayload = {
        hospital_diet_code: nextHospitalCode,
        diet_code: nextDietLabel,
        unit_price: nextPrice,
        room_bed: nextRoomBed,
        notes: nextNote,
      };

      const { error } = await supabase
        .from('hnm_therapeutic_orders')
        .update(updatePayload)
        .eq('id', swapDietMeal.id);
      if (error) throw error;

      const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === swapDietMeal.meal_session);
      const sessLabel = sessObj?.label || swapDietMeal.meal_session || 'Khung bữa';
      const deptName = swapDietMeal.dept || swapDietMeal.department || 'Khoa lâm sàng';
      const patientName = swapDietMeal.patient_name || 'Bệnh nhân';
      const mealQty = Math.max(1, Number(swapDietMeal.quantity) || 1);

      const adjPayload = {
        adjustment_date: swapDietMeal.order_date || filterDate || todayIso(),
        department_name: deptName,
        meal_type: `ĐỔI MÓN · ${sessLabel} [${oldHospitalCode || 'CŨ'} -> ${nextHospitalCode}]`,
        quantity: 0,
        reason: `[CHUYỂN MÃ ĂN · ${sessLabel}] BN: ${patientName} · ${oldHospitalCode || 'Món cũ'} -> ${nextHospitalCode} · SL: ${mealQty} suất${nextRoomBed ? ` · Vị trí: ${nextRoomBed}` : ''}${swapNote ? ` · Ghi chú: ${String(swapNote).trim()}` : ''}`,
      };

      const { error: adjError } = await supabase
        .from('hnm_meal_adjustments')
        .insert([adjPayload]);

      if (adjError) {
        console.warn('Đã đổi mã ăn nhưng chưa ghi được thông báo biến động:', adjError.message);
      }

      toast.success(`Đã chuyển mã ăn cho ${patientName} sang ${nextHospitalCode} & báo Bếp B1 / Giao nhận`);
      setSwapDietMeal(null);
      await fetchMeals();
    } catch (err) {
      toast.error(`Không chuyển được mã ăn: ${err?.message || 'Lỗi không xác định'}`);
    } finally {
      setSwapSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setImporting(true);
    try {
      const firstFile = files[0];
      const lowerName = firstFile.name.toLowerCase();

      let recordsToInsert = [];
      let detectedOrderDate = filterDate;
      let summaryBanner = '';
      let sourceLabel = '';
      let fileCount = 1;

      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const parsed = await parseHisMatrixExcel(firstFile, filterDate);
        recordsToInsert = parsed.records || [];
        detectedOrderDate = parsed.orderDate || filterDate;
        sourceLabel = 'Excel HIS';
      } else if (lowerName.endsWith('.zip')) {
        const parsed = await parseClinicalPdfOrZipFiles([firstFile]);
        recordsToInsert = parsed.records || [];
        detectedOrderDate = recordsToInsert[0]?.order_date || filterDate;
        sourceLabel = 'ZIP';
        fileCount = parsed.processedPdfCount || 1;
        if (parsed.skippedFiles?.length > 0) {
          toast.warning(
            `Bỏ qua ${parsed.skippedFiles.length} file PDF lỗi/rỗng: ${parsed.skippedFiles
              .map((s) => `${s.fileName} (${s.reason})`)
              .join(', ')} — cần đối chiếu bổ sung, không chặn suất ăn các khoa khác.`
          );
        }
      } else if (lowerName.endsWith('.pdf')) {
        throw new Error('File PDF lẻ vui lòng nhập qua nút "+ Thêm Y lệnh" -> tab "2. Nhập PDF phiếu thêm".');
      } else {
        throw new Error('Định dạng chưa hỗ trợ. Vui lòng chọn file .zip hoặc Excel (.xlsx/.xls/.csv).');
      }

      if (!recordsToInsert.length) {
        throw new Error('Không có dòng y lệnh hợp lệ để nhập.');
      }

      const { unique: dedupedRecords, duplicateCount } = dedupeImportedRecords(recordsToInsert);
      recordsToInsert = dedupedRecords;

      const totalMeals = recordsToInsert.reduce((sum, r) => sum + (Number(r.quantity) || 1), 0);
      summaryBanner =
        sourceLabel === 'ZIP'
          ? `Gói ZIP (${fileCount} phiếu) ngày ${formatDate(detectedOrderDate)}: ${totalMeals} suất (${recordsToInsert.length} dòng bệnh nhân)`
          : `Excel HIS ngày ${formatDate(detectedOrderDate)}: ${totalMeals} suất (${recordsToInsert.length} dòng)`;

      const chunkSize = 200;
      for (let i = 0; i < recordsToInsert.length; i += chunkSize) {
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .insert(recordsToInsert.slice(i, i + chunkSize));
        if (error) throw error;
      }

      const deptSet = new Set(recordsToInsert.map((r) => r.department || r.dept).filter(Boolean));
      setReconciliation({
        sourceLabel,
        fileCount,
        orderDate: detectedOrderDate,
        rowCount: recordsToInsert.length,
        totalMeals,
        deptCount: deptSet.size,
        importedAt: new Date().toLocaleTimeString('vi-VN'),
      });

      if (detectedOrderDate) setFilterDate(detectedOrderDate);
      if (duplicateCount > 0) {
        toast.info(`Đã tự động loại ${duplicateCount} dòng y lệnh trùng lặp.`);
      }
      toast.success(`Nhập thành công ${summaryBanner}`);
      await fetchMeals();
    } catch (err) {
      toast.error('Lỗi import: ' + err.message);
    } finally {
      setImporting(false);
      e.target.value = null;
    }
  };

  const handleExportXLSX = () => {
    if (!filteredMeals || filteredMeals.length === 0) {
      toast.warning('Không có dữ liệu y lệnh để xuất file Excel.');
      return;
    }
    exportClinicalMealsXLSX({
      filteredMeals,
      statusMap: STATUS,
      filterDate,
      filterDept,
      filterSession,
      filterStatus,
      formatDate,
      todayIso,
    });
    toast.success('Đã xuất file Excel (.xlsx) chuẩn Hoàng Nhật Minh!');
  };

  const groupedSummary = useMemo(() => {
    const map = {};
    let totalQty = 0;
    let totalPrice = 0;
    let cancelledQty = 0;

    filteredMeals.forEach((m) => {
      const qty = Number(m.quantity) || 0;
      if (qty <= 0 || m.status === 'CANCELLED') {
        cancelledQty += Math.max(1, Number(m.original_quantity || qty || 1));
        return;
      }
      const code = m.hospital_diet_code || m.formula || 'BT01-11';
      const dietMeta = parseHospitalDietCode(code);
      const nutrition = m.notes || dietMeta.nutrition || '';
      const key = `${code}__${nutrition}`;
      const price = Number(m.unit_price) || dietMeta.unitPrice || 0;

      if (!map[key]) {
        map[key] = { code, nutrition, station: dietMeta.station, qty: 0, price, total: 0 };
      }
      map[key].qty += qty;
      map[key].total += qty * price;
      totalQty += qty;
      totalPrice += qty * price;
    });

    return { rows: Object.values(map), totalQty, totalPrice, cancelledQty };
  }, [filteredMeals]);

  const resolveCanonicalDeptName = (rawText, currentFilterDept) => {
    const textNorm = normalizeVietnameseName(rawText || '');
    const aliasMap = [
      { re: /\brhm\b|\blien\s*khoa\s*mat\b/i, target: 'Liên khoa Mắt - RHM (CSNB)' },
      { re: /\bthan\s*kinh\b/i, target: 'Khoa Thần kinh (CSNB)' },
      { re: /\btim\s*mach\b/i, target: 'Khoa Tim mạch (CSNB)' },
      { re: /\btieu\s*hoa\b/i, target: 'Khoa Tiêu hóa (CSNB)' },
      { re: /\bho\s*hap\b/i, target: 'Khoa Hô hấp (CSNB)' },
      { re: /\bnoi\s*tiet\b/i, target: 'Khoa Nội tiết (CSNB)' },
      { re: /\bthan\s*tiet\s*nieu\b|\bloc\s*mau\b/i, target: 'Khoa Thận - Tiết niệu (CSNB)' },
      { re: /\bchan\s*thuong\b|\bchinh\s*hinh\b/i, target: 'Khoa Chấn thương chỉnh hình (CSNB)' },
      { re: /\bngoai\s*tong\s*hop\b/i, target: 'Khoa Ngoại tổng hợp (CSNB)' },
      { re: /\bhstc\b|\bhscc\b|\bhoi\s*suc\b|\bchong\s*doc\b|\bicu\b/i, target: 'Khoa Hồi sức – Cấp cứu – Chống độc (CSNB)' },
      { re: /\btruyen\s*nhiem\b/i, target: 'Khoa Truyền nhiễm (CSNB)' },
      { re: /\bnhi\b/i, target: 'Khoa Nhi (CSNB)' },
      { re: /\bsan\b/i, target: 'Khoa Sản (CSNB)' },
      { re: /\btai\s*mui\s*hong\b|\btmh\b/i, target: 'Khoa Tai Mũi Họng (CSNB)' },
      { re: /\bphu\s*khoa\b/i, target: 'Khoa Phụ khoa (CSNB)' },
      { re: /\bda\s*lieu\b/i, target: 'Khoa Da liễu (CSNB)' },
      { re: /\bung\s*buou\b/i, target: 'Khoa Ung bướu (CSNB)' },
      { re: /\bhuyet\s*hoc\b/i, target: 'Khoa Huyết học (CSNB)' },
      { re: /\blao\b/i, target: 'Khoa Lao (CSNB)' },
      { re: /\by\s*hoc\s*co\s*truyen\b|\byhct\b/i, target: 'Khoa Y học cổ truyền (CSNB)' },
      { re: /\bphuc\s*hoi\s*chuc\s*nang\b|\bphcn\b/i, target: 'Khoa Phục hồi chức năng (CSNB)' },
      { re: /\bcap\s*cuu\b/i, target: 'Khoa Cấp cứu (CSNB)' },
    ];

    for (const item of aliasMap) {
      if (item.re.test(textNorm) && DEPARTMENT_ORDER.includes(item.target)) {
        return item.target;
      }
    }

    const matchedFromHelper = matchHospitalDepartment(rawText || '', '');
    if (matchedFromHelper && DEPARTMENT_ORDER.includes(matchedFromHelper)) {
      return matchedFromHelper;
    }

    if (currentFilterDept && currentFilterDept !== 'ALL' && DEPARTMENT_ORDER.includes(currentFilterDept)) {
      return currentFilterDept;
    }

    return matchedFromHelper || currentFilterDept || 'Khoa lâm sàng';
  };

  const extractMultiSessionsFromText = (rawText) => {
    const text = String(rawText || '').trim();
    if (!text) return [];
    const headerPart = text.split(':')[0] || text;
    const normHeader = normalizeVietnameseName(headerPart);
    const normFull = normalizeVietnameseName(text);

    const matched = [];
    const pushSession = (code) => {
      if (!code || matched.includes(code)) return;
      const exists = CLINICAL_MEAL_SESSIONS.some((s) => s.sessionCode === code);
      if (exists) matched.push(code);
    };

    if (/\bca\s*ngay\b|\btat\s*ca\s*cac\s*bua\b|\btoan\s*bo\b/i.test(normHeader)) {
      CLINICAL_MEAL_SESSIONS.forEach((s) => pushSession(s.sessionCode));
      return matched;
    }

    const tokenMatchers = [
      { code: 'SESSION_01', re: /\bsang\s*(chinh)?\b|\b0?6\s*h\b/i },
      { code: 'SESSION_02', re: /\bphu\s*sang\b|\b0?9\s*h\b/i },
      { code: 'SESSION_03', re: /\btrua\s*(chinh)?\b|\b11\s*h\b|\b12\s*h\b/i },
      { code: 'SESSION_04', re: /\bphu\s*chieu\b|\b15\s*h\b/i },
      { code: 'SESSION_05', re: /\bchieu\s*(chinh)?\b|\btoi\s*(chinh)?\b|\b17\s*h\b|\b18\s*h\b/i },
      { code: 'SESSION_06', re: /\bphu\s*toi\b|\b21\s*h\b/i },
    ];

    const hits = [];
    for (const tm of tokenMatchers) {
      const m1 = tm.re.exec(normHeader);
      const m2 = m1 || tm.re.exec(normFull);
      if (m2) {
        hits.push({ code: tm.code, index: m2.index });
      }
    }

    hits.sort((a, b) => a.index - b.index);
    for (const h of hits) {
      pushSession(h.code);
    }
    return matched;
  };

  const matchOrderForPatientSession = ({
    patientName,
    dietCode,
    sessionCode,
    deptName,
    orderDate,
  }) => {
    const targetNormName = normalizeVietnameseName(patientName);
    const targetCode = String(dietCode || '').trim().toUpperCase();
    const targetNormDept = normalizeVietnameseName(deptName || '');

    const allOrders = (meals || []).filter((m) => m && !m.isAggregated);
    const sameDate = orderDate
      ? allOrders.filter((m) => !m.order_date || m.order_date === orderDate)
      : allOrders;

    const nameMatches = (pool) =>
      pool.filter((m) => {
        const mName = normalizeVietnameseName(m.patient_name || '');
        return (
          targetNormName &&
          (mName === targetNormName ||
            mName.includes(targetNormName) ||
            targetNormName.includes(mName))
        );
      });

    const pickBestByCode = (pool) => {
      if (!pool || pool.length === 0) return null;
      if (targetCode) {
        const exactCode = pool.find((m) => {
          const hCode = String(m.hospital_diet_code || '').toUpperCase();
          const dCode = String(m.diet_code || '').toUpperCase();
          return (
            hCode === targetCode ||
            hCode.startsWith(`${targetCode}-`) ||
            dCode.includes(targetCode)
          );
        });
        if (exactCode) return exactCode;
      }
      return pool[0];
    };

    const tier1 = nameMatches(
      sameDate.filter((m) => {
        if (sessionCode && m.meal_session !== sessionCode) return false;
        if (targetNormDept && targetNormDept !== 'all' && m.dept) {
          const mDeptNorm = normalizeVietnameseName(m.dept);
          if (mDeptNorm !== targetNormDept && !mDeptNorm.includes(targetNormDept) && !targetNormDept.includes(mDeptNorm)) {
            return false;
          }
        }
        return true;
      })
    );
    if (tier1.length > 0) return pickBestByCode(tier1);

    const tier2 = nameMatches(
      sameDate.filter((m) => !sessionCode || m.meal_session === sessionCode)
    );
    if (tier2.length > 0) return pickBestByCode(tier2);

    const tier3 = nameMatches(
      allOrders.filter((m) => !sessionCode || m.meal_session === sessionCode)
    );
    if (tier3.length > 0) return pickBestByCode(tier3);

    return null;
  };

  const buildMultiSessionTelegramText = ({
    rows,
    rawText,
    orderDate,
    sessionCodes,
    resolvedDept,
  }) => {
    const list = Array.isArray(rows) ? rows : [];
    const netChange = list.reduce((acc, r) => acc + (Number(r.quantity) || 0), 0);
    const derivedSessions = Array.from(
      new Set([
        ...(sessionCodes || []),
        ...list.map((r) => r._meta?.sessionCode).filter(Boolean),
      ])
    );
    const sessionLabels = derivedSessions.map(
      (code) => CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === code)?.label || code
    );
    const sessionsDisplay = sessionLabels.length > 0 ? sessionLabels.join(' + ') : 'Khung bữa';
    const deptDisplay =
      list[0]?._meta?.dept && DEPARTMENT_ORDER.includes(list[0]._meta.dept)
        ? list[0]._meta.dept
        : resolvedDept || 'Khoa lâm sàng';

    const linesDetail = list.map((r, idx) => {
      const m = r._meta || {};
      const signed = Number(r.quantity ?? m.signedQty ?? 0);
      const signStr = signed > 0 ? `+${signed}` : `${signed}`;
      const sShort =
        CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === m.sessionCode)?.label ||
        m.sessionLabel ||
        '';
      const matchDetail = m.matchedOrderId
        ? m.statusNote || `Khớp lệnh · Trùng tên BN · ${m.dietCode || ''} · ${sShort}`
        : m.statusNote || 'Lỗi không có danh sách';
      return `${idx + 1}. *${m.patientName || 'BN'}* · \`${m.dietCode || ''}\` · *${signStr} suất* (${sShort}) — [${matchDetail}]`;
    });

    return [
      `*BIẾN ĐỘNG / BỔ SUNG SUẤT ĂN (TIN NHẮN DINH DƯỠNG)*`,
      `🏥 *Khoa:* ${deptDisplay}`,
      `📅 *Ngày ăn:* ${formatDate(orderDate)} · *Khung:* ${sessionsDisplay}`,
      `🔢 *Tổng mục bóc tách:* *${list.length} mục* · *Biến động ròng:* *${netChange > 0 ? `+${netChange}` : netChange} suất*`,
      `📝 *Nội dung gốc:* ${String(rawText || '').trim()}`,
      `📋 *Chi tiết đối khớp:*`,
      ...linesDetail,
    ].join('\n');
  };

  const handleParseNutritionMessage = () => {
    const detectedSessions = extractMultiSessionsFromText(nutritionRawText);
    const activeSessions =
      detectedSessions.length > 0
        ? detectedSessions
        : [filterSession && filterSession !== 'ALL' ? filterSession : 'SESSION_05'];

    const ordDate = filterDate || todayIso();
    const resolvedDept = resolveCanonicalDeptName(nutritionRawText, filterDept);

    const res = parseNutritionMessageRows({
      rawText: nutritionRawText,
      dateMeals,
      orderDate: ordDate,
      orderDateFormatted: formatDate(ordDate),
      filterDept: resolvedDept,
      filterSession: activeSessions[0],
      defaultSessionCode: activeSessions[0],
    });

    if (res.error) {
      if (res.error.includes('dán tin nhắn')) toast.warning(res.error);
      else toast.error(res.error);
      return;
    }

    const baseRows = Array.isArray(res.rows) ? res.rows : [];
    const expandedRows = [];
    const seenKeys = new Set();
    let canonicalDeptFinal = resolvedDept;

    for (const baseRow of baseRows) {
      const baseMeta = baseRow._meta || {};
      const patientName = String(baseMeta.patientName || '').trim();
      const dietCode = String(baseMeta.dietCode || '').trim().toUpperCase();
      const signedQty = Number(baseMeta.signedQty ?? baseRow.quantity ?? -1);
      const absQty = Math.abs(signedQty) || 1;
      const actionType = signedQty >= 0 ? 'INCREASE' : 'DECREASE';

      const rowSessions =
        baseRows.length > 1 && baseMeta.sessionCode
          ? [baseMeta.sessionCode]
          : activeSessions;

      for (const sessCode of rowSessions) {
        const dedupeKey = [
          ordDate,
          normalizeVietnameseName(patientName),
          sessCode,
          dietCode,
          signedQty,
        ].join('__');

        if (seenKeys.has(dedupeKey)) {
          continue;
        }
        seenKeys.add(dedupeKey);

        const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessCode);
        const sessLabel = sessObj?.label || sessCode;
        const matched = matchOrderForPatientSession({
          patientName,
          dietCode,
          sessionCode: sessCode,
          deptName: resolvedDept,
          orderDate: ordDate,
        });

        const isMatched = Boolean(matched?.id);
        const itemDept = matched?.dept || resolvedDept;
        if (matched?.dept && (!canonicalDeptFinal || canonicalDeptFinal === 'Khoa lâm sàng')) {
          canonicalDeptFinal = matched.dept;
        }

        const matchedDietCode = String(matched?.hospital_diet_code || '').trim();
        const matchedPid = String(matched?.patient_pid || '').trim();
        const matchedBed = String(matched?.room_bed || matched?.bed || '').trim();
        const matchedParts = [];
        if (isMatched) {
          matchedParts.push('tên BN');
          if (dietCode && matchedDietCode.toUpperCase().includes(dietCode.toUpperCase())) {
            matchedParts.push(`mã CĐ ${matchedDietCode}`);
          } else if (matchedDietCode) {
            matchedParts.push(matchedDietCode);
          }
          matchedParts.push(sessObj?.hourCode ? `khung ${sessObj.hourCode}h` : sessLabel);
          if (matchedPid && !matchedPid.startsWith('TH-')) {
            matchedParts.push(`Mã ĐT ${matchedPid}`);
          }
        }

        expandedRows.push({
          ...baseRow,
          adjustment_date: ordDate,
          department_name: itemDept,
          meal_type: `${sessLabel}${dietCode ? ` [${dietCode}]` : ''}`,
          quantity: signedQty,
          reason: `[TIN NHẮN DD · ${sessLabel}] BN: ${patientName} · Mã: ${dietCode} · SL: ${signedQty > 0 ? `+${signedQty}` : signedQty}`,
          _meta: {
            ...baseMeta,
            dept: itemDept,
            actionType,
            dietCode,
            sessionCode: sessCode,
            sessionLabel: sessLabel,
            patientName,
            qty: absQty,
            signedQty,
            orderDate: ordDate,
            matchedOrderId: isMatched ? matched.id : null,
            matchedOrderCurrentQty: isMatched ? Number(matched.quantity) || 0 : 0,
            matchedOrderNotes: isMatched ? matched.notes || '' : '',
            matchedOrderPid: matchedPid,
            matchedOrderBed: matchedBed,
            matchedOrderDietCode: matchedDietCode,
            matchSummary: isMatched ? `Trùng ${matchedParts.join(' · ')}` : '',
            statusNote: isMatched
              ? `Khớp lệnh · Trùng ${matchedParts.join(' · ')}`
              : `Lỗi không có danh sách (${sessObj?.hourCode ? `${sessObj.hourCode}h` : sessLabel})`,
          },
        });
      }
    }

    const finalRows = expandedRows.length > 0 ? expandedRows : baseRows;
    const netChange = finalRows.reduce((acc, r) => acc + (Number(r.quantity) || 0), 0);

    setParseTimestampLabel(
      new Date().toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    );
    setShowAddMissingPatient(false);
    setParsedNutritionRows(finalRows);
    setEditingNutritionIndex(null);
    setTelegramPreviewText(
      buildMultiSessionTelegramText({
        rows: finalRows,
        rawText: nutritionRawText,
        orderDate: ordDate,
        sessionCodes: activeSessions,
        resolvedDept: canonicalDeptFinal,
      })
    );
    toast.success(
      `Đã bóc tách ${finalRows.length} mục (${activeSessions.length} khung bữa · biến động ${netChange > 0 ? `+${netChange}` : netChange} suất).`
    );
  };

  const handleConfirmNutritionInsert = async () => {
    if (!parsedNutritionRows.length) return;
    setNutritionSaving(true);
    try {
      const orderBackups = [];
      const newOrdersToInsert = [];
      const nowStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

      for (const row of parsedNutritionRows) {
        const m = row._meta || {};
        if (m.matchedOrderId) {
          const prevQty = Number(m.matchedOrderCurrentQty) || 0;
          const deltaVal = Number(m.signedQty ?? row.quantity ?? 0);
          const nextQty = Math.max(0, prevQty + deltaVal);
          const updatedNotes = `[DD ${nowStr}: ${deltaVal > 0 ? `+${deltaVal}` : deltaVal} suất] ${m.matchedOrderNotes || ''}`.trim();

          const { data: fullRowData } = await supabase
            .from('hnm_therapeutic_orders')
            .select('*')
            .eq('id', m.matchedOrderId)
            .single();

          const hasBatchLink = Boolean(fullRowData?.production_batch_id);
          const shouldZeroOrder = nextQty <= 0;
          const wasDeleted = shouldZeroOrder && !hasBatchLink;
          orderBackups.push({
            id: m.matchedOrderId,
            quantity: prevQty,
            notes: m.matchedOrderNotes || '',
            status: fullRowData?.status || 'Pending',
            fullRow: fullRowData || null,
            wasDeleted,
          });

          if (wasDeleted) {
            const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', m.matchedOrderId);
            if (error) throw error;
          } else if (shouldZeroOrder && hasBatchLink) {
            const { error } = await supabase
              .from('hnm_therapeutic_orders')
              .update({ quantity: 0, notes: updatedNotes })
              .eq('id', m.matchedOrderId);
            if (error) throw error;
          } else {
            const { error } = await supabase
              .from('hnm_therapeutic_orders')
              .update({ quantity: nextQty, notes: updatedNotes })
              .eq('id', m.matchedOrderId);
            if (error) throw error;
          }
        } else if (m.actionType === 'INCREASE' && Number(m.qty) > 0) {
          const dietMeta = parseHospitalDietCode(m.dietCode);
          newOrdersToInsert.push({
            patient_pid: `DD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
            patient_name: m.patientName,
            department: m.dept,
            room_bed: 'Bổ sung Dinh Dưỡng',
            hospital_diet_code: dietMeta.fullCode || m.dietCode,
            diet_code: `${dietMeta.fullCode || m.dietCode} (${dietMeta.groupName})`,
            quantity: Number(m.qty) || 1,
            unit_price: dietMeta.unitPrice || 30700,
            notes: `[BỔ SUNG DD ${nowStr}] ${dietMeta.nutrition || ''}`.trim(),
            ticket_number: `DD-${Date.now().toString().slice(-6)}`,
            meal_session: m.sessionCode || 'SESSION_05',
            order_date: m.orderDate || filterDate,
            status: 'Pending',
          });
        }
      }

      let insertedOrderIds = [];
      if (newOrdersToInsert.length > 0) {
        const { data: insOrders, error } = await supabase
          .from('hnm_therapeutic_orders')
          .insert(newOrdersToInsert)
          .select('id');
        if (error) throw error;
        insertedOrderIds = (insOrders || []).map((x) => x.id).filter(Boolean);
      }

      const dbPayload = parsedNutritionRows.map(({ _meta, ...rest }) => rest);
      const { data: insAdj, error: adjErr } = await supabase
        .from('hnm_meal_adjustments')
        .insert(dbPayload)
        .select('id');
      if (adjErr) throw adjErr;

      const uniqueNames = Array.from(
        new Set(parsedNutritionRows.map((r) => r._meta?.patientName).filter(Boolean))
      );
      const netChange = parsedNutritionRows.reduce((acc, r) => acc + (Number(r.quantity) || 0), 0);

      setLastNutritionSnapshot({
        orderBackups,
        insertedOrderIds,
        adjustmentIds: (insAdj || []).map((x) => x.id).filter(Boolean),
        label: `${parsedNutritionRows.length} mục (${netChange > 0 ? `+${netChange}` : netChange} suất · ${uniqueNames.join(', ')})`,
      });

      if (telegramPreviewText?.trim()) {
        await sendTelegramRawMessage(telegramPreviewText.trim());
      }

      toast.success(`Đã cập nhật ${parsedNutritionRows.length} mục y lệnh & gửi Telegram!`);
      setParsedNutritionRows([]);
      setNutritionRawText('');
      setTelegramPreviewText('');
      await fetchMeals();
    } catch (err) {
      toast.error('Lỗi lưu biến động Dinh Dưỡng: ' + err.message);
    } finally {
      setNutritionSaving(false);
    }
  };

  const handleRestoreLastNutritionSnapshot = async () => {
    if (!lastNutritionSnapshot) return;
    setRestoringSnapshot(true);
    try {
      for (const item of lastNutritionSnapshot.orderBackups || []) {
        if (item.wasDeleted && item.fullRow) {
          const { error } = await supabase.from('hnm_therapeutic_orders').insert([item.fullRow]);
          if (error) throw error;
        } else {
          const restoreUpdate = { quantity: item.quantity, notes: item.notes };
          if (item.status) restoreUpdate.status = item.status;
          const { error } = await supabase
            .from('hnm_therapeutic_orders')
            .update(restoreUpdate)
            .eq('id', item.id);
          if (error) throw error;
        }
      }
      if (lastNutritionSnapshot.insertedOrderIds?.length > 0) {
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .delete()
          .in('id', lastNutritionSnapshot.insertedOrderIds);
        if (error) throw error;
      }
      if (lastNutritionSnapshot.adjustmentIds?.length > 0) {
        const { error } = await supabase
          .from('hnm_meal_adjustments')
          .delete()
          .in('id', lastNutritionSnapshot.adjustmentIds);
        if (error) throw error;
      }
      toast.success(`Đã phục hồi lệnh: ${lastNutritionSnapshot.label}`);
      setLastNutritionSnapshot(null);
      await fetchMeals();
    } catch (err) {
      toast.error('Lỗi phục hồi lệnh: ' + err.message);
    } finally {
      setRestoringSnapshot(false);
    }
  };

  const handleImportMultiPdfInModal = async () => {
    if (!modalPdfFiles || modalPdfFiles.length === 0) {
      toast.warning('Vui lòng chọn 1 hoặc nhiều file PDF phiếu báo thêm.');
      return;
    }
    setModalPdfBusy(true);
    try {
      const parsed = await parseClinicalPdfOrZipFiles(modalPdfFiles);
      const rawRecords = parsed.records || [];
      if (!rawRecords.length) throw new Error('Không đọc được dòng y lệnh hợp lệ từ các file PDF đã chọn.');

      const { unique: records, duplicateCount } = dedupeImportedRecords(rawRecords);
      const totalMeals = records.reduce((s, r) => s + (Number(r.quantity) || 1), 0);
      const { data: insertedRows, error } = await supabase
        .from('hnm_therapeutic_orders')
        .insert(records)
        .select('id');
      if (error) throw error;

      const first = records[0];
      const fileNamesSummary = modalPdfFiles.map((f) => f.name).join(', ');
      const fileDetails = parsed.fileDetails || modalPdfFiles.map((f) => ({
        fileName: f.name,
        department: '',
        orderDate: first?.order_date || filterDate,
        rowCount: 0,
        totalMeals: 0,
      }));
      const batchId = `${Date.now()}`;
      const importedAt = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const insertedIdList = (insertedRows || []).map((x) => x.id).filter(Boolean);

      const adjDate = first?.order_date || filterDate || todayIso();
      const adjPayloads = records.map((rec) => {
        const recQty = Math.max(1, Number(rec.quantity) || 1);
        const recDept = rec.department || rec.dept || matchHospitalDepartment('', filterDept);
        const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === rec.meal_session);
        const sessLbl = sessObj?.label || rec.meal_session || 'Khung bữa';
        const dietLbl = rec.hospital_diet_code || rec.diet_code || 'BT01';
        const bnLbl = rec.patient_name || 'Bệnh nhân PDF';
        const srcFileLbl = rec._sourceFile || fileNamesSummary;
        return {
          adjustment_date: rec.order_date || adjDate,
          department_name: recDept,
          meal_type: `${sessLbl} [${dietLbl}]`,
          quantity: recQty,
          reason: `[PHIẾU THÊM PDF · ${sessLbl}] BN: ${bnLbl} · Mã: ${dietLbl} · SL: +${recQty} · Tệp: ${srcFileLbl} · [ĐÃ ĐỒNG BỘ Y LỆNH]`,
        };
      });
      const { error: adjInsertErr } = await supabase
        .from('hnm_meal_adjustments')
        .insert(adjPayloads);
      if (adjInsertErr) {
        console.error('Lỗi ghi biến động [PHIẾU THÊM PDF]:', adjInsertErr);
        toast.warning('Đã chèn Y lệnh nhưng chưa ghi được dòng biến động Bổ sung: ' + adjInsertErr.message);
      }

      const matchedActiveBatches = matchActiveBatchesForPdfRecords(
        productionBatches,
        records,
        filterDate
      );
      const batchSoftAlert = buildPdfBatchSoftAlert(matchedActiveBatches);

      setLastPdfBatch({
        batchId,
        ids: insertedIdList,
        label: `${modalPdfFiles.length} file PDF (${records.length} dòng / +${totalMeals} suất)`,
        fileDetails,
        batchSoftAlert,
      });

      setPdfImportHistory((prev) => [
        {
          batchId,
          importedAt,
          rowCount: records.length,
          totalMeals,
          fileDetails,
          batchSoftAlert,
        },
        ...prev,
      ]);

      if (batchSoftAlert.message) {
        toast.warning(batchSoftAlert.message);
      }

      const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === first.meal_session);
      await sendTelegramOrderAlert({
        modeTitle: 'PDF PHIẾU BÁO THÊM',
        dept: first.department || matchHospitalDepartment('', filterDept),
        sessionLabel: sessionObj?.label || first.meal_session,
        orderDate: first.order_date || filterDate,
        ticketNumber: first.ticket_number || `${modalPdfFiles.length} PDF`,
        totalMeals,
        detailSummary: batchSoftAlert.message
          ? `${fileNamesSummary} (${records.length} dòng BN) · ${batchSoftAlert.message}`
          : `${fileNamesSummary} (${records.length} dòng BN)`,
      });

      if (duplicateCount > 0) {
        toast.info(`Đã tự động loại ${duplicateCount} dòng trùng trong nhóm file PDF.`);
      }
      toast.success(`Đã chèn nối tiếp ${records.length} dòng (${totalMeals} suất) từ ${modalPdfFiles.length} file PDF & báo Telegram!`);
      if (first.order_date) setFilterDate(first.order_date);
      setModalPdfFiles([]);
      await fetchMeals();
    } catch (err) {
      toast.error('Lỗi nhập PDF phiếu thêm: ' + err.message);
    } finally {
      setModalPdfBusy(false);
    }
  };

  const handleDeleteLastPdfBatch = async () => {
    if (!lastPdfBatch?.ids?.length) return;
    setDeletingPdfBatch(true);
    try {
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().in('id', lastPdfBatch.ids);
      if (error) throw error;
      toast.success(`Đã xóa lô: ${lastPdfBatch.label}`);
      if (lastPdfBatch.batchId) {
        setPdfImportHistory((prev) => prev.filter((item) => item.batchId !== lastPdfBatch.batchId));
      }
      setLastPdfBatch(null);
      await fetchMeals();
    } catch (err) {
      toast.error('Lỗi xóa lô PDF: ' + err.message);
    } finally {
      setDeletingPdfBatch(false);
    }
  };

  const handleSave = async () => {
    if (!form.patient_name || !form.bed) {
      toast.error('Nhập tên bệnh nhân và giường');
      return;
    }
    const dietMeta = parseHospitalDietCode(form.hospital_diet_code);
    const therapeuticForm = {
      patient_pid: form.patient_pid || `BN-${Date.now()}`,
      patient_name: form.patient_name,
      department: form.dept,
      room_bed: form.bed,
      hospital_diet_code: dietMeta.fullCode,
      diet_code: form.formula || `${dietMeta.fullCode} (${dietMeta.groupName})`,
      quantity: Number(form.quantity) || 1,
      date_of_birth: form.date_of_birth || null,
      unit_price: Number(form.unit_price) || dietMeta.unitPrice,
      notes: form.notes || dietMeta.nutrition || null,
      ticket_number: form.ticket_number || `PN-${Date.now().toString().slice(-6)}`,
      meal_session: form.meal_session || 'SESSION_03',
      order_date: form.order_date || todayIso(),
    };

    try {
      const { error } = editingId
        ? await supabase.from('hnm_therapeutic_orders').update(therapeuticForm).eq('id', editingId)
        : await supabase.from('hnm_therapeutic_orders').insert([{ ...therapeuticForm, status: 'Pending' }]);
      if (error) throw error;

      if (!editingId) {
        const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === therapeuticForm.meal_session);
        await sendTelegramOrderAlert({
          modeTitle: 'THÊM 1 SUẤT LẺ',
          dept: therapeuticForm.department,
          sessionLabel: sessionObj?.label || therapeuticForm.meal_session,
          orderDate: therapeuticForm.order_date,
          ticketNumber: therapeuticForm.ticket_number,
          totalMeals: therapeuticForm.quantity,
          detailSummary: `${therapeuticForm.patient_name} (${therapeuticForm.hospital_diet_code} x${therapeuticForm.quantity}) - ${therapeuticForm.room_bed}`,
        });
      }
      toast.success(editingId ? 'Đã cập nhật y lệnh' : 'Đã thêm y lệnh & gửi Telegram');
      setShowOrderModal(false);
      await fetchMeals();
    } catch (error) {
      toast.error(`Không lưu được y lệnh: ${error.message}`);
    }
  };

  const handleSaveCharity = async () => {
    if (!String(charityForm.sponsor_name || '').trim()) {
      toast.error('Nhập Nguồn tài trợ / Mạnh thường quân');
      return;
    }
    const qtyVal = Math.max(1, Number(charityForm.quantity) || 1);
    const priceVal = Math.max(0, Number(charityForm.unit_price) || 0);
    const dietCodeStr = String(charityForm.hospital_diet_code || 'BT01-11').trim();
    const dietMeta = parseHospitalDietCode(dietCodeStr);
    const sessCode = charityForm.meal_session || 'SESSION_03';
    const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessCode);
    const ordDate = charityForm.order_date || todayIso();

    setCharitySaving(true);
    try {
      const payload = {
        patient_pid: `TT-${Date.now().toString().slice(-6)}`,
        patient_name: `[TU_THIEN] ${String(charityForm.sponsor_name).trim()}`,
        department: charityForm.dept || DEPARTMENT_ORDER[0],
        room_bed: 'Suất từ thiện (TU_THIEN)',
        hospital_diet_code: dietCodeStr,
        diet_code: `TU_THIEN - ${dietCodeStr} (${dietMeta.groupName || 'Suất từ thiện'})`,
        quantity: qtyVal,
        unit_price: priceVal,
        notes: `[TU_THIEN] Nguồn: ${String(charityForm.sponsor_name).trim()}${charityForm.notes ? ` · ${String(charityForm.notes).trim()}` : ''}`,
        ticket_number: `TT-${Date.now().toString().slice(-6)}`,
        meal_session: sessCode,
        order_date: ordDate,
        status: 'Pending',
      };

      const { error } = await supabase.from('hnm_therapeutic_orders').insert([payload]);
      if (error) throw error;

      const msgText =
        `*[SUẤT TỪ THIỆN]*\n` +
        `🎁 *Nguồn tài trợ / MTQ:* ${String(charityForm.sponsor_name).trim()}\n` +
        `🏥 *Khoa nhận:* ${payload.department}\n` +
        `📅 *Ngày ăn:* ${formatDate(ordDate)} · *Khung:* ${sessObj?.label || sessCode}\n` +
        `🍜 *Chế độ:* \`${dietCodeStr}\` · *Số lượng:* *${qtyVal} suất* · *Đơn giá:* *${formatMoney(priceVal)} đ*\n` +
        `📝 *Ghi chú / Đối tượng nhận:* ${String(charityForm.notes || '').trim() || '---'}`;

      await sendTelegramRawMessage(msgText);

      toast.success('Đã lưu Suất từ thiện (TU_THIEN) & gửi Telegram!');
      setShowOrderModal(false);
      setCharityForm((prev) => ({
        ...prev,
        order_date: filterDate || todayIso(),
        sponsor_name: '',
        quantity: 1,
        unit_price: 0,
        notes: '',
      }));
      await fetchMeals();
    } catch (err) {
      toast.error('Không lưu được suất từ thiện: ' + (err?.message || 'Lỗi kết nối'));
    } finally {
      setCharitySaving(false);
    }
  };

  const handlePrintBatchTickets = () => {
    const targets = filteredMeals.filter(
      (m) => selectedIds.includes(m.id) && !m.isAggregated && Number(m.quantity) > 0
    );
    if (targets.length === 0) {
      toast.warning('Vui lòng tick chọn ít nhất 1 dòng bệnh nhân để in loạt phiếu.');
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const now = new Date();
    const totalQty = targets.reduce((s, m) => s + (Number(m.quantity) || 1), 0);
    const totalPrice = targets.reduce((s, m) => s + (Number(m.quantity) || 1) * (Number(m.unit_price) || 0), 0);
    const rowsHtml = targets
      .map(
        (m, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td style="text-align:center">${m.patient_pid}</td>
        <td>${m.patient_name}</td>
        <td style="text-align:center">${formatDate(m.date_of_birth)}</td>
        <td>${m.room_bed}</td>
        <td>${m.notes || m.hospital_diet_code}</td>
        <td style="text-align:center">${m.quantity}</td>
        <td style="text-align:right">${formatMoney(m.unit_price)}</td>
        <td></td>
      </tr>`
      )
      .join('');

    printWindow.document.write(`
      <html><head><title>In loạt phiếu báo ăn</title>
      <style>
        body { font-family: 'Times New Roman', Times, serif; padding: 20px; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #000; padding: 4px 6px; }
        th { background: #e2efda; text-align: center; }
      </style></head><body>
      <div><strong>BỆNH VIỆN BẠCH MAI CƠ SỞ 2</strong></div>
      <h2 style="text-align:center">PHIẾU BÁO ĂN (DANH SÁCH ĐÃ CHỌN)</h2>
      <div>Ngày ăn: ${formatDate(filterDate)} · Số dòng: ${targets.length}</div>
      <table><thead><tr><th>STT</th><th>Mã ĐT</th><th>Họ tên</th><th>Ngày sinh</th><th>Buồng/Giường</th><th>Suất ăn</th><th>SL</th><th>Đơn giá</th><th>Ghi chú</th></tr></thead>
      <tbody>${rowsHtml}</tbody></table>
      <div style="text-align:right;font-weight:bold;margin-top:10px">Tổng suất: ${totalQty} · Thành tiền: ${formatMoney(totalPrice)} đ</div>
      <div style="font-size:11px;margin-top:20px">In lúc: ${now.toLocaleTimeString('vi-VN')} ${now.toLocaleDateString('vi-VN')}</div>
      </body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 400);
  };

  const handlePrintBatchLabels = () => {
    const targets = filteredMeals.filter(
      (m) => selectedIds.includes(m.id) && !m.isAggregated && Number(m.quantity) > 0
    );
    if (targets.length === 0) {
      toast.warning('Vui lòng tick chọn ít nhất 1 dòng bệnh nhân để in loạt tem suất ăn.');
      return;
    }
    const labelWin = window.open('', '_blank', 'width=520,height=600');
    if (!labelWin) return;

    const labelsHtml = targets
      .map((meal, idx) => {
        const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === meal.meal_session);
        const mealShort = sessionObj?.label?.toLowerCase().includes('sáng')
          ? 'Sáng'
          : sessionObj?.label?.toLowerCase().includes('trưa')
            ? 'Trưa'
            : sessionObj?.label?.toLowerCase().includes('chiều') || sessionObj?.label?.toLowerCase().includes('tối')
              ? 'Chiều'
              : sessionObj?.label || meal.meal_session || '';
        const dietMeta = parseHospitalDietCode(meal.hospital_diet_code || meal.diet_code || 'BT01');
        const nutritionInfo = meal.notes || dietMeta.nutrition || '';
        const dobDisplay = meal.date_of_birth ? formatViDateShort(meal.date_of_birth) : '---';
        const orderDateDisplay = meal.order_date ? formatViDateShort(meal.order_date) : '';
        return buildBartenderSingleCardHtml({
          dietCode: meal.hospital_diet_code || dietMeta.fullCode,
          mealShort,
          orderDateStr: orderDateDisplay,
          patientName: meal.patient_name,
          dobStr: dobDisplay,
          department: meal.dept,
          roomBed: meal.room_bed || meal.bed || '',
          nutrition: nutritionInfo,
          isLast: idx === targets.length - 1,
        });
      })
      .join('');

    labelWin.document.write(
      buildBartenderLabelsDocumentHtml({
        title: `In loạt tem suất ăn (${targets.length})`,
        cardsHtml: labelsHtml,
      })
    );
    labelWin.document.close();
    labelWin.focus();
    setTimeout(() => labelWin.print(), 300);
  };

  const handlePrintTicket = (currentMeal) => {
    if (currentMeal.isAggregated) {
      toast.warning('Dữ liệu tổng hợp từ Excel không có danh sách bệnh nhân chi tiết để in phiếu.');
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const now = new Date();
    const list = [currentMeal];
    const grandTotalQty = list.reduce((s, m) => s + (Number(m.quantity) || 1), 0);
    const grandTotalPrice = list.reduce((s, m) => s + (Number(m.quantity) || 1) * (Number(m.unit_price) || 0), 0);
    const deptDisplay = (currentMeal.dept || '').replace(' (CSNB)', '');
    const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === currentMeal.meal_session);

    const detailRowsHtml = list
      .map(
        (m, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td style="text-align:center">${m.patient_pid}</td>
        <td>${m.patient_name}</td>
        <td style="text-align:center">${formatDate(m.date_of_birth)}</td>
        <td>${m.room_bed}</td>
        <td>${m.notes || m.hospital_diet_code}</td>
        <td style="text-align:center">${m.quantity}</td>
        <td style="text-align:right">${formatMoney(m.unit_price)}</td>
        <td></td>
      </tr>`
      )
      .join('');

    printWindow.document.write(`
      <html><head><title>Phiếu báo ăn - ${deptDisplay}</title>
      <style>
        body { font-family: 'Times New Roman', Times, serif; padding: 20px; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        th, td { border: 1px solid #000; padding: 4px 6px; }
        th { background: #e2efda; text-align: center; }
      </style></head><body>
      <div><strong>BỆNH VIỆN BẠCH MAI CƠ SỞ 2</strong> — <strong>${deptDisplay}</strong></div>
      <h2 style="text-align:center">${sessionObj ? `PHIẾU BÁO ĂN - ${sessionObj.label.toUpperCase()}` : 'PHIẾU BÁO ĂN BỆNH LÝ'}</h2>
      <div>Ngày ăn: ${formatDate(currentMeal.order_date)} · Số phiếu: ${currentMeal.ticket_number || '475110'}</div>
      <table><thead><tr><th>STT</th><th>Mã ĐT</th><th>Họ tên</th><th>Ngày sinh</th><th>Buồng/Giường</th><th>Suất ăn</th><th>SL</th><th>Đơn giá</th><th>Ghi chú</th></tr></thead>
      <tbody>${detailRowsHtml}</tbody></table>
      <div style="text-align:right;font-weight:bold;margin-top:10px">Tổng suất: ${grandTotalQty} · Thành tiền: ${formatMoney(grandTotalPrice)} đ</div>
      <div style="font-size:11px;margin-top:20px">In lúc: ${now.toLocaleTimeString('vi-VN')} ${now.toLocaleDateString('vi-VN')}</div>
      </body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 400);
  };

  const handlePrintLabel = (meal) => {
    if (meal.isAggregated) {
      toast.warning('Dữ liệu tổng hợp từ Excel không có thông tin bệnh nhân để in tem nhiệt.');
      return;
    }
    const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === meal.meal_session);
    const mealShort = sessionObj?.label?.includes('sáng')
      ? 'Sáng'
      : sessionObj?.label?.includes('trưa')
        ? 'Trưa'
        : sessionObj?.label?.includes('chiều') || sessionObj?.label?.includes('tối')
          ? 'Chiều'
          : sessionObj?.label || meal.meal_session || '';
    const dietMeta = parseHospitalDietCode(meal.hospital_diet_code || meal.diet_code || 'BT01');
    const nutritionInfo = meal.notes || dietMeta.nutrition || '';
    const dobDisplay = meal.date_of_birth ? formatDate(meal.date_of_birth) : '---';

    const labelWin = window.open('', '_blank', 'width=420,height=320');
    if (labelWin) {
      const singleCardHtml = buildBartenderSingleCardHtml({
        dietCode: meal.hospital_diet_code || dietMeta.fullCode,
        mealShort,
        orderDateStr: meal.order_date ? formatViDateShort(meal.order_date) : '',
        patientName: meal.patient_name,
        dobStr: meal.date_of_birth ? formatViDateShort(meal.date_of_birth) : '---',
        department: meal.dept,
        roomBed: meal.room_bed || meal.bed || '',
        nutrition: nutritionInfo,
        isLast: true,
      });
      labelWin.document.write(
        buildBartenderLabelsDocumentHtml({
          title: `Tem Suất Ăn - ${meal.patient_name}`,
          cardsHtml: singleCardHtml,
        })
      );
      labelWin.document.close();
      labelWin.focus();
      setTimeout(() => labelWin.print(), 250);
    } else {
      printThermalLabel(
        'SUẤT ĂN BỆNH LÝ',
        [
          ['Mã chế độ / Bữa', `${meal.hospital_diet_code || ''} - ${mealShort}`],
          ['Họ Tên', meal.patient_name],
          ['Khoa', meal.dept],
          ['Ngày sinh', dobDisplay],
          ['Buồng / Giường', meal.room_bed],
          ['Dinh dưỡng', nutritionInfo],
          ['HSD', 'KHÔNG QUÁ 2H TỪ LÚC NHẬN SUẤT ĂN'],
        ],
        meal.id
      );
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6">
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Syringe className="w-7 h-7 text-rose-600" /> Quản lý Suất ăn Bệnh lý &amp; QA (Bạch Mai CS2)
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <input aria-label="Chọn tệp"
              type="file"
              accept=".xlsx, .xls, .csv, .zip"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="max-md:min-h-11 px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <Upload size={16} /> {importing ? 'Đang bóc tách...' : 'Nhập HIS (ZIP / Excel)'}
            </button>
            <button
              type="button"
              onClick={() =>
                printHandoverSlipWindow({
                  orders: meals,
                  adjustments: qcAdjustments,
                  orderDate: filterDate,
                  selectedDept: filterDept,
                  selectedSession: filterSession,
                  allDepartments: filterDept === 'ALL',
                })
              }
              className="max-md:min-h-11 px-3.5 py-2 bg-amber-50 text-amber-800 border border-amber-300 rounded-xl text-sm font-bold hover:bg-amber-100 flex items-center gap-2"
            >
              <ClipboardCheck size={16} /> Giấy giao nhận
            </button>
            <button
              type="button"
              onClick={handleExportXLSX}
              className="max-md:min-h-11 px-3.5 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-sm font-bold hover:bg-blue-100 flex items-center gap-2"
            >
              <FileSpreadsheet size={16} /> Xuất XLSX
            </button>
            <button
              type="button"
              onClick={fetchMeals}
              disabled={loading}
              className="max-md:min-h-11 px-3.5 py-2 bg-white text-slate-600 border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-50"
              title="Đồng bộ dữ liệu"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {undeliveredCount > 0 && (
              <button
                type="button"
                onClick={handleSelectUndeliveredOfDate}
                className="max-md:min-h-11 px-3.5 py-2 bg-amber-50 text-amber-800 border border-amber-300 rounded-xl text-xs font-bold hover:bg-amber-100"
              >
                Chọn chưa giao ({undeliveredCount})
              </button>
            )}
            {selectedIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handlePrintBatchTickets}
                  className="max-md:min-h-11 px-3.5 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold hover:bg-indigo-100 flex items-center gap-1.5"
                >
                  <Receipt className="w-3.5 h-3.5" /> In loạt phiếu ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={handlePrintBatchLabels}
                  className="max-md:min-h-11 px-3.5 py-2 bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold hover:bg-slate-200 flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> In loạt tem ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  disabled={isDeleting}
                  className="max-md:min-h-11 px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 flex items-center gap-2 shadow-sm transition"
                >
                  <Trash2 size={16} /> Xóa đã chọn ({selectedIds.length})
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setForm({ ...EMPTY_FORM, order_date: filterDate || EMPTY_FORM.order_date });
                setEditingId(null);
                setShowOrderModal(true);
              }}
              className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Bổ sung Y lệnh
            </button>
          </div>
        </div>

        <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterSession('ALL')}
            className={`max-md:min-h-11 rounded-xl px-4 py-2 text-xs font-black whitespace-nowrap transition ${
              filterSession === 'ALL' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Tất cả 6 bữa ({dateMeals.length} dòng · {remainingTableMeals} suất{qcDeltaQty !== 0 ? ` · Biến động: ${qcDeltaQty > 0 ? `+${qcDeltaQty}` : qcDeltaQty}` : ''})
          </button>
          {CLINICAL_MEAL_SESSIONS.map((session) => {
            const st = sessionMealTotals[session.sessionCode] || { portions: 0 };
            return (
              <button
                key={session.sessionCode}
                type="button"
                onClick={() => setFilterSession(session.sessionCode)}
                className={`max-md:min-h-11 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition ${
                  filterSession === session.sessionCode ? 'bg-sky-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {session.label} <span className="font-mono opacity-90">({st.portions} suất)</span>
              </button>
            );
          })}
        </div>

        <div className="mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterStatus('ALL')}
              className={`max-md:min-h-11 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                filterStatus === 'ALL' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Tất cả trạng thái ({sessionMeals.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('DELIVERED')}
              className={`max-md:min-h-11 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                filterStatus === 'DELIVERED'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" /> Đã giao ({deliveredCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('UNDELIVERED')}
              className={`max-md:min-h-11 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                filterStatus === 'UNDELIVERED'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Chưa giao ({undeliveredCount})
            </button>
          </div>

          <div className="rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs font-semibold shadow-xs flex flex-wrap items-center gap-1.5">
            <span>Tổng: <strong className="text-white font-black">{deliverySummaryStats.totalMeals} suất</strong></span>
            <span className="text-slate-500">·</span>
            <span>Đã giao: <strong className="text-emerald-400 font-black">{deliverySummaryStats.deliveredMeals}</strong></span>
            <span className="text-slate-500">·</span>
            <span>Còn chờ: <strong className="text-amber-300 font-black">{deliverySummaryStats.pendingMeals}</strong></span>
            <span className="text-slate-500">·</span>
            <span>Khoa chờ: <strong className="text-amber-300 font-black">{deliverySummaryStats.pendingWards}/{deliverySummaryStats.totalWards}</strong></span>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQaTab('ORDERS')}
              className={`max-md:min-h-11 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'ORDERS'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              1. Y lệnh &amp; +/- Suất / In tem ({filteredMeals.length})
            </button>
            <button
              type="button"
              onClick={() => setQaTab('BOM_REQUISITION')}
              className={`max-md:min-h-11 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'BOM_REQUISITION'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'bg-indigo-50 text-indigo-900 border border-indigo-200 hover:bg-indigo-100'
              }`}
            >
              2. Dự trù NVL theo Định mức ({bomRequisition?.material_summary?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => {
                setQaTab('ORDERS');
                setPlanView((prev) => (prev === 'BY_DEPT' ? 'NONE' : 'BY_DEPT'));
              }}
              className={`max-md:min-h-11 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'ORDERS' && planView === 'BY_DEPT'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'bg-teal-50 text-teal-900 border border-teal-200 hover:bg-teal-100'
              }`}
            >
              Kế hoạch Theo khoa ({planByDeptRows.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setQaTab('ORDERS');
                setPlanView((prev) => (prev === 'BY_DIET' ? 'NONE' : 'BY_DIET'));
              }}
              className={`max-md:min-h-11 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'ORDERS' && planView === 'BY_DIET'
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-950 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              Kế hoạch Theo chế độ ăn ({planByDietRows.length})
            </button>

            <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

            <a
              href="/meal-adjustment"
              className="max-md:min-h-11 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1 transition"
              title="Mở phân hệ Điều chỉnh Suất ăn"
            >
              Điều chỉnh suất <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/qa-ccp"
              className="max-md:min-h-11 rounded-xl bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100 px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1 transition"
              title="Mở Giám sát CCP trong menu An toàn thực phẩm (QA)"
            >
              Giám sát CCP <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/qa-haccp-samples"
              className="max-md:min-h-11 rounded-xl bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100 px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1 transition"
              title="Mở Lưu mẫu HACCP trong menu An toàn thực phẩm (QA)"
            >
              Lưu mẫu <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/qa-three-step"
              className="max-md:min-h-11 rounded-xl bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100 px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1 transition"
              title="Mở Kiểm thực 3 bước trong menu An toàn thực phẩm (QA)"
            >
              Kiểm thực 3 bước <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/qa-traceability"
              className="max-md:min-h-11 rounded-xl bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100 px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1 transition"
              title="Mở Truy xuất Nguồn gốc trong menu An toàn thực phẩm (QA)"
            >
              Truy xuất nguồn gốc <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="text-xs font-semibold text-slate-500 px-2">
            Ngữ cảnh: <strong className="text-slate-800">{formatDate(filterDate)}</strong> ·{' '}
            <strong className="text-sky-700">{filterSession === 'ALL' ? '6 bữa' : filterSession}</strong> ·{' '}
            <strong className="text-slate-800">{filterDept === 'ALL' ? '21 khoa' : filterDept.replace(' (CSNB)', '')}</strong>
          </div>
        </div>

        {(() => {
          const activeHandovers = (recentHandoverAlerts || []).filter((s) => {
            const keyId = s.id || `${s.handover_date}__${s.department_name}__${s.meal_session}__${s.actual_time}`;
            return !dismissedHandoverIds.includes(keyId);
          });
          if (activeHandovers.length === 0) return null;
          const latest = activeHandovers[0];
          const latestSess = CLINICAL_MEAL_SESSIONS.find((x) => x.sessionCode === latest.meal_session)?.label || latest.meal_session || '';
          const latestRec = String(latest.received_by || '').replace(/(\s*\[Đã ký điện tử\]){2,}/gi, ' [Đã ký điện tử]');

          return (
            <div className="mb-4 rounded-2xl border border-emerald-300 bg-emerald-50/95 px-4 py-3 text-xs text-emerald-950 shadow-sm space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-black text-white">
                    <Truck className="w-3.5 h-3.5" /> Giao nhận thành công ({activeHandovers.length} khoa/đợt)
                  </span>
                  <span>
                    Mới nhất: <strong>{latest.department_name}</strong> ({latestSess}) ·{' '}
                    <strong className="text-emerald-800">{latest.total_delivered || latest.total_reported || 0} suất</strong> ·{' '}
                    Giao lúc <span className="font-mono font-bold">{latest.actual_time || '---'}</span> ·{' '}
                    NV giao: <strong>{latest.delivered_by || 'Tổ giao'}</strong> ·{' '}
                    Nhận: <strong>{latestRec || 'Khoa lâm sàng'}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setQaTab('ORDERS');
                      setFilterDept(latest.department_name);
                      if (latest.meal_session && latest.meal_session !== 'ALL' && latest.meal_session !== 'ALL_SLOTS') {
                        setFilterSession(latest.meal_session);
                      }
                      setFilterStatus('DELIVERED');
                    }}
                    className="max-md:min-h-11 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-xs font-bold text-white transition"
                  >
                    Xem danh sách đã giao
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const allKeys = activeHandovers.map(
                        (s) => s.id || `${s.handover_date}__${s.department_name}__${s.meal_session}__${s.actual_time}`
                      );
                      setDismissedHandoverIds((prev) => Array.from(new Set([...prev, ...allKeys])));
                    }}
                    className="text-xs font-bold text-emerald-800 underline hover:text-emerald-950"
                  >
                    QC đã nắm
                  </button>
                </div>
              </div>

              {activeHandovers.length > 1 && (
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-emerald-200/80">
                  {activeHandovers.slice(1, 8).map((sl, idxS) => {
                    const sLbl = CLINICAL_MEAL_SESSIONS.find((x) => x.sessionCode === sl.meal_session)?.hourCode;
                    return (
                      <button
                        key={sl.id || idxS}
                        type="button"
                        onClick={() => {
                          setQaTab('ORDERS');
                          setFilterDept(sl.department_name);
                          setFilterStatus('DELIVERED');
                        }}
                        className="max-md:min-h-11 inline-flex items-center gap-1 rounded-lg bg-white hover:bg-emerald-100/70 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-900 transition"
                      >
                        <CheckCircle className="w-3 h-3 text-emerald-600" />
                        <span>{sl.department_name.replace(' (CSNB)', '')}</span>
                        {sLbl && <span className="font-mono text-sky-700">({sLbl}h)</span>}
                        <span className="font-mono font-bold">· {sl.total_delivered || sl.total_reported || 0} suất</span>
                        {sl.actual_time && <span className="text-slate-500">({sl.actual_time})</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {pdfImportHistory.length > 0 && (
          <div className="mb-4 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-2.5 text-xs text-sky-950 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-bold text-white">
                <FileText className="w-3.5 h-3.5" /> PDF phiếu thêm đã nhập ({pdfImportHistory.reduce((s, b) => s + (b.fileDetails?.length || 0), 0)} file)
              </span>
              {pdfImportHistory.flatMap((batch) =>
                (batch.fileDetails || []).map((fd, idxF) => (
                  <span
                    key={`${batch.batchId}-bar-${idxF}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-sky-200 px-2 py-0.5 text-xs font-semibold text-slate-800"
                  >
                    {fd.fileName}
                    <span className="font-mono text-emerald-700 font-bold">
                      ({fd.totalMeals} suất · {formatDate(fd.orderDate)})
                    </span>
                  </span>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={() => setPdfImportHistory([])}
              className="text-xs font-bold text-sky-800 underline hover:text-sky-950 shrink-0"
            >
              Ẩn
            </button>
          </div>
        )}

        {reconciliation && (
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 font-medium">
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
                <CheckCircle className="w-3.5 h-3.5" /> Đối soát Import ({reconciliation.sourceLabel})
              </span>
              <span>Ngày ăn: <strong>{formatDate(reconciliation.orderDate)}</strong></span>
              <span>·</span>
              <span>Số phiếu/tệp: <strong>{reconciliation.fileCount}</strong></span>
              <span>·</span>
              <span>Số khoa: <strong>{reconciliation.deptCount}</strong></span>
              <span>·</span>
              <span>Số dòng: <strong>{reconciliation.rowCount}</strong></span>
              <span>·</span>
              <span>Tổng suất: <strong className="text-sm text-emerald-800">{reconciliation.totalMeals}</strong></span>
            </div>
            <div className="flex items-center gap-3 text-xs text-emerald-800">
              <span>Cập nhật lúc {reconciliation.importedAt}</span>
              <button type="button" onClick={() => setReconciliation(null)} className="font-bold underline">
                Ẩn
              </button>
            </div>
          </div>
        )}

        <div className="mb-4 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-700">
            <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-black text-white">
              Đối soát khép kín ({formatDate(filterDate)})
            </span>
            <span>Gốc trước biến động: <strong className="text-slate-900">{reconciliationAudit.baselineBeforeNet}</strong></span>
            <span>·</span>
            <span>Tăng (+): <strong className="text-emerald-700">+{reconciliationAudit.plusMeals}</strong></span>
            <span>·</span>
            <span>Giảm (-): <strong className="text-rose-700">-{reconciliationAudit.minusMeals}</strong></span>
            <span>·</span>
            <span>Thực tế hiện hành: <strong className="text-blue-700">{reconciliationAudit.currentOrderMeals} suất</strong></span>
            <span>·</span>
            <span>Đã giao: <strong className="text-emerald-700">{reconciliationAudit.deliveredMeals}</strong></span>
            <span>·</span>
            <span>Chờ giao: <strong className="text-amber-700">{reconciliationAudit.pendingDeliveryMeals}</strong></span>
          </div>
          <span className="text-xs font-bold text-slate-500">
            Truy xuất lô: <code className="text-indigo-700">{buildSuggestedBatchCode('BT162', filterDate, filterSession)}</code>
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row gap-4">
          <div className="flex flex-col gap-1.5 md:w-96">
            <select aria-label="Chọn giá trị lọc"
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className={`px-3 py-2 border rounded-xl text-sm outline-none w-full font-semibold transition ${
                filterDept !== 'ALL' && deptAuditInfo.byDept?.[filterDept]?.hasReduction
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            >
              <option value="ALL">
                Tất cả 21 Khoa lâm sàng ({remainingTableMeals}
                {deptAuditInfo.hasAnyReduction ? ` · Đã hủy -${deptAuditInfo.totalDecreaseSum}` : ''})
              </option>
              {DEPARTMENT_ORDER.map((d) => {
                const info = deptAuditInfo.byDept?.[d];
                const labelText = info?.hasReduction
                  ? `${d} (${info.count} · ${info.formula})`
                  : `${d} (${info?.count ?? 0})`;
                return (
                  <option key={d} value={d}>{labelText}</option>
                );
              })}
            </select>
            {filterDept !== 'ALL' && deptAuditInfo.byDept?.[filterDept]?.hasReduction && (
              <div className="inline-flex items-center justify-between rounded-lg bg-rose-100/90 border border-rose-300 px-2.5 py-1 text-xs font-bold text-rose-900">
                <span>QA đối soát giảm suất:</span>
                <span className="font-mono text-rose-700 bg-white/80 px-2 py-0.5 rounded border border-rose-200">
                  ({deptAuditInfo.byDept[filterDept].formula}) → còn {deptAuditInfo.byDept[filterDept].count}
                </span>
              </div>
            )}
          </div>
          <input aria-label="Chọn ngày"
            type="date"
            lang="vi"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-3 py-2 border rounded-xl text-sm bg-slate-50 outline-none md:w-48 text-slate-700 font-bold"
          />
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên NB, mã PID, giường, mã chế độ ăn, mã lô..."
              className={INPUT_CLS + ' pl-9 rounded-xl'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {deptAuditInfo.hasAnyReduction && (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-2.5 text-xs text-rose-950 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                QA đối soát hủy/giảm suất
              </span>
              {DEPARTMENT_ORDER.filter((d) => deptAuditInfo.byDept?.[d]?.hasReduction).map((d) => {
                const info = deptAuditInfo.byDept[d];
                const isSelectedQa = activeQaDept === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setFilterDept(d);
                      setActiveQaDept((prev) => (prev === d ? null : d));
                    }}
                    className={`max-md:min-h-11 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                      isSelectedQa
                        ? 'bg-rose-600 text-white border-rose-700 shadow-sm'
                        : 'bg-white text-rose-900 border-rose-200 hover:bg-rose-100/70'
                    }`}
                  >
                    <span>{d.replace(' (CSNB)', '')}</span>
                    <span className={`font-mono ${isSelectedQa ? 'text-rose-100' : 'text-rose-700'}`}>({info.formula})</span>
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-bold text-rose-800">
              Tổng giảm: -{deptAuditInfo.totalDecreaseSum} suất
            </span>

            {activeQaDept && deptAuditInfo.byDept?.[activeQaDept] && (
              <div className="w-full mt-2 pt-2.5 border-t border-rose-200/80">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-extrabold text-rose-900">
                    Tên bệnh nhân bị trừ hoặc tăng suất — {activeQaDept} ({deptAuditInfo.byDept[activeQaDept].formula}):
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveQaDept(null)}
                    className="text-xs font-bold text-rose-700 hover:underline"
                  >
                    Đóng
                  </button>
                </div>
                {(deptAuditInfo.byDept[activeQaDept].patientChanges || []).length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {deptAuditInfo.byDept[activeQaDept].patientChanges.map((ch, idxCh) => (
                      <span
                        key={idxCh}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                          ch.delta < 0
                            ? 'bg-white text-rose-800 border-rose-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        <span>{ch.patientName}</span>
                        {ch.dietCode && <span className="font-mono text-slate-600">[{ch.dietCode}]</span>}
                        <span className="font-mono">
                          {ch.delta > 0 ? `+${ch.delta} suất` : `${ch.delta} suất`}
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-rose-800">
                    Khoa có biến động giảm suất ({deptAuditInfo.byDept[activeQaDept].formula}); chưa có chi tiết tên từng BN trong bản ghi điều chỉnh.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {qaTab === 'BOM_REQUISITION' && (
          <BomRequisitionTab
            bomRequisition={bomRequisition}
            loadingBomReq={loadingBomReq}
            fetchBomRequisition={fetchBomRequisition}
            filterDate={filterDate}
            filterSession={filterSession}
            formatDate={formatDate}
          />
        )}

        {qaTab === 'ORDERS' && (
          <>
            {planView === 'BY_DEPT' && (
              <div className="mb-4 rounded-2xl border border-teal-200 bg-white shadow-sm overflow-hidden">
                <div className="bg-teal-50/80 px-4 py-2.5 border-b border-teal-200 flex items-center justify-between gap-2">
                  <div className="text-xs font-black text-teal-950">
                    Kế hoạch suất ăn theo Khoa lâm sàng · 6 khung giờ ({formatDate(filterDate)})
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlanView('NONE')}
                    className="text-xs font-bold text-teal-800 hover:underline"
                  >
                    Đóng kế hoạch
                  </button>
                </div>
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-slate-50 border-b text-slate-700">
                      <tr>
                        <th className="px-3 py-2.5 font-bold">Khoa lâm sàng</th>
                        {CLINICAL_MEAL_SESSIONS.map((s) => (
                          <th key={s.sessionCode} className="px-2.5 py-2.5 font-bold text-center">
                            {s.hourCode}h
                          </th>
                        ))}
                        <th className="px-3 py-2.5 font-bold text-center">Tổng suất</th>
                        <th className="px-3 py-2.5 font-bold text-center">Đã giao / Chờ</th>
                        <th className="px-3 py-2.5 font-bold text-right">Lọc khoa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {planByDeptRows.map((r) => (
                        <tr key={r.dept} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-bold text-slate-800">{r.dept}</td>
                          {CLINICAL_MEAL_SESSIONS.map((s) => {
                            const val = r.sessions[s.sessionCode] || 0;
                            return (
                              <td
                                key={s.sessionCode}
                                onClick={() => {
                                  setFilterDept(r.dept);
                                  setFilterSession(s.sessionCode);
                                }}
                                title={`Lọc ${r.dept} · ${s.label}`}
                                className="px-2.5 py-2 text-center font-mono cursor-pointer hover:bg-sky-50"
                              >
                                {val > 0 ? <strong className="text-sky-800">{val}</strong> : <span className="text-slate-300">0</span>}
                              </td>
                            );
                          })}
                          <td className="px-3 py-2 text-center font-mono font-black text-blue-700">{r.totalPortions}</td>
                          <td className="px-3 py-2 text-center font-mono text-xs">
                            <span className="text-emerald-700 font-bold">{r.deliveredPortions}</span>
                            {' / '}
                            <span className="text-amber-700 font-bold">{r.pendingPortions}</span>
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => setFilterDept(r.dept)}
                              className="max-md:min-h-11 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs"
                            >
                              Chọn khoa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {planView === 'BY_DIET' && (
              <div className="mb-4 rounded-2xl border border-amber-200 bg-white shadow-sm overflow-hidden">
                <div className="bg-amber-50/80 px-4 py-2.5 border-b border-amber-200 flex items-center justify-between gap-2">
                  <div className="text-xs font-black text-amber-950">
                    Kế hoạch suất ăn theo Chế độ ăn · 6 khung giờ ({formatDate(filterDate)})
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlanView('NONE')}
                    className="text-xs font-bold text-amber-900 hover:underline"
                  >
                    Đóng kế hoạch
                  </button>
                </div>
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead className="bg-slate-50 border-b text-slate-700">
                      <tr>
                        <th className="px-3 py-2.5 font-bold">Mã chế độ</th>
                        <th className="px-3 py-2.5 font-bold">Tổ bếp / Định mức</th>
                        {CLINICAL_MEAL_SESSIONS.map((s) => (
                          <th key={s.sessionCode} className="px-2.5 py-2.5 font-bold text-center">
                            {s.hourCode}h
                          </th>
                        ))}
                        <th className="px-3 py-2.5 font-bold text-center">Tổng suất</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {planByDietRows.map((r) => (
                        <tr key={r.code} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono font-black text-amber-900">{r.code}</td>
                          <td className="px-3 py-2 text-slate-700 max-w-[340px] truncate">
                            <span className="font-bold text-sky-700 mr-1.5">[{r.station}]</span>
                            {r.nutrition}
                          </td>
                          {CLINICAL_MEAL_SESSIONS.map((s) => {
                            const val = r.sessions[s.sessionCode] || 0;
                            return (
                              <td
                                key={s.sessionCode}
                                onClick={() => {
                                  setFilterSession(s.sessionCode);
                                  setSearchTerm(r.code);
                                }}
                                title={`Lọc mã ${r.code} · ${s.label}`}
                                className="px-2.5 py-2 text-center font-mono cursor-pointer hover:bg-amber-50"
                              >
                                {val > 0 ? <strong className="text-amber-900">{val}</strong> : <span className="text-slate-300">0</span>}
                              </td>
                            );
                          })}
                          <td className="px-3 py-2 text-center font-mono font-black text-blue-700">{r.totalPortions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="mb-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-700">
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-black text-white">
                    Tổng quan chỉ đọc Suất ăn bệnh lý
                  </span>
                  <span>Y lệnh hiệu lực: <strong className="text-slate-900">{clinicalReadOnlyOverview.activeOrderCount}</strong></span>
                  <span>·</span>
                  <span>Thực tế y lệnh: <strong className="text-blue-700">{clinicalReadOnlyOverview.totalPortions} suất</strong></span>
                  <span>·</span>
                  <span>Cần nấu theo lô: <strong className="text-indigo-700">{clinicalReadOnlyOverview.batchTargetQty} suất</strong></span>
                  <span>·</span>
                  <span>
                    Chênh lệch:{' '}
                    <strong
                      className={
                        clinicalReadOnlyOverview.variancePortions === 0
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }
                    >
                      {clinicalReadOnlyOverview.variancePortions > 0
                        ? `+${clinicalReadOnlyOverview.variancePortions}`
                        : clinicalReadOnlyOverview.variancePortions}{' '}
                      suất
                    </strong>
                  </span>
                  <span>·</span>
                  <span>Lô gắn kết: <strong className="text-emerald-700">{clinicalReadOnlyOverview.linkedBatchCount}</strong></span>
                  <span>·</span>
                  <span>Chưa gắn lô: <strong className="text-amber-700">{clinicalReadOnlyOverview.unlinkedBatchCount}</strong></span>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  Cảnh báo mềm: không chặn phát suất ăn bệnh nhân
                </span>
              </div>

              <div className="space-y-1">
                {clinicalReadOnlyOverview.alerts.map((al) => (
                  <div
                    key={al.code}
                    className={`rounded-xl border px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 ${
                      al.level === 'WARN_SOFT'
                        ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <span>
                      <strong className="font-mono text-xs mr-1.5">[{al.level}]</strong>
                      {al.message}
                    </span>
                    <span className="text-xs text-slate-600">{al.suggestedAction}</span>
                  </div>
                ))}
              </div>
            </div>

            {fetchError ? (
              <ErrorState
                title="Không thể tải danh sách y lệnh"
                message={fetchError}
                onRetry={fetchMeals}
                className="bg-white rounded-xl border-slate-200 shadow-sm"
              />
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
                <div
                  ref={topScrollRef}
                  onScroll={handleTopScroll}
                  className="overflow-x-auto w-full border-b border-slate-200 bg-slate-100/80 h-3.5"
                  title="Thanh trượt ngang bảng y lệnh"
                >
                  <div style={{ width: `${Math.max(tableScrollWidth, 1200)}px`, height: '1px' }} />
                </div>
                <div ref={tableScrollRef} onScroll={handleTableScroll} className="overflow-x-auto w-full">
                  <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                    <thead className="bg-slate-50 border-b text-slate-600">
                      <tr>
                        <th className="px-3 py-3 w-10 text-center">
                          <input
                            type="checkbox"
                            aria-label="Chọn tất cả suất ăn"
                            className="w-4 h-4 cursor-pointer accent-blue-600"
                            checked={allSelectableChecked}
                            onChange={handleSelectAll}
                          />
                        </th>
                        <th className="px-3 py-3 font-semibold text-center w-12">STT</th>
                        <th className="px-3 py-3 font-semibold text-center w-32">Nguồn / Mã ĐT</th>
                        <th className="px-3 py-3 font-semibold">Họ tên bệnh nhân / Khoa</th>
                        <th className="px-3 py-3 font-semibold text-center w-16">SL</th>
                        <th className="px-3 py-3 font-semibold text-center">Khung giờ</th>
                        <th className="px-3 py-3 font-semibold">Buồng/Giường</th>
                        <th className="px-3 py-3 font-semibold">Mã Chế độ &amp; Dinh dưỡng</th>
                        <th className="px-3 py-3 font-semibold text-right min-w-[105px]">Đơn giá</th>
                        <th className="px-3 py-3 font-semibold text-center">Trạng thái</th>
                        <th className="px-3 py-3 font-semibold text-right sticky right-0 bg-slate-50 z-20 border-l border-slate-200 shadow-[-6px_0_12px_-6px_rgba(15,23,42,0.12)]">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                        <tr>
                          <td colSpan="11" className="p-8">
                            <LoadingState rows={5} variant="row" label="Đang tải y lệnh..." />
                          </td>
                        </tr>
                      ) : filteredMeals.length === 0 ? (
                        <tr>
                          <td colSpan="11" className="p-12">
                            <EmptyState icon={FileText} title="Chưa có y lệnh nào" description="Không tìm thấy y lệnh phù hợp." />
                          </td>
                        </tr>
                      ) : (
                        filteredMeals.map((meal, index) => {
                          const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === meal.meal_session);
                          const isDelivered = meal.status === 'DELIVERED';
                          const isCancelled = Number(meal.quantity) === 0 || meal.status === 'CANCELLED';
                          const rowBg = isDelivered
                            ? 'bg-emerald-50/50 hover:bg-emerald-50/80'
                            : isCancelled
                              ? 'bg-rose-50/40 text-slate-400'
                              : 'hover:bg-slate-50';

                          return (
                            <tr key={meal.id} className={`group transition-colors ${rowBg}`}>
                              <td className="px-3 py-3 text-center">
                                <input
                                  type="checkbox"
                                  aria-label="Chọn suất ăn này"
                                  disabled={isDelivered}
                                  className="w-4 h-4 cursor-pointer accent-blue-600 disabled:opacity-40 disabled:cursor-not-allowed"
                                  checked={selectedIds.includes(meal.id)}
                                  onChange={() => handleSelectOne(meal)}
                                />
                              </td>
                              <td className="px-3 py-3 text-center font-semibold text-slate-500">{index + 1}</td>
                              <td className="px-3 py-3 text-center font-mono text-xs">
                                {meal.isAggregated ? (
                                  <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded border border-amber-300">
                                    <FileSpreadsheet size={12} /> EXCEL
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded border border-sky-300">
                                    <FileText size={12} /> {meal.patient_pid}
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-3">
                                <div className="font-bold text-slate-800 flex items-center gap-2">
                                  {isDelivered && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedDeliveryMeal(meal);
                                      }}
                                      title="Xem chi tiết thông tin tổ bàn giao"
                                      className="max-md:min-h-11 shrink-0 inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 px-1.5 py-0.5 text-xs font-extrabold tracking-wide text-white cursor-pointer hover:ring-2 hover:ring-emerald-300 transition shadow-2xs"
                                    >
                                      <Lock className="w-2.5 h-2.5" /> ĐÃ GIAO
                                    </button>
                                  )}
                                  <span className="truncate">
                                    {meal.isAggregated ? <span className="text-amber-800">[TỔNG HỢP KHOA]</span> : meal.patient_name}
                                  </span>
                                </div>
                                <div className="text-xs font-semibold text-sky-700 mt-0.5">{meal.dept}</div>
                              </td>
                              <td className="px-3 py-3 text-center">
                                <span className="bg-blue-100 text-blue-800 font-black px-2.5 py-1 rounded-xl border border-blue-200">
                                  {meal.quantity}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-center text-xs font-bold text-sky-700">
                                {sessionObj ? `${sessionObj.hourCode}h` : meal.meal_session}
                              </td>
                              <td className="px-3 py-3 text-slate-600 font-medium">{meal.room_bed}</td>
                              <td className="px-3 py-3">
                                <div
                                  title={`${meal.hospital_diet_code}${meal.notes ? ` — ${meal.notes}` : ''}`}
                                  className="inline-flex items-center gap-1.5 bg-amber-50/90 text-amber-950 px-2.5 py-1 rounded-xl border border-amber-200/90 text-xs max-w-[400px]"
                                >
                                  <span className="font-mono font-extrabold text-amber-900 shrink-0">
                                    {meal.hospital_diet_code}
                                  </span>
                                  {meal.notes && (
                                    <span className="text-slate-700 font-medium truncate">
                                      · {meal.notes}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-right font-semibold text-emerald-600 min-w-[105px]">
                                {formatMoney(meal.unit_price)}
                              </td>
                              <td className="px-3 py-3 text-center">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold ${
                                    isCancelled
                                      ? STATUS.CANCELLED.color
                                      : STATUS[meal.status]?.color || STATUS.PENDING.color
                                  }`}
                                >
                                  {isDelivered && <CheckCircle className="w-3.5 h-3.5" />}
                                  {isCancelled ? 'Đã hủy' : (STATUS[meal.status]?.label || meal.status)}
                                </span>
                              </td>
                              <td className={`px-3 py-3 text-right sticky right-0 z-20 border-l border-slate-200 shadow-[-6px_0_12px_-6px_rgba(15,23,42,0.12)] ${isDelivered ? 'bg-emerald-50' : 'bg-white group-hover:bg-slate-50'}`}>
                                <div className="flex items-center justify-end gap-1">
                                  {!meal.isAggregated && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handlePrintTicket(meal)}
                                        className="max-md:min-h-11 max-md:min-w-11 p-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                                        title="In Phiếu"
                                      >
                                        <Receipt className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handlePrintLabel(meal)}
                                        className="max-md:min-h-11 max-md:min-w-11 p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                                        title="In tem dán khay (75x50mm)"
                                      >
                                        <Printer className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenSwapDiet(meal)}
                                        className="max-md:min-h-11 max-md:min-w-11 p-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                        title="Chuyển mã ăn"
                                      >
                                        <ArrowLeftRight className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(meal)}
                                    className="max-md:min-h-11 max-md:min-w-11 p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                                    title="Xóa"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {!loading && filteredMeals.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
                <div className="bg-slate-100 px-4 py-3 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-indigo-600" /> Tổng hợp suất ăn thực tế (Định tuyến Bếp B1)
                  </h3>
                  <div className="text-sm font-semibold text-slate-700">
                    Thực nấu: <span className="text-blue-600 text-lg font-black">{groupedSummary.totalQty}</span> suất
                    {groupedSummary.cancelledQty > 0 && (
                      <span className="ml-2 text-rose-600 font-bold">(Đã trừ {groupedSummary.cancelledQty} suất QC hủy)</span>
                    )}{' '}
                    | Thành tiền: <span className="text-emerald-600 text-lg font-black">{formatMoney(groupedSummary.totalPrice)} đ</span>
                  </div>
                </div>
                <div className="overflow-x-auto w-full">
                  <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                    <thead className="bg-slate-50 border-b text-slate-600">
                      <tr>
                        <th className="px-4 py-2 font-semibold text-center w-12">STT</th>
                        <th className="px-4 py-2 font-semibold">Mã &amp; Định mức dinh dưỡng</th>
                        <th className="px-4 py-2 font-semibold">Tổ Bếp B1 phụ trách</th>
                        <th className="px-4 py-2 font-semibold text-center w-24">Số lượng</th>
                        <th className="px-4 py-2 font-semibold text-right w-32">Tổng tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {groupedSummary.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="px-4 py-2 text-center font-semibold text-slate-500">{idx + 1}</td>
                          <td className="px-4 py-2 font-medium text-slate-800">
                            <span className="font-mono font-bold text-amber-800 mr-2">[{row.code}]</span>
                            {row.nutrition}
                          </td>
                          <td className="px-4 py-2 text-xs font-bold text-sky-700">{row.station}</td>
                          <td className="px-4 py-2 text-center">
                            <span className="bg-blue-100 text-blue-800 font-black px-2 py-1 rounded-xl border border-blue-200">
                              {row.qty}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-right font-bold text-emerald-600">{formatMoney(row.total)}</td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                        <td colSpan="3" className="px-4 py-3 text-center uppercase text-slate-700">Tổng cộng thực tế</td>
                        <td className="px-4 py-3 text-center text-blue-700 text-base">{groupedSummary.totalQty}</td>
                        <td className="px-4 py-3 text-right text-emerald-600 text-base">{formatMoney(groupedSummary.totalPrice)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {!loading && filteredMeals.length > 0 && (
              <div className="mb-6">
                <HandoverAndLabelsPro
                  orders={meals}
                  adjustments={qcAdjustments}
                  orderDate={filterDate}
                  selectedDept={filterDept}
                  selectedSession={filterSession}
                  onHandoverSaved={fetchMeals}
                />
              </div>
            )}
          </>
        )}

        {showOrderModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden">
              <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
                <div>
                  <h3 className="font-bold text-base">
                    {editingId ? 'Cập nhật Y lệnh Bệnh lý' : 'Bổ sung Y lệnh / Phiếu thêm / Suất từ thiện /Tin nhắn Dinh Dưỡng'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Chế độ chèn nối thêm (Append) — Không xóa dữ liệu cũ · Tự động báo Telegram
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowOrderModal(false);
                    setParsedNutritionRows([]);
                    setModalPdfFiles([]);
                  }}
                  className="text-slate-300 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!editingId && (
                <div className="bg-slate-100 px-5 py-2.5 border-b border-slate-200 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setModalMode('SINGLE')}
                    className={`max-md:min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                      modalMode === 'SINGLE' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    1. Bổ sung Y lệnh
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('PDF_ADD')}
                    className={`max-md:min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                      modalMode === 'PDF_ADD' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    2. Phiếu thêm
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCharityForm((prev) => ({
                        ...prev,
                        order_date: prev.order_date || filterDate || todayIso(),
                      }));
                      setModalMode('CHARITY');
                    }}
                    className={`max-md:min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                      modalMode === 'CHARITY' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    3. Suất từ thiện
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('NUTRITION_MSG')}
                    className={`max-md:min-h-11 px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                      modalMode === 'NUTRITION_MSG' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    4. Tin nhắn Dinh Dưỡng
                  </button>
                </div>
              )}

              <div className="p-5 space-y-4 max-h-[76vh] overflow-y-auto">
                {(editingId || modalMode === 'SINGLE') && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Số phiếu</label>
                        <input aria-label="Số phiếu"
                          type="text"
                          className={INPUT_CLS + ' font-mono'}
                          value={form.ticket_number || ''}
                          onChange={(e) => setForm({ ...form, ticket_number: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Ngày ăn *</label>
                        <input aria-label="Ngày ăn"
                          type="date"
                          className={INPUT_CLS + ' font-bold'}
                          value={form.order_date || ''}
                          onChange={(e) => setForm({ ...form, order_date: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Khung giờ ăn *</label>
                        <select aria-label="Khung giờ ăn"
                          className={INPUT_CLS + ' font-semibold'}
                          value={form.meal_session || 'SESSION_03'}
                          onChange={(e) => {
                            const sessCode = e.target.value;
                            const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessCode);
                            setForm({ ...form, meal_session: sessCode, time: sessObj?.defaultTime || form.time });
                          }}
                        >
                          {CLINICAL_MEAL_SESSIONS.map((s) => (
                            <option key={s.sessionCode} value={s.sessionCode}>{s.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Khoa lâm sàng *</label>
                        <select aria-label="Khoa lâm sàng"
                          className={INPUT_CLS + ' font-semibold'}
                          value={form.dept}
                          onChange={(e) => setForm({ ...form, dept: e.target.value })}
                        >
                          {DEPARTMENT_ORDER.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Mã điều trị</label>
                        <input aria-label="Mã điều trị"
                          type="text"
                          className={INPUT_CLS + ' font-mono'}
                          value={form.patient_pid || ''}
                          onChange={(e) => setForm({ ...form, patient_pid: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Họ tên bệnh nhân *</label>
                        <input aria-label="Họ tên bệnh nhân"
                          type="text"
                          className={INPUT_CLS + ' font-bold uppercase'}
                          value={form.patient_name}
                          onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Buồng / Giường *</label>
                        <input aria-label="Buồng / Giường"
                          type="text"
                          className={INPUT_CLS}
                          value={form.bed}
                          onChange={(e) => setForm({ ...form, bed: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Mã chế độ ăn</label>
                        <select aria-label="Mã chế độ ăn"
                          className={INPUT_CLS + ' font-mono font-bold text-amber-900'}
                          value={form.hospital_diet_code || 'BT01-11'}
                          onChange={(e) => {
                            const code = e.target.value;
                            const meta = parseHospitalDietCode(code);
                            setForm({
                              ...form,
                              hospital_diet_code: code,
                              diet_code: `${code} (${meta.groupName})`,
                              unit_price: meta.unitPrice || form.unit_price,
                              notes: form.notes || meta.nutrition || '',
                            });
                          }}
                        >
                          {Object.keys(HOSPITAL_DIET_ITEMS).map((code) => (
                            <option key={code} value={code}>
                              {code} — {Number(HOSPITAL_DIET_ITEMS[code]?.unitPrice || 0).toLocaleString('vi-VN')}đ
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Số lượng</label>
                        <input aria-label="Số lượng"
                          type="number"
                          min="1"
                          className={INPUT_CLS + ' font-black text-center text-blue-800'}
                          value={form.quantity ?? 1}
                          onChange={(e) => setForm({ ...form, quantity: Math.max(1, Number(e.target.value) || 1) })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Đơn giá (đ)</label>
                        <input aria-label="Đơn giá (đ)"
                          type="number"
                          min="0"
                          step="100"
                          className={INPUT_CLS + ' font-bold text-right text-emerald-700'}
                          value={form.unit_price ?? 0}
                          onChange={(e) => setForm({ ...form, unit_price: Math.max(0, Number(e.target.value) || 0) })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Định mức dinh dưỡng / Ghi chú</label>
                      <textarea aria-label="Định mức dinh dưỡng / Ghi chú"
                        rows={2}
                        className={INPUT_CLS + ' text-xs'}
                        value={form.notes || ''}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {!editingId && modalMode === 'PDF_ADD' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-4">
                    <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-white p-4 flex items-center justify-between gap-3">
                      <div className="text-xs text-slate-700">
                        {modalPdfFiles.length > 0 ? (
                          <div>
                            <div className="font-bold text-emerald-800">Đã chọn {modalPdfFiles.length} file PDF:</div>
                            <div className="text-xs text-slate-600 mt-0.5 break-all">
                              {modalPdfFiles.map((f) => f.name).join(', ')}
                            </div>
                          </div>
                        ) : (
                          'Chưa chọn tệp PDF phiếu báo thêm (có thể chọn nhiều file cùng lúc).'
                        )}
                      </div>
                      <label className="cursor-pointer px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0">
                        Chọn file .pdf
                        <input aria-label="Chọn tệp"
                          type="file"
                          multiple
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => setModalPdfFiles(Array.from(e.target.files || []))}
                        />
                      </label>
                    </div>
                    {lastPdfBatch?.ids?.length > 0 && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-bold text-rose-900">Vừa nhập: {lastPdfBatch.label}</span>
                          <button
                            type="button"
                            onClick={handleDeleteLastPdfBatch}
                            disabled={deletingPdfBatch}
                            className="max-md:min-h-11 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0"
                          >
                            {deletingPdfBatch ? 'Đang xóa...' : 'Xóa lô vừa nhập'}
                          </button>
                        </div>
                        {lastPdfBatch.fileDetails?.length > 0 && (
                          <div className="grid grid-cols-1 gap-1 pt-1 border-t border-rose-200/70 text-xs text-rose-950">
                            {lastPdfBatch.fileDetails.map((fd, idxFd) => (
                              <div key={idxFd} className="flex flex-wrap items-center justify-between gap-2 bg-white/80 rounded-lg px-2.5 py-1">
                                <span className="font-semibold">
                                  {idxFd + 1}. {fd.fileName}
                                  {fd.department ? ` · ${fd.department}` : ''}
                                  {fd.orderDate ? ` (${formatDate(fd.orderDate)})` : ''}
                                </span>
                                <span className="font-mono font-bold text-emerald-700">
                                  {fd.rowCount} dòng · {fd.totalMeals} suất
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {pdfImportHistory.length > 0 && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">
                            Danh sách các file PDF đã thêm ({pdfImportHistory.reduce((s, b) => s + (b.fileDetails?.length || 0), 0)} tệp)
                          </span>
                          <button
                            type="button"
                            onClick={() => setPdfImportHistory([])}
                            className="text-xs text-slate-500 hover:text-rose-600 font-semibold"
                          >
                            Ẩn danh sách
                          </button>
                        </div>
                        <div className="max-h-44 overflow-y-auto divide-y divide-slate-100">
                          {pdfImportHistory.flatMap((batch) =>
                            (batch.fileDetails || []).map((fd, idxFile) => (
                              <div key={`${batch.batchId}-${idxFile}`} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-800 truncate flex items-center gap-1.5">
                                    <FileText className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    <span>{fd.fileName}</span>
                                  </div>
                                  <div className="text-xs text-slate-500 pl-5">
                                    {fd.department || 'Khoa lâm sàng'} · Ngày ăn: {formatDate(fd.orderDate)} · Nhập lúc {batch.importedAt}
                                  </div>
                                </div>
                                <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800 shrink-0">
                                  {fd.rowCount} dòng · {fd.totalMeals} suất
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!editingId && modalMode === 'CHARITY' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Ngày ăn *</label>
                        <input aria-label="Ngày ăn"
                          type="date"
                          className={INPUT_CLS + ' font-bold'}
                          value={charityForm.order_date || ''}
                          onChange={(e) => setCharityForm({ ...charityForm, order_date: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Khung giờ ăn *</label>
                        <select aria-label="Khung giờ ăn"
                          className={INPUT_CLS + ' font-semibold'}
                          value={charityForm.meal_session || 'SESSION_03'}
                          onChange={(e) => setCharityForm({ ...charityForm, meal_session: e.target.value })}
                        >
                          {CLINICAL_MEAL_SESSIONS.map((s) => (
                            <option key={s.sessionCode} value={s.sessionCode}>{s.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Nguồn tài trợ / Mạnh thường quân *</label>
                        <input aria-label="Nguồn tài trợ / Mạnh thường quân"
                          type="text"
                          placeholder="Tên đoàn / cá nhân từ thiện hoặc quỹ hỗ trợ..."
                          className={INPUT_CLS}
                          value={charityForm.sponsor_name || ''}
                          onChange={(e) => setCharityForm({ ...charityForm, sponsor_name: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Khoa lâm sàng *</label>
                        <select aria-label="Khoa lâm sàng"
                          className={INPUT_CLS + ' font-semibold'}
                          value={charityForm.dept}
                          onChange={(e) => setCharityForm({ ...charityForm, dept: e.target.value })}
                        >
                          {DEPARTMENT_ORDER.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Mã chế độ ăn</label>
                        <select aria-label="Mã chế độ ăn"
                          className={INPUT_CLS + ' font-mono font-bold text-amber-900'}
                          value={charityForm.hospital_diet_code || 'BT01-11'}
                          onChange={(e) => {
                            const code = e.target.value;
                            setCharityForm({
                              ...charityForm,
                              hospital_diet_code: code,
                            });
                          }}
                        >
                          {Object.keys(HOSPITAL_DIET_ITEMS).map((code) => (
                            <option key={code} value={code}>
                              {code} — {Number(HOSPITAL_DIET_ITEMS[code]?.unitPrice || 0).toLocaleString('vi-VN')}đ
                            </option>
                          ))}
                          <option value="TU_THIEN-COM">TU_THIEN-COM — Suất cơm từ thiện</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Số lượng *</label>
                        <input aria-label="Số lượng"
                          type="number"
                          min="1"
                          className={INPUT_CLS + ' font-black text-center text-blue-800'}
                          value={charityForm.quantity ?? 1}
                          onChange={(e) => setCharityForm({ ...charityForm, quantity: Math.max(1, Number(e.target.value) || 1) })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Đơn giá (đ)</label>
                        <input aria-label="Đơn giá (đ)"
                          type="number"
                          min="0"
                          step="100"
                          className={INPUT_CLS + ' font-bold text-right text-emerald-700'}
                          value={charityForm.unit_price ?? 0}
                          onChange={(e) => setCharityForm({ ...charityForm, unit_price: Math.max(0, Number(e.target.value) || 0) })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Ghi chú / Đối tượng nhận</label>
                      <textarea aria-label="Ghi chú / Đối tượng nhận"
                        rows={2}
                        placeholder="Ghi tên bệnh nhân khó khăn hoặc ghi chú phát suất..."
                        className={INPUT_CLS + ' text-xs'}
                        value={charityForm.notes || ''}
                        onChange={(e) => setCharityForm({ ...charityForm, notes: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {!editingId && modalMode === 'CHARITY' && (
                  <button
                    type="button"
                    onClick={handleSaveCharity}
                    disabled={charitySaving}
                    className="max-md:min-h-11 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" /> {charitySaving ? 'Đang lưu...' : 'Lưu & Báo Telegram'}
                  </button>
                )}

                {!editingId && modalMode === 'NUTRITION_MSG' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-2.5 space-y-1.5 text-xs">
                        <label className="block font-bold text-sky-950">
                          Tìm nhanh tên BN / mã ăn trong danh sách y lệnh ngày {formatDate(filterDate)}:
                        </label>
                        <input
                          type="text"
                          list="hnm-nutrition-diet-codes-list"
                          placeholder="Gõ tên BN hoặc mã ăn (VD: Bùi Văn Việt, GO01-11, BT01-11) để xem &amp; điền..."
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!val) return;
                            const foundOrder = (dateMeals || []).find(
                              (m) =>
                                !m.isAggregated &&
                                (String(m.patient_name || '').toLowerCase().includes(val.toLowerCase()) ||
                                  String(m.hospital_diet_code || '').toLowerCase().includes(val.toLowerCase()))
                            );
                            if (foundOrder) {
                              const sLabel =
                                CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === foundOrder.meal_session)?.label ||
                                foundOrder.meal_session ||
                                '';
                              setNutritionRawText((prev) => {
                                const snippet = `-1${foundOrder.hospital_diet_code || ''} ${sLabel} của BN ${foundOrder.patient_name}`;
                                return prev ? `${prev}\n${snippet}` : snippet;
                              });
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-sky-300 bg-white text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-none"
                        />
                        <datalist id="hnm-nutrition-diet-codes-list">
                          {(dateMeals || [])
                            .filter((m) => !m.isAggregated)
                            .slice(0, 80)
                            .map((m) => (
                              <option key={m.id} value={`${m.patient_name} (${m.hospital_diet_code})`}>
                                {m.patient_name} · {m.hospital_diet_code} · {m.room_bed || ''}
                              </option>
                            ))}
                          {Object.entries(HOSPITAL_DIET_ITEMS).map(([code, info]) => (
                            <option key={`diet-${code}`} value={code}>
                              {code} — {info.station}
                            </option>
                          ))}
                        </datalist>
                      </div>
                      <label className="block text-xs font-bold text-slate-700">
                        Dán tin nhắn báo hủy / bổ sung từ phòng Dinh Dưỡng:
                      </label>
                      <textarea aria-label="Dán tin nhắn báo hủy / bổ sung từ phòng Dinh Dưỡng"
                        rows={3}
                        placeholder="VD: -1BT01 bữa chiều của BN Tống Xuân Nghị..."
                        className={INPUT_CLS + ' text-xs'}
                        value={nutritionRawText}
                        onChange={(e) => setNutritionRawText(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleParseNutritionMessage}
                          className="max-md:min-h-11 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                        >
                          Bóc tách &amp; Đối khớp bảng y lệnh
                        </button>
                      </div>
                    </div>

                    {parsedNutritionRows.length > 0 && (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                          <div className="bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <span>Kết quả bóc tách ({parsedNutritionRows.length} mục)</span>
                              {parseTimestampLabel && <span className="font-mono text-xs text-sky-800">{parseTimestampLabel}</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setShowAddMissingPatient((v) => !v)}
                                className="max-md:min-h-11 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                              >
                                + Thêm BN thiếu
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setParsedNutritionRows([]);
                                  setEditingNutritionIndex(null);
                                  setTelegramPreviewText('');
                                }}
                                className="text-rose-600 hover:underline font-bold"
                              >
                                Xóa nháp
                              </button>
                            </div>
                          </div>

                          {showAddMissingPatient && (
                            <div className="bg-emerald-50/80 border-b border-emerald-200 p-3 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                              <input
                                type="text"
                                placeholder="Họ tên BN"
                                className="px-2.5 py-1.5 rounded-lg border bg-white font-bold uppercase"
                                value={extraPatientName}
                                onChange={(e) => setExtraPatientName(e.target.value)}
                              />
                              <input
                                type="text"
                                placeholder="Mã CĐ (VD: GO01)"
                                className="px-2.5 py-1.5 rounded-lg border bg-white font-mono font-bold uppercase"
                                value={extraPatientDietCode}
                                onChange={(e) => setExtraPatientDietCode(e.target.value)}
                              />
                              <select aria-label="Chọn giá trị lọc"
                                className="px-2.5 py-1.5 rounded-lg border bg-white font-semibold"
                                value={extraPatientSession}
                                onChange={(e) => setExtraPatientSession(e.target.value)}
                              >
                                {CLINICAL_MEAL_SESSIONS.map((s) => (
                                  <option key={s.sessionCode} value={s.sessionCode}>{s.label}</option>
                                ))}
                              </select>
                              <div className="flex gap-1.5">
                                <input
                                  type="number"
                                  className="w-16 px-2 py-1.5 rounded-lg border bg-white font-black text-center"
                                  value={extraPatientQty}
                                  onChange={(e) => setExtraPatientQty(Number(e.target.value) || -1)}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const cleanName = String(extraPatientName || '').trim().toUpperCase();
                                    if (!cleanName) return toast.warning('Nhập họ tên bệnh nhân.');
                                    const codeClean = String(extraPatientDietCode || 'BT01').trim().toUpperCase();
                                    const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === extraPatientSession);
                                    const signedVal = Number(extraPatientQty) || -1;
                                    const ordDate = filterDate || todayIso();
                                    const resolvedDept = matchHospitalDepartment('', filterDept);
                                    setParsedNutritionRows((prev) => [
                                      ...prev,
                                      {
                                        adjustment_date: ordDate,
                                        department_name: resolvedDept,
                                        meal_type: `${sessObj?.label || extraPatientSession} [${codeClean}]`,
                                        quantity: signedVal,
                                        reason: `[BỔ SUNG DÒNG THIẾU] BN: ${cleanName} · Mã: ${codeClean} · SL: ${signedVal > 0 ? `+${signedVal}` : signedVal}`,
                                        _meta: {
                                          dept: resolvedDept,
                                          actionType: signedVal >= 0 ? 'INCREASE' : 'DECREASE',
                                          dietCode: codeClean,
                                          sessionCode: extraPatientSession,
                                          sessionLabel: sessObj?.label || extraPatientSession,
                                          patientName: cleanName,
                                          qty: Math.abs(signedVal) || 1,
                                          signedQty: signedVal,
                                          orderDate: ordDate,
                                          matchedOrderId: null,
                                        },
                                      },
                                    ]);
                                    setExtraPatientName('');
                                    setShowAddMissingPatient(false);
                                  }}
                                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                                >
                                  Thêm
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="max-h-60 overflow-y-auto divide-y text-xs">
                            {parsedNutritionRows.map((r, i) => {
                              const m = r._meta || {};
                              const isEditingThis = editingNutritionIndex === i;
                              return (
                                <div key={i} className="px-3 py-2 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setParsedNutritionRows((prev) => prev.filter((_, idx) => idx !== i));
                                          if (editingNutritionIndex === i) setEditingNutritionIndex(null);
                                        }}
                                        className="max-md:min-h-11 max-md:min-w-11 p-1 rounded text-rose-600 hover:bg-rose-50"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                      <span className="font-bold text-slate-800">#{i + 1} · {m.patientName}</span>
                                      <span className="text-slate-500">({m.dept} · {m.sessionLabel})</span>
                                      <span
                                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold border ${
                                          m.matchedOrderId
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`}
                                      >
                                        {m.matchedOrderId
                                          ? m.statusNote ||
                                            `Khớp lệnh · Trùng tên BN · ${m.dietCode || ''} · ${m.sessionLabel || ''}`
                                          : m.statusNote || 'Lỗi không có danh sách'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 font-mono">
                                      <span className="font-bold text-amber-800">{m.dietCode}</span>
                                      <span className={`font-black ${(m.signedQty || 0) < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                                        {(m.signedQty || 0) > 0 ? `+${m.signedQty}` : m.signedQty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setEditingNutritionIndex(isEditingThis ? null : i)}
                                        className="max-md:min-h-11 px-2 py-0.5 rounded border bg-white text-xs font-bold"
                                      >
                                        {isEditingThis ? 'Xong' : 'Sửa'}
                                      </button>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 pl-7 pt-1">
                                    <span className="text-xs font-semibold text-slate-600">Đổi mã ăn:</span>
                                    <input
                                      type="text"
                                      list="hnm-nutrition-diet-codes-list"
                                      value={m.dietCode || ''}
                                      placeholder="Gõ tên/mã CĐ..."
                                      onChange={(e) => {
                                        const val = e.target.value.toUpperCase();
                                        setParsedNutritionRows((prev) => {
                                          const nextList = prev.map((item, idx) => {
                                            if (idx !== i) return item;
                                            const curM = item._meta || {};
                                            const matched = matchOrderForPatientSession({
                                              patientName: curM.patientName || '',
                                              dietCode: val,
                                              sessionCode: curM.sessionCode || 'SESSION_05',
                                              deptName: curM.dept || filterDept,
                                              orderDate: curM.orderDate || filterDate || todayIso(),
                                            });
                                            const isMatched = Boolean(matched?.id);
                                            const sLabel = curM.sessionLabel || '';
                                            const sQty = Number(curM.signedQty ?? item.quantity ?? -1);
                                            return {
                                              ...item,
                                              meal_type: `${sLabel}${val ? ` [${val}]` : ''}`,
                                              reason: `[TIN NHẮN DD · ${sLabel}] BN: ${curM.patientName || ''} · Mã: ${val} · SL: ${sQty > 0 ? `+${sQty}` : sQty}`,
                                              _meta: {
                                                ...curM,
                                                dietCode: val,
                                                matchedOrderId: isMatched ? matched.id : null,
                                                matchedOrderCurrentQty: isMatched ? Number(matched.quantity) || 0 : 0,
                                                matchedOrderNotes: isMatched ? matched.notes || '' : '',
                                                statusNote: isMatched
                                                  ? `Khớp lệnh · ${val} · ${sLabel}`
                                                  : `Đã đổi mã: ${val || '---'}`,
                                              },
                                            };
                                          });
                                          setTelegramPreviewText(
                                            buildMultiSessionTelegramText({
                                              rows: nextList,
                                              rawText: nutritionRawText,
                                              orderDate: filterDate || todayIso(),
                                              sessionCodes: Array.from(new Set(nextList.map((x) => x._meta?.sessionCode).filter(Boolean))),
                                              resolvedDept: nextList[0]?._meta?.dept || filterDept,
                                            })
                                          );
                                          return nextList;
                                        });
                                      }}
                                      className="w-44 px-2 py-1 rounded-lg border border-amber-300 bg-amber-50/50 text-xs font-mono font-bold text-amber-950 focus:border-amber-500 focus:outline-none"
                                    />
                                    <datalist id="hnm-nutrition-diet-codes-list">
                                      {Object.entries(HOSPITAL_DIET_ITEMS).map(([code, info]) => (
                                        <option key={code} value={code}>
                                          {code} — {info.station}
                                        </option>
                                      ))}
                                    </datalist>
                                  </div>
                                  {isEditingThis && (
                                    <div className="grid grid-cols-3 gap-2 pl-7">
                                      <input
                                        type="text"
                                        className="px-2 py-1 border rounded text-xs font-bold"
                                        value={m.patientName || ''}
                                        onChange={(e) => {
                                          const val = e.target.value.toUpperCase();
                                          setParsedNutritionRows((prev) =>
                                            prev.map((item, idx) => (idx === i ? { ...item, _meta: { ...item._meta, patientName: val } } : item))
                                          );
                                        }}
                                      />
                                      <input
                                        type="text"
                                        className="px-2 py-1 border rounded text-xs font-mono font-bold"
                                        value={m.dietCode || ''}
                                        onChange={(e) => {
                                          const val = e.target.value.toUpperCase();
                                          setParsedNutritionRows((prev) =>
                                            prev.map((item, idx) => (idx === i ? { ...item, _meta: { ...item._meta, dietCode: val } } : item))
                                          );
                                        }}
                                      />
                                      <input
                                        type="number"
                                        className="px-2 py-1 border rounded text-xs font-bold text-center"
                                        value={m.signedQty ?? -1}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          setParsedNutritionRows((prev) =>
                                            prev.map((item, idx) =>
                                              idx === i
                                                ? { ...item, quantity: val, _meta: { ...item._meta, signedQty: val, qty: Math.abs(val) || 1, actionType: val >= 0 ? 'INCREASE' : 'DECREASE' } }
                                                : item
                                            )
                                          );
                                        }}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-sky-900 mb-1">
                            Chỉnh sửa nội dung tin nhắn trước khi gửi Telegram:
                          </label>
                          <textarea aria-label="Chỉnh sửa nội dung tin nhắn trước khi gửi Telegram"
                            rows={5}
                            className={INPUT_CLS + ' font-mono text-xs'}
                            value={telegramPreviewText}
                            onChange={(e) => setTelegramPreviewText(e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    {lastNutritionSnapshot && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-rose-900">Đã thực thi: {lastNutritionSnapshot.label}</span>
                        <button
                          type="button"
                          onClick={handleRestoreLastNutritionSnapshot}
                          disabled={restoringSnapshot}
                          className="max-md:min-h-11 px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${restoringSnapshot ? 'animate-spin' : ''}`} />
                          {restoringSnapshot ? 'Đang phục hồi...' : 'Phục hồi lệnh vừa gửi'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowOrderModal(false);
                    setParsedNutritionRows([]);
                    setModalPdfFiles([]);
                  }}
                  className="max-md:min-h-11 px-4 py-2 border rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Hủy
                </button>

                {(editingId || modalMode === 'SINGLE') && (
                  <button
                    type="button"
                    onClick={handleSave}
                    className="max-md:min-h-11 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" /> Lưu &amp; Báo Telegram
                  </button>
                )}

                {!editingId && modalMode === 'PDF_ADD' && (
                  <button
                    type="button"
                    onClick={handleImportMultiPdfInModal}
                    disabled={modalPdfFiles.length === 0 || modalPdfBusy}
                    className="max-md:min-h-11 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" /> {modalPdfBusy ? 'Đang nhập...' : 'Chèn nối thêm các PDF & Báo Telegram'}
                  </button>
                )}

                {!editingId && modalMode === 'NUTRITION_MSG' && (
                  <button
                    type="button"
                    onClick={() => {
                      const hasErrorRow = parsedNutritionRows.some((r) => !r._meta?.matchedOrderId);
                      if (hasErrorRow) {
                        toast.error('Có dòng ghi chú "Lỗi không có danh sách" — không thể Lưu tin nhắn & Báo Telegram để tránh làm nhiễu Bếp B1.');
                        return;
                      }
                      handleConfirmNutritionInsert();
                    }}
                    disabled={
                      parsedNutritionRows.length === 0 ||
                      nutritionSaving ||
                      parsedNutritionRows.some((r) => !r._meta?.matchedOrderId)
                    }
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckCircle className="w-4 h-4" /> {nutritionSaving ? 'Đang lưu...' : 'Lưu tin nhắn & Báo Telegram'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <DeliveryHandoverInfoModal
          meal={selectedDeliveryMeal}
          handoverSlips={handoverSlips}
          qcAdjustments={qcAdjustments}
          filterDate={filterDate}
          formatDate={formatDate}
          onClose={() => setSelectedDeliveryMeal(null)}
        />

        {deliveryOrder && (
          <SablDeliveryDialog
            order={deliveryOrder}
            onClose={() => setDeliveryOrder(null)}
            onUpdated={fetchMeals}
          />
        )}

        {swapDietMeal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight className="w-5 h-5 text-amber-600" />
                  <h3 className="text-base font-bold text-slate-800">Chuyển mã ăn bệnh lý</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSwapDietMeal(null)}
                  className="max-md:min-h-11 max-md:min-w-11 p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <div className="font-bold text-slate-900 text-sm">
                  {swapDietMeal.patient_name} · <span className="font-mono text-amber-800">{swapDietMeal.hospital_diet_code}</span>
                </div>
                <div className="text-slate-600">{swapDietMeal.department} · {swapDietMeal.room_bed}</div>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mã suất ăn mới (nhập mã như 4D 40 / BT01-11 hoặc chọn danh mục) *
                  </label>
                  <input
                    type="text"
                    list="hnm-swap-diet-codes-list"
                    value={swapDietCode}
                    onChange={(e) => setSwapDietCode(e.target.value)}
                    placeholder="VD: BT01-11 hoặc 4D 40..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                  <datalist id="hnm-swap-diet-codes-list">
                    {Object.entries(HOSPITAL_DIET_ITEMS).map(([code, info]) => (
                      <option key={code} value={code}>
                        {code} — {info.station}
                      </option>
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Buồng / Giường (cập nhật nếu chuyển buồng/giường)
                  </label>
                  <input aria-label="Buồng / Giường (cập nhật nếu chuyển buồng/giường)"
                    type="text"
                    value={swapRoomBed}
                    onChange={(e) => setSwapRoomBed(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ghi chú chuyển mã ăn
                  </label>
                  <input aria-label="Ghi chú chuyển mã ăn"
                    type="text"
                    value={swapNote}
                    onChange={(e) => setSwapNote(e.target.value)}
                    placeholder="VD: Chuyển sang 4D 40 theo phiếu/báo ăn..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setSwapDietMeal(null)}
                  className="max-md:min-h-11 px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSwapDiet}
                  disabled={swapSaving}
                  className="max-md:min-h-11 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {swapSaving ? 'Đang lưu...' : 'Xác nhận chuyển mã'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
