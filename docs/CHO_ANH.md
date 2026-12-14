# Việc cần anh Sinh (chế độ đêm)

## Tóm tắt sáng 2026-12-15
- Sẵn sàng triển khai: **CÓ** cho nhánh `ci-qa-gate-verify`, vì nhánh KHÔNG có code hay migration mới so với `main`.
- Lệch giả định của yêu cầu đêm: production đã chạy code này từ 2026-12-14 (merge PR #2, `3a324e95`, LEDGER T-0099). Nhánh hơn `main` 19 commit, toàn tài liệu + 1 file test (`git diff --stat origin/main HEAD -- src supabase`).
- Đã kiểm: `npm run qa` 6/6 XANH (116,6 giây, 67 test file, exit 0). Không có lỗi để sửa.
- Đã kiểm: code gọi RPC kiosk/PIN đã rẽ nhánh theo phiên kiosk, không cần sửa. Hàm bị thu hồi hẳn không có nơi gọi trong `src/`.
- Không có gì để áp: salary-protection + HR_MANAGER đã apply (T-0031); ALLOWED_ORIGIN anh đã bỏ (T-0052); `evaluate-cv`, `review-document` chủ ý chưa deploy (T-0021). Lệnh + quay lui: `docs/TRIEN_KHAI_SANG.md`.
- Còn chặn (đều là quyết định của anh, không chặn việc gộp): POS trừ kho `20261213130000` hoãn (chưa có file hoàn tác, chưa chốt kho bị trừ); PR #6/#8 chưa duyệt.
- CHƯA XÁC MINH: Vercel có tự deploy khi `main` đổi không; mật khẩu 9 tài khoản thử đã đổi chưa; production hôm nay (không truy vấn Supabase/Vercel đêm nay vì cần hỏi).
- Cần anh làm sáng nay: đọc `docs/TRIEN_KHAI_SANG.md`, gộp PR vào `main` (bước 5), tick `docs/VIEC_DEM.md` 7-12 theo ý anh.

## Dừng đêm 2026-12-15 (chi tiết)
1. **Bước 3 của yêu cầu: "RPC kiosk/PIN đã bị thu hồi quyền"** — không sửa code. Vì sao: `LeftoverMealsTracker.jsx:269-274` và `MealSampleMobileStandalone.jsx:576-581` đã gọi hàm bọc khi có phiên kiosk; hàm gốc chỉ còn cho `authenticated` (`20261212140000`). Người chưa đăng nhập và không có phiên kiosk sẽ gặp `permission denied` rồi toast lỗi (đúng ý thiết kế). CHƯA XÁC MINH quyền `anon` hiện tại của `fn_dept_confirm_receipt` (cần truy vấn production, đêm nay không làm). Khuyên dùng: không đổi gì.
2. **Bước 4: "chuẩn bị migration salary-protection/HR_MANAGER"** — không viết migration mới vì đã apply (T-0031). Khuyên dùng: giữ nguyên; việc còn lại là thử tay trigger lương bằng tài khoản MANAGER thật.
3. **Bước 4: `review-document`** — không chuẩn bị deploy vì schema `document_metadata` thiếu cột nó ghi (T-0021). Cần anh quyết: duyệt tay hay AI duyệt, rồi mới viết migration. Khuyên dùng: bỏ qua đợt này.
4. **Bước 4: ALLOWED_ORIGIN** — cần tên miền production chính xác, em không đoán. Anh đã bỏ ở T-0052. Khuyên dùng: giữ `*`.
5. **Việc 7-9 (POS trừ kho, danh sách kho, PR #6/#8)** — dừng vì quyết định nghiệp vụ của anh và T-0022 đang hoãn (LEDGER T-0100). Khuyên dùng: để sau khi nhập xong dữ liệu nhân sự và BOM.
6. **Việc 10 (mật khẩu 9 tài khoản thử)** — CHƯA XÁC MINH đã đổi chưa; kiểm cần truy vấn production/đăng nhập thử nên đêm nay không làm, và không đoán. Khuyên dùng: anh đổi tay trên Supabase Auth rồi báo em ghi LEDGER.
7. **Việc 11 (`.gitignore`)** — theo CLAUDE.md phải chờ anh duyệt. Đề xuất: thêm `scripts/__pycache__/` và một mẫu cho bản lương đã điền (cần anh chốt tên thư mục/tên file lương thật, em không đoán). Khuyên dùng: duyệt thêm `scripts/__pycache__/` ngay.
8. **Đã sửa đêm nay (việc 12)** — ô Đơn vị trong biểu mẫu thành cảnh báo + 16 đơn vị; form 03 hiện "THIẾU BOM". CHƯA XÁC MINH bằng Excel thật (máy không có LibreOffice, chỉ so chuỗi công thức và chạy 11 test).
9. **Còn lỗ hổng cũ từ review T-0101** (chưa sửa, nhẹ): công thức `Tỷ lệ khớp = 1-ABS(lệch%)` coi xuất dư và xuất thiếu như nhau (cần kế toán xác nhận); khóa ô không có mật khẩu; số hàng cố định; `openpyxl` chưa khai báo ở requirements.
