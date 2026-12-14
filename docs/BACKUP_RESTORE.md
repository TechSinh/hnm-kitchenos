# Sao lưu và thử khôi phục Supabase (HNM KitchenOS)

Gói Supabase hiện tại: **Free** (không có backup tự động đáng tin, không có PITR).
Vì vậy bản dump hằng ngày dưới đây là bản sao lưu duy nhất. Khi đưa vào dùng thật, nên nâng gói Pro và bật PITR.

## 1. Cách hoạt động (bản gọn)

- `.github/workflows/backup.yml` chạy lúc 02:00 sáng giờ VN mỗi ngày (và chạy tay được).
- `scripts/backup-prod.sh` chạy `pg_dump` (chỉ đọc), tạo 2 file: `hnm_public_*.dump` (cấu trúc, hàm, policy, dữ liệu) và `hnm_auth_*.dump` (tài khoản đăng nhập).
- GitHub giữ file 30 ngày ở mục Actions, phần Artifacts của mỗi lần chạy.
- Bản này **không mã hóa và không đẩy ra Drive**, phù hợp giai đoạn test. Repo phải để **Private**. Trước khi dùng dữ liệu thật (bệnh nhân, tài chính), nâng lên bản có mã hóa (age) và lưu ra Drive (xem lịch sử PR #3, commit đầu tiên).
- Bản dump **không** chứa file trong Supabase Storage.

## 2. Cài đặt một lần (chỉ 1 bước)

1. Supabase Dashboard, bấm **Connect**, chọn **Session pooler**, sao chép chuỗi. Dạng: `postgresql://postgres.<mã project>:<mật khẩu>@aws-0-<vùng>.pooler.supabase.com:5432/postgres`. Không dùng Direct vì Direct chỉ có IPv6, GitHub Actions có thể không kết nối được.
2. GitHub, repo `hnm-kitchenos`, Settings, Secrets and variables, Actions, **New repository secret**: tên `BACKUP_DATABASE_URL`, dán chuỗi vào.
3. Tab Actions, chọn "Backup Supabase", bấm **Run workflow**. Chạy xong, mở lần chạy đó, cuối trang có mục Artifacts `hnm-backup`.

## 3. Thử khôi phục (mỗi tháng một lần)

Mục đích: chứng minh bản dump khôi phục được và đo thời gian thật.

1. Tạo project Supabase mới tên `hnm-restore-test` (gói Free). **Không dùng project production.**
2. Tải artifact `hnm-backup` mới nhất từ tab Actions, giải nén ra `hnm_public_XXXX.dump`.
3. Khôi phục vào project test (dùng chuỗi Session pooler của project test):
   `pg_restore --no-owner --no-privileges --clean --if-exists -d "<chuỗi kết nối project test>" hnm_public.dump`
   Có thể gặp vài cảnh báo về vai trò hoặc extension; ghi lại chúng, không bỏ qua.
4. Mở SQL Editor của project test, chạy `supabase/tests/restore-verify.sql`. So số dòng với số liệu lúc dump. Cột `con_hay_mat` phải toàn `con`.
5. Ghi vào bảng bên dưới: ngày, thời gian khôi phục, kết quả, vấn đề gặp phải. Rồi xóa project test.

| Ngày thử | File dump | Thời gian khôi phục | Kết quả | Ghi chú |
|---|---|---|---|---|
| (chưa thử) | | | | |

## 4. Trước khi đụng production

Trước khi áp migration hoặc chạy script trong `supabase/admin/manual-purge/`, chạy tay workflow "Backup Supabase" và chờ chạy xong.

## 5. Chưa xử lý (cần xác nhận)

- [CẦN XÁC NHẬN] Có file trong Supabase Storage (tài liệu, bằng chứng) cần sao lưu riêng không.
- [CẦN XÁC NHẬN] Khi vào dùng thật: nâng lên bản mã hóa + lưu Drive (dữ liệu bệnh nhân ẩn danh, tài chính).
- Khôi phục tài khoản đăng nhập (`hnm_auth_*.dump`) vào project mới chưa được thử. Làm ở lần thử đầu tiên và ghi kết quả.
- Script cũ `scripts/backup-db.mjs` và `backup_data.js` chưa bị xóa, vẫn dùng được cho nhu cầu xuất JSON nhanh.
