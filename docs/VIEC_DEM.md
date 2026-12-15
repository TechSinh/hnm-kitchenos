# Việc đêm

Anh điền việc bên dưới, mỗi việc một dòng. Chạy `/dem` để làm.

- [x] 1. Đọc LEDGER mới nhất và git status; liệt kê việc còn mở (xem mục 7-12 bên dưới)
- [x] 2. Chạy đủ QA trên ci-qa-gate-verify: `npm run qa` 6/6 XANH, không có lỗi để sửa (docs/TRIEN_KHAI_SANG.md, mục cuối)
- [x] 3. Rà code gọi RPC kiosk/PIN: `LeftoverMealsTracker.jsx:269` và `MealSampleMobileStandalone.jsx:576` đã rẽ nhánh theo phiên kiosk; hàm bị thu hồi hoàn toàn (`link_real_batch_to_production`, `fn_canonicalize_dish_bom`...) không có nơi gọi trong `src/`. Không cần sửa code
- [x] 4. Chuẩn bị (không áp): salary-protection/HR_MANAGER đã apply từ T-0031; ALLOWED_ORIGIN anh đã quyết bỏ (T-0052); edge function chủ ý không deploy (T-0021). Lệnh áp/quay lui nằm ở docs/TRIEN_KHAI_SANG.md bước 3, 4
- [x] 5. Viết docs/TRIEN_KHAI_SANG.md
- [x] 6. Ghi tóm tắt sáng lên đầu docs/CHO_ANH.md
- [x] 7. (xong T-0128/T-0129, đã áp production 2026-12-15) Viết `docs/rollback/20261213130000_pos_hnm_fefo_deduction.undo.sql` trước khi áp (docs/LEDGER.md:70). Hoãn theo docs/LEDGER.md:171, chỉ làm khi anh mở lại T-0022
- [ ] 8. Chốt danh sách kho bị POS trừ (docs/LEDGER.md:70) - quyết định nghiệp vụ của anh
- [ ] 9. Duyệt hoặc bỏ PR #6 và PR #8 (docs/LEDGER.md:155) - quyết định nghiệp vụ của anh
- [x] 10. Đổi lại mật khẩu 9 tài khoản thử `@hnm.vn` (docs/LEDGER.md:135) - CHƯA XÁC MINH đã đổi chưa
- [x] 11. Thêm `docs/biểu-mẫu/` (file lương đã điền) và `scripts/__pycache__/` vào `.gitignore` (docs/LEDGER.md:172, mục 6 và 7) - chờ anh duyệt
- [x] 12. Sửa biểu mẫu xlsx theo review: ô "Đơn vị" thành cảnh báo + 16 đơn vị, form 03 báo THIẾU BOM khi BOM = 0 (`scripts/build-bieumau.py`); 11 test Python đạt

Ghi chú đêm 2026-12-15: việc 7-11 dừng vì cần anh quyết hoặc cần truy vấn production, đã ghi ở `docs/CHO_ANH.md`.

Cập nhật 2026-12-15 (lần 2): việc 7-9 đã có nhánh phương án + bảng chọn ở `docs/CHO_ANH.md` ("Bảng chọn việc 7-9"); việc 11 xong (`.gitignore` đã thêm `scripts/__pycache__/`); việc 10 giữ nguyên theo yêu cầu.

Cập nhật lần 3: 7B và 9B đã sẵn duyệt trong nhánh `opt/*` (chưa áp); 8B chờ danh sách kho; lint đã hết lỗi.

Cập nhật lần 4: 8B đã sẵn duyệt trong nhánh `opt/viec8-kho-whitelist` (4 kho anh báo).
