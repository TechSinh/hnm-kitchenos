import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { ERPContext } from './erpContextValue';
import { subscribeWithRetry } from '../lib/realtimeRetry';
import { toast } from 'sonner';
const DEFAULT_INGREDIENT_PRICES = {
  thit_nac: { name: 'Thịt nạc vai', price: 105000, unit: 'kg' },
  thit_ba_chi: { name: 'Thịt ba chỉ', price: 120000, unit: 'kg' },
  bo: { name: 'Thịt bò', price: 260000, unit: 'kg' },
  ga: { name: 'Thịt gà', price: 75000, unit: 'kg' },
  tom: { name: 'Tôm thẻ', price: 170000, unit: 'kg' },
  ca: { name: 'Cá basa', price: 60000, unit: 'kg' },
  dau_phu: { name: 'Đậu phụ', price: 30000, unit: 'kg' },
  trung: { name: 'Trứng gà', price: 55000, unit: 'quả' },
  rau: { name: 'Rau củ', price: 20000, unit: 'kg' },
  gao: { name: 'Gạo tẻ', price: 17000, unit: 'kg' },
  gia_vi: { name: 'Gia vị', price: 40000, unit: 'kg' },
  cafe_hat: { name: 'Cà phê hạt', price: 250000, unit: 'kg' },
  sua_dac: { name: 'Sữa đặc', price: 25000, unit: 'lon' },
  tra_tui_loc: { name: 'Trà túi lọc', price: 150000, unit: 'kg' },
  dao_ngam: { name: 'Đào ngâm', price: 80000, unit: 'kg' },
  cam_tuoi: { name: 'Cam tươi', price: 35000, unit: 'kg' },
  duong: { name: 'Đường cát', price: 22000, unit: 'kg' },
  da_vien: { name: 'Đá viên', price: 5000, unit: 'kg' },
  canh: { name: 'Rau nấu canh', price: 15000, unit: 'kg' },
};

export const ERPProvider = ({ children }) => {
  const [ingredientPrices, setIngredientPrices] = useState(DEFAULT_INGREDIENT_PRICES);
  const [dishes, setDishes] = useState([]);
  const [batches, setBatches] = useState([]);

  const fetchAllData = useCallback(async () => {
    try {
      // Chưa đăng nhập (trang login, kiosk) thì anon không có quyền đọc 3 bảng này: bỏ qua thay vì sinh lỗi permission denied.
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const today = new Date().toISOString().split('T')[0];
      const [resIng, resDishes, resBatches] = await Promise.allSettled([
        supabase
          .from('hnm_ingredients')
          .select('ingredient_id, item_name, standard_price, unit')
          .limit(1000),
        supabase
          .from('hnm_dishes')
          .select('*')
          .eq('status', 'ACTIVE')
          .limit(500),
        supabase
          .from('production_batches')
          .select('*')
          .eq('batch_date', today)
          .limit(200),
      ]);

      if (resIng.status === 'fulfilled' && resIng.value.data) {
        const mappedPrices = {};
        resIng.value.data.forEach((item) => {
          const key = item.ingredient_id;
          if (!key) return;
          mappedPrices[key] = {
            name: item.item_name || key,
            price: Number(item.standard_price) || 0,
            unit: item.unit || 'kg',
          };
        });
        setIngredientPrices((prev) => ({ ...prev, ...mappedPrices }));
      }

      if (resDishes.status === 'fulfilled' && resDishes.value.data) {
        setDishes(resDishes.value.data);
      }

      if (resBatches.status === 'fulfilled' && resBatches.value.data) {
        setBatches(resBatches.value.data);
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu ERP toàn cục:', err);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
    // Tải lại khi phiên sẵn sàng (đăng nhập hoặc khôi phục phiên sau khi mở trang).
    const { data: authSub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') fetchAllData();
    });

    const unsubscribe = subscribeWithRetry(
      () =>
        supabase
          .channel('erp-live-sync-v2')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'hnm_ingredients' },
            () => fetchAllData()
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'hnm_dishes' },
            () => fetchAllData()
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'production_batches' },
            () => fetchAllData()
          ),
      { label: 'ERP realtime', onReconnect: fetchAllData }
    );

    return () => {
      authSub.subscription.unsubscribe();
      unsubscribe();
    };
  }, [fetchAllData]);

const updateIngredientPrice = async (id, newPrice) => {
  const numericPrice = Number(newPrice) || 0;
  const prevItem = ingredientPrices[id]; // 👈 Lưu giá trị cũ để rollback

  // 1. Optimistic update (hiển thị ngay cho mượt)
  setIngredientPrices((prev) => ({
    ...prev,
    [id]: { ...prev[id], price: numericPrice },
  }));

  // 2. Ghi DB
  const { error } = await supabase
    .from('hnm_ingredients')
    .update({ standard_price: numericPrice })
    .eq('ingredient_id', id);

  // 3. Nếu lỗi → ROLLBACK về giá cũ + báo cho user
  if (error) {
    setIngredientPrices((prev) => {
      const next = { ...prev };
      if (prevItem) {
        next[id] = { ...prevItem }; // khôi phục nguyên item
      } else {
        delete next[id]; // trước đó không có → xóa key vừa thêm
      }
      return next;
    });
    console.error('Lỗi cập nhật giá hnm_ingredients:', error);
    toast.error(`Không lưu được giá "${prevItem?.name || id}": ${error.message}`);
    throw error; // để nơi gọi biết mà xử lý (VD: giữ form mở)
  }
};
  const posMenu = useMemo(() => {
    if (dishes.length === 0) return [];

    return dishes.map((dish) => {
      const dishName = dish.dish_name || dish.name || '';
      const deliveredBatches = batches.filter(
        (b) => b.dish_name === dishName && b.status === 'DELIVERED'
      );
      const totalStock = deliveredBatches.reduce((sum, b) => sum + (b.delivered_qty || 0), 0);

      return {
        id: dish.id || dish.dish_id,
        name: dishName,
        price: Number(dish.standard_price ?? dish.selling_price ?? 0),
        cat: dish.category,
        stock: totalStock,
        keywords: dishName.toLowerCase(),
      };
    });
  }, [dishes, batches]);

  return (
    <ERPContext.Provider
      value={{
        ingredientPrices,
        updateIngredientPrice,
        posMenu,
        refreshAll: fetchAllData,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};