# TIẾP TỤC (cập nhật 2026-12-16, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- Trước phiên này: 050000-080000 (PIN), 100000 (`fn_transfer_stock` chống trùng), 110000 (sửa bàn giao khoa kiosk) đã áp production (T-0166, T-0170, T-0171). Bản chính Vercel `dpl_4K1ZzU6asieZgVntChnsFAbouuim`, anh đã Promote.
- T-0172 (commit `58320a6b`, ghi LEDGER `1af3f633`): lỗi `text = uuid` ở đường bắt đầu mẻ bệnh lý (`fn_prepare_therapeutic_orders_bom_fefo` -> `fn_update_therapeutic_order_status` -> `fn_process_export_fefo_internal`). Migration `20261216120000_fix_therapeutic_bom_ingredient_type.sql` (+ hoàn tác `docs/rollback/20261216120000_fix_therapeutic_bom_ingredient_type.undo.sql`), test `scripts/test-therapeutic-fefo-concurrent-local.mjs`.
- Kiểm local: test ĐỎ khi hoàn tác, XANH khi áp (2 mẻ đồng thời tồn đủ 1 = 1 phiếu xuất, tồn 10->2; gọi lại cùng khoá không trừ thêm); `npm run check:migrations` đạt; push qua hook QA.
- ĐÃ ÁP production theo lệnh `áp prod 20261216120000` sau `/kiem-migration` (AN TOÀN): `npx supabase db query --remote --yes -f ...` + `migration repair --remote --yes --status applied`. `node scripts/dbread.mjs`: hàm update_status có `i.ingredient_id::text`, hàm fefo_internal có 3 chỗ `ing_id::text`, cả hai security definer, anon không execute, `schema_migrations` max = 20261216120000.
- `dbread` trước khi áp: production chưa có BOM duyệt, phiếu xuất BOM, y lệnh, mẻ lâm sàng, lô tồn (đường này chưa từng chạy).
- Hoàn tất P1a idempotency: 13 RPC ghi kho đều đã có test gọi trùng/đồng thời trên local.

## ĐANG DỞ
- Không có file dở, cây làm việc sạch.

## BƯỚC TIẾP
- Phần non-prod của roadmap (`docs/ROADMAP_VAN_HANH.md`) gần hết; P2 (dòng 81) và P1b (dòng 84) là "sau pilot" và cần quyết định nghiệp vụ. Việc nhỏ làm được: `/review-ca-vang` cho migration 110000 và 120000 (phiên mới).

## CHƯA XÁC MINH
- Hàm bắt đầu mẻ bệnh lý chưa gọi thật trên production (chưa có dữ liệu).
- Bàn giao khoa bằng kiosk thật trên production; đăng nhập và vào ca PIN trên bản chính; `fn_transfer_stock` chưa gọi thật trên production.
- Literal kho `Hầm B1` trong 3 hàm production (`fn_process_export_fefo_internal`, `fn_receive_ingredient_batch`, `fn_update_therapeutic_order_status`) bị lỗi mã hoá; nhập/xuất dùng cùng chuỗi nên khớp nhau, chưa sửa (ghi `docs/CHO_ANH.md`).
- `fn_create_dish_bom(uuid,jsonb,text)` trên local ghi bảng cũ `hnm_bom_versions`; chưa kiểm production.
- `install-backup-schedule.ps1` chưa kiểm cú pháp; backup 16/12 chưa mã hoá.
- Chưa `/review-ca-vang` cho migration 110000 và 120000.

## ANH PHẢI LÀM
1. Thử bàn giao khoa bằng kiosk trên bản chính, báo em kết quả.
2. Cài lịch backup: `powershell -ExecutionPolicy Bypass -File scripts\install-backup-schedule.ps1` (đọc kế hoạch rồi thêm `-Install`).
3. Quyết định đợt 1 ở `docs/CHO_ANH.md`: điểm pilot, ngưỡng P4, kênh báo lỗi, thiết bị, danh sách người dùng.
