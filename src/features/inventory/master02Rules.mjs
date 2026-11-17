import { decimalFraction } from '../../utils/decimalFraction.mjs';
const parseNumber = value => value === '' || value === null || value === undefined ? NaN : Number(value);
const fraction = value => decimalFraction(value, 'Master 02: Nhập số thập phân không âm, tối đa 8 chữ số sau dấu phẩy và nhỏ hơn 1.000 tỷ.');

export function calculateMaster02(item) {
  const norm = parseNumber(item.cleanNormPerServing);
  const servings = parseNumber(item.estimatedServings);
  const recovery = parseNumber(item.recoveryRate);
  const buffer = parseNumber(item.approvedBufferRate);
  const packageSize = parseNumber(item.packageSize);
  if (![norm, servings, recovery].every(Number.isFinite) || norm <= 0 || servings <= 0 || recovery <= 0) {
    throw new Error('MISSING_CORE_PO_DATA: Cần định mức sạch, số suất và tỷ lệ thu hồi lớn hơn 0.');
  }
  if (recovery > 1 || !Number.isFinite(buffer) || buffer < 0 || !Number.isFinite(packageSize) || packageSize <= 0) {
    throw new Error('Master 02: Tỷ lệ thu hồi tối đa 1, hệ số bù không âm và quy cách đóng gói phải lớn hơn 0.');
  }
  const [n, nd] = fraction(item.cleanNormPerServing);
  const [s, sd] = fraction(item.estimatedServings);
  const [r, rd] = fraction(item.recoveryRate);
  const [b, bd] = fraction(item.approvedBufferRate);
  const [p, pd] = fraction(item.packageSize);
  const numerator = n * s * rd * (bd + b) * pd;
  const denominator = nd * sd * r * bd * p;
  const packages = (numerator + denominator - 1n) / denominator;
  const quantity = Number(packages * p) / Number(pd);
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error('Master 02: Số lượng tính được không hợp lệ.');
  return quantity;
}
