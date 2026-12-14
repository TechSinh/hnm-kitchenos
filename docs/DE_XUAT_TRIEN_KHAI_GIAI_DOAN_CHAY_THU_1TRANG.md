CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH
Số:        /ĐX-KHOS — Ngày 11/12/2026

## ĐỀ XUẤT TRIỂN KHAI HỆ THỐNG HNM KITCHENOS (GIAI ĐOẠN CHUẨN BỊ DỮ LIỆU)

**Kính gửi Ban Lãnh đạo,**

**1. Hiện trạng.** Phần mềm KitchenOS đã xây dựng xong các phân hệ bếp, suất ăn bệnh nhân, kho–thu mua, báo cáo, an toàn thực phẩm và nhân sự; đã vượt kiểm tra tự động 5/5 lớp và đang chạy thật. Thanh toán tại quầy tiếp tục do eShop đảm nhiệm như hiện tại, hệ thống này không thay thế eShop.

Hạn chế lớn nhất là **dữ liệu kho đang trống**: 398 mặt hàng nguyên liệu ghi tồn bằng 0, kho lô hàng trống, 25 món đang mở bán chưa có định mức nguyên liệu được duyệt. Do đó hệ thống chưa tự động trừ kho, chưa tính được giá vốn theo món, chưa cảnh báo hết hạn và chưa đo được thất thoát. Chức năng trừ kho theo định mức đã lập trình và kiểm thử đạt ở môi trường giả lập, chỉ chờ dữ liệu thật để kích hoạt.

**2. Đề xuất.** Chuẩn bị dữ liệu thật **song song với vận hành hằng ngày, không dừng bán, không thay đổi luồng eShop**, theo 4 bước có đo lường:

- **Bước 1 – Tồn kho thật:** Kho đếm tồn cuối ca và nhập theo lô/hạn dùng cho nhóm nguyên liệu đợt đầu (rải 3–5 buổi ngắn 30–60 phút trong tuần, xen kẽ ca làm việc).
- **Bước 2 – Định mức:** Bếp trưởng chốt định mức cho các món đang bán thật; lãnh đạo/kế toán duyệt (2–3 buổi ngắn).
- **Bước 3 – Đối chiếu thử:** Chưa kích hoạt tự động; lấy 3–5 ngày thực tế gần nhất tính lại lượng nguyên liệu phải dùng theo định mức, so với xuất kho thực tế, đo tỉ lệ khớp và điểm lệch.
- **Bước 4 – Báo cáo:** Kỹ thuật báo cáo tỉ lệ khớp và thời gian chốt sổ tiết kiệm được; Ban Lãnh đạo quyết định mở rộng hay tiếp tục hoàn thiện dữ liệu.

Tiêu chí mở rộng: đối chiếu khớp từ 95% trở lên và thời gian chốt sổ giảm so với làm tay. Chưa đạt thì giữ nguyên vận hành hiện tại.

**3. Hỗ trợ đề nghị phê duyệt.**
(1) Chỉ định 3 đầu mối: thủ kho (nhập tồn), bếp trưởng (định mức), người duyệt định mức;
(2) Cho phép kho/bếp dùng khoảng trống cuối ca để đếm–nhập liệu trong tuần, không cần dừng bán hay thuê thêm nhân sự;
(3) Phê duyệt chi phí tối thiểu bật sao lưu tự động dữ liệu (các bản sao lưu hiện có trong dự án đang rỗng 0 byte) trước khi kích hoạt tính năng kho.

Suất ăn bệnh nhân không bị phần mềm chặn vì lý do giấy tờ; quyền dữ liệu lương giữ nguyên như hiện tại.

**4. Ý nghĩa.** Chỉ khi có tồn thật và định mức thật, hệ thống mới trả lời được ba câu hỏi vận hành cốt lõi: *còn bao nhiêu nguyên liệu và hết hạn khi nào; mỗi món ăn tốn bao nhiêu và lãi/lỗ thế nào; thất thoát nằm ở đâu*. Đây là phần đầu tư còn thiếu nhỏ nhất để thu hồi giá trị của phần mềm đã xây dựng, với chi phí thấp và không gián đoạn hoạt động hiện tại.

Kính đề nghị Ban Lãnh đạo phê duyệt kế hoạch trên và chỉ định các đầu mối để dự án khởi động trong tuần tới.

| Người đề xuất | Ý kiến Ban Lãnh đạo |
| :--- | :--- |
| (ký, ghi rõ họ tên) | ☐ Đồng ý  ☐ Không đồng ý (ghi lý do) |
