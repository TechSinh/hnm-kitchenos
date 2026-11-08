# Báo cáo thay đổi RLS ERP

## Phạm vi thay đổi
- Thêm policy đọc cho người dùng đã xác thực trên các bảng ERP chưa có policy.
- Thêm policy ghi cho người dùng đã xác thực trên các bảng nghiệp vụ.
- Bật RLS và force RLS trên 13 partition nhật ký và bảng mặc định.
- Chỉ ADMIN được đọc dữ liệu partition nhật ký.

## Xác minh
- Không còn bảng public thường gặp thiếu RLS hoặc thiếu policy.
- 14 partition/bảng mặc định `audit_logs` đã bật RLS và force RLS.
- Frontend production build thành công.
