---
description: Chốt việc vừa làm - cập nhật docs/LEDGER.md, commit, push nhánh hiện tại
argument-hint: [mô tả ngắn việc vừa xong, có thể bỏ trống]
---

Anh Tuấn vừa báo xong việc. Mô tả của anh (có thể trống): $ARGUMENTS

Làm đúng thứ tự, trả lời anh bằng tiếng Việt, ngắn:

1. Chạy `git status` và `git branch --show-current`.
   - Đang ở nhánh `main`: dừng, báo "Đang ở main, em không commit thẳng vào main" và hỏi anh muốn làm gì.
   - Không có thay đổi nào và không có commit chưa push: báo "Không có gì để chốt" rồi dừng.
2. Kiểm file sắp commit. Không bao giờ thêm `.env*`, `tests/.auth/`, `HNM_Database_Backup/`, `dist/`, file backup, file chứa khóa hoặc mật khẩu. Thấy file nào như vậy trong thay đổi thì bỏ ra và báo anh tên file.
3. Cập nhật `docs/LEDGER.md`: đọc các mục gần nhất, viết thêm 1 mục mới đúng định dạng và cách đánh số đang dùng trong file. Ghi: ngày giờ, việc đã xong (theo mô tả của anh và thay đổi thật trong code), file chính đã sửa, việc còn dở hoặc cần anh quyết (nếu có). Không ghi điều chưa làm như đã làm.
4. `git add` đúng các file liên quan (không dùng `git add -A` nếu có file lạ). Commit với message tiếng Việt ngắn, dạng `<loại>: <việc đã làm>` (loại: feat, fix, docs, chore).
   - Hook trước khi commit chạy QA. QA lỗi: không bỏ qua hook, không dùng `--no-verify`. Báo anh lỗi gì bằng lời thường, đề xuất cách sửa, rồi dừng.
5. `git push` nhánh hiện tại. Không bao giờ `--force`. Push lỗi do đăng nhập thì hướng dẫn anh gõ `! gh auth setup-git` rồi thử lại 1 lần.
6. Báo anh tối đa 5 dòng:
   ```
   Đã chốt: <việc>
   Commit: <mã ngắn> trên nhánh <tên nhánh>
   Push: xong / lỗi <lý do>
   LEDGER: đã thêm mục <số>
   Còn chờ anh: <việc hoặc "không">
   ```

Không làm trong lệnh này: deploy, migration, `supabase`, `vercel`, merge vào main, xóa nhánh.
