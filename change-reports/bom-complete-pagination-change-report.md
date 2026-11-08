# Báo cáo thay đổi: Tải danh mục và lịch sử BOM theo trang

## Phân hệ / Tệp tin tác động
- `src/features/dishes/DishBomManager.tsx`
- `src/features/dishes/loadCompletePages.mjs`, `src/features/dishes/loadCompletePages.d.mts`, `src/features/dishes/loadCompletePages.test.mjs`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Tải món, nguyên liệu, phiên bản và dòng BOM qua các trang PostgREST có thứ tự theo khóa; yêu cầu `count=exact` và tiếp tục theo số dòng thực trả về, kể cả khi giới hạn máy chủ thấp hơn kích thước trang yêu cầu.
- Chỉ hiển thị sau khi tải xong cả bốn danh sách. Lỗi truy vấn, thiếu count, tổng số thay đổi, khóa trùng/thiếu, hoặc thiếu dòng gây báo lỗi và khóa thao tác thay vì hiển thị danh sách dở dang. Giới hạn 100.000 dòng mỗi danh sách nhằm chặn tải không an toàn; vượt giới hạn sẽ báo lỗi.
- Giữ thứ tự hiển thị món/nguyên liệu theo tên và phiên bản giảm dần. Không thay đổi schema, trigger hay RPC.

## Xác nhận liên thông dữ liệu
- Màn Món ăn & Công thức đọc từ `dishes`, `ingredients`, `dish_bom_versions`, `dish_bom_items`; chức năng duyệt/tạo vẫn qua RPC hiện có. Không kết nối hoặc phát sinh xuất kho B1/FEFO.
- Phân trang dựa trên nhiều request độc lập, không phải snapshot giao dịch: các thay đổi đồng thời có thể giữ nguyên tổng số mà không bị phát hiện. Chưa kiểm thử giới hạn PostgREST, RLS hay đồng thời trên staging; không coi đây là bảo đảm nhất quán snapshot.
- Schema môi trường đang mở vẫn khác migration BOM; chưa áp dụng migration, chưa ghi dữ liệu production.

## Kiểm định chuẩn V3 & An toàn
- Kiểm thử Node: 1.201 dòng khi server giới hạn 200 dòng/trang; rỗng, đúng biên trang, thiếu count, lỗi mạng giữa các trang, dòng trùng, count thay đổi và giới hạn an toàn. Kiểm thử retry BOM hiện có cũng đạt.
- Trên trình duyệt `/dishes`, dữ liệu REST giả lập với 1.201 nguyên liệu và 1.201 dòng công thức, giới hạn 200 dòng/trang: thấy đủ 1.201 lựa chọn và dòng cuối. Giả lập lỗi tại trang thứ hai: thông báo lỗi xuất hiện và lựa chọn món không hiển thị. Không ghi dữ liệu thật.
- Build Vite và ESLint component BOM đạt. Kiểm tra TypeScript toàn dự án còn lỗi nền; không thấy diagnostic liên quan đến tệp mới.
- Không đổi giao diện bản in V3, không thêm emoji hoặc khẩu hiệu.
