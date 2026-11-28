# Đề xuất cải tiến hệ thống HNM KitchenOS

## 1. Quan điểm tổng quát

HNM KitchenOS là hệ thống ERP quản trị hoạt động bếp ăn bệnh viện và nhà hàng. Do liên quan trực tiếp đến kho, sản xuất, dinh dưỡng, tài chính và nhân sự, ưu tiên phải là:

1. Đúng quy trình nghiệp vụ.
2. Truy vết được toàn bộ giao dịch.
3. Kiểm soát sai lệch và có thể hoàn tác.
4. Tạo lợi ích đo lường được cho người vận hành.
5. Tái cấu trúc công nghệ chỉ khi phát sinh rủi ro hoặc chi phí bảo trì.

Không nên triển khai đồng thời nhiều thay đổi kiến trúc mà chưa đánh giá quy trình thực tế và tác động kinh doanh.

## 2. Nguyên nhân cần điều chỉnh hướng đề xuất kỹ thuật ban đầu

- Các nhu cầu hiện tại chưa được xác nhận bằng dữ liệu vận hành.
- ERP cần ưu tiên tính ổn định, truy vết và khả năng phục hồi hơn tính hiện đại của công nghệ.
- Việc chuyển toàn bộ mã sang TypeScript hoặc tái cấu trúc frontend có thể gây chi phí lớn nhưng chưa chắc giải quyết vấn đề cốt lõi.
- RPC, RLS, audit log và offline là giải pháp kỹ thuật; vẫn cần xác định rõ vấn đề nghiệp vụ trước khi áp dụng.
- Cần có đầu bếp, nhân viên kho, kế toán, điều dưỡng và quản lý tham gia thiết kế.
- Mỗi thay đổi phải có KPI và tiêu chí nghiệm thu rõ ràng.

## 3. Quy trình thực tế cần khảo sát

Cần vẽ lại quy trình vận hành thực tế theo từng vai trò:

`Đơn mua hàng -> Nhận hàng -> Kiểm tra -> Nhập kho -> Phân lô -> Xuất bếp -> Chế biến -> Phân phối -> Bán hàng -> Hạch toán`

Nghiên cứu cần phân biệt:

- Quy trình chuẩn.
- Quy trình ngoại lệ.
- Quy trình chỉ hiện diện trên giấy.
- Quy trình từng bộ phận đang tự xử lý ngoài hệ thống.
- Điểm dữ liệu bị nhập lại nhiều lần.

## 4. Nghiệp vụ chuyên ngành

### Kho và nguyên liệu

- Chuẩn hóa mã vật tư, mã lô và mã nhà cung cấp.
- Xác định đơn vị mua hàng, đơn vị nhập kho, đơn vị tồn kho và đơn vị định mức.
- Kiểm tra quy tắc FEFO bằng dữ liệu thật.
- Chuẩn hóa quy trình nhập, trả hàng, điều chỉnh, kiểm kê và hao hụt.
- Theo dõi chênh lệch tồn kho theo nguyên nhân thay vì chỉ ghi tổng số sai lệch.

### Sản xuất và định mức

- Tách công thức tiêu chuẩn, hao hụt thực tế và công thức thực tế.
- Theo dõi thành phẩm, sản phẩm phụ và quy đổi từ nguyên liệu sang suất ăn.
- So sánh định mức với thực tế theo ca hoặc theo mẻ sản xuất.
- Xác định sai lệch đến từ công thức, thiết bị đo lường hay thao tác.

### POS và phân phối

- Ưu tiên tốc độ và khả năng khôi phục giao dịch.
- Không cho phép tạo đơn trùng hoặc mất đơn.
- Mỗi giao dịch cần mã phiếu duy nhất và có thể kiểm tra/hủy sai lệnh.
- Chỉ triển khai offline khi mất mạng đã được đo là rủi ro vận hành thực tế.

### Tài chính và kế toán

- Ưu tiên đối soát dữ liệu tài chính trước khi mở rộng dashboard.
- Mỗi bút toán phải truy xuất được về phiếu nhập, xuất, bán hàng hoặc điều chỉnh nguồn.
- Quy định rõ thời điểm ghi nhận doanh thu, chi phí, hàng tồn kho và giá vốn.
- Thiết lập quy trình đóng kỳ để khóa dữ liệu sau ngày khóa sổ.
- Không tự động hạch toán nếu quy tắc kế toán chưa được xác nhận.

### Nhân sự và lương

- Chuẩn hóa nhân viên, hợp đồng, ca làm, phụ cấp và dữ liệu chấm công.
- Giảm nhập dữ liệu trùng lặp bằng một nguồn chấm công duy nhất.
- Vòng đời bảng lương: dự tính -> kiểm tra -> duyệt -> khóa -> thanh toán.
- Chạy lương song song với bảng lương hiện tại trong nhiều kỳ trước khi chuyển hoàn toàn.

### Dinh dưỡng và bệnh nhân

- Quy định rõ dữ liệu bắt buộc cho yêu cầu dinh dưỡng hoặc ăn kiêng.
- Kiểm tra trước khi tạo và phát suất ăn.
- Truy vết người tạo, người duyệt và người phân phối.
- Cho phép hoàn tác thay đổi sai nhưng không cho phép làm mất lịch sử quyết định.

### QA, HACCP và tài liệu

- Tập trung vào điểm kiểm tra bắt buộc liên quan an toàn thực phẩm.
- Không biến điểm kiểm tra thành nhập liệu thủ công gây tốn thời gian.
- Tài liệu cần gắn với SOP, lịch hiệu lực, người duyệt và quy trình sử dụng.
- Audit log nên ưu tiên các thay đổi ảnh hưởng an toàn, chất lượng và tài chính.

## 5. Công nghệ và dữ liệu

- Supabase/PostgreSQL phù hợp với mô hình hiện tại nhưng cần migration SQL có kiểm soát.
- Không thay đổi schema trực tiếp trên dashboard mà không lưu migration vào repository.
- Dùng RPC cho các giao dịch kho hoặc tài chính cần tính nguyên tử.
- Không bắt buộc mọi nghiệp vụ chuyển xuống database.
- TypeScript nên được mở rộng theo module rủi ro cao thay vì ép chuyển toàn bộ ứng dụng cùng lúc.
- RLS cần được kiểm tra cả frontend, backend và database.
- Audit log quan trọng hơn việc tối ưu cấu trúc thư mục trong giai đoạn đầu.
- Offline, service worker hoặc IndexedDB chỉ triển khai khi bài toán mất mạng đã được xác nhận.

## 6. Kiểm thử nghiệp vụ

Ưu tiên kiểm thử theo kịch bản thực tế:

- Nhập phiếu nhiều lô và nhiều hạn dùng.
- Xuất kho theo FEFO.
- Hủy phiếu đã duyệt.
- Kiểm kê thừa, thiếu và điều chỉnh sai lệch.
- Tạo giá vốn từ phiếu nhập.
- Duyệt PO rồi thay đổi số lượng hoặc đơn giá.
- Thao tác trùng hai lần.
- Thay đổi dữ liệu sau khi kỳ kế toán được khóa.
- Tính lương theo nhiều ca, phụ cấp và giờ làm thêm.

## 7. Tổ chức vận hành

- Bổ nhiệm Product Owner hiểu nghiệp vụ.
- Mỗi module có một người phụ trách nghiệp vụ thực tế.
- Thay đổi quy trình trước, phần mềm sau.
- Đào tạo theo vai trò.
- Chuyển đổi theo giai đoạn và song song đối chiếu dữ liệu cũ.
- Thử nghiệm quy mô nhỏ một bộ phận trước khi triển khai toàn hệ thống.

## 8. KPI đề xuất

- Sai lệch tồn kho.
- Tỷ lệ hao hụt theo nguyên nhân.
- Chênh lệch giá vốn.
- Thời gian tạo và duyệt PO.
- Thời gian nhập kho sau khi nhận hàng.
- Đơn mua hàng bị trễ.
- Đơn POS bị trùng hoặc mất.
- Sai lệch lương.
- Số lần phải nhập lại dữ liệu.
- Thời gian nhân viên hoàn thành từng quy trình.
- Số giao dịch sai không thể truy vết hoặc hoàn tác.

## 9. Lộ trình đề xuất

1. Khảo sát quy trình thực tế tại bếp, kho, bếp dinh dưỡng, POS và kế toán.
2. Chuẩn hóa mã dữ liệu, phiếu giao dịch và vòng đời trạng thái.
3. Đo sai lệch tồn kho, hao hụt, giá vốn, lương và thời gian xử lý.
4. Hoàn thiện luồng `PO -> Nhận hàng -> Nhập kho FEFO -> Xuất bếp -> Định mức -> Giá vốn`.
5. Thử nghiệm tại một bộ phận hoặc một cơ sở.
6. Đối chiếu kết quả với quy trình hiện tại trong một hoặc nhiều chu kỳ.
7. Bổ sung audit, kiểm tra sai số, phân quyền và rollback.
8. Mở rộng POS, tài chính, nhân sự và các nhóm nghiệp vụ khác.
9. Chỉ triển khai offline khi dữ liệu thực tế chứng minh đây là nhu cầu thường xuyên.

## 10. Nguyên tắc quyết định

Mỗi thay đổi phải trả lời được:

- Sai số hiện tại là bao nhiêu?
- Nếu dữ liệu bị sai, ai chịu trách nhiệm?
- Việc này có gây thiệt hại tài chính hoặc an toàn không?
- Giao dịch có thể truy vết và hoàn tác không?
- Nhân viên mất bao lâu để làm công việc này?
- Một thay đổi có làm hỏng dữ liệu hoặc phiếu cũ không?
- KPI sau 30 đến 90 ngày là gì?

Kết luận: bắt đầu bằng quy trình nghiệp vụ, khả năng truy vết và đo sai lệch thực tế; công nghệ cần hỗ trợ kiểm soát rủi ro, không phải trở thành mục tiêu tái cấu trúc đơn độc.
