# Việc anh Sinh phải tự làm (cập nhật 2026-12-15)

Tích `[x]` khi xong. Nguồn: `docs/LEDGER.md` (T-0111 đến T-0118), `docs/CHO_ANH.md`, `docs/VIEC_DEM.md`.

## A. Bắt buộc, làm sớm

- [x] **A1. Đã áp migration `20261215040000` (kế toán siêu thị nhập/xuất kho)** (T-0117, T-0119)
  1. Gõ trong phiên Claude: `/kiem-migration 20261215040000_supermarket_gate_add_finance.sql`. Chờ kết quả.
  2. Nếu kết quả ổn, gõ đúng cụm: `áp prod 20261215040000`.
  3. Em áp một file, chạy truy vấn kiểm, ghi LEDGER.
  4. Trước khi áp nên có backup mới (bản mới nhất ở `C:\HNM_Backups` là 2026-12-14).

- [x] **A2. Đã siết (T-0120, T-0121): quyết việc siết quyền thu ngân ghi thẳng bảng siêu thị** (T-0118)
  - Vấn đề: 2 policy `rbac_supermarket_tx_write`, `rbac_supermarket_items_write` cho CASHIER/THUNGAN ghi thẳng 2 bảng kho siêu thị, nên cổng role ở hàm nhập/xuất bị vòng qua.
  - Anh trả lời 1 trong 2: "siết 2 policy" (em viết migration mới, anh duyệt rồi `áp prod`) hoặc "để nguyên".
  - Kèm: `thungan@hnm.vn` có phải tài khoản riêng của trưởng thu ngân không? (có / không)

- [x] **A3. Đổi mật khẩu 9 tài khoản thử `@hnm.vn`** (việc 10, LEDGER dòng 135)
  1. Mở https://supabase.com/dashboard, vào dự án `kbdiptqwriexfdmepofr`.
  2. Menu **Authentication** > **Users**.
  3. Với từng tài khoản `@hnm.vn`: bấm `...` > **Send password recovery** hoặc **Reset password**, đặt mật khẩu mới dài, khác nhau.
  4. Lưu mật khẩu vào trình quản lý mật khẩu, không gửi vào chat.
  5. Báo em "đã đổi 9 tài khoản" để ghi LEDGER.

## B. Cần anh quyết (em không tự quyết)

- [x] **B1. PR #6 và PR #8** (việc 9): phần an toàn của #8 đã áp (9B). Còn lại: lấy #8 phần siết 5 nhóm policy (nhánh `opt/viec9-a-pr8-as-is`), lấy #6 item master (nhánh `opt/viec9-c-pr6-item-master`), hay bỏ. Khuyên dùng: bỏ #6 cho đến khi anh muốn chuẩn hóa SKU; #8 phần còn lại cần danh sách vai trò anh duyệt.
- [x] **B2. Kho siêu thị, 3 điểm nghiệp vụ** (`docs/CHO_ANH.md` đầu file):
  - Banner "Chế độ Admin (Toàn quyền Kho)" gắn cứng ở `SupermarketWarehouse.jsx:58`: giữ hay đổi theo vai trò?
  - Số lượng `min="1"` ở `SupermarketWarehouse.jsx:110`: siêu thị có bán theo cân (0,5 kg) không?
  - Quyền nhập/xuất của mọi `authenticated` ở `20261212050000`: có muốn chỉ cho vài role không?
- [ ] **B3. Việc 8B: kho bị POS trừ** (`20261215020000`): chưa áp. Chỉ làm khi đã có dữ liệu lô kho (hiện `hnm_inventory_batches` 0 dòng, T-0109). Khi có dữ liệu, bảo em chạy truy vấn đọc tên kho rồi mới áp.
- [ ] **B4. Việc 7: POS trừ kho theo BOM** (`20261213130000`): đang hoãn. Mở lại khi anh nhập xong dữ liệu nhân sự và BOM (báo em "mở lại T-0022").
- [ ] **B5. Phạm vi "chuẩn chỉ" cho `MartCatalog.jsx` (POS bán lẻ)**: anh nói muốn kiểm điểm nào để em lập đặc tả.

## C. Thử tay trên giao diện thật (em chưa kiểm được)

- [ ] **C1. POS tầng 2 và offline outbox**: bán thử 1 đơn, tắt mạng, bán tiếp, bật mạng lại, xem đơn không trùng.
- [ ] **C2. Trang `/revenue-report`**: đăng nhập tài khoản ADMIN hoặc FINANCE, nhập thử file Excel doanh thu nhỏ, xem báo cáo. Đã áp DB (T-0115), nhưng giao diện chưa xem trên trình duyệt thật.
- [x] **C3. Cột "Đối tác (NCC)" tab lịch sử kho siêu thị** (T-0116): xem có hiện tên NCC thay vì `---`.
- [ ] **C4. Trigger lương**: thử tay bằng tài khoản MANAGER thật (T-0031).

## D. Chỉ anh được làm (ngoài quyền Claude Code)

- [ ] **D1. Deploy Vercel**: các thay đổi frontend sau lần deploy gần nhất (T-0114 trang báo cáo doanh thu, T-0116 cột NCC) chỉ lên web khi anh deploy trên dashboard Vercel. CHƯA XÁC MINH bản deploy hiện tại đã gồm chúng chưa.
- [ ] **D2. Gộp `ci-qa-gate-verify` vào `main`** khi anh thấy đủ ổn (em không push `main`).
