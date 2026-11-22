import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Syringe, CheckCircle, Plus, Search, Printer, ClipboardCheck,
  X, Save, Truck, FileText, Upload, Receipt, Trash2,
  RefreshCw, FileSpreadsheet, Lock, Tag, Link2, AlertTriangle, ExternalLink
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
import {
  normalizeVietnameseName,
  matchHospitalDepartment,
  buildDefaultTelegramSummary,
  parseNutritionMessageRows,
} from './nutritionMessageParser.mjs';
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

const TELEGRAM_BOT_TOKEN = '9206754591:AAGmpzpvMWEbTErWF9Eu4By7Y-3AMVF2dak';
const TELEGRAM_CHAT_ID = '-5454686912';

const formatDate = (dateString) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return dateString;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const formatMoney = (amount) => Number(amount || 0).toLocaleString('vi-VN');

const isAutoFallbackLot = (lot) => {
  const code = String(lot?.batch_code || '').trim();
  if (lot?.lot_source_type === 'AUTO_FALLBACK') return true;
  return /^LOT-\d{8}-\d+$/i.test(code);
};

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

export default function ClinicalMealsManager() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [reconciliation, setReconciliation] = useState(null);
  const [qcAdjustments, setQcAdjustments] = useState([]);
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
  const [swapFilterType, setSwapFilterType] = useState('ALL');
  const [ccpLogs, setCcpLogs] = useState([]);
  const [threeStepLogs, setThreeStepLogs] = useState([]);
  const [qaLoadingExtras, setQaLoadingExtras] = useState(false);

  const [productionBatches, setProductionBatches] = useState([]);
  const [batchLots, setBatchLots] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [realLotCode, setRealLotCode] = useState('');
  const [realMaterialName, setRealMaterialName] = useState('');
  const [realLotQty, setRealLotQty] = useState(10);
  const [realLotUnit, setRealLotUnit] = useState('kg');
  const [traceLotFilter, setTraceLotFilter] = useState('ALL');
  const [linkingLot, setLinkingLot] = useState(false);
  const lotCodeInputRef = useRef(null);
  const lotAssignBoxRef = useRef(null);

  const [swapAlertType, setSwapAlertType] = useState('ĐỔI MÓN');
  const [swapAlertDept, setSwapAlertDept] = useState(DEPARTMENT_ORDER[0]);
  const [swapAlertSession, setSwapAlertSession] = useState('SESSION_05');
  const [swapAlertDietCode, setSwapAlertDietCode] = useState('BT01');
  const [swapAlertQty, setSwapAlertQty] = useState(0);
  const [swapAlertContent, setSwapAlertContent] = useState('');
  const [savingSwapAlert, setSavingSwapAlert] = useState(false);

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

const fetchBatchTraceData = useCallback(async () => {
    try {
      const [pbRes, hbRes] = await Promise.all([
        supabase
          .from('production_batches')
          .select('batch_id, dish_name, batch_date, therapeutic_meal_session, therapeutic_diet_code, status')
          .order('batch_date', { ascending: false })
          .limit(300),
        supabase
          .from('hnm_batches')
          .select('batch_id, batch_code, batch_type, lot_source_type, production_batch_id, quantity_in, quantity_remaining, unit, inbound_date, material_name')
          .order('inbound_date', { ascending: false })
          .limit(400),
      ]);
      if (!pbRes.error) setProductionBatches(pbRes.data || []);
      if (!hbRes.error) setBatchLots(hbRes.data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách mẻ / mã lô:', err);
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
    } catch (err) {
      console.error('Lỗi tải biến động QC / biên bản giao nhận:', err);
    }
  }, []);

  const fetchQaQualityLogs = useCallback(async (targetDate) => {
    setQaLoadingExtras(true);
    try {
      const [ccpRes, inspRes] = await Promise.all([
        supabase
          .from('hnm_cooking_ccp_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('hnm_three_step_inspections')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      const ccpRows = ccpRes.error ? [] : ccpRes.data || [];
      const inspRows = inspRes.error ? [] : inspRes.data || [];

      setCcpLogs(
        targetDate
          ? ccpRows.filter((r) => !r.created_at || String(r.created_at).slice(0, 10) === targetDate)
          : ccpRows
      );
      setThreeStepLogs(
        targetDate
          ? inspRows.filter((r) => !r.created_at || String(r.created_at).slice(0, 10) === targetDate)
          : inspRows
      );
    } catch (err) {
      console.error('Lỗi tải dữ liệu QA CCP/Kiểm thực:', err);
    } finally {
      setQaLoadingExtras(false);
    }
  }, []);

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
      await Promise.all([fetchQcAdjustments(filterDate), fetchQaQualityLogs(filterDate), fetchBatchTraceData()]);
    } catch (error) {
      setFetchError(error.message);
    } finally {
      setLoading(false);
    }
  }, [fetchQcAdjustments, fetchQaQualityLogs, fetchBatchTraceData, filterDate]);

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

  const lotsByBatchId = useMemo(() => {
    const map = {};
    (batchLots || []).forEach((lot) => {
      if (!lot.production_batch_id) return;
      if (!map[lot.production_batch_id]) {
        map[lot.production_batch_id] = {
          allLots: [],
          realLots: [],
          autoLots: [],
        };
      }
      const entry = {
        ...lot,
        isAuto: isAutoFallbackLot(lot),
      };
      map[lot.production_batch_id].allLots.push(entry);
      if (entry.isAuto) {
        map[lot.production_batch_id].autoLots.push(entry);
      } else {
        map[lot.production_batch_id].realLots.push(entry);
      }
    });
    return map;
  }, [batchLots]);

  const batchOptionsForSelect = useMemo(() => {
    const pbMap = new Map();
    (productionBatches || []).forEach((pb) => {
      pbMap.set(pb.batch_id, pb);
    });

    const dateFiltered = (meals || []).filter(
      (m) => (!filterDate || m.order_date === filterDate) && m.production_batch_id
    );

    const uniqueIds = [];
    const seen = new Set();

    dateFiltered.forEach((m) => {
      if (!seen.has(m.production_batch_id)) {
        seen.add(m.production_batch_id);
        uniqueIds.push(m.production_batch_id);
      }
    });

    if (uniqueIds.length === 0) {
      (productionBatches || []).slice(0, 60).forEach((pb) => {
        if (!seen.has(pb.batch_id)) {
          seen.add(pb.batch_id);
          uniqueIds.push(pb.batch_id);
        }
      });
    }

    return uniqueIds.map((id) => {
      const pb = pbMap.get(id);
      const sampleOrder = dateFiltered.find((m) => m.production_batch_id === id);
      const sessCode = pb?.therapeutic_meal_session || sampleOrder?.meal_session || '';
      const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessCode);
      const hourLbl = sessObj ? `${sessObj.hourCode}h` : sessCode || 'Ca';
      const dietLbl = pb?.therapeutic_diet_code || pb?.dish_name || sampleOrder?.hospital_diet_code || 'Mẻ nấu';
      const dateLbl = pb?.batch_date || sampleOrder?.order_date || filterDate || '';
      const lotInfo = lotsByBatchId[id] || { allLots: [], realLots: [], autoLots: [] };
      const realText =
        lotInfo.realLots.length > 0
          ? `Lô thật: ${lotInfo.realLots.map((l) => l.batch_code).join(', ')}`
          : 'Chưa có lô thật';
      const autoText =
        lotInfo.autoLots.length > 0
          ? ` · Tạm: ${lotInfo.autoLots.map((l) => l.batch_code).join(', ')}`
          : '';
      return {
        batch_id: id,
        label: `${dateLbl} · ${hourLbl} · ${dietLbl} [${realText}${autoText}]`,
        lotInfo,
      };
    });
  }, [productionBatches, meals, filterDate, lotsByBatchId]);

  useEffect(() => {
    if (!selectedBatchId && batchOptionsForSelect.length > 0) {
      setSelectedBatchId(batchOptionsForSelect[0].batch_id);
    }
  }, [batchOptionsForSelect, selectedBatchId]);

const handleSelectRowToAssignLot = useCallback(
    (row) => {
      if (!row) return;
      setQaTab('TRACEABILITY');

      if (row.production_batch_id) {
        setSelectedBatchId(row.production_batch_id);
        const lotInfo = lotsByBatchId[row.production_batch_id];
        const existingReal = lotInfo?.realLots?.[0];
        if (existingReal) {
          setRealLotCode(existingReal.batch_code || '');
          const fromCol = String(existingReal.material_name || '').trim();
          const fromNote = String(existingReal.notes || '').match(/NVL:\s*(.+)/i)?.[1]?.trim() || '';
          setRealMaterialName(fromCol || fromNote || row.hospital_diet_code || row.diet_code || '');
        } else {
          setRealLotCode('');
          setRealMaterialName(row.hospital_diet_code || row.diet_code || '');
        }
        toast.info(
          `Đã chọn mẻ cho ${row.patient_name} (${row.hospital_diet_code || ''}). Nhập mã lô thực tế & tên nguyên liệu rồi bấm Gắn / Cập nhật mã lô.`
        );
      } else {
        setRealMaterialName(row.hospital_diet_code || row.diet_code || '');
        toast.warning(
          `Dòng của ${row.patient_name} chưa có production_batch_id. Vui lòng chọn mẻ chế biến trong danh sách.`
        );
      }
      setTimeout(() => {
        lotAssignBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        lotCodeInputRef.current?.focus();
      }, 80);
    },
    [lotsByBatchId]
  );

  const handleLinkRealLot = async (e) => {
    e.preventDefault();
    const cleanCode = String(realLotCode || '').trim();
    const cleanMaterial = String(realMaterialName || '').trim();
    if (!selectedBatchId) {
      toast.warning('Vui lòng chọn mẻ chế biến (production_batch_id).');
      return;
    }
    if (!cleanCode) {
      toast.warning('Vui lòng nhập mã lô nguyên liệu thực tế.');
      lotCodeInputRef.current?.focus();
      return;
    }

    setLinkingLot(true);
    try {
      const qtyVal = Math.max(0.001, Number(realLotQty) || 10);
      const unitVal = String(realLotUnit || 'kg').trim() || 'kg';
      const inboundVal = filterDate || todayIso();

      const { error } = await supabase.rpc('link_real_batch_to_production', {
        p_production_batch_id: selectedBatchId,
        p_real_batch_code: cleanCode,
        p_qty: qtyVal,
        p_unit: unitVal,
        p_inbound_date: inboundVal,
        p_material_name: cleanMaterial || null,
      });

      if (error) {
        const { error: upsertErr } = await supabase
          .from('hnm_batches')
          .upsert(
            [
              {
                batch_code: cleanCode,
                batch_type: 'NVL',
                lot_source_type: 'REAL_INPUT',
                quantity_in: qtyVal,
                quantity_remaining: qtyVal,
                unit: unitVal,
                inbound_date: inboundVal,
                production_batch_id: selectedBatchId,
                material_name: cleanMaterial || null,
              },
            ],
            { onConflict: 'batch_code' }
          );
        if (upsertErr) throw upsertErr;
      }

      const { error: ingErr } = await supabase
        .from('hnm_batch_ingredients')
        .insert([
          {
            production_batch_id: selectedBatchId,
            batch_code: cleanCode,
            material_name: cleanMaterial || cleanCode,
            lot_source_type: 'REAL_INPUT',
            qty_used: qtyVal,
            unit: unitVal,
          },
        ]);

      if (ingErr && String(ingErr.code) !== '23505') {
        throw ingErr;
      }

      if (ingErr && String(ingErr.code) === '23505') {
        await supabase
          .from('hnm_batch_ingredients')
          .update({
            material_name: cleanMaterial || cleanCode,
            lot_source_type: 'REAL_INPUT',
            qty_used: qtyVal,
            unit: unitVal,
          })
          .eq('production_batch_id', selectedBatchId)
          .ilike('batch_code', cleanCode);
      }

      toast.success(
        `Đã gắn lô ${cleanCode}${cleanMaterial ? ` (${cleanMaterial})` : ''} vào mẻ chế biến (giữ nguyên dấu vết lô cũ)!`
      );
      setRealLotCode('');
      setRealMaterialName('');
      await fetchBatchTraceData();
    } catch (err) {
      toast.error('Lỗi gắn mã lô: ' + (err?.message || 'Không xác định'));
    } finally {
      setLinkingLot(false);
    }
  };
  const sendTelegramRawMessage = async (customText) => {
    try {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: customText,
          parse_mode: 'Markdown',
        }),
      });
    } catch (err) {
      console.error('Lỗi gửi Telegram:', err);
    }
  };

  const sendTelegramOrderAlert = async ({ orderDate, ...rest }) => {
    await sendTelegramRawMessage(
      buildDefaultTelegramSummary({
        ...rest,
        orderDateStr: formatDate(orderDate),
      })
    );
  };

const handleCreateThreePartyAlert = async (e) => {
    e.preventDefault();
    const contentClean = String(swapAlertContent || '').trim();
    if (!contentClean) {
      toast.warning('Nhập nội dung cảnh báo đổi món / đổi nguyên liệu.');
      return;
    }

    const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === swapAlertSession);
    const sessLabel = sessObj?.label || swapAlertSession;
    const codeClean = String(swapAlertDietCode || '').trim().toUpperCase();
    const qtyNum = Number(swapAlertQty) || 0;
    const targetDept = swapAlertDept === 'ALL' ? DEPARTMENT_ORDER[0] : swapAlertDept;
    const targetDate = filterDate || todayIso();

    setSavingSwapAlert(true);
    try {
      const payload = {
        adjustment_date: targetDate,
        department_name: targetDept,
        meal_type: `${sessLabel}${codeClean ? ` [${codeClean}]` : ''} · ${swapAlertType}`,
        quantity: qtyNum,
        reason: `[CẢNH BÁO 3 BÊN - ${swapAlertType}]${codeClean ? ` Mã: ${codeClean} ·` : ''} ${contentClean}`,
      };

      const { error } = await supabase.from('hnm_meal_adjustments').insert([payload]);
      if (error) throw error;

      await sendTelegramRawMessage(
        `*[CẢNH BÁO 3 BÊN: ${swapAlertType}]*\n` +
        `📅 *Ngày:* ${formatDate(targetDate)} · *Khung:* ${sessLabel}\n` +
        `🏥 *Khoa:* ${targetDept}${codeClean ? ` · *Mã CĐ:* \`${codeClean}\`` : ''}\n` +
        `📢 *Nội dung:* ${contentClean}`
      );

      toast.success('Đã phát cảnh báo 3 bên (QA – Bếp – Giao nhận) & gửi Telegram!');
      setSwapAlertContent('');
      setSwapAlertQty(0);
      await fetchMeals();
    } catch (err) {
      toast.error('Lỗi gửi cảnh báo 3 bên: ' + (err?.message || 'Không xác định'));
    } finally {
      setSavingSwapAlert(false);
    }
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

  const filteredThreePartyAlerts = useMemo(() => {
    const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === filterSession);
    return (qcAdjustments || [])
      .filter((adj) => {
        if (filterDate && adj.adjustment_date && adj.adjustment_date !== filterDate) return false;
        if (filterDept !== 'ALL' && adj.department_name && adj.department_name !== filterDept) return false;
        if (filterSession !== 'ALL') {
          const hay = `${adj.meal_type || ''} ${adj.reason || ''}`.toUpperCase();
          if (
            sessObj &&
            !hay.includes(filterSession.toUpperCase()) &&
            !hay.includes(String(sessObj.hourCode || '')) &&
            !hay.includes(String(sessObj.label || '').toUpperCase())
          ) {
            return false;
          }
        }
        const hayText = `${adj.meal_type || ''} ${adj.reason || ''}`.toLowerCase();
        const isSwap =
          hayText.includes('đổi món') ||
          hayText.includes('đổi nguyên liệu') ||
          hayText.includes('thay thế') ||
          hayText.includes('swap') ||
          Number(adj.quantity) === 0;
        if (swapFilterType === 'SWAP' && !isSwap) return false;
        if (swapFilterType === 'QTY_CHANGE' && isSwap) return false;
        return true;
      })
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  }, [qcAdjustments, filterDate, filterDept, filterSession, swapFilterType]);

  const traceabilityRows = useMemo(() => {
    const kw = searchTerm.trim().toLowerCase();
    return sessionMeals
      .filter((m) => {
        if (filterDept !== 'ALL' && m.dept !== filterDept) return false;
        const lotInfo = lotsByBatchId[m.production_batch_id] || { allLots: [], realLots: [], autoLots: [] };
        if (traceLotFilter === 'HAS_REAL_LOT' && lotInfo.realLots.length === 0) return false;
        if (traceLotFilter === 'MISSING_REAL_LOT' && lotInfo.realLots.length > 0) return false;

        const lotCodesStr = lotInfo.allLots.map((l) => l.batch_code || '').join(' ').toLowerCase();
        if (!kw) return true;
        return (
          String(m.patient_name || '').toLowerCase().includes(kw) ||
          String(m.patient_pid || '').toLowerCase().includes(kw) ||
          String(m.hospital_diet_code || '').toLowerCase().includes(kw) ||
          String(m.dept || '').toLowerCase().includes(kw) ||
          String(m.room_bed || '').toLowerCase().includes(kw) ||
          String(m.production_batch_id || '').toLowerCase().includes(kw) ||
          lotCodesStr.includes(kw)
        );
      })
      .map((m) => {
        const dietMeta = parseHospitalDietCode(m.hospital_diet_code || m.diet_code || 'BT01');
        const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === m.meal_session);
        const matchingAdj = (qcAdjustments || []).filter(
          (a) =>
            (!filterDate || a.adjustment_date === filterDate) &&
            (!a.department_name || a.department_name === m.dept) &&
            String(a.reason || '').toLowerCase().includes(String(m.patient_name || '').toLowerCase())
        );
        const matchingSlip = (handoverSlips || []).find(
          (s) =>
            (!filterDate || s.handover_date === filterDate) &&
            s.department_name === m.dept &&
            (!s.meal_session || s.meal_session === m.meal_session || s.meal_session === 'ALL_SLOTS')
        );
        const lotInfo = lotsByBatchId[m.production_batch_id] || { allLots: [], realLots: [], autoLots: [] };
        return {
          ...m,
          sessionShort: sessObj ? `${sessObj.hourCode}h` : m.meal_session,
          stationName: dietMeta.station || 'Tổ Bếp Bệnh lý',
          allLots: lotInfo.allLots,
          realLots: lotInfo.realLots,
          autoLots: lotInfo.autoLots,
          hasAdj: matchingAdj.length > 0,
          handoverInfo: matchingSlip
            ? `${matchingSlip.actual_time || ''} · Giao: ${matchingSlip.delivered_by || '---'} · Nhận: ${matchingSlip.received_by || '---'}`
            : m.status === 'DELIVERED'
              ? 'Đã giao (chưa ghi biên bản)'
              : 'Chưa bàn giao',
        };
      });
  }, [sessionMeals, filterDept, searchTerm, qcAdjustments, handoverSlips, filterDate, lotsByBatchId, traceLotFilter]);

  const traceabilityStats = useMemo(() => {
    let withReal = 0;
    let missingReal = 0;
    sessionMeals.forEach((m) => {
      if (filterDept !== 'ALL' && m.dept !== filterDept) return;
      const lotInfo = lotsByBatchId[m.production_batch_id] || { realLots: [] };
      if (lotInfo.realLots.length > 0) withReal += 1;
      else missingReal += 1;
    });
    return { withReal, missingReal, total: withReal + missingReal };
  }, [sessionMeals, filterDept, lotsByBatchId]);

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
      await supabase.from('hnm_meal_adjustments').delete().eq('adjustment_date', filterDate);
      return;
    }
    const removedNames = new Set(
      removedMeals
        .filter((m) => !m.isAggregated && m.patient_name)
        .map((m) => normalizeVietnameseName(m.patient_name))
    );
    const targetDate = filterDate || removedMeals[0]?.order_date;
    if (!targetDate || removedNames.size === 0) return;

    const { data: adjList } = await supabase
      .from('hnm_meal_adjustments')
      .select('id, reason')
      .eq('adjustment_date', targetDate);

    const idsToDrop = (adjList || [])
      .filter((a) => {
        const normR = normalizeVietnameseName(a.reason || '');
        return Array.from(removedNames).some((nm) => nm && normR.includes(nm));
      })
      .map((a) => a.id);

    if (idsToDrop.length > 0) {
      await supabase.from('hnm_meal_adjustments').delete().in('id', idsToDrop);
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

    if (!window.confirm(msg)) return;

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
    if (!window.confirm('Xóa y lệnh này và đồng bộ biến động liên quan ở Bếp B1 / Điều chỉnh?')) return;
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
      } else if (lowerName.endsWith('.pdf')) {
        throw new Error('File PDF lẻ vui lòng nhập qua nút "+ Thêm Y lệnh" -> tab "2. Nhập PDF phiếu thêm".');
      } else {
        throw new Error('Định dạng chưa hỗ trợ. Vui lòng chọn file .zip hoặc Excel (.xlsx/.xls/.csv).');
      }

      if (!recordsToInsert.length) {
        throw new Error('Không có dòng y lệnh hợp lệ để nhập.');
      }

      // Tự động lọc trùng trước khi insert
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
      if (qty <= 0) {
        cancelledQty += Number(m.original_quantity || 1);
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

  const handleParseNutritionMessage = () => {
    const res = parseNutritionMessageRows({
      rawText: nutritionRawText,
      dateMeals,
      orderDate: filterDate || todayIso(),
      orderDateFormatted: formatDate(filterDate || todayIso()),
      filterDept,
      filterSession,
      defaultSessionCode: 'SESSION_05',
    });

    if (res.error) {
      if (res.error.includes('dán tin nhắn')) toast.warning(res.error);
      else toast.error(res.error);
      return;
    }

    setParseTimestampLabel(
      new Date().toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    );
    setShowAddMissingPatient(false);
    setParsedNutritionRows(res.rows);
    setEditingNutritionIndex(null);
    setTelegramPreviewText(res.telegramText);
    toast.success(`Đã bóc tách ${res.rows.length} mục.`);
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
          const nextQty = Math.max(0, prevQty + (Number(m.signedQty) || 0));
          const updatedNotes = `[DD ${nowStr}: ${m.signedQty > 0 ? `+${m.signedQty}` : m.signedQty} suất] ${m.matchedOrderNotes || ''}`.trim();

          const { data: fullRowData } = await supabase
            .from('hnm_therapeutic_orders')
            .select('*')
            .eq('id', m.matchedOrderId)
            .single();

          const wasDeleted = m.actionType === 'DECREASE' || nextQty <= 0;
          orderBackups.push({
            id: m.matchedOrderId,
            quantity: prevQty,
            notes: m.matchedOrderNotes || '',
            fullRow: fullRowData || null,
            wasDeleted,
          });

          if (wasDeleted) {
            const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', m.matchedOrderId);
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
            patient_pid: `DD-${Date.now().toString().slice(-6)}`,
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

      setLastNutritionSnapshot({
        orderBackups,
        insertedOrderIds,
        adjustmentIds: (insAdj || []).map((x) => x.id).filter(Boolean),
        label: `${parsedNutritionRows.length} mục (${parsedNutritionRows.map((r) => r._meta?.patientName).join(', ')})`,
      });

      if (telegramPreviewText?.trim()) {
        await sendTelegramRawMessage(telegramPreviewText.trim());
      }

      toast.success('Đã cập nhật bảng y lệnh & gửi Telegram!');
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
          const { error } = await supabase
            .from('hnm_therapeutic_orders')
            .update({ quantity: item.quantity, notes: item.notes })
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

      setLastPdfBatch({
        batchId,
        ids: insertedIdList,
        label: `${modalPdfFiles.length} file PDF (${records.length} dòng / ${totalMeals} suất)`,
        fileDetails,
      });

      setPdfImportHistory((prev) => [
        {
          batchId,
          importedAt,
          rowCount: records.length,
          totalMeals,
          fileDetails,
        },
        ...prev,
      ]);

      const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === first.meal_session);
      await sendTelegramOrderAlert({
        modeTitle: 'PDF PHIẾU BÁO THÊM',
        dept: first.department || matchHospitalDepartment('', filterDept),
        sessionLabel: sessionObj?.label || first.meal_session,
        orderDate: first.order_date || filterDate,
        ticketNumber: first.ticket_number || `${modalPdfFiles.length} PDF`,
        totalMeals,
        detailSummary: `${fileNamesSummary} (${records.length} dòng BN)`,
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
      <div><strong>BỆNH VIỆN BẠCH MAI CƠ SỞ NINH BÌNH</strong></div>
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
      .map((meal) => {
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
        return `
          <div class="label-card">
            <div style="display:flex;justify-content:space-between;border-bottom:1px solid #000;padding-bottom:2px"><strong>${meal.hospital_diet_code || dietMeta.fullCode}</strong><strong>${mealShort}</strong></div>
            <div style="margin-top:3px">Họ Tên: <strong>${meal.patient_name}</strong> · Ngày: ${formatDate(meal.order_date)}</div>
            <div><strong>${meal.dept}</strong> · NS: ${dobDisplay}</div>
            <div><strong>${meal.room_bed || meal.bed || ''}</strong></div>
            <div style="font-size:10px">${nutritionInfo}</div>
            <div style="font-size:10px;font-weight:bold;margin-top:2px">HSD: KHÔNG QUÁ 2H TỪ LÚC NHẬN SUẤT ĂN</div>
            <div style="font-size:10px;font-weight:bold;text-align:center;margin-top:2px">HOTLINE: 0395.395.186</div>
          </div>`;
      })
      .join('');

    labelWin.document.write(`
      <html><head><title>In loạt tem suất ăn (${targets.length})</title>
      <style>
        @page { size: 75mm 50mm; margin: 2mm; }
        body { font-family: 'Times New Roman', Times, serif; margin: 0; font-size: 11px; }
        .label-card { page-break-after: always; padding: 6px 8px; }
        .label-card:last-child { page-break-after: auto; }
      </style></head><body>${labelsHtml}</body></html>`);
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
      <div><strong>BỆNH VIỆN BẠCH MAI CƠ SỞ NINH BÌNH</strong> — <strong>${deptDisplay}</strong></div>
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
      labelWin.document.write(`
        <html><head><title>Tem Suất Ăn - ${meal.patient_name}</title>
        <style>@page { size: 75mm 50mm; margin: 2mm; } body { font-family: 'Times New Roman', Times, serif; margin: 0; padding: 6px 8px; font-size: 11px; }</style></head>
        <body>
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid #000;padding-bottom:2px"><strong>${meal.hospital_diet_code || dietMeta.fullCode}</strong><strong>${mealShort}</strong></div>
          <div style="margin-top:3px">Họ Tên: <strong>${meal.patient_name}</strong> · Ngày: ${formatDate(meal.order_date)}</div>
          <div><strong>${meal.dept}</strong> · NS: ${dobDisplay}</div>
          <div><strong>${meal.room_bed || meal.bed || ''}</strong></div>
          <div style="font-size:10px">${nutritionInfo}</div>
          <div style="font-size:10px;font-weight:bold;margin-top:2px">HSD: KHÔNG QUÁ 2H TỪ LÚC NHẬN SUẤT ĂN</div>
          <div style="font-size:10px;font-weight:bold;text-align:center;margin-top:2px">HOTLINE: 0395.395.186</div>
        </body></html>`);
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
            <input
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
              className="px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 flex items-center gap-2 shadow-sm disabled:opacity-50"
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
              className="px-3.5 py-2 bg-amber-50 text-amber-800 border border-amber-300 rounded-xl text-sm font-bold hover:bg-amber-100 flex items-center gap-2"
            >
              <ClipboardCheck size={16} /> Giấy giao nhận
            </button>
            <button
              type="button"
              onClick={handleExportXLSX}
              className="px-3.5 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-sm font-bold hover:bg-blue-100 flex items-center gap-2"
            >
              <FileSpreadsheet size={16} /> Xuất XLSX
            </button>
            <button
              type="button"
              onClick={fetchMeals}
              disabled={loading}
              className="px-3.5 py-2 bg-white text-slate-600 border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-50"
              title="Đồng bộ dữ liệu"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {undeliveredCount > 0 && (
              <button
                type="button"
                onClick={handleSelectUndeliveredOfDate}
                className="px-3.5 py-2 bg-amber-50 text-amber-800 border border-amber-300 rounded-xl text-xs font-bold hover:bg-amber-100"
              >
                Chọn chưa giao ({undeliveredCount})
              </button>
            )}
            {selectedIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handlePrintBatchTickets}
                  className="px-3.5 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold hover:bg-indigo-100 flex items-center gap-1.5"
                >
                  <Receipt className="w-3.5 h-3.5" /> In loạt phiếu ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={handlePrintBatchLabels}
                  className="px-3.5 py-2 bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold hover:bg-slate-200 flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> In loạt tem ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 flex items-center gap-2 shadow-sm transition"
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
              className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition"
            >
              <Plus className="w-4 h-4" /> Bổ sung Y lệnh
            </button>
          </div>
        </div>

        <div className="mb-3 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterSession('ALL')}
            className={`rounded-xl px-4 py-2 text-xs font-black whitespace-nowrap transition ${
              filterSession === 'ALL' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Tất cả 6 bữa ({dateMeals.length} dòng · {remainingTableMeals} suất{qcDeltaQty !== 0 ? ` · Biến động: ${qcDeltaQty > 0 ? `+${qcDeltaQty}` : qcDeltaQty}` : ''})
          </button>
          {CLINICAL_MEAL_SESSIONS.map((session) => (
            <button
              key={session.sessionCode}
              type="button"
              onClick={() => setFilterSession(session.sessionCode)}
              className={`rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap transition ${
                filterSession === session.sessionCode ? 'bg-sky-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {session.label}
            </button>
          ))}
        </div>

        <div className="mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterStatus('ALL')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                filterStatus === 'ALL' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              Tất cả trạng thái ({sessionMeals.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('DELIVERED')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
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
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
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
              className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'ORDERS'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              1. Y lệnh &amp; +/- Suất / In tem ({filteredMeals.length})
            </button>
            <button
              type="button"
              onClick={() => setQaTab('SWAP_3PARTY')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'SWAP_3PARTY'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              2. Cảnh báo 3 bên · Đổi món/NL ({filteredThreePartyAlerts.length})
            </button>
            <button
              type="button"
              onClick={() => setQaTab('CCP_SAMPLE')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'CCP_SAMPLE'
                  ? 'bg-sky-700 text-white shadow-xs'
                  : 'bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100'
              }`}
            >
              3. Nhiệt độ CCP &amp; Lưu mẫu ({ccpLogs.length} CCP · {threeStepLogs.length} KTTB)
            </button>
            <button
              type="button"
              onClick={() => setQaTab('TRACEABILITY')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'TRACEABILITY'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              4. Truy xuất nguồn gốc ({traceabilityRows.length})
            </button>
            <button
              type="button"
              onClick={() => setQaTab('BOM_REQUISITION')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                qaTab === 'BOM_REQUISITION'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'bg-indigo-50 text-indigo-900 border border-indigo-200 hover:bg-indigo-100'
              }`}
            >
              5. Dự trù NVL theo Định mức ({bomRequisition?.material_summary?.length || 0})
            </button>
          </div>

          <div className="text-[11px] font-semibold text-slate-500 px-2">
            Ngữ cảnh: <strong className="text-slate-800">{formatDate(filterDate)}</strong> ·{' '}
            <strong className="text-sky-700">{filterSession === 'ALL' ? '6 bữa' : filterSession}</strong> ·{' '}
            <strong className="text-slate-800">{filterDept === 'ALL' ? '22 khoa' : filterDept.replace(' (CSNB)', '')}</strong>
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
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-black text-white">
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
                    className="rounded-lg bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-[11px] font-bold text-white transition"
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
                    className="text-[11px] font-bold text-emerald-800 underline hover:text-emerald-950"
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
                        className="inline-flex items-center gap-1 rounded-lg bg-white hover:bg-emerald-100/70 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 transition"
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
              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white">
                <FileText className="w-3.5 h-3.5" /> PDF phiếu thêm đã nhập ({pdfImportHistory.reduce((s, b) => s + (b.fileDetails?.length || 0), 0)} file)
              </span>
              {pdfImportHistory.flatMap((batch) =>
                (batch.fileDetails || []).map((fd, idxF) => (
                  <span
                    key={`${batch.batchId}-bar-${idxF}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-sky-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800"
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
              className="text-[11px] font-bold text-sky-800 underline hover:text-sky-950 shrink-0"
            >
              Ẩn
            </button>
          </div>
        )}

        {reconciliation && (
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 font-medium">
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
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
            <div className="flex items-center gap-3 text-[11px] text-emerald-800">
              <span>Cập nhật lúc {reconciliation.importedAt}</span>
              <button type="button" onClick={() => setReconciliation(null)} className="font-bold underline">
                Ẩn
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row gap-4">
          <div className="flex flex-col gap-1.5 md:w-96">
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className={`px-3 py-2 border rounded-xl text-sm outline-none w-full font-semibold transition ${
                filterDept !== 'ALL' && deptAuditInfo.byDept?.[filterDept]?.hasReduction
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            >
              <option value="ALL">
                Tất cả 22 Khoa lâm sàng ({remainingTableMeals}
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
          <input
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
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white">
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
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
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
            <span className="text-[11px] font-bold text-rose-800">
              Tổng giảm: -{deptAuditInfo.totalDecreaseSum} suất
            </span>

            {activeQaDept && deptAuditInfo.byDept?.[activeQaDept] && (
              <div className="w-full mt-2 pt-2.5 border-t border-rose-200/80">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-extrabold text-rose-900">
                    Tên bệnh nhân bị trừ hoặc tăng suất — {activeQaDept} ({deptAuditInfo.byDept[activeQaDept].formula}):
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveQaDept(null)}
                    className="text-[11px] font-bold text-rose-700 hover:underline"
                  >
                    Đóng
                  </button>
                </div>
                {(deptAuditInfo.byDept[activeQaDept].patientChanges || []).length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {deptAuditInfo.byDept[activeQaDept].patientChanges.map((ch, idxCh) => (
                      <span
                        key={idxCh}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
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
                  <div className="text-[11px] text-rose-800">
                    Khoa có biến động giảm suất ({deptAuditInfo.byDept[activeQaDept].formula}); chưa có chi tiết tên từng BN trong bản ghi điều chỉnh.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {qaTab === 'SWAP_3PARTY' && (
          <div className="bg-white rounded-2xl border border-amber-300 shadow-sm overflow-hidden mb-6">
            <div className="bg-amber-50 px-4 py-3 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Cảnh báo Đổi món / Đổi nguyên liệu &amp; Biến động 3 bên (QA – Bếp – Giao nhận)
                </h3>
                <p className="text-xs text-slate-600">
                  Theo dõi đồng bộ theo ngày <strong>{formatDate(filterDate)}</strong> để QA xử lý trước khi đóng khay/giao suất.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  ['ALL', 'Tất cả biến động'],
                  ['SWAP', 'Đổi món / Đổi NL'],
                  ['QTY_CHANGE', 'Tăng / Giảm suất'],
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSwapFilterType(val)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                      swapFilterType === val
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
                <a
                  href="/b1-routing"
                  className="rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-3 py-1.5 text-xs font-bold"
                >
                  Mở Bếp B1
                </a>
                <a
                  href="/ward-delivery-mobile"
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold"
                >
                  Mở Giao nhận
                </a>
              </div>
            </div>

            <form
              onSubmit={handleCreateThreePartyAlert}
              className="p-3.5 bg-amber-50/40 border-b border-amber-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
            >
              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Loại cảnh báo</label>
                <select
                  value={swapAlertType}
                  onChange={(e) => setSwapAlertType(e.target.value)}
                  className={INPUT_CLS + ' bg-white font-bold text-xs py-1.5'}
                >
                  <option value="ĐỔI MÓN">Đổi món</option>
                  <option value="ĐỔI NGUYÊN LIỆU">Đổi nguyên liệu</option>
                  <option value="CẢNH BÁO 3 BÊN">Cảnh báo 3 bên</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Khung giờ</label>
                <select
                  value={swapAlertSession}
                  onChange={(e) => setSwapAlertSession(e.target.value)}
                  className={INPUT_CLS + ' bg-white font-semibold text-xs py-1.5'}
                >
                  {CLINICAL_MEAL_SESSIONS.map((s) => (
                    <option key={s.sessionCode} value={s.sessionCode}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Khoa lâm sàng</label>
                <select
                  value={swapAlertDept}
                  onChange={(e) => setSwapAlertDept(e.target.value)}
                  className={INPUT_CLS + ' bg-white font-semibold text-xs py-1.5'}
                >
                  {DEPARTMENT_ORDER.map((d) => (
                    <option key={d} value={d}>{d.replace(' (CSNB)', '')}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-1">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Mã CĐ</label>
                <input
                  type="text"
                  value={swapAlertDietCode}
                  onChange={(e) => setSwapAlertDietCode(e.target.value.toUpperCase())}
                  placeholder="BT01"
                  className={INPUT_CLS + ' bg-white font-mono font-bold text-xs py-1.5'}
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nội dung cảnh báo cho QA – Bếp – Giao nhận *</label>
                <input
                  type="text"
                  value={swapAlertContent}
                  onChange={(e) => setSwapAlertContent(e.target.value)}
                  placeholder="VD: Đổi cá lóc sang ức gà hấp, lưu ý không hành..."
                  className={INPUT_CLS + ' bg-white text-xs py-1.5'}
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={savingSwapAlert}
                  className="w-full rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-black text-xs py-2 px-3 shadow-xs transition"
                >
                  {savingSwapAlert ? 'Đang gửi...' : 'Phát cảnh báo 3 bên'}
                </button>
              </div>
            </form>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                <thead className="bg-slate-50 border-b text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Giờ ghi nhận</th>
                    <th className="px-4 py-3">Khoa lâm sàng</th>
                    <th className="px-4 py-3">Khung bữa / Chế độ</th>
                    <th className="px-4 py-3 text-center">Mức thay đổi</th>
                    <th className="px-4 py-3">Nội dung đổi món / nguyên liệu / lý do</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-xs">
                  {filteredThreePartyAlerts.map((adj, idx) => {
                    const q = Number(adj.quantity) || 0;
                    return (
                      <tr key={adj.id || idx} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-slate-600">
                          {adj.created_at ? new Date(adj.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '---'}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">{adj.department_name || 'Khoa lâm sàng'}</td>
                        <td className="px-4 py-3 font-semibold text-sky-800">{adj.meal_type || '---'}</td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-block rounded-lg px-2.5 py-1 font-black ${
                              q < 0
                                ? 'bg-rose-100 text-rose-700'
                                : q > 0
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {q > 0 ? `+${q} suất` : q < 0 ? `${q} suất` : 'Đổi món / NL'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-700 font-medium">{adj.reason || '---'}</td>
                      </tr>
                    );
                  })}
                  {filteredThreePartyAlerts.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-10 text-center text-slate-400 italic">
                        Không có cảnh báo đổi món / đổi nguyên liệu / biến động nào theo bộ lọc hiện tại.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {qaTab === 'CCP_SAMPLE' && (
          <div className="space-y-4 mb-6">
            <div className="bg-white rounded-2xl border border-sky-200 shadow-sm overflow-hidden">
              <div className="bg-sky-50 px-4 py-3 border-b border-sky-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Kiểm soát Nhiệt độ chế biến (CCP) &amp; Lưu mẫu / Kiểm thực 3 bước ({formatDate(filterDate)})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Rà nhanh bản ghi nhiệt độ và lưu mẫu trước khi bàn giao suất ăn bệnh lý.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fetchQaQualityLogs(filterDate)}
                    className="rounded-xl bg-white border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    {qaLoadingExtras ? 'Đang tải...' : 'Tải lại CCP/Mẫu'}
                  </button>
                  <a href="/qa-ccp" className="rounded-xl bg-sky-700 text-white px-3 py-1.5 text-xs font-bold hover:bg-sky-800">
                    Giám sát CCP
                  </a>
                  <a href="/qa-haccp-samples" className="rounded-xl bg-indigo-700 text-white px-3 py-1.5 text-xs font-bold hover:bg-indigo-800">
                    Lưu mẫu HACCP
                  </a>
                  <a href="/qa-three-step" className="rounded-xl bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold hover:bg-emerald-800">
                    Kiểm thực 3 bước
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                <div className="p-4 space-y-2">
                  <div className="text-xs font-black uppercase text-slate-700">
                    Nhiệt độ chế biến CCP ({ccpLogs.length} bản ghi)
                  </div>
                  {ccpLogs.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400 italic">
                      Chưa có bản ghi nhiệt độ CCP cho ngày {formatDate(filterDate)}.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y text-xs border rounded-xl">
                      {ccpLogs.map((row, i) => (
                        <div key={row.id || i} className="p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 truncate">
                              {row.dish_name || row.batch_key || 'Mẻ chế biến'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Mã mẻ: <span className="font-mono">{row.batch_key || '---'}</span>
                            </div>
                          </div>
                          <span className="rounded-lg bg-sky-100 text-sky-900 px-2.5 py-1 font-mono font-black shrink-0">
                            {row.temperature ?? row.temp_c ?? '---'}°C
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-2">
                  <div className="text-xs font-black uppercase text-slate-700">
                    Lưu mẫu &amp; Kiểm thực 3 bước ({threeStepLogs.length} bản ghi)
                  </div>
                  {threeStepLogs.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400 italic">
                      Chưa có bản ghi lưu mẫu / kiểm thực 3 bước cho ngày {formatDate(filterDate)}.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y text-xs border rounded-xl">
                      {threeStepLogs.map((row, i) => (
                        <div key={row.id || i} className="p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 truncate">
                              Bước {row.step_type || '-'} · {row.dish_name || 'Suất ăn bệnh lý'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Mẫu: {row.sample_weight_ml || 250}ml · Nhiệt lưu: {row.storage_temp ?? 4}°C
                            </div>
                          </div>
                          <span className="rounded-lg bg-emerald-100 text-emerald-800 px-2.5 py-1 font-black shrink-0">
                            {row.status || 'PASS'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {qaTab === 'TRACEABILITY' && (
          <div className="bg-white rounded-2xl border border-emerald-300 shadow-sm overflow-hidden mb-6">
            <div className="bg-emerald-50 px-4 py-3 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Truy xuất nguồn gốc Suất ăn Bệnh lý ({formatDate(filterDate)}) — Song song khoanh vùng BN &amp; đối chiếu Lô
                </h3>
                <p className="text-xs text-slate-600">
                  Mũi 1: Lọc theo tên BN / mã ĐT / chế độ ăn / lô để khoanh vùng nhóm cùng mẻ. Mũi 2: Gắn mã lô thực tế giữ dấu vết lô cũ &amp; mở tra cứu 3 bước.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-white border border-emerald-300 px-2.5 py-1 text-[11px] font-bold text-emerald-900">
                  Đã có lô thật: {traceabilityStats.withReal}/{traceabilityStats.total}
                </span>
                {traceabilityStats.missingReal > 0 && (
                  <span className="rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                    Chưa có lô thật: {traceabilityStats.missingReal}
                  </span>
                )}
                <a
                  href="/qa-traceability"
                  className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-1.5 text-xs font-bold"
                >
                  Mở trang Truy xuất 3 bước
                </a>
              </div>
            </div>

            <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  ['ALL', `Tất cả dòng (${traceabilityStats.total})`],
                  ['MISSING_REAL_LOT', `Chưa có lô thực tế (${traceabilityStats.missingReal})`],
                  ['HAS_REAL_LOT', `Đã gắn lô thực tế (${traceabilityStats.withReal})`],
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setTraceLotFilter(val)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      traceLotFilter === val
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-50 text-slate-700 border border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-500">
                Gắn lô mới sẽ <strong>giữ nguyên</strong> lô dự phòng / lô đã gắn trước đó để không mất dấu vết.
              </span>
            </div>

            <form
              ref={lotAssignBoxRef}
              onSubmit={handleLinkRealLot}
              className="p-3.5 bg-emerald-50/40 border-b border-emerald-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
            >
              <div className="md:col-span-3">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Chọn mẻ chế biến (production_batch_id)
                </label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className={INPUT_CLS + ' bg-white font-semibold text-xs py-1.5'}
                >
                  {batchOptionsForSelect.map((opt) => (
                    <option key={opt.batch_id} value={opt.batch_id}>
                      {opt.label}
                    </option>
                  ))}
                  {batchOptionsForSelect.length === 0 && (
                    <option value="">Chưa có mẻ chế biến nào</option>
                  )}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Mã lô nguyên liệu thực tế *
                </label>
                <input
                  ref={lotCodeInputRef}
                  type="text"
                  value={realLotCode}
                  onChange={(e) => setRealLotCode(e.target.value)}
                  placeholder="VD: HNM-NVL-20261122-0001"
                  className={INPUT_CLS + ' bg-white font-mono font-bold text-xs py-1.5'}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Tên nguyên liệu / Món
                </label>
                <input
                  type="text"
                  value={realMaterialName}
                  onChange={(e) => setRealMaterialName(e.target.value)}
                  placeholder="VD: Gạo tẻ / Ức gà..."
                  className={INPUT_CLS + ' bg-white text-xs py-1.5'}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Số lượng / Đơn vị
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={realLotQty}
                    onChange={(e) => setRealLotQty(e.target.value)}
                    className={INPUT_CLS + ' bg-white font-mono font-bold text-xs py-1.5 text-center'}
                  />
                  <input
                    type="text"
                    value={realLotUnit}
                    onChange={(e) => setRealLotUnit(e.target.value)}
                    className={INPUT_CLS + ' bg-white font-semibold text-xs py-1.5 w-16 text-center'}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={linkingLot || !selectedBatchId}
                  className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-black text-xs py-2 px-3 shadow-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  {linkingLot ? 'Đang gắn...' : 'Gắn / Cập nhật mã lô'}
                </button>
              </div>
            </form>

            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                <thead className="bg-slate-50 border-b text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Khung / Mã CĐ</th>
                    <th className="px-4 py-3">Bệnh nhân / Mã ĐT</th>
                    <th className="px-4 py-3">Khoa / Buồng giường</th>
                    <th className="px-4 py-3">Tổ Bếp / Mẻ &amp; Dấu vết Lô</th>
                    <th className="px-4 py-3">Biến động &amp; Giao nhận</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-xs">
                  {traceabilityRows.slice(0, 100).map((r) => {
                    const primaryTraceLot = r.realLots?.[0]?.batch_code || r.autoLots?.[0]?.batch_code || '';
                    return (
                      <tr key={r.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          {r.sessionShort} · {r.hospital_diet_code} ({r.quantity} suất)
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-800">{r.patient_name}</div>
                          <div className="font-mono text-[11px] text-slate-500">{r.patient_pid}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-sky-800">{r.dept}</div>
                          <div className="text-[11px] text-slate-500">{r.room_bed}</div>
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          <div className="font-semibold text-slate-800">{r.stationName}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            Batch: {r.production_batch_id ? String(r.production_batch_id).slice(0, 8) : 'Chưa gán'}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {r.realLots && r.realLots.length > 0 ? (
                              r.realLots.map((lot) => (
                                <span
                                  key={lot.batch_id || lot.batch_code}
                                  title={`Lô thực tế · SL: ${lot.quantity_in || ''} ${lot.unit || ''} · Nhập: ${lot.inbound_date || ''}${lot.notes ? ` · ${lot.notes}` : ''}`}
                                  className="inline-flex items-center gap-1 rounded bg-emerald-100 text-emerald-950 border border-emerald-300 px-2 py-0.5 font-mono font-bold text-[11px]"
                                >
                                  <Tag className="w-3 h-3 text-emerald-700" /> {lot.batch_code}
                                </span>
                              ))
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-100 text-amber-950 border border-amber-300 px-2 py-0.5 font-bold text-[11px]">
                                <AlertTriangle className="w-3 h-3 text-amber-700" /> Chưa có lô thực tế
                              </span>
                            )}

                            {r.autoLots &&
                              r.autoLots.map((lot) => (
                                <span
                                  key={lot.batch_id || lot.batch_code}
                                  title="Mã lô dự phòng tự sinh (chỉ dùng tạm khi chưa có lô nguyên liệu thực tế)"
                                  className="inline-flex items-center gap-1 rounded bg-slate-100 text-slate-700 border border-slate-300 px-2 py-0.5 font-mono font-semibold text-[11px]"
                                >
                                  Tạm: {lot.batch_code}
                                </span>
                              ))}

                            <button
                              type="button"
                              onClick={() => handleSelectRowToAssignLot(r)}
                              className="rounded bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 px-2 py-0.5 text-[11px] font-bold transition"
                            >
                              {r.realLots?.length > 0 ? '+ Thêm lô' : 'Chọn gắn lô'}
                            </button>

                            {primaryTraceLot && (
                              <a
                                href={`/qa-traceability?batchCode=${encodeURIComponent(primaryTraceLot)}`}
                                className="inline-flex items-center gap-1 rounded bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 px-2 py-0.5 text-[11px] font-bold transition"
                                title="Tra cứu toàn bộ bệnh nhân cùng lô/mẻ này trên trang 3 bước"
                              >
                                Tra 3 bước <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          <div>
                            {r.hasAdj ? (
                              <span className="inline-block rounded bg-amber-100 text-amber-900 px-2 py-0.5 font-bold">
                                Có biến động điều chỉnh
                              </span>
                            ) : (
                              <span className="inline-block rounded bg-slate-100 text-slate-600 px-2 py-0.5 font-semibold">
                                Theo y lệnh gốc
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600">{r.handoverInfo}</div>
                        </td>
                      </tr>
                    );
                  })}
                  {traceabilityRows.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-10 text-center text-slate-400 italic">
                        Không có dữ liệu truy xuất phù hợp bộ lọc hiện tại.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {qaTab === 'BOM_REQUISITION' && (
          <div className="space-y-4 mb-6">
            <div className="bg-white rounded-2xl border border-indigo-300 shadow-sm overflow-hidden">
              <div className="bg-indigo-50 px-4 py-3 border-b border-indigo-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Dự trù Nguyên liệu tự động theo Định mức chuẩn ({formatDate(filterDate)} ·{' '}
                    {filterSession === 'ALL' ? 'Tất cả 6 bữa' : filterSession})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Tự nhân số suất thực tế (đã trừ suất hủy) với định mức từng món để xuất kho &amp; chia định lượng cho tổ bếp.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-white border border-indigo-200 px-2.5 py-1 text-xs font-bold text-indigo-900">
                    Tổng suất tính toán: {bomRequisition?.total_portions || 0} suất
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!bomRequisition?.dish_breakdown?.length) {
                        toast.warning('Chưa có dữ liệu định mức để xuất Excel.');
                        return;
                      }
                      exportBomRequisitionXLSX({
                        bomRequisition,
                        filterDate,
                        filterSession,
                      });
                      toast.success('Đã xuất file Excel Dự trù Định mức (.xlsx)!');
                    }}
                    disabled={!bomRequisition?.dish_breakdown?.length}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel Định mức
                  </button>
                  <button
                    type="button"
                    onClick={fetchBomRequisition}
                    disabled={loadingBomReq}
                    className="rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white px-3.5 py-1.5 text-xs font-bold"
                  >
                    {loadingBomReq ? 'Đang tính...' : 'Tính lại dự trù'}
                  </button>
                </div>
              </div>

              {Array.isArray(bomRequisition?.missing_diet_codes) &&
                bomRequisition.missing_diet_codes.length > 0 && (
                  <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-950 flex flex-wrap items-center gap-2">
                    <span className="font-black text-amber-900">
                      Cảnh báo mã chế độ chưa khai báo định mức ({bomRequisition.missing_diet_codes.length} mã):
                    </span>
                    {bomRequisition.missing_diet_codes.map((mc) => (
                      <span
                        key={mc.diet_code}
                        className="rounded-md bg-white border border-amber-300 px-2 py-0.5 font-mono font-bold text-amber-900"
                      >
                        {mc.diet_code} ({mc.portions} suất)
                      </span>
                    ))}
                  </div>
                )}

              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                <div className="lg:col-span-5 p-4 space-y-2">
                  <div className="text-xs font-black uppercase text-indigo-900">
                    1. Tổng hợp Xuất kho theo Nguyên liệu ({bomRequisition?.material_summary?.length || 0} mặt hàng)
                  </div>
                  <div className="overflow-x-auto border rounded-xl">
                    <table className="w-full text-left text-xs whitespace-nowrap">
                      <thead className="bg-slate-50 border-b text-slate-600 uppercase text-[11px]">
                        <tr>
                          <th className="px-3 py-2">Mã NVL</th>
                          <th className="px-3 py-2">Tên nguyên liệu</th>
                          <th className="px-3 py-2 text-right">Tổng cần xuất</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {(bomRequisition?.material_summary || []).map((item) => (
                          <tr key={`${item.material_code}_${item.output_unit}`} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-mono font-bold text-slate-700">
                              {item.material_code}
                            </td>
                            <td className="px-3 py-2 font-semibold text-slate-900">
                              {item.material_name}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-black text-emerald-700">
                              {Number(item.total_required_qty || 0).toLocaleString('vi-VN')} {item.output_unit}
                            </td>
                          </tr>
                        ))}
                        {(!bomRequisition?.material_summary ||
                          bomRequisition.material_summary.length === 0) && (
                          <tr>
                            <td colSpan="3" className="py-8 text-center text-slate-400 italic">
                              Chưa có dữ liệu định mức khớp với y lệnh của ngày/bữa đang chọn.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-7 p-4 space-y-2">
                  <div className="text-xs font-black uppercase text-slate-800">
                    2. Chi tiết Định mức theo Món &amp; Chế độ ăn ({bomRequisition?.dish_breakdown?.length || 0} dòng)
                  </div>
                  <div className="overflow-x-auto border rounded-xl max-h-[460px]">
                    <table className="w-full text-left text-xs whitespace-nowrap">
                      <thead className="bg-slate-50 border-b text-slate-600 uppercase text-[11px] sticky top-0">
                        <tr>
                          <th className="px-3 py-2">Mã CĐ</th>
                          <th className="px-3 py-2">Tên món</th>
                          <th className="px-3 py-2">Nguyên liệu</th>
                          <th className="px-3 py-2 text-right">ĐM/suất</th>
                          <th className="px-3 py-2 text-center">Số suất</th>
                          <th className="px-3 py-2 text-right">Khối lượng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {(bomRequisition?.dish_breakdown || []).map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-mono font-bold text-amber-900">
                              {row.diet_code}
                            </td>
                            <td className="px-3 py-2 font-semibold text-slate-800">
                              {row.dish_name}
                            </td>
                            <td className="px-3 py-2 text-slate-700">
                              <span className="font-mono text-[11px] text-slate-500 mr-1">
                                [{row.material_code}]
                              </span>
                              {row.material_name}
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-slate-600">
                              {row.qty_per_portion} {row.portion_unit}
                            </td>
                            <td className="px-3 py-2 text-center font-mono font-bold text-blue-800">
                              {row.portions}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-black text-emerald-700">
                              {Number(row.required_qty || 0).toLocaleString('vi-VN')} {row.output_unit}
                            </td>
                          </tr>
                        ))}
                        {(!bomRequisition?.dish_breakdown ||
                          bomRequisition.dish_breakdown.length === 0) && (
                          <tr>
                            <td colSpan="6" className="py-8 text-center text-slate-400 italic">
                              Chưa có dòng định mức chi tiết cho ngày/bữa đang chọn.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {qaTab === 'ORDERS' && (
          <>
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
                                      className="shrink-0 inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-700 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-white cursor-pointer hover:ring-2 hover:ring-emerald-300 transition shadow-2xs"
                                    >
                                      <Lock className="w-2.5 h-2.5" /> ĐÃ GIAO
                                    </button>
                                  )}
                                  <span className="truncate">
                                    {meal.isAggregated ? <span className="text-amber-800">[TỔNG HỢP KHOA]</span> : meal.patient_name}
                                  </span>
                                </div>
                                <div className="text-[11px] font-semibold text-sky-700 mt-0.5">{meal.dept}</div>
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
                                        className="p-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                                        title="In Phiếu"
                                      >
                                        <Receipt className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handlePrintLabel(meal)}
                                        className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                                        title="In tem dán khay (75x50mm)"
                                      >
                                        <Printer className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(meal)}
                                    className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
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
                  <p className="text-[11px] text-slate-300 mt-0.5">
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
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                      modalMode === 'SINGLE' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    1. Bổ sung Y lệnh
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('PDF_ADD')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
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
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                      modalMode === 'CHARITY' ? 'bg-blue-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    3. Suất từ thiện
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('NUTRITION_MSG')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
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
                        <input
                          type="text"
                          className={INPUT_CLS + ' font-mono'}
                          value={form.ticket_number || ''}
                          onChange={(e) => setForm({ ...form, ticket_number: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Ngày ăn *</label>
                        <input
                          type="date"
                          className={INPUT_CLS + ' font-bold'}
                          value={form.order_date || ''}
                          onChange={(e) => setForm({ ...form, order_date: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Khung giờ ăn *</label>
                        <select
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
                        <select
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
                        <input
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
                        <input
                          type="text"
                          className={INPUT_CLS + ' font-bold uppercase'}
                          value={form.patient_name}
                          onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Buồng / Giường *</label>
                        <input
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
                        <select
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
                        <input
                          type="number"
                          min="1"
                          className={INPUT_CLS + ' font-black text-center text-blue-800'}
                          value={form.quantity ?? 1}
                          onChange={(e) => setForm({ ...form, quantity: Math.max(1, Number(e.target.value) || 1) })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Đơn giá (đ)</label>
                        <input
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
                      <textarea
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
                            <div className="text-[11px] text-slate-600 mt-0.5 break-all">
                              {modalPdfFiles.map((f) => f.name).join(', ')}
                            </div>
                          </div>
                        ) : (
                          'Chưa chọn tệp PDF phiếu báo thêm (có thể chọn nhiều file cùng lúc).'
                        )}
                      </div>
                      <label className="cursor-pointer px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0">
                        Chọn file .pdf
                        <input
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
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0"
                          >
                            {deletingPdfBatch ? 'Đang xóa...' : 'Xóa lô vừa nhập'}
                          </button>
                        </div>
                        {lastPdfBatch.fileDetails?.length > 0 && (
                          <div className="grid grid-cols-1 gap-1 pt-1 border-t border-rose-200/70 text-[11px] text-rose-950">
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
                            className="text-[11px] text-slate-500 hover:text-rose-600 font-semibold"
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
                                  <div className="text-[11px] text-slate-500 pl-5">
                                    {fd.department || 'Khoa lâm sàng'} · Ngày ăn: {formatDate(fd.orderDate)} · Nhập lúc {batch.importedAt}
                                  </div>
                                </div>
                                <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 shrink-0">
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
                        <input
                          type="date"
                          className={INPUT_CLS + ' font-bold'}
                          value={charityForm.order_date || ''}
                          onChange={(e) => setCharityForm({ ...charityForm, order_date: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Khung giờ ăn *</label>
                        <select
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
                        <input
                          type="text"
                          placeholder="Tên đoàn / cá nhân từ thiện hoặc quỹ hỗ trợ..."
                          className={INPUT_CLS}
                          value={charityForm.sponsor_name || ''}
                          onChange={(e) => setCharityForm({ ...charityForm, sponsor_name: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Khoa lâm sàng *</label>
                        <select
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
                        <select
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
                        <input
                          type="number"
                          min="1"
                          className={INPUT_CLS + ' font-black text-center text-blue-800'}
                          value={charityForm.quantity ?? 1}
                          onChange={(e) => setCharityForm({ ...charityForm, quantity: Math.max(1, Number(e.target.value) || 1) })}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Đơn giá (đ)</label>
                        <input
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
                      <textarea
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
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" /> {charitySaving ? 'Đang lưu...' : 'Lưu & Báo Telegram'}
                  </button>
                )}

                {!editingId && modalMode === 'NUTRITION_MSG' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-700">
                        Dán tin nhắn báo hủy / bổ sung từ phòng Dinh Dưỡng:
                      </label>
                      <textarea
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
                          className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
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
                              {parseTimestampLabel && <span className="font-mono text-[11px] text-sky-800">{parseTimestampLabel}</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setShowAddMissingPatient((v) => !v)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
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
                              <select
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
                                        className="p-1 rounded text-rose-600 hover:bg-rose-50"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                      <span className="font-bold text-slate-800">#{i + 1} · {m.patientName}</span>
                                      <span className="text-slate-500">({m.dept} · {m.sessionLabel})</span>
                                      <span
                                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold border ${
                                          m.matchedOrderId
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : 'bg-rose-50 text-rose-700 border-rose-200'
                                        }`}
                                      >
                                        Ghi chú: {m.statusNote || (m.matchedOrderId ? 'Ok' : 'Lỗi không có danh sách')}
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
                                        className="px-2 py-0.5 rounded border bg-white text-[11px] font-bold"
                                      >
                                        {isEditingThis ? 'Xong' : 'Sửa'}
                                      </button>
                                    </div>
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
                          <textarea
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
                          className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1"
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
                  className="px-4 py-2 border rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Hủy
                </button>

                {(editingId || modalMode === 'SINGLE') && (
                  <button
                    type="button"
                    onClick={handleSave}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5"
                  >
                    <Save className="w-4 h-4" /> Lưu &amp; Báo Telegram
                  </button>
                )}

                {!editingId && modalMode === 'PDF_ADD' && (
                  <button
                    type="button"
                    onClick={handleImportMultiPdfInModal}
                    disabled={modalPdfFiles.length === 0 || modalPdfBusy}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 disabled:opacity-50"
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
      </div>
    </ErrorBoundary>
  );
}
