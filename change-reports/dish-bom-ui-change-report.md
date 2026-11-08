# Báo cáo thay đổi: Giao diện phiên bản BOM

## Phân hệ / Tệp tin tác động
- `src/features/dishes/DishBomManager.tsx`, `src/features/dishes/DishBOManager.tsx`
- `src/components/Sidebar.tsx`, `src/contexts/AuthContext.jsx`, `src/contexts/AuthContext.d.ts`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Bổ sung vùng xem nguyên liệu và lịch sử phiên bản, tạo nháp và phê duyệt một bước. Tỷ lệ hao hụt được nhập là phần trăm cộng thêm; đơn vị lấy từ danh mục kho, không tự chuyển đổi.
- Gọi RPC tạo/duyệt đã có, giữ payload và idempotency key trong `sessionStorage` theo tài khoản nếu chưa xác nhận kết quả, khóa tạo yêu cầu mới và cho phép gửi lại cùng nội dung sau tải lại trang. Chặn gửi song song trong cùng panel. Lỗi database xác nhận từ chối được báo để người dùng sửa.
- Mở mục Món ăn & Công thức trên sidebar cho CHEF/QA; nút thêm món cũ chỉ hiện cho quản trị viên. Sửa lời gọi `get_user_role` không truyền tên tham số sai theo migration nền, dùng mặc định `auth.uid()`. Quyền ghi BOM vẫn do RPC kiểm tra, không dựa vào giao diện.
- Không thay đổi schema, trigger hay RPC trong lượt này. Không thêm định mức y tế.

## Xác nhận liên thông dữ liệu
- Giao diện đọc `dishes`, `ingredients`, `dish_bom_versions`, `dish_bom_items`; ghi nháp và duyệt qua RPC. Chưa kết nối B1, y lệnh, FEFO, phiếu xuất hoặc tài chính.
- Trang `/dishes` trên môi trường đang kết nối báo `column dishes.dish_id does not exist`; đây là khác biệt so với schema nền của migration. Vùng BOM dừng và báo lỗi, không cho thao tác. Không suy diễn kiểu khóa thực hoặc áp dụng migration vào môi trường này.
- `sessionStorage` chỉ phục hồi trong cùng phiên tab; đóng tab, xóa dữ liệu trình duyệt hoặc đổi thiết bị không bảo đảm khôi phục yêu cầu. Khi kết quả chưa rõ phải đối chiếu lịch sử trước khi tạo lại ở nơi khác.

## Kiểm định chuẩn V3 & An toàn
- Build Vite thành công; ESLint cho component BOM mới, sidebar và khai báo kiểu AuthContext đạt; kiểm tra `no-undef` AuthContext JSX đạt. Lint đầy đủ tệp DishBOManager báo các lỗi có sẵn về `any` và thứ tự hook.
- TypeScript toàn dự án chưa đạt do nhiều lỗi nền; không thấy diagnostic ở các tệp TS/TSX liên quan trong lần kiểm tra. SQL BOM PGlite đạt; chưa kiểm thử PostgreSQL thực, RLS/JWT hoặc đồng thời.
- Trên trình duyệt, mô phỏng toàn bộ REST bằng dữ liệu thử: tạo nháp 0,1 kg/suất, hao hụt 5%; giả lập lỗi mạng, tải lại, gửi lại cùng payload/key và duyệt thành công. Không có yêu cầu ghi thực từ phép thử này.
- Mở trang thực `/dishes` chỉ đọc và thấy lỗi schema nói trên. Chưa nghiệm thu bằng tài khoản CHEF/QA thật hoặc dữ liệu staging.
- Không thay đổi bản in V3, không thêm emoji hoặc khẩu hiệu.
