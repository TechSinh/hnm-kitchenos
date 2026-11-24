// src/lib/roles.ts
export const ROLES = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  KETOAN: 'KETOAN',
  FINANCE: 'FINANCE',
  BEP: 'BEP',
  KHO: 'KHO',
  // Aliases (để hỗ trợ code cũ dùng CHEF/QA)
  CHEF: 'CHEF',
  QA: 'QA',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];