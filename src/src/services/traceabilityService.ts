import { supabase } from '../lib/supabase';

export interface TraceForwardRow {
  input_batch_code: string;
  ingredient_name: string;
  supplier_name: string;
  receipt_code: string;
  receipt_date: string;
  production_code: string;
  production_date: string;
  dish_name: string;
  quantity_used: number;
  input_unit: string;
  delivery_code: string;
  delivery_date: string;
  destination: string;
  temperature_out: number;
  temperature_arrival: number;
  time_out: string;
  time_arrival: string;
  delivery_quantity: number;
  delivery_unit: string;
}

export interface TraceBackwardRow {
  delivery_code: string;
  delivery_date: string;
  dish_name: string;
  production_code: string;
  input_batch_code: string;
  input_ingredient: string;
  supplier_name: string;
  receipt_code: string;
  receipt_date: string;
  manufacturer_lot: string;
  quantity_used: number;
  input_unit: string;
}

export interface RecallCandidateRow {
  delivery_code: string;
  delivery_date: string;
  destination: string;
  dish_name: string;
  affected_quantity: number;
  affected_unit: string;
  status: string;
}

export async function traceForward(pBatchCode: string): Promise<TraceForwardRow[]> {
  const { data, error } = await supabase.rpc('fn_trace_forward', { p_batch_code: pBatchCode });
  if (error) {
    throw new Error(error.message);
  }
  return (data || []) as TraceForwardRow[];
}

export async function traceBackward(pDeliveryCode: string): Promise<TraceBackwardRow[]> {
  const { data, error } = await supabase.rpc('fn_trace_backward', { p_delivery_code: pDeliveryCode });
  if (error) {
    throw new Error(error.message);
  }
  return (data || []) as TraceBackwardRow[];
}

export async function recallCandidates(pBatchCode: string): Promise<RecallCandidateRow[]> {
  const { data, error } = await supabase.rpc('fn_recall_candidates', { p_batch_code: pBatchCode });
  if (error) {
    throw new Error(error.message);
  }
  return (data || []) as RecallCandidateRow[];
}

export async function consumeBatch(
  pBatchCode: string,
  pQuantity: number,
  pReferenceType: string,
  pReferenceId: string,
  pPerformedBy: string,
  pNote: string
): Promise<string> {
  const { data, error } = await supabase.rpc('fn_consume_batch', {
    p_batch_code: pBatchCode,
    p_quantity: pQuantity,
    p_reference_type: pReferenceType,
    p_reference_id: pReferenceId,
    p_performed_by: pPerformedBy,
    p_note: pNote,
  });
  if (error) {
    throw new Error(error.message);
  }
  return data as string;
}