export const formatMoney = (val) => {
  return Math.round(Number(val) || 0).toLocaleString('vi-VN') + ' đ';
};

export const formatNum = (val, maxDecimals = 2) => {
  return Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: maxDecimals });
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};

export const getDaysLeft = (expiryStr) => {
  if (!expiryStr) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryStr);
  if (isNaN(exp.getTime())) return 999;
  return Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
};

export const normalizeRole = (roleCode) => {
  if (!roleCode) return 'viewer';
  const raw = roleCode.trim().toUpperCase();
  
  const roleMap = {
    'ADMIN': 'admin',
    'MANAGER': 'manager',
    'KITCHEN_MANAGER': 'manager',
    'CHEF': 'chef',
    'HEAD_CHEF': 'chef',
    'CASHIER': 'cashier',
    'SERVER_CASHIER': 'cashier',
    'WAREHOUSE': 'warehouse',
    'ACCOUNTANT': 'accountant',
    'ACCOUNTANT_STOREKEEPER': 'accountant',
    'VIEWER': 'viewer' // Đã bổ sung
  };

  return roleMap[raw] || raw.toLowerCase();
};

// BỔ SUNG DÒNG NÀY (Nguyên nhân gây lỗi)
export const INPUT_CLS = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';