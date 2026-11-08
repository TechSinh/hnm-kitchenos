# Báo cáo thay đổi: Tra cứu tài liệu tại Kiểm thực 3 bước

## Phân hệ / Tệp tin tác động
- Kiểm thực 3 bước: `src/features/qa/ThreeStepInspector.jsx`
- Tra cứu tài liệu dùng chung: `src/components/SopQuickReference.jsx`
- Roadmap: `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Gắn thành phần tra cứu QT/HD đang dùng tại Bếp B1 và CCP vào màn Kiểm thực 3 bước.
- Sửa mô tả của thành phần dùng chung: dữ liệu là danh sách chung, không khẳng định mỗi tài liệu áp dụng cho màn hiện tại; tài liệu chưa ghi ngày hiệu lực được nêu rõ.
- Không thay đổi schema hoặc ghi dữ liệu; không thêm trigger/RPC.
- Ghi nhận quyết định tiếp theo cho BOM: một người duyệt thuộc ADMIN, CHEF hoặc QA; chức năng BOM chưa được triển khai.

## Xác nhận liên thông dữ liệu
- Kiểm thực, B1 và CCP đọc danh sách từ `hnm_documents_repository` theo bộ lọc đã duyệt và ngày hiệu lực hiện có.
- Chưa có khóa ngoại hoặc bộ lọc xác định tài liệu áp dụng riêng cho màn; phải đối chiếu thủ công, chưa coi yêu cầu liên kết theo màn của roadmap là hoàn thành.
- Chưa kiểm thử quyền RLS hoặc tài liệu thực tế trên staging.

## Kiểm định chuẩn V3 & An toàn
- Build Vite thành công; kiểm tra ESLint `no-undef` riêng cho hai tệp JSX thành công.
- Đã mở `http://127.0.0.1:5173/qa-three-step`, xác nhận tiêu đề màn hình, vùng tra cứu và cảnh báo đối chiếu hiển thị; môi trường hiện tại trả danh sách rỗng. Không thao tác ghi.
- Không thay đổi mẫu in V3, không thêm emoji hoặc khẩu hiệu.
