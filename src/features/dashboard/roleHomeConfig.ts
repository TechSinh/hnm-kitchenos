import { ROLES, type Role } from '../../lib/roles';

export type RoleShortcut = { label: string; path: string };

/** 5 nút một chạm cho việc hằng ngày của từng vai. Chỉ trỏ tới trang đã có trong menuConfig. */
export const ROLE_SHORTCUTS: Partial<Record<Role, RoleShortcut[]>> = {
  [ROLES.CHEF]: [
    { label: 'Món hôm nay', path: '/menu-manager' },
    { label: 'Nấu ăn hôm nay', path: '/kitchen-production' },
    { label: 'Báo hao hụt', path: '/waste' },
    { label: 'Ghi nhiệt độ (điểm kiểm soát)', path: '/qa-ccp' },
    { label: 'Suất ăn bệnh lý', path: '/clinical-meals' },
  ],
  [ROLES.WAREHOUSE]: [
    { label: 'Nhập hàng', path: '/import' },
    { label: 'Xuất kho', path: '/export' },
    { label: 'Hàng sắp hết hạn', path: '/expiry' },
    { label: 'Kiểm kho', path: '/stocktake' },
    { label: 'Cần mua gì', path: '/po-auto' },
  ],
  [ROLES.CASHIER]: [
    { label: 'Mở / Chốt ca', path: '/canteen-shift' },
    { label: 'Căng tin T2', path: '/pos-canteen' },
    { label: 'Siêu thị T1', path: '/pos-mart' },
    { label: 'Quầy nước T2', path: '/pos-beverage-t2' },
    { label: 'Căng tin T4', path: '/pos-canteen-t4' },
  ],
  [ROLES.FINANCE]: [
    { label: 'Công nợ nhà cung cấp', path: '/debt' },
    { label: 'Doanh thu', path: '/revenue-report' },
    { label: 'Hóa đơn bệnh viện', path: '/hospital-invoices' },
    { label: 'Phiếu chờ duyệt', path: '/approvals' },
    { label: 'Bảng lương', path: '/payroll' },
  ],
  [ROLES.MANAGER]: [
    { label: 'Chờ duyệt', path: '/approvals' },
    { label: 'Doanh thu & giá vốn', path: '/management-reports' },
    { label: 'Hàng sắp hết hạn', path: '/expiry' },
    { label: 'Suất ăn hôm nay', path: '/daily-meal-report' },
    { label: 'Hao hụt', path: '/waste' },
  ],
  [ROLES.QA]: [
    { label: 'Kiểm thực 3 bước', path: '/qa-three-step' },
    { label: 'Lưu mẫu', path: '/qa-haccp-samples' },
    { label: 'Điểm kiểm soát an toàn', path: '/qa-ccp' },
    { label: 'Sự cố ATTP', path: '/qa-incidents' },
    { label: 'Truy xuất nguồn gốc', path: '/traceability' },
  ],
  [ROLES.COURIER]: [
    { label: 'Giao nhận 6 khung giờ', path: '/ward-delivery' },
    { label: 'Cấp phát suất ăn', path: '/meal-distribution' },
    { label: 'Y lệnh suất ăn', path: '/clinical-meals' },
  ],
};
// ADMIN dùng cùng bộ nút với quản lý.
ROLE_SHORTCUTS[ROLES.ADMIN] = ROLE_SHORTCUTS[ROLES.MANAGER];

/** Vai xem thêm bảng tổng quan ngay dưới các nút (như trang chủ cũ). */
export const ROLES_WITH_OVERVIEW: Role[] = [ROLES.ADMIN, ROLES.MANAGER, ROLES.FINANCE];
