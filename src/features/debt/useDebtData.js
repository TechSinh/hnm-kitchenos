// src/features/debt/useDebtData.js
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { newIdempotencyKey } from '../../lib/idempotency';
import { toast } from 'sonner';
import { calculateDebtStatus } from '../../utils/debtCalculator';

export function useDebtData() {
  const [loading, setLoading] = useState(true);
  const [pos, setPos] = useState([]);
  const paymentRequest = useRef(null);

  const fetchDebtData = async () => {
    setLoading(true);
    try {
      // 1. Fetch dữ liệu song song
      const [poRes, payRes, payableRes] = await Promise.all([
        supabase.from('purchase_orders').select(`*, suppliers (supplier_name, phone)`).order('created_at', { ascending: false }),
        supabase.from('supplier_payments').select('*'),
        supabase.from('supplier_payables').select('po_id, supplier_id, amount, status')
      ]);

      if (poRes.error) throw poRes.error;
      if (payRes.error) throw payRes.error;
      // Lỗi bảng payables có thể bỏ qua nếu chưa migration
      if (payableRes.error) console.warn('Bảng payables chưa có:', payableRes.error.message);

      // 2. Tính toán số liệu bằng hàm Utils
      const calculatedPOs = calculateDebtStatus(
        poRes.data || [], 
        payRes.data || [], 
        payableRes.data || []
      );

      // 3. Bổ sung thông tin nhà cung cấp vào kết quả
      const finalData = calculatedPOs.map(po => ({
        ...po,
        supplier_name: po.suppliers?.supplier_name || 'Không xác định',
        supplier_phone: po.suppliers?.phone || 'Chưa có SĐT'
      }));

      setPos(finalData);
    } catch (err) {
      console.error("Lỗi tải dữ liệu:", err.message);
      toast.error("Không thể tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const savePayment = async (paymentData) => {
    try {
      // Gửi lại cùng một khoản (ví dụ sau lỗi mạng) dùng lại khóa cũ để máy chủ không ghi trùng
      const signature = JSON.stringify([
        paymentData.po_id,
        paymentData.supplier_id,
        paymentData.amount,
        paymentData.payment_method,
        paymentData.notes,
      ]);
      if (paymentRequest.current?.signature !== signature) {
        paymentRequest.current = { signature, key: newIdempotencyKey() };
      }

      const { error } = await supabase.rpc('fn_record_po_supplier_payment', {
        p_po_id: String(paymentData.po_id ?? ''),
        p_supplier_id: paymentData.supplier_id || null,
        p_amount: paymentData.amount,
        p_payment_method: paymentData.payment_method || null,
        p_notes: paymentData.notes || null,
        p_idempotency_key: paymentRequest.current.key,
      });
      if (error) throw error;
      paymentRequest.current = null;
      
      toast.success("Đã ghi nhận thanh toán thành công!");
      await fetchDebtData(); // Tải lại dữ liệu sau khi thanh toán
      return { success: true };
    } catch (err) {
      toast.error("Lỗi khi lưu thanh toán: " + err.message);
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    fetchDebtData();
  }, []);

  return { pos, loading, fetchDebtData, savePayment };
}