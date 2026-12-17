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

// T-0190 kiosk: tồn/giá lấy từ danh mục (đơn vị kho) rồi hiện theo đơn vị dòng của bếp.
describe('toStockQty theo cách kiosk gọi', () => {
  it('tồn kho 500 g hiện 0,5 kg ở dòng tính kg', () => {
    expect(toStockQty(500, 'g', 'kg')).toBe(0.5); // (stockQty, đơn vị kho, đơn vị dòng)
  });
  it('giá 20 đ/g hiện 20.000 đ/kg ở dòng tính kg; dòng tính g giữ 20', () => {
    expect(toStockQty(20, 'kg', 'g')).toBe(20000); // (unitPrice, đơn vị dòng, đơn vị kho)
    expect(toStockQty(20, 'g', 'g')).toBe(20);
  });
  it('kho tính kg, dòng tính g: tồn 2 kg hiện 2000 g, giá 20.000 đ/kg hiện 20 đ/g', () => {
    expect(toStockQty(2, 'kg', 'g')).toBe(2000);
    expect(toStockQty(20000, 'g', 'kg')).toBe(20);
  });
});

// T-0191 nhập kho: số lượng và giá nhập theo đơn vị kho, giá lẻ theo g không bị làm tròn.
describe('toStockQty cho phiếu nhập kho', () => {
  it('giá 20,5 đ/g đổi sang kg không mất phần lẻ', () => {
    expect(toStockQty(20.5, 'kg', 'g')).toBe(20500);
  });
  it('lượng lẻ 0,001 kg = 1 g', () => {
    expect(toStockQty(0.001, 'kg', 'g')).toBe(1);
  });
});
