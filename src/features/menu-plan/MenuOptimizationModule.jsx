import React, { useState, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import {
  Calculator, AlertTriangle, CheckCircle,
  Sparkles, Info, X, ChefHat, Scale, Printer, Clock,
  PackageOpen, Truck, Users, Dices, RefreshCw
} from 'lucide-react';

// ==========================================
// 1. DỮ LIỆU MẪU & HELPERS
// ==========================================
const MAX_COST = 20000; // Ngân sách tối đa: 50% của 40.000đ

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatCalo = (val) => Math.round(val || 0) + ' kcal';
const formatNum = (val) => Number(val || 0).toLocaleString('vi-VN', { maximumFractionDigits: 1 });

const INGREDIENTS = {
  thit_nac: { name: 'Thịt nạc vai', raw: 50, yieldRate: 0.05, price: 105000, calo100: 175, unit: 'kg', packaging: 10 },
  thit_ba_chi: { name: 'Thịt ba chỉ', raw: 40, yieldRate: 0.1, price: 120000, calo100: 260, unit: 'kg', packaging: 10 },
  bo: { name: 'Thịt bò', raw: 40, yieldRate: 0.0, price: 260000, calo100: 118, unit: 'kg', packaging: 5 },
  ga: { name: 'Thịt gà', raw: 60, yieldRate: 0.2, price: 75000, calo100: 199, unit: 'kg', packaging: 10 },
  tom: { name: 'Tôm thẻ', raw: 40, yieldRate: 0.45, price: 170000, calo100: 82, unit: 'kg', packaging: 2 },
  ca: { name: 'Cá basa', raw: 70, yieldRate: 0.0, price: 60000, calo100: 124, unit: 'kg', packaging: 5 },
  dau_phu: { name: 'Đậu phụ', raw: 80, yieldRate: 0.0, price: 30000, calo100: 95, unit: 'kg', packaging: 5 },
  trung: { name: 'Trứng gà', raw: 50, yieldRate: 0.12, price: 55000, calo100: 166, unit: 'quả', packaging: 30 },
  rau: { name: 'Rau củ các loại', raw: 150, yieldRate: 0.2, price: 20000, calo100: 25, unit: 'kg', packaging: 5 },
  gao: { name: 'Gạo tẻ', raw: 115, yieldRate: 0.0, price: 17000, calo100: 344, unit: 'kg', packaging: 25 },
  canh: { name: 'Rau nấu canh', raw: 150, yieldRate: 0.2, price: 15000, calo100: 15, unit: 'kg', packaging: 5 },
  gia_vi: { name: 'Gia vị tổng hợp', raw: 10, yieldRate: 0.0, price: 40000, calo100: 0, unit: 'kg', packaging: 1 },
};

const MENU_CATALOG = {
  MAIN: {
    M01: { name: 'Thịt nạc vai luộc', type: 'CHEAP', ing: 'thit_nac' },
    M02: { name: 'Gà om nấm', type: 'CHEAP', ing: 'ga' },
    M03: { name: 'Thịt ba chỉ luộc', type: 'CHEAP', ing: 'thit_ba_chi' },
    M04: { name: 'Bò xào cần tỏi', type: 'EXPENSIVE', ing: 'bo' },
    M05: { name: 'Cá basa kho tiêu', type: 'CHEAP', ing: 'ca' },
    M06: { name: 'Tôm rang thịt', type: 'EXPENSIVE', ing: 'tom' },
  },
  SIDE: { P01: { name: 'Đậu phụ sốt cà chua', ing: 'dau_phu' }, P02: { name: 'Trứng gà ốp', ing: 'trung' } },
  VEG: { V01: { name: 'Rau muống luộc', ing: 'rau' }, V02: { name: 'Bắp cải luộc', ing: 'rau' }, V03: { name: 'Su su xào', ing: 'rau' } },
  SOUP: { S01: { name: 'Canh rau ngót', ing: 'canh' }, S02: { name: 'Canh bí xanh', ing: 'canh' } },
  RICE: { R01: { name: 'Cơm trắng', ing: 'gao' } }
};

const calcDishStats = (dishId) => {
  let dish = null;
  for (const cat in MENU_CATALOG) if (MENU_CATALOG[cat][dishId]) { dish = MENU_CATALOG[cat][dishId]; break; }
  if (!dish) return { cost: 0, calo: 0, rawWeight: 0, ingKey: null };
  const ing = INGREDIENTS[dish.ing];
  const actualRawWeight = ing.raw / (1 - ing.yieldRate);
  const cost = (actualRawWeight / 1000) * ing.price;
  const calo = (ing.raw / 100) * ing.calo100;
  return { cost, calo, rawWeight: actualRawWeight, ingKey: dish.ing };
};

const calcMealMatrix = (dishes) => {
  const mains = dishes.slice(0, 2).map(id => calcDishStats(id));
  const side = calcDishStats(dishes[2]);
  const veg = calcDishStats(dishes[3]);
  const soup = calcDishStats(dishes[4]);
  const rice = calcDishStats(dishes[5]);

  const fixedCost = side.cost + veg.cost + soup.cost + rice.cost;
  const fixedCalo = side.calo + veg.calo + soup.calo + rice.calo;
  const mainCosts = mains.map(m => m.cost).sort((a, b) => a - b);
  
  const avgCost = fixedCost + mains.reduce((s, m) => s + m.cost, 0); 
  const avgCalo = fixedCalo + mains.reduce((s, m) => s + m.calo, 0);
  const minCost = fixedCost + (mainCosts[0] || 0) + (mainCosts[1] || 0); 
  const maxCost = fixedCost + (mainCosts[mainCosts.length - 1] || 0) + (mainCosts[mainCosts.length - 2] || 0); 

  return { minCost, avgCost, maxCost, avgCalo, foodCostRatio: (avgCost / 40000) * 100 };
};

const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

const generateInitialData = () => {
  const menu = [];
  DAYS.forEach((day, idx) => {
    menu.push({
      id: `${day}-TRUA`, day, shift: 'Trưa',
      dishes: idx === 3 ? ['M04', 'M05', 'P02', 'V02', 'S01', 'R01'] : ['M03', 'M05', 'P01', 'V03', 'S02', 'R01']
    });
    menu.push({
      id: `${day}-CHIEU`, day, shift: 'Chiều',
      dishes: idx === 1 ? ['M01', 'M06', 'P02', 'V01', 'S02', 'R01'] : ['M02', 'M05', 'P02', 'V02', 'S01', 'R01']
    });
  });
  return menu;
};

export default function MenuOptimizationModule() {
  const [menuData, setMenuData] = useState(generateInitialData);
  const [detailModal, setDetailModal] = useState(null);
  const [showPrintMenuModal, setShowPrintMenuModal] = useState(false);
  
  const [toast, setToast] = useState(null);

  const [showSupplyModal, setShowSupplyModal] = useState(false);
  const [supplyParams, setSupplyParams] = useState({
    date: new Date().toISOString().split('T')[0],
    lunchQty: 1000,
    dinnerQty: 800
  });

  const [showRandomModal, setShowRandomModal] = useState(false);
  const [randomCombos, setRandomCombos] = useState([]);

  const kpis = useMemo(() => {
    let totalCost = 0, totalCalo = 0, overBudget = 0;
    menuData.forEach(m => {
      const stats = calcMealMatrix(m.dishes);
      totalCost += stats.avgCost; totalCalo += stats.avgCalo;
      if (stats.avgCost > MAX_COST) overBudget++;
    });
    return { avgCost: totalCost / menuData.length, avgCalo: totalCalo / menuData.length, overBudget, standard: menuData.length - overBudget };
  }, [menuData]);

  const runAIOptimization = () => {
    try {
      let replacedCount = 0; let costSaved = 0;
      const oldAvgCost = kpis.avgCost;

      const newMenu = menuData.map(meal => {
        const stats = calcMealMatrix(meal.dishes);
        let newDishes = [...meal.dishes];
        if (stats.avgCost > MAX_COST) {
          const expensiveIdx = newDishes.slice(0, 2).findIndex(id => MENU_CATALOG.MAIN[id]?.type === 'EXPENSIVE');
          if (expensiveIdx !== -1) {
            const cheapOptions = Object.keys(MENU_CATALOG.MAIN).filter(id => MENU_CATALOG.MAIN[id].type === 'CHEAP' && !newDishes.includes(id));
            if (cheapOptions.length > 0) {
              const oldDishCost = calcDishStats(newDishes[expensiveIdx]).cost;
              newDishes[expensiveIdx] = cheapOptions[0];
              const newDishCost = calcDishStats(cheapOptions[0]).cost;
              costSaved += (oldDishCost - newDishCost); replacedCount++;
            }
          }
        }
        return { ...meal, dishes: newDishes };
      });

      if (replacedCount > 0) {
        const newAvgCost = newMenu.reduce((s, m) => s + calcMealMatrix(m.dishes).avgCost, 0) / newMenu.length;
        setMenuData(newMenu); 
        setToast({ title: 'Tối ưu thành công!', msg: `Đã đổi ${replacedCount} món. Cost TB giảm từ ${formatMoney(oldAvgCost)} xuống ${formatMoney(newAvgCost)}.`, saved: costSaved });
        setTimeout(() => setToast(null), 5000);
      } else {
        toast.warning('Toàn bộ thực đơn tuần này đã đạt chuẩn < 20.000đ/bữa. Không cần tối ưu!');
      }
    } catch (error) { toast.error("Lỗi AI: " + error.message); }
  };

  // ==========================================
  // THUẬT TOÁN RANDOM 28 COMBO ĐA DẠNG & CHUẨN COST
  // ==========================================
  const generateRandomCombos = () => {
    const allMains = Object.keys(MENU_CATALOG.MAIN); // Lấy cả món đắt và rẻ để random
    const allSides = Object.keys(MENU_CATALOG.SIDE);
    const allVegs = Object.keys(MENU_CATALOG.VEG);
    const allSoups = Object.keys(MENU_CATALOG.SOUP);

    const newCombos = DAYS.map(day => {
      const dayCombos = [];
      for (let i = 0; i < 4; i++) {
        // 1. Random chọn món
        const shuffledMains = [...allMains].sort(() => 0.5 - Math.random());
        let selectedMains = shuffledMains.slice(0, 2);
        let selectedSide = allSides[Math.floor(Math.random() * allSides.length)];
        let selectedVeg = allVegs[Math.floor(Math.random() * allVegs.length)];
        let selectedSoup = allSoups[Math.floor(Math.random() * allSoups.length)];

        let testDishes = [...selectedMains, selectedSide, selectedVeg, selectedSoup, 'R01'];
        let stats = calcMealMatrix(testDishes);

        // 2. Nếu vượt 20k, tự động đổi món đắt sang món rẻ
        if (stats.avgCost > MAX_COST) {
          const expIdx = testDishes.slice(0, 2).findIndex(id => MENU_CATALOG.MAIN[id].type === 'EXPENSIVE');
          if (expIdx !== -1) {
            const cheapOpts = Object.keys(MENU_CATALOG.MAIN).filter(id => MENU_CATALOG.MAIN[id].type === 'CHEAP' && !testDishes.includes(id));
            if (cheapOpts.length > 0) {
              testDishes[expIdx] = cheapOpts[0];
              stats = calcMealMatrix(testDishes); // Tính lại cost
            }
          }
        }

        dayCombos.push({
          id: `${day}-COMBO-${i+1}`,
          shift: i < 2 ? 'Trưa' : 'Chiều',
          dishes: testDishes,
          stats
        });
      }
      return { day, combos: dayCombos };
    });

    setRandomCombos(newCombos);
    setShowRandomModal(true);
  };

  const applyRandomCombo = (day, shift, newDishes) => {
    setMenuData(prev => prev.map(meal => {
      if (meal.day === day && meal.shift === shift) {
        return { ...meal, dishes: newDishes };
      }
      return meal;
    }));
    setToast({ title: 'Đã áp dụng Combo!', msg: `Thực đơn ${shift} ngày ${day} đã được cập nhật.`, saved: 0 });
    setTimeout(() => setToast(null), 3000);
  };

  const calculateSupplyPlan = useCallback(() => {
    const dayMenu = menuData.filter(m => m.day === 'Thứ 2'); 
    const lunchMenu = dayMenu.find(m => m.shift === 'Trưa');
    const dinnerMenu = dayMenu.find(m => m.shift === 'Chiều');
    const materials = {};
    const addMaterial = (dishId, qtyFactor) => {
      if (!dishId) return;
      const stats = calcDishStats(dishId);
      if (!stats.ingKey) return;
      if (!materials[stats.ingKey]) materials[stats.ingKey] = 0;
      materials[stats.ingKey] += (stats.rawWeight * qtyFactor); 
    };
    const processMeal = (meal, totalQty) => {
      if (!meal) return;
      const mainQty = (totalQty * 2) / 4; 
      addMaterial(meal.dishes[0], mainQty); addMaterial(meal.dishes[1], mainQty);
      const sideQty = (totalQty * 1) / 2; addMaterial(meal.dishes[2], sideQty);
      const vegQty = (totalQty * 1) / 3; addMaterial(meal.dishes[3], vegQty);
      addMaterial(meal.dishes[4], totalQty); addMaterial(meal.dishes[5], totalQty);
      materials['gia_vi'] = (materials['gia_vi'] || 0) + (totalQty * 10); 
    };
    processMeal(lunchMenu, supplyParams.lunchQty);
    processMeal(dinnerMenu, supplyParams.dinnerQty);
    return Object.entries(materials).map(([key, totalRawWeightGram]) => {
      const ing = INGREDIENTS[key];
      const weightInKg = totalRawWeightGram / 1000; 
      const packagesNeeded = Math.ceil(weightInKg / ing.packaging);
      return { name: ing.name, totalWeight: weightInKg, unit: ing.unit, packaging: ing.packaging, packagesNeeded, estimatedCost: weightInKg * ing.price };
    }).sort((a, b) => b.totalWeight - a.totalWeight);
  }, [menuData, supplyParams]);

  const supplyPlanData = useMemo(() => showSupplyModal ? calculateSupplyPlan() : [], [showSupplyModal, calculateSupplyPlan]);
  const totalSupplyCost = supplyPlanData.reduce((sum, item) => sum + item.estimatedCost, 0);

  const timelineSteps = [
    { time: '07:00 - 08:00', title: 'Nhập nguyên liệu tại Cổng B1', desc: 'Thủ kho & Bếp trưởng cân, kiểm định chất lượng, nhập kho.', icon: Truck },
    { time: '08:00 - 09:30', title: 'Sơ chế & Pha lóc', desc: 'Phụ bếp sơ chế thịt, rau củ. Nấu nước dùng, hầm xương.', icon: ChefHat },
    { time: '09:30 - 10:15', title: 'Nấu nướng & Đóng gói', desc: 'Hoàn thiện các món ăn, chia suất, dán tem nhãn nhiệt.', icon: PackageOpen },
    { time: '10:15 - 10:30', title: 'Vận chuyển lên Tầng 2', desc: 'Bê xe đẩy hàng lên quầy POS Tầng 2 để chuẩn bị mở bán.', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans relative overflow-hidden">
      
      {/* CSS IN ẤN: Sửa lỗi ngắt trang & bảng dài */}
      <style>{`
        @media print {
          body { -webkit-print-color-adjust: exact; background-color: white; }
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100%; 
            height: auto !important; 
            overflow: visible !important;
            padding: 0;
            margin: 0;
          }
          .no-print { display: none !important; }
          
          /* Kỹ thuật ngắt trang khi in bảng dài */
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
          thead { display: table-header-group; }
          tfoot { display: table-footer-group; }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in { animation: slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      {/* TOAST THÔNG BÁO */}
      {toast && (
        <div className="fixed top-6 right-6 z-[200] bg-emerald-600 text-white px-5 py-4 rounded-xl shadow-2xl flex items-start gap-4 animate-slide-in max-w-sm no-print">
          <div className="bg-white/20 p-2 rounded-full shrink-0"><Sparkles className="w-6 h-6 text-yellow-300" /></div>
          <div className="flex-1">
            <h4 className="font-bold text-lg">{toast.title}</h4>
            <p className="text-emerald-50 text-sm mt-1 leading-snug">{toast.msg}</p>
            {toast.saved > 0 && <div className="mt-2 bg-emerald-700/50 px-2 py-1 rounded inline-block text-xs font-bold">Tiết kiệm: {formatMoney(toast.saved)} / bữa</div>}
          </div>
          <button onClick={() => setToast(null)} className="text-emerald-200 hover:text-white transition"><X className="w-5 h-5"/></button>
        </div>
      )}

      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Calculator className="w-7 h-7 text-blue-600" /> Menu Cost Control AI
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Tự động tối ưu Food Cost dưới 50% (Max 20.000đ/suất)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={generateRandomCombos} className="min-h-11 px-4 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-purple-700 transition flex items-center gap-2">
            <Dices className="w-4 h-4" /> Gợi ý 28 Combo
          </button>
          <button onClick={() => setShowSupplyModal(true)} className="min-h-11 px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-emerald-700 transition flex items-center gap-2">
            <PackageOpen className="w-4 h-4" /> Kế hoạch Nhập kho
          </button>
          <button onClick={() => setShowPrintMenuModal(true)} className="min-h-11 px-4 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-bold shadow-sm hover:bg-slate-50 transition flex items-center gap-2">
            <Printer className="w-4 h-4" /> In Thực đơn
          </button>
          <button onClick={runAIOptimization} className="min-h-11 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-500/30 hover:shadow-xl hover:scale-[1.02] transition-all flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-300" /> AI Tối ưu
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 no-print">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Ngân sách mục tiêu</div>
          <div className="text-2xl font-bold text-slate-800 mt-1">20.000 đ</div>
        </div>
        <div className={`rounded-xl border p-4 shadow-sm ${kpis.avgCost > MAX_COST ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
          <div className={`text-xs font-bold uppercase ${kpis.avgCost > MAX_COST ? 'text-red-600' : 'text-emerald-600'}`}>Cost TB Thực tế</div>
          <div className={`text-2xl font-bold mt-1 ${kpis.avgCost > MAX_COST ? 'text-red-700' : 'text-emerald-700'}`}>{formatMoney(kpis.avgCost)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Calo TB / Bữa</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{formatCalo(kpis.avgCalo)}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col justify-center">
           <div className="text-xs font-bold text-slate-500 uppercase mb-2">Trạng thái Tuần</div>
           <div className="flex gap-2 text-sm font-bold">
             <span className="text-emerald-600 bg-emerald-100 px-3 py-1 rounded-lg flex items-center gap-1"><CheckCircle className="w-4 h-4"/> {kpis.standard} Đạt</span>
             <span className="text-red-600 bg-red-100 px-3 py-1 rounded-lg flex items-center gap-1"><AlertTriangle className="w-4 h-4"/> {kpis.overBudget} Vượt</span>
           </div>
        </div>
      </div>

      {/* BẢNG MA TRẬN TUẦN */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold w-24">Ngày</th>
                <th className="px-4 py-3 font-semibold w-20">Bữa</th>
                <th className="px-4 py-3 font-semibold min-w-[280px]">Bộ món</th>
                <th className="px-4 py-3 font-semibold text-right">Calo (TB)</th>
                <th className="px-4 py-3 font-semibold text-right">Cost TB</th>
                <th className="px-4 py-3 font-semibold text-center">Tỷ lệ Cost</th>
                <th className="px-4 py-3 font-semibold text-center">Đánh giá</th>
                <th className="px-4 py-3 font-semibold text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {menuData.map((meal) => {
                const stats = calcMealMatrix(meal.dishes);
                const isOver = stats.avgCost > MAX_COST;
                const isNear = stats.avgCost > MAX_COST * 0.9 && !isOver;
                
                return (
                  <tr key={meal.id} className={`transition-all duration-500 ${isOver ? 'bg-red-50/40 hover:bg-red-50/80' : 'hover:bg-slate-50'}`}>
                    <td className="px-4 py-3 font-bold text-slate-800">{meal.day}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${meal.shift === 'Trưa' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}>{meal.shift}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-[350px]">
                        {meal.dishes.map((id, idx) => {
                          const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                          if (!dish) return null;
                          const isMain = !!MENU_CATALOG.MAIN[id];
                          return (
                            <span key={idx} className={`px-2 py-0.5 rounded text-xs border transition-colors duration-500 ${isMain ? 'font-black text-red-600 bg-red-50 border-red-300 shadow-sm' : 'font-semibold text-slate-700 bg-slate-100 border-slate-200'}`}>
                              {dish.name}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-amber-600">{formatCalo(stats.avgCalo)}</td>
                    <td className={`px-4 py-3 text-right font-bold ${isOver ? 'text-red-600' : 'text-slate-800'}`}>{formatMoney(stats.avgCost)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center gap-2 justify-center">
                        <div className="w-full bg-slate-200 rounded-full h-2 max-w-[60px] overflow-hidden">
                          <div className={`h-2 rounded-full transition-all duration-500 ${isOver ? 'bg-red-500' : isNear ? 'bg-amber-400' : 'bg-emerald-500'}`} style={{ width: `${Math.min(stats.foodCostRatio, 100)}%` }}></div>
                        </div>
                        <span className={`text-xs font-bold w-10 ${isOver ? 'text-red-600' : 'text-slate-600'}`}>{stats.foodCostRatio.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {isOver ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-md"><AlertTriangle className="w-3.5 h-3.5" /> Vượt</span> 
                       : isNear ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-md"><Info className="w-3.5 h-3.5" /> Sát ngưỡng</span> 
                       : <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-md"><CheckCircle className="w-3.5 h-3.5" /> Đạt</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setDetailModal(meal)} className="min-h-11 px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-bold transition">Xem định lượng</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==========================================
          MODAL: 28 COMBO GỢI Ý (ĐÃ ĐƯA NÚT ĐẢO LÊN TRÊN)
      ========================================== */}
      {showRandomModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl overflow-hidden my-8 animate-fadeIn print-area relative">
            
            {/* Thanh Header Modal (Chứa nút Đảo Combo) */}
            <div className="bg-purple-700 px-6 py-4 flex flex-col md:flex-row justify-between items-center text-white print:bg-white print:text-black print:border-b-2 print:border-black gap-4">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2"><Dices className="w-6 h-6 text-yellow-300 print:text-black"/> Gợi ý 28 Combo Đa dạng</h2>
                <p className="text-sm text-purple-200 mt-1 print:text-slate-600">4 Combo/ngày (2 Trưa + 2 Chiều) • Tất cả đều đạt Cost &lt; 20.000đ (50%)</p>
              </div>
              
              <div className="flex gap-2 no-print">
                <button onClick={generateRandomCombos} className="max-md:min-h-11 px-4 py-2 bg-white text-purple-700 font-bold rounded-lg hover:bg-purple-50 transition flex items-center gap-2 shadow-sm">
                  <RefreshCw className="w-4 h-4"/> Đảo lại Combo khác
                </button>
                <button onClick={() => window.print()} className="max-md:min-h-11 px-4 py-2 bg-slate-800 text-white font-bold rounded-lg shadow-md hover:bg-slate-900 flex items-center gap-2"><Printer className="w-4 h-4" /> In Gợi ý</button>
                <button onClick={() => setShowRandomModal(false)} className="max-md:min-h-11 px-3 py-2 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600"><X className="w-5 h-5"/></button>
              </div>
            </div>

            <div className="p-6">
              <table className="w-full border-collapse border border-slate-300 text-sm print:border-black">
                <thead className="bg-slate-100 print:bg-gray-100">
                  <tr>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black w-24">Ngày</th>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black w-28">Bữa</th>
                    <th className="border border-slate-300 px-3 py-2 text-left print:border-black">Bộ món (2 Mặn + 1 Phụ + 1 Rau + Canh + Cơm)</th>
                    <th className="border border-slate-300 px-3 py-2 text-right print:border-black w-24">Cost</th>
                    <th className="border border-slate-300 px-3 py-2 text-center print:border-black w-20 no-print">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {randomCombos.map((dayData) => (
                    <React.Fragment key={dayData.day}>
                      {dayData.combos.map((combo, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          {idx === 0 && (
                            <td rowSpan={4} className="border border-slate-300 px-3 py-2 font-bold text-center print:border-black align-middle">
                              {dayData.day}
                            </td>
                          )}
                          <td className="border border-slate-300 px-3 py-2 print:border-black font-semibold">
                            {combo.shift} (Gợi ý {idx % 2 + 1})
                          </td>
                          <td className="border border-slate-300 px-3 py-2 print:border-black">
                            <div className="flex flex-wrap gap-1">
                              {combo.dishes.map(id => {
                                const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                                if (!dish) return null;
                                const isMain = !!MENU_CATALOG.MAIN[id];
                                return (
                                  <span key={id} className={`px-1.5 py-0.5 rounded text-xs ${isMain ? 'font-bold text-red-600 print:text-black' : 'text-slate-600'}`}>
                                    {dish.name}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-right font-bold text-emerald-600 print:text-black print:border-black">
                            {formatMoney(combo.stats.avgCost)}
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-center print:border-black no-print">
                            <button 
                              onClick={() => { applyRandomCombo(dayData.day, combo.shift, combo.dishes); setShowRandomModal(false); }}
                              className="max-md:min-h-11 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold hover:bg-blue-200 transition"
                            >
                              Áp dụng
                            </button>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KẾ HOẠCH CUNG ỨNG */}
      {showSupplyModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden my-8 animate-fadeIn print-area relative">
            <div className="no-print absolute top-4 right-4 flex gap-2 z-10">
              <button onClick={() => window.print()} className="max-md:min-h-11 px-4 py-2 bg-slate-800 text-white font-bold rounded-lg shadow-md hover:bg-slate-900 flex items-center gap-2"><Printer className="w-4 h-4" /> In Phiếu</button>
              <button onClick={() => setShowSupplyModal(false)} className="max-md:min-h-11 px-4 py-2 bg-red-100 text-red-700 font-bold rounded-lg hover:bg-red-200"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-6 md:p-8 space-y-6">
              <div className="text-center mb-6 border-b border-slate-300 pb-4">
                <h2 className="text-2xl font-black uppercase text-slate-800">Phiếu Yêu Cầu Nhập Nguyên Liệu</h2>
                <p className="font-semibold text-slate-600">Bếp ăn Bệnh viện Bạch Mai Cơ sở 2 (HNM)</p>
                <p className="text-sm italic text-slate-500">Ngày sản xuất: {new Date(supplyParams.date).toLocaleDateString('vi-VN')}</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap gap-6 items-end no-print">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Ngày sản xuất</label>
                  <input aria-label="Ngày sản xuất" type="date" className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.date} onChange={e => setSupplyParams({...supplyParams, date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Số suất Bữa Trưa</label>
                  <input aria-label="Số suất Bữa Trưa" type="number" className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-amber-600 outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.lunchQty} onChange={e => setSupplyParams({...supplyParams, lunchQty: Number(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Số suất Bữa Chiều</label>
                  <input aria-label="Số suất Bữa Chiều" type="number" className="w-32 px-3 py-2 border border-slate-300 rounded-lg text-sm font-bold text-indigo-600 outline-none focus:ring-2 focus:ring-blue-500" value={supplyParams.dinnerQty} onChange={e => setSupplyParams({...supplyParams, dinnerQty: Number(e.target.value)})} />
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col print:border-black">
                  <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center print:bg-white">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2"><Scale className="w-5 h-5 text-blue-600"/> Định lượng thô cần nhập</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap border-collapse print:border-2 print:border-black">
                      <thead className="bg-slate-100 border-b text-slate-600 print:bg-gray-100">
                        <tr>
                          <th className="px-4 py-3 font-semibold border print:border-black">Nguyên liệu</th>
                          <th className="px-4 py-3 font-semibold text-right border print:border-black">Tổng KL</th>
                          <th className="px-4 py-3 font-semibold text-center border print:border-black">Quy cách</th>
                          <th className="px-4 py-3 font-semibold text-right border print:border-black">SL Nhập</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 print:divide-black">
                        {supplyPlanData.map((item, idx) => (
                          <tr key={idx} className="hover:bg-blue-50/50 transition">
                            <td className="px-4 py-3 font-bold text-slate-800 border print:border-black">{item.name}</td>
                            <td className="px-4 py-3 text-right font-bold text-blue-600 border print:border-black">{formatNum(item.totalWeight)} {item.unit}</td>
                            <td className="px-4 py-3 text-center text-slate-500 text-xs border print:border-black">Thùng {item.packaging}kg</td>
                            <td className="px-4 py-3 text-right border print:border-black">
                              <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded font-black print:bg-transparent print:border-none">{item.packagesNeeded} thùng</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-50 print:bg-white">
                        <tr>
                          <td colSpan="3" className="px-4 py-3 font-bold text-right border print:border-black text-slate-700">Tổng chi phí dự kiến:</td>
                          <td className="px-4 py-3 text-right font-black text-emerald-600 border print:border-black text-lg">{formatMoney(totalSupplyCost)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 print:border-black">
                  <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-6"><Clock className="w-5 h-5 text-indigo-600"/> Tiến độ Sản xuất (B1)</h3>
                  <div className="relative border-l-2 border-indigo-200 ml-3 space-y-6 pb-4 print:border-black">
                    {timelineSteps.map((step, idx) => {
                      const Icon = step.icon;
                      return (
                        <div key={idx} className="relative pl-6">
                          <div className="absolute -left-[17px] top-1 bg-white p-1 rounded-full border-2 border-indigo-500 print:border-black">
                            <Icon className="w-4 h-4 text-indigo-600 print:text-black" />
                          </div>
                          <div className="text-xs font-black text-indigo-600 mb-0.5 print:text-black">{step.time}</div>
                          <div className="font-bold text-slate-800 text-sm">{step.title}</div>
                          <div className="text-xs text-slate-500 mt-1 leading-snug">{step.desc}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="hidden print:flex justify-between px-10 mt-16">
                <div className="text-center"><p className="font-bold text-lg">Bếp trưởng lập phiếu</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
                <div className="text-center"><p className="font-bold text-lg">Thủ kho xác nhận</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL IN THỰC ĐƠN */}
      {showPrintMenuModal && (
        <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-start justify-center p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-none shadow-2xl w-full max-w-4xl min-h-[90vh] print-area relative animate-fadeIn text-black">
            <div className="no-print absolute top-4 right-4 flex gap-2">
              <button onClick={() => window.print()} className="max-md:min-h-11 px-4 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-md hover:bg-blue-700 flex items-center gap-2"><Printer className="w-4 h-4" /> In Ngay</button>
              <button onClick={() => setShowPrintMenuModal(false)} className="max-md:min-h-11 px-4 py-2 bg-slate-200 text-slate-800 font-bold rounded-lg hover:bg-slate-300">Đóng</button>
            </div>
            <div className="p-8 md:p-12">
              <div className="text-center mb-8 border-b-2 border-black pb-4">
                <h2 className="text-2xl font-black uppercase mb-1">Thực đơn Tuần - HNM KitchenOS</h2>
                <p className="font-semibold">Bệnh viện Bạch Mai Cơ sở 2 (Ninh Bình)</p>
              </div>
              <table className="w-full border-collapse border-2 border-black text-sm mb-8">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-black px-2 py-2 text-center font-bold">Ngày</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Bữa</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Món Mặn (2/4)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Món Phụ (1/2)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Rau (1/3)</th>
                    <th className="border border-black px-2 py-2 text-center font-bold">Canh & Cơm</th>
                  </tr>
                </thead>
                <tbody>
                  {menuData.map((meal) => {
                    const mains = meal.dishes.slice(0, 2).map(id => MENU_CATALOG.MAIN[id]?.name);
                    const sides = [MENU_CATALOG.SIDE[meal.dishes[2]]?.name];
                    const vegs = [MENU_CATALOG.VEG[meal.dishes[3]]?.name];
                    const soups = [MENU_CATALOG.SOUP[meal.dishes[4]]?.name];
                    const rice = MENU_CATALOG.RICE[meal.dishes[5]]?.name;
                    return (
                      <tr key={meal.id}>
                        <td className="border border-black px-2 py-2 text-center font-bold">{meal.day}</td>
                        <td className="border border-black px-2 py-2 text-center font-bold">{meal.shift}</td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4 font-bold">{mains.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{sides.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{vegs.map((m, i) => <li key={i}>{m}</li>)}</ul></td>
                        <td className="border border-black px-2 py-2"><ul className="list-disc pl-4">{soups.map((m, i) => <li key={i}>{m}</li>)}{rice && <li>{rice}</li>}</ul></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="flex justify-between px-10 mt-12">
                <div className="text-center"><p className="font-bold text-lg">Người lập biểu</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
                <div className="text-center"><p className="font-bold text-lg">Bếp trưởng phê duyệt</p><p className="text-sm italic mb-16">(Ký, họ tên)</p></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT ĐỊNH LƯỢNG */}
      {detailModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white shrink-0">
              <h3 className="font-bold flex items-center gap-2"><ChefHat className="w-5 h-5 text-blue-400"/> Định lượng: {detailModal.day} ({detailModal.shift})</h3>
              <button onClick={() => setDetailModal(null)}><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-3 gap-3 mb-2">
                 <div className="bg-slate-50 p-3 rounded-lg border text-center"><div className="text-xs text-slate-500 font-bold uppercase">Cost Thấp</div><div className="font-bold text-emerald-600 mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).minCost)}</div></div>
                 <div className="bg-blue-50 p-3 rounded-lg border border-blue-200 text-center"><div className="text-xs text-blue-600 font-bold uppercase">Cost TB</div><div className="font-bold text-blue-700 text-lg mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).avgCost)}</div></div>
                 <div className="bg-rose-50 p-3 rounded-lg border border-rose-200 text-center"><div className="text-xs text-rose-600 font-bold uppercase">Cost Cao</div><div className="font-bold text-rose-700 mt-1">{formatMoney(calcMealMatrix(detailModal.dishes).maxCost)}</div></div>
              </div>
              {detailModal.dishes.map((id, idx) => {
                const dish = Object.values(MENU_CATALOG).find(c => c[id])?.[id];
                if (!dish) return null;
                const ing = INGREDIENTS[dish.ing]; const stats = calcDishStats(id);
                return (
                  <div key={idx} className="flex justify-between items-center p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                    <div className="flex-1"><div className="font-bold text-slate-800 flex items-center gap-2">{dish.name}{MENU_CATALOG.MAIN[id]?.type === 'EXPENSIVE' && <span className="bg-red-100 text-red-600 text-xs px-1.5 py-0.5 rounded">Đắt</span>}</div><div className="text-xs text-slate-500 mt-1 flex items-center gap-1"><Scale className="w-3 h-3"/> {ing.name} • Định lượng: {ing.raw}g (Hao hụt {ing.yieldRate*100}%)</div></div>
                    <div className="text-right"><div className="text-sm font-bold text-amber-600">{formatCalo(stats.calo)}</div><div className="text-xs font-bold text-blue-600">{formatMoney(stats.cost)}</div></div>
                  </div>
                );
              })}
            </div>
            <div className="p-5 border-t bg-slate-50 shrink-0 flex justify-between items-center"><span className="font-bold text-slate-700">Tổng Calo TB:</span><div className="text-lg font-black text-amber-600">{formatCalo(calcMealMatrix(detailModal.dishes).avgCalo)}</div></div>
          </div>
        </div>
      )}
    </div>
  );
}