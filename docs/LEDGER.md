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
| T-0002 | Sửa lệch version trên production cho T-0001/T-0003/T-0005 (và T-0011) | — | — | ✔ 2026-12-12 UPDATE `schema_migrations`: `...055951`→`20261212000000`, `...062418`→`20261212010000`, `...064631`→`20261212020000`, `...064807`→`20261212030000`; truy vấn kiểm: 4 version khớp tên file | Làm bằng SQL ghi trực tiếp (không qua CLI) theo yêu cầu người dùng. Rollback = UPDATE ngược |
| T-0003 | Job dọn `hnm_rpc_idempotency` (giữ 30 ngày): `20261212010000_idempotency_cleanup.sql` + test | ✔ 2026-12-12 (check:migrations exit 0) | ✔ 4afa7447, chưa push | ✔ 2026-12-12 qua MCP; truy vấn kiểm: hàm có, `authenticated` không gọi được | Production ghi version `20261212062418`, lệch tên file (xem T-0002). Chỉ tạo hàm, không tạo lịch (pg_cron chưa cài) |
| T-0004 | Hermes nhiệm vụ 1: từ vựng role, RPC thiếu idempotency, `hnm_approval_requests` | ✔ báo cáo 2026-12-12 | — | — | Đã đối chiếu lại bằng SQL sống trên production: Hermes sai ở 2 điểm (anon exec, search_path của `fn_consume_batch`) |
| T-0005 | Migration `20261212020000_approval_requests_professional.sql` + `ApprovalManager.jsx` gọi RPC | ✔ 2026-12-12 (check:migrations exit 0; Postgres 17 thật: 8 phiên cùng khoá → 1 đề xuất, duyệt/từ chối đồng thời → 1 bên thắng) | ✔ 9fce9608, chưa push | ✔ 2026-12-12 (người dùng xác nhận bấm nhầm khi từ chối). Kiểm sau apply: 15 cột, RLS bật, 1 policy, 2 hàm có search_path, anon không execute, authenticated không INSERT trực tiếp; version đã sửa về `20261212020000` (T-0002) | Phát hiện: UI đang ghi cột không tồn tại nên tạo đề xuất lỗi. Role duyệt ADMIN/MANAGER/FINANCE/KETOAN. Đã sửa thêm `local-production-baseline-fixture.sql` (thêm bảng). Thứ tự: apply migration TRƯỚC, deploy frontend SAU |
| T-0006 | Bảo mật `fn_approve_leftover_meal_with_pin`, `fn_verify_meal_sample_stage` (anon dùng PIN). XONG phần vá lỗ khoá PIN: đọc trạm không khoá dòng nên đoán PIN song song vượt giới hạn 5 lần → thêm `FOR UPDATE` (`20261212110000_pin_lockout_race_fix.sql`). CÒN MỞ: vẫn grant anon bằng PIN (trái quy tắc) | ✔ 2026-12-12 (check:migrations + p0-idempotency-pglite đạt) | ✔ commit kèm dòng này, chưa push | ✔ phần vá khoá 2026-12-12 qua MCP; kiểm: cả 2 hàm có `for update`, search_path `public, extensions, pg_temp`, quyền anon/authenticated KHÔNG đổi (true/true), version `20261212110000` | Bỏ anon cần chọn: (a) bắt đăng nhập (phá cách dùng `MealSampleMobileStandalone.jsx`/`LeftoverMealsTracker.jsx` nếu người dùng không đăng nhập) hay (b) session token như `kiosk_station_sessions`. Quyết định của người dùng. CHƯA XÁC MINH: thử đồng thời 2 kết nối Postgres thật |
| T-0007 | Nhánh kiosk không session token chưa chống trùng | — | — | — | |
| T-0008 | Dọn hàm cũ: `fn_receive_purchase_order(uuid,varchar)`, `fn_create_po_from_requisition`, `fn_receive_po_and_create_debt`, `fn_record_supplier_payment` (không ai gọi), `fn_supermarket_import/sale` (hỏng, không ai gọi), `record_hospital_payment` bản cũ (sau deploy) | — | — | — | | ĐÃ thu hồi quyền (không xoá) 2026-12-12: `fn_record_supplier_payment`, `fn_supermarket_import/sale` qua `20261212080000_revoke_unused_money_supermarket_fns.sql` (apply, version `20261212080000`, kiểm anon/authenticated=false; `fn_record_hnm/po_supplier_payment` và `fn_supermarket_transaction_v2` vẫn authenticated=true). 3 hook chết gọi `fn_record_supplier_payment` (`features/debt/useSupplierDebts.js`, `features/debt/useDebtReconciliation.js`, `hooks/useSupplierDebts.js`) sẽ lỗi quyền nếu có ai import — nên xoá file. CÒN: `fn_record_supplier_payment` xoá hẳn, `record_hospital_payment` bản cũ (chờ deploy), 3 hàm PO cũ (`fn_receive_purchase_order(uuid,varchar)`, `fn_create_po_from_requisition`, `fn_receive_po_and_create_debt`). RÀ 3 HÀM PO 2026-12-12 (`20261212090000_po_from_requisition_v2_and_revoke_legacy_po_fns.sql`, apply, version `20261212090000`): `fn_receive_purchase_order(uuid,varchar)` và `fn_receive_po_and_create_debt` không ai gọi (UI gọi bản `(uuid,jsonb,text)`; bảng cũ `suppliers/supplier_debts` 0 dòng) → ĐÃ thu hồi quyền (kiểm: auth=false; bản jsonb vẫn auth=true). `fn_create_po_from_requisition` ĐANG được `MenuManager.tsx` gọi → thêm `fn_create_po_from_requisition_v2(jsonb,text)` idempotent + `MenuManager.tsx` gọi v2 (typecheck, lint-critical, check:migrations đạt); bản cũ CHỜ thu hồi sau khi người dùng deploy. Mở: bản cũ chọn nhà cung cấp bằng `suppliers limit 1` (bảng rỗng → PO nháp supplier NULL), role tạo PO nháp: quyết định nghiệp vụ chưa chốt. Còn dọn: 3 hook chết gọi `fn_record_supplier_payment`. ĐÃ xoá 3 hook chết gọi `fn_record_supplier_payment` (`features/debt/useSupplierDebts.js`, `features/debt/useDebtReconciliation.js`, `hooks/useSupplierDebts.js`): không file nào import (grep), typecheck/lint-critical/test debt đạt. ĐÃ XOÁ HẲN `fn_record_supplier_payment` theo yêu cầu người dùng 2026-12-12 (`20261212100000_drop_fn_record_supplier_payment.sql`, apply, version `20261212100000`; kiểm trước: 0 phụ thuộc/0 hàm gọi/0 trigger; kiểm sau: 0 hàm còn lại, 2 hàm thanh toán thật còn). Định nghĩa cũ để rollback nằm trong comment của file migration.
| T-0009 | Kiểm `HNM_Database_Backup/`, `evidence/` đang bị git track (đề xuất `.gitignore` + `git rm --cached`) | — | — | — | Người dùng tự kiểm, bị chặn đọc |
| T-0011 | Thêm `set search_path` cho 5 hàm secdef: `fn_record_supplier_payment`, `fn_supermarket_import/sale/transaction`, `record_hospital_payment` (`20261212030000_set_search_path_money_fns.sql`, chỉ ALTER FUNCTION) | ✔ 2026-12-12 (check:migrations đạt) | — (chưa commit) | ✔ 2026-12-12 qua MCP; truy vấn kiểm: cả 5 hàm `search_path=public, pg_temp`; anon không execute (đã kiểm trước) | Phát hiện thêm: `fn_supermarket_import/sale` ghi cột `item_id/notes`, `fn_supermarket_transaction` ghi `product_id/note` vào cùng bảng; CHƯA XÁC MINH bản nào lỗi trên schema thật |
| T-0012 | Idempotency cho tiền. XONG phần `record_hospital_payment_v2` (`20261212040000_hospital_payment_v2_idempotent.sql` + `HospitalInvoiceManager.jsx` gọi v2). XONG thêm `fn_supermarket_transaction_v2` (`20261212050000_supermarket_transaction_v2_idempotent.sql` + `SupermarketWarehouse.jsx`/`useSupermarketWarehouse.js` gọi v2; apply 2026-12-12, 1 overload, search_path đặt, anon không execute, version `20261212050000`). CÒN: `fn_consume_batch`, `fn_process_export`, `fn_receive_ingredient_batch` (bản cũ) | ✔ 2026-12-12 (check:migrations, typecheck, lint-critical, test debt đạt) | ✔ commit kèm dòng này, chưa push | ✔ phần hospital v2, 2026-12-12 qua MCP; kiểm: 1 overload, search_path đặt, anon không execute, authenticated execute; version đã sửa về `20261212040000` | `fn_record_supplier_payment` KHÔNG làm v2: chỉ 3 hook không ai import gọi nó (UI thật dùng `fn_record_hnm_supplier_payment`/`fn_record_po_supplier_payment` đã idempotent) → xử lý ở T-0008 (thu hồi quyền/xoá). v2 giữ quyền mọi authenticated như bản cũ; role thu tiền là quyết định nghiệp vụ. Bản cũ `record_hospital_payment` còn gọi được, chờ thu hồi sau deploy. CHƯA XÁC MINH: thử đồng thời 2 kết nối Postgres thật (chỉ PGlite). Deploy frontend sau migration | Xác minh bằng SQL sống: bảng `hnm_supermarket_transactions` có `product_id/note`, KHÔNG có `item_id/notes` → `fn_supermarket_import/sale` sẽ lỗi khi chạy, UI không gọi (xử lý ở T-0008). Hai bảng siêu thị đang 0 dòng. Role gate (người dùng duyệt 2026-12-12): `record_hospital_payment_v2` chỉ ADMIN/MANAGER/FINANCE/KETOAN (`20261212060000_hospital_payment_v2_role_gate.sql`, apply 2026-12-12, version `20261212060000`, kiểm: có `has_any_role`, 1 overload, anon không execute). Kho siêu thị: CHƯA chốt role (đề xuất mới chỉ nêu cho thu tiền), vẫn mọi authenticated. Thu hồi quyền hàm cũ: CHỜ người dùng deploy frontend. RÀ 2026-12-12 (SQL sống + grep src/supabase/functions/api/scripts/tests): `fn_consume_batch` (wrapper `consumeBatch()` không ai gọi; nhận `p_performed_by` từ client), `fn_process_export`, `fn_receive_ingredient_batch` bản cũ đều KHÔNG còn nơi gọi và không hàm public nào tham chiếu → thay vì viết v2, THU HỒI quyền (`20261212070000_revoke_unused_legacy_inventory_fns.sql`, apply 2026-12-12, version `20261212070000`; kiểm: cả 3 anon=false, authenticated=false; `fn_receive_ingredient_batch_v2` và `fn_process_export_fefo_v2` vẫn authenticated=true). Hoàn tác = GRANT EXECUTE. CHƯA XÁC MINH: bản frontend đang chạy production có đúng bằng `src/` không (người dùng tự deploy).
| T-0010 | `20261210100000_standardize_stocktake_approval` có trong repo, chưa apply | ✔ | ✔ | — | Siết role gửi duyệt: xem UI trước khi apply |
