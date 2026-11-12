import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Syringe, Activity, Soup, CheckCircle, Clock, Plus, Search, Edit2, Printer, X, Save, Truck, AlertTriangle, FileText, Upload, Download, Receipt, Trash2 } from 'lucide-react';
import { RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { isMockDataEnabled } from '../../lib/supabase';
import { toast } from 'sonner';
import { printThermalLabel } from '../../utils/thermalLabel.mjs';
import SablDeliveryDialog from './SablDeliveryDialog';
import {
  deleteMockTherapeuticOrder,
  listMockTherapeuticOrders,
  saveMockTherapeuticOrder
} from './sablMockStore.mjs';
import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const DEPARTMENT_ORDER = [
  "Khoa Hồi sức – Cấp cứu – Chống độc (CSNB)", "Khoa Tim mạch (CSNB)", "Khoa Nhi + Sơ sinh (CSNB)", "Khoa Ngoại tổng hợp (CSNB)", "Khoa Phụ sản (CSNB)", "Khoa Gây mê Hồi sức (CSNB)", "Khoa Y học hạt nhân & Ung bướu (CSNB)", "Khoa Huyết học và Truyền máu (CSNB)", "Khoa Bệnh nhiệt đới (CSNB)", "Khoa Dị ứng – MDLS (CSNB)", "Khoa Hô hấp (CSNB)", "Khoa Tiêu hoá – Gan mật (CSNB)", "Khoa Thận và lọc máu (CSNB)", "Khoa Nội tiết và ĐTĐ (CSNB)", "Khoa Cơ xương khớp (CSNB)", "Liên khoa Mắt – RHM (CSNB)", "Khoa Tai mũi họng (CSNB)", "Khoa Thần kinh (CSNB)", "Khoa Phục hồi chức năng (CSNB)", "Khoa Da liễu và Bỏng (CSNB)", "Khoa Tâm thần (CSNB)", "Khoa Y Học Cổ Truyền (CSNB)"
];

const DIET_TYPES = {
  BOM_XONG: { label: 'Bơm xông Xilanh', color: 'bg-red-100 text-red-700 border-red-300', icon: Syringe },
  AN_NHAT: { label: 'Muối nhạt < 1.5g', color: 'bg-amber-100 text-amber-700 border-amber-300', icon: Activity },
  CHAO_XAY: { label: 'Cháo xay mịn', color: 'bg-blue-100 text-blue-700 border-blue-300', icon: Soup },
  TIEU_DUONG: { label: 'Đái tháo đường', color: 'bg-purple-100 text-purple-700 border-purple-300', icon: Clock },
  BINH_THUONG: { label: 'Bình thường', color: 'bg-emerald-100 text-emerald-700 border-emerald-300', icon: CheckCircle },
};

const STATUS = {
  PENDING: { label: 'Chờ xử lý', color: 'text-slate-600 bg-slate-100' },
  PREPARING: { label: 'Đang chế biến', color: 'text-amber-600 bg-amber-100' },
  PACKAGED: { label: 'Đã đóng gói', color: 'text-blue-600 bg-blue-100' },
  DELIVERED: { label: 'Đã giao khoa', color: 'text-emerald-600 bg-emerald-100' },
};

const EMPTY_FORM = { 
  patient_pid: '', patient_name: '', bed: '', dept: 'Khoa Hô hấp (CSNB)', doctor: '', diagnosis: '', 
  diet: 'BINH_THUONG', formula: '', recipe_id: '', details: '', time: '11:30', 
  meal_session: 'SESSION_03', hospital_diet_code: '', quantity: 1,
  date_of_birth: '', unit_price: 0, notes: '', ticket_number: ''
};
const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

const MEAL_SESSIONS = [
  { code: 'SESSION_01', label: 'Bữa sáng chính (~06:00)', time: '06:00' },
  { code: 'SESSION_02', label: 'Bữa phụ sáng (~09:00)', time: '09:00' },
  { code: 'SESSION_03', label: 'Bữa trưa chính (~11:00)', time: '11:00' },
  { code: 'SESSION_04', label: 'Bữa phụ chiều (~14:30)', time: '14:30' },
  { code: 'SESSION_05', label: 'Bữa tối chính (~17:00)', time: '17:00' },
  { code: 'SESSION_06', label: 'Bữa phụ tối (~21:00)', time: '21:00' }
];

const DIET_CODE_MAP = {
  BOM_XONG: ['bơm', 'xông', 'xilanh'],
  AN_NHAT: ['nhạt', 'ít muối'],
  CHAO_XAY: ['cháo', 'xay', 'mịn'],
  TIEU_DUONG: ['đái tháo đường', 'tiểu đường'],
  BINH_THUONG: ['bình thường']
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth()+1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

const formatMoney = (amount) => {
  return Number(amount || 0).toLocaleString('vi-VN');
};

const normalizeTherapeuticOrder = (order) => {
  const dietText = String(order.diet_code || '').toLowerCase();
  const diet = Object.entries(DIET_CODE_MAP).find(([, keywords]) => keywords.some(keyword => dietText.includes(keyword)))?.[0] || 'BINH_THUONG';
  const bed = String(order.room_bed || '').replace(/^.*[-/]\s*[Gg]\.?/, '').trim() || order.room_bed || '';
  const statusMap = { Pending: 'PENDING', Processing: 'PREPARING', PREPARING: 'PREPARING', PACKAGED: 'PACKAGED', Delivered: 'DELIVERED', DELIVERED: 'DELIVERED', Cancelled: 'PENDING' };

  return {
    ...order,
    patient_name: order.patient_name || '',
    bed,
    dept: order.department || '',
    doctor: '',
    diagnosis: '',
    diet,
    formula: order.diet_code || '',
    details: `${order.meal_session || ''} - Mã BN: ${order.patient_pid || ''}`,
    time: MEAL_SESSIONS.find(session => session.code === order.meal_session)?.time
      || (order.meal_session === 'Sáng' ? '06:30' : order.meal_session === 'Trưa' ? '11:30' : '16:30'),
    status: statusMap[order.status] || 'PENDING',
    quantity: order.quantity || 1,
    date_of_birth: order.date_of_birth || '',
    unit_price: order.unit_price || 0,
    notes: order.notes || '',
    ticket_number: order.ticket_number || ''
  };
};

const extractTextFromPDF = async (file) => {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    fullText += textContent.items.map(item => item.str).join(' ') + '\n';
  }
  return fullText;
};

export default function ClinicalMealsManager() {
  const [meals, setMeals] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterDate, setFilterDate] = useState(''); 
  
  const [showLabelModal, setShowLabelModal] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [deliveryOrder, setDeliveryOrder] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [allergyWarning, setAllergyWarning] = useState(null);
  const [checkingAllergy, setCheckingAllergy] = useState(false);

  const [selectedIds, setSelectedIds] = useState([]);
  const [isDeleting, setIsDeleting] = useState(false);

  const fileInputRef = useRef(null);

  const fetchMeals = async () => {
    setLoading(true);
    setFetchError(null);
    setSelectedIds([]);
    try {
      if (isMockDataEnabled) {
        setMeals(listMockTherapeuticOrders().map(normalizeTherapeuticOrder));
        return;
      }
      const { data, error } = await supabase.from('hnm_therapeutic_orders').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setMeals((data || []).map(normalizeTherapeuticOrder));
    } catch (error) {
      setFetchError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipes = async () => {
    if (isMockDataEnabled) return;
    const { data } = await supabase.from('hnm_dishes').select('id, dish_name');
    if (data) {
      setRecipes(data.map(d => ({ id: d.id, name: d.dish_name })));
    }
  };

  useEffect(() => {
    fetchMeals();
    fetchRecipes();
    if (isMockDataEnabled) return undefined;

    const channel = supabase.channel('clinical-meals-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchMeals)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isPDF = file.name.toLowerCase().endsWith('.pdf');
    
    try {
      let payloads = [];

      if (isPDF) {
        const text = await extractTextFromPDF(file);
        const regex = /(\d+)\s+(\d{8,15})\s+([A-ZÀ-Ỹ\s]{5,50})\s+(\d{2}\/\d{2}\/\d{4})\s+(.*?)\s+\[(.*?)\]\s+(HP\d+[A-Z0-9-]*|.*?)\s+(\d+)\s+([\d\.]+)/g;
        
        let match;
        while ((match = regex.exec(text)) !== null) {
          const pid = match[2];
          const name = match[3].trim();
          const dob = match[4];
          const room = match[5].trim();
          const dept = match[6].trim();
          const dietCode = match[7].trim();
          const qty = parseInt(match[8], 10);
          const price = parseInt(match[9].replace(/[.,]/g, ''), 10) || 0;

          if (qty > 0) {
            payloads.push({
              patient_pid: String(pid),
              patient_name: name,
              date_of_birth: dob && dob.includes('/') ? dob.split('/').reverse().join('-') : null,
              room_bed: room,
              department: dept,
              hospital_diet_code: dietCode,
              diet_code: dietCode,
              quantity: qty,
              unit_price: price,
              meal_session: 'SESSION_03',
              order_date: new Date().toISOString().split('T')[0],
              status: 'Pending',
              ticket_number: `PN-${Date.now().toString().slice(-6)}`
            });
          }
        }
        if (payloads.length === 0) throw new Error("Không đọc được dữ liệu từ PDF. Vui lòng kiểm tra lại định dạng.");
      } else {
        const arrayBuffer = await file.arrayBuffer(); 
        const wb = XLSX.read(arrayBuffer, { type: 'array' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        
        if (rows.length === 0) throw new Error("File Excel trống!");

        let headerRowIndex = -1;
        let deptColIndex = -1;
        let qtyColIndex = -1;
        
        for (let i = 0; i < Math.min(rows.length, 20); i++) {
          const rowStr = rows[i].join(' ').toLowerCase();
          if (rowStr.includes('tên khoa')) {
            headerRowIndex = i;
            deptColIndex = rows[i].findIndex(cell => String(cell).toLowerCase().trim().includes('tên khoa'));
            qtyColIndex = rows[i].findIndex(cell => String(cell).toLowerCase().trim().includes('số lượng') || String(cell).toLowerCase().trim().includes('sl'));
            break;
          }
        }

        if (headerRowIndex === -1 || deptColIndex === -1) {
          throw new Error("Không nhận diện được cấu trúc file Excel (thiếu cột 'Tên khoa').");
        }

        for (let i = headerRowIndex + 1; i < rows.length; i++) {
          const row = rows[i];
          const deptName = row[deptColIndex];
          if (!deptName || String(deptName).toLowerCase().includes('tổng') || String(deptName).trim() === '') continue;

          let qty = 0;
          if (qtyColIndex !== -1 && row[qtyColIndex] !== undefined) {
            const parsedQty = Number(row[qtyColIndex]);
            if (!isNaN(parsedQty) && parsedQty > 0) qty = parsedQty;
          }

          if (qty > 0) {
            payloads.push({
              patient_pid: `TOTAL-${Date.now()}-${i}`,
              patient_name: String(deptName).trim(),
              department: String(deptName).trim(),
              room_bed: 'Tổng hợp',
              hospital_diet_code: null,
              diet_code: 'Món thường',
              quantity: qty,
              meal_session: 'SESSION_03',
              order_date: new Date().toISOString().split('T')[0],
              status: 'Pending',
              ticket_number: `PN-${Date.now().toString().slice(-6)}`
            });
          }
        }
      }

      if (payloads.length === 0) throw new Error("Không tìm thấy suất ăn nào để import.");

      const { error } = await supabase.from('hnm_therapeutic_orders').insert(payloads);
      if (error) throw error;
      
      toast.success(`Đã nhập thành công ${payloads.length} y lệnh!`);
      fetchMeals();
    } catch (err) {
      toast.error("Lỗi import: " + err.message);
    } finally {
      e.target.value = null;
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
      setSelectedIds(filteredMeals.map(m => m.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleExportCSV = () => {
    const ws = XLSX.utils.json_to_sheet(meals.map(m => ({
      'Mã điều trị': m.patient_pid,
      'Tên Khoa / Bệnh nhân': m.patient_name,
      'Khoa': m.dept,
      'Buồng/Giường': m.room_bed,
      'Mã suất ăn': m.hospital_diet_code || '',
      'Số lượng': m.quantity,
      'Đơn giá': m.unit_price,
      'Trạng thái': STATUS[m.status]?.label || m.status
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DanhSachYLe');
    XLSX.writeFile(wb, `Bao_cao_suat_an_${new Date().toISOString().split('T')[0]}.csv`, { bookType: 'csv' });
    toast.success("Đã xuất file CSV. Bạn có thể mở bằng Google Sheets!");
  };

  useEffect(() => {
    const checkAllergy = async () => {
      if (!form.patient_pid || !form.recipe_id || isMockDataEnabled) {
        setAllergyWarning(null);
        return;
      }
      setCheckingAllergy(true);
      try {
        const { data, error } = await supabase.rpc('check_allergy_conflict', {
          p_patient_code: form.patient_pid,
          p_dish_id: form.recipe_id
        });
        if (error) throw error;

        if (data && data.has_allergy) {
          setAllergyWarning(data.message);
        } else {
          setAllergyWarning(null);
        }
      } catch (err) {
        console.error("Lỗi check dị ứng:", err);
      } finally {
        setCheckingAllergy(false);
      }
    };

    checkAllergy();
  }, [form.patient_pid, form.recipe_id]);

  const filteredMeals = useMemo(() => {
    const filtered = meals.filter(m => {
      const matchSearch = 
        m.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        m.bed?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.hospital_diet_code?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDept = filterDept === 'ALL' || m.dept === filterDept;
      const matchDate = !filterDate || m.order_date === filterDate; 
      
      return matchSearch && matchDept && matchDate;
    });

    return filtered.sort((a, b) => {
      const indexA = DEPARTMENT_ORDER.indexOf(a.department);
      const indexB = DEPARTMENT_ORDER.indexOf(b.department);
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });
  }, [meals, searchTerm, filterDept, filterDate]);

  const groupedSummary = useMemo(() => {
    const map = {};
    let totalQty = 0;
    let totalPrice = 0;

    filteredMeals.forEach(m => {
      const code = m.hospital_diet_code || m.formula || 'Món thường';
      const nutrition = m.notes || "Trưa-E: 320-340 kcal, P:17-19g, L: 10-12g, G: 40-42g";
      const key = `${code}- ${nutrition}`;
      const qty = Number(m.quantity) || 1;
      const price = Number(m.unit_price) || 0;

      if (!map[key]) {
        map[key] = { code, nutrition, qty: 0, price: price, total: 0 };
      }
      map[key].qty += qty;
      map[key].total += (qty * price);

      totalQty += qty;
      totalPrice += (qty * price);
    });

    return { rows: Object.values(map), totalQty, totalPrice };
  }, [filteredMeals]);

  const handleSave = async () => {
    if (allergyWarning) {
      toast.error("Không thể lưu: Bệnh nhân bị dị ứng với món ăn này!");
      return;
    }

    if (!form.patient_name || !form.bed) {
      toast.error('Nhập tên bệnh nhân và giường');
      return;
    }
    
    const therapeuticForm = {
      patient_pid: form.patient_pid || `BN-${form.id || Date.now()}`,
      patient_name: form.patient_name,
      department: form.dept,
      room_bed: form.bed,
      hospital_diet_code: form.hospital_diet_code || null, 
      diet_code: form.formula || DIET_TYPES[form.diet]?.label || form.diet,
      quantity: Number(form.quantity) || 1,
      date_of_birth: form.date_of_birth || null,
      unit_price: Number(form.unit_price) || 0,
      notes: form.notes || null,
      ticket_number: form.ticket_number || `PN-${Date.now().toString().slice(-6)}`,
      meal_session: form.meal_session || 'SESSION_03',
      order_date: form.order_date || new Date().toISOString().split('T')[0]
    };
    
    try {
      if (isMockDataEnabled) {
        saveMockTherapeuticOrder(editingId, therapeuticForm);
      } else {
        const { error } = editingId
          ? await supabase.from('hnm_therapeutic_orders').update(therapeuticForm).eq('id', editingId)
          : await supabase.from('hnm_therapeutic_orders').insert([{ ...therapeuticForm, status: 'Pending' }]);
        if (error) throw error;
      }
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
      if (isMockDataEnabled) {
        deleteMockTherapeuticOrder(meal.id);
      } else {
        const { error } = await supabase.from('hnm_therapeutic_orders').delete().eq('id', meal.id);
        if (error) throw error;
      }
      toast.success('Đã xóa y lệnh');
      setSelectedIds(prev => prev.filter(id => id !== meal.id));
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
    
    const mealsToPrint = meals.filter(m => 
      m.dept === currentMeal.dept && 
      new Date(m.order_date).toDateString() === new Date(currentMeal.order_date).toDateString()
    );

    if (mealsToPrint.length === 0) mealsToPrint.push(currentMeal);

    const summaryMap = {};
    let grandTotalQty = 0;
    let grandTotalPrice = 0;

    mealsToPrint.forEach(m => {
      const code = m.hospital_diet_code || m.formula || 'Món thường';
      const price = Number(m.unit_price) || 0;
      const qty = Number(m.quantity) || 1;
      const nutrition = m.notes || "Trưa-E: 320-340 kcal, P:17-19g, L: 10-12g, G: 40-42g";
      const key = `${code}- ${nutrition}`;

      if (!summaryMap[key]) {
        summaryMap[key] = { code, nutrition, qty: 0, price: price, total: 0 };
      }
      summaryMap[key].qty += qty;
      summaryMap[key].total += (qty * price);

      grandTotalQty += qty;
      grandTotalPrice += (qty * price);
    });

    const summaryRows = Object.values(summaryMap);

    const detailRowsHtml = mealsToPrint.map((m, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-center">${m.patient_pid}</td>
        <td class="text-left">${m.patient_name}</td>
        <td class="text-center">${formatDate(m.date_of_birth)}</td>
        <td class="text-left">${m.room_bed}</td>
        <td class="text-left">${m.hospital_diet_code}- ${m.notes || "Trưa-E: 320-340 kcal, P:17-19g, L: 10-12g, G: 40-42g"}</td>
        <td class="text-center">${m.quantity}</td>
        <td class="text-right">${formatMoney(m.unit_price)}</td>
        <td class="text-center">${m.notes && !m.notes.includes('kcal') ? m.notes : ''}</td>
      </tr>
    `).join('');

    const summaryRowsHtml = summaryRows.map((row, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-left">${row.code}- ${row.nutrition}</td>
        <td class="text-center">${row.qty}</td>
        <td class="text-right">${formatMoney(row.total)}</td>
        <td class="text-center"></td>
      </tr>
    `).join('');

    const deptDisplay = currentMeal.department ? currentMeal.department.replace(' (CSNB)', '') : '';
    const orderDateStr = currentMeal.order_date ? new Date(currentMeal.order_date).toLocaleDateString('vi-VN') : '';

    printWindow.document.write(`
      <html>
        <head>
          <title>Phiếu báo ăn - ${deptDisplay}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Times+New+Roman&display=swap');
            body { font-family: 'Times New Roman', Times, serif; padding: 20px; color: #000; font-size: 14px; }
            .header-table { width: 100%; border: none; margin-bottom: 20px; }
            .header-table td { border: none; padding: 0; vertical-align: top; }
            .title { font-size: 22px; font-weight: bold; margin: 10px 0 5px 0; }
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
                <strong>BỘ Y TẾ</strong><br>
                <strong>BỆNH VIỆN BẠCH MAI CƠ SỞ NINH BÌNH</strong><br>
                <strong>${deptDisplay}</strong>
              </td>
              <td class="text-right">
                <strong>Số phiếu: ${currentMeal.ticket_number || '475110'}</strong>
              </td>
            </tr>
            <tr>
              <td colspan="2" class="text-center">
                <div class="title">PHIẾU BÁO ĂN TRƯA</div>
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
            <tbody>
              ${detailRowsHtml}
            </tbody>
          </table>
          
          <div class="text-right" style="margin-bottom: 15px; font-weight: bold;">
            Tổng suất: &nbsp; ${grandTotalQty} &nbsp;&nbsp;&nbsp; Suất
          </div>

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
            <div>
              KHOA LÂM SÀNG
              <br><br><br><br>
            </div>
            <div>
              TRUNG TÂM DINH DƯỠNG
              <br><br><br><br>
            </div>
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

  const handlePrintLabel = () => {
    try {
      printThermalLabel('SUẤT ĂN BỆNH LÝ', [
        ['Bệnh nhân / Khoa', showLabelModal.patient_name],
        ['Mã điều trị', showLabelModal.patient_pid],
        ['Số suất', showLabelModal.quantity],
        ['Khoa', showLabelModal.department],
        ['Phòng / giường', showLabelModal.room_bed],
        ['Chế độ ăn', showLabelModal.diet_code],
        ['Ngày / khung bữa', `${showLabelModal.order_date || ''} / ${showLabelModal.meal_session || ''}`],
      ], showLabelModal.id);
      setShowLabelModal(null);
    } catch (error) {
      toast.error(`Không mở được cửa sổ in: ${error.message}`);
    }
  };

  const handleEdit = (meal) => {
    const matchedRecipe = recipes.find(r => r.name === meal.formula);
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
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Syringe className="w-7 h-7 text-rose-600" /> Quản lý Suất ăn Bệnh lý</h1>
            <p className="text-slate-500 mt-1 text-sm">Y lệnh dinh dưỡng chuyên biệt & In phiếu báo ăn</p>
          </div>
          {isMockDataEnabled && (
            <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>MOCK DATA — chỉ lưu trong bộ nhớ trình duyệt.</strong>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <input type="file" accept=".xlsx, .xls, .csv, .pdf" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
            <button onClick={() => fileInputRef.current?.click()} className="px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-bold hover:bg-emerald-100 flex items-center gap-2">
              <Upload size={16} /> Nhập File (Excel/PDF)
            </button>
            <button onClick={handleExportCSV} className="px-3 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-sm font-bold hover:bg-blue-100 flex items-center gap-2">
              <Download size={16} /> Xuất CSV (Sheets)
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
            <button onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setAllergyWarning(null); setShowOrderModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 flex items-center gap-2 shadow-sm transition"><Plus className="w-4 h-4" /> Thêm Y lệnh</button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm mb-4 flex flex-col md:flex-row gap-4">
          <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="px-3 py-2 border rounded-lg text-sm bg-slate-50 outline-none md:w-64">
            <option value="ALL">Tất cả Khoa</option>{DEPARTMENT_ORDER.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          {/* 🟢 ĐÃ THÊM lang="vi" ĐỂ HIỂN THỊ ĐỊNH DẠNG dd/mm/yyyy */}
          <input 
            type="date" 
            lang="vi" 
            value={filterDate} 
            onChange={(e) => setFilterDate(e.target.value)} 
            className="px-3 py-2 border rounded-lg text-sm bg-slate-50 outline-none md:w-48 text-slate-700"
            title="Lọc theo ngày y lệnh"
          />
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Tìm tên, giường, mã suất ăn..." className={INPUT_CLS + " pl-9"} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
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
                    <th className="px-2 py-2 font-semibold text-center">Số lượng</th>
                    <th className="px-2 py-2 font-semibold text-center">Sinh ngày</th>
                    <th className="px-2 py-2 font-semibold">Buồng/Giường</th>
                    <th className="px-2 py-2 font-semibold">Tên Suất ăn</th>
                    <th className="px-2 py-2 font-semibold text-right">Đơn giá</th>
                    <th className="px-2 py-2 font-semibold text-center">Trạng thái</th>
                    <th className="px-2 py-2 font-semibold text-right sticky right-0 bg-slate-50 z-10 border-l shadow-[-4px_0_10px_-4px_rgba(0,0,0,0.1)]">Thao tác</th>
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
                          description={searchTerm ? "Không tìm thấy y lệnh phù hợp với từ khóa." : "Bấm 'Thêm Y lệnh' hoặc 'Nhập File' để tạo chỉ định."} 
                        />
                      </td>
                    </tr>
                  ) : filteredMeals.map((meal, index) => {
                    return (
                      <tr key={meal.id} className={`group hover:bg-slate-50 transition-colors ${selectedIds.includes(meal.id) ? 'bg-blue-50/50' : ''}`}>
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
                        <td className="px-2 py-2 font-bold text-slate-800">{meal.patient_name}</td>
                        <td className="px-2 py-2 text-center">
                          <span className="bg-blue-100 text-blue-800 font-black px-2 py-1 rounded-lg border border-blue-200">
                            {meal.quantity}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-center text-slate-600">{formatDate(meal.date_of_birth)}</td>
                        <td className="px-2 py-2 text-slate-600">{meal.room_bed}</td>
                        <td className="px-2 py-2">
                          <span 
                            className="bg-amber-100 text-amber-800 font-mono font-bold px-2 py-1 rounded border border-amber-200 text-xs block truncate max-w-[200px]" 
                            title={`${meal.hospital_diet_code}- ${meal.notes || "Trưa-E: 320-340 kcal, P:17-19g, L: 10-12g, G: 40-42g"}`}
                          >
                            {meal.hospital_diet_code}- {meal.notes || "Trưa-E: 320-340 kcal, P:17-19g, L: 10-12g, G: 40-42g"}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-right font-semibold text-emerald-600">
                          {meal.unit_price ? Number(meal.unit_price).toLocaleString('vi-VN') : '0'}
                        </td>
                        <td className="px-2 py-2 text-center">
                          <span className={`inline-flex rounded-md px-2 py-1.5 text-xs font-bold ${STATUS[meal.status]?.color}`}>
                            {STATUS[meal.status]?.label || meal.status}
                          </span>
                        </td>
                        <td className={`px-2 py-2 text-right sticky right-0 z-10 border-l shadow-[-4px_0_10px_-4px_rgba(0,0,0,0.1)] ${selectedIds.includes(meal.id) ? 'bg-blue-50 group-hover:bg-slate-50' : 'bg-white group-hover:bg-slate-50'}`}>
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => handlePrintTicket(meal)} className="p-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50" title="In Phiếu Báo Ăn"><Receipt className="w-4 h-4" /></button>
                            <button onClick={() => setShowLabelModal(meal)} className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100" title="In tem nhiệt"><Printer className="w-4 h-4" /></button>
                            <button onClick={() => setDeliveryOrder(meal)} className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50" title="Giao nhận SABL"><Truck className="w-4 h-4" /></button>
                            <button onClick={() => handleEdit(meal)} className="p-1.5 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50" title="Sửa y lệnh"><Edit2 className="w-4 h-4" /></button>
                            <button onClick={() => handleDelete(meal)} className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50" title="Xóa y lệnh"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && filteredMeals.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-100 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" /> Tổng hợp suất ăn
              </h3>
              <div className="text-sm font-semibold text-slate-700">
                Tổng suất: <span className="text-blue-600 text-lg font-black">{groupedSummary.totalQty}</span> | Tổng tiền: <span className="text-emerald-600 text-lg font-black">{formatMoney(groupedSummary.totalPrice)} đ</span>
              </div>
            </div>
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-sm whitespace-nowrap min-w-max">
                <thead className="bg-slate-50 border-b text-slate-600">
                  <tr>
                    <th className="px-4 py-2 font-semibold text-center w-12">STT</th>
                    <th className="px-4 py-2 font-semibold">Suất ăn</th>
                    <th className="px-4 py-2 font-semibold text-center w-24">Số lượng</th>
                    <th className="px-4 py-2 font-semibold text-right w-32">Tổng tiền</th>
                    <th className="px-4 py-2 font-semibold">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {groupedSummary.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-4 py-2 text-center font-semibold text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-2 font-medium text-slate-800">{row.code}- {row.nutrition}</td>
                      <td className="px-4 py-2 text-center">
                        <span className="bg-blue-100 text-blue-800 font-black px-2 py-1 rounded-lg border border-blue-200">
                          {row.qty}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right font-bold text-emerald-600">
                        {formatMoney(row.total)}
                      </td>
                      <td className="px-4 py-2 text-slate-500 text-xs"></td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                    <td colSpan="2" className="px-4 py-3 text-center uppercase text-slate-700">Tổng cộng</td>
                    <td className="px-4 py-3 text-center text-blue-700 text-base">{groupedSummary.totalQty}</td>
                    <td className="px-4 py-3 text-right text-emerald-600 text-base">{formatMoney(groupedSummary.totalPrice)}</td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {showOrderModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden animate-fadeIn">
              <div className="bg-slate-900 px-4 py-3 flex justify-between text-white"><h3 className="font-bold">{editingId ? 'Sửa' : 'Thêm'} Y lệnh</h3><button onClick={() => setShowOrderModal(false)}><X className="w-5 h-5"/></button></div>
              <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                 <div className="grid grid-cols-2 gap-4">
                    <input type="text" placeholder="Mã điều trị (PID)" className={INPUT_CLS} value={form.patient_pid || ''} onChange={e => setForm({...form, patient_pid: e.target.value})} />
                    <input type="text" placeholder="Họ tên bệnh nhân" className={INPUT_CLS} value={form.patient_name} onChange={e => setForm({...form, patient_name: e.target.value})} />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    {/* 🟢 ĐÃ THÊM lang="vi" CHO Ô NHẬP NGÀY SINH */}
                    <input 
                      type="date" 
                      lang="vi" 
                      placeholder="Sinh ngày" 
                      className={INPUT_CLS} 
                      value={form.date_of_birth || ''} 
                      onChange={e => setForm({...form, date_of_birth: e.target.value})} 
                    />
                    <input type="text" placeholder="Buồng/Giường (VD: BB 6E - 020)" className={INPUT_CLS} value={form.bed} onChange={e => setForm({...form, bed: e.target.value})} />
                 </div>
                 <select className={INPUT_CLS} value={form.dept} onChange={e => setForm({...form, dept: e.target.value})}>
                   {DEPARTMENT_ORDER.map(d => <option key={d} value={d}>{d}</option>)}
                 </select>

                 <div className="grid grid-cols-3 gap-4">
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                       <label className="block text-sm font-bold text-amber-800 mb-1">Tên Suất ăn (Mã)</label>
                       <input type="text" placeholder="VD: HP01A-12" className={INPUT_CLS + " font-mono font-bold text-lg text-amber-700"} value={form.hospital_diet_code || ''} onChange={e => setForm({...form, hospital_diet_code: e.target.value})} />
                    </div>
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                       <label className="block text-sm font-bold text-blue-800 mb-1">Số lượng</label>
                       <input type="number" min="1" className={INPUT_CLS + " font-bold text-lg text-blue-700"} value={form.quantity || 1} onChange={e => setForm({...form, quantity: Number(e.target.value)})} />
                    </div>
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                       <label className="block text-sm font-bold text-emerald-800 mb-1">Đơn giá</label>
                       <input type="number" min="0" className={INPUT_CLS + " font-bold text-lg text-emerald-700"} value={form.unit_price || 0} onChange={e => setForm({...form, unit_price: Number(e.target.value)})} />
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                    <select className={INPUT_CLS} value={form.diet} onChange={e => setForm({...form, diet: e.target.value})}>{Object.entries(DIET_TYPES).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}</select>
                    <div className={`${INPUT_CLS} flex items-center bg-slate-50 text-slate-600`}>
                      Trạng thái do Bếp B1 quản lý
                    </div>
                 </div>
                 
                 <label className="block text-sm font-medium text-slate-700">Khung bữa ăn
                   <select className={INPUT_CLS} value={form.meal_session || MEAL_SESSIONS[2].code} onChange={e => setForm({...form, meal_session: e.target.value})}>
                     {MEAL_SESSIONS.map(session => (
                       <option key={session.code} value={session.code}>{session.code} — {session.label}</option>
                     ))}
                   </select>
                 </label>
                 
                 <input type="text" placeholder="Ghi chú (Calo, P, L, G...)" className={INPUT_CLS} value={form.notes || ''} onChange={e => setForm({...form, notes: e.target.value})} />
                 
                 <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg space-y-3">
                   <label className="block text-sm font-bold text-blue-800">Kiểm tra Dị ứng (Bắt buộc)</label>
                   <select 
                     className={INPUT_CLS} 
                     value={form.recipe_id || ''} 
                     onChange={(e) => {
                       const selected = recipes.find(r => r.id === e.target.value);
                       setForm({...form, recipe_id: selected?.id || '', formula: selected?.name || form.formula});
                     }}
                   >
                     <option value="">-- Chọn món ăn từ danh mục --</option>
                     {recipes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                   </select>
                   <input type="text" placeholder="Hoặc nhập công thức thủ công..." className={INPUT_CLS} value={form.formula} onChange={e => setForm({...form, formula: e.target.value})} />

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
                <button onClick={() => setShowOrderModal(false)} className="px-4 py-2 border rounded-lg">Hủy</button>
                <button 
                  onClick={handleSave} 
                  disabled={!!allergyWarning || checkingAllergy}
                  className={`px-4 py-2 text-white font-bold rounded-lg flex gap-1 ${allergyWarning || checkingAllergy ? 'bg-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                  <Save className="w-4 h-4"/> Lưu Y Lệnh
                </button>
              </div>
            </div>
          </div>
        )}
        
        {showLabelModal && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">
              <div className="bg-slate-900 px-4 py-3 flex justify-between items-center text-white"><h3 className="font-bold flex items-center gap-2"><Printer className="w-5 h-5 text-emerald-400"/> Xem trước Tem</h3><button onClick={() => setShowLabelModal(null)}><X className="w-5 h-5"/></button></div>
              <div className="p-6 bg-slate-200 flex justify-center">
                <div className="bg-white w-[300px] h-[180px] shadow-lg p-2.5 flex flex-col justify-between border border-slate-300">
                  <div className="border-b-2 border-black pb-1 flex justify-between items-start">
                    <div><div className="font-black text-[14px] uppercase">{showLabelModal.patient_name}</div><div className="text-[10px] font-bold">Mã BN: {showLabelModal.patient_pid}</div></div>
                    <div className="text-[9px] font-black text-white bg-black px-1.5 py-0.5 rounded">BỆNH LÝ</div>
                  </div>
                  <div className="flex-1">
                    <div className="text-[11px] font-black bg-red-600 text-white px-1 py-0.5 inline-block mb-1 rounded-sm uppercase">{DIET_TYPES[showLabelModal.diet]?.label}</div>
                    <div className="text-[10px] font-bold leading-tight mt-1 line-clamp-2">{showLabelModal.formula}</div>
                  </div>
                  <div className="flex justify-between items-end border-t pt-1 mt-1">
                    <div><div className="text-[9px] font-bold">Vị trí: {showLabelModal.dept} - {showLabelModal.room_bed}</div><div className="text-[9px] font-bold">Bữa: {showLabelModal.meal_session}</div></div>
                    <div className="text-[10px] font-black text-blue-700">SL: {showLabelModal.quantity}</div>
                  </div>
                </div>
              </div>
              <div className="p-4 flex gap-2"><button onClick={() => setShowLabelModal(null)} className="flex-1 py-2 border rounded-lg font-semibold">Đóng</button><button onClick={handlePrintLabel} className="flex-[2] py-2 bg-emerald-600 text-white rounded-lg font-bold flex justify-center gap-2"><Printer className="w-4 h-4"/> Mở hộp thoại in</button></div>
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