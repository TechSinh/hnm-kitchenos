// src/types/document.ts

// ==========================================
// PHASE 2 & 3: DOCUMENT LIFECYCLE & APPROVAL
// ==========================================

export type DocumentStatus = 
  | 'DRAFT' 
  | 'PENDING_APPROVAL' 
  | 'APPROVED' 
  | 'POSTED' 
  | 'REVERSED' 
  | 'REJECTED';

export interface DocumentRecord {
  document_id: string;
  document_number: string;
  document_type: string;
  branch_id: string;
  user_id: string;
  status: DocumentStatus;
  posting_date: string | null;
  posted_at: string | null;
  posted_by: string | null;
  reversed_at: string | null;
  reversed_by: string | null;
  reversed_by_document_id: string | null;
  reversal_of_document_id: string | null;
  reversal_reason: string | null;
  total_amount: number;
  currency: string;
  // Metadata chứa rejected_reason và rejected_by (từ Phase 3)
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface DocumentLineInput {
  account_code: string;
  description?: string;
  debit_amount?: number;
  credit_amount?: number;
  metadata?: Record<string, unknown>;
}

export interface CreateDraftInput {
  documentNumber: string;
  documentType: string;
  branchId: string;
  userId: string;
  lines: DocumentLineInput[];
  currency?: string;
  metadata?: Record<string, unknown>;
}

export interface LifecycleResult {
  success: boolean;
  document_id: string;
  status: DocumentStatus;
  reversal_document_id?: string;
}

export interface AuditLogRecord {
  log_id: string;
  table_name: string;
  record_id: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  changed_by: string | null;
  created_at: string;
}

export interface LedgerReconciliationRecord {
  branch_id: string;
  account_code: string;
  total_debit: number;
  total_credit: number;
  balance: number;
}

// ==========================================
// PHASE 4: PERIOD CLOSING
// ==========================================

export interface AccountingPeriod {
  period_id: string;
  branch_id: string;
  year: number;
  month: number;
  status: 'OPEN' | 'CLOSED';
  closed_at: string | null;
}

// ==========================================
// PHASE 7: ROLE-BASED ACCESS CONTROL (RBAC)
// ==========================================

export type UserRole = 'ADMIN' | 'MANAGER' | 'ACCOUNTANT' | 'VIEWER';

export interface UserRecord {
  user_id: string;
  email: string;
  full_name: string;
  branch_id: string;
  role: UserRole;
  created_at?: string;
}