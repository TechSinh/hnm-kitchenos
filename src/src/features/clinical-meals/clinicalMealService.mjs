/**
 * @file clinicalMealService.mjs
 * @description Business logic giao tiếp Supabase cho y lệnh suất ăn bệnh lý
 */

import { supabase } from '../../lib/supabase';

// Lấy danh sách y lệnh theo ngày và mốc giờ
export async function fetchClinicalOrders(date, session = null) {
  let query = supabase
    .from('hnm_therapeutic_orders')
    .select('*')
    .eq('order_date', date)
    .order('department_code', { ascending: true });

  if (session && session !== 'ALL') {
    query = query.eq('meal_session', session);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Lỗi tải y lệnh lâm sàng: ${error.message}`);
  return data || [];
}

// Cập nhật trạng thái hoặc số lượng y lệnh (có kiểm tra giờ khóa sổ)
export async function updateClinicalOrder(orderId, updates) {
  const { data, error } = await supabase
    .from('hnm_therapeutic_orders')
    .update(updates)
    .eq('id', orderId)
    .select()
    .single();

  if (error) throw new Error(`Lỗi cập nhật y lệnh: ${error.message}`);
  return data;
}

// Đồng bộ y lệnh sang hàng đợi sản xuất của Bếp B1
export async function syncOrdersToB1Kitchen(date, session) {
  const { error } = await supabase.rpc('fn_sync_clinical_orders_to_kitchen', {
    p_order_date: date,
    p_meal_session: session
  });

  if (error) throw new Error(`Lỗi đồng bộ sang Bếp B1: ${error.message}`);
  return true;
}