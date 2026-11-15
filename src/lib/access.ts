// src/lib/access.ts

type MenuItem = {
  name: string;
  path: string;
  adminOnly?: boolean;
};

export function canAccessMenuItem(item: MenuItem, role: string | undefined): boolean {
  const normalizedRole = role?.toUpperCase() || '';
  
  // Khớp chính xác logic cũ của bạn
  const isAdmin = normalizedRole === 'ADMIN' || normalizedRole === 'QUẢN TRỊ VIÊN';
  const isChairmanViewer = ['ADMIN', 'MANAGER', 'KETOAN', 'FINANCE'].includes(normalizedRole);

  // 1. Các menu thường (không có adminOnly) thì ai cũng thấy
  if (!item.adminOnly) return true;

  // 2. ADMIN thấy tất cả
  if (isAdmin) return true;

  // 3. Ban giám đốc / Kế toán / Tài chính thấy 2 trang này
  if (isChairmanViewer && (item.path === '/dashboard-chairman' || item.path === '/daily-meal-report')) {
    return true;
  }

  // 4. Riêng FINANCE được thấy thêm các trang tài chính
  if (normalizedRole === 'FINANCE' && [
    '/finance', '/debt', '/payroll', '/hospital-invoices', 
    '/payroll-kpi', '/daily-meal-report', '/kitchen-cost-report'
  ].includes(item.path)) {
    return true;
  }

  // 5. Bếp (BEP/CHEF) và QA/KHO được thấy 2 trang này (dù là adminOnly)
  if (['CHEF', 'QA', 'BEP', 'KHO'].includes(normalizedRole) && 
      (item.path === '/dishes' || item.path === '/dishes-bom')) {
    return true;
  }

  return false;
}