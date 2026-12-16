# Roadmap đưa KitchenOS vào hoạt động thật — BẢN NHÁP 1

Soạn bởi phiên CLI theo yêu cầu anh Sinh (qua phiên điều phối). Nguồn: `docs/LEDGER.md` (T-0138 đến T-0154), `docs/CHO_ANH.md`, `docs/TIEP_TUC.md`, `docs/DE_XUAT_CAI_TO.md` (hội đồng 5 chuyên gia), `docs/KE_HOACH_PIN.md`, code thật.
Quy ước: KHÔNG ghi ngày; chỉ ghi thứ tự và phụ thuộc. ✔ = đã kiểm bằng lệnh có ghi trong LEDGER. ◇ = ý kiến chuyên gia, chưa tự kiểm. CHƯA XÁC MINH = chưa ai kiểm.
Bản nháp để phiên điều phối phản biện; mọi "mặc định" bên dưới là đề xuất, KHÔNG phải quyết định của anh Sinh.

## 1. Mục tiêu "đưa vào hoạt động"
**Định nghĩa đề xuất:** một điểm bếp chạy một quy trình khép kín trên KitchenOS, thay sổ giấy tương ứng, mỗi ngày trong một khoảng thời gian liên tục mà không phải quay lại sổ giấy.

- **Điểm pilot (mặc định đề xuất): bếp suất ăn bệnh lý tại Bạch Mai Ninh Bình.** Lý do: luồng "Thực đơn tuần Bệnh lý + gọi đồ" đã lên production và deploy (ghi nhớ dự án; LEDGER T-0138), còn POS chưa chạy thật (CHO_ANH mục 7: "POS chưa chạy thật"). Quyết định cuối là của anh Sinh/chủ tịch.
- **Vai tham gia pilot (đề xuất):** bếp trưởng (CHEF), thủ kho (WAREHOUSE), QA, giao hàng (COURIER), quản lý (MANAGER), kế toán (FINANCE) chỉ xem; ADMIN = anh Sinh.
- **Quy trình thay sổ giấy trước (đề xuất, theo thứ tự):**
  1. Thực đơn tuần và phiếu gọi nguyên liệu → xuất kho theo FEFO.
  2. Nhập hàng có số lô (kho).
  3. Giao suất đến khoa (giao hàng, đã có PIN).
  4. Sổ kiểm thực 3 bước, lưu mẫu, nhiệt độ (QA).
- **Chưa đưa vào pilot (đề xuất):** POS siêu thị/căng tin, lương, công nợ nhà cung cấp tự động. Lý do: POS chưa live; lương và công nợ cần P0/P1 xong.
- CHƯA XÁC MINH: số suất/ngày, số người dùng thật, danh sách kho trừ (CHO_ANH việc 8: quyết định chờ anh).

## 2. Các giai đoạn (theo thứ tự, mỗi giai đoạn chỉ bắt đầu khi phụ thuộc xong)

### P0 — Bảo mật nền (chặn lộ dữ liệu) — làm trước mọi thứ
| Việc | Tiêu chí xong (đo được) | Ai | Phụ thuộc |
|---|---|---|---|
| Backup production ngày áp | Có thư mục/tệp backup mới trong `C:\HNM_Backups` đúng ngày áp, mở được | Anh Sinh | — |
| Áp `20261216050000` (doanh thu) | Truy vấn kiểm sau: kho/thu ngân không đọc `sales_transactions` toàn bộ; ghi LEDGER | Em (khi anh gõ `áp prod`) | Backup |
| Áp `20261216060000` (`get_dashboard_stats`) | Gọi RPC bằng tài khoản kho bị chặn; ghi LEDGER | Em (khi anh gõ `áp prod`) | 050000 xong |
| Áp `20261216070000` (lương, nhân sự, công nợ/giá mua NCC) | Tài khoản kho đọc `supplier_debts` = 0 dòng; `base_salary` trả 403 | Em (khi anh gõ `áp prod`) | 060000 xong |
| Deploy bản vá giao diện chặn `/overview` (T-0145) | Tài khoản kho vào `/overview` thấy "Truy cập bị từ chối" trên bản chính | Anh Sinh (em không deploy) | Quyết cách đưa commit `6ba0a74a` sang `ci-qa-gate-verify` |
| Sửa PIN bếp/giao hàng (`docs/KE_HOACH_PIN.md`) | Client không còn `select` `password_hash`; sai 5 lần bị khoá; thử Playwright 2 màn | Em soạn; anh duyệt phương án và `áp prod` | Anh duyệt kế hoạch; kiểm `pgcrypto` |
| Quyền theo đường dẫn | Test khớp `allowedRoles` menu và bọc quyền route chạy trong `qa:fast` | Em | Menu mới đã gộp (P3) hoặc làm riêng trước |
| Rà phần còn lại | `pg_policies` production không còn `USING (true)` trên bảng tiền/nhân sự/giá (danh sách bảng tự đếm bằng `node scripts/dbread.mjs`); `hnm_suppliers`, `hnm_contracts` quyết định | Em rà; anh quyết | 070000 áp |
| CORS/kiosk | CHƯA XÁC MINH: anh đã quyết giữ `*` ở T-0052; kiosk chống dò PIN chưa kiểm | Em kiểm; anh quyết | — |
**Cổng ra P0:** `npm run qa:fast` 5/5 XANH; 3 migration có dòng "đã apply + truy vấn kiểm" trong LEDGER; không còn bảng nhân sự/tiền đọc được bởi vai không liên quan (kiểm bằng `dbread`).

### P1 — Dữ liệu gốc và luồng tiền
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| Dữ liệu gốc thật | Danh mục nguyên liệu, nhà cung cấp, định mức, giá: file Excel đã nhập, số mã thiếu = 0 (hiện còn 12 mã chưa có theo CHO_ANH việc 3) | Anh Sinh + kho + bếp trưởng nhập; em hỗ trợ import | P0 |
| Chốt "dữ liệu production là dữ liệu thử" | Quyết định xoá dữ liệu thử trước khi chạy thật; phạm vi xoá chưa chốt (ghi nhớ dự án 2026-12-15) | Anh Sinh quyết; em soạn script xoá + backup trước | Quyết định |
| Khoá kỳ kế toán | Trigger chặn sửa/xoá chứng từ kỳ đã đóng; chỉ ADMIN mở lại kèm lý do; test PGlite | Em soạn (`/dac-ta` trước); anh duyệt | P0; anh chốt "ai mở lại kỳ" |
| Duyệt đơn mua | Người duyệt ≠ người tạo ở DB; bỏ `.delete()` trực tiếp (◇ `PurchaseOrderManager.jsx:191,374`) | Em; anh chốt ai duyệt | P0; anh chốt ngưỡng/ai duyệt |
| Đối chiếu PO – nhập kho – hoá đơn | `/import` gắn `po_id`; "đặt 100, nhận 90" hiện được (◇) | Em | Xác minh tên bảng PO (◇ `purchase_orders` hay `hnm_purchase_orders`) |
| Đóng ca thu ngân | Đóng qua RPC; lệch quá ngưỡng chờ kế toán duyệt | Em; anh chốt ngưỡng | **Chỉ cần khi POS thật sự chạy** (sau pilot) |
| Idempotency RPC còn lại | Mỗi RPC ghi kho/PO/nhập kho/QA có test gọi trùng, kể cả đồng thời | Em | CHƯA XÁC MINH từng hàm |
**Cổng ra P1:** một kỳ thử khoá/mở lại có nhật ký; PO tạo-duyệt bởi hai người khác nhau chạy được; số mã nguyên liệu thiếu = 0.

### P2 — An toàn thực phẩm (truy xuất, thu hồi)
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| Nhập kho bắt buộc số lô NCC, nhiệt độ nhận | Không lưu được phiếu nhập thiếu số lô (◇ `IngredientReceiptManager.jsx:170`) | Em | P1 dữ liệu gốc |
| Sự cố ATTP gắn lô/mẻ | Sự cố chọn được lô; cột liên kết có test | Em; QA nghiệm thu | Migration mới, anh duyệt |
| Truy xuất xuôi lô → suất → giường/khoa; thu hồi | Từ một lô, ra được danh sách khoa/giường đã nhận; đưa `/qa-traceability` lại menu | Em; QA nghiệm thu | Sự cố gắn lô |
| Thay sổ giấy còn thiếu | Ưu tiên: sức khoẻ nhân viên, hiệu chuẩn nhiệt kế; danh sách đầy đủ ở `DE_XUAT_CAI_TO.md` B.6 | Em; QA | Anh chọn thứ tự |
**Cổng ra P2:** diễn tập thu hồi một lô thử, ra danh sách trong thời gian anh đặt (ngưỡng CHƯA CHỐT).

### P3 — Menu mới + trang chủ theo vai lên bản chính
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| Gộp nhánh `menu-reform-preview` | Đã có: menu 10 nhóm, trang chủ theo vai, `qa:fast` 5/5, 87/87 trang mở được (T-0143). Còn: anh xem trên iPhone thật | Em; anh duyệt gộp | Anh xem iPhone; cách đưa commit sang nhánh deploy |
| Thanh tiêu đề điện thoại có tên mọi trang | Test lấy tên từ `menuConfig` | Em | — |
| Nút "nhớ quầy theo thiết bị", "báo lỗi máy" | CHƯA làm (T-0143) | Em | Pilot có POS thì mới cần |
| Deploy Vercel | Anh deploy từ máy nhà; xem đúng trang theo từng vai | Anh Sinh | P0 xong để khỏi mở lộ |
**Cổng ra P3:** 5 vai (bếp trưởng, thủ kho, thu ngân, kế toán, quản lý) mở trang chủ trên điện thoại, mọi nút tới đúng trang; anh Sinh xác nhận bằng mắt.

### P4 — Pilot, đào tạo, hướng dẫn
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| Hướng dẫn 5 vai | `docs/HUONG_DAN_SU_DUNG.md` đã có bản nháp; chỉnh theo bản thật sau P3 | Em soạn; vai thật đọc thử | P3 |
| Đào tạo tại bếp | Mỗi vai pilot tự làm trọn một quy trình mẫu không cần nhắc | Anh Sinh + bếp trưởng + thủ kho + QA | P0–P3 |
| Chạy song song | Ghi KitchenOS và sổ giấy cùng lúc trong một khoảng; so lệch tồn kho hằng ngày | Bếp, kho | Đào tạo |
| Kênh báo lỗi | Một nơi duy nhất ghi lỗi; em đọc và xử lý | Anh Sinh quyết kênh | — |
**Cổng ra P4 (đề xuất, ngưỡng CHƯA CHỐT):** một khoảng liên tục không phải quay về sổ giấy; chênh lệch tồn kho giữa sổ và hệ thống dưới ngưỡng anh đặt; không sự cố mất dữ liệu.

### P5 — Backup tự động, thử khôi phục, giám sát
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| Backup tự động | Production đang gói Free, KHÔNG có backup tự động (theo `/kiem-migration`). Phương án: nâng gói hoặc lịch chạy `scripts/backup-prod.ps1` | Anh quyết (chi phí); em dựng lịch | Quyết định gói |
| Thử khôi phục | Khôi phục một bản backup vào Supabase local, đối chiếu số dòng bảng chính | Em | Backup có sẵn |
| Giám sát | Cảnh báo khi lỗi RPC/đăng nhập tăng; cách xem log (Vercel/Supabase) | Em soạn; CHƯA XÁC MINH công cụ | — |
**Nên làm trước P4** (chạy thật mà chưa có backup tự động là rủi ro lớn nhất). Đề xuất tách P5 ra khỏi thứ tự: làm song song với P2.

### P6 — Mở rộng
POS căng tin/siêu thị (cần chốt danh sách kho trừ, PR #6/#8 ở CHO_ANH việc 8–9), lương/KPI, công nợ nhà cung cấp tự động, phải thu bệnh viện (tuổi nợ), nhật ký kiểm toán bất biến, tách `ClinicalMealsManager` (4226 dòng) cho điện thoại, xoá mã chết sau khi anh duyệt. Mỗi mục là một vòng riêng: `/dac-ta` → code → `/review-ca-vang` → `/kiem-migration`.

## 3. Quyết định nghiệp vụ cần anh Sinh / chủ tịch chốt (kèm mặc định đề xuất)
| # | Quyết định | Mặc định đề xuất | Nằm ở |
|---|---|---|---|
| 1 | Điểm pilot và quy trình thay sổ giấy trước | Bếp bệnh lý; thực đơn tuần → xuất kho → nhập kho → giao suất → kiểm thực | Mục 1 |
| 2 | Quy trình đặt lại mật khẩu PIN | Chỉ ADMIN/MANAGER đặt lại | `KE_HOACH_PIN.md` mục 7 |
| 3 | Phương án PIN đầy đủ hay nhẹ | Đầy đủ | `KE_HOACH_PIN.md` |
| 4 | Kho có đọc hợp đồng/giá mua NCC | Có (cần đơn giá khi nhập) | `CHO_ANH.md` mục 3 |
| 5 | Kho thấy "Đơn mua hàng", "Máy gợi ý cần mua" | Giữ | `CHO_ANH.md` mục 1 |
| 6 | Kho thấy 0 doanh thu ở tab "Đồng bộ bán hàng ↔ Bếp" | Giữ (thu ngân chỉ phần mình) | `CHO_ANH.md` mục 2 |
| 7 | Ai duyệt đơn mua; ngưỡng cần chủ tịch | CHƯA CÓ mặc định an toàn: anh nêu | `DE_XUAT_CAI_TO.md` mục 7 |
| 8 | Ai mở lại kỳ kế toán đã khoá | Chỉ ADMIN, bắt ghi lý do | `DE_XUAT_CAI_TO.md` mục 7 |
| 9 | Ngưỡng lệch tiền ca được tự đóng | CHƯA CÓ mặc định: anh nêu số | `DE_XUAT_CAI_TO.md` mục 7 |
| 10 | Ai được duyệt lương | CHƯA CÓ mặc định: anh nêu | `DE_XUAT_CAI_TO.md` mục 7 |
| 11 | Xoá dữ liệu thử trước khi chạy thật; phạm vi xoá | Backup trước; xoá bảng giao dịch, giữ danh mục | Ghi nhớ dự án 2026-12-15 |
| 12 | Danh sách kho bị POS trừ; PR #6 và #8 | Làm sau pilot | `CHO_ANH.md` việc 8–9 |
| 13 | Nâng gói Supabase để có backup tự động | Có (chi phí do anh quyết) | P5 |
| 14 | Giá "Móng giò heo kinh tế" và 12 mã nguyên liệu còn thiếu | Để trống đến khi nhập hàng thật | `CHO_ANH.md` mục 2–3 (báo cáo tự chạy) |

## 4. Rủi ro lớn nhất và cách giảm
1. **Chạy thật khi chưa có backup tự động** (production gói Free). Giảm: P5 làm song song P2; bắt buộc có backup ngày áp mỗi migration; thử khôi phục một lần.
2. **Lộ tiền/lương/giá mua** cho mọi tài khoản đăng nhập (✔ T-0146, T-0152). Giảm: P0 trước mọi thứ; cổng ra P0 kiểm bằng `dbread`.
3. **Áp migration trên production không có staging** (Supabase chỉ một dự án). Giảm: mỗi file thử local từng vai + test PGlite + `/kiem-migration`; áp từng file, truy vấn kiểm; có file hoàn tác.
4. **Đăng nhập PIN bếp/giao hàng gãy khi khoá bảng.** Giảm: giữ `password_hash` cũ đến khi mọi tài khoản đã vào lại; áp ngoài giờ giao hàng; thử Playwright hai màn.
5. **Người dùng quay lại sổ giấy** vì giao diện khó (87 mục, thuật ngữ Anh; ◇ chuyên gia). Giảm: P3 + đào tạo tại chỗ + một kênh báo lỗi.
6. **Dữ liệu gốc sai/thiếu** (định mức, giá) làm xuất kho/giá vốn sai. Giảm: P1 nhập dữ liệu thật trước pilot; đối chiếu hằng ngày trong chạy song song.
7. **Một người làm cả chuỗi mua–duyệt–nhận–trả** (◇). Giảm: P1 tách nhiệm vụ ở DB.
8. **Quá tải một người (anh Sinh) làm cả quyết định, deploy, áp prod.** Giảm: gom quyết định vào bảng mục 3, mỗi lần chỉ hỏi một lô; em tự làm mọi việc làm lại được trên nhánh làm việc.
9. **Chưa xem trên điện thoại thật** (T-0143, T-0149): lỗi cắt phải/phóng to chưa chứng minh. Giảm: anh mở `http://100.89.34.36:5175/` (Tailscale) trước khi gộp P3.

## 5. Thứ tự gợi ý (không có ngày)
P0 → (P1 dữ liệu gốc ∥ P5 backup) → P1 luồng tiền → P2 → P3 deploy → P4 pilot → P6.
Phản biện mời phiên điều phối: (a) có nên đưa P3 lên trước P2 để người dùng quen giao diện sớm; (b) pilot có nên là bếp bệnh lý hay nên chờ POS; (c) ngưỡng "xong" của P4.
