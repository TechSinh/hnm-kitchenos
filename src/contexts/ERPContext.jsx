import React, { createContext, useState, useContext } from 'react';

const ERPContext = createContext();
export const useERP = () => useContext(ERPContext);

export const ERPProvider = ({ children }) => {
  const [ingredientPrices, setIngredientPrices] = useState({
    // --- Nguyên liệu nấu ăn ---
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
    canh: { name: 'Rau nấu canh', price: 15000, unit: 'kg' },
    gia_vi: { name: 'Gia vị nấu ăn', price: 40000, unit: 'kg' },

    // --- Nguyên liệu Pha chế (Mới bổ sung) ---
    cafe_hat: { name: 'Cà phê hạt', price: 250000, unit: 'kg' },
    sua_dac: { name: 'Sữa đặc', price: 25000, unit: 'lon' }, // Lon 380g
    tra_tui_loc: { name: 'Trà túi lọc', price: 150000, unit: 'kg' },
    dao_ngam: { name: 'Đào ngâm', price: 80000, unit: 'kg' },
    cam_tuoi: { name: 'Cam tươi', price: 35000, unit: 'kg' },
    duong: { name: 'Đường cát', price: 22000, unit: 'kg' },
    da_vien: { name: 'Đá viên', price: 5000, unit: 'kg' },
  });

  const [globalMenu, setGlobalMenu] = useState([]);

  const updateIngredientPrice = (id, newPrice) => {
    setIngredientPrices(prev => ({
      ...prev,
      [id]: { ...prev[id], price: Number(newPrice) }
    }));
  };

  return (
    <ERPContext.Provider value={{ ingredientPrices, updateIngredientPrice, globalMenu, setGlobalMenu }}>
      {children}
    </ERPContext.Provider>
  );
};