import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase'; // Thay đổi đường dẫn nếu cần
import { toast } from 'sonner';

export const useSupplierDebts = (statusFilter = 'ALL') => {
  return useQuery({
    queryKey: ['supplier_debts', statusFilter],
    queryFn: async () => {
      // Join với bảng suppliers và purchase_orders
      let query = supabase
        .from('supplier_debts')
        .select(`
          id, amount, paid_amount, status, created_at, note,
          po_id,
          supplier_id,
          suppliers ( supplier_name, phone ),
          purchase_orders ( po_code, order_date )
        `)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'ALL') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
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
      toast.success('Ghi nhận thanh toán thành công!');
      queryClient.invalidateQueries({ queryKey: ['supplier_debts'] });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};
