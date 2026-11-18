import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Syringe, Activity, Soup, CheckCircle, Clock, Plus, Search, Edit2, Printer,
  X, Save, Truck, AlertTriangle, FileText, Upload, Download, Receipt, Trash2,
  Ban, RefreshCw
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { printThermalLabel } from '../../utils/thermalLabel.mjs';
import SablDeliveryDialog from './SablDeliveryDialog';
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

  return {
    ...order,
    patient_name: order.patient_name || '',
    bed,
    dept: order.department || '',
    diet,
    formula: order.diet_code || '',
    time: sessionObj?.defaultTime || '11:00',
    status: statusMap[order.status] || 'PENDING',
    quantity: Number(order.quantity) || 1,
    date_of_birth: order.date_of_birth || '',
    unit_price: Number(order.unit_price) || 0,
    notes: order.notes || '',
    ticket_number: order.ticket_number || '',
  };
};

export default function ClinicalMealsManager() {
  const [meals, setMeals] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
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

  // State cho Báo hủy / Đổi suất nhanh Zalo
  const [quickAdjustMeal, setQuickAdjustMeal] = useState(null);
  const [adjustAction, setAdjustAction] = useState('CANCEL'); // CANCEL | SWITCH_DIET
  const [adjustNewDietCode, setAdjustNewDietCode] = useState('BT05-11');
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
      (a, b) => rank(DEPARTMENT_ORDER.indexOf(a.department)) - rank(DEPARTMENT_ORDER.indexOf(b.department))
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

  useEffect(() => {
    fetchMeals();
    fetchRecipes();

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

  // Cổng nhập thông minh: hỗ trợ Excel ma trận 144 cột HIS, gói .ZIP 87 PDF hoặc nhiều file PDF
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

      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const parsed = await parseHisMatrixExcel(firstFile, filterDate);
        recordsToInsert = parsed.records;
        detectedOrderDate = parsed.orderDate;
        summaryBanner = `Excel HIS ngày ${formatDate(parsed.orderDate)}: ${parsed.totalMeals} suất (${parsed.records.length} dòng chế độ)`;
      } else if (lowerName.endsWith('.zip') || lowerName.endsWith('.pdf')) {
        const parsed = await parseClinicalPdfOrZipFiles(files);
        recordsToInsert = parsed.records;
        detectedOrderDate = parsed.records[0]?.order_date || filterDate;
        summaryBanner = `${parsed.processedPdfCount} phiếu PDF ngày ${formatDate(detectedOrderDate)}: ${parsed.totalMeals} suất (${parsed.records.length} bệnh nhân)`;
      } else {
        throw new Error('Định dạng chưa hỗ trợ. Vui lòng chọn file .xlsx (HIS), .zip hoặc .pdf.');
      }

      // Chèn theo từng lô 200 dòng để tránh nghẽn payload với gói 87 file PDF (~521 suất)
      const chunkSize = 200;
      for (let i = 0; i < recordsToInsert.length; i += chunkSize) {
        const chunk = recordsToInsert.slice(i, i + chunkSize);
        const { error } = await supabase.from('hnm_therapeutic_orders').insert(chunk);
        if (error) throw error;
      }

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

  // Xử lý Báo hủy / Đổi chế độ nhanh từ nhóm Zalo
  const handleQuickAdjustSubmit = async () => {
    if (!quickAdjustMeal) return;
    setAdjustSaving(true);
    try {
      const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === quickAdjustMeal.meal_session);
      const mealLabel = sessionObj ? sessionObj.label : quickAdjustMeal.meal_session;
      const qty = Number(quickAdjustMeal.quantity) || 1;

      if (adjustAction === 'CANCEL') {
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .update({
            status: 'Cancelled',
            notes: `[BÁO HỦY ZALO] ${adjustReason || 'Khoa báo hủy sát giờ'} | ${quickAdjustMeal.notes || ''}`.trim(),
          })
          .eq('id', quickAdjustMeal.id);
        if (error) throw error;

        await supabase.from('hnm_meal_adjustments').insert([
          {
            adjustment_date: quickAdjustMeal.order_date || filterDate,
            department_name: quickAdjustMeal.dept,
            meal_type: `${mealLabel} (${quickAdjustMeal.hospital_diet_code || ''})`,
            quantity: -qty,
            reason: `Hủy suất NB ${quickAdjustMeal.patient_name} (${quickAdjustMeal.patient_pid}): ${adjustReason || 'Báo hủy Zalo'}`,
          },
        ]);

        toast.success(`Đã báo hủy suất ${quickAdjustMeal.hospital_diet_code} của NB ${quickAdjustMeal.patient_name}`);
      } else {
        const newMeta = parseHospitalDietCode(adjustNewDietCode);
        const { error } = await supabase
          .from('hnm_therapeutic_orders')
          .update({
            hospital_diet_code: newMeta.fullCode,
            diet_code: `${newMeta.fullCode} (${newMeta.groupName})`,
            unit_price: newMeta.unitPrice,
            notes: `[ĐỔI TỪ ${quickAdjustMeal.hospital_diet_code}] ${adjustReason || 'Đổi chế độ Zalo'} | ${newMeta.nutrition}`.trim(),
          })
          .eq('id', quickAdjustMeal.id);
        if (error) throw error;

        await supabase.from('hnm_meal_adjustments').insert([
          {
            adjustment_date: quickAdjustMeal.order_date || filterDate,
            department_name: quickAdjustMeal.dept,
            meal_type: `${mealLabel}: ${quickAdjustMeal.hospital_diet_code} -> ${newMeta.fullCode}`,
            quantity: 0,
            reason: `Đổi chế độ NB ${quickAdjustMeal.patient_name}: ${adjustReason || 'Báo đổi Zalo'}`,
          },
        ]);

        toast.success(`Đã đổi chế độ sang ${newMeta.fullCode} cho NB ${quickAdjustMeal.patient_name}`);
      }

      setQuickAdjustMeal(null);
      setAdjustReason('');
      await fetchMeals();
    } catch (err) {
      toast.error(`Lỗi xử lý biến động: ${err.message}`);
    } finally {
      setAdjustSaving(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Bạn có chắc muốn xóa ${selectedIds.length} y lệnh đã chọn?\nThao tác này không thể hoàn tác!`)) return;

    setIsDeleting(true);
    try {
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().in('id', selectedIds);
      if (error) throw error;
      toast.success(`Đã xóa thành công ${selectedIds.length} y lệnh!`);
      setSelectedIds([]);
      fetchMeals();
    } catch (error) {
      toast.error(`Lỗi xóa hàng loạt: ${error.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(filteredMeals.map((m) => m.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleExportCSV = async () => {
    await exportMealsToCSV(filteredMeals, STATUS);
    toast.success('Đã xuất file CSV theo bộ lọc hiện tại!');
  };

  useEffect(() => {
    const checkAllergy = async () => {
      if (!form.patient_pid || !form.recipe_id) {
        setAllergyWarning(null);
        return;
      }
      setCheckingAllergy(true);
      try {
        const { data, error } = await supabase.rpc('check_allergy_conflict', {
          p_patient_code: form.patient_pid,
          p_dish_id: form.recipe_id,
        });
        if (error) throw error;
        setAllergyWarning(data && data.has_allergy ? data.message : null);
      } catch (err) {
        console.error('Lỗi check dị ứng:', err);
      } finally {
        setCheckingAllergy(false);
      }
    };
    checkAllergy();
  }, [form.patient_pid, form.recipe_id]);

  // Tổng hợp suất ăn thực tế (tự động loại trừ các suất đã báo hủy CANCELLED)
  const groupedSummary = useMemo(() => {
    const map = {};
    let totalQty = 0;
    let totalPrice = 0;
    let cancelledQty = 0;

    filteredMeals.forEach((m) => {
      const qty = Number(m.quantity) || 1;
      if (m.status === 'CANCELLED') {
        cancelledQty += qty;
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

  const handleSave = async () => {
    if (allergyWarning) {
      toast.error('Không thể lưu: Bệnh nhân bị dị ứng với món ăn này!');
      return;
    }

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
      toast.success(editingId ? 'Đã cập nhật y lệnh' : 'Đã thêm y lệnh');
      setShowOrderModal(false);
      fetchMeals();
    } catch (error) {
      toast.error(`Không lưu được y lệnh: ${error.message}`);
    }
  };

  const handleDelete = async (meal) => {
    if (!window.confirm(`Xóa y lệnh của ${meal.patient_name}?`)) return;
    try {
      const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', meal.id);
      if (error) throw error;
      toast.success('Đã xóa y lệnh');
      setSelectedIds((prev) => prev.filter((id) => id !== meal.id));
      fetchMeals();
    } catch (error) {
      toast.error(`Không xóa được y lệnh: ${error.message}`);
    }
  };

  const handlePrintTicket = (currentMeal) => {
    const printWindow = window.open('', '_blank');
    const currentDate = new Date();
    const formattedTime = currentDate.toLocaleTimeString('vi-VN');
    const formattedDate = currentDate.toLocaleDateString('vi-VN');

    const mealsToPrint = meals.filter(
      (m) =>
        m.status !== 'CANCELLED' &&
        m.dept === currentMeal.dept &&
        m.meal_session === currentMeal.meal_session &&
        new Date(m.order_date).toDateString() === new Date(currentMeal.order_date).toDateString()
    );

    if (mealsToPrint.length === 0 && currentMeal.status !== 'CANCELLED') mealsToPrint.push(currentMeal);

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

    const deptDisplay = currentMeal.department ? currentMeal.department.replace(' (CSNB)', '') : '';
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
              <td class="text-right">
                <strong>Số phiếu: ${currentMeal.ticket_number || '475110'}</strong>
              </td>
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
    setTimeout(() => {
      printWindow.print();
    }, 500);
  };

  const handlePrintLabel = () => {
    try {
      printThermalLabel(
        'SUẤT ĂN BỆNH LÝ',
        [
          ['Bệnh nhân / Khoa', showLabelModal.patient_name],
          ['Mã điều trị', showLabelModal.patient_pid],
          ['Số suất', showLabelModal.quantity],
          ['Khoa', showLabelModal.department],
          ['Phòng / giường', showLabelModal.room_bed],
          ['Mã chế độ ăn', showLabelModal.hospital_diet_code || showLabelModal.diet_code],
          ['Ngày / khung bữa', `${showLabelModal.order_date || ''} / ${showLabelModal.meal_session || ''}`],
        ],
        showLabelModal.id
      );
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
            <input
              type="file"
              multiple
              accept=".xlsx, .xls, .csv, .pdf, .zip"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileUpload}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 flex items-center gap-2 shadow-sm disabled:opacity-50"
            >
              <Upload size={16} /> {importing ? 'Đang bóc tách...' : 'Nhập HIS (Excel / ZIP / PDF)'}
            </button>
            <button
              onClick={handleExportCSV}
              className="px-3 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-sm font-bold hover:bg-blue-100 flex items-center gap-2"
            >
              <Download size={16} /> Xuất CSV
            </button>
            <button
              type="button"
              onClick={fetchMeals}
              disabled={loading}
              className="px-3 py-2 bg-white text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
              title="Đồng bộ dữ liệu mới nhất"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {selectedIds.length > 0 && (
              <button
                onClick={handleDeleteSelected}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 text-white rounded-lg text-sm font-bold hover:bg-rose-700 flex items-center gap-2 shadow-sm transition animate-fadeIn"
              >
                <Trash2 size={16} /> Xóa đã chọn ({selectedIds.length})
              </button>
            )}
            <button
              onClick={() => {
                setForm({ ...EMPTY_FORM, order_date: filterDate || EMPTY_FORM.order_date });
                setEditingId(null);
                setAllergyWarning(null);
                setShowOrderModal(true);
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition"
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
            className={`rounded-xl px-4 py-2 text-xs font-black transition ${
              filterSession === 'ALL'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Tất cả 6 bữa ({meals.filter((m) => !filterDate || m.order_date === filterDate).length})
          </button>
          {CLINICAL_MEAL_SESSIONS.map((session) => (
            <button
              key={session.sessionCode}
              type="button"
              onClick={() => setFilterSession(session.sessionCode)}
              className={`rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap transition ${
                filterSession === session.sessionCode
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {session.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row gap-4">
          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="px-3 py-2 border rounded-lg text-sm bg-slate-50 outline-none md:w-72"
          >
            <option value="ALL">Tất cả 22 Khoa lâm sàng</option>
            {DEPARTMENT_ORDER.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="date"
            lang="vi"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-3 py-2 border rounded-lg text-sm bg-slate-50 outline-none md:w-48 text-slate-700 font-bold"
            title="Lọc theo ngày y lệnh"
          />
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên NB, mã PID, giường, mã chế độ ăn (HP01A, DD06A, BT01)..."
              className={INPUT_CLS + ' pl-9'}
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
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                <thead className="bg-slate-50 border-b text-slate-600">
                  <tr>
                    <th className="px-2 py-2 w-10 text-center">
                      <input
                        type="checkbox"
                        className="w-4 h-4 cursor-pointer accent-blue-600"
                        checked={allSelected}
                        onChange={handleSelectAll}
                      />
                    </th>
                    <th className="px-2 py-2 font-semibold text-center w-10">STT</th>
                    <th className="px-2 py-2 font-semibold text-center">Mã điều trị</th>
                    <th className="px-2 py-2 font-semibold whitespace-nowrap">Họ tên bệnh nhân</th>
                    <th className="px-2 py-2 font-semibold text-center">SL</th>
                    <th className="px-2 py-2 font-semibold text-center">Khung giờ</th>
                    <th className="px-2 py-2 font-semibold">Buồng/Giường</th>
                    <th className="px-2 py-2 font-semibold">Mã Chế độ & Dinh dưỡng</th>
                    <th className="px-2 py-2 font-semibold text-right">Đơn giá</th>
                    <th className="px-2 py-2 font-semibold text-center">Trạng thái</th>
                    <th className="px-2 py-2 font-semibold text-right sticky right-0 bg-slate-50 z-10 border-l shadow-[-4px_0_10px_-4px_rgba(0,0,0,0.1)]">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loading ? (
                    <tr>
                      <td colSpan="11" className="p-8">
                        <LoadingState rows={5} variant="row" label="Đang tải y lệnh..." />
                      </td>
                    </tr>
                  ) : filteredMeals.length === 0 ? (
                    <tr>
                      <td colSpan="11" className="p-12">
                        <EmptyState
                          icon={FileText}
                          title="Chưa có y lệnh nào"
                          description={
                            searchTerm
                              ? 'Không tìm thấy y lệnh phù hợp với từ khóa.'
                              : "Bấm 'Nhập HIS (Excel / ZIP / PDF)' hoặc 'Thêm Y lệnh' để tạo chỉ định."
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredMeals.map((meal, index) => {
                      const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === meal.meal_session);
                      const isCancelled = meal.status === 'CANCELLED';
                      return (
                        <tr
                          key={meal.id}
                          className={`group transition-colors ${
                            isCancelled
                              ? 'bg-rose-50/40 text-slate-400'
                              : selectedIds.includes(meal.id)
                              ? 'bg-blue-50/50 hover:bg-slate-50'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-2 py-2 text-center">
                            <input
                              type="checkbox"
                              className="w-4 h-4 cursor-pointer accent-blue-600"
                              checked={selectedIds.includes(meal.id)}
                              onChange={() => handleSelectOne(meal.id)}
                            />
                          </td>
                          <td className="px-2 py-2 text-center font-semibold text-slate-500">{index + 1}</td>
                          <td className="px-2 py-2 text-center font-mono text-slate-700">{meal.patient_pid}</td>
                          <td className="px-2 py-2 font-bold text-slate-800">
                            <div>{meal.patient_name}</div>
                            <div className="text-[11px] font-normal text-slate-500">{meal.dept}</div>
                          </td>
                          <td className="px-2 py-2 text-center">
                            <span className="bg-blue-100 text-blue-800 font-black px-2 py-1 rounded-lg border border-blue-200">
                              {meal.quantity}
                            </span>
                          </td>
                          <td className="px-2 py-2 text-center text-xs font-bold text-sky-700">
                            {sessionObj ? `${sessionObj.hourCode}h` : meal.meal_session}
                          </td>
                          <td className="px-2 py-2 text-slate-600">{meal.room_bed}</td>
                          <td className="px-2 py-2">
                            <span
                              className="bg-amber-100 text-amber-800 font-mono font-bold px-2 py-1 rounded border border-amber-200 text-xs block truncate max-w-[260px]"
                              title={meal.notes || meal.hospital_diet_code}
                            >
                              {meal.hospital_diet_code} — {meal.notes || meal.formula}
                            </span>
                          </td>
                          <td className="px-2 py-2 text-right font-semibold text-emerald-600">
                            {meal.unit_price ? Number(meal.unit_price).toLocaleString('vi-VN') : '0'}
                          </td>
                          <td className="px-2 py-2 text-center">
                            <span className={`inline-flex rounded-md px-2 py-1 text-xs font-bold ${STATUS[meal.status]?.color}`}>
                              {STATUS[meal.status]?.label || meal.status}
                            </span>
                          </td>
                          <td
                            className={`px-2 py-2 text-right sticky right-0 z-10 border-l shadow-[-4px_0_10px_-4px_rgba(0,0,0,0.1)] ${
                              selectedIds.includes(meal.id) ? 'bg-blue-50' : 'bg-white group-hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-end gap-1">
                              {!isCancelled && (
                                <button
                                  onClick={() => {
                                    setQuickAdjustMeal(meal);
                                    setAdjustAction('CANCEL');
                                    setAdjustNewDietCode(meal.hospital_diet_code || 'BT05-11');
                                    setAdjustReason('');
                                  }}
                                  className="p-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50"
                                  title="Báo hủy / Đổi suất nhanh (Zalo)"
                                >
                                  <Ban className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => handlePrintTicket(meal)}
                                className="p-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                                title="In Phiếu Báo Ăn"
                              >
                                <Receipt className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setShowLabelModal(meal)}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                                title="In tem nhiệt"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setDeliveryOrder(meal)}
                                className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                title="Giao nhận SABL"
                              >
                                <Truck className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleEdit(meal)}
                                className="p-1.5 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50"
                                title="Sửa y lệnh"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(meal)}
                                className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                                title="Xóa y lệnh"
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

        {/* Bảng Tổng hợp suất ăn thực tế (đã trừ suất báo hủy) */}
        {!loading && filteredMeals.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-100 px-4 py-3 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" /> Tổng hợp suất ăn thực tế (Định tuyến Bếp B1)
              </h3>
              <div className="text-sm font-semibold text-slate-700">
                Thực nấu: <span className="text-blue-600 text-lg font-black">{groupedSummary.totalQty}</span> suất
                {groupedSummary.cancelledQty > 0 && (
                  <span className="ml-2 text-rose-600 font-bold">(Đã trừ {groupedSummary.cancelledQty} suất báo hủy)</span>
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
                        <span className="bg-blue-100 text-blue-800 font-black px-2 py-1 rounded-lg border border-blue-200">
                          {row.qty}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right font-bold text-emerald-600">{formatMoney(row.total)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                    <td colSpan="3" className="px-4 py-3 text-center uppercase text-slate-700">
                      Tổng cộng thực tế
                    </td>
                    <td className="px-4 py-3 text-center text-blue-700 text-base">{groupedSummary.totalQty}</td>
                    <td className="px-4 py-3 text-right text-emerald-600 text-base">{formatMoney(groupedSummary.totalPrice)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal Báo hủy / Đổi chế độ nhanh Zalo */}
        {quickAdjustMeal && (
          <div className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-fadeIn">
              <div className="bg-amber-600 px-4 py-3 flex justify-between items-center text-white">
                <h3 className="font-bold flex items-center gap-2">
                  <Ban className="w-5 h-5" /> Xử lý Biến động Sát giờ (Zalo)
                </h3>
                <button onClick={() => setQuickAdjustMeal(null)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm">
                  <p className="font-bold text-slate-800">
                    NB: {quickAdjustMeal.patient_name} ({quickAdjustMeal.patient_pid})
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {quickAdjustMeal.dept} · {quickAdjustMeal.room_bed}
                  </p>
                  <p className="text-xs font-mono font-bold text-amber-800 mt-1">
                    Suất hiện tại: {quickAdjustMeal.hospital_diet_code} (SL: {quickAdjustMeal.quantity})
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustAction('CANCEL')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold border ${
                      adjustAction === 'CANCEL'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Báo hủy suất (-{quickAdjustMeal.quantity})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustAction('SWITCH_DIET')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold border ${
                      adjustAction === 'SWITCH_DIET'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Đổi mã chế độ ăn
                  </button>
                </div>

                {adjustAction === 'SWITCH_DIET' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Chọn mã chế độ ăn mới</label>
                    <select
                      className={INPUT_CLS}
                      value={adjustNewDietCode}
                      onChange={(e) => setAdjustNewDietCode(e.target.value)}
                    >
                      {Object.keys(HOSPITAL_DIET_ITEMS).map((code) => (
                        <option key={code} value={code}>
                          {code} — {HOSPITAL_DIET_ITEMS[code].unitPrice.toLocaleString('vi-VN')}đ ({HOSPITAL_DIET_ITEMS[code].nutrition.slice(0, 45)}...)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lý do / Người báo trên nhóm Zalo
                  </label>
                  <input
                    type="text"
                    placeholder="VD: Khoa Hô hấp báo hủy bữa 18h do NB ra viện..."
                    className={INPUT_CLS}
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
                <button onClick={() => setQuickAdjustMeal(null)} className="px-4 py-2 border rounded-lg text-sm">
                  Đóng
                </button>
                <button
                  onClick={handleQuickAdjustSubmit}
                  disabled={adjustSaving}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-sm disabled:opacity-50"
                >
                  {adjustSaving ? 'Đang lưu...' : 'Xác nhận cập nhật'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Thêm / Sửa Y lệnh */}
        {showOrderModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden animate-fadeIn">
              <div className="bg-slate-900 px-4 py-3 flex justify-between text-white">
                <h3 className="font-bold">{editingId ? 'Sửa' : 'Thêm'} Y lệnh Bệnh lý</h3>
                <button onClick={() => setShowOrderModal(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Mã điều trị (PID)"
                    className={INPUT_CLS}
                    value={form.patient_pid || ''}
                    onChange={(e) => setForm({ ...form, patient_pid: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Họ tên bệnh nhân"
                    className={INPUT_CLS}
                    value={form.patient_name}
                    onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="date"
                    lang="vi"
                    className={INPUT_CLS}
                    value={form.date_of_birth || ''}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Buồng/Giường (VD: BB 3B - 216)"
                    className={INPUT_CLS}
                    value={form.bed}
                    onChange={(e) => setForm({ ...form, bed: e.target.value })}
                  />
                </div>
                <select className={INPUT_CLS} value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value })}>
                  {DEPARTMENT_ORDER.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <label className="block text-xs font-bold text-amber-800 mb-1">Mã Suất ăn chuẩn</label>
                    <input
                      type="text"
                      list="hospital-diet-codes"
                      placeholder="VD: HP01A-12"
                      className={INPUT_CLS + ' font-mono font-bold text-amber-700'}
                      value={form.hospital_diet_code || ''}
                      onChange={(e) => {
                        const code = e.target.value;
                        const meta = parseHospitalDietCode(code);
                        setForm({
                          ...form,
                          hospital_diet_code: code,
                          unit_price: meta.unitPrice,
                          meal_session: meta.sessionCode,
                          notes: meta.nutrition || form.notes,
                        });
                      }}
                    />
                    <datalist id="hospital-diet-codes">
                      {Object.keys(HOSPITAL_DIET_ITEMS).map((code) => (
                        <option key={code} value={code} />
                      ))}
                    </datalist>
                  </div>
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <label className="block text-xs font-bold text-blue-800 mb-1">Số lượng</label>
                    <input
                      type="number"
                      min="1"
                      className={INPUT_CLS + ' font-bold text-blue-700'}
                      value={form.quantity || 1}
                      onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                    />
                  </div>
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <label className="block text-xs font-bold text-emerald-800 mb-1">Đơn giá (đ)</label>
                    <input
                      type="number"
                      min="0"
                      className={INPUT_CLS + ' font-bold text-emerald-700'}
                      value={form.unit_price || 0}
                      onChange={(e) => setForm({ ...form, unit_price: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <label className="block text-xs font-bold text-slate-700">
                    Khung bữa ăn (6 mốc HIS)
                    <select
                      className={INPUT_CLS + ' mt-1'}
                      value={form.meal_session || 'SESSION_03'}
                      onChange={(e) => setForm({ ...form, meal_session: e.target.value })}
                    >
                      {CLINICAL_MEAL_SESSIONS.map((session) => (
                        <option key={session.sessionCode} value={session.sessionCode}>
                          {session.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-bold text-slate-700">
                    Ngày ăn
                    <input
                      type="date"
                      className={INPUT_CLS + ' mt-1'}
                      value={form.order_date || ''}
                      onChange={(e) => setForm({ ...form, order_date: e.target.value })}
                    />
                  </label>
                </div>

                <input
                  type="text"
                  placeholder="Thông số dinh dưỡng (E - P - L - G) & Ghi chú..."
                  className={INPUT_CLS}
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
                  <label className="block text-sm font-bold text-blue-800">Kiểm tra Dị ứng (Bắt buộc)</label>
                  <select
                    className={INPUT_CLS}
                    value={form.recipe_id || ''}
                    onChange={(e) => {
                      const selected = recipes.find((r) => r.id === e.target.value);
                      setForm({ ...form, recipe_id: selected?.id || '', formula: selected?.name || form.formula });
                    }}
                  >
                    <option value="">-- Chọn món ăn từ danh mục --</option>
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>

                  {checkingAllergy && <p className="text-xs text-blue-600 italic animate-pulse">Đang quét dữ liệu dị ứng bệnh nhân...</p>}
                  {allergyWarning && (
                    <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-start gap-2 animate-pulse">
                      <AlertTriangle className="w-5 h-5 shrink-0" />
                      <div className="text-sm font-bold">{allergyWarning}</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
                <button onClick={() => setShowOrderModal(false)} className="px-4 py-2 border rounded-lg">
                  Hủy
                </button>
                <button
                  onClick={handleSave}
                  disabled={!!allergyWarning || checkingAllergy}
                  className={`px-4 py-2 text-white font-bold rounded-lg flex gap-1 ${
                    allergyWarning || checkingAllergy ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  <Save className="w-4 h-4" /> Lưu Y Lệnh
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal Xem trước Tem Nhiệt */}
        {showLabelModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
              <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white">
                <h3 className="font-bold flex items-center gap-2">
                  <Printer className="w-5 h-5 text-emerald-400" /> Xem trước Tem
                </h3>
                <button onClick={() => setShowLabelModal(null)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 bg-slate-200 flex justify-center">
                <div className="bg-white w-[300px] h-[180px] shadow-lg p-2.5 flex flex-col justify-between border border-slate-300">
                  <div className="border-b-2 border-black pb-1 flex justify-between items-start">
                    <div>
                      <div className="font-black text-[14px] uppercase">{showLabelModal.patient_name}</div>
                      <div className="text-[10px] font-bold">Mã BN: {showLabelModal.patient_pid}</div>
                    </div>
                    <div className="text-[9px] font-black text-white bg-black px-1.5 py-0.5 rounded">BỆNH LÝ</div>
                  </div>
                  <div className="flex-1">
                    <div className="text-[11px] font-black bg-red-600 text-white px-1 py-0.5 inline-block mb-1 rounded-sm uppercase">
                      {showLabelModal.hospital_diet_code || DIET_TYPES[showLabelModal.diet]?.label}
                    </div>
                    <div className="text-[10px] font-bold leading-tight mt-1 line-clamp-2">
                      {showLabelModal.notes || showLabelModal.formula}
                    </div>
                  </div>
                  <div className="flex justify-between items-end border-t pt-1 mt-1">
                    <div>
                      <div className="text-[9px] font-bold">
                        {showLabelModal.dept} - {showLabelModal.room_bed}
                      </div>
                      <div className="text-[9px] font-bold">Bữa: {showLabelModal.meal_session}</div>
                    </div>
                    <div className="text-[10px] font-black text-blue-700">SL: {showLabelModal.quantity}</div>
                  </div>
                </div>
              </div>
              <div className="p-4 flex gap-2">
                <button onClick={() => setShowLabelModal(null)} className="flex-1 py-2 border rounded-lg font-semibold">
                  Đóng
                </button>
                <button
                  onClick={handlePrintLabel}
                  className="flex-[2] py-2 bg-emerald-600 text-white rounded-lg font-bold flex justify-center gap-2"
                >
                  <Printer className="w-4 h-4" /> Mở hộp thoại in
                </button>
              </div>
            </div>
          </div>
        )}

        {deliveryOrder && (
          <SablDeliveryDialog order={deliveryOrder} onClose={() => setDeliveryOrder(null)} onUpdated={fetchMeals} />
        )}
      </div>
    </ErrorBoundary>
  );
}