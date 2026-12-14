---
description: Kiểm 1 migration trước khi áp lên prod. Dùng: /kiem-migration <tên file migration>
---
Migration cần kiểm: $ARGUMENTS

Đọc file đó trong supabase/migrations. Prod (kbdiptqwriexfdmepofr) đang gói Free, KHÔNG có backup tự động.

Trả lời đúng 5 mục, mỗi mục kèm file:dòng:
1. Bảng / hàm / view / policy nào bị tạo, sửa, xoá. Có DROP, TRUNCATE, DELETE, UPDATE hàng loạt không?
2. Đảo ngược được không? Viết sẵn SQL hoàn tác (để trong khối code, KHÔNG chạy).
3. Ảnh hưởng RLS và quyền anon / authenticated / service_role; có security definer mới không.
4. Đã chạy ở đâu trước (local, branch)? Kết quả? Chưa chạy thì ghi "chưa chạy".
5. Có bản backup hôm nay trong C:\HNM_Backups chưa? Không xác định được thì ghi "chưa xác định" và nhắc tôi backup.

Kết luận 1 dòng: AN TOÀN ĐỂ ÁP / CẦN SỬA / CẦN BACKUP TRƯỚC.

TUYỆT ĐỐI KHÔNG tự áp migration lên prod. Chỉ áp khi tôi gõ đúng chữ "áp prod" trong phiên này.
