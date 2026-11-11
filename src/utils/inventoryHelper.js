// src/utils/inventoryHelper.js

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  const hours = d.getHours().toString().padStart(2, '0');
  const minutes = d.getMinutes().toString().padStart(2, '0');
  
  return `${hours}:${minutes} - ${day}/${month}/${year}`;
};

/**
 * Kiểm tra tính hợp lệ của Phiếu Nhập/Xuất
 * @returns {Object} { isValid: boolean, message: string }
 */
export const validateTransactionForm = (form) => {
  if (!form.product_id) {
    return { isValid: false, message: "Vui lòng chọn sản phẩm!" };
  }
  if (form.transaction_type === 'IN' && !form.supplier_id) {
    return { isValid: false, message: "Vui lòng chọn Nhà cung cấp cho phiếu Nhập!" };
  }
  if (!form.quantity || Number(form.quantity) <= 0) {
    return { isValid: false, message: "Số lượng phải lớn hơn 0!" };
  }
  return { isValid: true, message: "" };
};