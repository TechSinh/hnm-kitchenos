# Hướng dẫn sử dụng HNM KitchenOS theo vai

**Lưu ý đọc trước:** hướng dẫn này theo TÊN MENU HIỆN CÓ của phần mềm (kèm tên gọi dễ hiểu trong ngoặc, là tên đề xuất ở `docs/DE_XUAT_CAI_TO.md`). Em mới đọc code, CHƯA ai bấm thử từng bước trên bản thật, nên mỗi vai nên chạy thử một lần trên bản xem thử (`http://localhost:5174`) trước khi dạy nhân viên. Việc nào **chưa có màn hình** thì ghi rõ "vẫn dùng sổ giấy", không giả vờ đã thay được.

**Bản xem thử menu mới (nhánh `menu-reform-preview`, chỉ chạy ở máy nhà, chưa lên bản chính):**
- Menu có 10 nhóm theo quy trình: 1 Hôm nay, 2 Mua hàng, 3 Nhận hàng & Kho, 4 Bếp & Món ăn, 5 Suất ăn bệnh nhân, 6 Bán hàng, 7 An toàn thực phẩm, 8 Tiền & Báo cáo, 9 Nhân sự & Lương, 10 Hệ thống. Một số tên đã đổi sang lời thường (ví dụ "Cảnh báo Hết hạn (FEFO)" thành "Hàng sắp hết hạn, xuất trước"); mục nào bạn không tìm thấy theo tên cũ thì tìm theo nhóm.
- **Trang chủ theo vai:** mở phần mềm là thấy 5 nút to cho việc hằng ngày của vai mình (bếp, kho, thu ngân, kế toán, quản lý, QA, giao hàng). Bảng tổng quan cũ nằm ở "Xem bảng tổng quan" (quản lý/kế toán thấy ngay dưới các nút).
- Tài khoản thử trên bản local (mật khẩu chung `Local#Preview1`, chỉ cho bản local): `admin@hnm.vn`, `admin@local.test`, `chef@local.test`, `kho@local.test`, `thungan@local.test`, `ketoan@local.test`, `quanly@local.test`, `qa@local.test`, `giaohang@local.test`.
- Các tên menu trong các mục bên dưới là tên CŨ; xem bảng đổi tên ở `docs/DE_XUAT_CAI_TO.md` mục 5.

Dùng điện thoại: bấm biểu tượng ba gạch để mở menu. Nhóm menu đang đóng sẵn, bấm tên nhóm để mở.

---

## 1. Bếp trưởng

**Việc hằng ngày**
1. Sáng: vào **Thực đơn & Dự trù NVL** (Món hôm nay & dự trù) xem món và số suất hôm nay, bảng gọi đồ cả tuần.
2. Nấu: vào **Sản xuất & Nấu ăn** ghi mẻ nấu. Phần mềm tính nguyên liệu theo công thức đã duyệt.
3. Sơ chế: **Nhật ký Sơ chế** (Sơ chế).
4. Hao hụt, đổ bỏ: **Giám sát Hao hụt** (Hao hụt).
5. Suất ăn bệnh nhân: **Y lệnh Suất ăn**, xem chế độ ăn ở **Danh mục Chế độ ăn**.
6. Ghi nhiệt độ, lưu mẫu: **Giám sát CCP** (Điểm kiểm soát an toàn), **Lưu mẫu HACCP**.

**Thay cho sổ giấy nào:** sổ thực đơn tuần, sổ gọi đồ, sổ sơ chế, sổ hao hụt, sổ lưu mẫu, sổ theo dõi nhiệt độ nấu (CCP).
**Vẫn dùng sổ giấy:** sổ sức khỏe nhân viên, vệ sinh dụng cụ, côn trùng, hiệu chuẩn nhiệt kế (chưa có màn hình).

## 2. Thủ kho

**Việc hằng ngày**
1. Hàng về: **Nhập kho (Bếp)** (Nhập hàng). Nhập đủ **số lô của nhà cung cấp** và hạn dùng; để trống thì sau này không tra ngược được khi có sự cố.
2. Xuất cho bếp: **Phiếu Xuất Kho** (Xuất kho). Hệ thống gợi ý xuất lô sắp hết hạn trước.
3. Chuyển giữa các kho: **Chuyển kho nội bộ**.
4. Xem tồn: **Tổng quan Kho**; kho siêu thị ở **Kho Siêu thị**.
5. Hàng sắp hết hạn: **Cảnh báo Hết hạn (FEFO)** (Hàng sắp hết hạn, xuất trước).
6. Cuối tuần/tháng: **Kiểm kê (Stocktake)** (Kiểm kho).
7. Cần mua gì: **Gợi ý đặt hàng (Auto-PO)** (Máy gợi ý cần mua), rồi **Đơn mua hàng (PO)**.

**Thay cho sổ giấy nào:** sổ nhập kho, sổ xuất kho, thẻ kho, sổ kiểm kê.
**Lưu ý:** hiện màn **Nhập kho** chưa bắt buộc gắn với đơn mua hàng (PO), nên nhớ ghi chú số PO khi nhận hàng. Việc đối chiếu "đặt bao nhiêu, nhận bao nhiêu" đang nằm trong đề xuất cải tổ.

## 3. Thu ngân

**Việc hằng ngày**
1. Đầu ca: vào **Ca làm việc & Đối soát** mở ca, nhập tiền đầu ca.
2. Bán hàng: mở đúng quầy của mình (Siêu thị T1, Căng tin T2, Quầy nước T2, TeaBreak T2, Căng tin T4, Tổ Chay T4, Phòng ăn YB). Mất mạng vẫn bán được ở các quầy đã hỗ trợ; đơn sẽ tự gửi lên khi có mạng lại. Siêu thị T1 chỉ nhận **tiền mặt** khi bán không mạng.
3. Cuối ca: đếm tiền, nhập số thực tế, đóng ca. Nếu **lệch tiền**, ghi lý do và báo quản lý; đừng tự sửa.

**Thay cho sổ giấy nào:** sổ bán hàng, bảng kê tiền cuối ca.
**Chưa có:** bước kế toán xác nhận chênh lệch ca (đang trong đề xuất); báo lỗi máy.

## 4. Kế toán

**Việc hằng ngày/tháng**
1. Công nợ nhà cung cấp: **Đối soát & Công nợ NCC**. Trước khi ghi trả, tự đối chiếu với phiếu nhập và đơn mua hàng (màn hình chưa tự làm ba bên).
2. Hóa đơn bệnh viện: **Hóa đơn Bệnh viện (B2B)**.
3. Doanh thu, giá vốn: **Báo cáo Doanh thu**, **Báo cáo Tài chính**, **Food Cost**, **Chi phí Mẻ nấu**.
4. Lương: **Bảng lương**, **Chấm công & chốt sổ**.
5. Duyệt: **Duyệt yêu cầu** (nếu được phân quyền).

**Thay cho sổ giấy nào:** sổ công nợ, bảng tổng hợp doanh thu, bảng lương.
**Cần biết:** phần mềm hiện **chưa khóa kỳ kế toán**; sau khi chốt tháng, nhớ xuất báo cáo lưu riêng. Phải thu bệnh viện (tuổi nợ) chưa có màn riêng.

## 5. Quản lý

**Việc hằng ngày**
1. Mở **Bảng điều khiển** xem tổng quan.
2. **Duyệt yêu cầu** các phiếu chờ.
3. Xem cảnh báo: **Cảnh báo Hết hạn**, **Sự cố ATTP**.
4. Xem **Báo cáo Quản trị**, **Báo cáo Suất ăn (Pivot)**, **Giám sát Hao hụt**.
5. Kiểm tra ca thu ngân có lệch tiền không.

---

## Nếu có sự cố an toàn thực phẩm
1. Ghi ngay ở **Sự cố ATTP** (ghi rõ món, giờ, nơi).
2. Dừng phát suất nghi ngờ, giữ mẫu lưu.
3. Báo bếp trưởng và quản lý.
4. **Lưu ý:** phần mềm chưa gắn sự cố với lô/mẻ và chưa có chức năng thu hồi. Vì vậy ghi tay thêm: lô nguyên liệu nào, suất giao khoa nào. Đây là việc ưu tiên trong đề xuất cải tổ.

## Gặp lỗi
- Trang trắng hoặc không vào được: tải lại; vẫn lỗi thì chụp màn hình gửi quản lý.
- Không thấy mục cần dùng: tài khoản chưa được phân quyền, báo quản lý. Đừng dùng tài khoản của người khác.
- Mất mạng ở quầy bán: cứ bán tiếp, đừng bán lại đơn đã bán; đơn tự gửi khi có mạng.

## Nguyên tắc chung
- Mỗi người một tài khoản, không dùng chung, không ghi mật khẩu ra ngoài.
- Nhập số lô và hạn dùng mỗi lần nhập hàng.
- Ghi sai thì báo quản lý để sửa có dấu vết, đừng xóa.
