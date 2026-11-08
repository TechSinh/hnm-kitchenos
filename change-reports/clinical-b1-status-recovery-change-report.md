# Báo cáo thay đổi: khôi phục yêu cầu trạng thái lâm sàng B1

## Phân hệ / Tệp tin tác động
- `src/features/b1-routing/ProductionCommandCenter.jsx`
- `src/features/b1-routing/therapeuticStatusRecovery.mjs`
- `src/features/b1-routing/therapeuticStatusRecovery.test.mjs`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Lưu mã chống trùng, mẻ, danh sách mã y lệnh và trạng thái mục tiêu theo tài khoản trong `sessionStorage` trước khi gọi RPC bắt đầu hoặc đóng khay; không lưu tên hay thông tin bệnh nhân.
- Khi tải lại cùng tab, hiển thị yêu cầu chưa xác nhận và cho gửi lại đúng payload. Chặn yêu cầu trạng thái, bàn giao hoặc mở khóa QA lâm sàng mới trong tab cho tới khi xử lý yêu cầu đang chờ. Kiểm tra tài khoản phiên trước khi gửi; không ghi đè yêu cầu đã lưu, không gửi nếu lưu trữ lỗi hoặc dữ liệu khôi phục không hợp lệ.
- Chỉ xóa yêu cầu sau phản hồi RPC có đủ đúng các mã y lệnh, hoặc sau lỗi database xác định chắc chắn ở lần gửi đầu tiên. Lỗi mạng, dữ liệu phản hồi sai và lỗi khi gửi lại vẫn giữ yêu cầu để tránh tạo giao dịch mới khi kết quả ban đầu không rõ.

## Xác nhận liên thông dữ liệu
- UI tiếp tục gọi `fn_prepare_therapeutic_orders_bom_fefo` cho bước bắt đầu mẻ, nơi transaction thử nghiệm liên kết BOM và FEFO, và gọi RPC trạng thái hiện có cho bước đóng khay. Không đổi schema, trigger hay logic kho trong lần này.
- Lưu trữ chỉ theo tài khoản và phiên tab, không bảo đảm phục hồi khi đóng tab, xóa dữ liệu trình duyệt, đổi thiết bị hoặc ở tab khác. Các yêu cầu bàn giao và override QA chưa có cơ chế phục hồi tương tự; trường hợp không thể gửi lại cần đối soát chứng từ và trạng thái trên máy chủ, không tạo yêu cầu thay thế tùy tiện.
- Migration B1–FEFO chưa áp dụng production; các đường ghi kho cũ, dữ liệu đang vận hành và RLS vẫn cần hợp nhất, kiểm thử và nghiệm thu.

## Kiểm định chuẩn V3 & An toàn
- Kiểm thử Node cho lưu trước khi gửi, khôi phục sau tải lại, gửi lại cùng payload, phân biệt lỗi database/lỗi mạng, phản hồi sai, lỗi lưu trữ, dữ liệu hỏng và chống ghi đè yêu cầu đang chờ.
- Regression PGlite kiểm thử transaction lâm sàng–BOM–FEFO–QA và Vite build trong thư mục tạm. Chưa kiểm thử thao tác trên trình duyệt hoặc Supabase JWT thật trong lượt này.
- Không sửa bản in, không thêm emoji hoặc khẩu hiệu; không ghi production.
