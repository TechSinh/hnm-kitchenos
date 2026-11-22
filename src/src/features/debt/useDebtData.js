// src/features/debt/useDebtData.js
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { calculateDebtStatus } from '../../utils/debtCalculator';

export function useDebtData() {
  const [loading, setLoading] = useState(true);
  const [pos, setPos] = useState([]);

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
      const { error } = await supabase.from('supplier_payments').insert([paymentData]);
      if (error) throw error;
      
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