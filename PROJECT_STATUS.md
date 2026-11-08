# 🚀 DỰ ÁN HNM KITCHENOS - BẢN BÀN GIAO TRẠNG THÁI (HANDOVER)
**Ngày cập nhật:** Cuối phiên làm việc hôm nay.

### [x] Chặng 1 — mốc hoàn thành kiểm thử cục bộ (Local Test)
- Đã có fixture WIP riêng cho PGlite để kiểm tra chuyển tồn giả lập và rào chắn quyền; không thay thế RPC hoặc sổ kho thật. Màn hình WIP tạm khóa chốt ca vì chưa có ca thật, POS và BOM đáng tin cậy.
- Mốc Local Test được ghi nhận theo yêu cầu: lần kiểm tra gần nhất đạt 55/55 test Node, 54/54 migration trên PGlite với fixture và build thành công.
- **Giới hạn chưa nghiệm thu:** lần kiểm tra gần nhất còn 65 lỗi và 9 cảnh báo lint, 228 lỗi TypeScript; frontend vẫn gọi API kho cũ và staging chưa được xác minh. Fixture không cung cấp RPC WIP cho Supabase Local/Staging. Mốc này không xác nhận mọi bài kiểm thử, chức năng hay điều kiện vận hành đã hoàn tất.

### [~] Chặng 2 — chuẩn bị POS T2/T4 và đối soát
- Đã bổ sung migration và giao diện để ADMIN liên kết trình duyệt với tầng T2/T4, RPC mới kiểm tra thông tin thiết bị và thu hồi quyền RPC bán cũ. Các migration chưa áp dụng trên Supabase; hàng đợi bán cũ thiếu thông tin thiết bị được giữ lại để đối soát, không tự đồng bộ.
- Theo lựa chọn vận hành, mọi POS (kể cả POS tổng) phải gắn T2/T4 và chỉ chốt khi tất cả thiết bị liên quan đã xác nhận đồng bộ. Còn phải triển khai cưỡng chế ở máy chủ, xử lý giao dịch ngoại tuyến tồn đọng và cơ chế xác nhận; ảnh chụp đối soát hiện tại chưa phải chốt sổ an toàn.

### [~] Module 4–5 — chuẩn hóa dữ liệu thật
- Đã bổ sung lưu trữ mềm sự cố ATTP đã kết thúc và sát hạch SOP cho ADMIN/QA, cùng trigger chặn xóa vật lý; migration chưa áp dụng trên Supabase.
- Chưa có RPC an toàn đầy đủ cho nhập PO và chuyển WIP, chưa chuyển màn hình xuất kho sang FEFO v2; chưa có ánh xạ chức danh tin cậy để giới hạn sửa/xóa đơn giá NCC riêng cho TQL_DU_AN và KE_TOAN_DU_AN. CRUD và RBAC hai module chưa hoàn thiện; test PGlite không xác nhận staging.

### [~] Module 7–9 — chuẩn hóa dữ liệu thật
- Module 8 bổ sung sửa và lưu trữ mềm tình huống/poster cho ADMIN/QA, có kiểm tra phiên bản và chống gửi trùng; lịch sử đánh giá được giữ. Migration chưa áp dụng trên Supabase.
- Chưa có CRUD đầy đủ cho khảo sát, ngân hàng câu hỏi Visual A1 và chấm câu trả lời trực tuyến; điểm 10 câu hiện vẫn do người đánh giá nhập. Chưa liên thông đủ dữ liệu Module 2–8 vào 09 checklist hoặc hoàn thiện CRUD báo cáo/hao hụt và OT tự động.

## 1. BỐI CẢNH CHUNG
- **Dự án:** HNM KitchenOS - Hệ thống Quản trị Bếp ăn Bệnh viện & Nhà hàng.
- **Công nghệ:** React 19 (Vite), TypeScript, TailwindCSS, Supabase (PostgreSQL, Auth, RLS).
- **Kiến trúc cốt lõi:** 
  - Sử dụng **RPC Functions (Database Transactions)** cho các nghiệp vụ kho phức tạp (Nhập/Xuất/Hủy) để đảm bảo tính toàn vẹn dữ liệu, tránh lệch kho khi mất mạng.
  - Áp dụng nguyên tắc **FEFO** (Hết hạn trước - Xuất trước) triệt để.
  - Fix lỗi RLS (Row Level Security) đệ quy vô hạn bằng hàm `SECURITY DEFINER`.
  - Bỏ qua lỗi bộ nhớ đệm (PGRST204) của PostgREST bằng cách gọi RPC trực tiếp xuống Database.

## 2. CÁC CỘT MỐC ĐÃ HOÀN THÀNH (MỤC I -> IV)
- **Hệ thống Auth:** Đã fix lỗi phân quyền (Admin/Viewer), chữ thường hóa role_code để hiển thị đúng Sidebar.
- **Dashboard (ExecutiveDashboard):** Kết nối Supabase Realtime. Có sẵn cơ chế nhận Webhook/API từ MISA (để đồng bộ hóa đơn).
- **B1 Routing (ProductionCommandCenter):** Kanban board, cập nhật trạng thái nấu ăn thời gian thực.
- **Lịch trực (ScheduleManager):** Kết nối DB, xếp ca làm việc.
- **Cài đặt (SystemSettings):** Lưu cấu hình cơ sở vào bảng `system_settings`.
- **MỤC IV - QUẢN TRỊ KHO (Vừa đại tu xong 100%):**
  - **Nhập kho:** Dùng RPC `fn_process_import` (Cộng tồn kho + Tạo Lô + Cập nhật giá).
  - **Xuất kho:** Dùng RPC `fn_process_export` (Tạo phiếu + Trừ tồn kho + Trừ lùi Lô FEFO).
  - **Kiểm kê:** Đồng bộ chênh lệch vào cả Tồn kho tổng và Lô (tự động tạo Lô điều chỉnh nếu thừa).
  - **Hao hụt (Waste):** Dùng RPC `fn_create_waste_record` (Ghi nhận + Trừ tồn kho + Trừ Lô FEFO).
  - **Cảnh báo Hạn dùng:** Đã fix lỗi lệch múi giờ (Timezone bug), hiển thị chính xác số ngày còn lại.

## 3. CÁC HÀM RPC QUAN TRỌNG ĐÃ TẠO TRÊN SUPABASE
*(Ghi chú lại để AI mới biết mà không cần viết lại)*
- `fn_insert_inventory_batch`: Thêm lô hàng.
- `fn_deduct_batches_fefo`: Trừ lùi số lượng vào các lô theo hạn sử dụng.
- `fn_process_import`: Xử lý trọn gói nhập kho.
- `fn_process_export`: Xử lý trọn gói xuất kho.
- `fn_create_waste_record`: Xử lý trọn gói hủy hàng.

## 4. NHỮNG VIỆC CẦN LÀM TIẾP THEO (ROADMAP)
- **Mục V (Thu mua & NCC):** Kết nối luồng Đơn mua hàng (PO) với Nhập kho. Khi duyệt PO thì tự động sinh phiếu Nhập kho.
- **Mục VI (Tài chính & P&L):** Đẩy chi phí Hao hụt (Waste) và Giá vốn (COGS) vào báo cáo P&L. Hoàn thiện biểu đồ tài chính.
- **Mục VII (Nhân sự & Lương):** Kết nối bảng lương thật, tính toán dựa trên dữ liệu chấm công.
- **Mục VIII (QA & Tài liệu):** Kết nối Database cho Nhật ký xử phạt.

## 5. LƯU Ý KHI LÀM VIỆC VỚI AI
- Luôn cung cấp **Full Code** khi sửa file, không cung cấp đoạn code rời rạc.
- Khi gặp lỗi liên quan đến Database (PGRST, RLS, Trigger), ưu tiên viết hàm RPC (PostgreSQL) thay vì cố gắng sửa code Frontend.{

## 6. TIẾN ĐỘ 9 MODULE THEO PROJECT_ROADMAP.md

`[x]` Được người dùng ghi nhận trong mốc hành chính Local/Mock; **không** xác nhận hoàn thành toàn bộ đặc tả, kiểm thử hay nghiệm thu từng chức năng. Mốc 9/9 (100%) chỉ tính theo số module được ghi nhận, không phải tỷ lệ hoàn thiện hoặc kiểm thử của sản phẩm. Các giới hạn dưới đây vẫn còn hiệu lực.

- [x] Module 1 — Tổ chức, RBAC & ma trận 32 MTCV: chưa xác nhận đầy đủ ma trận 32 MTCV và 43 vị trí.
- [x] Module 2 — SABL: đã bổ sung 6 khung bữa, UI, validation và migration RPC cho chu trình dispatch → vận chuyển → bàn giao → đối chiếu tại giường → thu khay; cần áp dụng migration trên Supabase trước khi vận hành thực tế.
- [x] Module 3 — Đã bổ sung công thức PO Master 02, rào chắn phát hành, giao diện rã đông, sơ chế và kiểm thực; migration chưa áp dụng trên Supabase, ghi chú rã đông vào Mẫu số 2 vẫn cần chọn liên kết thủ công và chưa xác nhận đầy đủ môi trường thật.
- [x] Module 4 — Đã bổ sung tổng hợp Food Cost toàn hệ thống, SLA kho, phân công và nhắc ca trên Dashboard khi mở trang. Migration chưa áp dụng; còn thiếu danh mục kho/tủ đầy đủ, đôn đốc/xác nhận xử lý, phân nhóm điểm bếp và kiểm chứng dữ liệu nguồn thực tế.
- [x] Module 5 — Đã bổ sung Dashboard sự cố và phê duyệt QA/ADMIN tạm thời cho sát hạch đạt. Chưa có phê duyệt ISO chính thức/cấp chứng nhận, nội dung TC1–TC6 hoặc nhắc nền; migration chưa áp dụng.
- [x] Module 6 — Có màn hình POS T2/T4, tiến độ 15 mục, cảnh báo 7 mốc và ảnh chụp đối soát theo tầng. Chưa hoàn thành đăng ký/xác nhận đồng bộ tất cả thiết bị, ghi nhận thời điểm bán ngoại tuyến và chốt sổ an toàn; chưa liên thông MISA, phê duyệt hủy hóa đơn hoặc xác nhận danh sách 13 mốc chính thức.
- [x] Module 7 — Đã bắt đầu nhập khảo sát CSAT nội bộ theo 6 tiêu chí, 4 mức và 4 kênh; điểm 1 tạo ticket chuyển tuần tự 5 bước. Chưa tích hợp khảo sát công khai và KPI; migration chưa áp dụng.
- [x] Module 8 — Có danh mục nhập tình huống/poster, ghi checklist AIDET 5 bước và ghi điểm Visual A1 do người đánh giá chấm. Chưa có bộ 30 tình huống, 15 poster và đề 10 câu chính thức, sửa danh mục, thi trực tuyến hoặc phân công đào tạo lại; migration chưa áp dụng.
- [x] Module 9 — Có nhập báo cáo tuần, tổng hợp NCR/ATTP và hao hụt kg/g theo kỳ, chấm AI và rà soát danh mục 09 checklist. OT tự động tạm hoãn vì chưa có dữ liệu nghỉ; tổng hao hụt chưa phân loại thức ăn dư, checklist chưa nghiệm thu và migration chưa áp dụng.{

## 7. KIỂM THỬ MOCK MODULE 3

- Vào **Nhật ký Rã đông & Sơ chế** hoặc **Kiểm thực 3 bước**; dữ liệu mẫu chỉ lưu trong bộ nhớ và mất khi tải lại trang.
- Ghi chú rã đông có thể được chọn liên kết thủ công vào bước 2 của sổ C.5.05-BM. Migration `20261109013000_module3_food_safety.sql` cần được kiểm thử và áp dụng cùng các migration phụ thuộc trên môi trường phù hợp trước khi dùng dữ liệu thật.
- PO Master 02 dùng migration `20261109014000_master02_purchase_order.sql`: số lượng do cơ sở dữ liệu tính lại bằng số thập phân chính xác; Mock Data mô phỏng khóa NCC hạng D nhưng không gửi PO hay nhập kho thật.

## 8. MODULE 4 ĐANG TRIỂN KHAI

- Food Cost có thể nhập thủ công hoặc bấm tổng hợp theo ngày toàn hệ thống: doanh thu POS và SABL đã hoàn thành cộng với nhau, giá vốn lấy từ phiếu xuất kho, không cộng chi phí sản xuất ước tính. Cần kiểm chứng phân loại xuất kho và dữ liệu nguồn trước khi dùng thực tế; không có phân bổ theo điểm bếp. Mock dùng số liệu mẫu cố định, không lấy giao dịch thật. Bấm ghi báo cáo mới tạo yêu cầu RCA/CAPA khi vi phạm từ 73%; hộp thư nội bộ `ADMIN_BOD` cho mọi ADMIN xem, không gửi email.
- Điểm lịch sử NCC bắt đầu từ 10, trừ 5 điểm cho mỗi NCR được ghi trong kỳ, tối thiểu 0; NCC hạng D bị chặn tạo/phát hành PO trên cơ sở dữ liệu và trong Mock Data. NCR ghi tại trang chấm điểm xuất hiện trong sổ kho, dùng chung dữ liệu với đánh giá NCC.
- Nhật ký kho ghi ca sáng/chiều, kiểm tra điều kiện kho khô, tủ mát và tủ đông; nhiệt độ ngoài ngưỡng vẫn được lưu cùng cảnh báo. Sổ sự cố C.5.01-BM lưu thời điểm ghi do máy chủ xác nhận, đánh dấu trễ quá 30 phút và lưu lịch sử phân công theo `staff_code`; chưa gửi thông báo chủ động hoặc xác nhận hoàn tất. Danh sách 200 bản ghi gần nhất không thay thế cơ chế tự động nhắc ca.
- Các migration Module 4 từ `20261109015000_food_cost_monitor.sql` đến `20261109020000_storage_incidents.sql` và Module 5 từ `20261109021000_sop_assessments.sql` đến `20261109023000_food_safety_incidents.sql` cần được áp dụng sau các migration phụ thuộc trên môi trường phù hợp; chưa áp dụng production.

## 8.1. MODULE 5 BẮT ĐẦU TRIỂN KHAI

- Trang sát hạch lưu kết quả theo danh mục `staff`, xét ngưỡng lý thuyết 80%, đủ 6/6 tiêu chí và loại trực tiếp. TC1–TC6 hiện chỉ là mã chưa có nội dung chính thức; không phê duyệt ISO hoặc cấp quyền vận hành.
- Trang sự cố ATTP ghi trạng thái khẩn cấp, thời điểm báo và cảnh báo CHEF/QA nội bộ; phát hiện tái diễn trong tháng và yêu cầu trình RCA cho ADMIN xem trước khi đóng. Diễn biến và cảnh báo trễ 15 phút hiện khi mở trang sự cố hoặc Dashboard, chưa có nhắc nền. RCA nội bộ không gửi email. Các bản ghi sự cố không có API xóa vật lý.
- Dashboard Ban Lãnh đạo đã hiển thị sự cố đang mở và đối chiếu hai ca trên 200 nhật ký kho gần nhất; chỉ cập nhật khi mở trang, không có danh mục đầy đủ hoặc nhắc nền. Phê duyệt tạm do QA/ADMIN thực hiện, không phải xác nhận NV_ISO và không cấp chứng nhận.
- Migration `20261109024000_sop_provisional_approval.sql` và `20261109025000_canteen_milestones.sql` chưa áp dụng; cần kiểm thử cùng các migration phụ thuộc trên môi trường phù hợp.
- Module 6 giữ cả 15 mục roadmap vì phần mô tả ghi 13 mốc nhưng danh sách đánh số 15. Đối soát ghi ảnh chụp theo ngày/tầng: doanh thu POS `COMPLETED` có tầng và thời điểm tạo trên máy chủ từ 11:00 đến trước 13:00 giờ Việt Nam; giao dịch thiếu tầng được đếm riêng và loại khỏi tổng. Chỉ lưu sau 13:00; tiền lẻ, tiền mặt và chuyển khoản nhập thủ công. Đây không phải chốt sổ; giao dịch ngoại tuyến đồng bộ muộn có thể bị thiếu hoặc sai thời điểm. POS tổng sử dụng tầng thiết bị sau khi triển khai migration mới. POS T4 dùng cùng luồng dữ liệu với T2; chế độ Mock chưa hỗ trợ thực đơn/thanh toán POS T2/T4 và không đồng bộ hàng đợi POS. Mock đối soát dùng doanh thu mẫu, không liên thông giao dịch thật; hủy hóa đơn chưa được mở, MISA chưa liên thông.
- Migration `20261109026000_canteen_pos_reconciliation.sql` cần áp dụng sau các migration phụ thuộc trên môi trường phù hợp; chưa áp dụng production.
- Module 7: trang CSAT nội bộ dành cho ADMIN/QA ghi 6 tiêu chí, 4 mức và 4 kênh; khảo sát mức 1 tạo ticket có thể chuyển từng bước. Chưa ghi nội dung xử lý từng bước, chưa tính KPI và chưa kết nối trang khảo sát công khai cũ. Mock chỉ lưu trong bộ nhớ. Migration `20261109027000_csat_workflow.sql` chưa áp dụng, cần kiểm thử cùng các migration phụ thuộc trên môi trường phù hợp.
- Module 8: trang AIDET & Visual A1 cho ADMIN/QA nhập thêm danh mục tình huống, poster và ghi từng bước đánh giá theo nhân sự; nhập điểm chấm ngoài hệ thống cho 10 câu và phân loại 0–4 / 5–7 / 8–10. Chỉ hiển thị yêu cầu đào tạo lại, chưa tạo phân công hay chứng nhận. Danh mục chỉ thêm, chưa sửa; số lượng 30/15 là mục tiêu, không phải dữ liệu đã xác nhận. Mock chỉ lưu trong bộ nhớ. Migration `20261109028000_aidet_visual_a1.sql` chưa áp dụng và cần thử cùng migration phụ thuộc trên môi trường phù hợp.
- Module 9: trang báo cáo quản trị dành cho ADMIN ghi số OT hai tuần, nguyên nhân, thức ăn dư và số suất do người dùng nhập; kỳ báo cáo 7 ngày. Không tính % OT khi tuần trước bằng 0; lệch suất bằng thực tế trừ kế hoạch. Có truy vấn NCR và sự cố ATTP hiện tại theo kỳ tối đa 31 ngày (không phải ảnh chụp lịch sử), hiển thị loại lặp trong kỳ và đề xuất nhập thủ công. Đánh giá AI 30 ngày gồm 7 điểm do người dùng chấm với giới hạn 15/15/20/15/15/10/10. Trợ lý là các quy tắc cố định, không dùng mô hình AI hoặc gửi dữ liệu ra ngoài.
- Đã đối chiếu danh mục 09 checklist do người dùng cung cấp trên giao diện; đây không phải nghiệm thu hoặc biểu mẫu kiểm tra đầy đủ. Phần PCCC/điện và các chức năng còn thiếu cần triển khai riêng. OT tự động tạm hoãn theo lựa chọn của người dùng vì chấm công chưa có thời gian nghỉ; chưa quản lý biến động nhân sự hoặc gửi đề xuất.
- Tổng hợp thử nghiệm hao hụt trong `waste_records` theo kỳ tối đa 31 ngày, gộp mọi lý do và quy đổi kg/g; dòng đơn vị khác được đếm riêng. Đây là tổng hao hụt, không phải thức ăn dư sau ca; Mock chưa có nguồn sổ hao hụt. Migration `20261109029000_management_reports.sql` và `20261109030000_waste_reporting.sql` chưa áp dụng và cần thử trên môi trường phù hợp.
- Mock Data chỉ lưu trong bộ nhớ và mất khi tải lại trang; không thay thế thông báo hoặc hồ sơ thực tế.

## 9. KIỂM THỬ MOCK MODULE 2

- Môi trường development có thể bật Mock Data bằng `VITE_ENABLE_MOCK_DATA=true`; chế độ này chỉ cấp phiên demo cục bộ và không gọi Supabase từ các luồng xác thực, ERP hay SABL.
- Tài khoản demo: `demo@hnm.local` / `hnm-demo`. Hai y lệnh mẫu được khởi tạo trong bộ nhớ khi tải trang và trở về trạng thái ban đầu khi tải lại.
- Không sử dụng Mock Data cho production hoặc dữ liệu thật.{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}