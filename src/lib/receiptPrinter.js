// Utility in hóa đơn nhiệt tiêu chuẩn F&B (Khổ 80mm & 58mm) không cần cài driver cồng kềnh
export function printReceipt({
  storeName = 'CĂNG TIN & TIỆN ÍCH BỆNH VIỆN BẠCH MAI CS2',
  companyName = 'CÔNG TY CP THƯƠNG MẠI HOÀNG NHẬT MINH',
  locationName = 'Tầng 1 - Siêu thị tiện ích',
  orderId = `POS-${Date.now().toString().slice(-6)}`,
  cashier = 'Thu ngân ca trực',
  items = [],
  totalAmount = 0,
  paymentMethod = 'CASH',
  amountReceived = 0,
  changeAmount = 0,
  date = new Date(),
}) {
  const printWindow = window.open('', '_blank', 'width=420,height=600');
  if (!printWindow) {
    alert('Trình duyệt đang chặn cửa sổ pop-up in. Vui lòng cho phép mở pop-up.');
    return;
  }

  const formatVnd = (val) => new Intl.NumberFormat('vi-VN').format(Number(val) || 0) + ' đ';

  const itemsHtml = items
    .map(
      (item) => `
      <tr style="border-bottom: 1px dashed #ddd; font-size: 13px;">
        <td style="padding: 6px 0; text-align: left;">
          <div style="font-weight: 700; color: #111;">${item.name || item.product_name}</div>
          <div style="font-size: 11px; color: #666;">${item.quantity} x ${formatVnd(item.price || item.unit_price)}</div>
        </td>
        <td style="padding: 6px 0; text-align: right; font-weight: 700; vertical-align: top; color: #111;">
          ${formatVnd((item.price || item.unit_price) * item.quantity)}
        </td>
      </tr>
    `
    )
    .join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <title>Phiếu Thanh Toán - ${orderId}</title>
      <style>
        @page {
          margin: 0;
          size: 80mm auto;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          margin: 0;
          padding: 12px 14px;
          color: #000;
          background: #fff;
          width: 76mm;
          box-sizing: border-box;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: 700; }
        .divider { border-top: 1px dashed #444; margin: 8px 0; }
        .divider-double { border-top: 2px dashed #000; margin: 10px 0; }
        table { width: 100%; border-collapse: collapse; }
      </style>
    </head>
    <body>
      <div class="text-center">
        <div style="font-size: 14px; font-weight: 900; line-height: 1.2; text-transform: uppercase;">${companyName}</div>
        <div style="font-size: 11px; font-weight: 700; color: #333; margin-top: 2px;">${storeName}</div>
        <div style="font-size: 10px; color: #666; margin-top: 1px;">Khu vực: ${locationName}</div>
        <div style="font-size: 10px; color: #666;">Hotline / Phản ánh: 0987.654.321</div>
      </div>

      <div class="divider"></div>

      <div class="text-center" style="margin: 6px 0;">
        <div style="font-size: 15px; font-weight: 900; letter-spacing: 0.5px;">PHIẾU THANH TOÁN</div>
        <div style="font-size: 11px; font-weight: 600; color: #444; font-family: monospace;">Mã: ${orderId}</div>
      </div>

      <div style="font-size: 11px; line-height: 1.5; color: #333;">
        <div>Thời gian: ${date.toLocaleString('vi-VN')}</div>
        <div>Thu ngân: ${cashier}</div>
        <div>Hình thức: ${paymentMethod === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản VietQR'}</div>
      </div>

      <div class="divider"></div>

      <table>
        <thead>
          <tr style="border-bottom: 1px solid #000; font-size: 11px; text-transform: uppercase;">
            <th style="padding: 4px 0; text-align: left;">Mặt hàng</th>
            <th style="padding: 4px 0; text-align: right;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div class="divider-double"></div>

      <table style="font-size: 12px; line-height: 1.6;">
        <tr style="font-size: 14px; font-weight: 900;">
          <td style="padding: 2px 0;">TỔNG CỘNG:</td>
          <td class="text-right" style="padding: 2px 0;">${formatVnd(totalAmount)}</td>
        </tr>
        ${
          paymentMethod === 'CASH'
            ? `
          <tr>
            <td>Tiền khách đưa:</td>
            <td class="text-right">${formatVnd(amountReceived)}</td>
          </tr>
          <tr style="font-weight: 700;">
            <td>Tiền thối lại:</td>
            <td class="text-right">${formatVnd(changeAmount)}</td>
          </tr>
        `
            : `
          <tr>
            <td>Trạng thái:</td>
            <td class="text-right font-bold" style="color: #059669;">Đã thanh toán (Napas247)</td>
          </tr>
        `
        }
      </table>

      <div class="divider"></div>

      <div class="text-center" style="margin-top: 10px; font-size: 10px; color: #555;">
        <p style="margin: 2px 0; font-weight: 700;">Cảm ơn Quý khách & Hẹn gặp lại!</p>
        <p style="margin: 2px 0;">Quý khách vui lòng kiểm tra lại hàng hóa và tiền thối trước khi rời quầy.</p>
        <p style="margin: 4px 0 0; font-family: monospace; font-size: 9px; color: #888;">Powered by HNM KitchenOS</p>
      </div>

      <script>
        window.onload = function() {
          window.print();
          setTimeout(function() {
            window.close();
          }, 300);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
