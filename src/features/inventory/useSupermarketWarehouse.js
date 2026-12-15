// src/features/warehouse/useSupermarketWarehouse.js
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export function useSupermarketWarehouse() {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    // 🟢 Đổi key này để xóa cache lỗi cũ
    queryKey: ['supermarket-warehouse-v2'], 
    queryFn: async () => {
      // 1. Lấy sản phẩm
      const prodRes = await supabase.from('hnm_supermarket_items').select('*').order('item_name');
      if (prodRes.error) throw prodRes.error; 
      const products = prodRes.data || [];

      // 2. Lấy lịch sử (Lấy * để tránh lỗi Join)
      const transRes = await supabase
        .from('hnm_supermarket_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      
      // 🟢 Báo lỗi ra màn hình Console nếu có
      if (transRes.error) throw transRes.error; 
      const transactions = transRes.data || [];

      // 3. Tự ghép tên Sản phẩm (Manual Join)
      const mappedTransactions = transactions.map(t => {
        const matchedProduct = products.find(p => p.id === t.product_id);
        return {
          ...t,
          products: {
            name: matchedProduct?.item_name || 'Sản phẩm đã xóa',
            sku: matchedProduct?.item_code || '---',
            unit: matchedProduct?.unit || ''
          }
        };
      });

      // 4. Lấy NCC (Bọc try/catch để không làm sập app)
      let formattedSuppliers = [];
      try {
        const supRes = await supabase.from('suppliers').select('*');
        if (supRes.data) {
          formattedSuppliers = supRes.data.map(s => ({
            supplier_id: s.supplier_id || s.id,
            supplier_name: s.supplier_name || s.name
          }));
        }
      } catch (err) {
        console.warn("Không thể tải NCC", err);
      }

      return {
        products: products.map(p => ({
          id: p.id,
          name: p.item_name,
          sku: p.item_code,
          stock_quantity: p.stock_quantity,
          unit: p.unit
        })),
        suppliers: formattedSuppliers,
        // Ghép tên NCC để cột "Đối tác (NCC)" ở lịch sử có dữ liệu
        transactions: mappedTransactions.map(t => ({
          ...t,
          suppliers: formattedSuppliers.find(s => s.supplier_id === t.supplier_id)
        }))
      };
    }
  });

  const mutation = useMutation({
    mutationFn: async (formData) => {
      const { data, error } = await supabase.rpc('fn_supermarket_transaction_v2', {
        p_product_id: formData.product_id,
        p_supplier_id: formData.transaction_type === 'IN' ? formData.supplier_id : null,
        p_transaction_type: formData.transaction_type,
        p_quantity: Number(formData.quantity),
        p_note: formData.note,
        p_idempotency_key: formData.idempotency_key
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (res, variables) => {
      toast.success(`Đã lập phiếu ${variables.transaction_type === 'IN' ? 'NHẬP' : 'XUẤT'} kho thành công!`);
      // Xóa cache để load lại danh sách mới
      queryClient.invalidateQueries({ queryKey: ['supermarket-warehouse-v2'] });
    },
    onError: (err) => {
      toast.error("Lỗi lập phiếu: " + err.message);
    }
  });

  const getFilteredTransactions = (searchTerm) => {
    const transactions = data?.transactions || [];
    if (!searchTerm) return transactions;
    
    const term = searchTerm.toLowerCase();
    return transactions.filter(t => 
      t.products?.name?.toLowerCase().includes(term) ||
      t.products?.sku?.toLowerCase().includes(term) ||
      t.note?.toLowerCase().includes(term)
    );
  };

  return { 
    loading: isLoading, 
    products: data?.products || [], 
    suppliers: data?.suppliers || [], 
    submitTransaction: mutation.mutateAsync,
    isSubmitting: mutation.isPending,
    getFilteredTransactions,
    error
  };
}