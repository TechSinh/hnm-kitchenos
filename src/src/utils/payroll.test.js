// src/utils/payroll.test.js
import { describe, it, expect } from 'vitest';
import { calculatePayroll, formatCurrency } from './payroll';

describe('Hàm tính lương calculatePayroll', () => {
  
  // Kịch bản 1: Nhập Lương Hợp Đồng (Gross), hệ thống phải tự tính BHXH, BHYT, BHTN
  it('Tự động tính các khoản bảo hiểm khi nhập Lương HĐ', () => {
    const initialData = {}; // Dữ liệu trống ban đầu
    const result = calculatePayroll(initialData, 'agree_income', '15000000');

    // Kiểm tra lương HĐ được lưu đúng
    expect(result.agree_income).toBe('15000000');
    
    // BHXH = 15.000.000 * 8% = 1.200.000
    expect(result.bhxh_amount).toBe(1200000);
    
    // BHYT = 15.000.000 * 1.5% = 225.000
    expect(result.bhyt_amount).toBe(225000);
    
    // BHTN = 15.000.000 * 1% = 150.000
    expect(result.bhtn_amount).toBe(150000);
    
    // Thực lĩnh (Net) = 15.000.000 - (1.200.000 + 225.000 + 150.000) = 13.425.000
    expect(result.net_income).toBe(13425000);
  });

  // Kịch bản 2: Thêm tiền làm thêm giờ (OT) và Phụ cấp
  it('Cộng thêm tiền OT và Phụ cấp vào Thực lĩnh', () => {
    // Giả sử đã có dữ liệu lương cơ bản
    const currentData = {
      agree_income: 10000000,
      bhxh_amount: 800000,
      bhyt_amount: 150000,
      bhtn_amount: 100000,
      tax_amount: 0,
      net_income: 8950000 // Net ban đầu
    };

    // 1. Thêm tiền OT (500.000)
    const step1 = calculatePayroll(currentData, 'ot_total_amount', '500000');
    expect(step1.net_income).toBe(9450000); // 8.950.000 + 500.000

    // 2. Thêm phụ cấp (300.000)
    const step2 = calculatePayroll(step1, 'allowances', '300000');
    expect(step2.net_income).toBe(9750000); // 9.450.000 + 300.000
  });

  // Kịch bản 3: Thêm Thuế TNCN (Khấu trừ)
  it('Trừ Thuế TNCN vào Thực lĩnh', () => {
    const currentData = {
      agree_income: 10000000,
      bhxh_amount: 800000,
      bhyt_amount: 150000,
      bhtn_amount: 100000,
      net_income: 8950000 
    };

    const result = calculatePayroll(currentData, 'tax_amount', '200000');
    // Thực lĩnh phải bị trừ đi 200.000
    expect(result.net_income).toBe(8750000); 
  });

  // Kịch bản 4: Trường hợp Thực lĩnh bị âm (Do khấu trừ quá nhiều)
  it('Không cho phép Thực lĩnh (Net) bị âm', () => {
    const currentData = {
      agree_income: 5000000,
      bhxh_amount: 400000,
      bhyt_amount: 75000,
      bhtn_amount: 50000,
      ot_total_amount: 0,
      allowances: 0
    };

    // Khấu trừ thuế lên tới 10 triệu (cao hơn cả lương)
    const result = calculatePayroll(currentData, 'tax_amount', '10000000');
    
    // Thay vì ra số âm, hàm phải trả về 0
    expect(result.net_income).toBe(0); 
  });

  // Kịch bản 5: Nhập dữ liệu rỗng hoặc không hợp lệ
  it('Xử lý an toàn khi dữ liệu nhập vào bị rỗng', () => {
    const result = calculatePayroll({}, 'agree_income', '');
    expect(result.agree_income).toBe('');
    expect(result.bhxh_amount).toBe(0);
    expect(result.bhyt_amount).toBe(0);
    expect(result.bhtn_amount).toBe(0);
    expect(result.net_income).toBe(0);
  });
});

describe('Hàm định dạng tiền tệ formatCurrency', () => {
  it('Định dạng đúng chuẩn VNĐ', () => {
    // Lưu ý: Kết quả trả về có thể chứa ký tự khoảng trắng đặc biệt tùy môi trường (ví dụ: 15.000.000 ₫)
    const result = formatCurrency(15000000);
    expect(result).toContain('15.000.000');
    expect(result).toContain('₫');
  });

  it('Trả về dấu gạch ngang nếu giá trị không hợp lệ', () => {
    expect(formatCurrency(null)).toBe('—');
    expect(formatCurrency(undefined)).toBe('—');
    expect(formatCurrency('abc')).toBe('—');
  });
});