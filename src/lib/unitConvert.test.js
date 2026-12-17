import { describe, it, expect } from 'vitest';
import { toStockQty } from './unitConvert';

describe('toStockQty', () => {
  it('kg -> g nhân 1000, không lệch số thực', () => {
    expect(toStockQty(2, 'kg', 'g')).toBe(2000);
    expect(toStockQty(0.3, 'Kg', ' g ')).toBe(300);
  });
  it('g -> kg chia 1000', () => {
    expect(toStockQty(500, 'g', 'kg')).toBe(0.5);
  });
  it('cùng đơn vị, thiếu đơn vị hoặc cặp khác giữ nguyên', () => {
    expect(toStockQty(2, 'g', 'g')).toBe(2);
    expect(toStockQty(2, '', 'g')).toBe(2);
    expect(toStockQty(2, undefined, 'g')).toBe(2);
    expect(toStockQty(3, 'chai', 'g')).toBe(3);
  });
});
