# Sao lưu và thử khôi phục Supabase (HNM KitchenOS)

Gói Supabase hiện tại: **Free** (không có backup tự động đáng tin, không có PITR).
Vì vậy bản dump hằng ngày dưới đây là bản sao lưu duy nhất. Khi đưa vào dùng thật, nên nâng gói Pro và bật PITR.

## 1. Cách hoạt động

- `.github/workflows/backup.yml` chạy lúc 02:00 sáng giờ VN mỗi ngày (và chạy tay được).
- `scripts/backup-prod.sh` chạy `pg_dump` (chỉ đọc), tạo 2 file: `hnm_public_*.dump` (cấu trúc, hàm, policy, dữ liệu) và `hnm_auth_*.dump` (tài khoản đăng nhập), rồi mã hóa bằng `age`.
- File mã hóa được đẩy lên Google Drive, thư mục `HNM_Backup`: `daily` (giữ 14 ngày), `weekly` (Chủ nhật, 56 ngày), `monthly` (ngày 1, 180 ngày).
- GitHub chỉ giữ **khóa công khai**. Khóa riêng để giải mã anh giữ ngoài GitHub. Mất khóa riêng là mất khả năng khôi phục.
- Bản dump **không** chứa file trong Supabase Storage. Cần kiểm tra riêng nếu có dùng (xem mục 5).

## 2. Cài đặt một lần

1. **Tạo cặp khóa age** (trên máy anh, Windows 10): tải `age` từ https://github.com/FiloSottile/age/releases, rồi chạy:
   `age-keygen -o age-key.txt`
   Lệnh in ra dòng `Public key: age1...`. Dòng đó là `AGE_RECIPIENT`. File `age-key.txt` là khóa riêng: sao chép vào 2 nơi an toàn (ví dụ trình quản lý mật khẩu và một USB), **không đưa lên GitHub hay Drive cùng chỗ với bản dump**.
2. **Chuỗi kết nối**: Supabase Dashboard, Connect, **Session pooler** (không dùng Direct vì Direct chỉ có IPv6, GitHub Actions có thể không kết nối được). Dạng: `postgresql://postgres.<mã project>:<mật khẩu>@aws-0-<vùng>.pooler.supabase.com:5432/postgres`. Đây là `BACKUP_DATABASE_URL`.
3. **Kết nối Google Drive cho rclone**: cài `rclone`, chạy `rclone config`, tạo remote tên `gdrive` loại `drive`, scope `drive.file` (chỉ thấy file do rclone tạo). Sau đó chạy `rclone config file` để biết đường dẫn file cấu hình, rồi mã hóa base64 nội dung file (PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("đường-dẫn\rclone.conf"))`). Kết quả là `RCLONE_CONF_B64`.
4. **GitHub Secrets** (Settings, Secrets and variables, Actions): thêm `BACKUP_DATABASE_URL`, `AGE_RECIPIENT`, `RCLONE_CONF_B64`.
5. Vào tab Actions, chọn "Backup Supabase", bấm **Run workflow** để chạy thử. Kiểm tra Drive có file `.dump.age`.

## 3. Thử khôi phục (mỗi tháng một lần)

Mục đích: chứng minh bản dump khôi phục được và đo thời gian thật.

1. Tạo project Supabase mới tên `hnm-restore-test` (gói Free). **Không dùng project production.**
2. Tải file `hnm_public_*.dump.age` mới nhất từ Drive, giải mã:
   `age -d -i age-key.txt -o hnm_public.dump hnm_public_XXXX.dump.age`
3. Khôi phục vào project test (dùng chuỗi Session pooler của project test):
   `pg_restore --no-owner --no-privileges --clean --if-exists -d "<chuỗi kết nối project test>" hnm_public.dump`
   Có thể gặp vài cảnh báo về vai trò hoặc extension; ghi lại chúng, không bỏ qua.
4. Mở SQL Editor của project test, chạy `supabase/tests/restore-verify.sql`. So số dòng với số liệu lúc dump. Cột `con_hay_mat` phải toàn `con`.
5. Ghi vào bảng bên dưới: ngày, thời gian khôi phục, kết quả, vấn đề gặp phải. Rồi xóa project test.

| Ngày thử | File dump | Thời gian khôi phục | Kết quả | Ghi chú |
|---|---|---|---|---|
| (chưa thử) | | | | |

## 4. Trước khi đụng production

Trước khi áp migration hoặc chạy script trong `supabase/admin/manual-purge/`, chạy tay workflow "Backup Supabase" và chờ file lên Drive.

## 5. Chưa xử lý (cần xác nhận)

- [CẦN XÁC NHẬN] Có file trong Supabase Storage (tài liệu, bằng chứng) cần sao lưu riêng không.
- [CẦN XÁC NHẬN] Dữ liệu bệnh nhân (mã ẩn danh) lưu trên Drive cá nhân: có cần chuyển sang Drive công ty không.
- Khôi phục tài khoản đăng nhập (`hnm_auth_*.dump`) vào project mới chưa được thử. Làm ở lần thử đầu tiên và ghi kết quả.
- Script cũ `scripts/backup-db.mjs` và `backup_data.js` chưa bị xóa, vẫn dùng được cho nhu cầu xuất JSON nhanh.
