# Báo cáo thay đổi: khôi phục bàn giao lâm sàng

## Phân hệ / Tệp tin tác động
- `src/features/b1-routing/ProductionCommandCenter.jsx`
- `src/features/b1-routing/therapeuticStatusRecovery.mjs`
- `src/features/b1-routing/therapeuticStatusRecovery.test.mjs`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Dùng chung cơ chế yêu cầu chờ cho bước bắt đầu, đóng khay và bàn giao lâm sàng. Trước khi gọi `fn_deliver_therapeutic_orders`, lưu mã mẻ, danh sách mã y lệnh và khóa chống trùng theo tài khoản trong phiên tab.
- Nếu phản hồi bàn giao bị mất hoặc không hợp lệ, giữ nguyên yêu cầu để gửi lại, kể cả khi tải lại trang. Không cho thay đổi y lệnh hay tạo thao tác lâm sàng khác trong tab khi yêu cầu chưa được xác nhận. Nút gửi lại có trong hộp thoại bàn giao và vùng cảnh báo chính.
- Chỉ xóa yêu cầu nếu RPC xác nhận đúng tập mã y lệnh hoặc lần gửi đầu tiên nhận lỗi database xác định chắc chắn. Khi bị từ chối ngay tại chốt QA, hộp thoại vẫn hiển thị lỗi để người có quyền xử lý; lỗi ở lần gửi lại không xóa yêu cầu từng có kết quả không rõ.
- Khi RPC bàn giao hoặc mở khóa đang chạy, khóa thay đổi lựa chọn, đóng hộp thoại và một số trường mở khóa để hạn chế thao tác chồng lấn.

## Xác nhận liên thông dữ liệu
- UI gửi lại đúng yêu cầu tới RPC bàn giao lâm sàng hiện có; RPC chịu trách nhiệm chống trùng, kiểm tra trạng thái và kích hoạt cổng QA, còn migration liên thông kiểm tra chứng từ BOM. Không thay đổi schema, trigger hay logic kho trong lượt này.
- Dữ liệu chờ chỉ lưu trong `sessionStorage` của tab và không đồng bộ giữa thiết bị/tab; có thể mất khi đóng tab hoặc xóa dữ liệu. Trường hợp mất yêu cầu cần đối soát với máy chủ trước khi tạo yêu cầu khác.
- Chưa có khôi phục tương đương cho RPC override QA hay bàn giao mẻ chung. Migration liên thông chưa triển khai production; các đường ghi kho cũ, dữ liệu hiện hữu, quyền và trigger vẫn cần hợp nhất và nghiệm thu.

## Kiểm định chuẩn V3 & An toàn
- Node kiểm tra mất phản hồi sau khi giả lập giao thành công, khôi phục và gửi lại đúng payload, từ chối thay đổi tập y lệnh, lỗi QA lần đầu và lỗi ở lần gửi lại. Các kiểm thử phục hồi trạng thái và nhóm y lệnh tiếp tục đạt.
- PGlite kiểm thử hồi quy lâm sàng–BOM–FEFO–QA, bàn giao một phần, rollback khi thiếu QA và retry. Vite build thành công; chưa kiểm thử tương tác trên trình duyệt hoặc JWT Supabase thật trong lượt này.
- Không sửa bản in V3, không thêm emoji/khẩu hiệu, không ghi dữ liệu production.
