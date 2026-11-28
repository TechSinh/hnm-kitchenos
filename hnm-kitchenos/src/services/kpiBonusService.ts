import { supabase } from '../lib/supabase';

export interface KPIPeriod {
  period_id: string;
  period_code: string;
  period_name: string;
  period_type: 'MONTH' | 'QUARTER' | 'YEAR';
  start_date: string;
  end_date: string;
  status: 'OPEN' | 'EVALUATING' | 'SETTLED' | 'LOCKED';
  revenue_base: number;
  fund_rate: number;
  fund_min_amount: number;
  amount_from_rate: number;
  fund_amount: number;
  settled_by: string | null;
  settled_at: string | null;
  unlocked_by: string | null;
  unlocked_at: string | null;
  unlock_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface KPIEmployeeScore {
  score_id: string;
  period_id: string;
  employee_id: string;
  employee_name: string;
  employee_role: string | null;
  total_score: number;
  max_score: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  bonus_eligible: boolean;
  bonus_amount: number;
  incidents_count: number;
  evaluated_at: string | null;
}

export interface KPIIncident {
  incident_id: string;
  incident_code: string;
  period_id: string | null;
  employee_id: string | null;
  employee_name: string | null;
  incident_type: string;
  severity: string;
  description: string | null;
  related_batch_code: string | null;
  penalty_points: number;
  occurred_at: string;
  status: string;
}

export interface BonusPayout {
  payout_id: string;
  payout_code: string;
  period_id: string;
  employee_id: string;
  employee_name: string;
  amount: number;
  paid_at: string;
  status: string;
}

export interface FundSummary {
  period_id: string;
  period_code: string;
  period_name: string;
  period_type: string;
  start_date: string;
  end_date: string;
  status: string;
  revenue_base: number;
  fund_rate: number;
  amount_from_rate: number;
  fund_min_amount: number;
  fund_amount: number;
  settled_at: string | null;
  unlocked_at: string | null;
  unlock_reason: string | null;
  evaluated_count: number;
  incidents_count: number;
  paid_total: number;
  remaining: number;
}

export async function listPeriods(): Promise<KPIPeriod[]> {
  const { data, error } = await supabase
    .from('hnm_kpi_periods')
    .select('*')
    .order('start_date', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as KPIPeriod[];
}

export async function getFundSummary(): Promise<FundSummary[]> {
  const { data, error } = await supabase
    .from('v_kpi_fund_summary')
    .select('*')
    .order('start_date', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as FundSummary[];
}

export async function createPeriod(input: {
  period_name: string;
  period_type: 'MONTH' | 'QUARTER' | 'YEAR';
  start_date: string;
  end_date: string;
  revenue_base: number;
  fund_rate: number;
  fund_min_amount: number;
}): Promise<KPIPeriod> {
  const { data, error } = await supabase
    .from('hnm_kpi_periods')
    .insert({
      period_name: input.period_name,
      period_type: input.period_type,
      start_date: input.start_date,
      end_date: input.end_date,
      revenue_base: input.revenue_base,
      fund_rate: input.fund_rate,
      fund_min_amount: input.fund_min_amount,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as KPIPeriod;
}

export async function calculateFund(
  periodId: string,
  revenue?: number,
  rate?: number,
  minFixed?: number
) {
  const { data, error } = await supabase.rpc('fn_bonus_fund_calculate', {
    p_period_id: periodId,
    p_revenue: revenue ?? null,
    p_rate: rate ?? null,
    p_min_fixed: minFixed ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function settlePeriod(periodId: string) {
  const { data, error } = await supabase.rpc('fn_bonus_fund_settle', {
    p_period_id: periodId,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function unlockPeriod(periodId: string, reason: string) {
  const { data, error } = await supabase.rpc('fn_bonus_fund_unlock', {
    p_period_id: periodId,
    p_reason: reason,
    p_force_role: null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function calculateEmployeeScore(
  periodId: string,
  employeeId: string,
  employeeName?: string,
  employeeRole?: string
) {
  const { data, error } = await supabase.rpc('fn_kpi_calculate_employee_score', {
    p_period_id: periodId,
    p_employee_id: employeeId,
    p_employee_name: employeeName ?? null,
    p_employee_role: employeeRole ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function listScores(periodId: string): Promise<KPIEmployeeScore[]> {
  const { data, error } = await supabase
    .from('hnm_kpi_employee_scores')
    .select('*')
    .eq('period_id', periodId)
    .order('total_score', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []) as KPIEmployeeScore[];
}

export async function listIncidents(periodId?: string): Promise<KPIIncident[]> {
  let query = supabase
    .from('hnm_kpi_incidents')
    .select('*')
    .order('occurred_at', { ascending: false });
  if (periodId) {
    query = query.eq('period_id', periodId);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data || []) as KPIIncident[];
}

export async function createIncident(input: {
  period_id: string;
  employee_id: string;
  employee_name: string;
  incident_type: string;
  severity: string;
  description: string;
  penalty_points: number;
  related_batch_code?: string;
}) {
  const { data, error } = await supabase
    .from('hnm_kpi_incidents')
    .insert({
      period_id: input.period_id,
      employee_id: input.employee_id,
      employee_name: input.employee_name,
      incident_type: input.incident_type,
      severity: input.severity,
      description: input.description,
      penalty_points: input.penalty_points,
      related_batch_code: input.related_batch_code || null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function createPayout(input: {
  period_id: string;
  employee_id: string;
  employee_name: string;
  amount: number;
}): Promise<BonusPayout> {
  const { data, error } = await supabase
    .from('hnm_bonus_payouts')
    .insert({
      period_id: input.period_id,
      employee_id: input.employee_id,
      employee_name: input.employee_name,
      amount: input.amount,
      status: 'PENDING',
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as BonusPayout;
}

export function formatVND(n: number | null | undefined): string {
  if (n === null || n === undefined) return '—';
  return new Intl.NumberFormat('vi-VN', {
    style: 'decimal',
    maximumFractionDigits: 0,
  }).format(n) + ' VNĐ';
}