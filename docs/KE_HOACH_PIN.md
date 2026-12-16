# Kế hoạch sửa `hnm_kitchen_staff_accounts` (PIN bếp + giao hàng) — 2026-12-16

Trạng thái (2026-12-16, T-0157): anh Sinh duyệt phương án ĐẦY ĐỦ với mặc định mục 7. Đã soạn migration `20261216080000_staff_account_pin_rpc.sql` + hoàn tác + test, đã sửa 2 màn, đã thử local. CHƯA áp production, chưa deploy. Mục 4 dòng cuối (`verify_and_confirm_ward_handover` không kiểm token) đã được sửa trong cùng migration.

## 1. Hiện trạng (đã kiểm)
- Bảng 7 cột: `staff_code, phone, password_hash, active_session_token, active_device_label, session_updated_at, updated_at`. 5 dòng. Trigger: không có. (`node scripts/dbread.mjs`, `information_schema.columns`, `pg_trigger`)
- Policy duy nhất `auth_all_hnm_kitchen_staff_accounts`: ALL, role `authenticated`, điều kiện "đã đăng nhập" (đọc + ghi toàn bộ). (`pg_policies`)
- `password_hash`: cả 5 dòng dài 64 ký tự hex = SHA-256 (`length(password_hash)`; không in nội dung). Không muối riêng cho từng người, không làm chậm.
  Chuỗi băm do **trình duyệt** tính: `MÃ::HNM_DELIVERY_B1::mật_khẩu` (giao hàng, `MobileWardDeliveryView.jsx:118-127`) và `MÃ::HNM_B1::mật_khẩu` (bếp, `ClinicalKitchenMobileStandalone.jsx:87-94`). Mã NV công khai trong code (`GNBL01..10`), mật khẩu chỉ cần ≥ 4 ký tự → ai đọc được hash là dò ra mật khẩu offline trong vài giây.
- So khớp mật khẩu ở **client**: tải cả dòng `select('*')` rồi so `dbRow.password_hash !== passHash` (`MobileWardDeliveryView.jsx:918`, `:1023`; `ClinicalKitchenMobileStandalone.jsx:390`, `:491`). Không giới hạn thử sai.
- Kích hoạt lần đầu = `upsert` thẳng vào bảng (`MobileWardDeliveryView.jsx:947-961`; `ClinicalKitchenMobileStandalone.jsx:422`): ai đăng nhập cũng tạo/ghi đè được tài khoản bất kỳ.
- "Đặt lại mật khẩu" chỉ cần mã NV + số điện thoại, KHÔNG cần mật khẩu cũ (`MobileWardDeliveryView.jsx:1075-1110`). Số điện thoại lại đọc được cho mọi người → chiếm tài khoản của người khác được.
- Phiên ca: `active_session_token` đọc/ghi bằng client (kiểm mỗi 25 giây, `MobileWardDeliveryView.jsx:378-400`; thoát ca `:431-440`). TTL 12 giờ.
- Hai màn đều nằm sau đăng nhập Supabase (`App.tsx:160-170`: ADMIN/MANAGER/QA/CHEF/COURIER), nên người ngoài chưa đăng nhập không đọc được (401) — rủi ro là mọi tài khoản trong công ty.
- Hàm server duy nhất dùng bảng: `verify_and_confirm_ward_handover` (security definer, chỉ đọc `full_name`; KHÔNG kiểm token ca). Không bị ảnh hưởng nếu khoá bảng. Không có RPC PIN nào cho bảng này. RPC `fn_station_login_pin` / `fn_kiosk_*` là hệ khác (kiosk trạm, `p_session_token`), không dùng bảng này; `supabase/tests/kiosk-security-pglite.mjs` là mẫu test.
- Migration `20261128000001` từng liệt bảng này vào danh sách "restricted" nhưng production hiện vẫn là policy mở; CHƯA XÁC MINH vì sao (không suy ra từ tên file).

## 2. Phương án khuyên dùng: xác thực phía server (RPC) + khoá bảng
Migration mới (ví dụ `20261216080000_staff_account_pin_rpc.sql`, soạn ở `supabase/migrations/`, KHÔNG áp):
1. Thêm cột `pin_hash text`, `failed_attempts int default 0`, `locked_until timestamptz`. Giữ nguyên `password_hash` cũ để hoàn tác được.
2. Các RPC `security definer`, `set search_path = public, extensions`, `revoke ... from public, anon`, `grant execute ... to authenticated`:
   - `fn_staff_login(p_kind, p_code, p_phone, p_password, p_device, p_force)` → trả `{ok, session_token, name}` hoặc mã lỗi (`BAD_PASSWORD`, `PHONE_MISMATCH`, `SESSION_ACTIVE`, `LOCKED`). Kiểm mã NV nằm trong danh sách cho phép **ở server**. Nếu `pin_hash` rỗng thì chấp nhận hash cũ (tự tính SHA-256 đúng chuỗi muối của `p_kind`), đúng thì nâng cấp sang bcrypt (`crypt(..., gen_salt('bf'))`). Sai 5 lần → khoá 15 phút.
   - `fn_staff_activate(...)`: kích hoạt lần đầu (chỉ khi chưa có dòng).
   - `fn_staff_change_password(p_kind, p_code, p_old, p_new)`: bắt buộc mật khẩu cũ.
   - `fn_staff_session_check(p_code, p_token)` → `{valid, device}` và `fn_staff_logout(p_code, p_token)`.
   - Đặt lại mật khẩu: bỏ kiểu "mã + sđt". Chỉ ADMIN/MANAGER đặt lại (RPC kiểm `has_any_role`) — đây là **quyết định nghiệp vụ**, mặc định an toàn nhất là phương án này.
   - Idempotent: đăng nhập lặp là bình thường (offline-first); các RPC chỉ ghi đè phiên theo `p_force`.
3. Khoá bảng: `drop policy auth_all_hnm_kitchen_staff_accounts`, `revoke all on table ... from anon, authenticated` (RLS vẫn bật, không policy). Mọi truy cập đi qua RPC; `verify_and_confirm_ward_handover` (security definer) vẫn đọc được.
4. Giai đoạn sau (migration riêng, sau khi mọi tài khoản đã đăng nhập lại ≥ 1 lần): xoá giá trị `password_hash` cũ.

File sẽ sửa: `src/features/clinical-meals/MobileWardDeliveryView.jsx` (đăng nhập ~880-975, đổi mật khẩu ~1005-1050, đặt lại ~1075-1125, kiểm phiên ~370-388, thoát ca ~431-445, các `.from('hnm_kitchen_staff_accounts')` còn lại ở dòng 906, 950, 1012, 1034, 1086, 1106), `src/features/kitchen/ClinicalKitchenMobileStandalone.jsx` (dòng 296, 343, 378, 423, 480, 502, 554, 574), thêm `src/lib/staffAccountApi.ts` dùng chung, test `supabase/tests/staff-account-pin-pglite.mjs` + vitest cho client, undo `docs/rollback/...undo.sql`.
Client gửi mật khẩu thô (qua HTTPS) cho RPC, không tự băm nữa.

## 3. Phương án nhẹ hơn
Giữ client băm SHA-256 như cũ, chỉ: (a) khoá bảng như mục 2.3; (b) thêm 4 RPC mỏng (đăng nhập/kích hoạt/đổi mật khẩu/kiểm phiên) so hash **ở server**, giới hạn 5 lần sai, không bao giờ trả `password_hash`/`phone` về client; (c) bỏ "đặt lại bằng sđt" như mục 2.
Ưu: ít đổi UI, không phụ thuộc pgcrypto. Nhược: hash vẫn tương đương mật khẩu (kẻ có hash dùng thẳng được) và vẫn là SHA-256 nhanh; chỉ an toàn nhờ bảng đã khoá.

## 4. Rủi ro
- Quên một chỗ `.from('hnm_kitchen_staff_accounts')` thì màn đó báo lỗi 403 sau khi khoá → bếp/giao hàng không vào ca được. Giảm: `grep` hết nơi dùng (16 chỗ ở 2 file), thử cả 2 màn.
- Người đang giữ ca lúc áp migration: phiên cũ không còn kiểm được → phải đăng nhập lại (chọn áp ngoài giờ giao hàng).
- Hash cũ nâng cấp sang bcrypt khi đăng nhập thành công; dòng chưa ai đăng nhập vẫn là SHA-256 cho tới khi xoá ở bước 2.4.
- `pgcrypto`/`crypt` có sẵn trên production hay không: CHƯA XÁC MINH (kiểm bằng `dbread` `select * from pg_extension` trước khi soạn). Nếu không có thì dùng phương án nhẹ.
- `verify_and_confirm_ward_handover` không kiểm token ca ở server: lỗ hổng riêng, không sửa trong đợt này (ghi lại).

## 5. Cách thử trên local (không chạm production)
1. Test PGlite: đăng nhập đúng/sai, khoá sau 5 lần, nâng cấp hash cũ, đổi mật khẩu cần mật khẩu cũ, tài khoản thường không `select`/`insert` bảng trực tiếp, `verify_and_confirm_ward_handover` vẫn chạy.
2. `npm run dev:local`, tạo dòng thử bằng hash cũ, gọi RPC bằng tài khoản `chef@local.test`, `giaohang@local.test`.
3. Playwright 390x844 trên 5174/5175: vào `/ward-delivery-mobile` và `/clinical-kitchen-mobile`, vào ca, đổi mật khẩu, thoát ca, đổi máy (SESSION_ACTIVE).
4. `npm run qa:fast`; `/kiem-migration`.

## 6. Hoàn tác
`docs/rollback/...undo.sql`: tạo lại policy `auth_all_...`, `grant` lại quyền bảng, `drop function` các RPC, bỏ 3 cột mới. Vì `password_hash` cũ còn nguyên (đến bước 2.4) nên hoàn tác không mất đăng nhập. Code client hoàn tác bằng `git revert`.

## 7. Cần anh quyết (mặc định em chọn)
1. Đặt lại mật khẩu: chỉ ADMIN/MANAGER (mặc định) hay giữ tự đặt lại bằng sđt (không khuyên).
2. Khuyên dùng phương án mục 2; nếu muốn nhanh và ít đổi UI thì mục 3.
3. Khoá 5 lần sai / 15 phút (mặc định).
