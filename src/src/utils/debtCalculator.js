// src/utils/debtCalculator.js

/**
 * Hàm thuần túy (Pure Function) tính toán trạng thái công nợ của từng PO.
 * @param {Array} poData - Mảng danh sách Đơn mua hàng (Purchase Orders)
 * @param {Array} payData - Mảng danh sách Lịch sử thanh toán (Supplier Payments)
 * @param {Array} payables - Mảng danh sách công nợ gốc (Supplier Payables - có thể null)
 * @returns {Array} - Mảng PO đã được tính toán số tiền nợ, đã trả, trạng thái.
 */
export const calculateDebtStatus = (poData = [], payData = [], payables = null) => {
  if (!poData || !Array.isArray(poData)) return [];

  return poData.map((po) => {
    // 1. Xác định tổng tiền của PO
    // Ưu tiên lấy từ bảng payables (nếu có), nếu không thì lấy từ PO gốc
    let total = Number(po.total_amount || po.final_amount || po.total || 0);
    
    if (payables && Array.isArray(payables)) {
      const poPayable = payables.find(
        (p) => String(p.po_id) === String(po.po_id) && p.status !== 'VOID'
      );
      if (poPayable) {
        total = Number(poPayable.amount || total);
      }
    }

    // 2. Tính tổng số tiền đã thanh toán cho PO này
    // So khớp po_id hoặc id (đề phòng trường hợp id là UUID)
    const paid = (payData || [])
      .filter(
        (pay) => String(pay.po_id) === String(po.po_id) || String(pay.po_id) === String(po.id)
      )
      .reduce((sum, pay) => sum + Number(pay.amount || pay.paid_amount || 0), 0);

    // 3. Tính số nợ còn lại
    const debt = total - paid;

    // 4. Xác định trạng thái
    let status = 'PENDING'; // Chưa thanh toán
    if (total > 0 && paid >= total) {
      status = 'PAID'; // Đã tất toán
    } else if (paid > 0) {
      status = 'PARTIAL'; // Thanh toán 1 phần
    }

    // Trả về object PO đã được bổ sung thông tin tài chính
    return {
      ...po,
      total_amount: total,
      paid_amount: paid,
      debt_amount: debt > 0 ? debt : 0, // Không để số âm
      payment_status: status,
    };
  });
};