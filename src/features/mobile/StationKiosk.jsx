import React, { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import {
  Smartphone,
  Lock,
  LogOut,
  ChefHat,
  Truck,
  ClipboardCheck,
  ShieldCheck,
  Utensils,
  UtensilsCrossed,
  ShoppingCart,
  Crown,
  PackageSearch,
  UserCheck,
  UserPlus,
  X,
  CheckCircle2,
  Clock,
  RefreshCw,
  AlertTriangle,
  Boxes,
  FileSpreadsheet,
  Sparkles,
  Camera,
  Search,
  ChevronDown,
  ChevronUp,
  Delete,
  Eye,
  EyeOff,
  PackagePlus,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { createKioskDb } from '../../lib/kioskDb';
import { toast } from 'sonner';
import { buildReadFefoStockStatus } from '../agent/readFefoStockStatus';

const BarcodeScanner = lazy(() => import('../../components/BarcodeScanner'));
const LeftoverMealsMobileStandalone = lazy(() => import('../qa/LeftoverMealsMobileStandalone'));
const LeftoverMealsTracker = lazy(() => import('../qa/LeftoverMealsTracker'));
const StandaloneWardDeliveryPage = lazy(() => import('../clinical-meals/StandaloneWardDeliveryPage'));
const ClinicalKitchenMobileStandalone = lazy(() => import('../kitchen/ClinicalKitchenMobileStandalone'));
const MealSampleMobileStandalone = lazy(() => import('../qa/MealSampleMobileStandalone'));
const IngredientOrderMobileStandalone = lazy(() =>
  import('../kitchen/IngredientOrderMobileStandalone')
);
const TeamMealOrderKiosk = lazy(() => import('./TeamMealOrderKiosk'));

const TEAM_LEAD_STAFF = [
  'Tổ trưởng Bếp To',
  'Tổ trưởng Bếp Phụ',
  'Tổ trưởng Tổ Phở',
  'Tổ trưởng Tổ Bún',
  'Tổ trưởng Tổ Cháo',
  'Tổ trưởng Tổ Chay',
  'Tổ trưởng Quầy Nước',
  'Tổ trưởng Bếp Bệnh lý',
];

const STATION_STAFF_DIRECTORY = {
  MGT_DOI_SOAT_THUC_AN_THUA: ['Kế toán Ca 1', 'Tổ Quản Lý Ca 1', 'Tổ Quản Lý Ca 2'],
  OP_BAO_COM_TO_TRUONG: TEAM_LEAD_STAFF,
  OP_DAT_HANG_NVL: TEAM_LEAD_STAFF,
  OP_THU_KHO: ['Thủ kho Ca 1', 'Thủ kho Ca 2', 'Nhân viên Kho'],
  OP_TRAM_CAN_QA: ['QA Trạm cân Ca 1', 'QA Trạm cân Ca 2'],
  OP_SUAT_AN_MAU: ['Nhân viên QA Mẫu Ca 1', 'Nhân viên QA Mẫu Ca 2'],
  OP_BEP_BENH_LY: ['Bếp trưởng Bệnh lý', 'Đầu bếp Bệnh lý Ca 1'],
  OP_TO_GIAO_NHAN: ['Tổ trưởng Giao nhận', 'Nhân viên Giao nhận 1', 'Nhân viên Giao nhận 2'],
};

const MANAGEMENT_STATIONS = [
  {
    cardKey: 'MGT_DOI_SOAT_THUC_AN_THUA',
    code: 'DOI_SOAT_THUC_AN_THUA',
    label: 'Kế toán / TQL • Điều phối & Kiểm soát',
    desc: 'Dùng PIN kiểm soát duyệt phiếu cân, xem tổng hợp đặt hàng & kiểm soát 6 phân hệ',
    badge: 'QUẢN LÝ & TQL',
    icon: Crown,
    color: 'bg-amber-500 text-slate-950',
    idleTimeoutMs: 15 * 60 * 1000,
  },
];

const OPERATION_STATIONS = [
  {
    cardKey: 'OP_BAO_COM_TO_TRUONG',
    code: 'BAO_COM_TO_TRUONG',
    label: 'Báo cơm các Tổ trưởng (Trưa & Tối)',
    desc: 'Báo suất Trưa/Tối ngày hôm sau (14:00–16:00) & xuất tổng hợp gửi Zalo',
    icon: UtensilsCrossed,
    color: 'bg-lime-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_THU_KHO',
    code: 'THU_KHO',
    label: '1. Thủ kho • Xuất/Nhập & Lô FEFO',
    desc: 'Quét mã QR/lô, xem chi tiết phiếu xuất, nhập nhanh NCC & tra cứu hạn dùng FEFO',
    icon: PackageSearch,
    color: 'bg-cyan-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_DAT_HANG_NVL',
    code: 'DAT_HANG_NVL',
    label: '2. Tổ bếp đặt hàng Nguyên vật liệu (~10 tổ)',
    desc: 'Khai báo số suất Sáng/Trưa/Tối & đặt NVL theo danh mục chuẩn',
    icon: ShoppingCart,
    color: 'bg-teal-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_TRAM_CAN_QA',
    code: 'TRAM_NU_HANG',
    label: '3. Trạm cân thức ăn thừa & Kiểm soát định lượng',
    desc: 'Cân định lượng cơm & thức ăn thừa, chụp ảnh mặt cân gửi báo cáo',
    icon: ClipboardCheck,
    color: 'bg-emerald-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_SUAT_AN_MAU',
    code: 'SUAT_AN_MAU',
    label: '4. Suất ăn mẫu & Định lượng suất cơm',
    desc: 'Chụp ảnh suất mẫu, lưu mẫu & kiểm soát định lượng 3 chặng',
    icon: Utensils,
    color: 'bg-purple-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_BEP_BENH_LY',
    code: 'BEP_BENH_LY',
    label: '5. Bếp nấu bệnh lý',
    desc: 'Chế biến suất ăn theo chế độ bệnh lý & đo nhiệt độ CCP',
    icon: ChefHat,
    color: 'bg-orange-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
  {
    cardKey: 'OP_TO_GIAO_NHAN',
    code: 'TO_GIAO_NHAN',
    label: '6. Tổ giao nhận khoa',
    desc: 'Xác nhận xuất bếp & bàn giao suất ăn tại từng khoa phòng',
    icon: Truck,
    color: 'bg-blue-600 text-white',
    idleTimeoutMs: 20 * 60 * 1000,
  },
];

const TEAM_LEAD_STATION_CODES = new Set(['BAO_COM_TO_TRUONG', 'DAT_HANG_NVL']);
const TEAM_LEAD_STATIONS = OPERATION_STATIONS.filter((st) =>
  TEAM_LEAD_STATION_CODES.has(st.code)
);
const OTHER_OPERATION_STATIONS = OPERATION_STATIONS.filter(
  (st) => !TEAM_LEAD_STATION_CODES.has(st.code)
);

const ALL_STATIONS = [...MANAGEMENT_STATIONS, ...OPERATION_STATIONS];

const ALL_SWITCHABLE_TABS = [
  {
    code: 'DOI_SOAT_THUC_AN_THUA',
    shortLabel: '1. Duyệt thức ăn thừa',
    module: 'LEFTOVER_APPROVAL',
    folder: 'Trạm cân & đối soát thức ăn thừa',
  },
  {
    code: 'DAT_HANG_NVL',
    shortLabel: '2. Tổng hợp đặt hàng',
    module: 'INGREDIENT_ORDER',
    folder: 'Đặt hàng Nguyên vật liệu các tổ',
  },
  {
    code: 'THU_KHO',
    shortLabel: '3. Kho & Lô FEFO',
    module: 'WAREHOUSE_KIOSK',
    folder: 'Thủ kho & Lô FEFO',
  },
  {
    code: 'SUAT_AN_MAU',
    shortLabel: '4. Suất ăn mẫu',
    module: 'MEAL_SAMPLE',
    folder: 'Suất ăn mẫu & Định lượng suất cơm',
  },
  {
    code: 'BEP_BENH_LY',
    shortLabel: '5. Bếp bệnh lý',
    module: 'KITCHEN_DIET',
    folder: 'Bếp nấu bệnh lý',
  },
  {
    code: 'TO_GIAO_NHAN',
    shortLabel: '6. Giao nhận khoa',
    module: 'DELIVERY_HANDOVER',
    folder: 'Tổ giao nhận khoa',
  },
  {
    code: 'BAO_COM_TO_TRUONG',
    shortLabel: '7. Báo cơm tổ trưởng',
    module: 'TEAM_MEAL_ORDER',
    folder: 'Báo cơm các tổ trưởng',
  },
];

const WAREHOUSE_ACCOUNTANT_TABS = [
  {
    key: 'PURCHASING_SUMMARY',
    shortLabel: '1. Tổng hợp Thu mua',
    subTab: 'PURCHASING_SUMMARY',
    module: 'INGREDIENT_ORDER',
    folder: 'Đặt hàng Nguyên vật liệu các tổ',
  },
  {
    key: 'ORDER_FORM',
    shortLabel: '2. Lập phiếu đặt hàng',
    subTab: 'ORDER_FORM',
    module: 'INGREDIENT_ORDER',
    folder: 'Đặt hàng Nguyên vật liệu các tổ',
  },
];

const STORAGE_KEY = 'hnm_kiosk_session_v2';

function isSessionExpiredError(message) {
  const lower = String(message || '').toLowerCase();
  return (
    lower.includes('token') ||
    lower.includes('session') ||
    lower.includes('het han') ||
    lower.includes('hết hạn') ||
    lower.includes('thu hoi') ||
    lower.includes('thu hồi') ||
    lower.includes('forbidden')
  );
}

function buildLocalWarehouseAiSummary(issues, batches, fefoStatus) {
  const pendingCount = issues.filter((x) => !x.confirmed_by_dept).length;
  const nearExpiry = batches.filter((b) => {
    if (!b.expiry_date) return false;
    const diffDays = Math.ceil((new Date(b.expiry_date).getTime() - Date.now()) / 86400000);
    return diffDays <= 5;
  });

  const softAlerts = [];
  if (pendingCount > 0) {
    softAlerts.push({
      level: 'WARN_SOFT',
      blocking: false,
      code: 'PENDING_ISSUE_CONFIRM',
      message: `Còn ${pendingCount} phiếu xuất chưa xác nhận giao cho tổ.`,
      recommended_action: 'Kiểm tra danh sách phiếu xuất và bấm Xác nhận giao sau khi bàn giao đủ.',
    });
  }
  if (nearExpiry.length > 0) {
    softAlerts.push({
      level: 'CRITICAL_SOFT',
      blocking: false,
      code: 'FEFO_NEAR_EXPIRY_SOFT',
      message: `Có ${nearExpiry.length} lô tồn có hạn dùng trong vòng 5 ngày hoặc đã quá hạn.`,
      recommended_action:
        'Ưu tiên lấy lô xếp hạng FEFO sớm nhất và kiểm tra cảm quan/QA; không chặn phát suất ăn.',
    });
  }
  if (fefoStatus && Array.isArray(fefoStatus.alerts)) {
    for (const al of fefoStatus.alerts) {
      softAlerts.push({
        level: al.level || 'INFO',
        blocking: false,
        code: al.code || 'FEFO_ITEM_NOTICE',
        message: al.message,
        recommended_action: al.suggestedAction || 'Đối chiếu lô FEFO trước khi xuất.',
      });
    }
  }
  if (softAlerts.length === 0) {
    softAlerts.push({
      level: 'INFO',
      blocking: false,
      code: 'WAREHOUSE_SUMMARY_OK',
      message: `Đang theo dõi ${issues.length} phiếu xuất và ${batches.length} lô tồn dương.`,
      recommended_action: 'Tiếp tục xuất theo thứ tự lô FEFO.',
    });
  }

  return {
    summary: `Tổng hợp nhanh: ${issues.length} phiếu xuất (${pendingCount} chờ tổ nhận), ${batches.length} lô còn tồn${
      fefoStatus ? ` • NVL đang chọn: ${fefoStatus.ingredientName || fefoStatus.ingredientId}` : ''
    }.`,
    soft_alerts: softAlerts,
    read_only: true,
    blocks_patient_meal_delivery: false,
  };
}

function WarehouseKioskView({ kioskSession, onSessionExpired }) {
  const [subTab, setSubTab] = useState('ISSUES');
  const [loading, setLoading] = useState(true);
  const [issues, setIssues] = useState([]);
  const [batches, setBatches] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmingIssueId, setConfirmingIssueId] = useState(null);
  const [expandedIssueId, setExpandedIssueId] = useState(null);
  const [issueItemsCache, setIssueItemsCache] = useState({});
  const [loadingIssueId, setLoadingIssueId] = useState(null);
  const [showScanner, setShowScanner] = useState(false);
  const [highlightedBatchId, setHighlightedBatchId] = useState(null);
  const [receiving, setSubmittingReceive] = useState(false);
  const [receiveForm, setReceiveForm] = useState({
    ingredientId: '',
    batchCode: '',
    quantity: '',
    expiryDate: '',
    unitCost: '',
  });
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReport, setAiReport] = useState(null);
  // Khóa chống trùng giữ nguyên qua các lần bấm lại khi mạng chập chờn; chỉ đổi khi nhập thành công
  const receiveKeyRef = useRef(crypto.randomUUID());
  const submittingReceiveRef = useRef(false);
  const db = useMemo(
    () => createKioskDb(kioskSession),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kioskSession?.station_code, kioskSession?.session_token]
  );

  const loadWarehouseData = useCallback(async () => {
    setLoading(true);
    try {
      let issueList = [];
      let batchList = [];
      let ingList = [];

      if (kioskSession?.station_code && kioskSession?.session_token) {
        const { data, error } = await supabase.rpc('fn_kiosk_warehouse_get_overview', {
          p_station_code: kioskSession.station_code,
          p_session_token: kioskSession.session_token,
        });

        if (error) throw error;
        if (!data?.success) {
          throw new Error(data?.error || 'Không thể tải dữ liệu trạm Thủ kho');
        }

        issueList = Array.isArray(data.issues) ? data.issues : [];
        batchList = Array.isArray(data.batches) ? data.batches : [];
        ingList = Array.isArray(data.ingredients) ? data.ingredients : [];
      } else {
        const [issueRes, batchRes, ingRes] = await Promise.all([
          supabase
            .from('hnm_stock_issues')
            .select(
              'id, export_code, export_date, export_type, warehouse, dept_code, confirmed_by_dept, confirmed_at, total_amount, notes, created_at'
            )
            .order('created_at', { ascending: false })
            .limit(60),
          supabase
            .from('hnm_inventory_batches')
            .select(
              'id, ingredient_id, batch_code, warehouse, qty, unit, expiry_date, received_date, unit_cost'
            )
            .gt('qty', 0)
            .order('expiry_date', { ascending: true, nullsFirst: false })
            .limit(200),
          supabase
            .from('hnm_ingredients')
            .select('ingredient_id, item_name, unit, stock_quantity, reserved_qty, available_qty')
            .order('item_name')
            .limit(400),
        ]);

        if (issueRes.error) throw issueRes.error;
        if (batchRes.error) throw batchRes.error;
        if (ingRes.error) throw ingRes.error;

        issueList = issueRes.data || [];
        batchList = batchRes.data || [];
        ingList = ingRes.data || [];
      }

      setIssues(issueList);
      setBatches(batchList);
      setIngredients(ingList);

      if (!selectedIngredientId && ingList.length > 0) {
        setSelectedIngredientId(ingList[0].ingredient_id || '');
      }
    } catch (err) {
      const msg = err?.message || 'Không tải được dữ liệu kho';
      if (typeof onSessionExpired === 'function' && isSessionExpiredError(msg)) {
        onSessionExpired(msg, kioskSession);
      } else {
        toast.error(`Không tải được dữ liệu kho: ${msg}`);
      }
    } finally {
      setLoading(false);
    }
  }, [kioskSession, selectedIngredientId, onSessionExpired]);

  useEffect(() => {
    loadWarehouseData();
  }, [loadWarehouseData]);

  const handleConfirmIssue = useCallback(
    async (issueItem) => {
      if (!issueItem?.id || confirmingIssueId) return;
      if (!kioskSession?.station_code || !kioskSession?.session_token) {
        toast.error('Thiếu phiên trạm hợp lệ để xác nhận phiếu xuất.');
        return;
      }

      setConfirmingIssueId(issueItem.id);
      try {
        const { data, error } = await supabase.rpc('fn_kiosk_warehouse_confirm_issue', {
          p_station_code: kioskSession.station_code,
          p_session_token: kioskSession.session_token,
          p_issue_id: issueItem.id,
          p_actor_name: kioskSession.actor_name || 'Thủ kho',
          p_note: null,
        });

        if (error) throw error;
        if (!data?.success) {
          throw new Error(data?.error || 'Không thể xác nhận phiếu xuất');
        }

        toast.success(`Đã xác nhận giao phiếu ${issueItem.export_code}`);
        await loadWarehouseData();
      } catch (err) {
        const msg = err?.message || 'Lỗi xác nhận phiếu xuất';
        if (typeof onSessionExpired === 'function' && isSessionExpiredError(msg)) {
          onSessionExpired(msg, kioskSession);
        } else {
          toast.error(`Xác nhận thất bại: ${msg}`);
        }
      } finally {
        setConfirmingIssueId(null);
      }
    },
    [confirmingIssueId, kioskSession, loadWarehouseData, onSessionExpired]
  );

  const ingredientMap = useMemo(() => {
    const map = {};
    for (const ing of ingredients) {
      if (ing.ingredient_id) map[ing.ingredient_id] = ing;
    }
    return map;
  }, [ingredients]);

  const batchMap = useMemo(() => {
    const map = {};
    for (const b of batches) {
      if (b.id) map[b.id] = b;
    }
    return map;
  }, [batches]);

  const filteredIngredients = useMemo(() => {
    const q = ingredientSearch.trim().toLowerCase();
    const list = ingredients.filter((ing) => Boolean(ing.ingredient_id));
    if (!q) return list;
    return list.filter(
      (ing) =>
        String(ing.item_name || '').toLowerCase().includes(q) ||
        String(ing.ingredient_id || '').toLowerCase().includes(q)
    );
  }, [ingredients, ingredientSearch]);

  const handleToggleIssueDetails = useCallback(
    async (issueId) => {
      if (expandedIssueId === issueId) {
        setExpandedIssueId(null);
        return;
      }
      setExpandedIssueId(issueId);
      if (issueItemsCache[issueId]) return;

      setLoadingIssueId(issueId);
      try {
        const { data: lines, error } = await db
          .from('hnm_stock_issue_items')
          .select('id, ingredient_id, batch_id, quantity')
          .eq('issue_id', issueId);
        if (error) throw error;

        const mapped = (lines || []).map((li) => ({
          ...li,
          item_name: ingredientMap[li.ingredient_id]?.item_name || li.ingredient_id || 'NVL',
          unit: ingredientMap[li.ingredient_id]?.unit || '',
          batch_code: batchMap[li.batch_id]?.batch_code || '—',
        }));
        setIssueItemsCache((prev) => ({ ...prev, [issueId]: mapped }));
      } catch (err) {
        toast.error(`Không tải được chi tiết món: ${err?.message || 'Lỗi kết nối'}`);
      } finally {
        setLoadingIssueId(null);
      }
    },
    [expandedIssueId, issueItemsCache, ingredientMap, batchMap, db]
  );

  const handleScanSuccess = useCallback(
    (decodedText) => {
      const code = String(decodedText || '').trim();
      setShowScanner(false);
      if (!code) return;

      const lower = code.toLowerCase();
      const matchedIssue = issues.find(
        (iss) => String(iss.export_code || '').toLowerCase() === lower
      );
      if (matchedIssue) {
        setSubTab('ISSUES');
        setSearchTerm(matchedIssue.export_code);
        handleToggleIssueDetails(matchedIssue.id);
        toast.success(`Đã mở phiếu xuất ${matchedIssue.export_code}`);
        return;
      }

      const matchedBatch = batches.find(
        (b) =>
          String(b.batch_code || '').toLowerCase() === lower ||
          String(b.id || '').toLowerCase() === lower
      );
      if (matchedBatch) {
        setSubTab('FEFO');
        setSelectedIngredientId(matchedBatch.ingredient_id || '');
        setHighlightedBatchId(matchedBatch.id);
        toast.success(
          `Đã tìm thấy lô ${matchedBatch.batch_code || matchedBatch.id} (${
            ingredientMap[matchedBatch.ingredient_id]?.item_name || matchedBatch.ingredient_id
          })`
        );
        return;
      }

      if (subTab === 'RECEIVE') {
        const matchedIng = ingredients.find(
          (ing) => String(ing.ingredient_id || '').toLowerCase() === lower
        );
        if (matchedIng) {
          setReceiveForm((prev) => ({ ...prev, ingredientId: matchedIng.ingredient_id }));
          toast.success(`Đã chọn nguyên liệu: ${matchedIng.item_name}`);
        } else {
          setReceiveForm((prev) => ({ ...prev, batchCode: code }));
          toast.success(`Đã điền mã lô: ${code}`);
        }
        return;
      }

      setSubTab('ISSUES');
      setSearchTerm(code);
      toast.info(`Đã điền mã quét: ${code}`);
    },
    [subTab, issues, batches, ingredients, ingredientMap, handleToggleIssueDetails]
  );

  const handleQuickReceive = async (e) => {
    e.preventDefault();
    const qty = Number(receiveForm.quantity);
    const cost = Number(receiveForm.unitCost || 0);
    if (!receiveForm.ingredientId || !Number.isFinite(qty) || qty <= 0 || !receiveForm.expiryDate) {
      toast.warning('Vui lòng chọn nguyên liệu, nhập số lượng > 0 và hạn sử dụng.');
      return;
    }

    if (!kioskSession?.station_code || !kioskSession?.session_token) {
      toast.error('Thiếu phiên trạm hợp lệ để nhập kho. Vui lòng nhập lại mã PIN.');
      return;
    }
    if (submittingReceiveRef.current) return;
    submittingReceiveRef.current = true;

    setSubmittingReceive(true);
    try {
      const { data, error } = await supabase.rpc('fn_kiosk_warehouse_receive_batch', {
        p_station_code: kioskSession.station_code,
        p_session_token: kioskSession.session_token,
        p_idempotency_key: receiveKeyRef.current,
        p_ingredient_id: receiveForm.ingredientId,
        p_batch_code: receiveForm.batchCode.trim() || null,
        p_quantity: qty,
        p_expiry_date: receiveForm.expiryDate,
        p_unit_cost: Number.isFinite(cost) && cost >= 0 ? cost : 0,
      });
      if (error) throw error;

      receiveKeyRef.current = crypto.randomUUID();
      toast.success(
        data?.replayed
          ? 'Lô hàng này đã được ghi nhận trước đó (không nhập trùng).'
          : 'Đã nhập nhanh lô hàng vào kho!'
      );
      setReceiveForm({
        ingredientId: '',
        batchCode: '',
        quantity: '',
        expiryDate: '',
        unitCost: '',
      });
      await loadWarehouseData();
    } catch (err) {
      const msg = err?.message || 'Không xác định';
      if (typeof onSessionExpired === 'function' && isSessionExpiredError(msg)) {
        onSessionExpired(msg, kioskSession);
      } else {
        toast.error(`Lỗi nhập kho: ${msg}. Có thể bấm lại an toàn — hệ thống không nhập trùng.`);
      }
    } finally {
      submittingReceiveRef.current = false;
      setSubmittingReceive(false);
    }
  };

  const readFefoStockStatus = useMemo(
    () => buildReadFefoStockStatus(batches),
    [batches]
  );

  const fefoStatus = useMemo(() => {
    if (!selectedIngredientId) return null;
    const ingMeta = ingredientMap[selectedIngredientId];
    return readFefoStockStatus({
      ingredientId: selectedIngredientId,
      ingredientName: ingMeta?.item_name || selectedIngredientId,
      unit: ingMeta?.unit || null,
      nearExpiryDays: 5,
      excludeExpiredFromAvailable: true,
    });
  }, [readFefoStockStatus, selectedIngredientId, ingredientMap]);

  const handleRunWarehouseAi = useCallback(async () => {
    if (aiLoading) return;
    const fallbackReport = buildLocalWarehouseAiSummary(issues, batches, fefoStatus);
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('gemini-analyze', {
        body: {
          action: 'AGENT_WAREHOUSE_REQUISITION_AUDIT',
          // Kiosk chạy bằng khóa anon: function kiểm phiên PIN này (không có thì bị 401, đã có tóm tắt nội bộ dự phòng).
          station_code: kioskSession?.station_code || null,
          session_token: kioskSession?.session_token || null,
          expiry_within_days: 5,
          question:
            'Tóm tắt nhanh trạng thái phiếu xuất kho, thứ tự lô FEFO và cảnh báo mềm hạn dùng (không chặn chia suất ăn).',
          warehouse_snapshot: {
            station_code: kioskSession?.station_code || 'THU_KHO',
            actor_name: kioskSession?.actor_name || 'Thủ kho',
            pending_issues_count: issues.filter((x) => !x.confirmed_by_dept).length,
            total_issues_count: issues.length,
            active_batches_count: batches.length,
            selected_fefo: fefoStatus,
          },
        },
      });

      if (error || !data) {
        setAiReport(fallbackReport);
        return;
      }

      const rawObj = data && typeof data === 'object' ? data : {};
      const alerts = Array.isArray(rawObj.soft_alerts)
        ? rawObj.soft_alerts.map((a) => ({ ...a, blocking: false }))
        : fallbackReport.soft_alerts;

      setAiReport({
        summary:
          typeof rawObj.summary === 'string' && rawObj.summary.trim()
            ? rawObj.summary.trim()
            : fallbackReport.summary,
        soft_alerts: alerts,
        read_only: true,
        blocks_patient_meal_delivery: false,
      });
    } catch {
      setAiReport(fallbackReport);
    } finally {
      setAiLoading(false);
    }
  }, [aiLoading, issues, batches, fefoStatus, kioskSession]);

  const filteredIssues = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return issues;
    return issues.filter(
      (item) =>
        (item.export_code || '').toLowerCase().includes(q) ||
        (item.dept_code || '').toLowerCase().includes(q) ||
        (item.warehouse || '').toLowerCase().includes(q)
    );
  }, [issues, searchTerm]);

  const pendingConfirmCount = useMemo(
    () => issues.filter((x) => !x.confirmed_by_dept).length,
    [issues]
  );

  return (
    <div className="max-w-3xl mx-auto p-3.5 sm:p-4 space-y-3.5">
      <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-slate-900 uppercase">
              Trạm Thủ kho • {kioskSession?.actor_name || 'Nhân viên kho'}
            </h2>
            <p className="text-xs text-slate-500">
              Phiếu xuất kho theo tổ, danh sách lô FEFO &amp; cảnh báo mềm hạn dùng
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowScanner(true)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xs"
            >
              <Camera className="w-4 h-4" />
              Quét mã QR/Lô
            </button>
            <button
              type="button"
              onClick={handleRunWarehouseAi}
              disabled={aiLoading}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
              {aiLoading ? 'AI đang đọc...' : 'AI Cảnh báo'}
            </button>
            <button
              type="button"
              onClick={loadWarehouseData}
              disabled={loading}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Tải lại
            </button>
          </div>
        </div>

        {aiReport && (
          <div className="rounded-xl bg-slate-50 border border-cyan-200 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase text-cyan-800">
                AI Agent (Chỉ đọc • Cảnh báo mềm • Không chặn suất ăn)
              </span>
              <button
                type="button"
                onClick={() => setAiReport(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Ẩn
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-800">{aiReport.summary}</p>
            <div className="space-y-1.5">
              {aiReport.soft_alerts.map((al, idx) => (
                <div
                  key={`${al.code || 'alert'}-${idx}`}
                  className={`rounded-lg p-2 text-xs border ${
                    al.level === 'CRITICAL_SOFT'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : al.level === 'WARN_SOFT'
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-sky-50 border-sky-200 text-sky-900'
                  }`}
                >
                  <div className="font-bold">{al.message}</div>
                  {al.recommended_action && (
                    <div className="text-xs opacity-90 mt-0.5">{al.recommended_action}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
            <div className="text-xs font-semibold text-slate-500">Phiếu xuất</div>
            <div className="text-base font-black text-slate-900">{issues.length}</div>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5">
            <div className="text-xs font-semibold text-amber-700">Chờ tổ nhận</div>
            <div className="text-base font-black text-amber-900">{pendingConfirmCount}</div>
          </div>
          <div className="rounded-xl bg-cyan-50 border border-cyan-200 p-2.5">
            <div className="text-xs font-semibold text-cyan-700">Lô còn tồn</div>
            <div className="text-base font-black text-cyan-900">{batches.length}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('ISSUES')}
            className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 border transition ${
              subTab === 'ISSUES'
                ? 'bg-cyan-600 text-white border-cyan-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            <span>1. Xuất ({issues.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('FEFO')}
            className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 border transition ${
              subTab === 'FEFO'
                ? 'bg-cyan-600 text-white border-cyan-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Boxes className="w-3.5 h-3.5 shrink-0" />
            <span>2. FEFO ({batches.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('RECEIVE')}
            className={`min-h-[44px] py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 border transition ${
              subTab === 'RECEIVE'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <PackagePlus className="w-3.5 h-3.5 shrink-0" />
            <span>3. Nhập nhanh</span>
          </button>
        </div>
      </div>

      {subTab === 'ISSUES' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs space-y-3">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo mã phiếu xuất (PX-...), mã tổ, kho..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs outline-none focus:border-cyan-600"
          />

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Đang tải danh sách phiếu xuất...</div>
          ) : filteredIssues.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Chưa có phiếu xuất kho nào.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredIssues.map((iss) => {
                const isExpanded = expandedIssueId === iss.id;
                const lines = issueItemsCache[iss.id] || [];
                const isLoadingLines = loadingIssueId === iss.id;

                return (
                  <div
                    key={iss.id}
                    className="rounded-xl border border-slate-200 p-3 space-y-2.5 bg-white"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="font-mono text-xs font-black text-slate-900">
                          {iss.export_code}
                        </div>
                        <div className="text-xs text-slate-600">
                          Kho: <strong>{iss.warehouse || 'N/A'}</strong> • Ngày:{' '}
                          {iss.export_date || 'N/A'} • Tổ:{' '}
                          <strong>{iss.dept_code || 'Chung'}</strong>
                        </div>
                        {iss.notes && (
                          <div className="text-xs text-slate-500 break-words">{iss.notes}</div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span
                          className={`px-2 py-1 rounded-lg text-xs font-black ${
                            iss.confirmed_by_dept
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {iss.confirmed_by_dept ? 'Tổ đã nhận' : 'Chờ tổ nhận'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleIssueDetails(iss.id)}
                            className="max-md:min-h-11 min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" /> Ẩn món
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3.5 h-3.5" /> Chi tiết món
                              </>
                            )}
                          </button>
                          {!iss.confirmed_by_dept && (
                            <button
                              type="button"
                              disabled={confirmingIssueId === iss.id}
                              onClick={() => handleConfirmIssue(iss)}
                              className="max-md:min-h-11 min-h-[34px] px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-black disabled:opacity-50"
                            >
                              {confirmingIssueId === iss.id ? 'Đang xác nhận...' : 'Xác nhận giao'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs">
                        {isLoadingLines ? (
                          <div className="text-slate-500 py-2 text-center">
                            Đang tải danh sách nguyên liệu...
                          </div>
                        ) : lines.length === 0 ? (
                          <div className="text-slate-500 py-1">
                            Chưa có dòng nguyên liệu chi tiết trong phiếu này.
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-200">
                            {lines.map((li) => (
                              <div
                                key={li.id}
                                className="py-1.5 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-800 truncate">
                                    {li.item_name}
                                  </div>
                                  <div className="text-xs text-slate-500 font-mono">
                                    Lô: {li.batch_code}
                                  </div>
                                </div>
                                <div className="font-mono font-black text-cyan-900 shrink-0">
                                  {li.quantity} {li.unit}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'FEFO' && (
        <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs space-y-3">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase text-slate-600">
              Tìm &amp; chọn nguyên liệu kiểm tra thứ tự lô FEFO
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={ingredientSearch}
                onChange={(e) => setIngredientSearch(e.target.value)}
                placeholder="Gõ tên hoặc mã NVL (VD: thịt, gà, NVL-)..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white outline-none focus:border-cyan-600"
              />
            </div>
            <select aria-label="Chọn giá trị lọc"
              value={selectedIngredientId}
              onChange={(e) => {
                setSelectedIngredientId(e.target.value);
                setHighlightedBatchId(null);
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white outline-none focus:border-cyan-600"
            >
              <option value="">
                -- Chọn nguyên liệu ({filteredIngredients.length} mặt hàng) --
              </option>
              {filteredIngredients.map((ing) => (
                <option key={ing.ingredient_id} value={ing.ingredient_id}>
                  {ing.ingredient_id} — {ing.item_name || 'Chưa rõ tên'} ({ing.unit || 'đvt'} • Tồn:{' '}
                  {ing.available_qty ?? ing.stock_quantity ?? 0})
                </option>
              ))}
            </select>
          </div>

          {fefoStatus && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2">
                  <div className="text-xs text-slate-500">Tổng tồn dương</div>
                  <div className="font-black text-slate-900">{fefoStatus.totalPositiveQty}</div>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2">
                  <div className="text-xs text-emerald-700">Khả dụng FEFO</div>
                  <div className="font-black text-emerald-900">{fefoStatus.totalUsableQty}</div>
                </div>
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-2">
                  <div className="text-xs text-rose-700">Tồn quá hạn</div>
                  <div className="font-black text-rose-900">{fefoStatus.expiredQty}</div>
                </div>
              </div>

              {Array.isArray(fefoStatus.alerts) && fefoStatus.alerts.length > 0 && (
                <div className="space-y-1.5">
                  {fefoStatus.alerts.map((al, i) => (
                    <div
                      key={`${al.code}-${i}`}
                      className={`rounded-xl p-2.5 text-xs border flex items-start gap-2 ${
                        al.level === 'CRITICAL_SOFT'
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : al.level === 'WARN_SOFT'
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-sky-50 border-sky-200 text-sky-900'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <div className="font-bold">{al.message}</div>
                        {al.suggestedAction && (
                          <div className="text-xs opacity-90">{al.suggestedAction}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {fefoStatus.rankedBatches.map((rb) => (
                  <div
                    key={rb.id}
                    className={`p-2.5 flex items-center justify-between gap-2 text-xs ${
                      highlightedBatchId === rb.id ? 'bg-emerald-50 ring-1 ring-emerald-400' : 'bg-white'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        #{rb.fefoRank} • Lô: <span className="font-mono">{rb.batchCode || rb.id}</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Kho: {rb.warehouse || 'N/A'} • HSD: {rb.expiryDate || 'Không ghi'}
                        {rb.daysToExpiry !== null ? ` (${rb.daysToExpiry} ngày)` : ''}
                      </div>
                    </div>
                    <div className="text-right font-mono font-black text-slate-900">
                      {rb.qty} {rb.unit || ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'RECEIVE' && (
        <form
          onSubmit={handleQuickReceive}
          className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-black text-slate-900 uppercase">
                Nhập nhanh hàng NCC vào kho
              </h3>
              <p className="text-xs text-slate-500">
                Bấm &quot;Quét mã QR/Lô&quot; ở trên để tự điền mã lô hoặc mã NVL
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={ingredientSearch}
                onChange={(e) => setIngredientSearch(e.target.value)}
                placeholder="Tìm nhanh nguyên liệu..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white outline-none focus:border-emerald-600"
              />
            </div>

            <select aria-label="Chọn giá trị lọc"
              required
              value={receiveForm.ingredientId}
              onChange={(e) =>
                setReceiveForm((prev) => ({ ...prev, ingredientId: e.target.value }))
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white outline-none focus:border-emerald-600"
            >
              <option value="">
                -- Chọn nguyên liệu ({filteredIngredients.length} mặt hàng) * --
              </option>
              {filteredIngredients.map((ing) => (
                <option key={ing.ingredient_id} value={ing.ingredient_id}>
                  {ing.item_name || ing.ingredient_id} ({ing.unit || 'đvt'})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="text-xs font-bold text-slate-700 space-y-1">
              <span>Số lượng nhập *</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                required
                value={receiveForm.quantity}
                onChange={(e) =>
                  setReceiveForm((prev) => ({ ...prev, quantity: e.target.value }))
                }
                placeholder="VD: 10.5"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-black text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>

            <label className="text-xs font-bold text-slate-700 space-y-1">
              <span>Hạn sử dụng *</span>
              <input aria-label="Chọn ngày"
                type="date"
                required
                value={receiveForm.expiryDate}
                onChange={(e) =>
                  setReceiveForm((prev) => ({ ...prev, expiryDate: e.target.value }))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="text-xs font-bold text-slate-700 space-y-1">
              <span>Mã lô (tự tạo nếu trống)</span>
              <input
                type="text"
                value={receiveForm.batchCode}
                onChange={(e) =>
                  setReceiveForm((prev) => ({ ...prev, batchCode: e.target.value }))
                }
                placeholder="Quét hoặc nhập mã lô"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>

            <label className="text-xs font-bold text-slate-700 space-y-1">
              <span>Đơn giá nhập (đ)</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={receiveForm.unitCost}
                onChange={(e) =>
                  setReceiveForm((prev) => ({ ...prev, unitCost: e.target.value }))
                }
                placeholder="Tuỳ chọn"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 outline-none focus:border-emerald-600"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={receiving}
            className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <PackagePlus className="w-4 h-4" />
            {receiving ? 'Đang ghi nhận nhập kho...' : 'Xác nhận nhập lô vào kho'}
          </button>
        </form>
      )}

      {showScanner && (
        <Suspense fallback={null}>
          <BarcodeScanner
            onScanSuccess={handleScanSuccess}
            onClose={() => setShowScanner(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function StationKiosk() {
  const [session, setSession] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [selectedCardKey, setSelectedCardKey] = useState('MGT_DOI_SOAT_THUC_AN_THUA');
  const [selectedStation, setSelectedStation] = useState('DOI_SOAT_THUC_AN_THUA');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [actorName, setActorName] = useState('');
  const [customActorMode, setCustomActorMode] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinVisible, setPinVisible] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  const activeStationMeta = useMemo(
    () => ALL_STATIONS.find((s) => s.cardKey === selectedCardKey) || MANAGEMENT_STATIONS[0],
    [selectedCardKey]
  );

  const staffOptions = useMemo(
    () => STATION_STAFF_DIRECTORY[selectedCardKey] || [],
    [selectedCardKey]
  );

  useEffect(() => {
    if (session) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const pinnedCode = (params.get('station') || '').trim().toUpperCase();
      if (!pinnedCode) return;

      const matched =
        OPERATION_STATIONS.find((s) => s.code === pinnedCode) ||
        MANAGEMENT_STATIONS.find((s) => s.code === pinnedCode);

      if (matched) {
        setSelectedCardKey(matched.cardKey);
        setSelectedStation(matched.code);
        const list = STATION_STAFF_DIRECTORY[matched.cardKey] || [];
        setActorName(list[0] || '');
        setCustomActorMode(list.length === 0);
        setAuthModalOpen(true);
      }
    } catch {
      // ignore
    }
  }, [session]);

  const handleOpenStationModal = (st) => {
    setSelectedCardKey(st.cardKey);
    setSelectedStation(st.code);
    const list = STATION_STAFF_DIRECTORY[st.cardKey] || [];
    let remembered = '';
    try {
      remembered = localStorage.getItem(`hnm.kiosk.last_actor.${st.cardKey}`) || '';
    } catch {
      remembered = '';
    }
    const defaultActor = remembered || list[0] || '';
    setActorName(defaultActor);
    setCustomActorMode(list.length === 0 || (Boolean(remembered) && !list.includes(remembered)));
    setPinInput('');
    setPinVisible(false);
    setAuthModalOpen(true);
  };

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e) => {
      const tag = String(document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setPinInput((prev) => (prev.length < 6 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPinInput((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        setAuthModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen]);

  const handleLockStation = useCallback((notify = true, reasonMessage = 'Đã khóa trạm làm việc') => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
      if (saved?.station_code && saved?.session_token) {
        // Thu hồi phiên tại server để token bị lộ trên máy dùng chung không còn dùng được
        supabase
          .rpc('fn_station_logout', {
            p_station_code: saved.station_code,
            p_session_token: saved.session_token,
          })
          .then(() => {}, () => {});
      }
    } catch {
      // ignore
    }
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setSession(null);
    setPinInput('');
    setAuthModalOpen(false);
    if (notify) {
      toast.info(reasonMessage);
    }
  }, []);

  const handleChildSessionExpired = useCallback(
    (reasonMessage, expiredSession) => {
      const targetStationCode = expiredSession?.station_code || session?.station_code;
      const targetCardKey =
        ALL_STATIONS.find((s) => s.code === targetStationCode)?.cardKey || selectedCardKey;
      const targetStation =
        ALL_STATIONS.find((s) => s.code === targetStationCode)?.code || selectedStation;

      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }

      setSession(null);
      setPinInput('');
      setSelectedCardKey(targetCardKey);
      setSelectedStation(targetStation);
      setAuthModalOpen(false);
      toast.error(
        reasonMessage || 'Phiên làm việc của trạm đã hết hạn. Vui lòng nhập lại mã PIN.'
      );
    },
    [session?.station_code, selectedCardKey, selectedStation]
  );

  useEffect(() => {
    if (!session) return;
    const timeoutMs = session.idle_timeout_ms || 15 * 60 * 1000;
    let timer = setTimeout(() => {
      handleLockStation(true, 'Tự động khóa ca do không thao tác để bảo mật dữ liệu');
    }, timeoutMs);

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        handleLockStation(true, 'Tự động khóa ca do không thao tác để bảo mật dữ liệu');
      }, timeoutMs);
    };

    const events = ['touchstart', 'mousedown', 'keydown', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));

    return () => {
      clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [session, handleLockStation]);

  const verifyActiveSession = useCallback(
    async (activeSession) => {
      const current = activeSession || session;
      if (!current?.station_code || !current?.session_token) return;
      try {
        const { data, error } = await supabase.rpc('fn_station_get_tasks', {
          p_station_code: current.station_code,
          p_session_token: current.session_token,
        });

        if (error || !data?.success) {
          throw new Error(data?.error || 'Phiên đã bị thu hồi hoặc hết hạn');
        }
      } catch (err) {
        toast.error(err.message || 'Phiên hết hạn, vui lòng nhập lại mã PIN');
        handleLockStation(false);
      }
    },
    [session, handleLockStation]
  );

  useEffect(() => {
    if (!session) return;
    verifyActiveSession(session);
  }, [session, verifyActiveSession]);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loggingIn) return;
    const cleanActor = actorName.trim();
    if (!cleanActor || cleanActor.length < 3) {
      toast.warning('Vui lòng chọn hoặc nhập đầy đủ Họ tên người trực ca');
      return;
    }
    if (pinInput.trim().length < 4) {
      toast.warning('Vui lòng nhập đủ mã PIN (4–6 chữ số)');
      return;
    }

    setLoggingIn(true);
    try {
      const { data, error } = await supabase.rpc('fn_station_login_pin', {
        p_station_code: selectedStation,
        p_pin: pinInput.trim(),
        p_actor_name: cleanActor,
      });

      if (error) throw error;
      if (!data?.success) {
        toast.error(data?.error || 'Mã PIN không đúng hoặc trạm đang tạm khóa');
        setPinInput('');
        return;
      }

      const isWarehouseAccountant =
        selectedCardKey === 'MGT_DAT_HANG_NVL' || selectedStation === 'KE_TOAN_KHO';
      const isFullSupervisor = selectedStation === 'DOI_SOAT_THUC_AN_THUA';
      const verifiedActorName = (data.actor_name || data.bound_actor_name || cleanActor).trim();

      const resolvedModule = isFullSupervisor
        ? 'LEFTOVER_APPROVAL'
        : isWarehouseAccountant
          ? 'INGREDIENT_ORDER'
          : activeStationMeta.code === 'BAO_COM_TO_TRUONG'
            ? 'TEAM_MEAL_ORDER'
            : activeStationMeta.code === 'DAT_HANG_NVL'
              ? 'INGREDIENT_ORDER'
              : activeStationMeta.code === 'TRAM_NU_HANG'
                ? 'QA_COUNTER'
                : activeStationMeta.code === 'SUAT_AN_MAU'
                  ? 'MEAL_SAMPLE'
                  : activeStationMeta.code === 'BEP_BENH_LY'
                    ? 'KITCHEN_DIET'
                    : activeStationMeta.code === 'TO_GIAO_NHAN'
                      ? 'DELIVERY_HANDOVER'
                      : activeStationMeta.code === 'THU_KHO'
                        ? 'WAREHOUSE_KIOSK'
                        : data.allowed_module;

      const newSession = {
        station_code: selectedStation,
        station_name: activeStationMeta.label,
        drive_folder_name: data.drive_folder_name || activeStationMeta.label,
        allowed_module: resolvedModule,
        is_supervisor: isFullSupervisor,
        // Đăng nhập bằng PIN kiểm soát (Kế toán / TQL) tại trạm bất kỳ: server cho phép mở điều chỉnh / chốt sổ
        is_master: Boolean(data.is_supervisor),
        master_role: data.supervisor_role || '',
        is_warehouse_accountant: isWarehouseAccountant,
        supervisor_role: isFullSupervisor
          ? data.supervisor_role || 'Kế toán / TQL'
          : isWarehouseAccountant
            ? 'Kế toán Kho'
            : '',
        default_sub_tab: isWarehouseAccountant ? 'PURCHASING_SUMMARY' : null,
        session_token: data.session_token,
        expires_at: data.expires_at,
        actor_name: verifiedActorName,
        idle_timeout_ms: activeStationMeta.idleTimeoutMs || 15 * 60 * 1000,
      };

      try {
        localStorage.setItem(`hnm.kiosk.last_actor.${selectedCardKey}`, verifiedActorName);
      } catch {
        // ignore
      }
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newSession));
      setSession(newSession);
      setPinInput('');
      setAuthModalOpen(false);
      toast.success(
        isFullSupervisor
          ? `Mở khóa kiểm soát (${newSession.supervisor_role}): ${verifiedActorName}`
          : `Đã mở khóa: ${data.station_name || activeStationMeta.label} • ${verifiedActorName}`
      );
    } catch (err) {
      toast.error(`Lỗi kết nối: ${err.message}`);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSupervisorSwitchTab = (tab) => {
    if (!session?.is_supervisor) return;
    const updated = {
      ...session,
      station_name: tab.shortLabel,
      drive_folder_name: tab.folder,
      allowed_module: tab.module,
      supervisor_only_mode: true,
      default_sub_tab: tab.module === 'INGREDIENT_ORDER' ? 'PURCHASING_SUMMARY' : null,
      default_stage: tab.module === 'MEAL_SAMPLE' ? 'STAGE_2_3' : null,
      default_view_mode:
        tab.module === 'KITCHEN_DIET'
          ? 'SUPERVISOR_CCP'
          : tab.module === 'DELIVERY_HANDOVER'
            ? 'SUPERVISOR_AUDIT'
            : null,
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setSession(updated);
  };

  const handleWarehouseSwitchTab = (tab) => {
    if (!session) return;
    const updated = {
      ...session,
      allowed_module: tab.module,
      drive_folder_name: tab.folder,
      default_sub_tab: tab.subTab,
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setSession(updated);
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center p-3.5 sm:p-5">
        <div className="max-w-lg w-full mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4">
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center mx-auto mb-2">
              <ShieldCheck className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-lg font-black tracking-tight">HNM KitchenOS • Trạm Di Động</h1>
            <p className="text-xs text-slate-300">
              Chạm chọn đúng trạm làm việc để mở khung xác thực
            </p>
          </div>

          <div className="rounded-2xl bg-gradient-to-b from-amber-500/15 to-slate-900/90 border border-amber-500/40 p-3 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" /> Khối Kế toán &amp; Tổ Quản lý (TQL)
              </span>
              <span className="text-xs font-bold text-amber-200/90">PIN kiểm soát</span>
            </div>

            {MANAGEMENT_STATIONS.map((st) => {
              const Icon = st.icon;
              const active = selectedCardKey === st.cardKey;
              return (
                <button
                  key={st.cardKey}
                  type="button"
                  onClick={() => handleOpenStationModal(st)}
                  className={`w-full text-left p-3.5 rounded-xl border-2 transition flex items-center gap-3 active:scale-[0.99] ${
                    active
                      ? 'bg-amber-500/20 border-amber-400 text-white shadow-md shadow-amber-950/30'
                      : 'bg-slate-900/95 border-slate-700/80 text-slate-100 hover:border-amber-500/60'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl ${st.color} shrink-0`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-black text-xs sm:text-sm leading-snug">{st.label}</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-xs font-black">
                        {st.badge}
                      </span>
                    </div>
                    <div className="text-xs text-slate-200 mt-1 leading-snug">{st.desc}</div>
                  </div>
                  {active && <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300 px-1">
              Khối Tổ bếp &amp; Trạm vận hành trực tiếp
            </div>
            <div className="space-y-2">
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-600 p-2.5 text-white">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm text-white">
                      Tổ trưởng các tổ
                    </div>
                    <div className="mt-0.5 text-xs leading-snug text-slate-300">
                      Một mục chung, chọn nghiệp vụ cần sử dụng
                    </div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {TEAM_LEAD_STATIONS.map((st) => {
                    const Icon = st.icon;
                    const actionLabel =
                      st.code === 'BAO_COM_TO_TRUONG' ? 'Báo cơm tổ trưởng' : 'Đặt hàng NVL';
                    return (
                      <button
                        key={st.cardKey}
                        type="button"
                        onClick={() => handleOpenStationModal(st)}
                        className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-left text-xs font-bold text-slate-100 transition hover:border-emerald-400 active:scale-[0.99]"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-emerald-300" />
                        <span>{actionLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {OTHER_OPERATION_STATIONS.map((st) => {
                const Icon = st.icon;
                const active = selectedCardKey === st.cardKey;
                return (
                  <button
                    key={st.cardKey}
                    type="button"
                    onClick={() => handleOpenStationModal(st)}
                    className={`w-full text-left p-3 rounded-xl border-2 transition flex items-center gap-3 active:scale-[0.99] ${
                      active
                        ? 'bg-blue-600/20 border-blue-400 text-white'
                        : 'bg-slate-950/80 border-slate-800 text-slate-100 hover:border-slate-600'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl ${st.color} shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-xs sm:text-sm leading-snug">{st.label}</div>
                      <div className="text-xs text-slate-300 mt-0.5 leading-snug">{st.desc}</div>
                    </div>
                    {active && <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {authModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full max-w-md bg-slate-900 border-t-2 sm:border-2 border-amber-400/70 rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-2.5 rounded-xl ${activeStationMeta.color} shrink-0`}>
                    <activeStationMeta.icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                      Đang mở khóa phân hệ
                    </div>
                    <h2 className="text-sm sm:text-base font-black text-white leading-snug">
                      {activeStationMeta.label}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  className="max-md:min-h-11 max-md:min-w-11 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                      1. Chọn họ tên người trực *
                    </label>
                    {staffOptions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomActorMode((prev) => !prev);
                          setActorName('');
                        }}
                        className="text-xs font-bold text-amber-300 hover:underline flex items-center gap-1"
                      >
                        <UserPlus className="w-3 h-3" />
                        {customActorMode ? 'Chọn từ danh sách' : 'Người trực thay'}
                      </button>
                    )}
                  </div>

                  {!customActorMode && staffOptions.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {staffOptions.map((fullName) => {
                        const selected = actorName === fullName;
                        return (
                          <button
                            key={fullName}
                            type="button"
                            onClick={() => setActorName(fullName)}
                            className={`max-md:min-h-11 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                              selected
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm'
                                : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            {fullName}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      value={actorName}
                      onChange={(e) => setActorName(e.target.value)}
                      placeholder="Nhập đầy đủ Họ và Tên người trực"
                      className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold outline-none focus:border-amber-400"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-200 uppercase">
                      2. Nhập mã PIN (4–6 số) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setPinVisible((prev) => !prev)}
                      className="text-xs font-bold text-slate-300 hover:text-white inline-flex items-center gap-1"
                    >
                      {pinVisible ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Ẩn số
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Hiện số
                        </>
                      )}
                    </button>
                  </div>

                  <div
                    className="grid grid-cols-6 gap-2 py-1"
                    aria-label="Hiển thị mã PIN đã nhập"
                  >
                    {Array.from({ length: 6 }, (_, idx) => {
                      const ch = pinInput[idx] || '';
                      const isActiveSlot = idx === pinInput.length;
                      return (
                        <div
                          key={idx}
                          className={`h-12 rounded-xl border-2 flex items-center justify-center font-mono text-xl font-black transition ${
                            ch
                              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                              : isActiveSlot
                                ? 'border-amber-400 bg-slate-950 text-slate-500'
                                : 'border-slate-700 bg-slate-950 text-slate-600'
                          }`}
                        >
                          {ch ? (pinVisible ? ch : '•') : ''}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() =>
                          setPinInput((prev) => (prev.length < 6 ? prev + digit : prev))
                        }
                        className="min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white font-mono text-lg font-black transition"
                      >
                        {digit}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPinInput('')}
                      className="min-h-[48px] rounded-xl bg-slate-800/70 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
                    >
                      Xóa hết
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPinInput((prev) => (prev.length < 6 ? prev + '0' : prev))
                      }
                      className="min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-white font-mono text-lg font-black transition"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={() => setPinInput((prev) => prev.slice(0, -1))}
                      aria-label="Xóa 1 số"
                      className="min-h-[48px] rounded-xl bg-slate-800/70 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition"
                    >
                      <Delete className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-0.5">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Tự khóa khi rảnh{' '}
                      {Math.round((activeStationMeta.idleTimeoutMs || 900000) / 60000)} phút
                    </span>
                    <span>Sai quá 5 lần sẽ tạm khóa</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-950/30 disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" />
                  {loggingIn ? 'Đang xác thực mã PIN...' : 'Xác nhận mở khóa làm việc'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  const isWarehouseAccountantRole = Boolean(
    !session.is_supervisor &&
      (session.is_warehouse_accountant || session.station_code === 'KE_TOAN_KHO')
  );
  const isPurchasingRole = Boolean(session.is_supervisor || isWarehouseAccountantRole);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <div className="bg-slate-900 text-white px-3 py-2 sticky top-0 z-50 shadow-md border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="text-xs truncate">
              <span className="font-black text-white">{session.station_name}</span>
              <span className="text-slate-500 mx-1.5">•</span>
              <span className="text-emerald-300 font-bold">{session.actor_name}</span>
              {session.is_supervisor && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-xs font-black">
                  {session.supervisor_role} · KIỂM SOÁT
                </span>
              )}
              {isWarehouseAccountantRole && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-indigo-400 text-slate-950 text-xs font-black">
                  KẾ TOÁN KHO
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleLockStation(true)}
            className="max-md:min-h-11 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-black flex items-center gap-1 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" /> Khóa ca
          </button>
        </div>

        {session.is_supervisor && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {ALL_SWITCHABLE_TABS.map((t) => {
              const active = session.allowed_module === t.module;
              return (
                <button
                  key={t.code}
                  type="button"
                  onClick={() => handleSupervisorSwitchTab(t)}
                  className={`max-md:min-h-11 px-2.5 py-1.5 rounded-lg text-xs font-black whitespace-nowrap transition ${
                    active
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {t.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        {isWarehouseAccountantRole && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {WAREHOUSE_ACCOUNTANT_TABS.map((t) => {
              const active = (session.default_sub_tab || 'PURCHASING_SUMMARY') === t.subTab;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => handleWarehouseSwitchTab(t)}
                  className={`max-md:min-h-11 px-2.5 py-1.5 rounded-lg text-xs font-black whitespace-nowrap transition ${
                    active
                      ? 'bg-indigo-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {t.shortLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-1">
        <Suspense
          fallback={
            <div className="p-8 text-center text-sm text-slate-500">
              Đang tải giao diện nghiệp vụ của trạm...
            </div>
          }
        >
          {session.allowed_module === 'TEAM_MEAL_ORDER' && (
            <TeamMealOrderKiosk
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'INGREDIENT_ORDER' && (
            <IngredientOrderMobileStandalone
              kioskSession={session}
              isSupervisorView={isPurchasingRole}
              onSessionExpired={handleChildSessionExpired}
              onSessionInvalid={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'QA_COUNTER' && (
            <LeftoverMealsMobileStandalone
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'LEFTOVER_APPROVAL' && (
            <LeftoverMealsTracker
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'MEAL_SAMPLE' && (
            <MealSampleMobileStandalone
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'KITCHEN_DIET' && (
            <ClinicalKitchenMobileStandalone
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'DELIVERY_HANDOVER' && (
            <StandaloneWardDeliveryPage
              kioskSession={session}
              isSupervisorView={Boolean(session.is_supervisor)}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
          {session.allowed_module === 'WAREHOUSE_KIOSK' && (
            <WarehouseKioskView
              kioskSession={session}
              onSessionExpired={handleChildSessionExpired}
            />
          )}
        </Suspense>
      </div>
    </div>
  );
}