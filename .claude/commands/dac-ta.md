---
description: Viết đặc tả 2 phần + kế hoạch test trước khi code. Dùng: /dac-ta <mô tả việc>
---
Việc cần làm: $ARGUMENTS

CHƯA VIẾT CODE. Đọc các file liên quan trước, rồi viết đặc tả 2 phần:

A. MÔ TẢ
- Đầu vào, đầu ra.
- Màn hình / bảng / RPC / file bị đụng tới, kèm file:dòng hiện tại.
- Trường hợp biên: dữ liệu rỗng, trùng, quá lớn, sai định dạng, tiếng Việt có dấu, đơn vị (kg/g/lít), mất mạng (POS offline), sai vai trò (ADMIN / HR_MANAGER / nhân viên / anon kiosk).
- Ảnh hưởng tới RLS, grant, security definer (nếu có).
- Cấm: không đụng prod, không sửa file ngoài danh sách trên.

B. KIỂM TRA
- Từng test: đầu vào, kết quả mong đợi, cách biết đạt.
- Ít nhất 1 test cho mỗi trường hợp biên ở phần A.
- Lệnh chạy: npm run typecheck, npm run test, npm run qa:fast.

Thiếu thông tin để viết đặc tả thì hỏi tôi đúng 1 câu, kèm phương án khuyên dùng.

DỪNG ở đây chờ tôi duyệt. Sau khi tôi duyệt:
1. Viết code theo đặc tả.
2. Chạy toàn bộ test + typecheck, dán dòng kết quả thật.
3. Test đỏ thì sửa code, không nới lỏng hay xoá test.
4. Cập nhật docs/LEDGER.md rồi báo tôi chạy /xong.
