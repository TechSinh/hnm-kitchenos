export function debtExportRows(debts) {
  return [
    ['SỐ LIỆU TẠM TÍNH THEO BỘ LỌC VÀ DỮ LIỆU ĐÃ TẢI — CHƯA ĐỐI CHIẾU, KHÔNG DÙNG ĐỂ QUYẾT TOÁN'],
    ['Nhà cung cấp', 'Điện thoại', 'Giá trị mua (đ)', 'Đã thanh toán (đ)', 'Công nợ tạm tính (đ)', 'Số ngày quá hạn ước tính'],
    ...debts.map(debt => [debt.name, debt.phone || '', debt.totalPurchase, debt.totalPaid, debt.currentDebt, debt.overdueDays]),
  ];
}
