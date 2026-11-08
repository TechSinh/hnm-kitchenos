import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, CheckCircle, ChefHat, Clock, Loader2, PackageOpen,
  RefreshCw, Truck, Users, X, BarChart3, Calculator, Save,
  Paperclip, FileSpreadsheet, Printer, Trash2, AlertTriangle, ShieldAlert
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import SopQuickReference from '../../components/SopQuickReference';
import { groupTherapeuticOrders, normalizeStatus } from './therapeuticGroups.mjs';
import { executeStatusRequest, recoverStatusRequest } from './therapeuticStatusRecovery.mjs';
import { isDefiniteDatabaseRejection } from '../dishes/bomRequestDisposition.mjs';

const STATUS_FLOW = {
  PENDING: { label: 'Chờ sơ chế', text: 'text-slate-700', border: 'border-t-slate-400', next: 'PREPARING' },
  PREPARING: { label: 'Đang nấu', text: 'text-amber-700', border: 'border-t-amber-400', next: 'PACKAGED' },
  PACKAGED: { label: 'Đã đóng khay', text: 'text-blue-700', border: 'border-t-blue-400', next: 'DELIVERED' },
  DELIVERED: { label: 'Đã bàn giao', text: 'text-emerald-700', border: 'border-t-emerald-400', next: null },
};

const sessionLabel = (session) => session || 'Chưa phân buổi';

const STANDARD_MEALS = ['Cơm', 'Cháo', 'Bún/Phở', 'Bún chả', 'Bánh bao'];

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
  'Tổ bếp cơm',
  'Tổ bếp cháo',
  'Tổ bếp bún - phở',
  'Tổ bếp bún chả',
  'Tổ bếp bánh bao',
  'Tổ bếp cơm - suất ăn bệnh lý',
  'Tổ bếp cháo - suất ăn bệnh lý',
  'Tổ bếp bún - phở - suất ăn bệnh lý',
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
  const [orders, setOrders] = useState([]);
  const [productionBatches, setProductionBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [productionScope, setProductionScope] = useState('ALL');
  const [updatingKey, setUpdatingKey] = useState('');
  const [deliveryGroup, setDeliveryGroup] = useState(null);
  const [deliveredQty, setDeliveredQty] = useState('');
  const [selectedTherapeuticOrderIds, setSelectedTherapeuticOrderIds] = useState([]);
  const [deliveryGateError, setDeliveryGateError] = useState('');
  const [deliveryIdempotencyKey, setDeliveryIdempotencyKey] = useState('');
  const statusStorageKey = userId ? `hnm.therapeutic-status.pending.${userId}` : '';
  const [statusRecovery] = useState(() => {
    try {
      return { request: recoverStatusRequest(sessionStorage, statusStorageKey), error: '' };
    } catch (error) {
      return { request: null, error: `Không khôi phục được yêu cầu lâm sàng: ${error.message}` };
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

  const getPreviousDate = (date) => {
    const value = new Date(`${date}T12:00:00`);
    value.setDate(value.getDate() - 1);
    return value.toISOString().slice(0, 10);
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`hnm-production-plan-${selectedDate}`);
      setProductionPlan(stored ? JSON.parse(stored) : {});
      const storedCosts = localStorage.getItem(`hnm-production-cost-${selectedDate}`);
      setProductionCosts(storedCosts ? JSON.parse(storedCosts) : {});
      const storedTherapeuticPlan = localStorage.getItem(`hnm-therapeutic-plan-${selectedDate}`);
      setTherapeuticPlan(storedTherapeuticPlan ? JSON.parse(storedTherapeuticPlan) : {});
      const storedTherapeuticCosts = localStorage.getItem(`hnm-therapeutic-cost-${selectedDate}`);
      setTherapeuticCosts(storedTherapeuticCosts ? JSON.parse(storedTherapeuticCosts) : {});
      const storedAttachments = localStorage.getItem(`hnm-production-cost-files-${selectedDate}`);
      setCostAttachments(storedAttachments ? JSON.parse(storedAttachments) : []);
    } catch {
      setProductionPlan({});
      setProductionCosts({});
      setTherapeuticPlan({});
      setTherapeuticCosts({});
      setCostAttachments([]);
    }
  }, [selectedDate]);

  const updatePlan = (itemId, quantity) => {
    setProductionPlan((current) => ({
      ...current,
      [itemId]: Math.max(0, Number(quantity || 0)),
    }));
  };

  const updateTherapeuticPlan = (itemId, quantity) => {
    setTherapeuticPlan((current) => ({
      ...current,
      [itemId]: Math.max(0, Number(quantity || 0)),
    }));
  };

  const saveProductionPlan = () => {
    try {
      localStorage.setItem(`hnm-production-plan-${selectedDate}`, JSON.stringify(productionPlan));
      localStorage.setItem(`hnm-production-cost-${selectedDate}`, JSON.stringify(productionCosts));
      localStorage.setItem(`hnm-therapeutic-plan-${selectedDate}`, JSON.stringify(therapeuticPlan));
      localStorage.setItem(`hnm-therapeutic-cost-${selectedDate}`, JSON.stringify(therapeuticCosts));
      localStorage.setItem(`hnm-production-cost-files-${selectedDate}`, JSON.stringify(costAttachments));
      toast.success(`Đã lưu kế hoạch dự trù ngày ${selectedDate}`);
    } catch (error) {
      toast.error(`Không lưu được kế hoạch: ${error?.message || 'Trình duyệt từ chối lưu dữ liệu'}`);
    }
  };

  const updateProductionCost = (itemId, value) => {
    setProductionCosts((current) => ({
      ...current,
      [itemId]: Math.max(0, Number(value || 0)),
    }));
  };

  const updateTherapeuticCost = (itemId, value) => {
    setTherapeuticCosts((current) => ({
      ...current,
      [itemId]: Math.max(0, Number(value || 0)),
    }));
  };

  const getDefaultCost = useCallback((itemId) =>
    PLAN_ITEMS.find((item) => item.id === itemId)?.defaultCost || PLAN_BOM[itemId].reduce((sum, ingredient) => sum + ingredient.quantityPerUnit * ingredient.price, 0), []);

  const getProductionCost = useCallback((itemId) =>
    Number(productionCosts[itemId] ?? getDefaultCost(itemId)), [productionCosts, getDefaultCost]);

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
      PLAN_BOM[item.id].forEach((ingredient) => {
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
      totalRevenue += quantity * item.sellingPrice;
      const sourceBom = PLAN_BOM[item.sourceItem] || [];
      sourceBom.forEach((ingredient) => {
        ingredients[ingredient.name] = (ingredients[ingredient.name] || 0) + quantity * ingredient.quantityPerUnit;
      });
    });
    return { ingredients, totalCost, totalRevenue, grossProfit: totalRevenue - totalCost };
  }, [therapeuticPlan, getTherapeuticCost]);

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

      for (let headerIndex = 0; headerIndex < rows.length; headerIndex += 1) {
        const header = rows[headerIndex].map((value) => String(value).toLowerCase());
        const costIndex = header.findIndex((value) => /cost|định mức|đơn giá|giá vốn/.test(value));
        if (costIndex < 0) continue;
        for (let rowIndex = headerIndex + 1; rowIndex < rows.length; rowIndex += 1) {
          const rowText = rows[rowIndex].join(' ').toLowerCase();
          if (!aliases.some((alias) => alias && rowText.includes(alias.toLowerCase()))) continue;
          const rawValue = rows[rowIndex][costIndex];
          const parsedValue = typeof rawValue === 'number'
            ? rawValue
            : Number(String(rawValue).replace(/[^\d]/g, ''));
          if (parsedValue > 0) return parsedValue;
        }
      }
    }
    return null;
  };

  const attachCostFile = async (event) => {
    const files = Array.from(event.target.files || []);
    const items = costImportStream === 'GENERAL' ? PLAN_ITEMS : THERAPEUTIC_ITEMS;
    const selectedItem = items.find((item) => item.id === costImportItemId)
      || items.find((item) => item.sourceItem === costImportItemId)
      || items[0];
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
        {
          name: file.name,
          type: file.type,
          size: file.size,
          dataUrl,
          stream: costImportStream,
          itemId: selectedItem.id,
          itemName: selectedItem.name,
          parsedCost,
        },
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
      Ngày: selectedDate,
      'Luồng': 'Kinh doanh thường',
      'Tổ bếp': item.station,
      'Tên món': item.name,
      'Buổi': item.session,
      'Dự trù': quantity,
      'Đơn vị': item.unit,
      'Giá bán tham chiếu': item.alternativePrice
        ? `${item.sellingPrice.toLocaleString('vi-VN')} - ${item.alternativePrice.toLocaleString('vi-VN')} đ`
        : `${item.sellingPrice.toLocaleString('vi-VN')} đ`,
      'Food Cost/sản phẩm': cost,
      'Tổng Food Cost': quantity * cost,
      'Doanh thu kỳ vọng': quantity * item.sellingPrice,
      'Lãi gộp kỳ vọng': quantity * (item.sellingPrice - cost),
      };
    });
    const therapeuticRows = THERAPEUTIC_ITEMS.map((item) => {
      const quantity = Number(therapeuticPlan[item.id] || 0);
      const cost = getTherapeuticCost(item.id);
      return {
        Ngày: selectedDate,
        'Luồng': 'Suất ăn bệnh lý',
        'Tổ bếp': item.station,
        'Tên món': item.name,
        'Buổi': item.session,
        'Dự trù': quantity,
        'Đơn vị': item.unit,
        'Giá bán tham chiếu': item.sellingPrice,
        'Food Cost/sản phẩm': cost,
        'Tổng Food Cost': quantity * cost,
        'Doanh thu kỳ vọng': quantity * item.sellingPrice,
        'Lãi gộp kỳ vọng': quantity * (item.sellingPrice - cost),
      };
    });
    const planRows = [...generalRows, ...therapeuticRows];
    const ingredientRows = Object.entries(planTotals.ingredients).map(([name, quantity]) => ({
      Ngày: selectedDate,
      'Luồng': 'Kinh doanh thường',
      'Nguyên liệu': name,
      'Khối lượng dự trù (kg)': Number(quantity.toFixed(3)),
    }));
    const therapeuticIngredientRows = Object.entries(therapeuticTotals.ingredients).map(([name, quantity]) => ({
      Ngày: selectedDate,
      'Luồng': 'Suất ăn bệnh lý',
      'Nguyên liệu': name,
      'Khối lượng dự trù (kg)': Number(quantity.toFixed(3)),
    }));

    if (mode === 'print') {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Trình duyệt đã chặn cửa sổ in');
        return;
      }
      printWindow.document.write(`<html><head><title>Kế hoạch Bếp B1 ${selectedDate}</title>
        <style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:12px}th{background:#e0f2fe}h1{font-size:20px}</style>
        </head><body><h1>KẾ HOẠCH NGUYÊN VẬT LIỆU BẾP B1 - ${selectedDate}</h1>
        <table><thead><tr>${Object.keys(planRows[0]).map((key) => `<th>${key}</th>`).join('')}</tr></thead>
        <tbody>${planRows.map((row) => `<tr>${Object.values(row).map((value) => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody></table>
        <h2>Nhu cầu nguyên liệu</h2><table><thead><tr><th>Nguyên liệu</th><th>Khối lượng (kg)</th></tr></thead>
        <tbody>${[...ingredientRows, ...therapeuticIngredientRows].map((row) => `<tr><td>${row['Nguyên liệu']}</td><td>${row['Khối lượng dự trù (kg)']}</td></tr>`).join('')}</tbody></table>
        </body></html>`);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      return;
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
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([
        ...stationItems,
        {},
        { 'Tên món': 'NGUYÊN VẬT LIỆU CỦA TỔ' },
        ...stationIngredients,
      ]), station.replace(/[\\/*?:[\]]/g, '').slice(0, 31));
    });
    XLSX.writeFile(workbook, `Ke_hoach_Bep_B1_${selectedDate}.xlsx`);
  };

  const fetchOrders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('hnm_therapeutic_orders')
      .select('*')
      .eq('order_date', selectedDate)
      .order('meal_session', { ascending: true });

    if (error) {
      toast.error(`Không tải được y lệnh suất ăn: ${error.message}`);
      setOrders([]);
    } else {
      setOrders(data || []);
    }

    const { data: batchData, error: batchError } = await supabase
      .from('production_batches')
      .select('*')
      .eq('batch_date', selectedDate);

    if (batchError) {
      toast.error(`Không tải được lệnh nấu Bếp B1: ${batchError.message}`);
      setProductionBatches([]);
    } else {
      setProductionBatches((batchData || []).filter((batch) => !batch.therapeutic_recipe_id));
    }

    const previousDate = getPreviousDate(selectedDate);
    const { data: salesData, error: salesError } = await supabase
      .from('sales_transactions')
      .select('items_json, customer_type, created_at')
      .gte('created_at', `${previousDate}T00:00:00`)
      .lt('created_at', `${selectedDate}T00:00:00`);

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
    setLoading(false);
  };

  useEffect(() => {
    fetchOrders();
    const channel = supabase.channel('clinical-production-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_therapeutic_orders' }, fetchOrders)
      .subscribe();
    const batchChannel = supabase.channel('general-production-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'production_batches' }, fetchOrders)
      .subscribe();
    const qaChannel = supabase.channel('production-qa-gate-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_ccp_logs' }, fetchOrders)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hnm_three_step_inspections' }, fetchOrders)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ccp_soft_gate_overrides' }, fetchOrders)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(batchChannel);
      supabase.removeChannel(qaChannel);
    };
  }, [selectedDate]);

  const groups = useMemo(() => groupTherapeuticOrders(orders), [orders]);

  const generalGroups = useMemo(() => productionBatches.map((batch) => {
    const batchText = `${batch.target_floor || batch.delivery_floor || batch.destination || batch.notes || ''}`.toLowerCase();
    const serviceText = `${batch.service_type || batch.customer_type || batch.notes || batch.destination || ''}`.toLowerCase();
    const floor = batchText.includes('tầng 4') || batchText.includes('floor_4') || batchText.includes('4')
      ? 'FLOOR_4'
      : batchText.includes('tầng 2') || batchText.includes('floor_2')
        ? 'FLOOR_2'
        : 'ALL';
    const serviceType = serviceText.includes('vip') || serviceText.includes('y bác sĩ') || serviceText.includes('cán bộ')
      ? 'VIP_STAFF'
      : serviceText.includes('khách') || serviceText.includes('customer')
        ? 'CUSTOMER'
        : floor === 'ALL'
          ? 'NORMAL_PATIENT'
          : 'NORMAL_PATIENT';
    const mealText = `${batch.dish_name || ''}`.toLowerCase();
    const mealCategory = mealText.includes('bún') || mealText.includes('phở')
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
      orders: [{
        id: batch.batch_id || batch.id,
        patient_name: batch.dish_name || 'Món nấu chung',
        room_bed: batch.destination || batch.delivery_point || 'Tầng 2/Tầng 4',
        department: batch.unit || 'Suất',
      }],
    };
  }), [productionBatches]);

  const combinedGroups = useMemo(() => [
    ...groups,
    ...generalGroups,
  ], [groups, generalGroups]);

  const scopeItems = useMemo(() => {
    if (productionScope === 'THERAPEUTIC') {
      return groups.filter((group) => group.orders.length > 0);
    }
    if (productionScope === 'FLOOR_2' || productionScope === 'FLOOR_4') {
      return generalGroups.filter((group) => group.scope === productionScope);
    }
    if (productionScope.startsWith('SERVICE_')) {
      const serviceType = productionScope.replace('SERVICE_', '');
      return generalGroups.filter((group) => group.serviceType === serviceType);
    }
    return combinedGroups;
  }, [combinedGroups, generalGroups, groups, productionScope]);

  const summary = useMemo(() => ({
    total: groups.reduce((count, group) => count + group.orders.length, 0),
    pending: groups.filter((group) => group.status === 'PENDING').length,
    cooking: groups.filter((group) => group.status === 'PREPARING').length,
    packaged: groups.filter((group) => group.status === 'PACKAGED').length,
    delivered: orders.filter((order) => normalizeStatus(order.status) === 'DELIVERED').length,
  }), [groups, orders]);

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
          if (data.session?.user?.id !== userId) throw new Error('Tài khoản đã thay đổi; cần đăng nhập lại đúng tài khoản.');
          const params = {
            p_batch_id: saved.batchId,
            p_order_ids: saved.orderIds,
            p_idempotency_key: saved.key,
          };
          if (saved.status === 'PREPARING') return supabase.rpc('fn_prepare_therapeutic_orders_bom_fefo', params);
          if (saved.status === 'DELIVERED') return supabase.rpc('fn_deliver_therapeutic_orders', params);
          return supabase.rpc('fn_update_therapeutic_order_status', { ...params, p_target_status: saved.status });
        },
      });
      setPendingStatus(null);
      if (request.status === 'DELIVERED') {
        setDeliveryGroup((current) => current && !current.key.startsWith('GENERAL__')
          && current.productionBatchId === request.batchId ? null : current);
        setDeliveryGateError('');
      }
      toast.success(request.status === 'PREPARING'
        ? 'Đã bắt đầu mẻ lâm sàng và xuất nguyên liệu theo BOM, FEFO.'
        : request.status === 'DELIVERED'
          ? `Đã bàn giao ${request.orderIds.length} suất lâm sàng.`
          : 'Đã cập nhật trạng thái đóng khay.');
      await fetchOrders();
    } catch (error) {
      try {
        const remaining = recoverStatusRequest(sessionStorage, statusStorageKey);
        setPendingStatus(remaining);
        if (request.status === 'DELIVERED' && !remaining && !isRetry && isDefiniteDatabaseRejection(error)) {
          setDeliveryGateError(error.message);
        }
      } catch (storageError) {
        setStatusStorageError(`Không thể đọc yêu cầu lâm sàng đang chờ: ${storageError.message}`);
      }
      toast.error(`Không xác nhận được thao tác lâm sàng: ${error.message || 'Lỗi không xác định'}. Kiểm tra yêu cầu đang chờ trước khi tiếp tục.`);
    } finally {
      statusInFlight.current = false;
      setUpdatingKey('');
    }
  };

  const updateGroupStatus = async (group, status) => {
    setUpdatingKey(group.key);
    if (group.key.startsWith('GENERAL__')) {
      const batch = productionBatches.find((item) =>
        group.key === `GENERAL__${item.batch_id || item.id}`
      );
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
    await sendTherapeuticStatus({
      batchId: group.productionBatchId, orderIds: ids, status, key: crypto.randomUUID()
    }, false);
  };

  const handleNextStatus = async (group) => {
    if (!group.key.startsWith('GENERAL__') && (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)) {
      toast.error('Cần xử lý yêu cầu lâm sàng đang chờ hoặc lỗi lưu trữ trước khi tiếp tục.');
      return;
    }
    const nextStatus = STATUS_FLOW[group.status]?.next;
    if (!nextStatus) return;
    if (nextStatus === 'DELIVERED') {
      setDeliveryGateError('');
      setDeliveryIdempotencyKey(crypto.randomUUID());
      setOverrideReason('');
      setOverrideIdempotencyKey(crypto.randomUUID());
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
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
    if (!deliveryGroup.key.startsWith('GENERAL__') && (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)) {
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
      const batch = productionBatches.find((item) =>
        deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`
      );
      if (!batch) {
        setUpdatingKey('');
        toast.error('Không xác định được mẻ sản xuất');
        return;
      }
      const { error } = await supabase.rpc('fn_deliver_production_batch', {
        p_batch_id: batch.batch_id || batch.id,
        p_delivered_qty: quantity,
        p_idempotency_key: deliveryIdempotencyKey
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
    await sendTherapeuticStatus({
      batchId: deliveryGroup.productionBatchId, orderIds: ids,
      status: 'DELIVERED', key: crypto.randomUUID()
    }, false);
  };

  const handleOverrideAndDeliver = async () => {
    if (!deliveryGroup) return;
    if (overrideInFlight.current || statusInFlight.current) return;
    if (!deliveryGroup.key.startsWith('GENERAL__') && (pendingStatus || statusStorageError || !statusStorageKey || statusInFlight.current)) {
      toast.error('Cần xử lý yêu cầu lâm sàng đang chờ trước khi mở khóa QA.');
      return;
    }
    if (!deliveryGroup.key.startsWith('GENERAL__')
      && (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch || selectedTherapeuticOrderIds.length === 0)) {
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
      ? productionBatches.find((item) => deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`)?.batch_id
        || productionBatches.find((item) => deliveryGroup.key === `GENERAL__${item.batch_id || item.id}`)?.id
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
        p_idempotency_key: overrideIdempotencyKey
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 md:p-6">
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800">
            <ChefHat className="h-7 w-7 text-[#0284C7]" />
            Điều hành nấu Bếp B1
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Đồng bộ y lệnh bệnh lý và điều phối cơm, cháo, bún/phở, nước dùng cho Tầng 2 và Tầng 4
          </p>
        </div>

        <div className="mb-5 space-y-2">
          <div className="flex flex-wrap gap-2">
            {[
              ['ALL', 'Tổng quan sản xuất'],
              ['THERAPEUTIC', 'Suất ăn bệnh lý'],
              ['FLOOR_2', 'Tầng 2'],
              ['FLOOR_4', 'Tầng 4'],
            ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setProductionScope(value)}
              className={`rounded-lg border px-3 py-2 text-sm font-bold transition ${
                productionScope === value
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
            ))}
          </div>
          {(productionScope === 'ALL' || productionScope === 'FLOOR_4') && (
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2">
              <span className="text-xs font-bold uppercase text-slate-400">Phân loại chung:</span>
              {[
                ['SERVICE_NORMAL_PATIENT', 'Bệnh nhân thường'],
                ['SERVICE_CUSTOMER', 'Khách hàng'],
                ['SERVICE_VIP_STAFF', 'VIP y bác sĩ - Tầng 4'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setProductionScope(value)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    productionScope === value
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm">
            Ngày vận hành
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="font-bold text-slate-800 outline-none"
            />
          </label>
          <button onClick={fetchOrders} disabled={loading} className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ['Tổng y lệnh', summary.total, 'text-slate-800'],
          ['Chờ sơ chế', summary.pending, 'text-slate-700'],
          ['Đang nấu', summary.cooking, 'text-amber-700'],
          ['Đã đóng khay', summary.packaged, 'text-blue-700'],
          ['Đã bàn giao', summary.delivered, 'text-emerald-700'],
        ].map(([label, value, color]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-bold uppercase text-slate-500">{label}</p>
            <p className={`mt-1 text-2xl font-black ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {(pendingStatus || statusStorageError || !statusStorageKey) && (
        <section role="alert" className="mb-5 rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-bold">Cần đối soát yêu cầu lâm sàng</p>
          {statusStorageError || !statusStorageKey ? (
            <p className="mt-1">{statusStorageError || 'Không xác định được tài khoản.'} Không gửi yêu cầu lâm sàng mới; liên hệ quản trị viên.</p>
          ) : (
            <>
              <p className="mt-1">
                Yêu cầu {pendingStatus.status === 'PREPARING' ? 'bắt đầu mẻ và xuất kho' : pendingStatus.status === 'DELIVERED' ? 'bàn giao' : 'đóng khay'} cho {pendingStatus.orderIds.length} y lệnh chưa được xác nhận.
                Hãy gửi lại đúng yêu cầu; không tạo yêu cầu mới. Dữ liệu chờ chỉ lưu trong tab và có thể mất khi đóng tab.
              </p>
              <button
                type="button"
                onClick={() => sendTherapeuticStatus(pendingStatus, true)}
                disabled={Boolean(updatingKey)}
                className="mt-3 rounded-lg border border-amber-700 bg-white px-3 py-2 font-bold disabled:opacity-50"
              >
                Gửi lại yêu cầu đang chờ
              </button>
            </>
          )}
        </section>
      )}
      <SopQuickReference context="Điều hành nấu Bếp B1" />

      <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-slate-800">
              <Calculator className="h-5 w-5 text-sky-600" />
              Nhập kế hoạch suất và tính dự toán nguyên vật liệu
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Định mức tham chiếu từ công thức thực đơn và các mẫu cost của công ty
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={saveProductionPlan} className="flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700">
              <Save className="h-4 w-4" /> Lưu kế hoạch ngày
            </button>
            <button onClick={() => exportKitchenPlan('excel')} className="flex items-center justify-center gap-2 rounded-lg border border-emerald-600 bg-white px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50">
              <FileSpreadsheet className="h-4 w-4" /> Xuất Excel
            </button>
            <button onClick={() => exportKitchenPlan('print')} className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
              <Printer className="h-4 w-4" /> In kế hoạch
            </button>
          </div>
        </div>

        <div className="mb-3 flex rounded-lg border border-slate-200 bg-slate-50 p-1">
          <button type="button" onClick={() => setPlanStream('GENERAL')} className={`flex-1 rounded-md px-3 py-2 text-sm font-bold ${planStream === 'GENERAL' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500'}`}>
            Suất kinh doanh thường
          </button>
          <button type="button" onClick={() => setPlanStream('THERAPEUTIC')} className={`flex-1 rounded-md px-3 py-2 text-sm font-bold ${planStream === 'THERAPEUTIC' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500'}`}>
            Suất ăn bệnh lý
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(planStream === 'GENERAL' ? PLAN_ITEMS : THERAPEUTIC_ITEMS).map((item) => (
            <label key={item.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="block text-sm font-bold text-slate-700">{item.name}</span>
              <span className="mt-1 block text-xs text-slate-500">{item.session}</span>
              <span className="mt-1 block text-xs font-bold text-slate-600">{item.station}</span>
              <span className="mt-1 block text-xs font-bold text-blue-700">
                Giá bán: {item.sellingPrice.toLocaleString('vi-VN')}
                {item.alternativePrice ? ` hoặc ${item.alternativePrice.toLocaleString('vi-VN')}` : ''} đ
              </span>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={(planStream === 'GENERAL' ? productionPlan : therapeuticPlan)[item.id] || ''}
                  onChange={(event) => planStream === 'GENERAL' ? updatePlan(item.id, event.target.value) : updateTherapeuticPlan(item.id, event.target.value)}
                  placeholder="Nhập số lượng"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-right text-lg font-black text-slate-800 outline-none focus:ring-2 focus:ring-sky-500"
                />
                <span className="w-16 text-xs font-bold text-slate-500">{item.unit}</span>
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Food Cost nhập thực tế</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={(planStream === 'GENERAL' ? productionCosts : therapeuticCosts)[item.id] ?? ''}
                    placeholder={Math.round(planStream === 'GENERAL' ? getDefaultCost(item.id) : getTherapeuticCost(item.id)).toLocaleString('vi-VN')}
                    onChange={(event) => planStream === 'GENERAL' ? updateProductionCost(item.id, event.target.value) : updateTherapeuticCost(item.id, event.target.value)}
                    className="w-28 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-right font-bold text-emerald-700 outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-xs text-slate-500">đ/{item.unit}</span>
                </div>
              </div>
            </label>
          ))}
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <Paperclip className="h-4 w-4 text-sky-600" /> Tài liệu Food Cost
              </p>
              <p className="mt-1 text-xs text-slate-500">Chọn luồng và món trước khi import để cost không bị nhập chung giữa hai bếp</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-[220px_1fr_auto]">
            <select
              value={costImportStream}
              onChange={(event) => {
                const stream = event.target.value;
                setCostImportStream(stream);
                setCostImportItemId(stream === 'GENERAL' ? PLAN_ITEMS[0].id : THERAPEUTIC_ITEMS[0].id);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
            >
              <option value="GENERAL">Suất kinh doanh thường</option>
              <option value="THERAPEUTIC">Suất ăn bệnh lý</option>
            </select>
            <select
              value={costImportItemId}
              onChange={(event) => setCostImportItemId(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
            >
              {(costImportStream === 'GENERAL' ? PLAN_ITEMS : THERAPEUTIC_ITEMS).map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <label className="cursor-pointer rounded-lg border border-sky-600 px-3 py-2 text-sm font-bold text-sky-700 hover:bg-sky-50">
              Import cost món đã chọn
              <input
                type="file"
                multiple
                accept=".xlsx,.xls,.doc,.docx,.jpg,.jpeg,.png,.webp,image/*"
                onChange={attachCostFile}
                className="hidden"
              />
            </label>
          </div>
          {costAttachments.length > 0 && (
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              {costAttachments.map((file, index) => (
                <div key={`${file.name}-${index}`} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <div className="min-w-0 pr-3">
                    <a href={file.dataUrl} download={file.name} className="block truncate font-semibold text-sky-700 hover:underline">{file.name}</a>
                    <span className="block truncate text-slate-500">
                      {file.stream === 'THERAPEUTIC' ? 'Suất ăn bệnh lý' : 'Kinh doanh thường'} - {file.itemName || 'Chưa bóc món'}
                      {file.parsedCost ? `: ${Number(file.parsedCost).toLocaleString('vi-VN')} đ/suất` : ''}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <a href={file.dataUrl} target="_blank" rel="noreferrer" className="font-bold text-slate-600 hover:text-sky-700">Xem</a>
                    <button type="button" onClick={() => removeCostAttachment(index)} className="text-red-600" aria-label={`Xóa ${file.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_260px]">
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Nguyên liệu dự trù</th>
                  <th className="px-3 py-2 text-right">Khối lượng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries((planStream === 'GENERAL' ? planTotals : therapeuticTotals).ingredients).map(([name, quantity]) => (
                  <tr key={name}>
                    <td className="px-3 py-2 font-semibold text-slate-700">{name}</td>
                    <td className="px-3 py-2 text-right font-black text-sky-700">
                      {Number(quantity).toFixed(2)} kg
                    </td>
                  </tr>
                ))}
                {Object.keys((planStream === 'GENERAL' ? planTotals : therapeuticTotals).ingredients).length === 0 && (
                  <tr><td colSpan="2" className="px-3 py-8 text-center text-slate-400">Nhập số suất để tính nguyên vật liệu</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="space-y-2">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-bold uppercase text-emerald-700">Tổng food cost dự kiến</p>
              <p className="mt-2 text-xl font-black text-emerald-800">
                {Math.round((planStream === 'GENERAL' ? planTotals : therapeuticTotals).totalCost).toLocaleString('vi-VN')} đ
              </p>
            </div>
            <div className="rounded-lg border border-sky-200 bg-sky-50 p-4">
              <p className="text-xs font-bold uppercase text-sky-700">Tổng doanh thu kỳ vọng</p>
              <p className="mt-2 text-xl font-black text-sky-800">
                {Math.round((planStream === 'GENERAL' ? planTotals : therapeuticTotals).totalRevenue).toLocaleString('vi-VN')} đ
              </p>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-600">
              Đơn giá tham chiếu từ bảng cost mẫu. Bếp trưởng cần cập nhật giá mua thực tế trước khi dự trù chính thức.
            </p>
          </div>
        </div>

        <div className="mt-4">
          <h3 className="text-sm font-bold text-slate-800">Bóc tách nguyên vật liệu theo tổ bếp</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {[...PLAN_ITEMS, ...THERAPEUTIC_ITEMS]
              .filter((item) => planStream === 'GENERAL'
                ? !item.id.startsWith('therapeutic_')
                : item.id.startsWith('therapeutic_'))
              .map((item) => ({
                station: item.station,
                items: [item],
              }))
              .filter((stationGroup, index, groups) => groups.findIndex((group) => group.station === stationGroup.station) === index)
              .map((stationGroup) => {
                const items = [...PLAN_ITEMS, ...THERAPEUTIC_ITEMS].filter((item) =>
                  item.station === stationGroup.station &&
                  (planStream === 'GENERAL' ? !item.id.startsWith('therapeutic_') : item.id.startsWith('therapeutic_')));
                const ingredientMap = {};
                items.forEach((item) => {
                  const plan = item.id.startsWith('therapeutic_') ? therapeuticPlan : productionPlan;
                  const quantity = Number(plan[item.id] || 0);
                  (PLAN_BOM[item.sourceItem || item.id] || []).forEach((ingredient) => {
                    ingredientMap[ingredient.name] = (ingredientMap[ingredient.name] || 0) + quantity * ingredient.quantityPerUnit;
                  });
                });
                return (
                  <div key={stationGroup.station} className="rounded-lg border border-sky-200 bg-white p-3">
                    <p className="text-sm font-bold text-sky-800">{stationGroup.station}</p>
                    {Object.entries(ingredientMap).length > 0 ? Object.entries(ingredientMap).map(([name, quantity]) => (
                      <div key={name} className="mt-2 flex justify-between gap-2 border-b border-slate-100 pb-1 text-xs">
                        <span className="text-slate-600">{name}</span>
                        <span className="font-bold text-slate-800">{quantity.toFixed(2)} kg</span>
                      </div>
                    )) : <p className="mt-2 text-xs text-slate-400">Chưa có định lượng</p>}
                  </div>
                );
              })}
          </div>
        </div>
      </section>

      <section className="mb-5 rounded-xl border border-sky-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-slate-800">
              <BarChart3 className="h-5 w-5 text-sky-600" />
              Báo cáo dự trù bán hàng cho ngày vận hành
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Theo doanh số ngày hôm trước {getPreviousDate(selectedDate)} tại Tầng 2 và Tầng 4
            </p>
          </div>
          <span className="rounded-lg bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700">
            Mục tiêu dự trù = số bán hôm trước
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {STANDARD_MEALS.map((meal) => (
            <div key={meal} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="truncate text-xs font-bold text-slate-500">{meal}</p>
              <p className="mt-1 text-2xl font-black text-slate-800">{previousSales[meal] || 0}</p>
              <p className="text-[11px] text-slate-500">suất/ngày</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Object.entries(STATUS_FLOW).map(([statusKey, status]) => {
          const columnGroups = scopeItems.filter((group) => group.status === statusKey);
          return (
            <section key={statusKey} className={`min-h-[420px] rounded-xl border-t-4 bg-slate-100/70 p-3 ${status.border}`}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className={`text-sm font-black uppercase ${status.text}`}>{status.label}</h2>
                <span className="rounded-full bg-white px-2 py-1 text-xs font-bold text-slate-500 shadow-sm">
                  {columnGroups.reduce((sum, group) => sum + (group.quantity || group.orders.length), 0)}
                </span>
              </div>

              <div className="space-y-3">
                {columnGroups.map((group) => (
                  <article key={group.key} className="rounded-xl border border-[#BAE6FD] bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold leading-tight text-slate-800">{group.diet}</h3>
                        <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-sky-700">
                          <Clock className="h-3.5 w-3.5" /> {sessionLabel(group.session)}
                        </p>
                        {group.serviceType && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            <span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">
                              {group.serviceType === 'VIP_STAFF'
                                ? 'VIP Y BÁC SĨ'
                                : group.serviceType === 'CUSTOMER'
                                  ? 'KHÁCH HÀNG'
                                  : 'BỆNH NHÂN THƯỜNG'}
                            </span>
                            <span className="rounded bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-700">
                              {{ RICE: 'CƠM', CHAO: 'CHÁO', BUN_PHO: 'BÚN/PHỞ', BROTH: 'NƯỚC DÙNG/SÚP' }[group.mealCategory]}
                            </span>
                          </div>
                        )}
                      </div>
                      <span className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-sm font-black text-slate-700">
                        <Users className="h-4 w-4" /> {group.quantity || group.orders.length}
                      </span>
                    </div>

                    <div className="mt-3 max-h-28 space-y-1 overflow-y-auto border-t border-slate-100 pt-2 text-xs text-slate-600">
                      {group.orders.slice(0, 5).map((order) => (
                        <div key={order.id} className="truncate">
                          {order.patient_name || 'Bệnh nhân'} · {order.room_bed || 'Chưa có giường'} · {order.department || 'Chưa có khoa'}
                        </div>
                      ))}
                      {group.orders.length > 5 && <div>+{group.orders.length - 5} bệnh nhân khác</div>}
                    </div>
                    {!group.key.startsWith('GENERAL__') && (
                      <p className={`mt-2 text-xs font-semibold ${group.productionBatchId && !group.batchLinkMismatch ? 'text-emerald-700' : 'text-amber-800'}`}>
                        {group.productionBatchId && !group.batchLinkMismatch
                          ? `Mã mẻ QA: ${group.productionBatchId}`
                          : 'Chưa có mẻ QA: cần khớp chính xác tên món trong danh mục.'}
                      </p>
                    )}

                    {status.next && (
                      <button
                        onClick={() => handleNextStatus(group)}
                        disabled={updatingKey === group.key || (!group.key.startsWith('GENERAL__') && (!group.productionBatchId || group.batchLinkMismatch || pendingStatus || statusStorageError || !statusStorageKey))}
                        title={!group.key.startsWith('GENERAL__') && (!group.productionBatchId || group.batchLinkMismatch)
                          ? 'Cần khớp chính xác chế độ ăn với một món trong danh mục trước khi sản xuất'
                          : undefined}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-900 disabled:opacity-60"
                      >
                        {updatingKey === group.key ? <Loader2 className="h-4 w-4 animate-spin" /> : status.next === 'DELIVERED' ? <Truck className="h-4 w-4" /> : status.next === 'PACKAGED' ? <PackageOpen className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
                        {status.next === 'DELIVERED'
                          ? 'Xác nhận bàn giao'
                          : status.next === 'PACKAGED'
                            ? 'Đóng khay'
                            : 'Bắt đầu nấu'}
                      </button>
                    )}
                    {!status.next && (
                      <div className="mt-3 flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-xs font-bold text-emerald-700">
                        <CheckCircle className="h-4 w-4" /> Hoàn tất quy trình
                      </div>
                    )}
                  </article>
                ))}
                {columnGroups.length === 0 && (
                  <div className="py-12 text-center text-xs font-medium text-slate-400">Không có y lệnh</div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {deliveryGroup && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
              <h3 className="flex items-center gap-2 font-bold"><Truck className="h-5 w-5 text-emerald-400" /> Xác nhận bàn giao</h3>
              <button onClick={() => setDeliveryGroup(null)} disabled={Boolean(updatingKey)} aria-label="Đóng"><X className="h-5 w-5" /></button>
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
                  <input type="number" min="1" max={Number(deliveryGroup.quantity) || undefined} value={deliveredQty} onChange={(event) => {
                    setDeliveredQty(event.target.value);
                    setDeliveryIdempotencyKey(crypto.randomUUID());
                  }} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-2xl font-black text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </label>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase text-slate-600">Chọn các y lệnh đã đóng gói ({selectedTherapeuticOrderIds.length})</p>
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
                    {deliveryGroup.orders.map((order) => {
                      const packaged = normalizeStatus(order.status) === 'PACKAGED';
                      return (
                        <label key={order.id} className={`flex items-start gap-2 text-sm ${packaged ? 'text-slate-700' : 'text-slate-400'}`}>
                          <input
                            type="checkbox"
                            checked={selectedTherapeuticOrderIds.includes(order.id)}
                            disabled={!packaged || Boolean(updatingKey) || Boolean(pendingStatus) || Boolean(statusStorageError)}
                            onChange={(event) => {
                              setSelectedTherapeuticOrderIds((current) => event.target.checked
                                ? [...current, order.id]
                                : current.filter((id) => id !== order.id));
                            }}
                            className="mt-1"
                          />
                          <span>{order.patient_name} · {order.room_bed} · {order.department}</span>
                        </label>
                      );
                    })}
                  </div>
                  {(!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch) && (
                    <p className="text-xs font-semibold text-amber-800">Không có món khớp chính xác trong danh mục; chưa thể bàn giao.</p>
                  )}
                </div>
              )}
              {pendingStatus && !deliveryGroup.key.startsWith('GENERAL__') && (
                <div role="alert" className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
                  <p>Yêu cầu lâm sàng chưa được xác nhận. Gửi lại đúng yêu cầu trước khi bàn giao hoặc mở khóa QA.</p>
                  <button type="button" onClick={() => sendTherapeuticStatus(pendingStatus, true)}
                    disabled={Boolean(updatingKey) || Boolean(statusStorageError)}
                    className="mt-2 rounded-lg border border-amber-700 bg-white px-3 py-2 font-bold disabled:opacity-50">
                    Gửi lại yêu cầu đang chờ
                  </button>
                </div>
              )}
              {deliveryGateError && (
                <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
                  <p className="flex items-start gap-2 text-sm font-semibold text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    {deliveryGateError}
                  </p>
                  {['ADMIN', 'CHEF'].includes(currentRole) ? (
                    <>
                      <p className="text-xs text-amber-800">Mở khóa chỉ áp dụng cho chốt được chọn, có hiệu lực 30 phút và được lưu vết người duyệt/lý do.</p>
                      <label className="block text-xs font-bold text-slate-700">
                        Chốt cần mở khóa
                        <select disabled={Boolean(updatingKey) || Boolean(pendingStatus)} value={overrideGateType} onChange={(event) => {
                          setOverrideGateType(event.target.value);
                          setOverrideIdempotencyKey(crypto.randomUUID());
                        }} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                          <option value="CCP_TEMPERATURE">CCP nhiệt độ món chín</option>
                          <option value="THREE_STEP_CHECK">Kiểm thực 3 bước</option>
                        </select>
                      </label>
                      <label className="block text-xs font-bold text-slate-700">
                        Lý do mở khóa (tối thiểu 10 ký tự)
                        <textarea disabled={Boolean(updatingKey) || Boolean(pendingStatus)} value={overrideReason} onChange={(event) => {
                          setOverrideReason(event.target.value);
                          setOverrideIdempotencyKey(crypto.randomUUID());
                        }} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal" />
                      </label>
                      <button onClick={handleOverrideAndDeliver} disabled={updatingKey === deliveryGroup.key || overrideReason.trim().length < 10 || (!deliveryGroup.key.startsWith('GENERAL__') && (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch || selectedTherapeuticOrderIds.length === 0 || pendingStatus || statusStorageError || !statusStorageKey))} className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500 bg-white px-3 py-2 text-sm font-bold text-amber-900 disabled:opacity-50">
                        <ShieldAlert className="h-4 w-4" /> Ghi override và thử bàn giao
                      </button>
                    </>
                  ) : (
                    <p className="text-xs font-medium text-red-700">Chỉ ADMIN hoặc CHEF được yêu cầu mở khóa tạm thời.</p>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t bg-slate-50 p-4">
              <button onClick={() => setDeliveryGroup(null)} disabled={Boolean(updatingKey)} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 disabled:opacity-50">Hủy</button>
              <button onClick={() => confirmDelivery()} disabled={updatingKey === deliveryGroup.key || (!deliveryGroup.key.startsWith('GENERAL__') && (!deliveryGroup.productionBatchId || deliveryGroup.batchLinkMismatch || selectedTherapeuticOrderIds.length === 0 || pendingStatus || statusStorageError || !statusStorageKey))} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                <CheckCircle className="h-4 w-4" /> Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
