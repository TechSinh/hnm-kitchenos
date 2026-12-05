# ROADMAP SIÊU UPDATE HNM KITCHENOS — CHIẾN DỊCH THỰC CHIẾN (CHUẨN ĐỐI ĐẦU NAHAN.VN)

**Mục tiêu:** Nâng cấp toàn diện HNM KitchenOS đạt chuẩn vận hành & trải nghiệm F&B hàng đầu, tối ưu vượt trội khi thi đấu trực tiếp với **[Nahan.vn](https://nahan.vn/)**, tích hợp AI Agent + MCP điều hành 24/7 cho Bệnh viện Bạch Mai - Cơ sở 2.

**URL Production Vercel:** [https://hnm-kitchenos-mbis-pham-tuan-sinh.vercel.app/](https://hnm-kitchenos-mbis-pham-tuan-sinh.vercel.app/)

---

## 🎯 GIAI ĐOẠN 1: NÂNG CẤP GIAO DIỆN & TỐC ĐỘ POS BÁN LẺ (CHUẨN F&B NAHAN)
- [x] **1.1. Sửa lỗi build & môi trường:** Khắc phục triệt để lỗi build production, xung đột xlsx, đóng gói mượt mà.
- [x] **1.2. Khắc phục lỗi Crash POS Mobile:** Sửa lỗi biến `cartItemsCount` trên màn hình POS Tầng 2 khi xem giỏ hàng.
- [x] **1.3. Đồng bộ UI POS Căng tin T2/T4 chuẩn Nahan:**
  - Thiết kế bảng chọn món trực quan, phân nhóm danh mục rõ ràng (Tab nhóm món động).
  - Nút bấm to (Big Touch Target) chống bấm nhầm giờ cao điểm, kèm badge đếm số lượng trực tiếp trên từng thẻ món.
  - Phím tính tiền nhanh (10k, 20k, 50k, 100k, 200k, 500k và nút "Vừa đủ tiền").
- [x] **1.4. Tối ưu VietQR Động & Loa Web Audio "Ting Ting" Realtime:**
  - Tự động sinh mã VietQR theo chuẩn Napas247 tương thích mọi App ngân hàng (đã test thành công trên POS T2).
  - Tích hợp nút test loa "Thử loa Ting-ting" trực tiếp trên thanh công cụ POS để thu ngân chủ động kiểm tra âm lượng.
  - Bộ phát Web Audio đa tần + SpeechSynthesis Utterance đọc số tiền thu ngân rảnh tay.
- [x] **1.5. In Bill Nhiệt 1 Chạm (Khổ 80mm & 58mm):**
  - Tối ưu chế bản in hóa đơn nhiệt tiêu chuẩn F&B cho cả 2 khổ giấy thông dụng 80mm và 58mm.
  - Tích hợp nút in nhanh trực tiếp trên giỏ hàng POS T2 và Mart T1, tự động tính tổng, tiền khách đưa, tiền thối lại và mã tra cứu.
- [x] **1.6. Chế độ Bán Hàng Offline & Sync Outbox Chống Trùng:**
  - Tích hợp IndexedDB Outbox lưu trữ đơn hàng ngoại tuyến khi mất kết nối mạng.
  - Tự động hiển thị thanh trạng thái `PosOutboxStatus` và nút "Thử đồng bộ" ngay khi mạng khôi phục.
  - Đồng bộ toàn diện trên cả POS Căng tin T2/T4 và POS Siêu thị T1 MartCatalog.

---

## 🚀 GIAI ĐOẠN 2: QUẢN TRỊ ĐỊNH MỨC NGUYÊN LIỆU & QUY TRÌNH KHO QT.39.HNM
- [x] **2.1. Tự động hóa Khớp Nhu cầu Bếp với Tồn kho (BOM vs Inventory):**
  - Tự động tính toán số lượng đề xuất mua dựa trên tồn an toàn Min-Stock và đối trừ tồn kho thực tế (`AutoPOManager` tại `/po-auto`).
  - Hỗ trợ tạo ngay Đơn Mua Hàng (PO) gửi duyệt chỉ bằng 1 chạm mà không cần nhập liệu thủ công.
- [x] **2.2. Kiểm soát FEFO & Cảnh báo Hạn sử dụng (Batch/Expiry Tracker):**
  - Giám sát lô hàng thực tế theo nguyên tắc FEFO (Hết hạn trước - Xuất trước).
  - Tự động phân loại mức độ rủi ro (Đỏ: Cận date <= 3 ngày, Vàng: Cận date <= 7 ngày, Xanh: An toàn).
  - Tính năng 1 chạm "Xả hàng / Hủy lô" bảo đảm an toàn thực phẩm tại `/expiry`.
- [x] **2.3. Khung giờ Dốc Hầm B1 Phân Luồng Ô Vàng vs Ô Xanh:**
  - Chuẩn hóa phân luồng tiếp nhận nguyên vật liệu theo quy trình `QT.39.HNM`:
    - **Ô Vàng (05h00 - 07h00):** Tiếp nhận thực phẩm tươi sống/đông lạnh (thịt, cá, rau củ), đo nhiệt độ tâm và kiểm thực Bước 1.
    - **Ô Xanh (07h30 - 08h30):** Tiếp nhận đồ khô, gia vị, gạo, bao bì tiêu hao và hóa chất tẩy rửa.
  - Tích hợp trực quan hóa phân luồng ngay trên Phiếu nhập kho nguyên liệu (`/import`).
- [x] **2.4. Bảng Tra Cứu SKU Master V1.2 & Barem Hao Hụt Rã Đông Hầm B1:**
  - Chuẩn hóa 15 mặt hàng đạm chủ lực (`RM-PR-001-KG` đến `RM-PR-015-KG`) neo cứng trong động cơ MCP đối soát.
  - Ban hành Biểu mẫu Barem test hao hụt rã đông mẫu ngẫu nhiên cho TQL Loan và Lệnh điều hành hiện trường.

---

## 🛡️ GIAI ĐOẠN 3: AN TOÀN SUẤT ĂN BỆNH LÝ & CHỐNG KẸT LUỒNG BỆNH NHÂN
- [x] **3.1. Rào chắn Bất khả xâm phạm (`blocksPatientMealDelivery: false`):**
  - Khóa cứng nguyên tắc: Lỗi hành chính / chứng từ chỉ phát cảnh báo mềm, tuyệt đối không làm kẹt luồng chế biến và giao suất ăn bệnh nhân tại `/clinical-meals`.
- [x] **3.2. Sổ Kiểm thực 3 Bước & Lưu Mẫu ATTP Điện tử (QĐ 1246):**
  - Tự động hóa biểu mẫu kiểm thực 3 bước (Trước chế biến - Trong chế biến - Trước khi ăn) và theo dõi lưu mẫu 24h tại `/qa-three-step`.
- [x] **3.3. Ký Nhận Khoa Phòng Điện tử (GNBL Mobile View):**
  - Giao diện mobile chuyên dụng 1 chạm cho điều dưỡng khoa phòng ký nhận bàn giao suất ăn tại `/ward-delivery-mobile`.
- [x] **3.4. Hệ Thống Kiểm Toán Hồ Sơ Suất Ăn Y Khoa HĐ 02 (82 mã SABL):**
  - Động cơ MCP `hnm_clinical_audit_engine.py` (Tool 13 `audit_clinical_meals`) tự động quét đối soát phiếu giao nhận, phát hiện phiếu thiếu chữ ký điều dưỡng và tự động xuất bảng đối soát thanh quyết toán VAT 8% chuẩn thông tư Bộ Y tế.

---

## 🤖 GIAI ĐOẠN 4: HỆ THỐNG ĐIỀU HÀNH THÔNG MINH MCP & TELEGRAM BOT
- [x] **4.1. MCP Server Báo cáo Doanh thu & Dòng tiền Realtime:**
  - Tích hợp cụm MCP Server chuyên biệt `/opt/data/mcp-lab/` (`hnm_ops_server.py`, `hnm_core_server.py`, `hnm_dot3_server.py`).
  - Hỗ trợ tra cứu trạng thái kho, tính toán chỉ số rủi ro thất thoát (Value x Probability) và đối soát PO tự động.
- [x] **4.2. Cảnh báo Lệch Ca & Thất thoát Tức thì:**
  - Kết nối hàng đợi cảnh báo `/opt/data/mcp-lab/alert_queue.json` và cơ chế giám sát rò rỉ dòng tiền theo ca bán hàng POS.
- [x] **4.3. Dual-AI Council (Hermes x Gemini):**
  - Khóa chặt giao thức đối chiếu đa AI: Gemini (Chiến lược & Vĩ mô) kết hợp Hermes (Thực chiến hiện trường & Pre-Mortem) điều hành 24/7.

---
## ⚡ PHẦN BỔ SUNG: CƠ CHẾ TỐI ƯU TOÀN DIỆN (PA 3 CẢI TIẾN)
- [x] **Cổng chặn thông minh + Van an toàn 15 phút (Timeout Window = 15 min):** 
  - PO vượt định mức bị giữ lại (Pending Hold), tự động bắn Interactive Telegram Alert kèm 3 nút bấm tương tác (`Phê duyệt đè`, `Yêu cầu giải trình`, `Từ chối vĩnh viễn`).
  - Kích hoạt Safety Floor (50% nhu cầu tối thiểu) cho mặt hàng thiết yếu nếu quá thời gian chờ, bảo đảm không đứt gãy chuỗi cung ứng.
- [x] **Bảo toàn luồng suất ăn bệnh nhân (`blocksPatientMealDelivery: false`):** Suất ăn bệnh lý luôn được ưu tiên xử lý, lỗi chứng từ chuyển sang cảnh báo hậu kiểm (Soft-Warning).
- [x] **Xử lý OCR & Idempotency Sync:** Bộ lọc Fuzzy Matching chống nhầm lẫn `0/O`, `1/I` và cơ chế khóa Idempotency Key chống trùng lặp đơn hàng khi đồng bộ lại từ Offline Mode.

---
## 👑 QUYẾT ĐỊNH CHỐT HẠ TỪ HỘI ĐỒNG 3 CHUYÊN GIA (THỰC THI TOÀN DIỆN)
- [x] **1. White-list Auto-Approval (Chuyên gia Trần Văn Minh):** 
  - Đưa 15 mặt hàng đạm cốt lõi theo hợp đồng khung vào danh mục trắng tự động duyệt 100% theo thực đơn y lệnh, loại bỏ hoàn toàn tình trạng kẹt hàng giờ cao điểm 5h-7h hầm B1.
- [x] **2. Xác nhận phát sinh 1 chạm cho Điều dưỡng (Chuyên gia Nguyễn Thị Thu Hà):** 
  - Thay thế mã PIN rườm rà bằng cơ chế xác nhận nhanh 1 chạm trên mobile app, tự động ghi log theo tài khoản đăng nhập để không làm gián đoạn chuyên môn y tế.
- [x] **3. Local-First SQLite Gateway (TS. Lê Hoàng Nam):** 
  - Chuyển đổi mô hình xử lý hầm B1 sang Local Gateway độc lập trong giờ cao điểm, background sync ngầm lên Supabase Production, triệt tiêu hoàn toàn rủi ro nghẽn mạng.

---
## 📷 TÍCH HỢP PHẦN CỨNG THỰC CHIẾN: MÁY CHẤM CÔNG QUÉT MẶT & CAMERA IMOU (HẦM B1)
- [x] **Smart Gate Service (`smart_gate_service.py`):** 
  - Khởi tạo module kết nối đồng bộ 15 phút từ máy chấm công khuôn mặt hầm B1 lên Supabase.
  - Tích hợp sự kiện Event-Driven Snapshot từ Camera Imou kết hợp xác thực PO tự động, tạo chuỗi bằng chứng không thể chối cãi cho khu vực tiếp nhận nguyên liệu.
