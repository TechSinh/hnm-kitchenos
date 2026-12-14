# Sao lưu và thử khôi phục Supabase (HNM KitchenOS)

Gói Supabase hiện tại: **Free** (không có backup tự động đáng tin, không có PITR).
Vì vậy bản dump hằng ngày dưới đây là bản sao lưu duy nhất. Khi đưa vào dùng thật, nên nâng gói Pro và bật PITR.

## 1. Cách hoạt động (bản gọn)

- `.github/workflows/backup.yml` chạy lúc 02:00 sáng giờ VN mỗi ngày (và chạy tay được).
- `scripts/backup-prod.sh` chạy `pg_dump` (chỉ đọc), tạo 2 file: `hnm_public_*.dump` (cấu trúc, hàm, policy, dữ liệu) và `hnm_auth_*.dump` (tài khoản đăng nhập), rồi nén thành một file `.zip` **mã hóa AES-256** (mật khẩu là secret `BACKUP_ZIP_PASSWORD`, giữ thêm một bản ngoài GitHub để giải nén).
- GitHub giữ file 14 ngày ở mục Actions, phần Artifacts (`hnm-backup-encrypted`) của mỗi lần chạy.
- Bản này **không đẩy ra Drive**. Repo phải để **Private**. Mật khẩu zip nên dài từ 20 ký tự, vì ai có quyền đọc repo đều tải được file zip.
- Bản dump **không** chứa file trong Supabase Storage.

## 2. Cài đặt một lần (chỉ 1 bước)

1. Supabase Dashboard, bấm **Connect**, chọn **Session pooler**, sao chép chuỗi. Dạng: `postgresql://postgres.<mã project>:<mật khẩu>@aws-0-<vùng>.pooler.supabase.com:5432/postgres`. Không dùng Direct vì Direct chỉ có IPv6, GitHub Actions có thể không kết nối được.
2. GitHub, repo `hnm-kitchenos`, Settings, Secrets and variables, Actions, **New repository secret**: tên `BACKUP_DATABASE_URL`, dán chuỗi vào.
3. Cùng chỗ đó, thêm secret thứ hai: tên `BACKUP_ZIP_PASSWORD`, giá trị là mật khẩu nén zip (từ 20 ký tự, lưu thêm một bản ngoài GitHub).
4. Tab Actions, chọn "Backup Supabase", bấm **Run workflow**. Chạy xong, mở lần chạy đó, cuối trang có mục Artifacts `hnm-backup-encrypted`.

## 3. Thử khôi phục (mỗi tháng một lần)

Mục đích: chứng minh bản dump khôi phục được và đo thời gian thật. Chạy hoàn toàn trên GitHub, không cần cài gì trên máy.

Cài một lần:
1. Tạo project Supabase mới tên `hnm-restore-test` (gói Free), đặt mật khẩu database và lưu lại. **Không dùng project production.**
2. Trong project đó bấm **Connect**, chọn **Session pooler**, sao chép chuỗi, thay `[YOUR-PASSWORD]` bằng mật khẩu.
3. GitHub Secrets: thêm `RESTORE_DATABASE_URL` với chuỗi đó.

Mỗi lần thử: tab Actions, chọn "Restore test", bấm **Run workflow**. Workflow tự tải bản dump mới nhất, khôi phục, chạy `supabase/tests/restore-verify.sql`, in kết quả ở phần Summary của lần chạy. Workflow từ chối chạy nếu chuỗi trỏ vào production.

Đọc kết quả: cột `con_hay_mat` phải toàn `con`; số dòng các bảng phải khớp production; ghi lại "thời gian khôi phục". Ghi vào bảng bên dưới rồi có thể xóa project test (hoặc giữ lại cho lần sau).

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
