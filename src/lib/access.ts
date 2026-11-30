// src/lib/access.ts
import { hasAnyRole, normalizeRole, ROLES, type Role } from './roles';

type MenuItem = {
  name: string;
  path: string;
  adminOnly?: boolean;
  allowedRoles?: readonly (Role | string)[];
};

export function canAccessMenuItem(item: MenuItem, role: string | undefined): boolean {
  if (item.allowedRoles && item.allowedRoles.length > 0) {
    return hasAnyRole(role, item.allowedRoles as string[]);
  }

  const userRole = normalizeRole(role);

  if (!item.adminOnly) return true;
  if (userRole === ROLES.ADMIN) return true;

  if (
    (userRole === ROLES.MANAGER || userRole === ROLES.FINANCE) &&
    (item.path === '/dashboard-chairman' || item.path === '/daily-meal-report')
  ) {
    return true;
  }

  if (
    userRole === ROLES.FINANCE &&
    [
      '/finance',
      '/debt',
      '/payroll',
      '/hospital-invoices',
      '/payroll-kpi',
      '/daily-meal-report',
      '/kitchen-cost-report',
      '/supplier-payables',
      '/food-cost',
      '/hr/kpi-bonus',
    ].includes(item.path)
  ) {
    return true;
  }

  if (
    (userRole === ROLES.CHEF || userRole === ROLES.QA || userRole === ROLES.WAREHOUSE) &&
    (item.path === '/dishes' || item.path === '/dishes-bom' || item.path === '/menu-manager')
  ) {
    return true;
  }

  if (
    (userRole === ROLES.FINANCE || userRole === ROLES.WAREHOUSE) &&
    (item.path === '/purchase-receipts' || item.path === '/warehouse')
  ) {
    return true;
  }

  if (
    userRole === ROLES.MANAGER &&
    [
      '/approvals',
      '/recruitment',
      '/hr/shift-planner',
      '/hr/overtime',
      '/hr/skill-matrix',
      '/hr/kpi-evaluation',
      '/hr/kpi-bonus',
      '/hr/attendance',
      '/payroll',
      '/payroll-kpi',
    ].includes(item.path)
  ) {
    return true;
  }

  return false;
}