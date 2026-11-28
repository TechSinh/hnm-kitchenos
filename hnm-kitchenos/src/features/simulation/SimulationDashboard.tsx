import { useState, useMemo } from 'react';
import { simulateFoodCost, type SimulationInputs } from './simulationEngine';

export default function SimulationDashboard() {
  const [inputs, setInputs] = useState<SimulationInputs>({
    totalRevenue: 40000000,
    laborCost: 10000000,
    fixedOverhead: 5000000,
    targetFoodCostPercent: 35,
    items: [
      { id: 'PROTEIN', name: 'Thịt & Hải sản', baseCost: 6300000, deltaPercent: 0 },
      { id: 'PRODUCE', name: 'Rau củ quả', baseCost: 2520000, deltaPercent: 0 },
      { id: 'CARBS', name: 'Gạo & Tinh bột', baseCost: 2100000, deltaPercent: 0 },
      { id: 'PANTRY', name: 'Gia vị & Dầu ăn', baseCost: 1680000, deltaPercent: 0 },
      { id: 'PACKAGING', name: 'Bao bì & Tiêu hao', baseCost: 1400000, deltaPercent: 0 }
    ]
  });

  const result = useMemo(() => simulateFoodCost(inputs), [inputs]);

  const handleSliderChange = (id: string, val: number) => {
    setInputs(prev => ({
      ...prev,
      items: prev.items.map(item => item.id === id ? { ...item, deltaPercent: val } : item)
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex justify-center">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CỘT TRÁI: SLIDERS */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-800 mb-2">🎛 Giả lập Biến động Giá NVL</h2>
          <p className="text-sm text-slate-500 mb-6">Kéo thanh trượt để xem tác động tức thời</p>
          
          {inputs.items.map(item => (
            <div key={item.id} className="mb-6">
              <div className="flex justify-between mb-2">
                <span className="font-semibold text-slate-700">{item.name}</span>
                <span className={`font-bold px-2 py-0.5 rounded text-sm ${
                  item.deltaPercent > 0 ? 'bg-red-100 text-red-600' : 
                  item.deltaPercent < 0 ? 'bg-emerald-100 text-emerald-600' : 
                  'bg-slate-100 text-slate-500'
                }`}>
                  {item.deltaPercent > 0 ? '+' : ''}{item.deltaPercent}%
                </span>
              </div>
              <input 
                type="range" min="-30" max="50" step="1"
                value={item.deltaPercent}
                onChange={(e) => handleSliderChange(item.id, Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
          ))}
        </div>

        {/* CỘT PHẢI: KẾT QUẢ */}
        <div className="space-y-6">
          <div className={`p-6 rounded-2xl shadow-sm border ${
            result.warningLevel === 'CRITICAL' ? 'bg-red-50 border-red-200' : 
            result.warningLevel === 'WARNING' ? 'bg-amber-50 border-amber-200' : 
            'bg-emerald-50 border-emerald-200'
          }`}>
            <h3 className="text-sm font-bold uppercase tracking-wider mb-2 opacity-70">Tỷ lệ Food Cost Mô phỏng</h3>
            <div className="flex items-end gap-3">
              <div className={`text-5xl font-black ${
                result.warningLevel === 'CRITICAL' ? 'text-red-600' : 
                result.warningLevel === 'WARNING' ? 'text-amber-600' : 'text-emerald-600'
              }`}>
                {result.foodCostPercent}%
              </div>
              <div className="mb-2 font-medium opacity-60">/ Trần: {inputs.targetFoodCostPercent}%</div>
            </div>
            {result.warningLevel === 'CRITICAL' && <p className="mt-2 text-red-700 font-semibold text-sm">🚨 VƯỢT TRẦN!</p>}
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4 border-b pb-2">Chi tiết Tài chính (Ngày)</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Doanh thu:</span>
                <span className="font-bold">{inputs.totalRevenue.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tổng chi phí NVL:</span>
                <span className="font-bold text-blue-600">{result.totalSimulatedFoodCost.toLocaleString('vi-VN')} đ</span>
              </div>
              <div className="flex justify-between pt-2 border-t font-bold text-base">
                <span>Lợi nhuận ròng:</span>
                <span className={result.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                  {result.netProfit.toLocaleString('vi-VN')} đ
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}