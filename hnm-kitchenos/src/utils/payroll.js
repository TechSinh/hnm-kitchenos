// src/utils/payroll.js

export const formatCurrency = (amount) => {
  if (!amount || isNaN(amount)) return '—';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

/**
 * Hàm tính toán lương tự động
 * @param {Object} currentData - Toàn bộ state hiện tại của form
 * @param {string} field - Tên trường vừa thay đổi (VD: agree_income)
 * @param {number|string} value - Giá trị mới
 * @returns {Object} - State mới đã được tính toán
 */
export const calculatePayroll = (currentData, field, value) => {
  let newData = { ...currentData, [field]: value };
  
  // 1. Tự động tính BHXH, BHYT, BHTN nếu thay đổi Lương HĐ
  if (field === 'agree_income') {
    const base = Number(value) || 0;
    newData.bhxh_amount = Math.round(base * 0.08); // 8%
    newData.bhyt_amount = Math.round(base * 0.015); // 1.5%
    newData.bhtn_amount = Math.round(base * 0.01); // 1%
  }

  // 2. Tự động tính Thực Lĩnh (Net)
  const income = Number(newData.agree_income) || 0;
  const otAmount = Number(newData.ot_total_amount) || 0;
  const allowance = Number(newData.allowances) || 0;
  
  const bhxh = Number(newData.bhxh_amount) || 0;
  const bhyt = Number(newData.bhyt_amount) || 0;
  const bhtn = Number(newData.bhtn_amount) || 0;
  const tax = Number(newData.tax_amount) || 0;
  
  const net = income + otAmount + allowance - (bhxh + bhyt + bhtn + tax);
  newData.net_income = net > 0 ? net : 0;

  return newData;
};