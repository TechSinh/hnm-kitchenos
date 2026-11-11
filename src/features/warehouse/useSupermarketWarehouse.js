// src/features/warehouse/useSupermarketWarehouse.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { validateTransactionForm } from '../../utils/inventoryHelper';

// Hàm gọi API (tách riêng để dễ đọc)
const fetchWarehouseData = async () => {
  const [prodRes, supRes, transRes] = await Promise.all([
    supabase.from('products').select('id, name, sku, stock_quantity, unit').order('name'),
    supabase.from('suppliers').select('supplier_id, supplier_name').order('supplier_name'),
    supabase.from('hnm_inventory_transactions').select(`
      *, products (name, unit, sku), suppliers (supplier_name)
    `).order('created_at', { ascending: false }).limit(100)
  ]);

  if (prodRes.error) throw prodRes.error;
  if (supRes.error) throw supRes.error;
  if (transRes.error) throw transRes.error;

  return {
    products: prodRes.data || [],
    suppliers: supRes.data || [],
    transactions: transRes.data || []
  };
};

export function useSupermarketWarehouse() {
  const queryClient = useQueryClient();

  // 🟢 TỰ ĐỘNG FETCH VỚI CACHE & RETRY
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['supermarket-warehouse'],
    queryFn: fetchWarehouseData,
    staleTime: 5 * 60 * 1000, // Dữ liệu được coi là "mới" trong 5 phút
  });

  // 🟢 MUTATION CHO VIỆC THÊM MỚI PHIẾU
  const mutation = useMutation({
    mutationFn: async (formData) => {
      // 1. Validate
      const check = validateTransactionForm(formData);
      if (!check.isValid) throw new Error(check.message);

      // 2. Insert DB
      const { error: insertError } = await supabase.from('hnm_inventory_transactions').insert([{
        product_id: formData.product_id,
        transaction_type: formData.transaction_type,
        quantity: Number(formData.quantity),
        note: formData.note,
        supplier_id: formData.transaction_type === 'IN' ? formData.supplier_id : null
      }]);

      if (insertError) throw insertError;
      return formData.transaction_type;
    },
    onSuccess: (transactionType) => {
      toast.success(`Đã lập phiếu ${transactionType === 'IN' ? 'NHẬP' : 'XUẤT'} kho thành công!`);
      // 🟢 TỰ ĐỘNG LÀM MỚI DỮ LIỆU (Thay vì gọi fetchData thủ công)
      queryClient.invalidateQueries({ queryKey: ['supermarket-warehouse'] });
    },
    onError: (err) => {
      toast.error("Lỗi lập phiếu: " + err.message);
    }
  });

  // Hàm lọc lịch sử giao dịch (giữ nguyên logic)
  const getFilteredTransactions = (searchTerm) => {
    const transactions = data?.transactions || [];
    if (!searchTerm) return transactions;
    
    const term = searchTerm.toLowerCase();
    return transactions.filter(t => 
      t.products?.name?.toLowerCase().includes(term) ||
      t.products?.sku?.includes(term) ||
      t.suppliers?.supplier_name?.toLowerCase().includes(term) ||
      t.note?.toLowerCase().includes(term)
    );
  };

  return { 
    loading: isLoading, 
    error: isError ? error : null,
    products: data?.products || [], 
    suppliers: data?.suppliers || [], 
    transactions: data?.transactions || [], 
    submitTransaction: mutation.mutateAsync, // Chuyển sang mutateAsync để UI có thể await
    isSubmitting: mutation.isPending,
    getFilteredTransactions 
  };
}