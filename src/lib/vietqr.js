// Utility sinh URL VietQR chuẩn Napas247 (Quick link VietQR không cần API key)
export const DEFAULT_BANK_CONFIG = {
  bankId: 'MB', // MBBank
  accountNo: '0987654321', // Số TK mẫu HNM (có thể đổi trong SystemSettings hoặc localStorage)
  accountName: 'CONG TY CP TM HOANG NHAT MINH',
  template: 'compact2', // template: compact, compact2, qr_only, print
};

export function getBankConfig() {
  try {
    const saved = localStorage.getItem('hnm_pos_bank_config');
    if (saved) {
      return { ...DEFAULT_BANK_CONFIG, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.error('Lỗi đọc cấu hình ngân hàng POS:', e);
  }
  return DEFAULT_BANK_CONFIG;
}

export function saveBankConfig(config) {
  try {
    localStorage.setItem('hnm_pos_bank_config', JSON.stringify(config));
  } catch (e) {
    console.error('Lỗi lưu cấu hình ngân hàng POS:', e);
  }
}

/**
 * Sinh link ảnh VietQR
 * @param {number} amount - Số tiền giao dịch
 * @param {string} orderInfo - Nội dung chuyển khoản (tối đa 25 ký tự không dấu)
 * @param {object} customConfig - Cấu hình ngân hàng tùy chọn
 */
export function generateVietQrUrl(amount, orderInfo = 'HNM POS', customConfig = null) {
  const cfg = customConfig || getBankConfig();
  const cleanInfo = encodeURIComponent(orderInfo.slice(0, 25));
  // Định dạng chuẩn API VietQR công khai: https://img.vietqr.io/image/<BANK_ID>-<ACCOUNT_NO>-<TEMPLATE>.png?amount=<AMOUNT>&addInfo=<DESCRIPTION>&accountName=<ACCOUNT_NAME>
  return `https://img.vietqr.io/image/${cfg.bankId}-${cfg.accountNo}-${cfg.template}.png?amount=${Math.round(amount)}&addInfo=${cleanInfo}&accountName=${encodeURIComponent(cfg.accountName)}`;
}
