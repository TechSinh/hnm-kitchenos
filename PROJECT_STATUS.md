# 🚀 DỰ ÁN HNM KITCHENOS - BẢN BÀN GIAO TRẠNG THÁI (HANDOVER)
**Ngày cập nhật:** 01/12/2026 (commit `3bd15efd` trên nhánh `main`).
**Bản trước:** 09/11/2026. Các mục về migration và môi trường trong bản trước đã lỗi thời và được thay toàn bộ ở đây.

---

## 1. BỐI CẢNH CHUNG
- **Dự án:** HNM KitchenOS - Hệ điều hành Quản trị Bếp ăn Bệnh viện và Căng tin, triển khai cho Công ty CP TM Hoàng Nhật Minh tại Bệnh viện Bạch Mai Cơ sở 2 (Ninh Bình).
- **Công nghệ:** React 18 (Vite), TypeScript, TailwindCSS, Supabase (PostgreSQL 17, Auth, RLS, Edge Functions), PGlite cho kiểm thử migration cục bộ, Vitest, Playwright.
- **Kiến trúc cốt lõi:**
  - Nghiệp vụ ghi dữ liệu (nhập/xuất/hủy kho, thanh toán NCC, kiosk) đi qua **RPC `SECURITY DEFINER`** có kiểm tra vai trò, dữ liệu và khóa idempotency. Giao diện không INSERT/UPDATE trực tiếp vào bảng nhạy cảm.
  - Kho áp dụng **FEFO** (hết hạn trước, xuất trước), có gộp phiếu trùng mã NVL.
  - **RLS** đã siết trên toàn bộ 105 bảng (migration `20261130000001`), quyền `anon` bị khóa trên bảng nhạy cảm.
  - 9 vai trò RBAC chuẩn hóa tại `src/lib/roles.ts`: ADMIN, MANAGER, FINANCE, WAREHOUSE, CHEF, CASHIER, QA, COURIER, VIEWER (có bảng ánh xạ từ mã cũ như KETOAN, KHO, BEP).
  - Kiosk/trạm di động dùng **phiên trạm bằng PIN + token** (`hnm_station_sessions`), mọi thao tác kiosk đi qua `fn_kiosk_gateway` và các RPC `fn_kiosk_*`, `fn_station_*`.
- **Edge Functions:** `send-telegram`, `upload-drive-evidence`, `gemini-analyze` (gemini-2.5-pro), `review-document`, `evaluate-cv`.

---

## 2. SỨC KHỎE MÃ NGUỒN (kiểm tra thực tế ngày 01/12/2026)

| Kiểm tra | Lệnh | Kết quả |
|---|---|---|
| TypeScript | `npm run typecheck` | 0 lỗi |
| Lint nghiêm trọng | `npm run lint-critical` | sạch |
| Unit test | `npm test` (Vitest) | 18/18 đạt, 3 tệp |
| Migration + PGlite | `npm run check:migrations` | đạt toàn bộ (99 migration, 2 pha, ~30 bài kiểm thử PGlite) |
| Node test | `node --test` | theo README ngày 30/11: 84/96 đạt, 12 bài hỏng do lệch đường dẫn/kiểu tệp từ trước, chưa rà lại |
| E2E Playwright | `npm run test:e2e` | chưa chạy lại trong phiên này |

---

## 3. TRẠNG THÁI MIGRATION & MÔI TRƯỜNG (ƯU TIÊN SỐ 1)

### 3.1. Cấu trúc thư mục
- `supabase/migrations/`: **99 tệp**, mới nhất là `20261201000004_anon_lockdown.sql`. Đây là chuỗi duy nhất được `check:migrations` và các bài PGlite đọc. **Không xóa, không gộp, không sửa tệp đã áp dụng.**
- `supabase/schema_dump.sql`: **bản chụp schema production** (pg_dump schema-only, PG 17.12) lấy ngày 01/12/2026 **sau khi** migration `20261201000004` đã áp dụng. Chỉ để tham khảo và đối chiếu drift. **Không phải migration, không đưa vào `supabase/migrations/`, không `db push`.**
  - Ngày 01/12 tệp này từng bị đặt nhầm thành `supabase/migrations/20261201000000_full_prod_schema.sql` kèm BOM UTF-8, làm `check:migrations` lỗi cú pháp. Đã chuyển về `schema_dump.sql`, bỏ BOM. Thư mục `supabase/.migrations_archive/` (bản sao y nguyên của 99 migration) đã xóa vì trùng lặp.
- `supabase/archive/`: bản gốc bị cắt cụt của `20261118000000`; tệp trong chuỗi là no-op giữ số phiên bản, nội dung thật nằm ở `20261128000001`.
- `supabase/.temp/`: thông tin project đã link của Supabase CLI. Đã thêm vào `.gitignore` và bỏ theo dõi git từ 01/12. Máy hiện tại đã link lại với **production** (`kbdiptqwriexfdmepofr`, tên `hnm-kitchenos-production`) tối 01/12.

### 3.2. Hai pha của `check:migrations`
- **Pha 1:** chạy chuỗi lịch sử (trước `20261128000001`) từ đầu trên PGlite với fixture LOCAL TEST (`local-migration-fixture.sql`, `local-wip-fixture.sql`, `local-inventory-lock-fixture.sql`). Fixture chỉ dùng cho test, không triển khai.
- **Pha 2:** chạy các migration từ `20261128000001` trở đi trên baseline `local-production-baseline-fixture.sql` sinh từ catalog production (chỉ có cấu trúc bảng/cột, không có DEFAULT, CHECK, FK, RLS, trigger). Khi production đổi cấu trúc ngoài chuỗi migration, phải sinh lại fixture bằng `supabase/diagnostics/forward_migration_baseline_export.sql` + `build-production-baseline-fixture.mjs`.
- Lý do tách pha: từ `20261128000001` migration viết trên cấu trúc production thực tế, có kiểu cột khác chuỗi lịch sử (ví dụ `ingredients.ingredient_id` là `text` trên production, `uuid` trong chuỗi cũ).

### 3.3. Lịch sử migration trên remote (đối chiếu bằng `supabase migration list` tối 01/12/2026)
- Tổ chức Supabase hiện có **2 project tách biệt**, cùng region ap-northeast-1:
  - `hnm-kitchenos-production` (`kbdiptqwriexfdmepofr`, PG 17.12, tạo 17/11). Đây là project đang link.
  - `hnm-kitchenos-staging` (`kjesaymkfykdqbkvpgtp`, PG 17.11, tạo 08/11). `DATABASE_URL` trong `.env.test` trỏ vào đây.
  - Cảnh báo cũ "CLI nhận nhầm staging thành production" không còn đúng; hai project có ref khác nhau rõ ràng.
- **Production: khớp 100%.** 99 migration local = 99 bản ghi remote, không có bản ghi chỉ-local hay chỉ-remote. `db push` lên production hiện không có gì để áp dụng; migration mới sau `20261201000004` có thể push bình thường sau khi `check:migrations` xanh.
- **Staging: lệch 19 migration**, remote chỉ có 80/99, không có bản ghi chỉ-remote. Thiếu:
  - 3 migration lịch sử: `20261107001900`, `20261107002000`, `20261109000050` (nằm giữa các bản đã áp dụng, khả năng đã chạy tay hoặc bị bỏ qua).
  - 16 migration từ `20261117000001` đến `20261201000004` (toàn bộ phần kiosk, RBAC 105 bảng, thanh toán NCC, team meal).
  - **Không `db push` thẳng lên staging.** Push sẽ cố chạy lại 3 migration lịch sử trên schema đã có object, dễ lỗi giữa chừng. Cần kiểm tra từng tệp trong 3 tệp đó đã có hiệu lực trên staging chưa; nếu có thì `supabase migration repair --status applied <version>` cho từng tệp, rồi mới push 16 migration còn lại. Staging hiện không phản ánh production và không dùng được để nghiệm thu kiosk cho đến khi đồng bộ.

### 3.4. Quy tắc
1. Không sửa migration đã áp dụng. Thay đổi mới tạo tệp mới với timestamp lớn hơn `20261201000004`.
2. Migration mới phải chạy xanh `npm run check:migrations` trước khi commit.
3. Migration có RPC được giao diện gọi phải áp dụng lên Supabase **trước** khi deploy giao diện (ví dụ `20261130000011_supplier_payment_rpc.sql`).
4. Script xóa dữ liệu nghiệp vụ nằm ở `supabase/admin/manual-purge/`, chỉ chạy thủ công sau khi sao lưu và có phê duyệt.

---

## 4. TIẾN ĐỘ THEO PHÂN HỆ

### 4.1. Đã có và đang chạy (giai đoạn Local/Mock đã ghi nhận 9/9 module từ 07/11; chưa nghiệm thu)
`[x]` nghĩa là có luồng Schema, RPC, giao diện và kiểm thử PGlite, **không** nghĩa là đã nghiệm thu với dữ liệu thật.

- [x] **Module 1 — Tổ chức, RBAC:** 9 vai trò, RLS 105 bảng, cấp ADMIN/TQL_DU_AN có chống lặp. Chưa đối chiếu đủ ma trận 32 MTCV và 43 vị trí.
- [x] **Module 2 — SABL, giao nhận 2 chiều:** máy trạng thái 5 bước, chặn nhiệt độ, xác nhận khoa qua kiosk (`fn_dept_confirm_receipt`, `fn_kiosk_confirm_ward_handover`), theo dõi realtime.
- [x] **Module 3 — PO nguyên liệu, rã đông, sơ chế, kiểm thực:** Master 02, lô sản xuất lâm sàng, BOM 6 bữa, FEFO QA, so sánh lô sản xuất chỉ đọc.
- [x] **Module 4 — Food Cost, kho, NCC:** nhập/xuất/hủy qua RPC, FEFO gộp phiếu trùng mã, WarehouseAccountingHub, thanh toán NCC qua RPC, đối soát công nợ.
- [x] **Module 5 — Sự cố ATTP, sát hạch SOP:** lưu trữ mềm, trigger chặn xóa vật lý. Chưa có phê duyệt ISO chính thức và nội dung TC1–TC6.
- [x] **Module 6 — Ca căng tin T2/T4, POS:** danh mục thiết bị, cưỡng chế thiết bị cho RPC bán mới, Outbox ngoại tuyến. **Đối soát MISA vẫn thủ công**, chưa có API credentials, nút chốt sổ tự động đang khóa.
- [x] **Module 7 — CSAT:** CRUD cơ bản. Chưa có khảo sát công khai và KPI.
- [x] **Module 8 — AIDET, Visual A1:** quản lý tình huống/poster có phiên bản. Chưa có ngân hàng đề thi trực tuyến.
- [x] **Module 9 — Báo cáo, đánh giá AI:** báo cáo tuần, NCR/ATTP, hao hụt kg/g, chấm AI. OT tự động tạm hoãn vì thiếu dữ liệu nghỉ.

### 4.2. Phần mới từ 26/11 đến 01/12 (ngoài roadmap 9 module)
- **Kiosk trạm di động:** đăng nhập PIN, phiên có token và hết hạn, `fn_kiosk_gateway` là cổng duy nhất, khóa anon, StationPinManager đồng bộ với trạm và module.
- **Kiosk đặt suất ăn tổ (TEAM_MEAL_ORDER):** trưởng nhóm đặt suất, khóa đơn, tóm tắt gửi Zalo (`20261130180000_team_meal_orders.sql`).
- **Phiếu lĩnh NVL qua kiosk:** `fn_kiosk_submit_requisition`, liên kết kho, đồng bộ Drive.
- **Quét mã:** camera tự khởi động, dự phòng quét từ ảnh.
- **Vận hành:** docker verify (`docker-compose.yml`, `Dockerfile.dev`), `seed.sql` danh mục chủ cho local, script kiểm tra production chỉ đọc (`scripts/production-readonly-check.mjs`), gói đồng bộ Notebook (`sync.cjs`).
- `src/features/` hiện có 34 phân hệ, rộng hơn 9 module gốc (thêm attendance, payroll, contracts, debt, kpi-bonus, traceability, documents, agent...).

---

## 5. CÁC HÀM RPC QUAN TRỌNG TRÊN SUPABASE
*(Ghi lại để AI mới không viết lại)*
- **Kho:** `fn_insert_inventory_batch`, `fn_deduct_batches_fefo`, `fn_process_import`, `fn_process_export`, `fn_create_waste_record`, `fn_transfer_stock`, `fn_receive_ingredient_batch_v2`, `fn_internal_receive_hnm_batch`.
- **Kiểm kê:** `fn_approve_stocktake_session` (bắt buộc `idempotency_key`, chỉ TQL_DU_AN/ADMIN phê duyệt, ghi `hnm_stocktake_audit_logs`).
- **Thanh toán NCC:** `fn_record_hnm_supplier_payment`, `fn_record_po_supplier_payment`.
- **Kiosk/trạm:** `fn_station_login_pin`, `fn_station_logout`, `fn_verify_station_token`, `fn_station_get_tasks`, `fn_station_submit_action`, `fn_kiosk_gateway`, `fn_kiosk_submit_requisition`, `fn_kiosk_upsert_team_meal_order`, `fn_kiosk_lock_team_meal_orders`, `fn_kiosk_warehouse_receive_batch`, `fn_kiosk_warehouse_confirm_issue`, `fn_dept_confirm_receipt`, `fn_kiosk_confirm_ward_handover`, `fn_kiosk_set_therapeutic_order_status`.
- **Quản trị trạm:** `fn_admin_list_stations`, `fn_admin_upsert_station`, `fn_admin_revoke_station_sessions`.

---

## 6. VIỆC CẦN LÀM TIẾP THEO
1. **Đồng bộ staging** (xem 3.3): xác minh 3 migration lịch sử còn thiếu, `migration repair` nếu đã có hiệu lực, rồi push 16 migration mới lên staging để staging dùng được cho nghiệm thu kiosk. Production đã khớp, không cần làm gì.
2. **Kiểm thử giao diện trên trình duyệt** cho luồng kiosk (đăng nhập PIN, đặt suất tổ, xác nhận nhận hàng) và luồng phê duyệt kiểm kê; chạy lại `npm run test:e2e`.
3. **Rà 12 bài `node --test` hỏng** (lệch đường dẫn, tệp Vitest bị Node nhặt nhầm).
4. **Liên thông MISA AMIS POS** khi có credentials; mở lại chốt sổ tự động.
5. **Nghiệm thu từng module với dữ liệu thật**: ma trận 32 MTCV, nội dung TC1–TC6, ngân hàng đề Visual A1, khảo sát CSAT công khai.
6. Nếu production đổi cấu trúc ngoài chuỗi migration, sinh lại `local-production-baseline-fixture.sql`.

---

## 7. LƯU Ý KHI LÀM VIỆC VỚI AI
- Khi gặp lỗi Database (PGRST, RLS, trigger), ưu tiên viết RPC PostgreSQL thay vì vá frontend.
- Không tự chạy `supabase db push`, không sửa migration cũ. Tạo tệp mới và chạy `npm run check:migrations`.
- Bản chụp schema để đối chiếu nằm ở `supabase/schema_dump.sql`; không coi nó là migration.
- Mock Data bật bằng `VITE_ENABLE_MOCK_DATA=true`, chỉ cấp phiên demo cục bộ, không gọi Supabase.
- Mật khẩu E2E đọc từ `.env.e2e.local`, không ghi khóa vào mã nguồn.
