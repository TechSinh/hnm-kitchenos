# TIẾP TỤC (cập nhật 2026-12-25, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- Áp production `20261225100000`, `20261225110000` (T-0223, ghi bù, `77de7ec`); kiểm chỉ đọc qua MCP `execute_sql` (T-0224, `52f15f5`).
- Anh Sinh Promote web production bản `52f15f5` (T-0225, `0cdaabd`); màn số suất chạy được, anh xác nhận (T-0226, `8ab9ff4`).
- T-0205 siết quyền ghi biên bản bàn giao: migration `20261225120000` + undo + test (T-0227, `a042036`); `node supabase/tests/handover-slip-write-roles-pglite.mjs`, `npm run check:migrations`, `npm run qa:fast` 5/5 XANH.
- `/kiem-migration` (T-0228, `690dd39`); áp production theo lệnh `áp prod 20261225120000` (T-0229, `fa93811`).

## ĐANG DỞ
- Không có.

## BƯỚC TIẾP
- Chờ anh báo lần ký biên bản đầu tiên trên điện thoại giao hàng. Lỗi thì xem `src/features/clinical-meals/MobileWardDeliveryView.jsx:1173` (gọi `fn_verify_and_confirm_ward_handover`, lỗi quyền là `FORBIDDEN_HANDOVER_ROLE`).
- Hoàn tác nếu cần: `docs/rollback/20261225120000_handover_slip_write_roles.undo.sql` rồi xoá dòng version.

## CHƯA XÁC MINH
- Chưa ký thử biên bản trên giao diện thật; chưa thử từng vai trên production (mới kiểm catalog).
- Máy giao hàng đăng nhập bằng tài khoản nào (production có 1 tài khoản COURIER).
- Giá vốn món có gia vị sau khi đổi sang gam: chưa xem trên web.
- Quyền xoá biên bản chỉ ADMIN/MANAGER là mặc định em chọn, chờ anh xác nhận.

## ANH PHẢI LÀM
1. Điện thoại giao hàng: đăng nhập tài khoản giao hàng, lần giao tới ký biên bản như thường; lỗi thì chụp màn hình gửi em.
2. Khi tiện: xem giá vốn một món có gia vị, số bất thường thì báo.
