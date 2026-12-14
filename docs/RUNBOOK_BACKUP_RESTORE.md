# Sổ tay: sao lưu và thử khôi phục (một trang)

Mục tiêu: trước khi nhập dữ liệu pilot, có bản sao lưu tự động và đã chứng minh khôi phục được.
Người thực hiện: người dùng (cần quyền Supabase Dashboard). Claude không tự bật/khôi phục trên production.

## A. Bật sao lưu tự động (một lần)
1. Supabase Dashboard → project `kbdiptqwriexfdmepofr` → Database → Backups.
2. Ghi lại: gói đang dùng có **Daily backups** hay **PITR** không, và thời gian giữ (ngày). CHƯA XÁC MINH cho tới khi anh ghi vào đây: `_____`.
3. Nếu gói không có PITR: tối thiểu có daily backup. Nếu không có cả hai: dừng pilot, báo Claude để cân nhắc xuất dump định kỳ.

## B. Thử khôi phục (làm 1 lần trước pilot, rồi mỗi quý)
1. Tạo project Supabase tạm (tên `hnm-restore-test`), KHÔNG đụng project production.
2. Khôi phục bản sao lưu gần nhất vào project tạm (Dashboard → Backups → Restore, hoặc `supabase db dump` + `psql`).
3. Kiểm trên project tạm, ghi số thật:
   - Số bảng: `select count(*) from information_schema.tables where table_schema='public';` = `____`
   - Số dòng 3 bảng lõi (ingredients, inventory_batches, sales_transactions) = `____ / ____ / ____`
   - Mới nhất của `supabase_migrations.schema_migrations` = `____`
4. So khớp với production (cùng truy vấn). Chênh lệch giải thích được (dữ liệu phát sinh sau thời điểm sao lưu) → ĐẠT.
5. Xóa project tạm. Ký nhận: người thực hiện `____`, ngày `____`, kết quả ĐẠT / KHÔNG ĐẠT.

## C. Điều kiện cho phép nhập dữ liệu pilot
- [ ] Mục A đã ghi rõ gói và thời gian giữ
- [ ] Mục B ĐẠT, có ký nhận
- [ ] Ghi kết quả vào `docs/LEDGER.md`

## Ghi nhận ngày 13/12/2026 (do Claude Code thực hiện, CHỜ anh ký nhận)

**A. Gói sao lưu.** Tổ chức Supabase `phamtuansinh` đang ở gói **Free** (đọc từ API: `plan: free`). Gói Free không có sao lưu tự động hay PITR (CHƯA XÁC MINH bằng tài liệu hiện hành của Supabase). Nghĩa là **sao lưu phải làm tay**: chạy `scripts\backup-prod.ps1` định kỳ. Trước khi nhập dữ liệu pilot cần một lịch cụ thể (đề xuất: cuối mỗi ngày nhập liệu).

**B. Thử khôi phục.** Làm trên container Postgres tạm (`supabase/postgres:17.12.0.000`, cùng phiên bản production) thay cho project Supabase tạm, để không phát sinh phí; container đã xóa, các tệp SQL giải nén đã xóa. Bản dùng: `C:\HNM_Backups\2026-12-13.zip` (tạo 11:46-11:54 ngày 13/12).
- Toàn vẹn: `7z t` không lỗi (52 tệp, 22 MB); SHA-256 của `data.sql`, `schema.sql`, `roles.sql` trùng `MANIFEST.txt`.
- `roles.sql` và `schema.sql` nạp không lỗi. `data.sql` có 34 lỗi, 6 lỗi đầu đều ở schema `auth` (container không chạy dịch vụ đăng nhập nên thiếu bảng `auth.*`); phân loại đầy đủ chưa đọc được (quy tắc dự án chặn đọc `*.log`).
- So với production cùng truy vấn (chênh lệch phát sinh sau 11:46 không có): số bảng `public` **214 / 214**; `hnm_ingredients` 398 / 398; `hnm_inventory_batches` 1 / 1; `sales_transactions` 7 / 7; `dishes` 25 / 25; `hnm_purchase_orders` 27 / 27; `hnm_staff_profiles` 10 / 10; `user_roles` 14 / 14.
- Kết quả: **ĐẠT** về dữ liệu `public`. Chưa thử: tài khoản đăng nhập (`auth.*`), tệp Storage (có trong zip, chưa mở thử), lịch sử migration.
- Giới hạn của bản sao lưu: **không chứa bảng `supabase_migrations.schema_migrations`**; khôi phục xong phải đối chiếu lại lịch sử migration với thư mục `supabase/migrations/`.

**Rủi ro cần xử lý:** `C:\HNM_Backups\2026-12-13.zip` **không mã hóa** (cờ `Encrypted = -`) mà chứa dữ liệu nhân sự (lương, CCCD, tài khoản ngân hàng theo ghi chú script). Tệp `hnm-backup-2026-12-13.zip` 0 byte là lần nén có mật khẩu bị lỗi. Cần chạy lại script có mã hóa rồi xóa bản không mã hóa (mật khẩu phải do anh tự nhập).

**C. Điều kiện nhập dữ liệu pilot:** mục A đã ghi rõ ✔; mục B ĐẠT ✔ (cần anh ký nhận); còn thiếu: bản sao lưu có mã hóa và lịch sao lưu.

Ký nhận: người thực hiện `Claude Code (tự động)`, ngày `13/12/2026`, kết quả `ĐẠT (public)`. Anh ký xác nhận: `____`
