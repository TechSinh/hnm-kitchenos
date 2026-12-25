# TIẾP TỤC (cập nhật 2026-12-25, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- Áp production `20261225100000`, `20261225110000` (T-0223, ghi bù, `77de7ec`); kiểm chỉ đọc qua MCP `execute_sql` (T-0224, `52f15f5`).
- Anh Sinh Promote web production bản `52f15f5` (T-0225, `0cdaabd`); màn số suất chạy được, anh xác nhận (T-0226, `8ab9ff4`).
- T-0205 siết quyền ghi biên bản bàn giao: migration `20261225120000` + undo + test (T-0227, `a042036`); `node supabase/tests/handover-slip-write-roles-pglite.mjs`, `npm run check:migrations`, `npm run qa:fast` 5/5 XANH.
- `/kiem-migration` (T-0228, `690dd39`); áp production theo lệnh `áp prod 20261225120000` (T-0229, `fa93811`).

## ĐANG DỞ
- Không có.

## BƯỚC TIẾP
- T-0230: anh báo ký biên bản "Ok rồi". T-0231: màn Nhập hàng (Bếp) bắt buộc số lô (`acf19308`), production đã là `524fe7e4` (T-0232).
- Việc non-prod còn lại là P2/P1b (roadmap xếp sau pilot, cần migration và ngưỡng/quyền do anh chốt). `/qa-traceability` không đưa lại menu vì T-0055 anh đã duyệt ẩn.

- T-0235: đã áp `20261225130000` (quyền đơn mua). Tiếp: soạn vá 3 bảng `sales_transaction_items`, `hnm_hospital_invoice_items`, `hnm_purchase_order_items`; chưa thử màn `/po` bằng tài khoản thật.

## CHƯA XÁC MINH
- Màn `/import` sau T-0231 chưa mở trên trình duyệt. Chưa thử từng vai trên production (mới kiểm catalog).
- Máy giao hàng đăng nhập bằng tài khoản nào (production có 1 tài khoản COURIER).
- Giá vốn món có gia vị sau khi đổi sang gam: chưa xem trên web.
- Quyền xoá biên bản chỉ ADMIN/MANAGER là mặc định em chọn, chờ anh xác nhận.

## ANH PHẢI LÀM
1. Tải lại `/import` trên web production, điền đủ (kể cả hạn dùng), chỉ để trống số lô: phải bị chặn. Khi có hàng về, nhập một lô thật.
2. Khi tiện: xem giá vốn một món có gia vị, số bất thường thì báo.
