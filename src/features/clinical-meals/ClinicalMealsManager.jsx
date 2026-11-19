import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Syringe, Activity, Soup, CheckCircle, Clock, Plus, Search, Edit2, Printer,
  X, Save, Truck, AlertTriangle, FileText, Upload, Download, Receipt, Trash2,
  Ban, RefreshCw, FileSpreadsheet, Layers, Info, UserCheck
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
  DIET_PATHOLOGY_GROUPS,
  HOSPITAL_DIET_ITEMS,
  parseHospitalDietCode,
} from './hospitalDietCatalog.mjs';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const DEPARTMENT_ORDER = HOSPITAL_DEPARTMENTS.map((d) => d.name);

const DIET_TYPES = {
  BOM_XONG: { label: 'Bơm xông / Sonde', color: 'bg-rose-100 text-rose-700 border-rose-300', icon: Syringe },
  AN_NHAT: { label: 'Tim mạch / Muối nhạt', color: 'bg-amber-100 text-amber-700 border-amber-300', icon: Activity },
  CHAO_XAY: { label: 'Cháo / Súp bệnh lý', color: 'bg-blue-100 text-blue-700 border-blue-300', icon: Soup },
  TIEU_DUONG: { label: 'Đái tháo đường', color: 'bg-purple-100 text-purple-700 border-purple-300', icon: Clock },
  BINH_THUONG: { label: 'Cơm bệnh lý / Thường', color: 'bg-emerald-100 text-emerald-700 border-emerald-300', icon: CheckCircle },
};

const STATUS = {
  PENDING: { label: 'Chờ xử lý', color: 'text-slate-700 bg-slate-100' },
  PREPARING: { label: 'Đang chế biến', color: 'text-amber-700 bg-amber-100' },
  PACKAGED: { label: 'Đã đóng khay', color: 'text-blue-700 bg-blue-100' },
  DELIVERED: { label: 'Đã giao khoa', color: 'text-emerald-700 bg-emerald-100' },
  CANCELLED: { label: 'Đã báo hủy', color: 'text-rose-700 bg-rose-100 line-through' },
};

const EMPTY_FORM = {
  patient_pid: '',
  patient_name: '',
  bed: '',
  dept: DEPARTMENT_ORDER[0],
  doctor: '',
  diagnosis: '',
  diet: 'BINH_THUONG',
  formula: '',
  recipe_id: '',
  details: '',
  time: '11:00',
  meal_session: 'SESSION_03',
  hospital_diet_code: 'BT01-11',
  quantity: 1,
  date_of_birth: '',
  unit_price: 30700,
  notes: '',
  ticket_number: '',
  order_date: new Date().toISOString().split('T')[0],
};

const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const formatDate = (dateString) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const formatMoney = (amount) => Number(amount || 0).toLocaleString('vi-VN');

// HÀM CHUẨN HÓA THÔNG MINH: Phân biệt rạch ròi Excel tổng hợp khoa và PDF chi tiết bệnh nhân
const normalizeTherapeuticOrder = (order) => {
  const codeUpper = String(order.hospital_diet_code || order.diet_code || '').toUpperCase();
  let diet = 'BINH_THUONG';
  if (codeUpper.startsWith('HP') || codeUpper.includes('06A') || codeUpper.includes('05A')) diet = 'BOM_XONG';
  else if (codeUpper.startsWith('DD')) diet = 'TIEU_DUONG';
  else if (codeUpper.startsWith('TM') || codeUpper.startsWith('TN')) diet = 'AN_NHAT';
  else if (codeUpper.includes('05') || codeUpper.startsWith('NK')) diet = 'CHAO_XAY';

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
    diet,
    formula: order.diet_code || '',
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
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [reconciliation, setReconciliation] = useState(null);
  const [qcAdjustments, setQcAdjustments] = useState([]);
  const [fetchError, setFetchError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterSession, setFilterSession] = useState('ALL');
  const [filterDate, setFilterDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [showLabelModal, setShowLabelModal] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [deliveryOrder, setDeliveryOrder] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [modalMode, setModalMode] = useState('SINGLE'); // 'SINGLE' | 'PDF_ADD' | 'NUTRITION_MSG'
  const [modalPdfFile, setModalPdfFile] = useState(null);
  const [modalPdfBusy, setModalPdfBusy] = useState(false);
  const [nutritionRawText, setNutritionRawText] = useState('');
  const [parsedNutritionRows, setParsedNutritionRows] = useState([]);
  const [nutritionSaving, setNutritionSaving] = useState(false);
  const [lastPdfBatch, setLastPdfBatch] = useState(null);
  const [deletingPdfBatch, setDeletingPdfBatch] = useState(false);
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

  // State cho Báo hủy / Đổi suất nhanh Zalo (Đã fix múi giờ địa phương chính xác)
  const [quickAdjustMeal, setQuickAdjustMeal] = useState(null);
  const [adjustAction, setAdjustAction] = useState('CANCEL'); // CANCEL | SWITCH_DIET
  const [adjustNewDietCode, setAdjustNewDietCode] = useState('BT05-11');
  const [cancelQuantity, setCancelQuantity] = useState(1);
  const [adjustTimestamp, setAdjustTimestamp] = useState(() => {
    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000;
    return new Date(now - tzOffset).toISOString().slice(0, 16); // Giờ địa phương Việt Nam chuẩn xác
  });
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustSaving, setAdjustSaving] = useState(false);

  const [allergyWarning, setAllergyWarning] = useState(null);
  const [checkingAllergy, setCheckingAllergy] = useState(false);

  const [selectedIds, setSelectedIds] = useState([]);
  const [isDeleting, setIsDeleting] = useState(false);

  const fileInputRef = useRef(null);

  const filteredMeals = useMemo(() => {
    const rank = (index) => (index === -1 ? Number.MAX_SAFE_INTEGER : index);

    const filtered = meals.filter((m) => {
      const keyword = searchTerm.toLowerCase();
      const matchSearch =
        !keyword ||
        m.patient_name?.toLowerCase().includes(keyword) ||
        m.patient_pid?.toLowerCase().includes(keyword) ||
        m.bed?.toLowerCase().includes(keyword) ||
        m.hospital_diet_code?.toLowerCase().includes(keyword);
      const matchDept = filterDept === 'ALL' || m.dept === filterDept;
      const matchSession = filterSession === 'ALL' || m.meal_session === filterSession;
      const matchDate = !filterDate || m.order_date === filterDate;

      return matchSearch && matchDept && matchSession && matchDate;
    });

    return [...filtered].sort(
      (a, b) => rank(DEPARTMENT_ORDER.indexOf(a.dept)) - rank(DEPARTMENT_ORDER.indexOf(b.dept))
    );
  }, [meals, searchTerm, filterDept, filterSession, filterDate]);

  const fetchMeals = async () => {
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
  };

  const fetchRecipes = async () => {
    const { data } = await supabase.from('hnm_dishes').select('id, dish_name');
    if (data) {
      setRecipes(data.map((d) => ({ id: d.id, name: d.dish_name })));
    }
  };

  const fetchQcAdjustments = async (targetDate = filterDate) => {
    try {
      let query = supabase.from('hnm_meal_adjustments').select('*');
      if (targetDate) {
        query = query.eq('adjustment_date', targetDate);
      }
      const { data, error } = await query;
      if (error) throw error;
      setQcAdjustments(data || []);
    } catch (err) {
      console.error('Lỗi tải biến động QC:', err);
    }
  };

  useEffect(() => {
    fetchMeals();
    fetchRecipes();
    fetchQcAdjustments(filterDate);

    const unsubscribe = subscribeWithRetry(
      () =>
        supabase
          .channel('clinical-meals-sync')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchMeals),
      { label: 'Y lệnh realtime', onReconnect: fetchMeals }
    );

    return () => {
      unsubscribe();
    };
  }, []);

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
        summaryBanner = `Excel HIS ngày ${formatDate(detectedOrderDate)}: ${totalMeals} suất (${recordsToInsert.length} dòng chế độ)`;
      } else if (lowerName.endsWith('.zip') || lowerName.endsWith('.pdf')) {
        const parsed = await parseClinicalPdfOrZipFiles(files);
        recordsToInsert = parsed.records || [];
        detectedOrderDate = recordsToInsert[0]?.order_date || filterDate;
        sourceLabel = lowerName.endsWith('.zip') ? 'ZIP/PDF' : 'PDF';
        fileCount = parsed.processedPdfCount || files.length;
        const totalMeals = recordsToInsert.reduce((sum, r) => sum + (Number(r.quantity) || 1), 0);
        summaryBanner = `${fileCount} phiếu PDF ngày ${formatDate(detectedOrderDate)}: ${totalMeals} suất (${recordsToInsert.length} dòng bệnh nhân)`;
      } else {
        throw new Error('Định dạng chưa hỗ trợ. Vui lòng chọn file .xlsx (HIS), .zip hoặc .pdf.');
      }

      if (!recordsToInsert.length) {
        throw new Error('Không có dòng y lệnh hợp lệ để nhập.');
      }

      // ĐÃ KHÓA CHẶT CHẾ ĐỘ CHÈN NỐI THÊM (APPEND): Không xóa dữ liệu cũ của ngày để giữ nguyên 58 phiếu gốc khi thêm PDF lẻ
      const chunkSize = 200;
      for (let i = 0; i < recordsToInsert.length; i += chunkSize) {
        const chunk = recordsToInsert.slice(i, i + chunkSize);
        const { error } = await supabase.from('hnm_therapeutic_orders').insert(chunk);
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
        mode: 'Chèn nối thêm (Append — giữ nguyên dữ liệu cũ)',
        importedAt: new Date().toLocaleTimeString('vi-VN'),
      });

      if (detectedOrderDate) {
        setFilterDate(detectedOrderDate);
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

  // Xử lý Báo hủy / Đổi chế độ với số lượng hủy linh hoạt và lưu vết Ngày, Giờ, Phút chuẩn xác
  const handleQuickAdjustSubmit = async () => {
    if (!quickAdjustMeal) return;
    setAdjustSaving(true);
    try {
      const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === quickAdjustMeal.meal_session);
      const mealLabel = sessionObj ? sessionObj.label : quickAdjustMeal.meal_session;
      const currentQty = Number(quickAdjustMeal.quantity) || 1;
      const qtyToCancel = Math.min(Math.max(1, Number(cancelQuantity) || 1), currentQty);
      const newRemainingQty = currentQty - qtyToCancel;
      const timeFormatted = adjustTimestamp ? new Date(adjustTimestamp).toLocaleString('vi-VN') : new Date().toLocaleString('vi-VN');

      if (adjustAction === 'CANCEL') {
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .update({
            quantity: newRemainingQty,
            notes: `[QC HỦY ${qtyToCancel} SUẤT LÚC ${timeFormatted}] ${adjustReason || 'Khoa báo hủy'} | ${quickAdjustMeal.notes || ''}`.trim(),
          })
          .eq('id', quickAdjustMeal.id);
        if (error) throw error;

        await supabase.from('hnm_meal_adjustments').insert([
          {
            adjustment_date: quickAdjustMeal.order_date || filterDate,
            department_name: quickAdjustMeal.dept,
            meal_type: `${mealLabel} (${quickAdjustMeal.hospital_diet_code || ''})`,
            quantity: -qtyToCancel,
            reason: `[THỜI GIAN: ${timeFormatted}] Hủy ${qtyToCancel}/${currentQty} suất NB ${quickAdjustMeal.patient_name}: ${adjustReason || 'Báo hủy Zalo'}`,
          },
        ]);

        toast.success(`Đã ghi nhận QC hủy ${qtyToCancel} suất lúc ${timeFormatted}!`);
      } else {
        const newMeta = parseHospitalDietCode(adjustNewDietCode);
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .update({
            hospital_diet_code: newMeta.fullCode,
            diet_code: `${newMeta.fullCode} (${newMeta.groupName})`,
            unit_price: newMeta.unitPrice,
            notes: `[ĐỔI LÚC ${timeFormatted}] ${adjustReason || 'Đổi chế độ'} | ${newMeta.nutrition}`.trim(),
          })
          .eq('id', quickAdjustMeal.id);
        if (error) throw error;

        await supabase.from('hnm_meal_adjustments').insert([
          {
            adjustment_date: quickAdjustMeal.order_date || filterDate,
            department_name: quickAdjustMeal.dept,
            meal_type: `${mealLabel}: ${quickAdjustMeal.hospital_diet_code} -> ${newMeta.fullCode}`,
            quantity: 0,
            reason: `[THỜI GIAN: ${timeFormatted}] Đổi chế độ NB ${quickAdjustMeal.patient_name}: ${adjustReason || 'Báo đổi Zalo'}`,
          },
        ]);

        toast.success(`Đã đổi chế độ sang ${newMeta.fullCode} lúc ${timeFormatted}!`);
      }

      setQuickAdjustMeal(null);
      setAdjustReason('');
      setCancelQuantity(1);
      await fetchMeals();
    } catch (err) {
      toast.error(`Lỗi xử lý biến động: ${err.message}`);
    } finally {
      setAdjustSaving(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    const isDeletingAllForDate =
      dateMeals.length > 0 && selectedIds.length >= dateMeals.length;
    if (
      !window.confirm(
        isDeletingAllForDate
          ? `Xóa toàn bộ ${selectedIds.length} y lệnh của ngày ${formatDate(filterDate)} và xóa đồng bộ biến động ở Bếp B1 / Điều chỉnh?`
          : `Xóa ${selectedIds.length} y lệnh đã chọn và đồng bộ biến động liên quan?`
      )
    )
      return;

    setIsDeleting(true);
    try {
      const removedMeals = meals.filter((m) => selectedIds.includes(m.id));
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().in('id', selectedIds);
      if (error) throw error;

      // Đồng bộ dọn dẹp hnm_meal_adjustments khi xóa toàn bộ ngày hoặc xóa theo từng BN bị xóa
      if (isDeletingAllForDate && filterDate) {
        await supabase.from('hnm_meal_adjustments').delete().eq('adjustment_date', filterDate);
      } else {
        const removedNames = new Set(
          removedMeals
            .filter((m) => !m.isAggregated && m.patient_name)
            .map((m) => normalizeVietnameseName(m.patient_name))
        );
        const targetDate = filterDate || removedMeals[0]?.order_date;
        if (targetDate && removedNames.size > 0) {
          const { data: adjList } = await supabase
            .from('hnm_meal_adjustments')
            .select('id, reason')
            .eq('adjustment_date', targetDate);
          const idsToDrop = (adjList || [])
            .filter((a) => {
              const normR = normalizeVietnameseName(a.reason || '');
              for (const nm of removedNames) {
                if (nm && normR.includes(nm)) return true;
              }
              return false;
            })
            .map((a) => a.id);
          if (idsToDrop.length > 0) {
            await supabase.from('hnm_meal_adjustments').delete().in('id', idsToDrop);
          }
        }
      }

      toast.success(
        isDeletingAllForDate
          ? `Đã xóa toàn bộ ${selectedIds.length} y lệnh & đồng bộ sạch biến động Bếp B1 / Điều chỉnh!`
          : `Đã xóa thành công ${selectedIds.length} y lệnh & đồng bộ biến động!`
      );
      setSelectedIds([]);
      fetchMeals();
    } catch (error) {
      toast.error(`Lỗi xóa: ${error.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedIds(filteredMeals.map((m) => m.id));
    else setSelectedIds([]);
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleExportCSV = async () => {
    await exportMealsToCSV(filteredMeals, STATUS);
    toast.success('Đã xuất file CSV!');
  };

  // Tổng hợp suất ăn thực tế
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

  const NUTRITION_FORM_TEMPLATE = `KHOA: Khoa Thần kinh (CSNB)
NGAY_AN: 19/11/2026
SO_PHIEU: 478710
KHUNG_GIO: 15h
- PID: 000007693684 | TEN: PHẠM ĐỨC DỤC | NS: 01/04/1962 | BUONG_GIUONG: BB 4E-12 (TK) - Cáng số 14 [Thần kinh 2] | MA_CD: HP01A-15 | SL: 1 | DONGIA: 27700 | GHI_CHU: Phụ chiều -E: 320-340 kcal, P:17-19g, L: 10-12g, G: 40-42g
- PID: 000007668185 | TEN: VŨ HỮU NAM | NS: 27/10/1955 | BUONG_GIUONG: BB 4E-35 (TK) - Giường số 28 [Thần kinh 2] | MA_CD: DD06A-15 | SL: 1 | DONGIA: 30700 | GHI_CHU: Phụ chiều -E: 270-300 kcal`;

  const buildDefaultTelegramSummary = ({ modeTitle, dept, sessionLabel, orderDate, ticketNumber, totalMeals, detailSummary }) => {
    return (
      `📌 *BIẾN ĐỘNG / BỔ SUNG SUẤT ĂN (${modeTitle})*\n` +
      `🏥 *Khoa:* ${dept || 'Theo danh sách BN'}\n` +
      `📅 *Ngày ăn:* ${formatDate(orderDate)} · *Khung:* ${sessionLabel || 'Chuẩn HIS'}\n` +
      `🧾 *Số phiếu:* \`${ticketNumber || 'ZALO-DD'}\`\n` +
      `🍽️ *Biến động ròng:* *${totalMeals > 0 ? `+${totalMeals}` : totalMeals} suất*\n` +
      `📝 *Chi tiết:* ${detailSummary || 'Cập nhật trực tiếp vào bảng y lệnh & Bếp B1'}`
    );
  };

  const sendTelegramRawMessage = async (customText) => {
    try {
      const BOT_TOKEN = '9206754591:AAGmpzpvMWEbTErWF9Eu4By7Y-3AMVF2dak';
      const CHAT_ID = '-5454686912';
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: customText,
          parse_mode: 'Markdown',
        }),
      });
    } catch (err) {
      console.error('Lỗi gửi Telegram:', err);
    }
  };

  const sendTelegramOrderAlert = async (payload) => {
    const msg = buildDefaultTelegramSummary(payload);
    await sendTelegramRawMessage(msg);
  };

  const normalizeVietnameseName = (str) =>
    String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const matchHospitalDepartment = (rawDept) => {
    if (!rawDept) return filterDept !== 'ALL' ? filterDept : DEPARTMENT_ORDER[0];
    const clean = String(rawDept).trim().toLowerCase();
    const exact = HOSPITAL_DEPARTMENTS.find((d) => d.name.toLowerCase() === clean);
    if (exact) return exact.name;
    const partial = HOSPITAL_DEPARTMENTS.find(
      (d) => d.name.toLowerCase().includes(clean) || clean.includes(d.name.replace(' (CSNB)', '').toLowerCase())
    );
    return partial ? partial.name : String(rawDept).trim();
  };

  const inferSessionCodeFromText = (str, fallback = 'SESSION_05') => {
    const s = String(str || '').toLowerCase();
    const hourMatch = s.match(/(\d{1,2})\s*(?:h|giờ)/);
    if (hourMatch) {
      const h = parseInt(hourMatch[1], 10);
      if (h <= 7) return 'SESSION_01';
      if (h <= 10) return 'SESSION_02';
      if (h <= 13) return 'SESSION_03';
      if (h <= 16) return 'SESSION_04';
      if (h <= 19) return 'SESSION_05';
      return 'SESSION_06';
    }
    if (/sáng/i.test(s)) return 'SESSION_01';
    if (/trưa/i.test(s)) return 'SESSION_03';
    if (/chiều|15h|17h|18h/i.test(s)) return 'SESSION_05';
    if (/tối|21h/i.test(s)) return 'SESSION_06';
    return fallback;
  };

  const inferDepartmentFromText = (str, fallback = '') => {
    const raw = String(str || '').trim();
    if (!raw) return fallback;
    const lower = raw.toLowerCase();

    if (/hstc|hồi sức|chống độc|cấp cứu/i.test(lower)) {
      const f = HOSPITAL_DEPARTMENTS.find((d) => /hồi sức|chống độc/i.test(d.name));
      if (f) return f.name;
    }
    if (/nội tiết/i.test(lower)) {
      const f = HOSPITAL_DEPARTMENTS.find((d) => /nội tiết/i.test(d.name));
      if (f) return f.name;
    }
    if (/tim mạch/i.test(lower)) {
      const f = HOSPITAL_DEPARTMENTS.find((d) => /tim mạch/i.test(d.name));
      if (f) return f.name;
    }
    if (/thần kinh/i.test(lower)) {
      const f = HOSPITAL_DEPARTMENTS.find((d) => /thần kinh/i.test(d.name));
      if (f) return f.name;
    }
    if (/\bmắt\b/i.test(lower)) {
      const f = HOSPITAL_DEPARTMENTS.find((d) => /mắt/i.test(d.name));
      if (f) return f.name;
    }
    for (const d of HOSPITAL_DEPARTMENTS) {
      const shortName = d.name.replace(/\s*\(CSNB\)/i, '').replace(/^Khoa\s+/i, '').trim().toLowerCase();
      if (shortName && lower.includes(shortName)) {
        return d.name;
      }
    }
    return fallback;
  };

  // Tìm dòng y lệnh khớp nhất trong bảng ngày hiện tại (`dateMeals`) theo Tên bệnh nhân + Khung giờ + Mã chế độ
  // Đồng thời trả về vị trí khớp / tổng số dòng của bệnh nhân đó trong ngày (ví dụ 1/3)
  const findMatchingOrderForPatient = (patientName, sessionCode, dietPrefix, hintDept) => {
    const normTarget = normalizeVietnameseName(patientName);
    if (!normTarget) return { order: null, matchCount: 0, totalPatientRows: 0, totalPatientQty: 0 };

    const allPatientRows = dateMeals.filter((m) => {
      if (m.isAggregated) return false;
      const normRowName = normalizeVietnameseName(m.patient_name);
      return normRowName === normTarget || normRowName.includes(normTarget) || normTarget.includes(normRowName);
    });

    if (!allPatientRows.length) return { order: null, matchCount: 0, totalPatientRows: 0, totalPatientQty: 0 };

    const totalPatientRows = allPatientRows.length;
    const totalPatientQty = allPatientRows.reduce((s, x) => s + (Number(x.quantity) || 0), 0);

    const scoreCandidate = (m) => {
      let score = 0;
      if (normalizeVietnameseName(m.patient_name) === normTarget) score += 50;
      if (Number(m.quantity) > 0) score += 30;
      if (m.meal_session === sessionCode) score += 25;
      const rowCode = String(m.hospital_diet_code || '').toUpperCase();
      if (dietPrefix && rowCode.startsWith(dietPrefix.replace(/-.*/, ''))) score += 20;
      if (hintDept && m.dept === hintDept) score += 10;
      return score;
    };

    const sorted = [...allPatientRows].sort((a, b) => scoreCandidate(b) - scoreCandidate(a));
    const best = sorted[0];
    const matchIndex = sorted.findIndex((x) => x.id === best.id);

    return {
      order: best,
      matchCount: matchIndex >= 0 ? matchIndex + 1 : 1,
      totalPatientRows,
      totalPatientQty,
    };
  };

  const stripDiacriticsForMatch = (str) =>
    String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');

  const inferSessionsFromText = (str, fallback = 'SESSION_05') => {
    const low = stripDiacriticsForMatch(str).toLowerCase();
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

  const cleanNutritionPatientName = (rawName) => {
    let s = String(rawName || '')
      .replace(/\(\s*\d+\s*suất\s*\)/gi, '')
      .replace(/\b\d+\s*bữa\b.*$/i, '')
      .replace(/\bbữa\b.*$/i, '')
      .replace(/^(?:của\s*)?(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*/i, '')
      .replace(/^(?:và|cùng)\s+/i, '')
      .replace(/^(?:0?\d+\s*)+/, '')
      .trim()
      .replace(/^\d+/, '')
      .trim();
    return s.replace(/\s+/g, ' ').trim().toUpperCase();
  };

  const handleParseNutritionMessage = () => {
    const raw = (nutritionRawText || '').trim();
    if (!raw) {
      toast.warning('Vui lòng dán tin nhắn báo hủy / bổ sung từ phòng Dinh Dưỡng.');
      return;
    }

    const globalDeptHint = inferDepartmentFromText(
      raw,
      filterDept !== 'ALL' ? filterDept : ''
    );
    const defaultSession = inferSessionCodeFromText(
      raw,
      filterSession !== 'ALL' ? filterSession : 'SESSION_05'
    );
    const orderDate = filterDate || new Date().toISOString().split('T')[0];
    const isIncrease = /bổ sung|thêm|\+/i.test(raw);
    const actionType = isIncrease ? 'INCREASE' : 'DECREASE';

    let body = raw;
    const colonIdx = raw.indexOf(':');
    if (colonIdx !== -1) {
      const head = raw.slice(0, colonIdx);
      if (/khoa|hủy|bổ sung|bữa/i.test(head)) {
        body = raw.slice(colonIdx + 1).trim();
      }
    }

    const hasExplicitCodeRe = /(?:^|[^A-Za-z0-9])0?\d*\s*[A-Za-z]{2}\d{2}/i;
    const hasShortBtRe = /(?:^|[^A-Za-z0-9])0?\d*\s*BT(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ])/i;
    const hasPatientMarkerRe = /(?:^|\s)(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*[A-Za-zÀ-Ỹa-zà-ỹ]/i;

    // Tách theo xuống dòng trước để mỗi dòng tin nhắn giữ đúng bệnh nhân của dòng đó, sau đó tách theo dấu phẩy/chấm phẩy
    const rawLines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rawParts = [];
    for (const ln of rawLines) {
      const commaItems = ln.split(/[,;]+/).map((p) => p.trim()).filter(Boolean);
      rawParts.push(...commaItems);
    }
    const clauses = [];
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

    for (let i = 0; i < clauses.length; i++) {
      const cl = clauses[i];
      const work = cl
        .replace(/^(?:khoa\s+)?(?:tiêu hóa|tiêu hoá|nội tiết(?:\s*và\s*đtđ)?|nhiệt đới|bệnh nhiệt đới|tim mạch|thần kinh|mắt)\s+/i, '')
        .trim();

      const segDeptHint = inferDepartmentFromText(work, globalDeptHint);

      let birthYear = '';
      const dobFullMatch = work.match(/(?:\b|ns\s*|sinh\s*)(19\d{2}|20\d{2})(?:\b|\))/i);
      if (dobFullMatch) {
        birthYear = dobFullMatch[1];
        lastKnownBirthYear = birthYear;
      } else if (lastKnownBirthYear && !/nb|bn|bệnh nhân/i.test(work)) {
        birthYear = lastKnownBirthYear;
      }

      const bnMatch = work.match(/(?:^|\s)(?:nb|bn|bệnh nhân|người bệnh)\s*[:.-]?\s*(.+)$/i);
      const prefix = bnMatch ? work.slice(0, bnMatch.index) : work;
      const suffixAfterBn = bnMatch ? bnMatch[1] : '';

      const codePairs = [];
      let lastMatchEnd = 0;

      const fullRe = /(?:0?(\d+)\s*)?([A-Za-z]{2}\d{2})([A-Za-z](?=[\s\d-]|$))?/g;
      let mPair;
      while ((mPair = fullRe.exec(prefix)) !== null) {
        const qVal = mPair[1] ? Math.max(1, parseInt(mPair[1], 10) || 1) : 1;
        const cVal = `${mPair[2]}${mPair[3] || ''}`.toUpperCase();
        codePairs.push({ qty: qVal, code: cVal });
        lastMatchEnd = Math.max(lastMatchEnd, mPair.index + mPair[0].length);
      }

      const shortRe = /(?:0?(\d+)\s*)?(?:^|[^A-Za-z])(BT)(?!\d)(?=\s*0?\d|\s+[A-Za-zÀ-Ỹa-zà-ỹ]|$)/gi;
      while ((mPair = shortRe.exec(prefix)) !== null) {
        const qVal = mPair[1] ? Math.max(1, parseInt(mPair[1], 10) || 1) : 1;
        const cVal = `${mPair[2].toUpperCase()}01`;
        codePairs.push({ qty: qVal, code: cVal });
        lastMatchEnd = Math.max(lastMatchEnd, mPair.index + mPair[0].length);
      }

      // Cũng bắt mã chế độ nằm sau tên BN (VD: "BN: Doãn Thị Nhung -1DD06")
      let cleanedSuffixName = suffixAfterBn;
      if (suffixAfterBn) {
        const suffixFullRe = /[-+]?\s*(?:0?(\d+)\s*)?([A-Za-z]{2}\d{2})([A-Za-z](?=[\s\d-]|$))?/g;
        let mSuf;
        while ((mSuf = suffixFullRe.exec(suffixAfterBn)) !== null) {
          const qVal = mSuf[1] ? Math.max(1, parseInt(mSuf[1], 10) || 1) : 1;
          const cVal = `${mSuf[2]}${mSuf[3] || ''}`.toUpperCase();
          codePairs.push({ qty: qVal, code: cVal });
        }
        cleanedSuffixName = suffixAfterBn
          .replace(/[-+]?\s*(?:0?\d+\s*)?[A-Za-z]{2}\d{2}[A-Za-z]?(?:-\d{2})?/g, '')
          .trim();
      }

      if (codePairs.length === 0) {
        codePairs.push({ qty: 1, code: 'BT01' });
      }

      const rawName = bnMatch ? cleanedSuffixName : prefix.slice(lastMatchEnd);
      const patientName = cleanNutritionPatientName(rawName);
      if (!patientName) continue;

      const targetSessions = inferSessionsFromText(work, defaultSession);

      for (const pair of codePairs) {
        const dietMeta = parseHospitalDietCode(pair.code);
        for (const sessItem of targetSessions) {
          const matchResult = findMatchingOrderForPatient(patientName, sessItem, pair.code, segDeptHint);
          const matchedOrder = matchResult.order;
          const resolvedDept = matchedOrder?.dept || (segDeptHint ? matchHospitalDepartment(segDeptHint) : DEPARTMENT_ORDER[0]);
          const resolvedSessionCode = sessItem || matchedOrder?.meal_session || defaultSession;
          const resolvedSessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === resolvedSessionCode);
          const resolvedDietCode = pair.code || dietMeta.fullCode || matchedOrder?.hospital_diet_code || 'BT01';
          const signedQty = actionType === 'DECREASE' ? -pair.qty : pair.qty;

          rows.push({
            adjustment_date: orderDate,
            department_name: resolvedDept,
            meal_type: `${resolvedSessionObj?.label || resolvedSessionCode} [${resolvedDietCode}]`,
            quantity: signedQty,
            reason: `[${actionType === 'DECREASE' ? 'HỦY' : 'BỔ SUNG'}] BN: ${patientName}${birthYear ? ` (NS: ${birthYear})` : ''} · Mã: ${resolvedDietCode} · SL: ${signedQty > 0 ? `+${signedQty}` : signedQty}${matchedOrder ? ' [ĐÃ TRỪ Y LỆNH]' : ''} · Gốc: ${work}`,
            _meta: {
              dept: resolvedDept,
              actionType,
              dietCode: resolvedDietCode,
              sessionCode: resolvedSessionCode,
              sessionLabel: resolvedSessionObj?.label || resolvedSessionCode,
              patientName,
              birthYear,
              qty: pair.qty,
              signedQty,
              orderDate,
              matchedOrderId: matchedOrder?.id || null,
              matchedOrderCurrentQty: matchedOrder ? Number(matchedOrder.quantity) || 0 : null,
              matchedOrderNotes: matchedOrder?.notes || '',
              matchedOrderBed: matchedOrder?.room_bed || '',
              matchCount: matchResult.matchCount,
              totalPatientRows: matchResult.totalPatientRows,
              totalPatientQty: matchResult.totalPatientQty,
            },
          });
        }
      }
    }

    // Đánh số thứ tự khớp tăng dần cho cùng một bệnh nhân (VD: Cường hủy 2 suất trên 6 dòng -> Khớp 1/6 và Khớp 2/6)
    const perPatientSeen = {};
    for (let idxR = 0; idxR < rows.length; idxR++) {
      const metaObj = rows[idxR]._meta || {};
      const pKey = normalizeVietnameseName(metaObj.patientName || '');
      if (pKey && metaObj.totalPatientRows > 0) {
        const nextSeq = (perPatientSeen[pKey] || 0) + 1;
        perPatientSeen[pKey] = nextSeq;
        rows[idxR]._meta = {
          ...metaObj,
          matchCount: Math.min(nextSeq, metaObj.totalPatientRows),
        };
      }
    }

    if (rows.length === 0) {
      toast.error('Chưa bóc tách được dòng nào. Ví dụ: "01 DD01 Trần Thị Nhiên" hoặc "-1BT01 bữa chiều của BN Tống Xuân Nghị"');
      return;
    }

    const nowStamp = new Date().toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    setParseTimestampLabel(nowStamp);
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

    const matchedCount = rows.filter((r) => r._meta?.matchedOrderId).length;
    toast.success(`Đã bóc tách ${rows.length} mục (khớp trực tiếp ${matchedCount}/${rows.length} dòng trên bảng y lệnh).`);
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

          orderBackups.push({
            id: m.matchedOrderId,
            quantity: prevQty,
            notes: m.matchedOrderNotes || '',
            fullRow: fullRowData || null,
            wasDeleted: m.actionType === 'DECREASE' || nextQty <= 0,
          });

          if (m.actionType === 'DECREASE' || nextQty <= 0) {
            const { error: delRowErr } = await supabase
              .from('hnm_therapeutic_orders')
              .delete()
              .eq('id', m.matchedOrderId);
            if (delRowErr) throw delRowErr;
          } else {
            const { error: updErr } = await supabase
              .from('hnm_therapeutic_orders')
              .update({
                quantity: nextQty,
                notes: updatedNotes,
              })
              .eq('id', m.matchedOrderId);
            if (updErr) throw updErr;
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
        const { data: insOrders, error: insOrdErr } = await supabase
          .from('hnm_therapeutic_orders')
          .insert(newOrdersToInsert)
          .select('id');
        if (insOrdErr) throw insOrdErr;
        insertedOrderIds = (insOrders || []).map((x) => x.id).filter(Boolean);
      }

      const dbPayload = parsedNutritionRows.map(({ _meta, ...rest }) => rest);
      const { data: insAdj, error: adjErr } = await supabase
        .from('hnm_meal_adjustments')
        .insert(dbPayload)
        .select('id');
      if (adjErr) throw adjErr;

      const adjustmentIds = (insAdj || []).map((x) => x.id).filter(Boolean);

      setLastNutritionSnapshot({
        orderBackups,
        insertedOrderIds,
        adjustmentIds,
        label: `${parsedNutritionRows.length} mục (${parsedNutritionRows.map((r) => r._meta?.patientName).join(', ')})`,
      });

      if (telegramPreviewText && telegramPreviewText.trim()) {
        await sendTelegramRawMessage(telegramPreviewText.trim());
      }

      toast.success(`Đã cập nhật thẳng vào bảng y lệnh & Bếp B1, đồng thời gửi Telegram!`);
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
          const { error: reInsErr } = await supabase
            .from('hnm_therapeutic_orders')
            .insert([item.fullRow]);
          if (reInsErr) throw reInsErr;
        } else {
          const { error } = await supabase
            .from('hnm_therapeutic_orders')
            .update({
              quantity: item.quantity,
              notes: item.notes,
            })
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

      toast.success(`Đã phục hồi nguyên trạng lệnh trước đó: ${lastNutritionSnapshot.label}`);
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
      toast.warning('Vui lòng chọn 1 file PDF phiếu báo thêm (tối đa khoảng 30 suất).');
      return;
    }
    setModalPdfBusy(true);
    try {
      const parsed = await parseClinicalPdfOrZipFiles([modalPdfFile]);
      const records = parsed.records || [];
      if (!records.length) {
        throw new Error('Không đọc được dòng y lệnh hợp lệ từ file PDF.');
      }

      const totalMeals = records.reduce((s, r) => s + (Number(r.quantity) || 1), 0);
      if (totalMeals > 30) {
        toast.warning(`Phiếu có ${totalMeals} suất (>30 suất), vẫn tiến hành chèn nối thêm an toàn không xóa phiếu cũ.`);
      }

      const { data: insertedRows, error } = await supabase
        .from('hnm_therapeutic_orders')
        .insert(records)
        .select('id');
      if (error) throw error;

      const insertedIds = (insertedRows || []).map((x) => x.id).filter(Boolean);
      setLastPdfBatch({
        ids: insertedIds,
        label: `${modalPdfFile.name} (${records.length} dòng / ${totalMeals} suất)`,
      });

      const first = records[0];
      const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === first.meal_session);
      await sendTelegramOrderAlert({
        modeTitle: 'PDF PHIẾU BÁO THÊM',
        dept: first.department || (filterDept !== 'ALL' ? filterDept : 'Khoa lâm sàng'),
        sessionLabel: sessionObj?.label || first.meal_session,
        orderDate: first.order_date || filterDate,
        ticketNumber: first.ticket_number || modalPdfFile.name,
        totalMeals,
        detailSummary: `Tệp ${modalPdfFile.name} (${records.length} dòng BN)`,
      });

      toast.success(`Đã chèn nối tiếp ${records.length} dòng (${totalMeals} suất) từ ${modalPdfFile.name} & báo Telegram!`);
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
    if (!lastPdfBatch || !lastPdfBatch.ids || lastPdfBatch.ids.length === 0) return;
    setDeletingPdfBatch(true);
    try {
      const { error } = await supabase
        .from('hnm_therapeutic_orders')
        .delete()
        .in('id', lastPdfBatch.ids);
      if (error) throw error;
      toast.success(`Đã xóa lô import nhầm: ${lastPdfBatch.label}`);
      setLastPdfBatch(null);
      await fetchMeals();
    } catch (err) {
      toast.error('Lỗi xóa lô PDF vừa nhập: ' + err.message);
    } finally {
      setDeletingPdfBatch(false);
    }
  };

  const handleDeleteCurrentSingleOrder = async () => {
    if (editingId) {
      if (!window.confirm('Xóa y lệnh này khỏi hệ thống?')) return;
      try {
        const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', editingId);
        if (error) throw error;
        toast.success('Đã xóa y lệnh!');
        setShowOrderModal(false);
        setEditingId(null);
        await fetchMeals();
      } catch (err) {
        toast.error('Lỗi xóa y lệnh: ' + err.message);
      }
      return;
    }
    setForm({ ...EMPTY_FORM, order_date: filterDate || EMPTY_FORM.order_date });
    toast.info('Đã xóa trắng biểu mẫu 1 suất lẻ.');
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
      order_date: form.order_date || new Date().toISOString().split('T')[0],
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
      fetchMeals();
    } catch (error) {
      toast.error(`Không lưu được y lệnh: ${error.message}`);
    }
  };

  const handleDelete = async (meal) => {
    if (!window.confirm(`Xóa y lệnh này và đồng bộ xóa biến động liên quan ở Bếp B1 / Điều chỉnh?`)) return;
    try {
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', meal.id);
      if (error) throw error;

      // Đồng bộ xóa các bản ghi biến động/điều chỉnh của cùng bệnh nhân & ngày (nếu có)
      const targetDate = meal.order_date || filterDate;
      const cleanName = normalizeVietnameseName(meal.patient_name || '');
      if (targetDate && cleanName && !meal.isAggregated) {
        const { data: adjList } = await supabase
          .from('hnm_meal_adjustments')
          .select('id, reason')
          .eq('adjustment_date', targetDate);
        const matchingAdjIds = (adjList || [])
          .filter((a) => normalizeVietnameseName(a.reason || '').includes(cleanName))
          .map((a) => a.id);
        if (matchingAdjIds.length > 0) {
          await supabase.from('hnm_meal_adjustments').delete().in('id', matchingAdjIds);
        }
      }

      toast.success('Đã xóa y lệnh & đồng bộ với Điều hành Bếp B1 / Điều chỉnh suất ăn');
      setSelectedIds((prev) => prev.filter((id) => id !== meal.id));
      fetchMeals();
    } catch (error) {
      toast.error(`Không xóa được: ${error.message}`);
    }
  };

  const handlePrintTicket = (currentMeal) => {
    if (currentMeal.isAggregated) {
      toast.warning('Dữ liệu tổng hợp từ Excel là dữ liệu dự trù khoa, không có danh sách bệnh nhân chi tiết để in phiếu.');
      return;
    }
    const printWindow = window.open('', '_blank');
    const currentDate = new Date();
    const formattedTime = currentDate.toLocaleTimeString('vi-VN');
    const formattedDate = currentDate.toLocaleDateString('vi-VN');

    const mealsToPrint = meals.filter(
      (m) =>
        !m.isAggregated &&
        Number(m.quantity) > 0 &&
        m.dept === currentMeal.dept &&
        m.meal_session === currentMeal.meal_session &&
        new Date(m.order_date).toDateString() === new Date(currentMeal.order_date).toDateString()
    );

    if (mealsToPrint.length === 0) mealsToPrint.push(currentMeal);

    const summaryMap = {};
    let grandTotalQty = 0;
    let grandTotalPrice = 0;

    mealsToPrint.forEach((m) => {
      const code = m.hospital_diet_code || m.formula || 'BT01-11';
      const price = Number(m.unit_price) || 0;
      const qty = Number(m.quantity) || 1;
      const nutrition = m.notes || '';
      const key = `${code}__${nutrition}`;

      if (!summaryMap[key]) {
        summaryMap[key] = { code, nutrition, qty: 0, price, total: 0 };
      }
      summaryMap[key].qty += qty;
      summaryMap[key].total += qty * price;

      grandTotalQty += qty;
      grandTotalPrice += qty * price;
    });

    const summaryRows = Object.values(summaryMap);
    const detailRowsHtml = mealsToPrint
      .map(
        (m, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-center">${m.patient_pid}</td>
        <td class="text-left">${m.patient_name}</td>
        <td class="text-center">${formatDate(m.date_of_birth)}</td>
        <td class="text-left">${m.room_bed}</td>
        <td class="text-left">${m.notes || m.hospital_diet_code}</td>
        <td class="text-center">${m.quantity}</td>
        <td class="text-right">${formatMoney(m.unit_price)}</td>
        <td class="text-center"></td>
      </tr>
    `
      )
      .join('');

    const summaryRowsHtml = summaryRows
      .map(
        (row, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-left">${row.nutrition || row.code}</td>
        <td class="text-center">${row.qty}</td>
        <td class="text-right">${formatMoney(row.total)}</td>
        <td class="text-center"></td>
      </tr>
    `
      )
      .join('');

    const deptDisplay = currentMeal.dept ? currentMeal.dept.replace(' (CSNB)', '') : '';
    const orderDateStr = currentMeal.order_date ? new Date(currentMeal.order_date).toLocaleDateString('vi-VN') : '';
    const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === currentMeal.meal_session);
    const ticketTitle = sessionObj ? `PHIẾU BÁO ĂN - ${sessionObj.label.toUpperCase()}` : 'PHIẾU BÁO ĂN BỆNH LÝ';

    printWindow.document.write(`
      <html>
        <head>
          <title>Phiếu báo ăn - ${deptDisplay}</title>
          <style>
            body { font-family: 'Times New Roman', Times, serif; padding: 20px; color: #000; font-size: 14px; }
            .header-table { width: 100%; border: none; margin-bottom: 20px; }
            .header-table td { border: none; padding: 0; vertical-align: top; }
            .title { font-size: 20px; font-weight: bold; margin: 10px 0 5px 0; }
            .subtitle { font-size: 15px; margin-bottom: 15px; }
            .data-table { width: 100%; border-collapse: collapse; margin-bottom: 5px; }
            .data-table th, .data-table td { border: 1px solid black; padding: 4px 6px; }
            .data-table th { background-color: #e2efda; text-align: center; font-weight: bold; }
            .text-center { text-align: center; }
            .text-left { text-align: left; }
            .text-right { text-align: right; }
            .summary-section { margin-top: 20px; }
            .summary-title { font-weight: bold; font-size: 14px; margin-bottom: 5px; }
            .footer-signs { display: flex; justify-content: space-between; margin-top: 30px; text-align: center; font-weight: bold; }
            .footer-signs div { width: 45%; }
            .bottom-info { margin-top: 30px; font-size: 11px; font-style: italic; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          <table class="header-table">
            <tr>
              <td class="text-left">
                <strong>BỘ Y TẾ</strong><br/>
                <strong>BỆNH VIỆN BẠCH MAI CƠ SỞ NINH BÌNH</strong><br/>
                <strong>${deptDisplay}</strong>
              </td>
              <td class="text-right"><strong>Số phiếu: ${currentMeal.ticket_number || '475110'}</strong></td>
            </tr>
            <tr>
              <td colspan="2" class="text-center">
                <div class="title">${ticketTitle}</div>
                <div class="subtitle">Ngày ăn: ${orderDateStr}</div>
              </td>
            </tr>
          </table>
          <table class="data-table">
            <thead>
              <tr>
                <th width="4%">STT</th>
                <th width="12%">Mã điều trị</th>
                <th width="18%">Họ tên bệnh nhân</th>
                <th width="10%">Sinh ngày</th>
                <th width="15%">Buồng/Giường</th>
                <th width="25%">Tên Suất ăn</th>
                <th width="5%">SL</th>
                <th width="8%">Đơn giá</th>
                <th width="3%">Ghi chú</th>
              </tr>
            </thead>
            <tbody>${detailRowsHtml}</tbody>
          </table>
          <div class="text-right" style="margin-bottom: 15px; font-weight: bold;">Tổng suất: ${grandTotalQty} Suất</div>
          <div class="summary-section">
            <div class="summary-title">Tổng hợp suất ăn</div>
            <table class="data-table">
              <thead>
                <tr>
                  <th width="5%">STT</th>
                  <th width="45%">Suất ăn</th>
                  <th width="10%">Số lượng</th>
                  <th width="15%">Tổng tiền</th>
                  <th width="25%">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                ${summaryRowsHtml}
                <tr style="font-weight: bold; background-color: #f8fafc;">
                  <td colspan="2" class="text-center">TỔNG CỘNG</td>
                  <td class="text-center">${grandTotalQty}</td>
                  <td class="text-right">${formatMoney(grandTotalPrice)}</td>
                  <td class="text-center"></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="text-right" style="margin-top: 20px; font-style: italic;">
            Ngày ${currentDate.getDate()} tháng ${currentDate.getMonth() + 1} năm ${currentDate.getFullYear()}
          </div>
          <div class="footer-signs">
            <div>KHOA LÂM SÀNG</div>
            <div>TRUNG TÂM DINH DƯỠNG</div>
          </div>
          <div class="bottom-info">
            <span>Thời gian in: ${formattedTime} - ${formattedDate}</span>
            <span>Số phiếu: ${currentMeal.ticket_number || '475110'}</span>
            <span>Trang 1/1</span>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); }, 500);
  };

  const handlePrintLabel = (meal) => {
    if (meal.isAggregated) {
      toast.warning('Dữ liệu tổng hợp từ Excel không có thông tin bệnh nhân để in tem nhiệt cá nhân.');
      return;
    }
    try {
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
      const orderDateDisplay = meal.order_date ? formatDate(meal.order_date) : '';

      const labelWin = window.open('', '_blank', 'width=420,height=320');
      if (labelWin) {
        labelWin.document.write(`
          <html>
            <head>
              <title>Tem Suất Ăn - ${meal.patient_name}</title>
              <style>
                @page { size: 75mm 50mm; margin: 2mm; }
                body { font-family: 'Times New Roman', Times, serif; margin: 0; padding: 6px 8px; color: #000; font-size: 11px; line-height: 1.25; }
                .top-row { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid #000; padding-bottom: 2px; margin-bottom: 3px; }
                .diet-code { font-size: 15px; font-weight: bold; }
                .meal-name { font-size: 13px; font-weight: bold; }
                .patient-row { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 2px; }
                .patient-name { font-size: 13px; font-weight: bold; text-transform: uppercase; }
                .date-text { font-size: 10px; }
                .dept-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 11px; margin-bottom: 2px; }
                .bed-text { font-size: 11px; font-weight: bold; margin-bottom: 3px; }
                .nutri-text { font-size: 10px; margin-bottom: 3px; }
                .hsd-text { font-size: 10px; font-weight: bold; }
                .company-footer { font-size: 9px; margin-top: 2px; }
                .hotline { font-size: 11px; font-weight: bold; text-align: center; margin-top: 2px; }
              </style>
            </head>
            <body>
              <div class="top-row">
                <span class="diet-code">${meal.hospital_diet_code || dietMeta.fullCode}</span>
                <span class="meal-name">${mealShort}</span>
              </div>
              <div class="patient-row">
                <span>Họ Tên: <strong class="patient-name">${meal.patient_name}</strong></span>
                <span class="date-text">Ngày: ${orderDateDisplay}</span>
              </div>
              <div class="dept-row">
                <span>${meal.dept}</span>
                <span>Ngày sinh: ${dobDisplay}</span>
              </div>
              <div class="bed-text">${meal.room_bed || meal.bed || ''}</div>
              <div class="nutri-text">${nutritionInfo}</div>
              <div class="hsd-text">HSD: KHÔNG QUÁ 2H TỪ LÚC NHẬN SUẤT ĂN</div>
              <div class="company-footer">Sản xuất bởi: Công ty CPTM Hoàng Nhật Minh</div>
              <div class="hotline">HOTLINE: 0395.395.186</div>
            </body>
          </html>
        `);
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
      setShowLabelModal(null);
    } catch (error) {
      toast.error(`Không mở được cửa sổ in: ${error.message}`);
    }
  };

  const handleEdit = (meal) => {
    const matchedRecipe = recipes.find((r) => r.name === meal.formula);
    setForm({ ...meal, recipe_id: matchedRecipe?.id || '' });
    setEditingId(meal.id);
    setShowOrderModal(true);
  };

  const dateMeals = useMemo(
    () => meals.filter((m) => !filterDate || m.order_date === filterDate),
    [meals, filterDate]
  );

  // Khi báo hủy đã xóa/giảm trực tiếp trên hnm_therapeutic_orders, dateMeals đã phản ánh số suất còn lại thực tế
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

  // Tránh trừ 2 lần: nếu qcDeltaQty < 0 thì các suất hủy đã trừ/xóa trên bảng, chỉ cộng thêm biến động bổ sung dương (>0) nếu chưa vào bảng
  const netAdjustedMeals = useMemo(() => {
    const positivePendingAdd = qcAdjustments
      .filter((a) => (!filterDate || a.adjustment_date === filterDate) && Number(a.quantity) > 0)
      .reduce((sum, a) => sum + Number(a.quantity), 0);
    return remainingTableMeals + (positivePendingAdd > 0 ? 0 : 0);
  }, [remainingTableMeals, qcAdjustments, filterDate]);

  const allSelected = filteredMeals.length > 0 && selectedIds.length === filteredMeals.length;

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
            <input type="file" multiple accept=".xlsx, .xls, .csv, .pdf, .zip" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <Upload size= {16} /> {importing ? 'Đang bóc tách...' : 'Nhập HIS (Excel / ZIP / PDF)'}
            </button>
            <button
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
            {selectedIds.length > 0 && (
              <button
                onClick={handleDeleteSelected}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-bold hover:bg-rose-700 flex items-center gap-2 shadow-sm transition"
              >
                <Trash2 size={16} /> Xóa đã chọn ({selectedIds.length})
              </button>
            )}
            <button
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
        <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1">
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

        {reconciliation && (
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-950 flex flex-wrap items-center justify-between gap-2 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 font-medium">
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                <CheckCircle className="w-3.5 h-3.5" /> Đối soát Import ({reconciliation.sourceLabel})
              </span>
              <span>
                Ngày ăn: <strong>{formatDate(reconciliation.orderDate)}</strong>
              </span>
              <span>·</span>
              <span>
                Số phiếu/tệp: <strong>{reconciliation.fileCount}</strong>
              </span>
              <span>·</span>
              <span>
                Số khoa: <strong>{reconciliation.deptCount}</strong>
              </span>
              <span>·</span>
              <span>
                Số dòng y lệnh: <strong>{reconciliation.rowCount}</strong> dòng
              </span>
              <span>·</span>
              <span>
                Tổng suất ăn: <strong className="text-sm text-emerald-800">{reconciliation.totalMeals}</strong> suất
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-emerald-800">
              <span>Cập nhật lúc {reconciliation.importedAt}</span>
              <button
                type="button"
                onClick={() => setReconciliation(null)}
                className="font-bold underline hover:text-emerald-950"
              >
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
          <ErrorState title="Không thể tải danh sách y lệnh" message={fetchError} onRetry={fetchMeals} className="bg-white rounded-xl border-slate-200 shadow-sm" />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                <thead className="bg-slate-50 border-b text-slate-600">
                  <tr>
                    <th className="px-3 py-3 w-10 text-center">
                      <input type="checkbox" className="w-4 h-4 cursor-pointer accent-blue-600" checked={allSelected} onChange={handleSelectAll} />
                    </th>
                    <th className="px-3 py-3 font-semibold text-center w-12">STT</th>
                    <th className="px-3 py-3 font-semibold text-center w-32">Nguồn / Mã ĐT</th>
                    <th className="px-3 py-3 font-semibold whitespace-nowrap">Họ tên bệnh nhân / Khoa</th>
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
                      const isCancelled = Number(meal.quantity) === 0 || meal.status === 'CANCELLED';
                      return (
                        <tr key={meal.id} className={`group transition-colors ${isCancelled ? 'bg-rose-50/40 text-slate-400' : 'hover:bg-slate-50'}`}>
                          <td className="px-3 py-3 text-center">
                            <input type="checkbox" className="w-4 h-4 cursor-pointer accent-blue-600" checked={selectedIds.includes(meal.id)} onChange={() => handleSelectOne(meal.id)} />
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
                            <div className="font-bold text-slate-800">
                              {meal.isAggregated ? <span className="text-amber-800">[TỔNG HỢP KHOA]</span> : meal.patient_name}
                            </div>
                            <div className="text-[11px] font-semibold text-sky-700 mt-0.5">{meal.dept}</div>
                          </td>

                          <td className="px-3 py-3 text-center">
                            <span className="bg-blue-100 text-blue-800 font-black px-2.5 py-1 rounded-xl border border-blue-200">{meal.quantity}</span>
                          </td>
                          <td className="px-3 py-3 text-center text-xs font-bold text-sky-700">{sessionObj ? `${sessionObj.hourCode}h` : meal.meal_session}</td>
                          <td className="px-3 py-3 text-slate-600 font-medium">{meal.room_bed}</td>
                          <td className="px-3 py-3">
                            <span className="bg-amber-50 text-amber-900 font-mono font-bold px-2.5 py-1 rounded-xl border border-amber-200 text-xs block truncate max-w-[260px]">
                              {meal.hospital_diet_code} — {meal.notes}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-emerald-600">{formatMoney(meal.unit_price)}</td>
                          <td className="px-3 py-3 text-center">
                            <span className={`inline-flex rounded-xl px-2.5 py-1 text-xs font-bold ${isCancelled ? 'bg-rose-100 text-rose-700' : STATUS[meal.status]?.color}`}>
                              {isCancelled ? 'Đã hủy' : (STATUS[meal.status]?.label || meal.status)}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right sticky right-0 z-10 border-l bg-white group-hover:bg-slate-50">
                            <div className="flex items-center justify-end gap-1">

                              {!meal.isAggregated && (
                                <>
                                  <button onClick={() => handlePrintTicket(meal)} className="p-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50" title="In Phiếu">
                                    <Receipt className="w-4 h-4" />
                                  </button>
                                  <button onClick={() => handlePrintLabel(meal)} className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100" title="In tem dán khay (75x50mm)">
                                    <Printer className="w-4 h-4" />
                                  </button>
                                  <button onClick={() => setDeliveryOrder(meal)} className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50" title="Giao nhận">
                                    <Truck className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                              <button onClick={() => handleDelete(meal)} className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50" title="Xóa">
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

        {/* Bảng Tổng hợp suất ăn thực tế */}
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

        {/* Bàn giao A4 · In tem hàng loạt · Đối soát HNM - BVBM CS2 */}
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

        {/* Modal Thêm / Sửa Y lệnh (Tích hợp 1 suất lẻ + Nhập PDF phiếu thêm + Bóc tách tin nhắn Dinh Dưỡng) */}
        {showOrderModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fadeIn">
              <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
                <div>
                  <h3 className="font-bold text-base">
                    {editingId ? 'Cập nhật Y lệnh Bệnh lý' : 'Bổ sung Y lệnh / Phiếu thêm / Tin nhắn Dinh Dưỡng'}
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Chế độ chèn nối thêm (Append) — Không xóa dữ liệu cũ · Tự động gửi thông báo Telegram cho Bếp
                  </p>
                </div>
                <button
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
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                      modalMode === 'SINGLE'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    1. Thêm 1 suất lẻ
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('PDF_ADD')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                      modalMode === 'PDF_ADD'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    2. Nhập PDF phiếu thêm (≤30 suất)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode('NUTRITION_MSG')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                      modalMode === 'NUTRITION_MSG'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    3. Bóc tách tin nhắn Dinh Dưỡng
                  </button>
                </div>
              )}

              <div className="p-5 space-y-4 max-h-[76vh] overflow-y-auto">
                {(editingId || modalMode === 'SINGLE') && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                      <div className="text-xs font-black uppercase tracking-wide text-slate-600">
                        Thông tin Phiếu & Khoa lâm sàng
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Số phiếu</label>
                          <input
                            type="text"
                            placeholder="VD: 478710"
                            className={INPUT_CLS + ' bg-white font-mono'}
                            value={form.ticket_number || ''}
                            onChange={(e) => setForm({ ...form, ticket_number: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Ngày ăn *</label>
                          <input
                            type="date"
                            className={INPUT_CLS + ' bg-white font-bold'}
                            value={form.order_date || ''}
                            onChange={(e) => setForm({ ...form, order_date: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Khung giờ ăn *</label>
                          <select
                            className={INPUT_CLS + ' bg-white font-semibold'}
                            value={form.meal_session || 'SESSION_03'}
                            onChange={(e) => {
                              const sessCode = e.target.value;
                              const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessCode);
                              setForm({
                                ...form,
                                meal_session: sessCode,
                                time: sessObj?.defaultTime || form.time,
                              });
                            }}
                          >
                            {CLINICAL_MEAL_SESSIONS.map((s) => (
                              <option key={s.sessionCode} value={s.sessionCode}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Khoa lâm sàng *</label>
                        <select
                          className={INPUT_CLS + ' bg-white font-semibold'}
                          value={form.dept}
                          onChange={(e) => setForm({ ...form, dept: e.target.value })}
                        >
                          {DEPARTMENT_ORDER.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
                      <div className="text-xs font-black uppercase tracking-wide text-sky-700">
                        Thông tin Bệnh nhân & Buồng / Giường
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Mã điều trị (12 số)</label>
                          <input
                            type="text"
                            placeholder="VD: 000007693684"
                            className={INPUT_CLS + ' font-mono'}
                            value={form.patient_pid || ''}
                            onChange={(e) => setForm({ ...form, patient_pid: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Họ tên bệnh nhân *</label>
                          <input
                            type="text"
                            placeholder="VD: PHẠM ĐỨC DỤC"
                            className={INPUT_CLS + ' font-bold uppercase'}
                            value={form.patient_name}
                            onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Sinh ngày</label>
                          <input
                            type="date"
                            className={INPUT_CLS}
                            value={form.date_of_birth || ''}
                            onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Buồng / Giường *</label>
                          <input
                            type="text"
                            placeholder="VD: BB 4E-12 (TK) - Cáng số 14 [Thần kinh 2]"
                            className={INPUT_CLS}
                            value={form.bed}
                            onChange={(e) => setForm({ ...form, bed: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-3">
                      <div className="text-xs font-black uppercase tracking-wide text-amber-900">
                        Chế độ ăn, Số lượng, Đơn giá & Dinh dưỡng / Ghi chú
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Mã chế độ ăn</label>
                          <select
                            className={INPUT_CLS + ' bg-white font-mono font-bold text-amber-900'}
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
                          <label className="block text-xs font-bold text-slate-700 mb-1">Số lượng (SL)</label>
                          <input
                            type="number"
                            min="1"
                            className={INPUT_CLS + ' bg-white font-black text-center text-blue-800'}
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
                            className={INPUT_CLS + ' bg-white font-bold text-right text-emerald-700'}
                            value={form.unit_price ?? 0}
                            onChange={(e) => setForm({ ...form, unit_price: Math.max(0, Number(e.target.value) || 0) })}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Tên suất ăn / Định mức dinh dưỡng (Kcal, P, L, G) & Ghi chú
                        </label>
                        <textarea
                          rows={2}
                          placeholder="VD: HP01A-15- Phụ chiều -E: 320-340 kcal, P:17-19g, L: 10-12g, G: 40-42g"
                          className={INPUT_CLS + ' bg-white text-xs'}
                          value={form.notes || ''}
                          onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1 text-xs font-semibold text-slate-600">
                        <span>Thành tiền dự tính:</span>
                        <span className="text-sm font-black text-emerald-700">
                          {formatMoney((Number(form.quantity) || 1) * (Number(form.unit_price) || 0))} đ
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {!editingId && modalMode === 'PDF_ADD' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-4">
                    <div>
                      <div className="text-sm font-bold text-emerald-950">
                        Nhập 1 file PDF phiếu báo ăn thêm (khoảng ≤ 30 suất)
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Bóc tách từng dòng bệnh nhân từ file PDF, chèn nối thêm không xóa 58 phiếu cũ và báo Telegram.
                      </p>
                    </div>

                    <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="text-xs text-slate-700">
                        {modalPdfFile ? (
                          <span>
                            Đã chọn tệp: <strong className="text-emerald-800">{modalPdfFile.name}</strong>
                          </span>
                        ) : (
                          <span>Chưa chọn tệp PDF phiếu báo thêm nào.</span>
                        )}
                      </div>
                      <label className="cursor-pointer px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition">
                        Chọn file .pdf
                        <input
                          type="file"
                          accept=".pdf"
                          className="hidden"
                          onChange={(e) => setModalPdfFile((e.target.files && e.target.files[0]) || null)}
                        />
                      </label>
                    </div>

                    {lastPdfBatch && lastPdfBatch.ids && lastPdfBatch.ids.length > 0 && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-rose-900">
                          <div className="font-bold">Vừa nhập: {lastPdfBatch.label}</div>
                          <div className="text-[11px] text-rose-700 mt-0.5">
                            Nếu nhập nhầm file PDF này, bấm nút bên cạnh để xóa ngay lô vừa chèn.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleDeleteLastPdfBatch}
                          disabled={deletingPdfBatch}
                          className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {deletingPdfBatch ? 'Đang xóa...' : 'Xóa lô vừa nhập'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {!editingId && modalMode === 'NUTRITION_MSG' && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-950 space-y-1.5">
                      <div className="font-bold">
                        Chỉ cần Tên bệnh nhân + Mã suất ăn + Khung bữa (không bắt buộc ghi Khoa — hệ thống tự tra Khoa & trừ thẳng trên bảng y lệnh)
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setNutritionRawText(
                              'Khoa Nội tiết xin hủy suất ăn bữa 17h: 01 DD01 Trần Thị Nhiên, 01 DD01 và 01BT 01Phạm Văn Cường (2 suất), 01 DD01Hoàng Thị Triệu'
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition"
                        >
                          Mẫu nhiều BN / 2 suất
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setNutritionRawText('Mắt -1BT01 bữa chiều của BN Tống Xuân Nghi\n-1TN02 bữa chiều của BN Cao Thị Thắm')
                          }
                          className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition"
                        >
                          Mẫu ngắn theo Tên BN
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-700">
                        Dán tin nhắn ngắn gọn từ phòng Dinh Dưỡng:
                      </label>
                      <textarea
                        rows={3}
                        placeholder="VD: -1BT01 bữa chiều của BN Tống Xuân Nghi, -1TN02 bữa chiều của BN Cao Thị Thắm..."
                        className={INPUT_CLS + ' text-xs'}
                        value={nutritionRawText}
                        onChange={(e) => setNutritionRawText(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleParseNutritionMessage}
                          className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm transition"
                        >
                          Bóc tách & Đối khớp bảng y lệnh
                        </button>
                      </div>
                    </div>

                    {parsedNutritionRows.length > 0 && (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                          <div className="bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 flex flex-wrap justify-between items-center gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span>Kết quả bóc tách ({parsedNutritionRows.length} mục)</span>
                              {parseTimestampLabel && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-300 px-2 py-0.5 text-[11px] font-mono text-sky-800">
                                  <Clock className="w-3 h-3 text-sky-600" /> {parseTimestampLabel}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setShowAddMissingPatient((v) => !v)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-bold shadow-sm transition"
                              >
                                <Plus className="w-3 h-3" /> Thêm BN thiếu
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setParsedNutritionRows([]);
                                  setEditingNutritionIndex(null);
                                  setShowAddMissingPatient(false);
                                  setTelegramPreviewText('');
                                }}
                                className="text-rose-600 hover:underline font-bold"
                              >
                                Xóa bảng nháp
                              </button>
                            </div>
                          </div>

                          {showAddMissingPatient && (
                            <div className="bg-emerald-50/80 border-b border-emerald-200 p-3 space-y-2 text-xs">
                              <div className="font-bold text-emerald-950">
                                Thêm nhanh bệnh nhân bị thiếu / tách sót vào bảng nháp:
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                                <input
                                  type="text"
                                  placeholder="Họ tên BN (VD: TRỊNH VIẾT ĐIỀN)"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold uppercase"
                                  value={extraPatientName}
                                  onChange={(e) => setExtraPatientName(e.target.value)}
                                />
                                <input
                                  type="text"
                                  placeholder="Mã CĐ (VD: GO01)"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold uppercase"
                                  value={extraPatientDietCode}
                                  onChange={(e) => setExtraPatientDietCode(e.target.value)}
                                />
                                <select
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                                  value={extraPatientSession}
                                  onChange={(e) => setExtraPatientSession(e.target.value)}
                                >
                                  {CLINICAL_MEAL_SESSIONS.map((s) => (
                                    <option key={s.sessionCode} value={s.sessionCode}>
                                      {s.label}
                                    </option>
                                  ))}
                                </select>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    className="w-20 px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-black text-center"
                                    value={extraPatientQty}
                                    onChange={(e) => setExtraPatientQty(Number(e.target.value) || -1)}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cleanName = String(extraPatientName || '').trim().toUpperCase();
                                      if (!cleanName) {
                                        toast.warning('Nhập họ tên bệnh nhân cần thêm.');
                                        return;
                                      }
                                      const codeClean = String(extraPatientDietCode || 'BT01').trim().toUpperCase();
                                      const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === extraPatientSession);
                                      const signedVal = Number(extraPatientQty) || -1;
                                      const ordDate = filterDate || new Date().toISOString().split('T')[0];
                                      const resolvedDept = filterDept !== 'ALL' ? filterDept : DEPARTMENT_ORDER[0];
                                      const addedRow = {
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
                                          birthYear: '',
                                          qty: Math.abs(signedVal) || 1,
                                          signedQty: signedVal,
                                          orderDate: ordDate,
                                          matchedOrderId: null,
                                          matchedOrderCurrentQty: null,
                                          matchedOrderNotes: '',
                                          matchedOrderBed: '',
                                          matchCount: 0,
                                          totalPatientRows: 0,
                                          totalPatientQty: 0,
                                          addedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                                        },
                                      };
                                      setParsedNutritionRows((prev) => [...prev, addedRow]);
                                      setExtraPatientName('');
                                      setShowAddMissingPatient(false);
                                      toast.success(`Đã thêm bệnh nhân ${cleanName} vào bảng nháp.`);
                                    }}
                                    className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                                  >
                                    Thêm
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                          <div className="max-h-64 overflow-y-auto divide-y text-xs">
                            {parsedNutritionRows.map((r, i) => {
                              const m = r._meta || {};
                              const isEditingThis = editingNutritionIndex === i;
                              return (
                                <div key={i} className="px-3 py-2.5 space-y-2 hover:bg-slate-50/70">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="flex items-start gap-2 min-w-0 flex-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const nextRows = parsedNutritionRows.filter((_, idx) => idx !== i);
                                          setParsedNutritionRows(nextRows);
                                          if (editingNutritionIndex === i) setEditingNutritionIndex(null);
                                        }}
                                        className="mt-0.5 p-1 rounded-md text-rose-600 hover:bg-rose-50 border border-rose-200 shrink-0"
                                        title="Xóa dòng này"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="font-bold text-slate-800">
                                            #{i + 1} · {m.patientName || 'BN'}
                                          </span>
                                          {m.birthYear && (
                                            <span className="text-slate-500 font-semibold">(NS: {m.birthYear})</span>
                                          )}
                                          {m.matchedOrderId ? (
                                            <span className="rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-[10px] font-bold">
                                              Khớp {m.matchCount || 1}/{m.totalPatientRows || 1}
                                            </span>
                                          ) : (
                                            <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[10px] font-bold">
                                              Ghi nhận điều chỉnh
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-slate-500 mt-0.5">
                                          {m.dept} · {m.sessionLabel} · {m.actionType === 'DECREASE' ? 'Hủy' : 'Bổ sung'}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      <div className="text-right font-mono">
                                        <span className="font-bold text-amber-800">{m.dietCode}</span>{' '}
                                        <span
                                          className={`font-black ${
                                            (m.signedQty || 0) < 0 ? 'text-rose-600' : 'text-emerald-700'
                                          }`}
                                        >
                                          {(m.signedQty || 0) > 0 ? `+${m.signedQty}` : m.signedQty}
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => setEditingNutritionIndex(isEditingThis ? null : i)}
                                        className="px-2 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700"
                                      >
                                        {isEditingThis ? 'Xong' : 'Sửa'}
                                      </button>
                                    </div>
                                  </div>

                                  {isEditingThis && (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 pl-7">
                                      <input
                                        type="text"
                                        placeholder="Tên bệnh nhân"
                                        className="px-2 py-1 border rounded text-xs font-bold"
                                        value={m.patientName || ''}
                                        onChange={(e) => {
                                          const newName = e.target.value.toUpperCase();
                                          setParsedNutritionRows((prev) =>
                                            prev.map((item, idx) =>
                                              idx === i
                                                ? {
                                                    ...item,
                                                    _meta: { ...item._meta, patientName: newName },
                                                  }
                                                : item
                                            )
                                          );
                                        }}
                                      />
                                      <input
                                        type="text"
                                        placeholder="Mã suất"
                                        className="px-2 py-1 border rounded text-xs font-mono font-bold"
                                        value={m.dietCode || ''}
                                        onChange={(e) => {
                                          const newCode = e.target.value.toUpperCase();
                                          const sObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === m.sessionCode);
                                          setParsedNutritionRows((prev) =>
                                            prev.map((item, idx) =>
                                              idx === i
                                                ? {
                                                    ...item,
                                                    meal_type: `${sObj?.label || m.sessionCode} [${newCode}]`,
                                                    _meta: { ...item._meta, dietCode: newCode },
                                                  }
                                                : item
                                            )
                                          );
                                        }}
                                      />
                                      <select
                                        className="px-2 py-1 border rounded text-xs"
                                        value={m.sessionCode || 'SESSION_05'}
                                        onChange={(e) => {
                                          const newSess = e.target.value;
                                          const sObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === newSess);
                                          setParsedNutritionRows((prev) =>
                                            prev.map((item, idx) =>
                                              idx === i
                                                ? {
                                                    ...item,
                                                    meal_type: `${sObj?.label || newSess} [${m.dietCode}]`,
                                                    _meta: {
                                                      ...item._meta,
                                                      sessionCode: newSess,
                                                      sessionLabel: sObj?.label || newSess,
                                                    },
                                                  }
                                                : item
                                            )
                                          );
                                        }}
                                      >
                                        {CLINICAL_MEAL_SESSIONS.map((s) => (
                                          <option key={s.sessionCode} value={s.sessionCode}>
                                            {s.label}
                                          </option>
                                        ))}
                                      </select>
                                      <input
                                        type="number"
                                        className="px-2 py-1 border rounded text-xs font-bold text-center"
                                        value={m.signedQty ?? -1}
                                        onChange={(e) => {
                                          const val = Number(e.target.value) || 0;
                                          setParsedNutritionRows((prev) =>
                                            prev.map((item, idx) =>
                                              idx === i
                                                ? {
                                                    ...item,
                                                    quantity: val,
                                                    _meta: {
                                                      ...item._meta,
                                                      signedQty: val,
                                                      qty: Math.abs(val) || 1,
                                                      actionType: val >= 0 ? 'INCREASE' : 'DECREASE',
                                                    },
                                                  }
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

                        <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3 space-y-1.5">
                          <label className="block text-xs font-bold text-sky-900">
                            Chỉnh sửa nội dung tin nhắn trước khi gửi Telegram cho Bếp:
                          </label>
                          <textarea
                            rows={5}
                            className={INPUT_CLS + ' bg-white font-mono text-xs'}
                            value={telegramPreviewText}
                            onChange={(e) => setTelegramPreviewText(e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    {lastNutritionSnapshot && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-rose-900">
                          <div className="font-bold">Đã thực thi: {lastNutritionSnapshot.label}</div>
                          <div className="text-[11px] text-rose-700 mt-0.5">
                            Nếu nhập nhầm rồi lỡ nhấn gửi, bấm nút bên cạnh để hoàn tác lại số suất cũ trên bảng ngay lập tức.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRestoreLastNutritionSnapshot}
                          disabled={restoringSnapshot}
                          className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 shrink-0"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${restoringSnapshot ? 'animate-spin' : ''}`} />
                          {restoringSnapshot ? 'Đang phục hồi...' : 'Phục hồi lại lệnh vừa gửi'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 border-t bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <div>
                  {(editingId || modalMode === 'SINGLE') && (
                    <button
                      type="button"
                      onClick={handleDeleteCurrentSingleOrder}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {editingId ? 'Xóa y lệnh này' : 'Xóa trắng form'}
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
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
                      onClick={handleSave}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 shadow"
                    >
                      <Save className="w-4 h-4" /> Lưu & Báo Telegram
                    </button>
                  )}

                  {!editingId && modalMode === 'PDF_ADD' && (
                    <button
                      onClick={handleImportSinglePdfInModal}
                      disabled={!modalPdfFile || modalPdfBusy}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 shadow disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" /> {modalPdfBusy ? 'Đang nhập...' : 'Chèn nối thêm PDF & Báo Telegram'}
                    </button>
                  )}

                  {!editingId && modalMode === 'NUTRITION_MSG' && (
                    <button
                      onClick={handleConfirmNutritionInsert}
                      disabled={parsedNutritionRows.length === 0 || nutritionSaving}
                      className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm flex items-center gap-1.5 shadow disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" /> {nutritionSaving ? 'Đang lưu...' : 'Lưu tin nhắn & Báo Telegram'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {deliveryOrder && <SablDeliveryDialog order={deliveryOrder} onClose={() => setDeliveryOrder(null)} onUpdated={fetchMeals} />}
      </div>
    </ErrorBoundary>
  );
}