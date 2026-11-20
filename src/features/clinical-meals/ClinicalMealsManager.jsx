import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Syringe, CheckCircle, Clock, Plus, Search, Printer,
  X, Save, Truck, FileText, Upload, Download, Receipt, Trash2,
  RefreshCw, FileSpreadsheet, Lock
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { printThermalLabel } from '../../utils/thermalLabel.mjs';
import SablDeliveryDialog from './SablDeliveryDialog';
import HandoverAndLabelsPro from './HandoverAndLabelsPro';
import { subscribeWithRetry } from '../../lib/realtimeRetry';
import { parseClinicalPdfOrZipFiles } from './clinicalMealsPdf.mjs';
import { parseHisMatrixExcel, exportMealsToCSV } from './clinicalMealsExcel.mjs';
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

const stripDiacritics = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');

const normalizeVietnameseName = (str) =>
  stripDiacritics(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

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

const matchHospitalDepartment = (rawDept, fallbackDept) => {
  if (!rawDept) return fallbackDept && fallbackDept !== 'ALL' ? fallbackDept : DEPARTMENT_ORDER[0];
  const clean = String(rawDept).trim().toLowerCase();
  const exact = HOSPITAL_DEPARTMENTS.find((d) => d.name.toLowerCase() === clean);
  if (exact) return exact.name;
  const partial = HOSPITAL_DEPARTMENTS.find(
    (d) => d.name.toLowerCase().includes(clean) || clean.includes(d.name.replace(' (CSNB)', '').toLowerCase())
  );
  return partial ? partial.name : String(rawDept).trim();
};

const inferSessionsFromText = (str, fallback = 'SESSION_05') => {
  const low = stripDiacritics(str).toLowerCase();
  const parts = low.split(/[^a-z]+/);
  const found = [];
  if (parts.includes('sang')) found.push('SESSION_01');
  if (parts.includes('trua')) found.push('SESSION_03');
  if (parts.includes('chieu')) found.push('SESSION_05');
  if (parts.includes('toi')) found.push('SESSION_06');
  if (found.length > 0) return found;

  const hourMatch = low.match(/(\d{1,2})\s*(?:h|giờ|gio)/);
  if (hourMatch) {
    const h = parseInt(hourMatch[1], 10);
    if (h <= 7) return ['SESSION_01'];
    if (h <= 10) return ['SESSION_02'];
    if (h <= 13) return ['SESSION_03'];
    if (h <= 16) return ['SESSION_04'];
    if (h <= 19) return ['SESSION_05'];
    return ['SESSION_06'];
  }
  return [fallback];
};

const inferDepartmentFromText = (str, fallback = '') => {
  const raw = String(str || '').trim();
  if (!raw) return fallback;
  const lower = raw.toLowerCase();

  const rules = [
    [/hstc|hồi sức|chống độc|cấp cứu/i, /hồi sức|chống độc/i],
    [/nội tiết/i, /nội tiết/i],
    [/tim mạch/i, /tim mạch/i],
    [/thần kinh/i, /thần kinh/i],
    [/\bmắt\b/i, /mắt/i],
  ];
  for (const [pattern, deptRe] of rules) {
    if (pattern.test(lower)) {
      const found = HOSPITAL_DEPARTMENTS.find((d) => deptRe.test(d.name));
      if (found) return found.name;
    }
  }
  for (const d of HOSPITAL_DEPARTMENTS) {
    const shortName = d.name.replace(/\s*\(CSNB\)/i, '').replace(/^Khoa\s+/i, '').trim().toLowerCase();
    if (shortName && lower.includes(shortName)) return d.name;
  }
  return fallback;
};

const cleanNutritionPatientName = (rawName) =>
  String(rawName || '')
    .replace(/\(\s*\d+\s*suất\s*\)/gi, '')
    .replace(/\b\d+\s*bữa\b.*$/i, '')
    .replace(/\bbữa\b.*$/i, '')
    .replace(/^(?:của\s*)?(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*/i, '')
    .replace(/^(?:và|cùng)\s+/i, '')
    .replace(/^(?:0?\d+\s*)+/, '')
    .trim()
    .replace(/^\d+/, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();

const buildDefaultTelegramSummary = ({ modeTitle, dept, sessionLabel, orderDate, ticketNumber, totalMeals, detailSummary }) =>
  `📌 *BIẾN ĐỘNG / BỔ SUNG SUẤT ĂN (${modeTitle})*\n` +
  `🏥 *Khoa:* ${dept || 'Theo danh sách BN'}\n` +
  `📅 *Ngày ăn:* ${formatDate(orderDate)} · *Khung:* ${sessionLabel || 'Chuẩn HIS'}\n` +
  `🧾 *Số phiếu:* \`${ticketNumber || 'ZALO-DD'}\`\n` +
  `🍽️ *Biến động ròng:* *${totalMeals > 0 ? `+${totalMeals}` : totalMeals} suất*\n` +
  `📝 *Chi tiết:* ${detailSummary || 'Cập nhật trực tiếp vào bảng y lệnh & Bếp B1'}`;

export default function ClinicalMealsManager() {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [reconciliation, setReconciliation] = useState(null);
  const [qcAdjustments, setQcAdjustments] = useState([]);
  const [fetchError, setFetchError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterSession, setFilterSession] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterDate, setFilterDate] = useState(todayIso);

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [deliveryOrder, setDeliveryOrder] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [modalMode, setModalMode] = useState('SINGLE');
  const [modalPdfFile, setModalPdfFile] = useState(null);
  const [modalPdfBusy, setModalPdfBusy] = useState(false);
  const [lastPdfBatch, setLastPdfBatch] = useState(null);
  const [deletingPdfBatch, setDeletingPdfBatch] = useState(false);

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
  const [isDeleting, setIsDeleting] = useState(false);

  const fileInputRef = useRef(null);

  const fetchQcAdjustments = useCallback(async (targetDate) => {
    try {
      let query = supabase.from('hnm_meal_adjustments').select('*');
      if (targetDate) query = query.eq('adjustment_date', targetDate);
      const { data, error } = await query;
      if (error) throw error;
      setQcAdjustments(data || []);
    } catch (err) {
      console.error('Lỗi tải biến động QC:', err);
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
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchMeals),
      { label: 'Y lệnh realtime', onReconnect: fetchMeals }
    );
    return () => unsubscribe();
  }, [fetchMeals]);

  const dateMeals = useMemo(
    () => meals.filter((m) => !filterDate || m.order_date === filterDate),
    [meals, filterDate]
  );

  const deliveredCount = useMemo(
    () => dateMeals.filter((m) => m.status === 'DELIVERED').length,
    [dateMeals]
  );

  const undeliveredCount = useMemo(
    () => dateMeals.filter((m) => m.status !== 'DELIVERED').length,
    [dateMeals]
  );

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

  const remainingTableMeals = useMemo(
    () => dateMeals.reduce((sum, m) => sum + (Number(m.quantity) || 0), 0),
    [dateMeals]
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
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().in('id', deletableIds);
      if (error) throw error;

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
      let fileCount = files.length;

      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const parsed = await parseHisMatrixExcel(firstFile, filterDate);
        recordsToInsert = parsed.records || [];
        detectedOrderDate = parsed.orderDate || filterDate;
        sourceLabel = 'Excel HIS';
        const totalMeals = recordsToInsert.reduce((sum, r) => sum + (Number(r.quantity) || 1), 0);
        summaryBanner = `Excel HIS ngày ${formatDate(detectedOrderDate)}: ${totalMeals} suất (${recordsToInsert.length} dòng)`;
      } else if (lowerName.endsWith('.zip') || lowerName.endsWith('.pdf')) {
        const parsed = await parseClinicalPdfOrZipFiles(files);
        recordsToInsert = parsed.records || [];
        detectedOrderDate = recordsToInsert[0]?.order_date || filterDate;
        sourceLabel = lowerName.endsWith('.zip') ? 'ZIP/PDF' : 'PDF';
        fileCount = parsed.processedPdfCount || files.length;
        const totalMeals = recordsToInsert.reduce((sum, r) => sum + (Number(r.quantity) || 1), 0);
        summaryBanner = `${fileCount} phiếu PDF ngày ${formatDate(detectedOrderDate)}: ${totalMeals} suất (${recordsToInsert.length} dòng)`;
      } else {
        throw new Error('Định dạng chưa hỗ trợ. Vui lòng chọn file .xlsx (HIS), .zip hoặc .pdf.');
      }

      if (!recordsToInsert.length) {
        throw new Error('Không có dòng y lệnh hợp lệ để nhập.');
      }

      const chunkSize = 200;
      for (let i = 0; i < recordsToInsert.length; i += chunkSize) {
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .insert(recordsToInsert.slice(i, i + chunkSize));
        if (error) throw error;
      }

      const totalMealsImported = recordsToInsert.reduce((sum, r) => sum + (Number(r.quantity) || 1), 0);
      const deptSet = new Set(recordsToInsert.map((r) => r.department || r.dept).filter(Boolean));
      setReconciliation({
        sourceLabel,
        fileCount,
        orderDate: detectedOrderDate,
        rowCount: recordsToInsert.length,
        totalMeals: totalMealsImported,
        deptCount: deptSet.size,
        importedAt: new Date().toLocaleTimeString('vi-VN'),
      });

      if (detectedOrderDate) setFilterDate(detectedOrderDate);
      toast.success(`Nhập thành công ${summaryBanner}`);
      await fetchMeals();
    } catch (err) {
      toast.error('Lỗi import: ' + err.message);
    } finally {
      setImporting(false);
      e.target.value = null;
    }
  };

  const handleExportCSV = async () => {
    await exportMealsToCSV(filteredMeals, STATUS);
    toast.success('Đã xuất file CSV!');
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

  const sendTelegramOrderAlert = async (payload) => {
    await sendTelegramRawMessage(buildDefaultTelegramSummary(payload));
  };

  const findMatchingOrderForPatient = (patientName, sessionCode, dietPrefix, hintDept) => {
    const normTarget = normalizeVietnameseName(patientName);
    if (!normTarget) return { order: null, matchCount: 0, totalPatientRows: 0 };

    const allPatientRows = dateMeals.filter((m) => {
      if (m.isAggregated) return false;
      const normRowName = normalizeVietnameseName(m.patient_name);
      return normRowName === normTarget || normRowName.includes(normTarget) || normTarget.includes(normRowName);
    });

    if (!allPatientRows.length) return { order: null, matchCount: 0, totalPatientRows: 0 };

    const sorted = [...allPatientRows].sort((a, b) => {
      const score = (m) => {
        let s = 0;
        if (normalizeVietnameseName(m.patient_name) === normTarget) s += 50;
        if (Number(m.quantity) > 0) s += 30;
        if (m.meal_session === sessionCode) s += 25;
        if (dietPrefix && String(m.hospital_diet_code || '').toUpperCase().startsWith(dietPrefix.replace(/-.*/, ''))) s += 20;
        if (hintDept && m.dept === hintDept) s += 10;
        return s;
      };
      return score(b) - score(a);
    });

    return {
      order: sorted[0],
      matchCount: 1,
      totalPatientRows: allPatientRows.length,
    };
  };

  const handleParseNutritionMessage = () => {
    const raw = (nutritionRawText || '').trim();
    if (!raw) {
      toast.warning('Vui lòng dán tin nhắn báo hủy / bổ sung từ phòng Dinh Dưỡng.');
      return;
    }

    const globalDeptHint = inferDepartmentFromText(raw, filterDept !== 'ALL' ? filterDept : '');
    const defaultSession = inferSessionsFromText(raw, filterSession !== 'ALL' ? filterSession : 'SESSION_05')[0];
    const orderDate = filterDate || todayIso();
    const isIncrease = /bổ sung|thêm|\+/i.test(raw);
    const actionType = isIncrease ? 'INCREASE' : 'DECREASE';

    let body = raw;
    const colonIdx = raw.indexOf(':');
    if (colonIdx !== -1 && /khoa|hủy|bổ sung|bữa/i.test(raw.slice(0, colonIdx))) {
      body = raw.slice(colonIdx + 1).trim();
    }

    const rawLines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rawParts = rawLines.flatMap((ln) => ln.split(/[,;]+/).map((p) => p.trim()).filter(Boolean));
    const clauses = [];

    const hasExplicitCodeRe = /(?:^|[^A-Za-z0-9])0?\d*\s*[A-Za-z]{2}\d{2}/i;
    const hasShortBtRe = /(?:^|[^A-Za-z0-9])0?\d*\s*BT(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ])/i;
    const hasPatientMarkerRe = /(?:^|\s)(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*[A-Za-zÀ-Ỹa-zà-ỹ]/i;

    let idxPart = 0;
    while (idxPart < rawParts.length) {
      const pC = rawParts[idxPart].replace(/^(?:và|cùng)\s+/i, '').trim();
      if (!pC) {
        idxPart += 1;
        continue;
      }
      const startsWithMeal = /^(?:sáng|trưa|chiều|tối)\b/i.test(pC);
      const hasCode = hasExplicitCodeRe.test(pC) || hasShortBtRe.test(pC);
      const stripCodeFromCurrent = pC
        .replace(/^(?:khoa\s+)?(?:tiêu hóa|tiêu hoá|nội tiết(?:\s*và\s*đtđ)?|nhiệt đới|bệnh nhiệt đới|tim mạch|thần kinh|mắt)\s+/i, '')
        .replace(/[-+]?\s*0?\d*\s*[A-Za-z]{2}\d{2}[A-Za-z]?(?:-\d{2})?/gi, '')
        .replace(/[-+]?\s*0?\d*\s*BT\b/gi, '')
        .trim();
      const currentHasNoPatientName = !stripCodeFromCurrent && !hasPatientMarkerRe.test(pC);

      if (startsWithMeal && !hasCode && clauses.length > 0) {
        clauses[clauses.length - 1] = `${clauses[clauses.length - 1]}, ${pC}`;
      } else if (hasCode && currentHasNoPatientName && idxPart + 1 < rawParts.length) {
        rawParts[idxPart + 1] = `${pC} ${rawParts[idxPart + 1].trim()}`;
      } else {
        clauses.push(pC);
      }
      idxPart += 1;
    }

    let lastKnownBirthYear = '';
    const rows = [];

    for (const cl of clauses) {
      const work = cl
        .replace(/^(?:khoa\s+)?(?:tiêu hóa|tiêu hoá|nội tiết(?:\s*và\s*đtđ)?|nhiệt đới|bệnh nhiệt đới|tim mạch|thần kinh|mắt)\s+/i, '')
        .trim();
      const segDeptHint = inferDepartmentFromText(work, globalDeptHint);

      let birthYear = '';
      const dobMatch = work.match(/(?:\b|ns\s*|sinh\s*)(19\d{2}|20\d{2})(?:\b|\))/i);
      if (dobMatch) {
        birthYear = dobMatch[1];
        lastKnownBirthYear = birthYear;
      } else if (lastKnownBirthYear && !/nb|bn|bệnh nhân/i.test(work)) {
        birthYear = lastKnownBirthYear;
      }

      const bnMatch = work.match(/(?:^|\s)(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*(.+)$/i);
      const prefix = bnMatch ? work.slice(0, bnMatch.index) : work;
      let suffixAfterBn = bnMatch ? bnMatch[1] : '';

      const codePairs = [];
      let lastMatchEnd = 0;
      const fullRe = /(?:0?(\d+)\s*)?([A-Za-z]{2}\d{2})([A-Za-z](?=[\s\d-]|$))?/g;
      let mPair;
      while ((mPair = fullRe.exec(prefix)) !== null) {
        codePairs.push({
          qty: mPair[1] ? Math.max(1, parseInt(mPair[1], 10) || 1) : 1,
          code: `${mPair[2]}${mPair[3] || ''}`.toUpperCase(),
        });
        lastMatchEnd = Math.max(lastMatchEnd, mPair.index + mPair[0].length);
      }

      const shortRe = /(?:0?(\d+)\s*)?(?:^|[^A-Za-z])(BT)(?!\d)(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ]|$)/gi;
      while ((mPair = shortRe.exec(prefix)) !== null) {
        codePairs.push({
          qty: mPair[1] ? Math.max(1, parseInt(mPair[1], 10) || 1) : 1,
          code: 'BT01',
        });
        lastMatchEnd = Math.max(lastMatchEnd, mPair.index + mPair[0].length);
      }

      if (suffixAfterBn) {
        const suffixRe = /[-+]?\s*(?:0?(\d+)\s*)?([A-Za-z]{2}\d{2})([A-Za-z](?=[\s\d-]|$))?/g;
        let mSuf;
        while ((mSuf = suffixRe.exec(suffixAfterBn)) !== null) {
          codePairs.push({
            qty: mSuf[1] ? Math.max(1, parseInt(mSuf[1], 10) || 1) : 1,
            code: `${mSuf[2]}${mSuf[3] || ''}`.toUpperCase(),
          });
        }
        suffixAfterBn = suffixAfterBn
          .replace(/[-+]?\s*(?:0?\d+\s*)?[A-Za-z]{2}\d{2}[A-Za-z]?(?:-\d{2})?/g, '')
          .trim();
      }

      if (codePairs.length === 0) codePairs.push({ qty: 1, code: 'BT01' });

      const patientName = cleanNutritionPatientName(bnMatch ? suffixAfterBn : prefix.slice(lastMatchEnd));
      if (!patientName) continue;

      const targetSessions = inferSessionsFromText(work, defaultSession);
      for (const pair of codePairs) {
        const dietMeta = parseHospitalDietCode(pair.code);
        for (const sessItem of targetSessions) {
          const matchResult = findMatchingOrderForPatient(patientName, sessItem, pair.code, segDeptHint);
          const matchedOrder = matchResult.order;
          const resolvedDept = matchedOrder?.dept || matchHospitalDepartment(segDeptHint, filterDept);
          const resolvedSessionCode = sessItem || matchedOrder?.meal_session || defaultSession;
          const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === resolvedSessionCode);
          const resolvedDietCode = pair.code || dietMeta.fullCode || matchedOrder?.hospital_diet_code || 'BT01';
          const signedQty = actionType === 'DECREASE' ? -pair.qty : pair.qty;

          rows.push({
            adjustment_date: orderDate,
            department_name: resolvedDept,
            meal_type: `${sessionObj?.label || resolvedSessionCode} [${resolvedDietCode}]`,
            quantity: signedQty,
            reason: `[${actionType === 'DECREASE' ? 'HỦY' : 'BỔ SUNG'}] BN: ${patientName}${birthYear ? ` (NS: ${birthYear})` : ''} · Mã: ${resolvedDietCode} · SL: ${signedQty > 0 ? `+${signedQty}` : signedQty}${matchedOrder ? ' [ĐÃ TRỪ Y LỆNH]' : ''} · Gốc: ${work}`,
            _meta: {
              dept: resolvedDept,
              actionType,
              dietCode: resolvedDietCode,
              sessionCode: resolvedSessionCode,
              sessionLabel: sessionObj?.label || resolvedSessionCode,
              patientName,
              birthYear,
              qty: pair.qty,
              signedQty,
              orderDate,
              matchedOrderId: matchedOrder?.id || null,
              matchedOrderCurrentQty: matchedOrder ? Number(matchedOrder.quantity) || 0 : null,
              matchedOrderNotes: matchedOrder?.notes || '',
              matchCount: matchResult.matchCount,
              totalPatientRows: matchResult.totalPatientRows,
            },
          });
        }
      }
    }

    const perPatientSeen = {};
    for (let idxR = 0; idxR < rows.length; idxR++) {
      const m = rows[idxR]._meta || {};
      const key = normalizeVietnameseName(m.patientName || '');
      if (key && m.totalPatientRows > 0) {
        const seq = (perPatientSeen[key] || 0) + 1;
        perPatientSeen[key] = seq;
        rows[idxR]._meta = { ...m, matchCount: Math.min(seq, m.totalPatientRows) };
      }
    }

    if (rows.length === 0) {
      toast.error('Chưa bóc tách được dòng nào.');
      return;
    }

    setParseTimestampLabel(
      new Date().toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    );
    setShowAddMissingPatient(false);
    setParsedNutritionRows(rows);
    setEditingNutritionIndex(null);

    const totalNet = rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0);
    const deptSet = Array.from(new Set(rows.map((r) => r._meta?.dept).filter(Boolean)));
    const sessionSet = Array.from(new Set(rows.map((r) => r._meta?.sessionLabel).filter(Boolean)));
    const detailLines = rows
      .map((r, idx) => {
        const m = r._meta || {};
        return `${idx + 1}. ${m.patientName}${m.birthYear ? ` (${m.birthYear})` : ''} - ${m.dept} - ${m.dietCode} (${m.signedQty > 0 ? `+${m.signedQty}` : m.signedQty} suất)`;
      })
      .join('\n');

    setTelegramPreviewText(
      buildDefaultTelegramSummary({
        modeTitle: 'TIN NHẮN DINH DƯỠNG',
        dept: deptSet.join(', '),
        sessionLabel: sessionSet.join(', '),
        orderDate,
        ticketNumber: 'ZALO-DD',
        totalMeals: totalNet,
        detailSummary: '\n' + detailLines,
      })
    );
    toast.success(`Đã bóc tách ${rows.length} mục.`);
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

  const handleImportSinglePdfInModal = async () => {
    if (!modalPdfFile) {
      toast.warning('Vui lòng chọn 1 file PDF phiếu báo thêm.');
      return;
    }
    setModalPdfBusy(true);
    try {
      const parsed = await parseClinicalPdfOrZipFiles([modalPdfFile]);
      const records = parsed.records || [];
      if (!records.length) throw new Error('Không đọc được dòng y lệnh hợp lệ từ file PDF.');

      const totalMeals = records.reduce((s, r) => s + (Number(r.quantity) || 1), 0);
      const { data: insertedRows, error } = await supabase
        .from('hnm_therapeutic_orders')
        .insert(records)
        .select('id');
      if (error) throw error;

      setLastPdfBatch({
        ids: (insertedRows || []).map((x) => x.id).filter(Boolean),
        label: `${modalPdfFile.name} (${records.length} dòng / ${totalMeals} suất)`,
      });

      const first = records[0];
      const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === first.meal_session);
      await sendTelegramOrderAlert({
        modeTitle: 'PDF PHIẾU BÁO THÊM',
        dept: first.department || matchHospitalDepartment('', filterDept),
        sessionLabel: sessionObj?.label || first.meal_session,
        orderDate: first.order_date || filterDate,
        ticketNumber: first.ticket_number || modalPdfFile.name,
        totalMeals,
        detailSummary: `Tệp ${modalPdfFile.name} (${records.length} dòng BN)`,
      });

      toast.success(`Đã chèn nối tiếp ${records.length} dòng (${totalMeals} suất) & báo Telegram!`);
      if (first.order_date) setFilterDate(first.order_date);
      setModalPdfFile(null);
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

  const handlePrintTicket = (currentMeal) => {
    if (currentMeal.isAggregated) {
      toast.warning('Dữ liệu tổng hợp từ Excel không có danh sách bệnh nhân chi tiết để in phiếu.');
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const now = new Date();
    const mealsToPrint = meals.filter(
      (m) =>
        !m.isAggregated &&
        Number(m.quantity) > 0 &&
        m.dept === currentMeal.dept &&
        m.meal_session === currentMeal.meal_session &&
        new Date(m.order_date).toDateString() === new Date(currentMeal.order_date).toDateString()
    );
    const list = mealsToPrint.length ? mealsToPrint : [currentMeal];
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
              <Syringe className="w-7 h-7 text-rose-600" /> Quản lý Suất ăn Bệnh lý (Bạch Mai CS2)
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Tiếp nhận ma trận Excel HIS 144 cột, gói PDF/ZIP 6 khung giờ & xử lý biến động Zalo
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="file"
              multiple
              accept=".xlsx, .xls, .csv, .pdf, .zip"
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
              <Upload size={16} /> {importing ? 'Đang bóc tách...' : 'Nhập HIS (Excel / ZIP / PDF)'}
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl text-sm font-bold hover:bg-blue-100 flex items-center gap-2"
            >
              <Download size={16} /> Xuất CSV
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
              <button
                type="button"
                onClick={handleDeleteSelected}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 flex items-center gap-2 shadow-sm transition"
              >
                <Trash2 size={16} /> Xóa đã chọn ({selectedIds.length})
              </button>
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
              <Plus className="w-4 h-4" /> Thêm Y lệnh
            </button>
          </div>
        </div>

        {/* Thanh chọn 6 khung giờ ăn chuẩn HIS */}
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

        {/* Bộ lọc trực quan trạng thái ĐÃ GIAO / CHƯA GIAO */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterStatus('ALL')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              filterStatus === 'ALL' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Tất cả trạng thái ({dateMeals.length})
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
          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="px-3 py-2 border rounded-xl text-sm bg-slate-50 outline-none md:w-72 font-semibold"
          >
            <option value="ALL">Tất cả 22 Khoa lâm sàng</option>
            {DEPARTMENT_ORDER.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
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
              placeholder="Tìm tên NB, mã PID, giường, mã chế độ ăn..."
              className={INPUT_CLS + ' pl-9 rounded-xl'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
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
            <div className="overflow-x-auto w-full">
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
                    <th className="px-3 py-3 font-semibold">Mã Chế độ & Dinh dưỡng</th>
                    <th className="px-3 py-3 font-semibold text-right">Đơn giá</th>
                    <th className="px-3 py-3 font-semibold text-center">Trạng thái</th>
                    <th className="px-3 py-3 font-semibold text-right sticky right-0 bg-slate-50 z-10 border-l">Thao tác</th>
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
                            <div className="font-bold text-slate-800 flex items-center gap-1.5">
                              {meal.isAggregated ? <span className="text-amber-800">[TỔNG HỢP KHOA]</span> : meal.patient_name}
                              {isDelivered && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                  <Lock className="w-2.5 h-2.5" /> ĐÃ GIAO
                                </span>
                              )}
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
                            <span className="bg-amber-50 text-amber-900 font-mono font-bold px-2.5 py-1 rounded-xl border border-amber-200 text-xs block truncate max-w-[260px]">
                              {meal.hospital_diet_code} — {meal.notes}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-emerald-600">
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
                          <td className={`px-3 py-3 text-right sticky right-0 z-10 border-l ${isDelivered ? 'bg-emerald-50/80' : 'bg-white group-hover:bg-slate-50'}`}>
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
                                  <button
                                    type="button"
                                    onClick={() => setDeliveryOrder(meal)}
                                    className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                    title="Giao nhận"
                                  >
                                    <Truck className="w-4 h-4" />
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
                    <th className="px-4 py-2 font-semibold">Mã & Định mức dinh dưỡng</th>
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

        {showOrderModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden">
              <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
                <div>
                  <h3 className="font-bold text-base">
                    {editingId ? 'Cập nhật Y lệnh Bệnh lý' : 'Bổ sung Y lệnh / Phiếu thêm / Tin nhắn Dinh Dưỡng'}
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
                    setModalPdfFile(null);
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
                    1. Thêm 1 suất lẻ
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('PDF_ADD')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                      modalMode === 'PDF_ADD' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    2. Nhập PDF phiếu thêm
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('NUTRITION_MSG')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                      modalMode === 'NUTRITION_MSG' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 border border-slate-300'
                    }`}
                  >
                    3. Bóc tách tin nhắn Dinh Dưỡng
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
                      <span className="text-xs text-slate-700">
                        {modalPdfFile ? <strong>{modalPdfFile.name}</strong> : 'Chưa chọn tệp PDF phiếu báo thêm.'}
                      </span>
                      <label className="cursor-pointer px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                        Chọn file .pdf
                        <input
                          type="file"
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => setModalPdfFile(e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                    {lastPdfBatch?.ids?.length > 0 && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-rose-900">Vừa nhập: {lastPdfBatch.label}</span>
                        <button
                          type="button"
                          onClick={handleDeleteLastPdfBatch}
                          disabled={deletingPdfBatch}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                        >
                          {deletingPdfBatch ? 'Đang xóa...' : 'Xóa lô vừa nhập'}
                        </button>
                      </div>
                    )}
                  </div>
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
                          Bóc tách & Đối khớp bảng y lệnh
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
                                    <div className="flex items-center gap-2">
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
                    setModalPdfFile(null);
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
                    <Save className="w-4 h-4" /> Lưu & Báo Telegram
                  </button>
                )}

                {!editingId && modalMode === 'PDF_ADD' && (
                  <button
                    type="button"
                    onClick={handleImportSinglePdfInModal}
                    disabled={!modalPdfFile || modalPdfBusy}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" /> {modalPdfBusy ? 'Đang nhập...' : 'Chèn nối thêm PDF & Báo Telegram'}
                  </button>
                )}

                {!editingId && modalMode === 'NUTRITION_MSG' && (
                  <button
                    type="button"
                    onClick={handleConfirmNutritionInsert}
                    disabled={parsedNutritionRows.length === 0 || nutritionSaving}
                    className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" /> {nutritionSaving ? 'Đang lưu...' : 'Lưu tin nhắn & Báo Telegram'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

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