import { toStockQty } from '../../lib/unitConvert';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ShoppingCart,
  Calendar,
  Clock,
  UserCheck,
  Plus,
  Trash2,
  FileSpreadsheet,
  Cloud,
  CloudOff,
  Search,
  Layers,
  Building2,
  PackageCheck,
  Send,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Calculator,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  Bell,
  Truck,
  Package,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { createKioskDb } from '../../lib/kioskDb';
import { sendTelegramMessage } from '../../lib/telegramNotifier.mjs';

const DEPARTMENT_OPTIONS = [
  { code: 'BEP_TO', label: 'Bếp To (Bếp chính)', defaultTime: '05:30' },
  { code: 'BEP_PHU', label: 'Bếp Phụ', defaultTime: '05:30' },
  { code: 'TO_PHO_T2', label: 'Tổ Phở - Tầng 2', defaultTime: '05:00' },
  { code: 'TO_BUN_T2', label: 'Tổ Bún Chả - Tầng 2', defaultTime: '05:30' },
  { code: 'TO_CHAO', label: 'Tổ Cháo (Bệnh lý / Chính)', defaultTime: '05:00' },
  { code: 'TO_CHAO_T2', label: 'Tổ Cháo - Tầng 2', defaultTime: '05:00' },
  { code: 'TO_CHAY_T4', label: 'Phở / Cháo Chay - Tầng 4', defaultTime: '05:30' },
  { code: 'TO_NUOC_T2', label: 'Tổ Nước - Tầng 2', defaultTime: '06:00' },
];

const MEAL_SESSION_OPTIONS = [
  { code: 'ALL_DAY', label: 'Cả ngày (Sáng + Trưa + Tối)' },
  { code: 'MORNING', label: 'Ca Sáng' },
  { code: 'LUNCH', label: 'Ca Trưa' },
  { code: 'DINNER', label: 'Ca Tối' },
  { code: 'MORNING_LUNCH', label: 'Sáng + Trưa' },
];

const UNIT_OPTIONS = ['kg', 'gói', 'lít', 'chai', 'quả', 'thùng', 'hộp', 'túi', 'mớ', 'con'];

const STATUS_BADGE_MAP = {
  SUBMITTED: {
    label: 'Đã gửi • Chờ kho phân bổ',
    cls: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  ALLOCATED: {
    label: 'Kho đã chốt phân bổ',
    cls: 'bg-sky-100 text-sky-900 border-sky-300',
  },
  ISSUED: {
    label: 'Kho đã xuất hàng • Chờ tổ nhận',
    cls: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  },
  RECEIVED_BY_DEPT: {
    label: 'Tổ đã xác nhận nhận đủ',
    cls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

const ITEM_NAME_ALIASES = {
  'thịt nạc vai': 'thịt lợn nạc vai',
  'thịt nạc vai tươi': 'thịt lợn nạc vai',
  'thịt lợn ba chỉ': 'thịt ba chỉ',
  'thịt xay loại i': 'thịt lợn xay',
  'thịt xay hưng thành / ba chỉ': 'thịt ba chỉ',
  'thịt gà': 'gà',
  'gà nguyên con': 'gà nguyên con đông lạnh',
  'đùi gà chẻ': 'đùi gà',
  'cá ba sa đl nguyên con làm sạch': 'cá ba sa nguyên con đông lạnh',
  'cua đồng xay': 'cua đồng xay đông lạnh',
  'đỗ quả (đậu cove)': 'đỗ cove',
  'khoai tây không sơ chế': 'khoai tây không sc',
  'lá lốt': 'lá lốt lá',
  'tỏi bóc': 'tỏi ta',
  'tỏi': 'tỏi ta',
  'phở tươi': 'bánh phở',
  'phở tươi (chay)': 'bánh phở',
  'xương ống lợn': 'heo xương ống',
  'mùi ta': 'hạt mùi',
  'rau mùi ta': 'hạt mùi',
  'đường': 'đường kính trắng',
  'đường phèn': 'đường phèn xuất khẩu hạt kim cương lam sơn',
  'muối': 'muối hạt sạch cao cấp',
  'muối hạt': 'muối hạt sạch cao cấp',
  'nước chấm nam ngư đệ nhị': 'nước chấm nam ngư đệ nhị',
  'nước mắm': 'nước mắm cốt cá cơm phan thiết',
  'nấm': 'nấm hương',
  'chả quế chay': 'chả quế lợn',
  'sữa đặc có đường': 'creamer đặc có đường - ngôi sao phương nam 1284g (xanh lá) ( 12 hộp/ thùng)',
  'cam tươi vắt nước': 'cam',
  'chanh tươi': 'chanh quả',
};

const PRESET_ITEMS_BY_DEPT = {
  BEP_TO: [
    { material_code: '', material_name: 'Thịt lợn ba chỉ', unit: 'kg', default_supplier: 'NCC Thịt tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt nạc vai tươi', unit: 'kg', default_supplier: 'NCC Thịt tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt nạc vai đông lạnh', unit: 'kg', default_supplier: 'NCC Đông lạnh', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt lợn có xương ĐL (Sườn)', unit: 'kg', default_supplier: 'NCC Đông lạnh', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đùi gà chẻ', unit: 'kg', default_supplier: 'NCC Gia cầm', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cá ba sa ĐL nguyên con làm sạch', unit: 'kg', default_supplier: 'NCC Thủy hải sản', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cua đồng xay', unit: 'kg', default_supplier: 'NCC Thủy hải sản', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đậu phụ', unit: 'kg', default_supplier: 'NCC Đậu phụ', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Gạo Đài Thơm', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hạt lạc nhân', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Củ cải', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cà tím', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cà chua', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Bắp cải', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cải chíp', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Rau mồng tơi', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đỗ quả (Đậu cove)', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Khoai tây không sơ chế', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cà rốt', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
  ],
  BEP_PHU: [
    { material_code: '', material_name: 'Lá lốt', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Tía tô', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Chuối', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Trứng gà/vịt', unit: 'kg', default_supplier: 'NCC Trứng', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Sả củ', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Ớt kim', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Lá mắc mật', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành lá', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành khô', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Tỏi bóc', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Riềng xay', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đậu phụ', unit: 'kg', default_supplier: 'NCC Đậu phụ', qtyPerPortion: 0 },
  ],
  TO_PHO_T2: [
    { material_code: '', material_name: 'Phở tươi', unit: 'kg', default_supplier: 'NCC Bún Phở', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Bún tươi', unit: 'kg', default_supplier: 'NCC Bún Phở', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Xương ống bò', unit: 'kg', default_supplier: 'NCC Thịt bò', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Xương ống lợn', unit: 'kg', default_supplier: 'NCC Thịt tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt bò mông', unit: 'kg', default_supplier: 'NCC Thịt bò', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Gà nguyên con', unit: 'kg', default_supplier: 'NCC Gia cầm', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt nạc vai', unit: 'kg', default_supplier: 'NCC Thịt tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành lá', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Mùi ta', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành tây', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Chanh quả', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Tỏi ta', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Ớt kim', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Gừng củ', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hạt nêm', unit: 'kg', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Mì chính', unit: 'kg', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đường phèn', unit: 'kg', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Muối hạt', unit: 'kg', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Nước chấm Nam Ngư Đệ Nhị', unit: 'chai', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Dấm trắng Tràng An', unit: 'chai', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
  ],
  TO_BUN_T2: [
    { material_code: '', material_name: 'Bún tươi', unit: 'kg', default_supplier: 'NCC Bún Phở', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt xay loại I', unit: 'kg', default_supplier: 'NCC Thịt tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt xay hưng thành / ba chỉ', unit: 'kg', default_supplier: 'NCC Thịt tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành khô', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Rau sống ăn kèm bún chả', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đu đủ xanh / Cà rốt làm dưa góp', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
  ],
  TO_CHAO: [
    { material_code: '', material_name: 'Gạo Bắc Hương', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Gạo Khang Dân', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt nạc vai', unit: 'kg', default_supplier: 'NCC Thịt tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt bò', unit: 'kg', default_supplier: 'NCC Thịt bò', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt gà', unit: 'kg', default_supplier: 'NCC Gia cầm', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Bí đỏ', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Rau ngót', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hạt sen', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Nấm hương', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đỗ xanh', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Nước mắm', unit: 'lít', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đường', unit: 'kg', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Muối', unit: 'gói', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
  ],
  TO_CHAO_T2: [
    { material_code: '', material_name: 'Gạo Bắc Hương', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Gạo Khang Dân', unit: 'kg', default_supplier: 'NCC Gạo & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt nạc vai', unit: 'kg', default_supplier: 'NCC Thịt tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt bò', unit: 'kg', default_supplier: 'NCC Thịt bò', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Thịt gà', unit: 'kg', default_supplier: 'NCC Gia cầm', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Bí đỏ', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Rau ngót', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành lá / Tía tô', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
  ],
  TO_CHAY_T4: [
    { material_code: '', material_name: 'Phở tươi (chay)', unit: 'kg', default_supplier: 'NCC Bún Phở', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Củ đậu', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành tây', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Tỏi', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành lá', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Rau mùi ta', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Mùi tàu', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Chanh quả', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Hành khô', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Chả quế chay', unit: 'kg', default_supplier: 'NCC Đồ chay', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Nấm sò', unit: 'kg', default_supplier: 'NCC Rau củ quả', qtyPerPortion: 0 },
  ],
  TO_NUOC_T2: [
    { material_code: '', material_name: 'Trà mạn / Trà nhài', unit: 'kg', default_supplier: 'NCC Đồ uống & Pha chế', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cà phê hạt / bột pha máy', unit: 'kg', default_supplier: 'NCC Đồ uống & Pha chế', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Sữa đặc có đường', unit: 'hộp', default_supplier: 'NCC Đồ uống & Pha chế', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Sữa tươi không đường', unit: 'hộp', default_supplier: 'NCC Đồ uống & Pha chế', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đường cát trắng', unit: 'kg', default_supplier: 'NCC Gia vị & Đồ khô', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cam tươi vắt nước', unit: 'kg', default_supplier: 'NCC Hoa quả tươi', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Chanh tươi', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Sả cây / Gừng tươi', unit: 'kg', default_supplier: 'NCC Rau gia vị', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Đá viên tinh khiết', unit: 'túi', default_supplier: 'NCC Nước đá', qtyPerPortion: 0 },
    { material_code: '', material_name: 'Cốc nhựa mang đi + Nắp + Ống hút', unit: 'túi', default_supplier: 'NCC Bao bì', qtyPerPortion: 0 },
  ],
};

const tomorrowIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

const roundQty = (val) => Math.round((Number(val) || 0) * 100) / 100;

const normalizeName = (name) => String(name || '').trim().toLowerCase();

const normalizeItemKey = (name, unit = '') =>
  `${normalizeName(name)}__${String(unit || '').trim().toLowerCase()}`;

const getEffectiveStatus = (req) =>
  String(req?.fulfillment_status || req?.status || 'SUBMITTED')
    .trim()
    .toUpperCase();

const isKioskSessionError = (errOrMsg) => {
  const raw =
    typeof errOrMsg === 'string'
      ? errOrMsg
      : [
          errOrMsg?.message,
          errOrMsg?.details,
          errOrMsg?.error_description,
          errOrMsg?.code,
        ]
          .filter(Boolean)
          .join(' ');
  const txt = String(raw || '').toLowerCase();
  return (
    txt.includes('phiên làm việc hết hạn') ||
    txt.includes('phiên làm việc đã hết hạn') ||
    txt.includes('hết hạn phiên') ||
    txt.includes('session expired') ||
    txt.includes('invalid session') ||
    txt.includes('session_token') ||
    txt.includes('không hợp lệ') ||
    txt.includes('nhập lại mã pin') ||
    txt.includes('jwt expired') ||
    txt.includes('pgrst301') ||
    txt.includes('pgrst302')
  );
};

const isSessionExpiredByTimestamp = (sessionObj) => {
  const expRaw = sessionObj?.expires_at || sessionObj?.expiresAt;
  if (!expRaw) return false;
  const expMs = typeof expRaw === 'number' ? expRaw : Date.parse(String(expRaw));
  if (!Number.isFinite(expMs)) return false;
  return Date.now() >= expMs;
};

const resolveCatalogMeta = (catalogMap, rawName) => {
  const exactKey = normalizeName(rawName);
  if (!exactKey) return null;
  if (catalogMap.has(exactKey)) return catalogMap.get(exactKey);
  const aliasedKey = ITEM_NAME_ALIASES[exactKey];
  if (aliasedKey && catalogMap.has(aliasedKey)) return catalogMap.get(aliasedKey);
  return null;
};

const sanitizeSheetName = (name) =>
  String(name || 'Sheet')
    .replace(/[\\/?*[\]:]/g, ' ')
    .trim()
    .slice(0, 31) || 'Sheet';

const extractCatalogMeta = (row) => {
  const nameKey = normalizeName(row.item_name);
  const codeVal = String(row.ingredient_id || '').trim();
  const supVal = String(row.supplier_name || '').trim();
  const stockQty = Number(row.stock_quantity) > 0 ? roundQty(Number(row.stock_quantity)) : 0;
  const minStockQty = Number(row.min_stock_level) > 0 ? roundQty(Number(row.min_stock_level)) : 0;
  const unitPrice = Number(row.standard_price) > 0 ? Number(row.standard_price) : 0;

  return {
    nameKey,
    unit: row.unit,
    code: codeVal,
    supplier: supVal,
    stockQty,
    minStockQty,
    unitPrice,
    isActive: row.is_active !== false,
  };
};

const enrichItemsWithCatalog = (items, liveCatalogMap, fallbackSupplier = 'Chưa phân NCC') =>
  (items || []).map((it, idx) => {
    const matched = resolveCatalogMeta(liveCatalogMap, it.material_name);
    const resolvedCode =
      matched?.code ||
      String(it.material_code || '').trim() ||
      `NVL-${String(idx + 1).padStart(3, '0')}`;
    const fallbackStock = Number(it.stock_qty);
    const stockVal = matched
      ? toStockQty(matched.stockQty, matched.unit, it.unit)
      : Number.isFinite(fallbackStock)
        ? fallbackStock
        : 0;

    return {
      ...it,
      material_code: resolvedCode,
      stock_qty: stockVal,
      unit_price: matched?.unitPrice
        ? toStockQty(matched.unitPrice, it.unit, matched.unit)
        : it.unit_price || '',
      supplier_name: matched?.supplier || it.supplier_name || fallbackSupplier,
    };
  });

const buildRequisitionWorkbook = (requisitions, usageDate) => {
  const wb = XLSX.utils.book_new();
  const formattedDate = String(usageDate || '').split('-').reverse().join('/');

  const aggregatedMap = new Map();
  const autoCodeByItemKey = new Map();
  requisitions.forEach((req) => {
    const items = Array.isArray(req.items) ? req.items : [];
    items.forEach((it) => {
      const itemNormKey = normalizeItemKey(it.material_name, it.unit);
      if (!autoCodeByItemKey.has(itemNormKey)) {
        const cleanExistingCode = String(it.material_code || '').trim();
        autoCodeByItemKey.set(
          itemNormKey,
          cleanExistingCode || `NVL-${String(autoCodeByItemKey.size + 1).padStart(3, '0')}`
        );
      }
      const resolvedCode = autoCodeByItemKey.get(itemNormKey);

      const existing = aggregatedMap.get(itemNormKey);
      const reqQty = Number(it.requested_qty) || 0;
      const stockQty = Number(it.stock_qty) || 0;
      const appQty =
        it.approved_qty !== undefined && it.approved_qty !== null && it.approved_qty !== ''
          ? Number(it.approved_qty)
          : reqQty;

      if (existing) {
        existing.requested_qty = roundQty(existing.requested_qty + reqQty);
        existing.stock_qty = Math.max(existing.stock_qty, roundQty(stockQty));
        existing.approved_qty = roundQty(existing.approved_qty + appQty);
        if (!existing.unit_price && Number(it.unit_price) > 0) {
          existing.unit_price = Number(it.unit_price);
        }
        if (!existing.depts.includes(req.dept_name)) {
          existing.depts.push(req.dept_name);
        }
        if (it.note) {
          existing.notes.push(`${req.dept_name}: ${it.note}`);
        }
      } else {
        aggregatedMap.set(itemNormKey, {
          material_code: resolvedCode,
          material_name: it.material_name || '',
          unit: it.unit || 'kg',
          requested_qty: roundQty(reqQty),
          stock_qty: roundQty(stockQty),
          approved_qty: roundQty(appQty),
          unit_price: Number(it.unit_price) || '',
          supplier_name: it.supplier_name || 'Chưa phân NCC',
          depts: [req.dept_name],
          notes: it.note ? [`${req.dept_name}: ${it.note}`] : [],
        });
      }
    });
  });

  const summaryRows = Array.from(aggregatedMap.values()).map((row, idx) => ({
    STT: idx + 1,
    'MÃ NVL (1-KT Kho)': row.material_code,
    'TÊN NGUYÊN VẬT LIỆU': row.material_name,
    ĐVT: row.unit,
    'SL BẾP CẦN DÙNG (2-BP Bếp)': row.requested_qty,
    'TỒN KHO HIỆN TẠI (3-BP Kho)': row.stock_qty,
    'SỐ LƯỢNG ĐỀ NGHỊ NHẬP MUA (4-Thu mua)': row.approved_qty,
    'ĐƠN GIÁ DỰ KIẾN (5-Thu mua)': row.unit_price,
    'NHÀ CUNG CẤP (6-Thu mua)': row.supplier_name,
    'CÁC TỔ ĐẶT HÀNG': row.depts.join(', '),
    'GHI CHÚ': row.notes.join(' | '),
  }));

  const wsSummary = XLSX.utils.json_to_sheet(
    summaryRows.length
      ? summaryRows
      : [{ 'THÔNG BÁO': `Chưa có dữ liệu đặt hàng ngày ${formattedDate}` }]
  );
  wsSummary['!cols'] = [
    { wch: 6 },
    { wch: 16 },
    { wch: 32 },
    { wch: 8 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 18 },
    { wch: 24 },
    { wch: 32 },
    { wch: 28 },
  ];

  const detailRows = [];
  requisitions.forEach((req) => {
    const items = Array.isArray(req.items) ? req.items : [];
    const shiftSummaryText = Array.isArray(req.menu_summary)
      ? req.menu_summary
          .filter((m) => Number(m.portions) > 0)
          .map((m) => `${m.session}: ${m.portions}`)
          .join(' | ')
      : '';
    items.forEach((it, idx) => {
      detailRows.push({
        'Tổ / Bộ phận': req.dept_name || '',
        'Tên người đặt': req.requester_name || '',
        'Ngày sử dụng': formattedDate,
        'Giờ giao': req.delivery_time || '',
        'Số suất dự kiến': shiftSummaryText,
        'Số phiếu': req.requisition_code || '',
        STT: idx + 1,
        'MÃ NVL (1-KT Kho)':
          String(it.material_code || '').trim() ||
          autoCodeByItemKey.get(normalizeItemKey(it.material_name, it.unit)) ||
          '',
        'TÊN NGUYÊN VẬT LIỆU': it.material_name || '',
        ĐVT: it.unit || '',
        'SL BẾP CẦN DÙNG (2-BP Bếp)': Number(it.requested_qty) || 0,
        'TỒN KHO (3-BP Kho)': Number(it.stock_qty) || 0,
        'SL ĐỀ NGHỊ NHẬP (4-Thu mua)':
          it.approved_qty !== undefined && it.approved_qty !== ''
            ? Number(it.approved_qty)
            : Number(it.requested_qty) || 0,
        'NHÀ CUNG CẤP': it.supplier_name || '',
        'Ghi chú món': it.note || '',
      });
    });
  });

  const wsDetail = XLSX.utils.json_to_sheet(
    detailRows.length ? detailRows : [{ 'THÔNG BÁO': 'Chưa có phiếu chi tiết' }]
  );
  wsDetail['!cols'] = [
    { wch: 24 },
    { wch: 20 },
    { wch: 13 },
    { wch: 10 },
    { wch: 22 },
    { wch: 16 },
    { wch: 6 },
    { wch: 16 },
    { wch: 30 },
    { wch: 8 },
    { wch: 18 },
    { wch: 16 },
    { wch: 20 },
    { wch: 22 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDetail, 'BanGoc_CacTo');
  XLSX.utils.book_append_sheet(wb, wsSummary, 'TongHop_CongGop');

  const bySupplier = new Map();
  Array.from(aggregatedMap.values()).forEach((row) => {
    const sup = row.supplier_name || 'Chưa phân NCC';
    if (!bySupplier.has(sup)) bySupplier.set(sup, []);
    bySupplier.get(sup).push(row);
  });

  bySupplier.forEach((supItems, supName) => {
    const supRows = supItems.map((r, i) => ({
      STT: i + 1,
      'Ngày giao hàng': formattedDate,
      'Mã NVL': r.material_code,
      'Tên thực phẩm / Nguyên vật liệu': r.material_name,
      ĐVT: r.unit,
      'Số lượng đặt hàng': r.approved_qty,
      'Ghi chú giao nhận': r.notes.join(' | '),
    }));
    const wsSup = XLSX.utils.json_to_sheet(supRows);
    wsSup['!cols'] = [
      { wch: 6 },
      { wch: 15 },
      { wch: 15 },
      { wch: 34 },
      { wch: 10 },
      { wch: 18 },
      { wch: 30 },
    ];
    XLSX.utils.book_append_sheet(wb, wsSup, sanitizeSheetName(`NCC_${supName}`));
  });

  return wb;
};

const syncExcelWorkbookToTwoDrives = async ({
  wb,
  fileName,
  usageDate,
  reporterName,
  driveFolderName,
  kioskSession,
}) => {
  try {
    const base64Body = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
    const dataUrl = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64Body}`;

    const { data, error } = await supabase.functions.invoke('upload-drive-evidence', {
      body: {
        fileName,
        station_code: kioskSession?.station_code || null,
        session_token: kioskSession?.session_token || null,
        driveFolderName: driveFolderName || 'Đặt hàng Nguyên vật liệu các tổ',
        reportDate: usageDate,
        submitTime: new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        streamType: 'INGREDIENT_ORDER',
        streamLabel: 'Phiếu Đặt Hàng NVL (Mẫu 01-YCMH)',
        mealSessionLabel: 'Đặt hàng nguyên vật liệu',
        categoryLabel: 'Tổng hợp phiếu đặt hàng các tổ',
        dishNote: `Phiếu yêu cầu nhập mua ngày ${usageDate}`,
        reportedBy: reporterName,
        recipientLabel: 'Bộ phận Thu mua + Kho + Nhà cung cấp',
        driveTargets: ['PERSONAL', 'COMPANY'],
        base64Data: dataUrl,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });

    if (error || !data?.ok) {
      console.error('[IngredientOrder DriveSync] Lỗi:', error || data);
      const errReason =
        error?.message ||
        data?.error ||
        (data?.success === false ? data?.error : '') ||
        '';
      return {
        syncedPersonal: false,
        syncedCompany: false,
        sessionExpired: isKioskSessionError(errReason || error),
        errorMessage: errReason,
      };
    }
    return {
      syncedPersonal: Boolean(data?.targets?.personal ?? data?.ok),
      syncedCompany: Boolean(data?.targets?.company),
      sessionExpired: false,
      errorMessage: '',
    };
  } catch (err) {
    console.error('[IngredientOrder DriveSync] Exception:', err);
    return {
      syncedPersonal: false,
      syncedCompany: false,
      sessionExpired: isKioskSessionError(err),
      errorMessage: err?.message || 'Lỗi đồng bộ Google Drive',
    };
  }
};

export default function IngredientOrderMobileStandalone({
  kioskSession,
  isSupervisorView = false,
  onSessionExpired,
  onSessionInvalid,
}) {
  const sessionExpiredCallback = onSessionExpired || onSessionInvalid || null;
  const sessionExpiredFiredRef = useRef(false);
  const db = useMemo(
    () => createKioskDb(kioskSession),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kioskSession?.station_code, kioskSession?.session_token]
  );
  // Mã chống trùng phiếu: giữ nguyên khi bấm gửi lại do mạng lỗi, chỉ đổi sau khi gửi thành công
  const submitRequestIdRef = useRef(crypto.randomUUID());

  const triggerSessionExpired = useCallback(
    (reasonMessage) => {
      const msg =
        String(reasonMessage || '').trim() ||
        'Phiên làm việc trạm đã hết hạn hoặc không hợp lệ. Vui lòng nhập lại mã PIN.';
      if (typeof sessionExpiredCallback === 'function') {
        if (sessionExpiredFiredRef.current) return true;
        sessionExpiredFiredRef.current = true;
        sessionExpiredCallback(msg, kioskSession || null);
        return true;
      }
      return false;
    },
    [sessionExpiredCallback, kioskSession]
  );

  useEffect(() => {
    sessionExpiredFiredRef.current = false;
  }, [kioskSession?.session_token, kioskSession?.station_code]);

  useEffect(() => {
    if (!kioskSession) return;
    if (isSessionExpiredByTimestamp(kioskSession)) {
      triggerSessionExpired(
        'Phiên làm việc trạm đã hết thời gian hiệu lực. Vui lòng nhập lại mã PIN.'
      );
      return;
    }
    const expRaw = kioskSession?.expires_at || kioskSession?.expiresAt;
    if (!expRaw) return;
    const expMs = typeof expRaw === 'number' ? expRaw : Date.parse(String(expRaw));
    if (!Number.isFinite(expMs)) return;
    const remainingMs = expMs - Date.now();
    if (remainingMs <= 0) {
      triggerSessionExpired(
        'Phiên làm việc trạm đã hết thời gian hiệu lực. Vui lòng nhập lại mã PIN.'
      );
      return;
    }
    const timer = setTimeout(() => {
      triggerSessionExpired(
        'Phiên làm việc trạm đã hết thời gian hiệu lực. Vui lòng nhập lại mã PIN.'
      );
    }, remainingMs);
    return () => clearTimeout(timer);
  }, [kioskSession, triggerSessionExpired]);

  const isPurchasingView = Boolean(
    isSupervisorView ||
      kioskSession?.is_supervisor ||
      kioskSession?.station_code === 'KE_TOAN_KHO' ||
      kioskSession?.default_sub_tab === 'PURCHASING_SUMMARY'
  );

  const initialActorName = kioskSession?.actor_name || '';
  const [activeTab, setActiveTab] = useState(
    () => kioskSession?.default_sub_tab || (isPurchasingView ? 'PURCHASING_SUMMARY' : 'ORDER_FORM')
  );
  const [usageDate, setUsageDate] = useState(() => tomorrowIso());
  const [deptCode, setDeptCode] = useState('BEP_PHU');
  const [deliveryTime, setDeliveryTime] = useState('05:30');
  const [mealSession, setMealSession] = useState('ALL_DAY');
  const [requesterName, setRequesterName] = useState(
    () => initialActorName || `Tổ trưởng ${DEPARTMENT_OPTIONS[1].label}`
  );
  const autoRequesterRef = useRef(!initialActorName);

  const [shiftCounts, setShiftCounts] = useState({ sang: '', trua: '', toi: '' });
  const [generalNotes, setGeneralNotes] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  const [showMenuSection, setShowMenuSection] = useState(false);
  const [menuRows, setMenuRows] = useState([{ session: 'Sáng', dish_name: '', portions: '' }]);

  const [catalogMap, setCatalogMap] = useState(() => new Map());

  const [presetQuantities, setPresetQuantities] = useState({});
  const [manualOverrides, setManualOverrides] = useState({});
  const [presetNotes, setPresetNotes] = useState({});

  const [customItems, setCustomItems] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [refreshingReqId, setRefreshingReqId] = useState(null);
  const [confirmingReceiptId, setConfirmingReceiptId] = useState(null);
  const [requisitions, setRequisitions] = useState([]);
  const [stockIssuesByReqId, setStockIssuesByReqId] = useState(() => new Map());
  const [deptHistoryRequisitions, setDeptHistoryRequisitions] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [syncingDriveAll, setSyncingDriveAll] = useState(false);

  useEffect(() => {
    if (kioskSession?.default_sub_tab) {
      setActiveTab(kioskSession.default_sub_tab);
    } else if (isPurchasingView) {
      setActiveTab('PURCHASING_SUMMARY');
    } else {
      setActiveTab('ORDER_FORM');
    }
  }, [isPurchasingView, kioskSession?.default_sub_tab]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data, error } = await db
          .from('hnm_ingredients')
          .select(
            'ingredient_id, item_name, unit, stock_quantity, min_stock_level, standard_price, supplier_name, is_active'
          )
          .neq('is_active', false);
        if (!active) return;
        if (error) {
          if (isKioskSessionError(error) && triggerSessionExpired(error.message)) {
            return;
          }
          return;
        }
        const nextMap = new Map();
        (data || []).forEach((row) => {
          const meta = extractCatalogMeta(row);
          if (meta.nameKey && meta.isActive) {
            nextMap.set(meta.nameKey, meta);
          }
        });
        setCatalogMap(nextMap);
      } catch (err) {
        if (active && isKioskSessionError(err)) {
          triggerSessionExpired(err?.message);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [triggerSessionExpired, db]);

  const currentDept = useMemo(
    () => DEPARTMENT_OPTIONS.find((d) => d.code === deptCode) || DEPARTMENT_OPTIONS[0],
    [deptCode]
  );

  const presetList = useMemo(() => {
    const baseList = PRESET_ITEMS_BY_DEPT[deptCode] || [];
    return baseList.map((item) => {
      const dbMeta = resolveCatalogMeta(catalogMap, item.material_name);
      return {
        ...item,
        material_code: dbMeta?.code || item.material_code || '',
        default_supplier: dbMeta?.supplier || item.default_supplier || '',
        stock_qty: dbMeta ? toStockQty(dbMeta.stockQty, dbMeta.unit, item.unit) : 0,
        min_stock_qty: dbMeta ? toStockQty(dbMeta.minStockQty, dbMeta.unit, item.unit) : 0,
        unit_price: dbMeta ? toStockQty(dbMeta.unitPrice, item.unit, dbMeta.unit) : 0,
      };
    });
  }, [deptCode, catalogMap]);

  const totalShiftPortions = useMemo(
    () =>
      (Number(shiftCounts.sang) || 0) +
      (Number(shiftCounts.trua) || 0) +
      (Number(shiftCounts.toi) || 0),
    [shiftCounts]
  );

  const fetchRequisitions = useCallback(async () => {
    setLoadingList(true);
    try {
      const { data, error } = await db
        .from('hnm_ingredient_requisitions')
        .select('*')
        .eq('usage_date', usageDate)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const rows = data || [];
      setRequisitions(rows);

      // Tải danh sách phiếu xuất kho hnm_stock_issues liên kết với các phiếu đặt hàng trong ngày
      const reqIds = rows.map((r) => r.id).filter(Boolean);
      const linkedIssueIds = rows
        .flatMap((r) => (Array.isArray(r.issue_ids) ? r.issue_ids : []))
        .filter(Boolean);

      if (reqIds.length > 0 || linkedIssueIds.length > 0) {
        const filters = [];
        if (reqIds.length > 0) {
          filters.push(`requisition_id.in.(${reqIds.join(',')})`);
        }
        if (linkedIssueIds.length > 0) {
          filters.push(`id.in.(${linkedIssueIds.join(',')})`);
        }

        const { data: issueRows, error: issueErr } = await db
          .from('hnm_stock_issues')
          .select('id, export_code, export_date, requisition_id, dept_code, confirmed_by_dept, confirmed_at, notes')
          .or(filters.join(','));

        if (!issueErr && Array.isArray(issueRows)) {
          const mapByReq = new Map();
          rows.forEach((r) => {
            const matched = issueRows.filter(
              (iss) =>
                iss.requisition_id === r.id ||
                (Array.isArray(r.issue_ids) && r.issue_ids.includes(iss.id))
            );
            if (matched.length > 0) {
              mapByReq.set(r.id, matched);
            }
          });
          setStockIssuesByReqId(mapByReq);
        } else {
          setStockIssuesByReqId(new Map());
        }
      } else {
        setStockIssuesByReqId(new Map());
      }
    } catch (err) {
      if (isKioskSessionError(err) && triggerSessionExpired(err?.message)) {
        return;
      }
      toast.error('Lỗi tải danh sách phiếu đặt hàng: ' + (err?.message || 'Không xác định'));
    } finally {
      setLoadingList(false);
    }
  }, [usageDate, triggerSessionExpired, db]);

  useEffect(() => {
    fetchRequisitions();
  }, [fetchRequisitions]);

  // Realtime đồng bộ ngay khi Kế toán Kho chốt phân bổ hoặc phát hành phiếu xuất kho
  useEffect(() => {
    const channel = supabase
      .channel(`kiosk_req_realtime_${usageDate}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'hnm_ingredient_requisitions',
          filter: `usage_date=eq.${usageDate}`,
        },
        (payload) => {
          fetchRequisitions();
          const nextRow = payload?.new;
          const nextStatus = getEffectiveStatus(nextRow);
          if (
            payload?.eventType === 'UPDATE' &&
            nextRow?.dept_code === deptCode &&
            (nextStatus === 'ALLOCATED' || nextStatus === 'ISSUED')
          ) {
            toast.info(
              nextStatus === 'ISSUED'
                ? `Kho đã xuất hàng cho ${nextRow.dept_name} (${nextRow.requisition_code}). Vui lòng kiểm nhận!`
                : `Kế toán Kho đã chốt phân bổ cho ${nextRow.dept_name} (${nextRow.requisition_code}).`
            );
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'hnm_stock_issues',
        },
        () => {
          fetchRequisitions();
        }
      )
      .subscribe();

    // Trạm Kiosk (anon) không nhận được realtime sau khi khóa RLS → tải lại định kỳ
    const pollTimer = db.isKiosk ? window.setInterval(() => fetchRequisitions(), 30000) : null;

    return () => {
      if (pollTimer) window.clearInterval(pollTimer);
      supabase.removeChannel(channel);
    };
  }, [usageDate, deptCode, fetchRequisitions, db]);

  const fetchDeptHistory = useCallback(async () => {
    try {
      const { data, error } = await db
        .from('hnm_ingredient_requisitions')
        .select('id, usage_date, created_at, menu_summary, items')
        .eq('dept_code', deptCode)
        .order('created_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      setDeptHistoryRequisitions(data || []);
    } catch (err) {
      if (isKioskSessionError(err) && triggerSessionExpired(err?.message)) {
        return;
      }
      setDeptHistoryRequisitions([]);
    }
  }, [deptCode, triggerSessionExpired, db]);

  useEffect(() => {
    fetchDeptHistory();
  }, [fetchDeptHistory]);

  const deptRequisitionsForDate = useMemo(
    () => requisitions.filter((r) => r.dept_code === deptCode),
    [requisitions, deptCode]
  );

  const pendingDeptReceiptCount = useMemo(
    () =>
      deptRequisitionsForDate.filter((r) =>
        ['ALLOCATED', 'ISSUED'].includes(getEffectiveStatus(r))
      ).length,
    [deptRequisitionsForDate]
  );

  const latestDeptOrderMap = useMemo(() => {
    const map = new Map();
    const latestReq = deptHistoryRequisitions[0];
    const items = Array.isArray(latestReq?.items) ? latestReq.items : [];
    items.forEach((it) => {
      const key = normalizeItemKey(it.material_name, it.unit);
      const qty = roundQty(Number(it.requested_qty) || 0);
      if (key && qty > 0 && !map.has(key)) {
        map.set(key, qty);
      }
    });
    return map;
  }, [deptHistoryRequisitions]);

  const estimatedInfoByIdx = useMemo(() => {
    const info = {};
    presetList.forEach((item, idx) => {
      const key = normalizeItemKey(item.material_name, item.unit);
      const historyQty = latestDeptOrderMap.get(key) || 0;

      if (historyQty > 0) {
        info[idx] = {
          qty: historyQty,
          source: 'LAST_DEPT_ORDER',
          sourceLabel: 'Lần đặt gần nhất của tổ',
        };
      } else {
        info[idx] = {
          qty: 0,
          source: 'NONE',
          sourceLabel: '',
        };
      }
    });
    return info;
  }, [presetList, latestDeptOrderMap]);

  const manualOverrideCount = useMemo(
    () => Object.values(manualOverrides).filter(Boolean).length,
    [manualOverrides]
  );

  const handlePresetQtyChange = (idx, value) => {
    setPresetQuantities((prev) => ({
      ...prev,
      [idx]: value,
    }));
    setManualOverrides((prev) => ({
      ...prev,
      [idx]: true,
    }));
  };

  const handleResetLineOverride = (idx) => {
    setManualOverrides((prev) => ({
      ...prev,
      [idx]: false,
    }));
    const estQty = estimatedInfoByIdx[idx]?.qty || 0;
    setPresetQuantities((prev) => ({
      ...prev,
      [idx]: estQty > 0 ? String(estQty) : '',
    }));
  };

  const handleApplyAllEstimates = () => {
    const hasAnyEstimate = Object.values(estimatedInfoByIdx).some((e) => Number(e?.qty) > 0);
    if (!hasAnyEstimate) {
      toast.info(
        'Chưa có lịch sử đặt gần nhất cho tổ này. Anh có thể nhập tay trực tiếp vào từng dòng.'
      );
      return;
    }

    let appliedCount = 0;
    let skippedManualCount = 0;

    setPresetQuantities((prevQty) => {
      const nextQty = { ...prevQty };
      presetList.forEach((_, idx) => {
        const estQty = estimatedInfoByIdx[idx]?.qty || 0;
        if (estQty <= 0) return;

        if (manualOverrides[idx]) {
          skippedManualCount += 1;
          return;
        }

        nextQty[idx] = String(estQty);
        appliedCount += 1;
      });
      return nextQty;
    });

    if (appliedCount > 0 && skippedManualCount > 0) {
      toast.success(
        `Đã điền ước tính cho ${appliedCount} dòng và giữ nguyên ${skippedManualCount} dòng đã sửa tay.`
      );
    } else if (appliedCount > 0) {
      toast.success(`Đã áp dụng ước tính cho ${appliedCount} dòng nguyên liệu.`);
    } else if (skippedManualCount > 0) {
      toast.info(
        `Tất cả ${skippedManualCount} dòng có ước tính đều đang ở trạng thái sửa tay nên được giữ nguyên.`
      );
    }
  };

  const filteredPresetList = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    return presetList
      .map((item, idx) => ({ ...item, originalIdx: idx }))
      .filter((item) => !q || item.material_name.toLowerCase().includes(q));
  }, [presetList, searchKeyword]);

  const handleDeptChange = (nextCode) => {
    setDeptCode(nextCode);
    const found = DEPARTMENT_OPTIONS.find((d) => d.code === nextCode);
    if (found?.defaultTime) setDeliveryTime(found.defaultTime);
    if (autoRequesterRef.current && found?.label) {
      setRequesterName(`Tổ trưởng ${found.label}`);
    }
    setShiftCounts({ sang: '', trua: '', toi: '' });
    setPresetQuantities({});
    setManualOverrides({});
    setPresetNotes({});
    setCustomItems([]);
    setSearchKeyword('');
  };

  const selectedItemsPreview = useMemo(() => {
    const picked = [];
    presetList.forEach((item, idx) => {
      const raw = String(presetQuantities[idx] || '').replace(',', '.');
      const qty = roundQty(Number(raw));
      if (qty > 0) {
        const stockVal = Number(item.stock_qty) || 0;
        picked.push({
          material_code: item.material_code || '',
          material_name: item.material_name,
          unit: item.unit,
          requested_qty: qty,
          stock_qty: stockVal,
          approved_qty: qty,
          unit_price: item.unit_price || '',
          supplier_name: item.default_supplier || '',
          note: String(presetNotes[idx] || '').trim(),
          is_custom: false,
          is_manual_override: Boolean(manualOverrides[idx]),
        });
      }
    });

    customItems.forEach((c) => {
      const name = String(c.material_name || '').trim();
      const qty = roundQty(Number(String(c.requested_qty || '').replace(',', '.')));
      if (name && qty > 0) {
        const dbMeta = resolveCatalogMeta(catalogMap, name);
        const cUnit = c.unit || 'kg';
        const stockVal = dbMeta ? toStockQty(dbMeta.stockQty, dbMeta.unit, cUnit) : 0;
        picked.push({
          material_code: dbMeta?.code || '',
          material_name: name,
          unit: cUnit,
          requested_qty: qty,
          stock_qty: stockVal,
          approved_qty: qty,
          unit_price: dbMeta ? toStockQty(dbMeta.unitPrice, cUnit, dbMeta.unit) || '' : '',
          supplier_name: dbMeta?.supplier || String(c.supplier_name || '').trim(),
          note: String(c.note || '').trim(),
          is_custom: true,
          is_manual_override: true,
        });
      }
    });

    return picked;
  }, [presetList, presetQuantities, presetNotes, customItems, manualOverrides, catalogMap]);

  const handleAddCustomRow = () => {
    setCustomItems((prev) => [
      ...prev,
      { material_name: '', unit: 'kg', requested_qty: '', supplier_name: '', note: '' },
    ]);
  };

  const handleUpdateCustomRow = (idx, field, val) => {
    setCustomItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const handleRemoveCustomRow = (idx) => {
    setCustomItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSyncRequisitionCatalog = async (req) => {
    if (!req?.id || refreshingReqId) return;
    if (isSessionExpiredByTimestamp(kioskSession)) {
      triggerSessionExpired(
        'Phiên làm việc trạm đã hết thời gian hiệu lực. Vui lòng nhập lại mã PIN.'
      );
      return;
    }
    setRefreshingReqId(req.id);
    try {
      let activeCatalogMap = catalogMap;
      const { data: catalogRows, error: catalogErr } = await db
        .from('hnm_ingredients')
        .select(
          'ingredient_id, item_name, unit, stock_quantity, min_stock_level, standard_price, supplier_name, is_active'
        )
        .neq('is_active', false);

      if (catalogErr) throw catalogErr;

      if (Array.isArray(catalogRows)) {
        const nextMap = new Map();
        catalogRows.forEach((row) => {
          const meta = extractCatalogMeta(row);
          if (meta.nameKey && meta.isActive) {
            nextMap.set(meta.nameKey, meta);
          }
        });
        activeCatalogMap = nextMap;
        setCatalogMap(nextMap);
      }

      const nextItems = enrichItemsWithCatalog(req.items, activeCatalogMap, 'Chưa phân NCC');
      const { error } = await db
        .from('hnm_ingredient_requisitions')
        .update({ items: nextItems })
        .eq('id', req.id);

      if (error) throw error;
      toast.success(`Đã cập nhật lại mã NVL cho phiếu ${req.dept_name}.`);
      await fetchRequisitions();
    } catch (err) {
      if (isKioskSessionError(err) && triggerSessionExpired(err?.message)) {
        return;
      }
      toast.error('Lỗi cập nhật mã phiếu: ' + (err?.message || 'Không xác định'));
    } finally {
      setRefreshingReqId(null);
    }
  };

  // Tổ bếp xác nhận đã nhận đủ hàng từ Kho (gọi fn_dept_confirm_receipt đồng bộ Kiosk PIN)
  const handleDeptConfirmReceipt = async (req, stockIssueId = null) => {
    if (!req?.id || confirmingReceiptId) return;

    if (isSessionExpiredByTimestamp(kioskSession)) {
      triggerSessionExpired(
        'Phiên làm việc trạm đã hết thời gian hiệu lực. Vui lòng nhập lại mã PIN.'
      );
      return;
    }

    const receiverName = (kioskSession?.actor_name || requesterName || currentDept.label).trim();
    setConfirmingReceiptId(req.id);
    try {
      const { data, error } = await supabase.rpc('fn_dept_confirm_receipt', {
        p_requisition_id: req.id,
        p_stock_issue_id: stockIssueId || null,
        p_station_code: kioskSession?.station_code || null,
        p_session_token: kioskSession?.session_token || null,
        p_received_by: receiverName,
      });

      if (error) throw error;
      if (data && data.success === false) {
        const errMsg = data.error || 'Không thể xác nhận nhận hàng';
        if (isKioskSessionError(errMsg) && triggerSessionExpired(errMsg)) {
          return;
        }
        throw new Error(errMsg);
      }

      toast.success(
        `Đã xác nhận ${req.dept_name} nhận đủ hàng phiếu ${req.requisition_code} (${receiverName}).`
      );

      await sendTelegramMessage(
        `*[TỔ XÁC NHẬN NHẬN HÀNG • ${req.dept_name.toUpperCase()}]*\n` +
          `• *Mã phiếu:* ${req.requisition_code}\n` +
          `• *Người nhận:* ${receiverName}\n` +
          `• *Thời điểm nhận:* ${new Date().toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          })}`,
        { kioskSession }
      );

      await fetchRequisitions();
    } catch (err) {
      if (isKioskSessionError(err) && triggerSessionExpired(err?.message)) {
        return;
      }
      toast.error('Lỗi xác nhận nhận hàng: ' + (err?.message || 'Không xác định'));
    } finally {
      setConfirmingReceiptId(null);
    }
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (isSessionExpiredByTimestamp(kioskSession)) {
      triggerSessionExpired(
        'Phiên làm việc trạm đã hết thời gian hiệu lực. Vui lòng nhập lại mã PIN.'
      );
      return;
    }

    const cleanRequester = requesterName.trim();
    if (!cleanRequester) {
      toast.warning('Vui lòng nhập họ tên người lập phiếu đặt hàng.');
      return;
    }

    const sangQty = Number(shiftCounts.sang) || 0;
    const truaQty = Number(shiftCounts.trua) || 0;
    const toiQty = Number(shiftCounts.toi) || 0;
    const totalPortions = sangQty + truaQty + toiQty;

    if (totalPortions <= 0) {
      toast.warning(
        'Vui lòng nhập số suất dự kiến (Ca Sáng / Trưa / Tối) để Kế toán Kho đối chiếu.'
      );
      return;
    }

    if (!selectedItemsPreview.length) {
      toast.warning('Vui lòng nhập số lượng cho ít nhất 1 nguyên vật liệu.');
      return;
    }

    const shiftSummaryRows = [
      { session: 'Ca Sáng', dish_name: 'Tổng suất dự kiến Ca Sáng', portions: sangQty },
      { session: 'Ca Trưa', dish_name: 'Tổng suất dự kiến Ca Trưa', portions: truaQty },
      { session: 'Ca Tối', dish_name: 'Tổng suất dự kiến Ca Tối', portions: toiQty },
    ].filter((r) => r.portions > 0);

    const cleanMenu = [
      ...shiftSummaryRows,
      ...menuRows
        .filter((m) => String(m.dish_name || '').trim())
        .map((m) => ({
          session: m.session,
          dish_name: m.dish_name.trim(),
          portions: Number(m.portions) || 0,
        })),
    ];

    setSubmitting(true);
    try {
      let enrichedItems = [...selectedItemsPreview];
      try {
        const { data: catalogRows } = await db
          .from('hnm_ingredients')
          .select(
            'ingredient_id, item_name, unit, stock_quantity, min_stock_level, standard_price, supplier_name, is_active'
          )
          .neq('is_active', false);

        const liveCatalogMap = new Map();
        (catalogRows || []).forEach((row) => {
          const meta = extractCatalogMeta(row);
          if (meta.nameKey && meta.isActive) {
            liveCatalogMap.set(meta.nameKey, meta);
          }
        });

        enrichedItems = enrichItemsWithCatalog(
          selectedItemsPreview,
          liveCatalogMap,
          'Chưa phân NCC'
        );
      } catch {
        enrichedItems = selectedItemsPreview.map((it, idx) => ({
          ...it,
          material_code:
            String(it.material_code || '').trim() || `NVL-${String(idx + 1).padStart(3, '0')}`,
        }));
      }

      const payload = {
        usage_date: usageDate,
        delivery_time: deliveryTime,
        meal_session: mealSession,
        dept_code: currentDept.code,
        dept_name: currentDept.label,
        requester_name: cleanRequester,
        menu_summary: cleanMenu,
        items: enrichedItems,
        total_items_count: enrichedItems.length,
        status: 'SUBMITTED',
        fulfillment_status: 'SUBMITTED',
        general_notes: generalNotes.trim(),
        client_request_id: submitRequestIdRef.current,
      };

      let insertedRow = null;
      if (kioskSession?.station_code && kioskSession?.session_token) {
        const { data: rpcRow, error: rpcErr } = await supabase.rpc('fn_kiosk_submit_requisition', {
          p_station_code: kioskSession.station_code,
          p_session_token: kioskSession.session_token,
          p_payload: payload,
        });
        if (rpcErr) throw rpcErr;
        insertedRow = rpcRow;
      } else {
        const { data: directRow, error: directErr } = await supabase
          .from('hnm_ingredient_requisitions')
          .insert([payload])
          .select('*')
          .single();
        if (directErr) throw directErr;
        insertedRow = directRow;
      }
      submitRequestIdRef.current = crypto.randomUUID();
      if (insertedRow?.replayed) {
        toast.info('Phiếu này đã được gửi trước đó — hệ thống không tạo phiếu trùng.');
      }

      const updatedList = [insertedRow, ...requisitions];
      const wb = buildRequisitionWorkbook(updatedList, usageDate);
      const driveFileName = `HNM_PhieuDatHang_NVL_${usageDate}_CapNhat_${currentDept.code}.xlsx`;
      const {
        syncedPersonal,
        syncedCompany,
        sessionExpired: driveSessionExpired,
        errorMessage: driveErrorMessage,
      } = await syncExcelWorkbookToTwoDrives({
        wb,
        fileName: driveFileName,
        usageDate,
        reporterName: `${cleanRequester} (${currentDept.label})`,
        kioskSession,
        driveFolderName:
          kioskSession?.drive_folder_name ||
          kioskSession?.station_name ||
          'Đặt hàng Nguyên vật liệu các tổ',
      });

      if (driveSessionExpired && triggerSessionExpired(driveErrorMessage)) {
        return;
      }

      if (syncedPersonal || syncedCompany) {
        if (kioskSession?.station_code && kioskSession?.session_token) {
          const { error: markErr } = await supabase.rpc('fn_kiosk_mark_requisition_drive_sync', {
            p_station_code: kioskSession.station_code,
            p_session_token: kioskSession.session_token,
            p_requisition_id: insertedRow.id,
            p_drive_personal_synced: syncedPersonal,
            p_drive_company_synced: syncedCompany,
          });
          if (markErr) {
            console.error('[IngredientOrder DriveSync] Lỗi cập nhật cờ Drive:', markErr);
          }
        } else {
          await supabase
            .from('hnm_ingredient_requisitions')
            .update({
              drive_personal_synced: syncedPersonal,
              drive_company_synced: syncedCompany,
            })
            .eq('id', insertedRow.id);
        }
      }

      const previewLines = selectedItemsPreview
        .slice(0, 8)
        .map((it) => `  - ${it.material_name}: *${it.requested_qty} ${it.unit}*`)
        .join('\n');
      const moreLine =
        selectedItemsPreview.length > 8
          ? `\n  ... và ${selectedItemsPreview.length - 8} mặt hàng khác`
          : '';

      const tgMsg =
        `*[PHIẾU ĐẶT HÀNG NVL • ${currentDept.label.toUpperCase()}]*\n` +
        `• *Ngày sử dụng:* ${usageDate.split('-').reverse().join('/')} · *Giờ giao:* ${deliveryTime}\n` +
        `• *Số suất dự kiến:* Sáng ${sangQty} · Trưa ${truaQty} · Tối ${toiQty} (Tổng: *${totalPortions} suất*)\n` +
        `• *Người lập phiếu:* ${cleanRequester} · *Tổng:* ${selectedItemsPreview.length} mặt hàng\n` +
        `${previewLines}${moreLine}`;

      await sendTelegramMessage(tgMsg, { kioskSession });

      if (syncedPersonal && syncedCompany) {
        toast.success('Đã gửi phiếu đặt hàng & đồng bộ file Excel lên cả 2 Google Drive!');
      } else if (syncedPersonal || syncedCompany) {
        toast.success('Đã gửi phiếu đặt hàng & đồng bộ lên Google Drive!');
      } else {
        toast.success('Đã gửi phiếu đặt hàng về hệ thống Thu mua!');
      }

      setShiftCounts({ sang: '', trua: '', toi: '' });
      setPresetQuantities({});
      setManualOverrides({});
      setPresetNotes({});
      setCustomItems([]);
      setGeneralNotes('');
      await Promise.all([fetchRequisitions(), fetchDeptHistory()]);
      if (isPurchasingView) {
        setActiveTab('PURCHASING_SUMMARY');
      } else {
        setActiveTab('DEPT_TRACKING');
      }
    } catch (err) {
      if (isKioskSessionError(err) && triggerSessionExpired(err?.message)) {
        return;
      }
      toast.error('Lỗi gửi phiếu đặt hàng: ' + (err?.message || 'Không xác định'));
    } finally {
      setSubmitting(false);
    }
  };

  const aggregatedForPurchasing = useMemo(() => {
    const map = new Map();
    requisitions.forEach((req) => {
      const items = Array.isArray(req.items) ? req.items : [];
      items.forEach((it) => {
        const key = normalizeItemKey(it.material_name, it.unit);
        const qty = Number(it.requested_qty) || 0;
        const dbMeta = resolveCatalogMeta(catalogMap, it.material_name);
        const stockQty = Math.max(Number(it.stock_qty) || 0, Number(dbMeta?.stockQty) || 0);
        const curr = map.get(key);
        if (curr) {
          curr.total_qty = roundQty(curr.total_qty + qty);
          curr.stock_qty = Math.max(curr.stock_qty, roundQty(stockQty));
          curr.breakdown.push(`${req.dept_name}: ${qty} ${it.unit}`);
        } else {
          map.set(key, {
            material_code: dbMeta?.code || it.material_code || '',
            material_name: it.material_name,
            unit: it.unit,
            total_qty: roundQty(qty),
            stock_qty: roundQty(stockQty),
            supplier_name: dbMeta?.supplier || it.supplier_name || 'Chưa phân NCC',
            breakdown: [`${req.dept_name}: ${qty} ${it.unit}`],
          });
        }
      });
    });
    return Array.from(map.values());
  }, [requisitions, catalogMap]);

  const deptSubmissionStatus = useMemo(() => {
    const submittedSet = new Set(requisitions.map((r) => r.dept_code));
    return DEPARTMENT_OPTIONS.map((d) => ({
      ...d,
      submitted: submittedSet.has(d.code),
    }));
  }, [requisitions]);

  const handleDownloadAndSyncExcel = async (alsoSyncDrive = false) => {
    if (!requisitions.length) {
      toast.warning('Chưa có phiếu đặt hàng nào trong ngày này để xuất Excel.');
      return;
    }

    if (alsoSyncDrive && isSessionExpiredByTimestamp(kioskSession)) {
      triggerSessionExpired(
        'Phiên làm việc trạm đã hết thời gian hiệu lực. Vui lòng nhập lại mã PIN.'
      );
      return;
    }

    const wb = buildRequisitionWorkbook(requisitions, usageDate);
    const fileName = `HNM_TongHop_DatHang_NVL_${usageDate}.xlsx`;
    XLSX.writeFile(wb, fileName);
    toast.success(`Đã xuất file ${fileName} (gồm Sheet Tổng hợp, Chi tiết từng tổ & Tách theo NCC).`);

    if (alsoSyncDrive) {
      setSyncingDriveAll(true);
      try {
        const {
          syncedPersonal,
          syncedCompany,
          sessionExpired: driveSessionExpired,
          errorMessage: driveErrorMessage,
        } = await syncExcelWorkbookToTwoDrives({
          wb,
          fileName,
          usageDate,
          reporterName: kioskSession?.actor_name || 'Bộ phận Thu mua',
          kioskSession,
          driveFolderName:
            kioskSession?.drive_folder_name ||
            kioskSession?.station_name ||
            'Đặt hàng Nguyên vật liệu các tổ',
        });
        if (driveSessionExpired && triggerSessionExpired(driveErrorMessage)) {
          return;
        }
        if (syncedPersonal && syncedCompany) {
          toast.success('Đã đồng bộ file Excel tổng hợp lên cả 2 Google Drive!');
        } else if (syncedPersonal || syncedCompany) {
          toast.success('Đã đồng bộ file Excel lên Google Drive!');
        } else {
          toast.warning('Chưa đồng bộ được Google Drive, file đã tải về máy.');
        }
      } finally {
        setSyncingDriveAll(false);
      }
    }
  };

  return (
    <div className="min-h-dvh bg-slate-100 font-sans pb-14">
      <header className="bg-slate-900 text-white px-4 py-3 border-b border-slate-800">
        <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-teal-500 text-slate-950 flex items-center justify-center shrink-0">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-black truncate">
                Đặt Hàng Nguyên Vật Liệu Các Tổ (Mẫu 01-YCMH)
              </h1>
              <p className="text-xs text-slate-300 truncate">
                Tổ bếp đặt trên điện thoại → Kế toán Kho phân bổ &amp; xuất kho → Tổ kiểm nhận
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input aria-label="Chọn ngày"
              type="date"
              value={usageDate}
              onChange={(e) => setUsageDate(e.target.value)}
              className="min-h-[36px] rounded-xl bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs font-bold text-white"
            />
            {isPurchasingView && (
              <button
                type="button"
                onClick={() => handleDownloadAndSyncExcel(true)}
                disabled={syncingDriveAll}
                className="max-md:min-h-11 min-h-[36px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-xs font-black text-slate-950 inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>{syncingDriveAll ? 'Đang đẩy Drive...' : 'Xuất Excel & Drive'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-3.5 space-y-3.5">
        {isPurchasingView ? (
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('ORDER_FORM')}
              className={`max-md:min-h-11 min-h-[42px] rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                activeTab === 'ORDER_FORM'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ShoppingCart className="h-4 w-4 text-teal-400" />
              <span>1. Lập phiếu đặt hàng</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('PURCHASING_SUMMARY')}
              className={`max-md:min-h-11 min-h-[42px] rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                activeTab === 'PURCHASING_SUMMARY'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <PackageCheck className="h-4 w-4 text-amber-400" />
              <span>
                2. Tổng hợp Thu mua ({requisitions.length} phiếu · {aggregatedForPurchasing.length}{' '}
                món)
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('ORDER_FORM')}
              className={`max-md:min-h-11 min-h-[42px] rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                activeTab === 'ORDER_FORM'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ShoppingCart className="h-4 w-4 text-teal-400" />
              <span>1. Lập phiếu đặt NVL</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('DEPT_TRACKING')}
              className={`max-md:min-h-11 min-h-[42px] rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 ${
                activeTab === 'DEPT_TRACKING'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bell className="h-4 w-4 text-amber-400" />
              <span>
                2. Theo dõi &amp; Nhận hàng ({deptRequisitionsForDate.length})
              </span>
              {pendingDeptReceiptCount > 0 && (
                <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-xs font-black text-white">
                  {pendingDeptReceiptCount}
                </span>
              )}
            </button>
          </div>
        )}

        {activeTab === 'ORDER_FORM' && (
          <form onSubmit={handleSubmitOrder} className="space-y-3.5">
            {pendingDeptReceiptCount > 0 && !isPurchasingView && (
              <div className="rounded-2xl border-2 border-indigo-300 bg-indigo-50 p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-indigo-950">
                  <Truck className="h-5 w-5 text-indigo-600 shrink-0" />
                  <div>
                    <strong>{currentDept.label}</strong> có{' '}
                    <span className="font-black text-indigo-700">
                      {pendingDeptReceiptCount} phiếu
                    </span>{' '}
                    đã được Kế toán Kho phân bổ / xuất hàng.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('DEPT_TRACKING')}
                  className="max-md:min-h-11 shrink-0 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3 py-2 text-xs font-black text-white"
                >
                  Kiểm nhận ngay
                </button>
              </div>
            )}

            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-black uppercase text-teal-800">
                  Thông tin phiếu yêu cầu nhập mua
                </span>
                <span className="text-xs font-bold text-slate-500">
                  Mã NVL: Khớp hnm_ingredients ({catalogMap.size} món)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5 text-teal-600" /> Tổ / Bộ phận đặt hàng *
                  </span>
                  <select aria-label="Chọn giá trị lọc"
                    value={deptCode}
                    onChange={(e) => handleDeptChange(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border-2 border-teal-300 bg-teal-50/30 px-3 py-2 text-xs sm:text-sm font-black text-slate-900"
                  >
                    {DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> Tên người yêu cầu *
                  </span>
                  <input
                    type="text"
                    required
                    value={requesterName}
                    onChange={(e) => {
                      autoRequesterRef.current = false;
                      setRequesterName(e.target.value);
                    }}
                    placeholder="VD: Ngô Ngọc Hà, Nguyễn Thị Luyến..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-sky-600" /> Ngày dùng *
                  </span>
                  <input aria-label="Chọn ngày"
                    type="date"
                    required
                    value={usageDate}
                    onChange={(e) => setUsageDate(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-bold text-slate-900"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-amber-600" /> Giờ nhận *
                  </span>
                  <input
                    type="time"
                    required
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-bold text-slate-900"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5 text-indigo-600" /> Ca phục vụ
                  </span>
                  <select aria-label="Chọn giá trị lọc"
                    value={mealSession}
                    onChange={(e) => setMealSession(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 px-2 py-2 text-xs font-bold text-slate-900 bg-white"
                  >
                    {MEAL_SESSION_OPTIONS.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black uppercase text-teal-900">
                    Số suất dự kiến theo ca *
                  </span>
                  <span className="rounded-lg bg-teal-600 px-2 py-0.5 text-xs font-black text-white">
                    Tổng: {totalShiftPortions} suất
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 flex items-center gap-1">
                      <Sun className="h-3.5 w-3.5 text-amber-500" /> Ca Sáng
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder="0"
                      value={shiftCounts.sang}
                      onChange={(e) =>
                        setShiftCounts((prev) => ({ ...prev, sang: e.target.value }))
                      }
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center text-sm font-black text-slate-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 flex items-center gap-1">
                      <Sun className="h-3.5 w-3.5 text-orange-600" /> Ca Trưa
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder="0"
                      value={shiftCounts.trua}
                      onChange={(e) =>
                        setShiftCounts((prev) => ({ ...prev, trua: e.target.value }))
                      }
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center text-sm font-black text-slate-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-700 flex items-center gap-1">
                      <Moon className="h-3.5 w-3.5 text-indigo-600" /> Ca Tối
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder="0"
                      value={shiftCounts.toi}
                      onChange={(e) =>
                        setShiftCounts((prev) => ({ ...prev, toi: e.target.value }))
                      }
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center text-sm font-black text-slate-900"
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowMenuSection((v) => !v)}
                  className="max-md:min-h-11 w-full px-3 py-2.5 text-left text-xs font-bold text-slate-700 flex items-center justify-between"
                >
                  <span>Phần I · Tóm tắt thực đơn &amp; số suất dự kiến (tùy chọn)</span>
                  {showMenuSection ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>

                {showMenuSection && (
                  <div className="p-3 pt-0 space-y-2 border-t border-slate-200">
                    {menuRows.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5 text-xs pt-2">
                        <input
                          type="text"
                          value={row.session}
                          onChange={(e) =>
                            setMenuRows((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, session: e.target.value } : r))
                            )
                          }
                          placeholder="Ca"
                          className="col-span-3 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2 font-bold"
                        />
                        <input
                          type="text"
                          value={row.dish_name}
                          onChange={(e) =>
                            setMenuRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, dish_name: e.target.value } : r
                              )
                            )
                          }
                          placeholder="Tên món (VD: Phở bò, Bún chả...)"
                          className="col-span-6 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 font-semibold"
                        />
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={row.portions}
                          onChange={(e) =>
                            setMenuRows((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, portions: e.target.value } : r
                              )
                            )
                          }
                          placeholder="Suất"
                          className="col-span-3 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2 font-bold text-center"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setMenuRows((prev) => [
                          ...prev,
                          { session: 'Trưa', dish_name: '', portions: '' },
                        ])
                      }
                      className="text-xs font-bold text-teal-700 inline-flex items-center gap-1 pt-1"
                    >
                      <Plus className="h-3.5 w-3.5" /> Thêm dòng món ăn
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-black uppercase text-slate-900">
                    Phần II · Danh mục {currentDept.label} ({presetList.length} mục sẵn)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Nhập trực tiếp số lượng cần đặt (mục để trống sẽ không gửi). Dòng sửa tay sẽ giữ nguyên khi áp dụng ước tính.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleApplyAllEstimates}
                    className="max-md:min-h-11 min-h-[32px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-black text-slate-800 inline-flex items-center gap-1"
                  >
                    <Calculator className="h-3.5 w-3.5 text-teal-700" />
                    <span>Áp dụng toàn bộ ước tính</span>
                  </button>

                  <span className="rounded-xl bg-teal-600 px-3 py-1 text-xs font-black text-white">
                    Đã chọn: {selectedItemsPreview.length} món
                    {manualOverrideCount > 0 ? ` · ${manualOverrideCount} sửa tay` : ''}
                  </span>
                </div>
              </div>

              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Tìm nhanh tên nguyên liệu trong danh sách..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 text-xs font-semibold text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {filteredPresetList.map((item) => {
                  const idx = item.originalIdx;
                  const qtyVal = presetQuantities[idx] ?? '';
                  const hasQty = Number(String(qtyVal).replace(',', '.')) > 0;
                  const isManualOverride = Boolean(manualOverrides[idx]);
                  const estInfo = estimatedInfoByIdx[idx] || { qty: 0, sourceLabel: '' };

                  return (
                    <div
                      key={`${deptCode}_${idx}`}
                      className={`p-2.5 transition ${
                        hasQty ? 'bg-teal-50/70' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                              {idx + 1}. {item.material_name}
                            </span>
                            {item.material_code ? (
                              <span className="rounded bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 font-mono text-xs font-black text-indigo-800">
                                {item.material_code}
                              </span>
                            ) : (
                              <span className="rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-xs font-bold text-rose-700">
                                Mã tạm NVL
                              </span>
                            )}
                            {isManualOverride && (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-black text-amber-900 inline-flex items-center gap-1">
                                Đã sửa tay
                                {estInfo.qty > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleResetLineOverride(idx)}
                                    className="hover:text-rose-700"
                                    title="Quay lại theo ước tính"
                                  >
                                    <RotateCcw className="h-2.5 w-2.5" />
                                  </button>
                                )}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            ĐVT: <strong className="text-slate-700">{item.unit}</strong> ·{' '}
                            {item.default_supplier}
                            {Number(item.stock_qty) > 0
                              ? ` · Tồn kho: ${item.stock_qty} ${item.unit}`
                              : ''}
                            {estInfo.qty > 0
                              ? ` · Gợi ý (${estInfo.sourceLabel}): ${estInfo.qty} ${item.unit}`
                              : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.05"
                            min="0"
                            value={qtyVal}
                            onChange={(e) => handlePresetQtyChange(idx, e.target.value)}
                            placeholder={estInfo.qty > 0 ? String(estInfo.qty) : '0'}
                            className={`min-h-[42px] w-24 rounded-xl border-2 px-2.5 py-1.5 text-right text-sm font-black outline-none ${
                              hasQty
                                ? 'border-teal-600 bg-white text-teal-950'
                                : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-teal-500 focus:bg-white'
                            }`}
                          />
                          <span className="w-9 text-xs font-extrabold text-slate-600">
                            {item.unit}
                          </span>
                        </div>
                      </div>

                      {hasQty && (
                        <div className="mt-2">
                          <input
                            type="text"
                            value={presetNotes[idx] || ''}
                            onChange={(e) =>
                              setPresetNotes((prev) => ({
                                ...prev,
                                [idx]: e.target.value,
                              }))
                            }
                            placeholder="Ghi chú riêng cho món này (VD: thái sẵn, giao sớm...)"
                            className="min-h-[34px] w-full rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-xs text-slate-800"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    Nguyên liệu phát sinh ngoài danh mục sẵn có
                  </span>
                  <button
                    type="button"
                    onClick={handleAddCustomRow}
                    className="max-md:min-h-11 min-h-[34px] px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-xs font-black text-amber-950 inline-flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> Thêm dòng ngoài danh mục
                  </button>
                </div>

                {customItems.map((cItem, cIdx) => (
                  <div
                    key={cIdx}
                    className="rounded-xl border border-amber-300 bg-amber-50/40 p-2.5 space-y-2 text-xs"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={cItem.material_name}
                        onChange={(e) =>
                          handleUpdateCustomRow(cIdx, 'material_name', e.target.value)
                        }
                        placeholder="Tên nguyên liệu phát sinh..."
                        className="flex-1 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomRow(cIdx)}
                        className="max-md:min-h-11 max-md:min-w-11 p-2 rounded-lg text-rose-600 hover:bg-rose-100"
                        title="Xóa dòng"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-1.5">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.05"
                        min="0"
                        value={cItem.requested_qty}
                        onChange={(e) =>
                          handleUpdateCustomRow(cIdx, 'requested_qty', e.target.value)
                        }
                        placeholder="Số lượng"
                        className="col-span-4 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 font-black text-right"
                      />
                      <select aria-label="Chọn giá trị lọc"
                        value={cItem.unit}
                        onChange={(e) => handleUpdateCustomRow(cIdx, 'unit', e.target.value)}
                        className="col-span-3 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2 font-bold"
                      >
                        {UNIT_OPTIONS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={cItem.note}
                        onChange={(e) => handleUpdateCustomRow(cIdx, 'note', e.target.value)}
                        placeholder="Ghi chú..."
                        className="col-span-5 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <label className="block space-y-1 text-xs pt-1">
                <span className="font-bold text-slate-700">Ghi chú chung của phiếu (nếu có)</span>
                <input
                  type="text"
                  value={generalNotes}
                  onChange={(e) => setGeneralNotes(e.target.value)}
                  placeholder="VD: Giao hàng tại cửa kho tầng 1 trước 5h30 sáng..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[52px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 px-6 py-3 text-sm font-black text-white shadow-md"
              >
                <Send className="h-5 w-5" />
                {submitting
                  ? 'Đang gửi phiếu & đồng bộ Google Drive...'
                  : `Gửi phiếu đặt hàng (${selectedItemsPreview.length} mặt hàng)`}
              </button>
            </div>
          </form>
        )}

        {!isPurchasingView && activeTab === 'DEPT_TRACKING' && (
          <div className="space-y-3.5">
            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-black uppercase text-slate-900">
                    Theo dõi phân bổ &amp; nhận hàng • {currentDept.label}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ngày sử dụng: <strong>{usageDate.split('-').reverse().join('/')}</strong> · Tự
                    động cập nhật realtime khi Kế toán Kho chốt phân bổ hoặc xuất hàng
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <select aria-label="Chọn giá trị lọc"
                    value={deptCode}
                    onChange={(e) => handleDeptChange(e.target.value)}
                    className="min-h-[36px] rounded-xl border border-slate-300 bg-slate-50 px-2.5 text-xs font-black text-slate-900"
                  >
                    {DEPARTMENT_OPTIONS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={fetchRequisitions}
                    disabled={loadingList}
                    className="max-md:min-h-11 min-h-[36px] px-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1"
                    title="Làm mới trạng thái"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            </section>

            {loadingList ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center text-xs text-slate-500">
                Đang tải trạng thái phiếu của tổ...
              </div>
            ) : deptRequisitionsForDate.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-6 text-center space-y-2">
                <AlertCircle className="h-6 w-6 text-slate-400 mx-auto" />
                <div className="text-xs font-bold text-slate-700">
                  {currentDept.label} chưa có phiếu đặt hàng nào cho ngày{' '}
                  {usageDate.split('-').reverse().join('/')}.
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('ORDER_FORM')}
                  className="max-md:min-h-11 rounded-xl bg-teal-600 px-4 py-2 text-xs font-black text-white"
                >
                  Quay lại lập phiếu đặt NVL
                </button>
              </div>
            ) : (
              deptRequisitionsForDate.map((req) => {
                const rawItems = Array.isArray(req.items) ? req.items : [];
                const allocItems = Array.isArray(req.allocated_items) ? req.allocated_items : [];
                const displayItems = allocItems.length > 0 ? allocItems : rawItems;

                const effStatus = getEffectiveStatus(req);
                const stMeta = STATUS_BADGE_MAP[effStatus] || {
                  label: effStatus,
                  cls: 'bg-slate-100 text-slate-800 border-slate-300',
                };
                const canConfirmReceipt = ['ALLOCATED', 'ISSUED'].includes(effStatus);
                const isConfirmed = effStatus === 'RECEIVED_BY_DEPT';
                const linkedIssues = stockIssuesByReqId.get(req.id) || [];

                return (
                  <section
                    key={req.id}
                    className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-xs font-black text-slate-900">
                            {req.requisition_code}
                          </span>
                          <span
                            className={`rounded-lg border px-2 py-0.5 text-xs font-black ${stMeta.cls}`}
                          >
                            {stMeta.label}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600">
                          Người lập: <strong>{req.requester_name}</strong> · Giờ nhận:{' '}
                          <strong>{req.delivery_time}</strong> · {displayItems.length} mặt hàng
                        </div>
                        {req.warehouse_checker && (
                          <div className="text-xs text-slate-600">
                            Kế toán Kho xử lý: <strong>{req.warehouse_checker}</strong>
                          </div>
                        )}
                        {linkedIssues.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {linkedIssues.map((iss) => (
                              <span
                                key={iss.id}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-xs font-bold text-indigo-800"
                              >
                                <Package className="h-3 w-3" />
                                Phiếu xuất kho:{' '}
                                <span className="font-mono">{iss.export_code || iss.id}</span>
                                {iss.confirmed_by_dept ? ' (Đã nhận)' : ''}
                              </span>
                            ))}
                          </div>
                        )}
                        {isConfirmed && req.general_notes && (
                          <div className="text-xs font-bold text-emerald-700">
                            {req.general_notes}
                          </div>
                        )}
                      </div>

                      {canConfirmReceipt && (
                        <button
                          type="button"
                          onClick={() =>
                            handleDeptConfirmReceipt(req, linkedIssues[0]?.id || null)
                          }
                          disabled={confirmingReceiptId === req.id}
                          className="max-md:min-h-11 min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-black text-white inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {confirmingReceiptId === req.id
                              ? 'Đang xác nhận...'
                              : 'Xác nhận Tổ đã nhận đủ'}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                      {displayItems.map((it, idx) => {
                        const itemName = it.material_name || it.item_name || '';
                        const itemCode =
                          it.material_code || it.ingredient_id || it.ingredient_code || '';
                        const unit = it.unit || 'kg';
                        const reqQty = Number(it.requested_qty ?? it.qty ?? 0);
                        const fromStockQty = Number(
                          it.from_stock_qty ?? it.issued_qty ?? 0
                        );
                        const toPoQty = Number(it.to_po_qty ?? it.po_qty ?? 0);
                        const hasAllocation =
                          allocItems.length > 0 ||
                          it.from_stock_qty !== undefined ||
                          it.to_po_qty !== undefined ||
                          it.issued_qty !== undefined ||
                          it.po_qty !== undefined;

                        return (
                          <div
                            key={idx}
                            className="p-2.5 bg-slate-50/60 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-slate-900 truncate">
                                {idx + 1}.{' '}
                                {itemCode ? (
                                  <span className="font-mono text-indigo-700 mr-1">
                                    [{itemCode}]
                                  </span>
                                ) : null}
                                {itemName}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                Tổ đặt:{' '}
                                <strong className="text-slate-800">
                                  {reqQty} {unit}
                                </strong>
                                {hasAllocation ? (
                                  <>
                                    {' '}
                                    · Xuất từ kho:{' '}
                                    <strong className="text-emerald-700">
                                      {fromStockQty} {unit}
                                    </strong>
                                    {toPoQty > 0 && (
                                      <>
                                        {' '}
                                        · Đặt mua PO:{' '}
                                        <strong className="text-amber-700">
                                          {toPoQty} {unit}
                                        </strong>
                                      </>
                                    )}
                                  </>
                                ) : (
                                  <span> · Đang chờ Kế toán Kho phân bổ</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        )}

        {isPurchasingView && activeTab === 'PURCHASING_SUMMARY' && (
          <div className="space-y-3.5">
            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-black text-slate-900">
                    Tiến độ gửi phiếu theo tổ ngày {usageDate.split('-').reverse().join('/')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Đã gửi:{' '}
                    <strong>{deptSubmissionStatus.filter((d) => d.submitted).length}</strong> /{' '}
                    {deptSubmissionStatus.length} tổ
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {deptSubmissionStatus.map((d) => (
                  <span
                    key={d.code}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      d.submitted
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-900 border-amber-200'
                    }`}
                  >
                    {d.label}: {d.submitted ? 'Đã gửi' : 'Chưa gửi'}
                  </span>
                ))}
              </div>
            </section>

            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-black text-slate-900">
                    Bảng cộng gộp toàn bếp ngày {usageDate.split('-').reverse().join('/')}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tự động gộp các nguyên liệu trùng nhau giữa các tổ để Thu mua đặt hàng NCC
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadAndSyncExcel(true)}
                  disabled={syncingDriveAll}
                  className="max-md:min-h-11 min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-black text-white inline-flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Tải Excel &amp; Đẩy 2 Drive</span>
                </button>
              </div>

              {loadingList ? (
                <div className="p-6 text-center text-xs text-slate-500">Đang tải dữ liệu...</div>
              ) : aggregatedForPurchasing.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Chưa có tổ nào gửi phiếu đặt hàng cho ngày này.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {aggregatedForPurchasing.map((row, idx) => (
                    <div key={idx} className="p-3 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black text-slate-900">
                          {idx + 1}.{' '}
                          <span className="font-mono text-indigo-700">
                            [{row.material_code || `NVL-${String(idx + 1).padStart(3, '0')}`}]
                          </span>{' '}
                          {row.material_name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {row.breakdown.join(' · ')}
                          {row.stock_qty > 0 ? ` · Tồn kho: ${row.stock_qty} ${row.unit}` : ''}
                        </div>
                        <div className="text-xs font-bold text-indigo-700 mt-0.5">
                          {row.supplier_name}
                        </div>
                      </div>

                      <div className="rounded-xl bg-amber-100 px-3 py-1.5 text-right shrink-0">
                        <div className="text-sm font-black text-amber-950">
                          {row.total_qty} {row.unit}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                <h3 className="text-xs font-black text-slate-900">
                  Các phiếu từng tổ đã gửi ({requisitions.length} phiếu)
                </h3>
              </div>

              <div className="divide-y divide-slate-200">
                {requisitions.map((req) => {
                  const items = Array.isArray(req.items) ? req.items : [];
                  const effStatus = getEffectiveStatus(req);
                  const stMeta = STATUS_BADGE_MAP[effStatus];
                  return (
                    <div key={req.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="rounded-lg bg-teal-700 px-2 py-0.5 text-xs font-black text-white">
                              {req.dept_name}
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-500">
                              {req.requisition_code}
                            </span>
                            {stMeta && (
                              <span
                                className={`rounded-lg border px-1.5 py-0.5 text-xs font-black ${stMeta.cls}`}
                              >
                                {stMeta.label}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleSyncRequisitionCatalog(req)}
                              disabled={refreshingReqId === req.id}
                              className="max-md:min-h-11 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 text-xs font-black text-indigo-800 inline-flex items-center gap-1 disabled:opacity-50"
                              title="Cập nhật lại mã ingredient_id, NCC, giá từ hnm_ingredients cho phiếu này"
                            >
                              <RefreshCw
                                className={`h-2.5 w-2.5 ${
                                  refreshingReqId === req.id ? 'animate-spin' : ''
                                }`}
                              />
                              <span>
                                {refreshingReqId === req.id ? 'Đang cập nhật...' : 'Cập nhật mã DB'}
                              </span>
                            </button>
                          </div>
                          <div className="text-xs text-slate-700 mt-1">
                            Người lập: <strong>{req.requester_name}</strong> · Ngày dùng:{' '}
                            <strong>
                              {String(req.usage_date || usageDate).split('-').reverse().join('/')}
                            </strong>{' '}
                            · Giờ giao: <strong>{req.delivery_time}</strong> · {items.length} mặt hàng
                            {req.created_at && (
                              <span className="text-slate-500">
                                {' '}
                                · Gửi lúc{' '}
                                {new Date(req.created_at).toLocaleTimeString('vi-VN', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            )}
                          </div>
                          {Array.isArray(req.menu_summary) && req.menu_summary.length > 0 && (
                            <div className="text-xs font-bold text-teal-800 mt-0.5">
                              Số suất dự kiến:{' '}
                              {req.menu_summary
                                .filter((m) => Number(m.portions) > 0)
                                .map((m) => `${m.session}: ${m.portions}`)
                                .join(' · ')}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 text-xs font-bold shrink-0">
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded ${
                              req.drive_personal_synced
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {req.drive_personal_synced ? (
                              <Cloud className="h-3 w-3" />
                            ) : (
                              <CloudOff className="h-3 w-3" />
                            )}
                            Drive 1
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded ${
                              req.drive_company_synced
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {req.drive_company_synced ? (
                              <Cloud className="h-3 w-3" />
                            ) : (
                              <CloudOff className="h-3 w-3" />
                            )}
                            Drive 2
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {items.map((it, i) => (
                          <span
                            key={i}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800"
                          >
                            {it.material_code ? `[${it.material_code}] ` : ''}
                            {it.material_name}:{' '}
                            <strong className="text-teal-900">
                              {it.requested_qty} {it.unit}
                            </strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}