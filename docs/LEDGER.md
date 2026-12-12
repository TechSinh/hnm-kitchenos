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
| T-0002 | Sửa lệch version T-0001 trên production | — | — | — | Đề xuất `supabase migration repair` đổi `20261212055951` thành `20261212000000`. Cần người dùng duyệt |
| T-0003 | Job dọn `hnm_rpc_idempotency` (giữ 30 ngày) | — | — | — | |
| T-0004 | Hermes nhiệm vụ 1: từ vựng role, RPC thiếu idempotency, `hnm_approval_requests` | — | — | — | Chờ người dùng gửi Hermes |
| T-0005 | Migration `approval_requests_professional` | — | — | — | Chặn bởi T-0004 và chốt từ vựng role |
| T-0006 | Migration bảo mật `fn_approve_leftover_meal_with_pin`, `fn_verify_meal_sample_stage` (anon dùng PIN) | — | — | — | Chặn bởi T-0004 |
| T-0007 | Nhánh kiosk không session token chưa chống trùng | — | — | — | |
| T-0008 | Dọn hàm cũ: `fn_receive_purchase_order(uuid,varchar)`, `fn_create_po_from_requisition`, `fn_receive_po_and_create_debt` | — | — | — | |
| T-0009 | Kiểm `HNM_Database_Backup/`, `evidence/` đang bị git track (đề xuất `.gitignore` + `git rm --cached`) | — | — | — | Người dùng tự kiểm, bị chặn đọc |
| T-0010 | `20261210100000_standardize_stocktake_approval` có trong repo, chưa apply | ✔ | ✔ | — | Siết role gửi duyệt: xem UI trước khi apply |
