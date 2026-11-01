import React, { useState, useMemo } from 'react';
import { PieChart, TrendingUp, TrendingDown, DollarSign, Calculator, AlertTriangle, RefreshCw } from 'lucide-react';
import { useERP } from '../../contexts/ERPContext';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

// Giả lập số lượng bán ra của từng món trong ngày (từ POS)
const MOCK_SALES = [
  { dishId: 'M01', qty: 350 }, // Thịt nạc vai
  { dishId: 'M03', qty: 200 }, // Thịt ba chỉ
  { dishId: 'M04', qty: 150 }, // Bò xào
  { dishId: 'M05', qty: 300 }, // Cá basa
];

// Định mức nguyên liệu (BOM) cho 1 suất
const BOM = {
  M01: [{ ing: 'thit_nac', qty: 0.05 }, { ing: 'gia_vi', qty: 0.01 }],
  M03: [{ ing: 'thit_ba_chi', qty: 0.04 }, { ing: 'gia_vi', qty: 0.01 }],
  M04: [{ ing: 'bo', qty: 0.04 }, { ing: 'gia_vi', qty: 0.01 }],
  M05: [{ ing: 'ca', qty: 0.07 }, { ing: 'gia_vi', qty: 0.01 }],
};

const MOCK_OPEX = {
  salary: 15000000, // Lương nhân viên
  electricity: 2500000, // Điện
  water: 800000, // Nước
  gas: 1200000, // Gas
};

const PRICE_PER_SUAT = 40000; // Giá bán 40k/suất

export default function FinanceControlSuite() {
  const { ingredientPrices, updateIngredientPrice } = useERP();
  const [activeTab, setActiveTab] = useState('PL'); // PL | COST

  // Hàm tính COGS (Giá vốn hàng bán) động dựa trên giá hiện tại
  const calculateCOGS = () => {
    let totalCOGS = 0;
    MOCK_SALES.forEach(sale => {
      const dishBom = BOM[sale.dishId] || [];
      let dishCost = 0;
      
      dishBom.forEach(item => {
        const ingPrice = ingredientPrices[item.ing]?.price || 0;
        dishCost += ingPrice * item.qty;
      });
      
      totalCOGS += dishCost * sale.qty;
    });
    return totalCOGS;
  };

  const totalRevenue = MOCK_SALES.reduce((sum, sale) => sum + (sale.qty * PRICE_PER_SUAT), 0);
  const totalCOGS = calculateCOGS();
  const totalOpex = Object.values(MOCK_OPEX).reduce((sum, val) => sum + val, 0);
  const netProfit = totalRevenue - totalCOGS - totalOpex;
  const profitMargin = (netProfit / totalRevenue) * 100;

  // Tính lại tự động mỗi khi ingredientPrices thay đổi
  const kpis = useMemo(() => {
    return { totalRevenue, totalCOGS, totalOpex, netProfit, profitMargin };
  }, [ingredientPrices]);

  const handlePriceChange = (ingId, newPrice) => {
    updateIngredientPrice(ingId, newPrice);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <PieChart className="w-7 h-7 text-blue-600" /> Tài chính & Báo cáo P&L
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Phân tích Lãi/Lỗ Real-time (Tự động nhảy số khi giá nguyên liệu thay đổi)</p>
        </div>
        <div className="flex bg-slate-200 p-1 rounded-lg">
          <button 
            onClick={() => setActiveTab('PL')}
            className={`px-4 py-2 text-sm font-bold rounded-md transition ${activeTab === 'PL' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Báo cáo P&L
          </button>
          <button 
            onClick={() => setActiveTab('COST')}
            className={`px-4 py-2 text-sm font-bold rounded-md transition ${activeTab === 'COST' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Giả lập Food Cost
          </button>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Doanh thu</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{formatMoney(kpis.totalRevenue)}</div>
        </div>
        <div className="bg-rose-50 rounded-xl border border-rose-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-rose-600 uppercase">Giá vốn (COGS)</div>
          <div className="text-2xl font-bold text-rose-700 mt-1">{formatMoney(kpis.totalCOGS)}</div>
          <div className="text-xs text-rose-500 mt-1">Tỷ lệ: {((kpis.totalCOGS / kpis.totalRevenue) * 100).toFixed(1)}%</div>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-amber-600 uppercase">Chi phí vận hành (OPEX)</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{formatMoney(kpis.totalOpex)}</div>
        </div>
        <div className={`rounded-xl border p-4 shadow-sm ${kpis.netProfit > 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
          <div className={`text-xs font-bold uppercase ${kpis.netProfit > 0 ? 'text-emerald-600' : 'text-red-600'}`}>Lợi nhuận ròng</div>
          <div className={`text-2xl font-bold mt-1 ${kpis.netProfit > 0 ? 'text-emerald-700' : 'text-red-700'}`}>
            {formatMoney(kpis.netProfit)}
          </div>
          <div className="text-xs mt-1 font-medium">Biên LN: {kpis.profitMargin.toFixed(1)}%</div>
        </div>
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'PL' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800 text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Hạng mục</th>
                <th className="px-4 py-3 font-semibold text-right">Số tiền</th>
                <th className="px-4 py-3 font-semibold text-right">Tỷ lệ / Doanh thu</th>
                <th className="px-4 py-3 font-semibold">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-blue-50/30">
                <td className="px-4 py-3 font-bold text-slate-800">1. Tổng Doanh Thu</td>
                <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(kpis.totalRevenue)}</td>
                <td className="px-4 py-3 text-right font-medium">100%</td>
                <td className="px-4 py-3 text-slate-500 text-xs">Từ POS bán suất ăn</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-rose-700">2. Giá vốn hàng bán (COGS)</td>
                <td className="px-4 py-3 text-right font-bold text-rose-600">-{formatMoney(kpis.totalCOGS)}</td>
                <td className="px-4 py-3 text-right font-medium text-rose-600">{((kpis.totalCOGS / kpis.totalRevenue) * 100).toFixed(1)}%</td>
                <td className="px-4 py-3 text-slate-500 text-xs">Tự động tính từ BOM & Giá NCC</td>
              </tr>
              <tr className="bg-emerald-50/30">
                <td className="px-4 py-3 font-bold text-slate-800">3. Lợi nhuận gộp (Gross Profit)</td>
                <td className="px-4 py-3 text-right font-bold text-emerald-600">{formatMoney(kpis.totalRevenue - kpis.totalCOGS)}</td>
                <td className="px-4 py-3 text-right font-bold text-emerald-600">{(((kpis.totalRevenue - kpis.totalCOGS) / kpis.totalRevenue) * 100).toFixed(1)}%</td>
                <td className="px-4 py-3 text-slate-500 text-xs"></td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-amber-700">4. Chi phí vận hành (OPEX)</td>
                <td className="px-4 py-3 text-right font-bold text-amber-600">-{formatMoney(kpis.totalOpex)}</td>
                <td className="px-4 py-3 text-right font-medium text-amber-600">{((kpis.totalOpex / kpis.totalRevenue) * 100).toFixed(1)}%</td>
                <td className="px-4 py-3 text-slate-500 text-xs">Lương, Điện, Nước, Gas</td>
              </tr>
              <tr className="bg-slate-800 text-white">
                <td className="px-4 py-4 font-black text-lg">5. LỢI NHUẬN RÒNG (Net Profit)</td>
                <td className="px-4 py-4 text-right font-black text-lg text-emerald-400">{formatMoney(kpis.netProfit)}</td>
                <td className="px-4 py-4 text-right font-black text-emerald-400">{kpis.profitMargin.toFixed(1)}%</td>
                <td className="px-4 py-4 text-slate-400 text-xs">Dòng tiền cuối cùng</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'COST' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fadeIn">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-800">Giả lập giá mua nguyên liệu (Real-time P&L update)</h3>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600 border-b">
              <tr>
                <th className="px-4 py-3 font-semibold">Nguyên liệu</th>
                <th className="px-4 py-3 font-semibold text-right">Giá mua hiện tại</th>
                <th className="px-4 py-3 font-semibold text-center">Thay đổi giá (Giả lập)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(ingredientPrices).map(([id, ing]) => (
                <tr key={id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-800">{ing.name}</td>
                  <td className="px-4 py-3 text-right font-bold text-blue-600">{formatMoney(ing.price)} / {ing.unit}</td>
                  <td className="px-4 py-3 text-center">
                    <input 
                      type="number" 
                      className="w-32 px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-center outline-none focus:ring-2 focus:ring-blue-500"
                      value={ing.price}
                      onChange={(e) => handlePriceChange(id, e.target.value)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}