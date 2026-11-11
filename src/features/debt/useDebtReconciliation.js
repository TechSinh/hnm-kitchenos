import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export const useSupplierDebts = (statusFilter = 'ALL') => {
  return useQuery({
    queryKey: ['supplier_debts', statusFilter],
    queryFn: async () => {
      let query = supabase
        .from('supplier_debts')
        .select(`
          id, supplier_id, po_id, amount, paid_amount, status, note, created_at,
          suppliers!fk_supplier_debts_supplier ( supplier_name, phone ),
          purchase_orders!fk_supplier_debts_po ( po_code, order_date )
        `)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'ALL') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) {
        console.error("Lỗi fetch debts:", error);
        throw new Error(error.message);
      }
      return data;
    },
  });
};

export const useRecordPayment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload) => {
      const { data, error } = await supabase.rpc('fn_record_supplier_payment', {
        p_debt_id: payload.debtId,
        p_amount: payload.amount,
        p_method: payload.method,
        p_note: payload.note,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success('Đã ghi nhận thanh toán thành công!');
      queryClient.invalidateQueries({ queryKey: ['supplier_debts'] });
    },
    onError: (error) => {
      toast.error(error.message || 'Có lỗi xảy ra khi thanh toán');
    },
  });
};