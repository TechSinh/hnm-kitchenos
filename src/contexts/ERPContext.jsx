import React, { useState, useEffect } from 'react';
import { isMockDataEnabled, supabase } from '../lib/supabase';
import { ERPContext } from './erpContextValue';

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
  canh: { name: 'Rau nấu canh', price: 15000, unit: 'kg' }
};

export const ERPProvider = ({ children }) => {
  const [ingredientPrices, setIngredientPrices] = useState(DEFAULT_INGREDIENT_PRICES);
  const [dishes, setDishes] = useState([]);
  const [batches, setBatches] = useState([]);

  const fetchAllData = async () => {
    if (isMockDataEnabled) return;
    try {
      // 🟢 Sử dụng Promise.allSettled để nếu 1 bảng lỗi, các bảng khác vẫn tải được
      const results = await Promise.allSettled([
        // 🟢 ĐÃ THÊM .limit() ĐỂ CHỐNG TRÀN RAM NẾU DATA LỚN
        supabase.from('ingredients').select('*').limit(500),
        supabase.from('dishes').select('*').eq('status', 'ACTIVE').limit(500),
        supabase.from('production_batches').select('*').eq('batch_date', new Date().toISOString().split('T')[0]).limit(100)
      ]);

      const [resIng, resDishes, resBatches] = results;

      // 1. Đồng bộ Nguyên liệu
      if (resIng.status === 'fulfilled' && resIng.value.data) {
        const mappedPrices = {};
        resIng.value.data.forEach(item => {
          const key = item.ingredient_code || item.ingredient_id;
          mappedPrices[key] = { name: item.item_name, price: item.standard_price, unit: item.unit };
        });
        setIngredientPrices(prev => ({ ...prev, ...mappedPrices }));
      }

      // 2. Đồng bộ Món ăn & Mẻ nấu
      if (resDishes.status === 'fulfilled' && resDishes.value.data) {
        setDishes(resDishes.value.data);
      } else {
        console.warn("Không tải được bảng dishes, có thể bảng trống hoặc thiếu cột.");
      }

      if (resBatches.status === 'fulfilled' && resBatches.value.data) {
        setBatches(resBatches.value.data);
      }

    } catch (err) {
      console.error("Lỗi tải dữ liệu ERP toàn cục:", err);
    }
  };

  useEffect(() => {
    if (isMockDataEnabled) return undefined;
    fetchAllData();

    // THIẾT LẬP SUPABASE REALTIME
    const channel = supabase.channel('erp-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ingredients' }, () => fetchAllData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dishes' }, () => fetchAllData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'production_batches' }, () => fetchAllData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const updateIngredientPrice = async (id, newPrice) => {
    // Optimistic UI Update
    setIngredientPrices(prev => ({
      ...prev,
      [id]: { ...prev[id], price: Number(newPrice) }
    }));
    // Ghi xuống Supabase
    if (!isMockDataEnabled) {
      await supabase.from('ingredients').update({ standard_price: Number(newPrice) }).eq('ingredient_code', id);
    }
  };

  // Tính toán POS Menu dựa trên số lượng B1 đã giao và số lượng đã bán
  const posMenu = React.useMemo(() => {
    if (dishes.length === 0) return []; 

    return dishes.map(dish => {
      // Tìm các mẻ nấu của món này đã giao
      const deliveredBatches = batches.filter(b => b.dish_name === dish.name && b.status === 'DELIVERED');
      const totalStock = deliveredBatches.reduce((sum, b) => sum + (b.delivered_qty || 0), 0);

      return {
        id: dish.id,
        name: dish.name,
        price: dish.selling_price,
        cat: dish.category,
        stock: totalStock,
        keywords: dish.name.toLowerCase() 
      };
    });
  }, [dishes, batches]);

  return (
    <ERPContext.Provider value={{ 
      ingredientPrices, 
      updateIngredientPrice, 
      posMenu, 
      refreshAll: fetchAllData 
    }}>
      {children}
    </ERPContext.Provider>
  );
};