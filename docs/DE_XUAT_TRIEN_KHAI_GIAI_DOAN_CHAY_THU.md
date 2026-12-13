# ĐỀ XUẤT CHO PHÉP CHẠY THỬ HỆ THỐNG HNM KITCHENOS

**Kính gửi:** Ban Lãnh đạo Công ty Cổ phần Thương mại Hoàng Nhật Minh
**Ngày:** 11/12/2026

---

## Tóm tắt 30 giây

Phần mềm đã xây dựng xong và đang chạy thật, nhưng **dữ liệu kho đang trống**: 398 mặt hàng tồn ghi bằng 0, 25 món đang mở bán chưa có định mức nguyên liệu được duyệt. Thanh toán tại quầy tiếp tục do eShop đảm nhiệm như hiện tại; phần mềm này bổ sung phía bếp, kho và đối chiếu — không thay thế eShop.

Hệ quả: bán hàng không trừ kho, không biết thất thoát bao nhiêu, không tính được lãi/lỗ từng món, không cảnh báo được thực phẩm sắp hết hạn.

Phần lập trình còn thiếu gần như không còn. Cái cần bây giờ là **dữ liệu thật + người duyệt**. Việc này không làm gián đoạn bán hàng trên eShop hiện tại: dữ liệu được chuẩn bị song song với vận hành, chỉ kích hoạt trừ kho khi đã có số thật và đã đối chiếu được.

**Đề nghị Ban Lãnh đạo duyệt 3 việc trong tuần này** (mục 4). Chưa cần duyệt ngân sách lớn, chưa cần thay đổi toàn bộ vận hành.

---

## 1. Vấn đề đang xảy ra mỗi ngày (và chi phí của nó)

**1.1. Bán hàng không trừ nguyên liệu — thất thoát không đo được.**
Hoạt động bán hàng tại quầy hiện do eShop đảm nhiệm và vận hành ổn định; phần mềm này không thay thế eShop ở khâu thanh toán. Tuy nhiên, ở phía kho và bếp, nguyên liệu không tự động giảm theo món đã bán nên thất thoát không đo được. Cuối ngày, cuối tháng muốn biết nguyên liệu đi đâu phải đếm tay và đối chiếu thủ công. Nếu mỗi ngày lệch 2% nguyên liệu mà không ai biết, đó là khoản thất thoát âm thầm — nhân lên theo tháng sẽ thành con số đáng kể so với lợi nhuận của một quầy ăn.

**1.2. Không có định mức món ăn — không biết món nào lãi, món nào lỗ.**
25 món đang mở bán chưa có định mức nguyên liệu được duyệt. Không có định mức thì không tính được giá vốn từng suất, không biết giá bán hiện tại đang lãi hay đang lỗ, mỗi lần tăng giá nguyên liệu là điều chỉnh giá bán một cách mò mẫm.

**1.3. Không quản được hạn sử dụng — rủi ro an toàn thực phẩm.**
Hệ thống chưa có tồn theo lô nên không cảnh báo được nguyên liệu sắp hết hạn theo thứ tự nhập trước–xuất trước. Trong môi trường bệnh viện, đây là rủi ro kép: vừa lãng phí vì dùng sót hàng cũ, vừa có nguy cơ sự cố an toàn thực phẩm ảnh hưởng uy tín với bệnh viện.

**1.4. Lao động thủ công lặp lại.**
Kho, bếp và kế toán đang phải đếm, cộng, đối chiếu bằng tay những việc hệ thống có thể làm tự động ngay khi có dữ liệu nền. Phần mềm chỉ phát huy giá trị khi dữ liệu được nhập vào.

## 2. Tin tốt: phần còn lại không phải viết thêm phần mềm

Qua kiểm tra trực tiếp hệ thống ngày 11/12/2026:

- Phần mềm đã có đủ phân hệ bếp và suất bệnh nhân, kho–thu mua, báo cáo, an toàn thực phẩm, nhân sự; phân hệ bán hàng tại quầy **không thay thế eShop** đang vận hành, chỉ đóng vai trò ghi nhận để đối chiếu kho khi được kích hoạt.
- Hệ thống đã vượt qua cổng kiểm tra tự động 5 lớp (mã nguồn, lỗi lập trình, kiểm thử nghiệp vụ kho/tiền, đóng gói triển khai): **đạt 5/5**; đang chạy tại địa chỉ https://hnm-kitchenos-mbis-pham-tuan-sinh.vercel.app.
- Chức năng quản lý kho theo định mức đã được lập trình và kiểm thử đạt ở môi trường giả lập. Chức năng này **chưa kích hoạt trên hệ thống thật chỉ vì** chưa có tồn kho và chưa có định mức để nó hoạt động — không phải vì chưa làm. Việc kích hoạt không đụng tới luồng thanh toán trên eShop.
- Giao diện vừa được sắp xếp lại (menu gọn, màu sắc đồng nhất, luồng nhân sự–lương rõ ràng) để nhân viên thao tác nhanh, ít phải đào tạo lại.

Nói cách khác: **Công ty đã đầu tư phần lớn chi phí xây dựng. Phần còn lại là đưa dữ liệu thật vào để thu hồi giá trị của khoản đầu tư đó.**

## 3. Đề xuất: chuẩn bị dữ liệu thật song song vận hành, không dừng bán

**Nguyên tắc:** không dừng, không thay thế luồng bán hàng đang chạy trên eShop; không yêu cầu bất kỳ bộ phận nào tạm ngừng công việc để triển khai phần mềm. Dữ liệu được lấy ngay trong quá trình vận hành hằng ngày (đếm tồn cuối ca, chốt định mức theo món đang bán thật), nhập vào hệ thống ngoài giờ cao điểm, và chỉ khi số liệu đã đối chiếu khớp mới xem xét kích hoạt trừ kho tự động ở phạm vi hẹp.

### Phạm vi đợt đầu (hẹp, có đo lường)

- Nhóm món bếp đang phục vụ hằng ngày cho bệnh viện (suất ăn và món bán kèm qua bếp), **không** gồm thanh toán tại quầy trên eShop.
- Nguyên liệu phục vụ nhóm món trên, tại 3 kho hiện hữu (Hầm B1, Kho SOP, Kho chia suất).

### Các bước (thực hiện song song với vận hành, không cần dừng bán)

| Bước | Việc | Ai làm | Thời gian thực tế | Kết quả đo được |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Đếm tồn cuối ca và nhập tồn thật theo lô/hạn dùng cho nhóm nguyên liệu đợt đầu — lấy từ chính hoạt động nhập–xuất đang diễn ra, không cần buổi dừng chuyên biệt | Kho (thủ kho + 1 nhân viên) | Rải trong các ca hằng ngày, ước tính 3–5 buổi ngắn mỗi buổi 30–60 phút | Tồn đầu kỳ có số thật, đối chiếu được với sổ/phiếu hiện tại |
| 2 | Bếp trưởng chốt định mức cho từng món đang bán thật; lãnh đạo/kế toán duyệt | Bếp + Kế toán | 2–3 buổi làm việc ngắn, xen kẽ ca | Danh mục định mức đã duyệt; cơ sở tính giá vốn |
| 3 | Đối chiếu thử trên dữ liệu đã nhập (chưa kích hoạt tự động): lấy 3–5 ngày bán/làm suất gần nhất, tính lại lượng nguyên liệu phải dùng theo định mức và so với xuất kho thực tế | Kỹ thuật + Kho + Kế toán | 2–3 buổi đối chiếu | Tỉ lệ khớp; danh sách điểm lệch và nguyên nhân |
| 4 | Báo cáo Ban Lãnh đạo: tỉ lệ khớp, thời gian chốt sổ tiết kiệm được nếu tự động hoá, việc còn cần hoàn thiện | Kỹ thuật | 1 buổi báo cáo | **Quyết định mở rộng phạm vi** dựa trên số liệu thật |

**Tiêu chí quyết định mở rộng (đề xuất):** nếu đối chiếu thử đạt tỉ lệ khớp trên 95% và thời gian chốt sổ của kho/kế toán giảm so với cách làm tay hiện tại, mới xem xét kích hoạt tự động ở phạm vi rộng hơn. Nếu chưa đạt, giữ nguyên cách vận hành hiện tại và tiếp tục hoàn thiện dữ liệu — không có việc phải dừng bán hay thay đổi luồng eShop ở bất kỳ bước nào.

**An toàn xuyên suốt:** suất ăn bệnh nhân không bao giờ bị phần mềm chặn vì lý do giấy tờ; quyền xem/sửa dữ liệu lương giữ nguyên như hiện tại; mọi thay đổi kho đều có vết ghi nhận ai làm, lúc nào.

**Vì sao dữ liệu thật là điểm quyết định:** phần mềm chỉ đúng khi đầu vào đúng. Tồn kho thật cho biết nguyên liệu còn bao nhiêu, ở lô nào, hết hạn khi nào; định mức thật biến mỗi món ăn thành một con số gram nguyên liệu có thể kiểm chứng. Thiếu hai dữ liệu này, mọi báo cáo trên hệ thống đều là suy diễn. Ngược lại, chỉ cần đợt đầu có số thật của một nhóm món, phần đối chiếu thử ở Bước 3 sẽ cho Ban Lãnh đạo một thước đo cụ thể — thay vì phải tin vào mô tả tính năng — để quyết định có nên đi tiếp hay không, với chi phí và công sức rất nhỏ.

## 4. Ba quyết định đề nghị Ban Lãnh đạo phê duyệt trong tuần này

1. **Chỉ định 3 đầu mối:** 1 thủ kho (phụ trách nhập tồn), 1 bếp trưởng (phụ trách định mức), 1 người duyệt định mức thay Ban Lãnh đạo/kế toán trưởng. Đây là yếu tố quyết định tiến độ, không phải kỹ thuật.
2. **Cho phép kho và bếp dành các khoảng trống tự nhiên trong ca** (cuối ca, thời điểm bếp vắng) để đếm và nhập tồn đợt đầu — mỗi lần 30–60 phút, rải trong tuần, không cần dừng bán hay dừng bếp. (Phần phối hợp này không tốn thêm nhân sự thuê ngoài; chỉ cần lãnh đạo xác nhận đây là việc ưu tiên trong tuần.)
3. **Phê duyệt chi phí tối thiểu cho sao lưu dữ liệu:** hiện các bản sao lưu dự phòng trong dự án đều rỗng; cần bật sao lưu tự động của nhà cung cấp đám mây và lưu một bản ngoài máy làm việc trước khi kích hoạt trừ kho. Chi phí ở mức gói cơ bản, không phải đầu tư hạ tầng mới.

Ngoài 3 việc trên, giai đoạn thí điểm không cần thêm ngân sách phần mềm.

## 5. Nếu hoãn lại

- Mỗi tháng hoãn là thêm một tháng bán hàng không đo được thất thoát và không tính được giá vốn.
- Dữ liệu xây dựng từ trước (danh mục 398 nguyên liệu, danh sách món) giữ nguyên giá trị, nhưng càng để lâu càng phải đối chiếu lại với thực tế thay đổi.
- Rủi ro an toàn thực phẩm do không quản được hạn dùng vẫn hiện diện trong vận hành hằng ngày bằng cách thủ công.

Ngược lại, chi phí của đợt chuẩn bị này rất thấp: chỉ là vài buổi ngắn của kho và bếp xen trong ca làm việc, không ảnh hưởng bán hàng trên eShop, không cần dừng bất kỳ hoạt động nào. Nếu đối chiếu thử chưa đạt, kết quả vẫn có giá trị — đó là bản đồ điểm lệch giữa sổ và thực tế để công ty quyết định bước tiếp theo có cơ sở.

## 6. Cam kết của bộ phận kỹ thuật

- Báo cáo tiến độ ngắn theo tuần: đã nhập bao nhiêu phần trăm tồn, đã duyệt bao nhiêu định mức, kết quả đối chiếu mỗi ngày.
- Không tự ý mở thêm quyền truy cập, không tự ý thay đổi cách tính lương/tiền trong giai đoạn này.
- Mọi số liệu trong báo cáo kết quả chạy thử đều đo trực tiếp từ hệ thống và đối chiếu được với sổ kho thực tế.

---

### Phụ lục — Bằng chứng hiện trạng (để đối chiếu khi cần)

- Tổng nguyên liệu trong danh mục: 398 mặt hàng; số mặt hàng có tồn > 0: **0**; tổng tồn theo lô trong hệ thống: **0**.
- Món đang mở bán (ACTIVE): 25 món; món đã có định mức được phê duyệt: **0**.
- Giao dịch bán qua hệ thống 90 ngày gần nhất: 7 giao dịch — cho thấy quầy hiện vẫn bán chủ yếu bằng cách ngoài hệ thống, hệ thống chưa ghi nhận được doanh thu/kho đầy đủ.
- Kiểm tra tự động phần mềm: đạt **5/5 lớp** ngày 11/12/2026 (kiểm tra này chứng minh phần mềm biên dịch và đóng gói đúng, không thay cho việc kiểm chứng dữ liệu vận hành ở mục trên).
- Hai file sao lưu sẵn có trong dự án: dung lượng **0 byte** (rỗng) — cần tạo bản sao lưu thật trước khi triển khai.

*Trân trọng đề nghị Ban Lãnh đạo xem xét và cho ý kiến quyết định.*
