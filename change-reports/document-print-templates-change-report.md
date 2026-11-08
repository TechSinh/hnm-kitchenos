# Báo cáo thay đổi: Bổ sung mẫu và bản in tài liệu QT/HD

## Phân hệ / Tệp tin tác động
- Quản trị Chất lượng và Tài liệu: `src/features/documents/DocumentManager.jsx`
- Roadmap: `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Bổ sung nội dung khởi tạo gồm 7 mục cho QT và khung thao tác 5 bước, xử lý sự cố, mục nghiêm cấm cho HD.
- Thêm xem trước và in nội dung đã lưu; QT dùng A4 dọc, lề trái 30 mm, các lề khác 20 mm, Times New Roman 12 pt và line-height 1.15.
- HD hỗ trợ chọn A2 hoặc A3 ngang, font Arial, có tiêu đề nền xanh y tế.
- Bản in hiển thị rõ trạng thái đã duyệt hoặc cảnh báo bản nháp chưa được phê duyệt; không thay đổi tài liệu đã lưu.

## Xác nhận liên thông dữ liệu
- Đọc nội dung và metadata sẵn có từ `hnm_documents_repository.content_json`; thao tác in không gọi RPC, không sửa schema và không ghi dữ liệu.
- Bản in không thay thế bước phê duyệt hoặc kiểm soát RLS; chưa xác nhận quyền dữ liệu trên Supabase staging.
- Mẫu là khung để người dùng hoàn thiện nội dung, không tự xác nhận rằng nội dung SOP đã đầy đủ hoặc đúng chuyên môn.

## Kiểm định chuẩn V3 & An toàn
- Build Vite thành công; `git diff --check` sạch.
- Đã mở `/documents`, in xem trước một tài liệu nội bộ có sẵn và kiểm tra print media: vùng tài liệu hiển thị, thanh điều khiển bị ẩn, font Times New Roman 12 pt và line-height 1.15.
- Chưa xác nhận in giấy/PDF, phân trang nhiều trang, hay bản HD A2/A3 trên trình điều khiển máy in thực tế.
- Không thêm emoji, khẩu hiệu, dữ liệu kiểm thử hoặc thay đổi nghiệp vụ trong Supabase.
