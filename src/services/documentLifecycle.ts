// src/services/documentLifecycle.ts

import { supabase } from '@/lib/supabase';
import type {
  CreateDraftInput,
  DocumentRecord,
  LifecycleResult,
  AuditLogRecord,
  LedgerReconciliationRecord,
} from '@/types/document';

/** 
 * Sinh idempotency key client-side (UUID v4).
 * Dùng để chống double-click hoặc gửi request trùng lặp.
 */
export function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// ==========================================
// PHASE 2: DOCUMENT LIFECYCLE (CORE)
// ==========================================

export async function createDraft(input: CreateDraftInput): Promise<string> {
  const { data, error } = await supabase.rpc('create_draft_document', {
    p_document_number: input.documentNumber,
    p_document_type:   input.documentType,
    p_branch_id:       input.branchId,
    p_user_id:         input.userId,
    p_lines:           input.lines,
    p_currency:        input.currency ?? 'VND',
    p_metadata:        input.metadata ?? {},
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function postDocument(args: {
  documentId: string;
  userId: string;
  branchId: string;
  idempotencyKey?: string;
}): Promise<LifecycleResult> {
  const idempotency_key = args.idempotencyKey ?? newIdempotencyKey();
  const { data, error } = await supabase.rpc('post_document', {
    p_document_id:     args.documentId,
    p_idempotency_key: idempotency_key,
    p_user_id:         args.userId,
    p_branch_id:       args.branchId,
  });
  if (error) throw new Error(error.message);
  return data as LifecycleResult;
}

export async function reverseDocument(args: {
  documentId: string;
  reason: string;
  userId: string;
  branchId: string;
  idempotencyKey?: string;
}): Promise<LifecycleResult> {
  const idempotency_key = args.idempotencyKey ?? newIdempotencyKey();
  const { data, error } = await supabase.rpc('reverse_document', {
    p_document_id:     args.documentId,
    p_reason:          args.reason,
    p_idempotency_key: idempotency_key,
    p_user_id:         args.userId,
    p_branch_id:       args.branchId,
  });
  if (error) throw new Error(error.message);
  return data as LifecycleResult;
}

export async function fetchDocument(documentId: string): Promise<DocumentRecord> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('document_id', documentId)
    .single();
  if (error) throw new Error(error.message);
  return data as DocumentRecord;
}

// ==========================================
// PHASE 3: ENTERPRISE EXTENSIONS
// ==========================================

export async function submitForApproval(args: {
  documentId: string;
  userId: string;
  branchId: string;
}): Promise<{ success: boolean; status: string }> {
  const { data, error } = await supabase.rpc('submit_for_approval', {
    p_document_id: args.documentId,
    p_user_id:     args.userId,
    p_branch_id:   args.branchId,
  });
  if (error) throw new Error(error.message);
  return data as { success: boolean; status: string };
}

export async function rejectDocument(args: {
  documentId: string;
  reason: string;
  userId: string;
  branchId: string;
}): Promise<{ success: boolean; status: string }> {
  const { data, error } = await supabase.rpc('reject_document', {
    p_document_id: args.documentId,
    p_reason:      args.reason,
    p_user_id:     args.userId,
    p_branch_id:   args.branchId,
  });
  if (error) throw new Error(error.message);
  return data as { success: boolean; status: string };
}

export async function fetchAuditLogs(documentId: string): Promise<AuditLogRecord[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .eq('record_id', documentId)
    .eq('table_name', 'documents')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data as AuditLogRecord[];
}

export async function fetchReconciliation(branchId: string): Promise<LedgerReconciliationRecord[]> {
  const { data, error } = await supabase
    .from('v_ledger_reconciliation')
    .select('*')
    .eq('branch_id', branchId)
    .order('account_code', { ascending: true });
  if (error) throw new Error(error.message);
  return data as LedgerReconciliationRecord[];
}

// ==========================================
// PHASE 4: PERIOD CLOSING (MỚI BỔ SUNG)
// ==========================================

/**
 * Khóa sổ kỳ kế toán. Sau khi khóa, mọi hành động Post/Reverse trong tháng đó sẽ bị chặn.
 */
export async function closePeriod(args: {
  branchId: string;
  year: number;
  month: number;
  userId: string;
}): Promise<{ success: boolean; status: string }> {
  const { data, error } = await supabase.rpc('close_accounting_period', {
    p_branch_id: args.branchId,
    p_year:      args.year,
    p_month:     args.month,
    p_user_id:   args.userId,
  });
  if (error) throw new Error(error.message);
  return data as { success: boolean; status: string };
}