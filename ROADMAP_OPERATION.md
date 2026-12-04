# ROADMAP SIÊU UPDATE HNM KITCHENOS — CHIẾN DỊCH VẬN HÀNH THỰC CHIẾN

Mục tiêu: Đưa HNM KitchenOS vận hành chỉn chu, áp dụng AI Agent + MCP tự động hóa toàn diện, nâng cấp trải nghiệm POS & Bếp vượt trội so với các giải pháp thương mại (như Nahan).

URL Production Vercel: https://hnm-kitchenos-mbis-pham-tuan-sinh.vercel.app/

---

## 🎯 GIAI ĐOẠN 1: ĐÈ BẸP TRẢI NGHIỆM POS BÁN LẺ (QUẦY CĂNG TIN & TIỆN ÍCH)
- [x] **1.1. Sửa lỗi build & cài đặt môi trường dev chuẩn** (Khắc phục xung đột gói xlsx, build production thành công).
- [x] **1.2. Tích hợp VietQR Động Chuẩn Napas247**
  - Tự sinh mã QR động theo số tiền thực tế và mã đơn hàng của từng ca.
  - Khách quét là thanh toán đúng số tiền, không gõ nhầm.
- [x] **1.3. Hệ thống Loa Web Báo "Ting Ting" (Audio Chime & Speech Engine)**
  - Tích hợp âm thanh chuông thanh toán thành công trực tiếp từ Web/App không cần mua loa ngoài.
  - Đọc thành tiếng: "Đã nhận thanh toán [X] đồng".
- [ ] **1.4. Thiết kế In Bill Nhiệt 1 Chạm (80mm & 58mm)**
  - Template hóa đơn chuẩn gồm logo HNM, thông tin Căng tin BV Bạch Mai CS2, chi tiết món, thuế, mã QR tra cứu.
- [ ] **1.5. Cấu hình Tài khoản Ngân hàng Động trong Cài đặt Hệ thống**
  - Quản lý ngân hàng, số TK, tên chủ TK ngay trong tab Cài đặt (SystemSettings) thay vì fix cứng trong code.

---

## 🚀 GIAI ĐOẠN 2: THỰC THI QUY TRÌNH KHO & THỰC ĐƠN QT.39.HNM
- [ ] **2.1. Tự động hóa Khớp Nhu cầu Bếp với Tồn kho Thực tế (BOM vs Inventory)**
  - Tách bạch quyền: Bếp chỉ chọn thực đơn/định lượng; hệ thống tự trừ tồn kiểm kê 14h30 (BM.39.01) sinh PO mua sắm (BM.39.03).
- [ ] **2.2. Kiểm soát FEFO & Cảnh báo Hạn sử dụng**
  - Cảnh báo thời gian thực các mặt hàng dở dang cần dùng trước, chặn đặt mới đè lên tồn kho cũ.
- [ ] **2.3. Khung giờ Dốc hầm B1 (Ô Vàng vs Ô Xanh)**
  - Tự động phân luồng PO gửi NCC: Khung giờ 05h00-07h00 (Tươi sống) và 07h30-08h30 (Đồ khô/Hóa chất).

---

## 🛡️ GIAI ĐOẠN 3: AN TOÀN SUẤT ĂN BỆNH LÝ & CHỐNG KẸT LUỒNG BỆNH NHÂN
- [ ] **3.1. Rào chắn `blocksPatientMealDelivery: false`**
  - Đảm bảo lỗi hành chính chỉ cảnh báo mềm, không bao giờ chặn giao suất ăn y khoa.
- [ ] **3.2. Sổ Kiểm thực 3 Bước & Lưu mẫu ATTP (QĐ 1246)**
  - Chuẩn hóa BOM nước & cơm, tự bung khối lượng kiểm thực và lưu mẫu 150ml/24h.
- [ ] **3.3. Mobile Giao nhận Khoa phòng Ký điện tử (GNBL)**
  - Thao tác 1 chạm trên điện thoại tại giường bệnh/khoa phòng.

---

## 🤖 GIAI ĐOẠN 4: HỆ THỐNG MCP TOOLS & BOT TELEGRAM ĐIỀU HÀNH
- [ ] **4.1. MCP Server Tra cứu Báo cáo & Doanh thu Realtime**
  - Lãnh đạo chỉ cần hỏi Telegram: "Hôm nay doanh thu các quầy thế nào?" -> Trả biểu đồ và số liệu đối soát ngay.
- [ ] **4.2. MCP Server Cảnh báo Thất thoát & Lệch ca**
  - Cảnh báo tức thì khi nhân viên đóng ca có chênh lệch tiền mặt/chuyển khoản vượt hạn mức.
- [ ] **4.3. Dual-Engine Automation (Hermes x Gemini)**
  - Tự động đối soát dữ liệu và phản biện rủi ro vận hành đa AI.
