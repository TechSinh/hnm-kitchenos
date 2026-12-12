# LEDGER — Sổ theo dõi thay đổi HNM KitchenOS

Nguồn sự thật duy nhất về tiến độ. Phiên mới chỉ cần đọc file này.
Mỗi thay đổi = một phiếu = một dòng. Ba trạng thái luôn tách rời:
**F** có file trong thư mục · **C** đã commit · **P** đã apply production.
Ô trạng thái ghi: `✔ <lệnh/ngày>`, `—` (chưa), hoặc `CHƯA XÁC MINH`.

## Quy trình cho thay đổi DB (một đường duy nhất)
1. Viết file migration mới trong `supabase/migrations/` (tên `YYYYMMDDHHMMSS_ten.sql`, timestamp lớn hơn file mới nhất).
2. Test: `npm run check:migrations` (PGlite). Có khoá/đồng thời thì thêm thử Postgres thật 2 kết nối.
3. Người dùng duyệt.
4. Apply bằng **Supabase CLI** (`supabase db push`) để version production trùng tên file. Không SQL ghi lẻ ngoài đường này.
5. Chạy truy vấn kiểm sau apply, ghi kết quả vào phiếu.
6. Cập nhật dòng sổ.

## Mẫu phiếu
```
ID:        T-0000
Mục tiêu:
Phạm vi:   (file, bảng, RPC)
Đổi DB:    có/không
Cách kiểm: (lệnh cụ thể)
Xong khi:
Rollback:
Chặn bởi:
```

## Cổng "xong" (tick đủ mới đóng phiếu)
- [ ] `npm run typecheck` và `npm run lint-critical` đạt (kèm kết quả)
- [ ] Test liên quan đạt
- [ ] RPC ghi dữ liệu idempotent · bảng mới có RLS+policy · `security definer` có `search_path`, không grant `anon` trừ kiosk có session token
- [ ] Phần chưa kiểm được ghi `CHƯA XÁC MINH` kèm lý do

## Phân vai
- **Người dùng:** duyệt, apply, deploy, chốt nghiệp vụ.
- **Claude Code:** viết migration/code/test, review, ghi sổ.
- **Hermes:** truy vấn production chỉ đọc, quét hàng loạt; gửi kèm mã phiếu, không ghi production.

## Sổ

| ID | Việc | F | C | P | Ghi chú |
|---|---|---|---|---|---|
| T-0001 | P0 idempotency PO/leftover (`20261212000000_p0_idempotency_po_leftover.sql`) | ✔ 2026-12-12 | ✔ 579ec0fc (chưa push) | ✔ 2026-12-12, 3 truy vấn kiểm đạt | Production ghi version `20261212055951`, lệch tên file. Xem T-0002 |
| T-0002 | Sửa lệch version trên production: `20261212055951`→`20261212000000` (T-0001), `20261212062418`→`20261212010000` (T-0003) | — | — | — | Là UPDATE trên `supabase_migrations.schema_migrations`; chưa làm, chờ xác nhận |
| T-0003 | Job dọn `hnm_rpc_idempotency` (giữ 30 ngày): `20261212010000_idempotency_cleanup.sql` + test | ✔ 2026-12-12 (check:migrations exit 0) | ✔ 4afa7447, chưa push | ✔ 2026-12-12 qua MCP; truy vấn kiểm: hàm có, `authenticated` không gọi được | Production ghi version `20261212062418`, lệch tên file (xem T-0002). Chỉ tạo hàm, không tạo lịch (pg_cron chưa cài) |
| T-0004 | Hermes nhiệm vụ 1: từ vựng role, RPC thiếu idempotency, `hnm_approval_requests` | ✔ báo cáo 2026-12-12 | — | — | Đã đối chiếu lại bằng SQL sống trên production: Hermes sai ở 2 điểm (anon exec, search_path của `fn_consume_batch`) |
| T-0005 | Migration `20261212020000_approval_requests_professional.sql` + `ApprovalManager.jsx` gọi RPC | ✔ 2026-12-12 (check:migrations exit 0; Postgres 17 thật: 8 phiên cùng khoá → 1 đề xuất, duyệt/từ chối đồng thời → 1 bên thắng) | ✔ 9fce9608, chưa push | — (lần apply 2026-12-12 bị từ chối ở bước xác nhận quyền, production không đổi: kiểm lại bằng SQL) | Phát hiện: UI đang ghi cột không tồn tại nên tạo đề xuất lỗi. Role duyệt ADMIN/MANAGER/FINANCE/KETOAN. Đã sửa thêm `local-production-baseline-fixture.sql` (thêm bảng). Thứ tự: apply migration TRƯỚC, deploy frontend SAU |
| T-0006 | Migration bảo mật `fn_approve_leftover_meal_with_pin`, `fn_verify_meal_sample_stage` (anon dùng PIN) | — | — | — | Chặn bởi T-0004 |
| T-0007 | Nhánh kiosk không session token chưa chống trùng | — | — | — | |
| T-0008 | Dọn hàm cũ: `fn_receive_purchase_order(uuid,varchar)`, `fn_create_po_from_requisition`, `fn_receive_po_and_create_debt` | — | — | — | |
| T-0009 | Kiểm `HNM_Database_Backup/`, `evidence/` đang bị git track (đề xuất `.gitignore` + `git rm --cached`) | — | — | — | Người dùng tự kiểm, bị chặn đọc |
| T-0011 | Thêm `set search_path` cho 5 hàm secdef: `fn_record_supplier_payment`, `fn_supermarket_import/sale/transaction`, `record_hospital_payment` (production sống, 2026-12-12) | — | — | — | Cần `pg_get_functiondef` từng hàm trước khi viết, tránh tạo overload |
| T-0012 | Idempotency cho `fn_record_supplier_payment`, `record_hospital_payment` (tiền), rồi `fn_supermarket_*`, `fn_consume_batch`, `fn_process_export`, `fn_receive_ingredient_batch` (bản cũ) | — | — | — | Hai `_v2` kho và 2 hàm thanh toán PO/NCC đã an toàn |
| T-0010 | `20261210100000_standardize_stocktake_approval` có trong repo, chưa apply | ✔ | ✔ | — | Siết role gửi duyệt: xem UI trước khi apply |
