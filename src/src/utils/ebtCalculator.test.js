// src/utils/debtCalculator.test.js
import { describe, it, expect } from 'vitest';
import { calculateDebtStatus } from './debtCalculator';

describe('Hàm tính toán công nợ calculateDebtStatus', () => {
  it('Trả về mảng rỗng nếu không có dữ liệu đầu vào', () => {
    expect(calculateDebtStatus([], [], [])).toEqual([]);
    expect(calculateDebtStatus(null, null, null)).toEqual([]);
  });

  it('Tính trạng thái PENDING (Chưa thanh toán) khi chưa có giao dịch nào', () => {
    const poData = [{ po_id: 'PO-01', total_amount: 1000000 }];
    const payData = []; // Chưa có thanh toán
    const result = calculateDebtStatus(poData, payData);

    expect(result[0].total_amount).toBe(1000000);
    expect(result[0].paid_amount).toBe(0);
    expect(result[0].debt_amount).toBe(1000000);
    expect(result[0].payment_status).toBe('PENDING');
  });

  it('Tính trạng thái PARTIAL (Thanh toán 1 phần)', () => {
    const poData = [{ po_id: 'PO-01', total_amount: 1000000 }];
    const payData = [{ po_id: 'PO-01', amount: 400000 }]; 
    const result = calculateDebtStatus(poData, payData);

    expect(result[0].paid_amount).toBe(400000);
    expect(result[0].debt_amount).toBe(600000);
    expect(result[0].payment_status).toBe('PARTIAL');
  });

  it('Tính trạng thái PAID (Đã tất toán) khi trả đủ hoặc trả dư', () => {
    const poData = [{ po_id: 'PO-01', total_amount: 1000000 }];
    
    // Trả đủ
    const payDataFull = [{ po_id: 'PO-01', amount: 1000000 }]; 
    const resultFull = calculateDebtStatus(poData, payDataFull);
    expect(resultFull[0].debt_amount).toBe(0);
    expect(resultFull[0].payment_status).toBe('PAID');

    // Trả dư (Để kiểm tra xem có bị âm tiền không)
    const payDataOver = [{ po_id: 'PO-01', amount: 1200000 }]; 
    const resultOver = calculateDebtStatus(poData, payDataOver);
    expect(resultOver[0].debt_amount).toBe(0); // Không được âm
    expect(resultOver[0].payment_status).toBe('PAID');
  });

  it('Ưu tiên tính tổng tiền từ bảng Payables (nếu có)', () => {
    const poData = [{ po_id: 'PO-01', total_amount: 1000000 }];
    const payables = [{ po_id: 'PO-01', amount: 1500000, status: 'ACTIVE' }];
    const result = calculateDebtStatus(poData, [], payables);

    // Tổng tiền phải bị ghi đè thành 1.5 triệu
    expect(result[0].total_amount).toBe(1500000);
    expect(result[0].debt_amount).toBe(1500000);
  });
});