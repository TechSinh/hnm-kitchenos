# Báo cáo thay đổi: Rà soát an toàn mẻ lâm sàng Bếp B1

## Phân hệ / Tệp tin tác động
- Điều hành nấu Bếp B1: `src/features/b1-routing/ProductionCommandCenter.jsx`
- Gom nhóm y lệnh và kiểm thử: `src/features/b1-routing/therapeuticGroups.mjs`, `src/features/b1-routing/therapeuticGroups.test.mjs`
- Trigger/RPC lâm sàng: `supabase/migrations/20261107140000_therapeutic_order_batch_qa.sql`
- Roadmap: `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- Thêm trigger dự kiến chặn chỉnh sửa/xóa mẻ lâm sàng trực tiếp, bao gồm đường bàn giao mẻ chung; thay đổi mẻ qua trigger y lệnh hoặc RPC bàn giao chuyên biệt.
- RPC bàn giao kiểm tra mẻ đã đóng gói và trigger QA đúng hàm đang được bật, để không thể giao trong khoảng migration lâm sàng đã chạy nhưng migration QA chưa chạy.
- Giữ liên kết của y lệnh với mẻ đã bắt đầu ngay cả khi danh mục món thay đổi; không cho tự chuyển y lệnh sang mẻ khác.
- Nhóm trên B1 theo mã mẻ; mẻ cùng ngày/buổi/chế độ nhưng khác revision hoặc chưa liên kết được hiển thị riêng. Bỏ y lệnh đã hủy khỏi các cột sản xuất.
- Không dùng cột `therapeutic_recipe_id` trong bộ lọc truy vấn tới schema chưa nâng cấp: mẻ chung vẫn tải, y lệnh chưa có mẻ tiếp tục bị khóa thao tác.

## Xác nhận liên thông dữ liệu
- Y lệnh → mẻ lâm sàng → CCP/kiểm thực: đã bổ sung các chốt trong mã nguồn và migration, nhưng chưa xác nhận bằng giao dịch PostgreSQL thực tế.
- Khấu trừ BOM, hao hụt và FEFO không thuộc thay đổi này và chưa được chứng minh liên thông.

## Kiểm định chuẩn V3 & An toàn
- `node --test src\features\b1-routing\therapeuticGroups.test.mjs`: 2 kiểm thử thành công, gồm mẻ khác revision, chưa liên kết, hủy và giao một phần.
- Build Vite thành công; `git diff --check` sạch; kiểm tra ESLint `no-undef` riêng cho B1 thành công. PostgreSQL local không kết nối được tại `127.0.0.1:54322`; chưa kiểm thử trigger/RPC, RLS, idempotency, cạnh tranh giao dịch hoặc override trên staging.
- Đã mở `http://127.0.0.1:5173/b1-routing`, xác nhận tiêu đề và cột sản xuất hiển thị sau khi sửa lỗi truy vấn cột chưa tồn tại; không bấm thao tác ghi. Đây không phải nghiệm thu quy trình lâm sàng.
- Không áp dụng migration, không ghi dữ liệu và không triển khai production. Không thêm emoji/khẩu hiệu hoặc thay đổi mẫu in V3.
