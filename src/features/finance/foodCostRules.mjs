// src/features/finance/foodCostRules.mjs
// 🟢 Sửa đường dẫn lùi 3 cấp
import { decimalFraction } from '../../utils/decimalFraction.mjs';

export function calculateFoodCost(actualFoodCost, totalRevenue) {
  if (actualFoodCost === '' || totalRevenue === '') throw new Error('Nhập chi phí thực phẩm và doanh thu.');
  const cost = Number(actualFoodCost);
  const revenue = Number(totalRevenue);
  if (!Number.isFinite(cost) || !Number.isFinite(revenue) || cost < 0 || revenue <= 0) throw new Error('Chi phí phải không âm và doanh thu phải lớn hơn 0.');
  const message = 'Food Cost: Giá trị phải nhỏ hơn 1.000 tỷ và tối đa 8 chữ số thập phân.';
  const [c, cd] = decimalFraction(actualFoodCost, message);
  const [r, rd] = decimalFraction(totalRevenue, message);
  const numerator = c * rd * 100n;
  const denominator = r * cd;
  const hundredths = numerator * 100n / denominator;
  return { percent: Number(numerator) / Number(denominator), display: `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, '0')}`, status: numerator >= denominator * 73n ? 'CRITICAL_VIOLATION' : numerator >= denominator * 68n ? 'WARNING' : 'SAFE' };
}