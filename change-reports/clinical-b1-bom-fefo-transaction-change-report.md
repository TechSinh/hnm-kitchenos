# Báo cáo thay đổi: liên thông thử nghiệm lâm sàng, B1, BOM và FEFO

## Phân hệ / Tệp tin tác động
- `supabase/migrations/20261109010000_therapeutic_bom_fefo.sql`
- `supabase/migrations/20261109009000_fefo_export_v2.sql`
- `src/features/b1-routing/ProductionCommandCenter.jsx`
- `supabase/tests/therapeutic-bom-fefo-pglite.mjs`, `supabase/tests/therapeutic-bom-fefo-staging-prefix.sql`, `supabase/tests/therapeutic-bom-fefo-staging-suffix.sql`
- `supabase/tests/therapeutic-bom-fefo-concurrent-seed.sql`, `supabase/tests/therapeutic-bom-fefo-concurrent-first.sql`, `supabase/tests/therapeutic-bom-fefo-concurrent-second.sql`, `supabase/tests/therapeutic-bom-fefo-concurrent-verify.sql`
- `PROJECT_ROADMAP.md`

## Nội dung kỹ thuật thay đổi
- RPC bắt đầu mẻ lâm sàng khóa mẻ, món và nguyên liệu; lấy phiên bản BOM đã duyệt, tính theo số y lệnh của yêu cầu và hao hụt, xuất lô FEFO và chuyển trạng thái trong cùng transaction. Bảng `therapeutic_bom_exports` lưu liên hệ y lệnh, mẻ, phiên bản BOM và phiếu xuất; retry cùng key không xuất trùng.
- Theo xác nhận người dùng, chỉ lấy lô ở `B1` và `Hầm B1`; lượng kg làm tròn gần nhất tới 3 chữ số thập phân, g làm tròn gần nhất tới số nguyên, nửa đơn vị làm tròn lên. Đơn vị khác hoặc lượng làm tròn về 0 bị từ chối. Với mẻ bắt đầu nhiều lần, làm tròn theo tổng nguyên liệu của từng lần bắt đầu.
- QA được bắt đầu mẻ lâm sàng, không được gọi hàm xuất kho thủ công. Các hàm lõi và hàm trạng thái/bàn giao cũ đã đổi tên không cấp quyền gọi trực tiếp cho `authenticated`; đóng gói và bàn giao yêu cầu có chứng từ xuất BOM tương ứng. Y lệnh đã xử lý trước migration cần đối soát, không tự tạo chứng từ giả.
- UI lâm sàng dùng RPC mới khi bắt đầu; nếu RPC chưa được triển khai, thao tác bị từ chối thay vì báo thành công nhưng không xuất kho. Nhánh mẻ chung/POS chưa được nối và vẫn tồn tại đường cập nhật trực tiếp.
- Migration mới có preflight từ chối nếu còn quyền ghi trực tiếp vào ba bảng kho, các RPC ghi cũ đã xác định còn được gọi, hoặc trigger trừ kho khi bán hàng đã biết còn hoạt động. Chốt này không chứng minh đã nhận diện mọi đường ghi.

## Xác nhận liên thông dữ liệu
- Đầu vào: y lệnh `PENDING`, mẻ B1, BOM đã duyệt và lô tồn trong hai kho được xác nhận. Đầu ra: phiếu xuất, phân bổ FEFO, tồn nguyên liệu, chứng từ liên kết và y lệnh `Processing`; thiếu BOM, thiếu tồn, sai đơn vị hoặc lỗi trạng thái làm rollback tất cả.
- Đã kiểm tra tiếp đóng gói, CCP, kiểm thực 3 bước và bàn giao trong fixture; chưa nghiệm thu với trigger QA thực tế production. Không khẳng định liên thông POS, mẻ B1 chung, tồn kho toàn hệ thống hay tài chính.
- Production có các RPC xuất, nhập, kiểm kê, hao hụt, POS và quyền ghi trực tiếp chưa được hợp nhất. Không áp dụng migration mới: preflight được thiết kế để chặn bật khi còn các đường ghi cũ đã nhận diện. Cần xử lý toàn bộ writer, quyền, dữ liệu mẻ đang mở và lịch sử QA trước khi triển khai.

## Kiểm định chuẩn V3 & An toàn
- PostgreSQL 17 staging, fixture tổng hợp: 50 suất × 0,1 kg × 1,05 = 5,25 kg; lấy lần lượt từ lô hai kho B1 theo FEFO, bỏ qua lô hết hạn và lô T1. Đã thử thiếu BOM, thiếu hàng rollback, retry, key sai payload, quyền QA, đóng gói, QA/CCP và bàn giao. Thử thêm bắt đầu từng phần và biên làm tròn kg/g; các fixture được rollback.
- Hai phiên PostgreSQL staging tranh 8 kg khi chỉ có 10 kg: một thành công, một bị từ chối; kiểm tra một phiếu, tồn còn 2 kg và y lệnh thứ hai vẫn chờ. Dùng schema thử riêng, fixture được kiểm tra và xóa sau đó. Không thử đồng thời với các writer cũ production.
- PGlite kiểm tra toàn chuỗi cùng chốt chặn quyền ghi trực tiếp, RPC và trigger cũ mô phỏng. Vite build thành công; ESLint hiện không cấu hình cho `.jsx` nên lệnh lint mục tiêu bị bỏ qua. Không sửa bản in V3, không thêm emoji/khẩu hiệu; không ghi production.
