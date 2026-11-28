// src/lib/roles.ts
export const ROLES = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  FINANCE: 'FINANCE',
  WAREHOUSE: 'WAREHOUSE',
  CHEF: 'CHEF',
  CASHIER: 'CASHIER',
  QA: 'QA',
  COURIER: 'COURIER',
  VIEWER: 'VIEWER',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

const ROLE_ALIASES: Record<string, Role> = {
  ADMIN: ROLES.ADMIN,
  'QUẢN TRỊ VIÊN': ROLES.ADMIN,
  MANAGER: ROLES.MANAGER,
  FINANCE: ROLES.FINANCE,
  KETOAN: ROLES.FINANCE,
  ACCOUNTANT: ROLES.FINANCE,
  WAREHOUSE: ROLES.WAREHOUSE,
  KHO: ROLES.WAREHOUSE,
  CHEF: ROLES.CHEF,
  BEP: ROLES.CHEF,
  CASHIER: ROLES.CASHIER,
  QA: ROLES.QA,
  COURIER: ROLES.COURIER,
  VIEWER: ROLES.VIEWER,
};

export function normalizeRole(rawRole?: string | null): Role {
  const key = String(rawRole || '').trim().toUpperCase();
  return ROLE_ALIASES[key] || ROLES.VIEWER;
}

export const WRITE_ROLES: Role[] = [
  ROLES.ADMIN,
  ROLES.MANAGER,
  ROLES.FINANCE,
  ROLES.WAREHOUSE,
  ROLES.CHEF,
  ROLES.CASHIER,
  ROLES.QA,
  ROLES.COURIER,
];

export function canWriteRole(rawRole?: string | null): boolean {
  return WRITE_ROLES.includes(normalizeRole(rawRole));
}

export function isAdminRole(rawRole?: string | null): boolean {
  return normalizeRole(rawRole) === ROLES.ADMIN;
}

export function hasAnyRole(
  rawRole: string | null | undefined,
  allowedRoles?: string[] | null
): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  const userRole = normalizeRole(rawRole);
  const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r));
  return normalizedAllowed.includes(userRole);
}