# Báo cáo thay đổi: an toàn đường ghi kho

## Phân hệ và tệp tác động

- Nhập kho: `src/features/inventory/IngredientReceiptManager.jsx`, `receiptRecovery.mjs`, `receiptRecovery.test.mjs`; migration `supabase/migrations/20261109011000_atomic_ingredient_receipt.sql`.
- Kiểm kê: `src/features/inventory/StocktakeManager.jsx`, `stocktakeSafety.test.mjs`.
- Kiểm thử SQL: `supabase/tests/ingredient-receipt-v2-prefix.sql`, `ingredient-receipt-v2-suffix.sql`, `ingredient-receipt-v2-pglite.mjs`.
- Tình trạng và thứ tự ưu tiên: `PROJECT_ROADMAP.md`.

## Nội dung kỹ thuật

- RPC nhập v2 ghi lô, tồn tổng và nhật ký khóa chống trùng trong cùng giao dịch; đối chiếu tài khoản và payload khi thử lại, khóa nguyên liệu trước khi ghi lô, từ chối lô hết hạn và giá có trên hai chữ số thập phân. Quyền hiện tại của RPC là ADMIN, CHEF và WAREHOUSE; cần xác nhận RBAC trước triển khai.
- Giao diện nhập v2 chỉ hoạt động khi build với `VITE_ATOMIC_INGREDIENT_RECEIPT=true` sau khi migration tương thích đã được triển khai. Mặc định vẫn dùng RPC cũ, chưa có chống trùng. Yêu cầu chưa xác nhận được lưu theo tài khoản trong `sessionStorage` cùng tab; không được tự đổi payload khi gửi lại. Đóng tab, xóa dữ liệu hoặc đổi thiết bị cần đối soát thủ công.
- Theo xác nhận người dùng, tạm khóa tạo/chốt phiếu kiểm kê cũ trên giao diện; bỏ mã tự điều chỉnh tồn, tự trừ FEFO và tự đặt hạn lô thừa 30 ngày. Vẫn xem được phiếu cũ. Khóa này chỉ có hiệu lực sau khi triển khai giao diện mới, không chặn API, RPC hoặc phiên bản ứng dụng cũ.
- Kiểm kê mới phải tách kho B1 và Hầm B1, đếm theo từng lô và ghi nhận cả lô hết hạn. Quy tắc thừa, thiếu chưa được xác định; chưa xây dựng chức năng ghi nhận mới và chưa hạch toán chênh lệch.

## Xác nhận liên thông dữ liệu và kiểm thử

- Fixture PostgreSQL trên staging `jcvaesuwdavvuugxbpxb` dùng dữ liệu tổng hợp trong một giao dịch rollback: nhập, retry, từ chối payload thay đổi, hạn hết, sai độ chính xác, sai quyền, chặn ghi trực tiếp ledger; lỗi giả lập khi ghi ledger kiểm tra rollback lô và tồn. Kiểm thử SQL PGlite cho nhập và lâm sàng–BOM–FEFO–QA cũng đạt.
- 12 kiểm thử Node cho khôi phục yêu cầu và kiểm tra tĩnh kiểm kê đạt; build Vite đạt. Kiểm thử tĩnh không thay thế kiểm thử giao diện hoặc kiểm thử quyền phía server. ESLint chạy theo cấu hình hiện có nhưng bỏ qua cả hai tệp JSX; không coi đó là xác nhận lint JSX.
- Chưa có bằng chứng hai phiên đồng thời cho nhập/nhập hay nhập/FEFO. Các writer cũ, ghi trực tiếp, POS, PO và kiểm kê vẫn có thể không dùng cùng giao thức khóa. Không coi các kiểm thử trên là bằng chứng đã thống nhất toàn bộ ghi kho, đối soát COGS hoặc đạt sai số tồn mục tiêu.
- Migration liên thông lâm sàng `20261109010000` có preflight chặn một số writer cũ và nằm trước migration nhập v2 `20261109011000`; chưa có kế hoạch cutover an toàn được nghiệm thu. Không áp dụng máy móc toàn bộ chuỗi migration trên production. Chưa áp dụng migration v2 hoặc ghi dữ liệu kho production.

## V3 và an toàn

- Không chỉnh sửa mẫu in V3; giao diện thay đổi không bổ sung emoji hoặc khẩu hiệu. Không khẳng định đã kiểm định toàn bộ hệ thống theo V3.
- Cần nghiệm thu trên staging với schema thực tế, dữ liệu tổng hợp và đồng thời nhiều phiên, kiểm tra mọi writer/RLS/trigger, sau đó mới quyết định cutover và bật flag. Lô hết hạn phải được bảo vệ ở backend trên mọi đường xuất, không chỉ ở màn hình mới.
