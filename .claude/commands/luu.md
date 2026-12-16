---
description: Lưu tiến độ vào docs/TIEP_TUC.md, commit + push nhánh hiện tại, để anh /clear rồi /tiep
argument-hint: [ghi chú thêm, có thể bỏ trống]
---

Anh Sinh sắp /clear vì ngữ cảnh dài. Ghi chú của anh (có thể trống): $ARGUMENTS

Làm đúng thứ tự, trả lời tiếng Việt, ngắn:

1. Chạy `git branch --show-current` và `git status --short`. Đang ở `main`: dừng, báo anh, không commit.
2. Ghi đè `docs/TIEP_TUC.md` (tối đa 40 dòng), đúng các mục sau, không bịa:
   - ĐÃ XONG: việc đã làm trong phiên, kèm commit hash nếu có và lệnh đã chạy.
   - ĐANG DỞ: file đang sửa dở, trạng thái (đã typecheck/test chưa).
   - BƯỚC TIẾP: một việc đầu tiên cần làm, kèm file:dòng.
   - CHƯA XÁC MINH: điều chưa kiểm được và lý do.
   - ANH PHẢI LÀM: việc ngoài quyền em (deploy, áp prod...), từng bước cụ thể; không có thì "Anh không cần làm gì".
3. Chỉ `git add docs/TIEP_TUC.md`. Không thêm code chưa qua QA (code dở để nguyên trong cây làm việc, ghi vào ĐANG DỞ). Commit `docs: continue - <việc>` rồi `git push` thường, không `--force`. Push lỗi thì báo, không tự sửa.
4. Kết thúc đúng 3 dòng:
   ```
   ANH PHẢI LÀM: 1) gõ /clear   2) gõ /tiep
   Đã lưu: docs/TIEP_TUC.md · commit <mã ngắn> · push xong/lỗi <lý do>
   Còn dở chưa commit: <danh sách file hoặc "không">
   ```
