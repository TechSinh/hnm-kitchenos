# Đề xuất cải tổ HNM KitchenOS (16/12/2026)

Nguồn: hội đồng 5 chuyên gia (ERP suất ăn; an toàn thực phẩm và truy xuất; kế toán và kiểm soát nội bộ; trải nghiệm điện thoại; kiến trúc và bảo mật). Mỗi vai đọc code thật, KHÔNG chạy trên Supabase production.

**Cách đọc nhãn:** ✔ = em đã tự kiểm bằng lệnh trong phiên này. ◇ = chuyên gia nói, em chưa tự kiểm. CHƯA XÁC MINH = chưa ai kiểm được (thường cần truy vấn cơ sở dữ liệu thật).

## 1. Phản biện gay gắt: lỗ hổng theo mức nặng

### A. Tiền và kiểm soát nội bộ (nặng nhất)
1. **Không có khóa kỳ kế toán thật.** ✔ Không file nào trong `src/` đọc hay ghi `accounting_periods` hoặc `accounting_locks` (lệnh `grep -rlE` trong `src`: 0 kết quả). Chỉ thấy hai bảng này trong phần phân quyền của migration. CHƯA XÁC MINH có trigger chặn sửa chứng từ kỳ đã đóng hay không. Hậu quả nếu không: sửa số liệu tháng cũ không ai biết.
2. **Một người đặt, duyệt, nhận hàng được.** ◇ `PurchaseOrderManager.jsx:191` duyệt bằng `.update` trực tiếp, `:374` xóa cứng PO, không thấy kiểm "người duyệt khác người tạo".
3. **Đóng ca thu ngân tự chấm.** ◇ `CanteenShift.jsx:138-152` tính tiền phải có ngay trên trình duyệt, thu ngân tự nhập tiền thực và tự đóng ca kể cả lệch; trừ kho cuối ca (`:156`) lỗi thì chỉ báo, ca vẫn đóng.
4. **Công nợ nhà cung cấp không đối chiếu ba bên** (PO, phiếu nhập, hóa đơn). ◇ `useDebtData.js:20` đọc `supplier_payables`; hàm trả tiền chỉ kiểm vai trò và số tiền > 0. ✔ Màn công nợ đọc bảng `purchase_orders`, còn màn PO ghi bảng `hnm_purchase_orders` (hai tên khác nhau, lệnh `grep` trong `src/features/debt` và `src/features/inventory`). CHƯA XÁC MINH dữ liệu có chạy từ màn PO sang màn công nợ hay không: cần truy vấn production.
5. **Lương: sửa/xóa thang lương trực tiếp, không dấu vết.** ◇ `PayrollManager.tsx:115,130`; thang lương cho mọi tài khoản đăng nhập xem (policy đọc `USING (true)`, migration `20261130000001:114`).
6. **Phải thu bệnh viện (tuổi nợ) không có màn riêng.** ◇ Chỉ có `/hospital-invoices`.

### B. An toàn thực phẩm và truy xuất
1. **Không có chức năng thu hồi.** ◇ Chuyên gia không thấy màn hay bảng thu hồi. ✔ Lệnh `grep -rliE "recall|thu hồi" src` ra vài file nhưng em chưa đọc nên chưa khẳng định.
2. **Sự cố ATTP không gắn lô hay mẻ nào.** ◇ Bảng `hnm_food_safety_incidents` (migration `20261109023000`) chỉ có loại, nơi, mô tả, giờ.
3. **Truy xuất dừng ở mẻ, không tới giường bệnh/khoa.** ◇ `trace_batch_origin` (`supabase/schema_dump.sql:13479`) dừng ở y lệnh. Màn `/qa-traceability` đã bị gỡ khỏi menu (`menuConfig.ts:274`).
4. **Nhập kho cho phép bỏ trống số lô nhà cung cấp.** ◇ `IngredientReceiptManager.jsx:170`; lô tự sinh không tra ngược được nhà cung cấp.
5. **CCP, lưu mẫu, nhiệt độ tủ không nối với lô nguyên liệu.** ◇
6. **Sổ giấy chưa có màn thay:** sức khỏe nhân viên, vệ sinh dụng cụ, côn trùng, hiệu chuẩn nhiệt kế, kiểm tra nước, chất thải, hồ sơ nhà cung cấp. ◇ (kết luận từ việc không thấy trong menu QA).

### C. Luồng ERP bị đứt và trang trùng
1. **PO đứt khỏi nhập kho:** ◇ `/import` không có `po_id`, nên không có "đặt 100, nhận 90".
2. **Trừ kho POS có hai cơ chế:** ◇ căng tin trừ theo công thức cuối ca (`fn_backflush_shift_inventory`), siêu thị trừ thẳng tồn (`fn_checkout_mart_pos`).
3. **Sản xuất và xuất kho tách rời:** ◇ chưa rõ có trừ hai lần không. CHƯA XÁC MINH.
4. **8 trang báo cáo chồng nhau;** `/food-cost`, `/food-cost-forecast`, `/kitchen-cost-report` đọc chung dữ liệu nhưng ba nơi. ◇
5. **Mã chết gây nhầm:** ◇ `src/features/debt/DebtReconciliation.jsx` trùng tên bản ở `inventory/`, `App.tsx` chỉ dùng bản `inventory` (dòng 68). Theo CLAUDE.md em chỉ báo, không xóa.

### D. Quyền và kiến trúc
1. **Ba lớp quyền (menu, route, cơ sở dữ liệu) không khớp.** ◇ `menuConfig.ts:89` ghi thẳng "chỉ ẩn menu, route vẫn cho phép": vai bị ẩn menu vẫn gõ tay URL vào được. `roles.ts` dùng MANAGER/FINANCE/COURIER, còn migration `20261109005000:14` chỉ liệt kê ADMIN/CHEF/CASHIER/WAREHOUSE/QA/VIEWER (có thể đã được vá bởi migration sau, CHƯA XÁC MINH).
2. **Policy `USING (true)` còn trong repo** ◇ (`20261107001800_core_schema.sql:200,202,210`). CHƯA XÁC MINH production còn bao nhiêu bảng: cần truy vấn `pg_policies` (hỏi anh trước khi chạy).
3. **Route `/kiosk` công khai** chỉ bảo vệ bằng PIN. ◇ CHƯA XÁC MINH chống dò PIN.
4. **RPC ghi idempotent:** chỉ POS đã xác minh; RPC kho, PO, nhập kho, QA CHƯA XÁC MINH từng hàm.

### E. Dùng trên điện thoại
1. Trang chủ không phân vai (`App.tsx:172` luôn là `ExecutiveDashboard`). ◇
2. Menu 8 nhóm × 3 cấp × 87 mục, mọi nhóm đóng sẵn (`Sidebar.tsx:370`): xuất kho phải bấm 3 lần. ◇ Mỗi vai thấy từ khoảng 12 (thu ngân) đến gần 87 mục (admin) (chuyên gia đếm tay, có thể lệch 1-2).
3. Thuật ngữ khó ngay trên menu: FEFO, WIP, Yield, BOM, Auto-PO, CCP, CSAT, SLA, AIDET, RCA, Stocktake, Kiosk. ◇
4. Nút ghim bị ẩn trên điện thoại (`Sidebar.tsx:148`), thanh tiêu đề ẩn trên điện thoại (`MainLayout.tsx:123`) và chỉ có tên cho 8 đường dẫn (`Topbar.tsx:7-16`). ◇
5. Chữ rất nhỏ (`text-xs`/`text-[9-11px]`) và bảng ngang rộng ở `ClinicalMealsManager` (4226 dòng). ◇ CHƯA XÁC MINH hình thật trên điện thoại.

## 2. Đề xuất, xếp theo ưu tiên

### LÀM NGAY (không đụng database, hoàn tác được; làm trên bản xem thử local)
1. **Menu theo quy trình hằng ngày và theo vai** (sơ đồ ở mục 3). Chỉ đổi `menuConfig.ts`, không xóa route, mọi đường dẫn cũ giữ nguyên (xem mục 4).
2. **Đổi tên thuật ngữ** sang lời thường (bảng ở mục 5).
3. **Trang chủ theo vai:** 5 nút một chạm cho mỗi vai (mục 6), mở sẵn nhóm của vai đó, bật nút ghim trên điện thoại.
4. **Thanh tiêu đề có tên cho mọi trang** (lấy từ `menuConfig`, không ghi tay 8 đường dẫn).
5. **Test khớp menu và route:** thêm test so `allowedRoles` ở menu với bọc quyền ở `App.tsx`.

### THÁNG NÀY (có migration, cần anh duyệt từng cái, `/dac-ta` trước)
1. **Khóa kỳ kế toán thật:** trigger chặn sửa/xóa chứng từ của kỳ đã đóng; chỉ ADMIN mở lại, bắt ghi lý do.
2. **Tách nhiệm vụ trong cơ sở dữ liệu:** người duyệt khác người tạo PO; người nhận hàng khác người đặt; bỏ `.delete()`/`.update()` trực tiếp, đổi sang RPC có ghi nhật ký. *(Quyết định nghiệp vụ: ai được duyệt gì là việc của anh.)*
3. **Đóng ca qua RPC phía máy chủ:** tính tiền theo thu ngân/quầy; lệch quá ngưỡng thì chờ kế toán duyệt. *(Ngưỡng là quyết định của anh.)*
4. **Nhập kho bắt buộc số lô nhà cung cấp, nhiệt độ nhận hàng, gắn PO** (đối chiếu ba bên).
5. **Sự cố ATTP gắn lô/mẻ + thu hồi:** thêm cột liên kết và bảng thu hồi; truy xuôi từ lô tới danh sách suất, giường, khoa. Đưa `/qa-traceability` trở lại menu.
6. **Xác minh trước khi sửa:** tên bảng PO (`purchase_orders` hay `hnm_purchase_orders`), trừ kho hai lần, `pg_policies` thật, trigger khóa kỳ có sẵn hay không.

### SAU
1. Màn thay các sổ giấy ATTP còn thiếu (ưu tiên: sức khỏe nhân viên, hiệu chuẩn nhiệt kế).
2. Trang phải thu / tuổi nợ bệnh viện.
3. Nhật ký kiểm toán chung, bất biến, cho mọi bảng tiền.
4. Sinh route từ `menuConfig` để hết lệch hai nguồn; tách `ClinicalMealsManager` thành màn nhỏ dùng được trên điện thoại.
5. Xóa mã chết (`debt/DebtReconciliation.jsx`, các route mồ côi) sau khi anh duyệt.

## 3. Sơ đồ menu mới: theo quy trình hằng ngày

Nguyên tắc: tối đa 2 cấp; trang chủ riêng cho từng vai; mỗi nhóm trả lời một câu hỏi của người làm việc. Cột "Trang cũ" là đường dẫn hiện có; **không đường dẫn nào bị xóa**, chỉ đổi chỗ hoặc gộp.

| Nhóm mới | Mục mới (tên lời thường) | Trang cũ gộp vào |
|---|---|---|
| **0. Hôm nay** | Việc của tôi (trang chủ theo vai), Duyệt yêu cầu, Tất cả chức năng | `/`, `/command-center`, `/approvals`; `/dashboard-chairman` chỉ cho lãnh đạo |
| **1. Mua hàng** | Đơn mua hàng, Máy gợi ý cần mua, Nhà cung cấp (kèm đánh giá), Giá & hợp đồng | `/po`, `/po-auto`, `/suppliers` + `/supplier-rating`, `/pricing` + `/contracts` |
| **2. Nhận hàng & Kho** | Nhập hàng, Xuất kho, Chuyển kho, Tồn kho (có bộ lọc kho, gồm kho siêu thị), Kiểm kho, Hàng sắp hết hạn, Thẻ kho | `/import`, `/export`, `/transfer`, `/inventory` + `/warehouse`, `/stocktake`, `/expiry`, `/stock-ledger` |
| **3. Bếp & Món** | Món hôm nay & dự trù, Công thức món, Công thức đồ uống, Nấu ăn hôm nay, Bán thành phẩm, Tỷ lệ nấu ra được, Sơ chế, Hao hụt, Điều hành bếp B1 | `/menu-manager`, `/dishes-bom`, `/drinks`, `/kitchen-production`, `/kitchen-wip`, `/yield-rate`, `/food-preparation`, `/waste`, `/b1-routing`; `/menu-plan` vào tab của Món hôm nay |
| **4. Suất ăn bệnh nhân** | Y lệnh suất ăn, Bệnh nhân, Chế độ ăn, Điều chỉnh suất, Giao suất theo khung giờ, Phân phối | `/clinical-meals`, `/patients`, `/diets`, `/meal-adjustment`, `/ward-delivery`, `/meal-distribution` |
| **5. Bán hàng** | Quầy bán (một mục, chọn quầy; nhớ quầy theo thiết bị), Mở/Chốt ca & đối soát, Sản phẩm bán, Đồng bộ bán hàng ↔ bếp | 7 quầy POS gộp thành lựa chọn trong một mục; `/canteen-shift`, `/products`, `/pos-sync-hub` |
| **6. An toàn thực phẩm** | Kiểm thực 3 bước, Lưu mẫu, Điểm kiểm soát an toàn, Sự cố & thu hồi, Truy xuất lô, Kiểm tra & kỷ luật, Khách khen/chê | `/qa-three-step`, `/qa-haccp-samples`, `/qa-ccp`, `/qa-incidents`, `/traceability`, `/qa-inspection`, `/qa-survey` + `/qa-csat`; `/qa-leftover-meals`, `/storage-monitor` ở đây |
| **7. Tiền** | Công nợ nhà cung cấp, Hóa đơn bệnh viện, Doanh thu & giá vốn (một trang, 3 tab), Chốt sổ kỳ | `/debt`, `/hospital-invoices`, `/revenue-report` + `/management-reports`, `/food-cost` + `/food-cost-forecast` + `/kitchen-cost-report`, `/finance` |
| **8. Nhân sự & Lương** | Hồ sơ, Lịch & phân ca, Chấm công & tăng ca, Đào tạo & kỹ năng, Đánh giá, Bảng lương, Thưởng | nhóm nhân sự hiện có, giữ nguyên đường dẫn |
| **9. Hệ thống** (chỉ ADMIN) | Khoa phòng, Tài liệu & công văn, Nhập/đồng bộ nhân sự (một mục), Thiết bị bán hàng, Cài đặt, Nhật ký hoạt động | `/departments`, `/documents`, `/correspondences`, `/staff/import` + `/staff/sync`, `/pos-device-registry`, `/settings`, `/audit-logs` |

Kết quả: từ 87 mục lá xuống khoảng 55 mục; vai hẹp (thu ngân, thủ kho) chỉ thấy 1-2 nhóm đúng việc mình.

## 4. Cách đổi menu an toàn (theo chuyên gia kiến trúc)
- Chỉ đổi `src/config/menuConfig.ts`; **không xóa route**; mọi đường dẫn cũ đưa vào `REDIRECT_MAP` (`App.tsx:7`), giữ tham số `?tab=`, thử cả khi chưa đăng nhập.
- Cập nhật `src/config/menuConfig.test.ts` (đang khẳng định "đúng 8 nhóm", "7 quầy POS", `/command-center` thuộc mục "Điều hành") và e2e `tests/e2e/full-ui-regression.spec.js` (gọi `/qa-traceability`); rà `station-mobile-bigtest.spec.ts`, `chup-anh-nghiem-thu.spec.js`.
- Mục đã ghim trong `Sidebar.tsx` (`PINNED_STORAGE_KEY`) có thể trỏ đường dẫn cũ: phải chuyển đổi hoặc để redirect bắt.
- Ba trang trùng tên giữ route cũ, chỉ ẩn khỏi menu cho tới khi anh duyệt xóa hẳn.
- **Việc này chỉ là giao diện, nhưng "ẩn menu" không phải là phân quyền** (xem mục D.1): quyền thật phải ở route và cơ sở dữ liệu.

## 5. Bảng đổi tên thuật ngữ

| Hiện tại | Đề xuất |
|---|---|
| FEFO / Cảnh báo hết hạn | Hàng sắp hết hạn, xuất trước |
| WIP | Bán thành phẩm |
| Yield | Tỷ lệ nấu ra được |
| BOM / Định mức | Công thức món |
| Auto-PO | Máy gợi ý cần mua |
| CCP | Điểm kiểm soát an toàn |
| CSAT | Khách khen/chê |
| Stocktake | Kiểm kho |
| Kiosk | Màn hình nhanh |
| B2B | Hóa đơn bệnh viện |

## 6. Trang chủ theo vai (5 việc một chạm)
- **Bếp trưởng:** Món hôm nay; Xin xuất nguyên liệu; Báo hao hụt; Ghi nhiệt độ/lưu mẫu; Suất ăn bệnh lý.
- **Thủ kho:** Nhập hàng; Xuất kho; Hàng sắp hết hạn; Kiểm kho; Cần mua gì.
- **Thu ngân:** Quầy của tôi; Mở ca; Chốt ca; Đối soát tiền; Báo lỗi máy.
- **Kế toán:** Công nợ nhà cung cấp; Doanh thu hôm nay; Hóa đơn bệnh viện; Phiếu chờ duyệt; Bảng lương.
- **Quản lý:** Chờ duyệt; Doanh thu & giá vốn hôm nay; Cảnh báo (hết hạn, sự cố); Suất ăn hôm nay; Hao hụt.

## 7. Điều chưa kiểm và rủi ro
- Không ai mở giao diện thật trên điện thoại; mọi nhận định về cỡ chữ, bảng ngang là đọc code.
- Chưa truy vấn production (`pg_policies`, trigger, thân RPC); các điểm "CHƯA XÁC MINH" ở trên cần anh cho phép chạy truy vấn đọc.
- Số mục mỗi vai do chuyên gia đếm tay.
- Gộp menu không sửa được lỗ hổng quyền hay tiền ở mục A, D: đó là việc migration/RLS riêng, cần anh duyệt.
- Quyết định nghiệp vụ cần anh chốt: ai được duyệt PO/lương, ngưỡng lệch tiền ca, ai mở lại kỳ đã khóa.
