# Roadmap đưa KitchenOS vào hoạt động thật — BẢN NHÁP 2

Soạn bởi phiên CLI, đã nhận phản biện từ phiên điều phối (ý kiến của phiên đó, KHÔNG phải quyết định của anh Sinh). Nguồn: `docs/LEDGER.md` (T-0138 đến T-0155), `docs/CHO_ANH.md`, `docs/TIEP_TUC.md`, `docs/DE_XUAT_CAI_TO.md` (hội đồng 5 chuyên gia), `docs/KE_HOACH_PIN.md`, code thật.
Quy ước: KHÔNG ghi ngày, chỉ ghi thứ tự và phụ thuộc. ✔ = đã kiểm bằng lệnh (ghi trong LEDGER). ◇ = ý kiến chuyên gia, chưa tự kiểm. CHƯA XÁC MINH = chưa ai kiểm. Mọi "mặc định" là đề xuất, chờ anh chốt.

## BẢN 1 TRANG
**Mục tiêu:** bếp suất ăn bệnh lý (Bạch Mai Ninh Bình) chạy khép kín trên KitchenOS thay sổ giấy: thực đơn tuần → xuất/nhập kho (FEFO) → giao suất đến khoa. POS, lương, công nợ NCC tự động để sau pilot.

**5 bước tới pilot (theo thứ tự):**
1. **P0 bảo mật:** backup → áp 050000 → 060000 → 070000 (mỗi lần một file) → deploy bản vá `/overview` → sửa PIN (CỔNG CỨNG).
2. **P5 tối thiểu + xoá dữ liệu thử:** lịch backup chạy được + một lần khôi phục thành công; xoá dữ liệu thử (theo quy trình mục 2-P1a).
3. **P1a dữ liệu gốc thật:** nhập danh mục nguyên liệu, nhà cung cấp, định mức, giá (sau khi xoá dữ liệu thử).
4. **P3:** gộp menu mới + trang chủ theo vai, anh xem trên iPhone, deploy.
5. **P4 pilot giai đoạn 1:** đào tạo từng vai, tài khoản thật từng người, chạy song song sổ giấy.

**Việc anh phải tự làm:** backup production; deploy Vercel (bản vá `/overview`, rồi menu mới); gõ `áp prod <số>` từng file; duyệt danh sách bảng xoá dữ liệu thử; cung cấp danh sách người dùng thật; xem trên iPhone thật; chọn kênh báo lỗi.

**Quyết định đợt 1 (cần trước pilot):** điểm pilot · phương án PIN và ai đặt lại PIN · xoá dữ liệu thử (phạm vi) · nâng gói Supabase · ba số ngưỡng của P4 · kênh báo lỗi · thiết bị bếp/kho/khoa · danh sách người dùng. (Chi tiết mục 3.)

## 1. Mục tiêu "đưa vào hoạt động"
**Định nghĩa đề xuất:** một điểm bếp chạy một quy trình khép kín trên KitchenOS, thay sổ giấy tương ứng, liên tục nhiều ngày mà không phải quay lại sổ giấy (ngưỡng do anh chọn, mục 3).

- **Điểm pilot (mặc định, chờ anh chốt): bếp suất ăn bệnh lý Bạch Mai Ninh Bình.** Lý do: luồng "Thực đơn tuần Bệnh lý + gọi đồ" đã lên production và deploy (LEDGER T-0138; ghi nhớ dự án); POS chưa chạy thật (CHO_ANH, mục 7 báo cáo tự chạy).
- **Vai pilot:** bếp trưởng (CHEF), thủ kho (WAREHOUSE), QA, giao hàng (COURIER), quản lý (MANAGER), kế toán (FINANCE) chỉ xem; ADMIN = anh Sinh.
- **Pilot giai đoạn 1 (đề xuất):** thực đơn tuần và phiếu gọi nguyên liệu → xuất kho FEFO → nhập hàng có số lô → giao suất đến khoa (PIN). Sổ kiểm thực/lưu mẫu giữ giấy cho đến P2.
- **Vì sao pilot chạy được khi chưa có khoá kỳ, duyệt PO, đóng ca:** giai đoạn 1 không đụng tiền thu, không chốt sổ kế toán, không có thu ngân; các việc đó thuộc P1b (sau pilot).
- **Chưa đưa vào pilot:** POS siêu thị/căng tin, lương, công nợ nhà cung cấp tự động.
- CHƯA XÁC MINH: số suất/ngày, số người dùng thật, thiết bị và mạng ở bếp/kho/khoa (mục 3, đợt 1).

## 2. Các giai đoạn
**Thứ tự mới:** P0 → (P5 tối thiểu ∥ P1a dữ liệu gốc) → P3 → P4 pilot giai đoạn 1 → P2 truy xuất lô → P1b luồng tiền → P6.
**Lý do đưa P3 lên trước P2:** menu mới đã xong và đã test (T-0143, `qa:fast` 5/5, 87/87 trang mở được); P2 cần migration mới và nghiệm thu QA lâu; người dùng cần giao diện dễ dùng ngay từ pilot. Phụ thuộc cứng: PIN (P0) và backup + khôi phục (P5 tối thiểu) phải xong TRƯỚC pilot.

### P0 — Bảo mật nền (trước mọi thứ)
Mỗi lần áp production: một file, có `áp prod <số>` của anh, truy vấn kiểm sau, ghi LEDGER. Cột cuối là dấu hiệu để dừng và hoàn tác.
| Việc | Tiêu chí xong | Ai | Phụ thuộc | Dấu hiệu phải hoàn tác → file hoàn tác |
|---|---|---|---|---|
| Backup production ngày áp | Có tệp mới trong `C:\HNM_Backups` đúng ngày, mở được | Anh Sinh | — | n/a |
| Áp `20261216050000` (doanh thu) | Kho/thu ngân không đọc toàn bộ `sales_transactions`; ADMIN/kế toán/quản lý vẫn đọc | Em (khi anh gõ `áp prod`) | Backup | ADMIN/kế toán/quản lý mất số doanh thu ở trang chủ hoặc `/overview` lỗi; thu ngân không thấy ca của mình → `docs/rollback/20261216050000_restrict_sales_revenue_read.undo.sql` |
| Áp `20261216060000` | RPC `get_dashboard_stats` bị chặn với kho; ADMIN gọi được | Em | 050000 xong | ADMIN/quản lý gọi RPC báo lỗi quyền → `docs/rollback/20261216060000_restrict_get_dashboard_stats.undo.sql` |
| Áp `20261216070000` | Kho đọc `supplier_debts` = 0 dòng; `base_salary` 403; admin/kế toán/quản lý vẫn đọc | Em | 060000 xong | Kế toán/quản lý mất màn `/debt` hoặc `/payroll`; MealDistributionHub lỗi tải nhân viên → `docs/rollback/20261216070000_restrict_payroll_staff_supplier_read.undo.sql` |
| Deploy bản vá `/overview` (T-0145) | Kho vào `/overview` thấy "Truy cập bị từ chối" trên bản chính | Anh Sinh (em không deploy) | Quyết cách đưa commit `6ba0a74a` sang `ci-qa-gate-verify` | ADMIN/quản lý không vào được trang tổng quan → deploy lại bản trước trên Vercel |
| **PIN bếp/giao hàng — CỔNG CỨNG** (`docs/KE_HOACH_PIN.md`) | **Không pilot khi `hnm_kitchen_staff_accounts` còn đọc/ghi được bởi mọi tài khoản đăng nhập.** Client không còn `select` `password_hash`; sai 5 lần bị khoá; Playwright thử 2 màn | Em soạn; anh duyệt phương án rồi `áp prod` | Anh duyệt kế hoạch; kiểm `pgcrypto` (CHƯA XÁC MINH) | Bếp/giao hàng không vào ca được → undo của migration PIN (soạn cùng migration, giữ `password_hash` cũ) |
| Quyền theo đường dẫn | Test khớp `allowedRoles` menu với bọc quyền route chạy trong `qa:fast` | Em | — | n/a (chỉ code) |
| Rà phần còn lại | `pg_policies` production không còn `USING (true)` trên bảng tiền/nhân sự/giá (đếm bằng `node scripts/dbread.mjs`); `hnm_suppliers`, `hnm_contracts` quyết định | Em rà; anh quyết | 070000 áp | n/a |
| CORS/kiosk | Anh đã quyết giữ `*` (T-0052); chống dò PIN kiosk CHƯA XÁC MINH | Em kiểm | — | n/a |
**Cổng ra P0:** `npm run qa:fast` 5/5 XANH; ba migration có dòng "đã apply + truy vấn kiểm" trong LEDGER; PIN xong; kiểm bằng `dbread` không còn bảng nhân sự/tiền đọc được bởi vai không liên quan.

### P5 — Backup và khôi phục (tối thiểu BẮT BUỘC trước pilot)
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| Backup tự động | Một lịch backup chạy được thật (production gói Free, KHÔNG có backup tự động — theo `/kiem-migration`): nâng gói hoặc lịch chạy `scripts/backup-prod.ps1` | Anh quyết (chi phí); em dựng lịch | Quyết định nâng gói |
| Thử khôi phục | Một lần khôi phục THÀNH CÔNG một bản backup vào Supabase local, số dòng các bảng chính khớp | Em | Có backup |
| Giám sát (sau pilot) | Cảnh báo lỗi RPC/đăng nhập; CHƯA XÁC MINH công cụ | Em | — |
**Cổng ra:** lịch backup + một lần khôi phục thành công. Không pilot nếu thiếu.

### P1a — Dữ liệu gốc thật (trước pilot)
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| **Xoá dữ liệu thử (bước riêng, XOÁ TRƯỚC khi nhập dữ liệu thật)** | Thứ tự bắt buộc: (1) backup → (2) chạy script xoá trên Supabase local từ bản backup đó → (3) anh duyệt danh sách bảng sẽ xoá → (4) áp production. Cảnh báo: xoá nhầm SAU khi đã nhập dữ liệu gốc thật là mất dữ liệu thật, nên làm bước này trước bước nhập | Anh quyết phạm vi + duyệt; em soạn script | P5 có khôi phục; anh chốt phạm vi (ghi nhớ dự án 2026-12-15: phạm vi xoá chưa chốt) |
| Nhập dữ liệu gốc | Danh mục nguyên liệu, nhà cung cấp, định mức, giá đã nhập; số mã thiếu = 0 (hiện còn 12 mã chưa có theo CHO_ANH mục 3 báo cáo tự chạy) | Anh Sinh + kho + bếp trưởng nhập; em hỗ trợ import | Xoá dữ liệu thử xong |
| Idempotency RPC pilot | Mỗi RPC ghi kho/nhập kho/xuất kho dùng ở pilot có test gọi trùng, kể cả đồng thời | Em | CHƯA XÁC MINH từng hàm |

### P3 — Menu mới + trang chủ theo vai lên bản chính
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| Gộp `menu-reform-preview` | Đã có: menu 10 nhóm, trang chủ theo vai, `qa:fast` 5/5, 87/87 trang (T-0143). Còn: anh xem trên iPhone thật | Em; anh duyệt gộp | P0 xong (khỏi mở lộ); anh xem iPhone |
| Thanh tiêu đề điện thoại có tên mọi trang | Test lấy tên từ `menuConfig` | Em | — |
| Deploy Vercel | Anh deploy từ máy nhà; xem đúng trang theo từng vai | Anh Sinh | Gộp xong |
**Cổng ra:** 5 vai mở trang chủ trên điện thoại, mọi nút tới đúng trang; anh xác nhận bằng mắt.

### P4 — Pilot giai đoạn 1 và đào tạo
| Việc | Tiêu chí xong | Ai | Phụ thuộc |
|---|---|---|---|
| Tài khoản thật | **Mỗi người một tài khoản riêng, không dùng chung.** Danh sách người dùng (tên, vai, thiết bị) do anh cung cấp | Anh cung cấp danh sách; em tạo/kiểm quyền | P0, P3 |
| Đào tạo | **Mỗi vai một người phụ trách đào tạo + một tờ hướng dẫn 1 trang** (từ `docs/HUONG_DAN_SU_DUNG.md`, chỉnh theo bản thật). Mỗi vai tự làm trọn quy trình mẫu không cần nhắc | Anh chọn người phụ trách; em soạn tờ 1 trang | P3 |
| Chạy song song | Ghi KitchenOS và sổ giấy cùng lúc; so lệch tồn kho hằng ngày | Bếp, kho | Đào tạo, dữ liệu gốc |
| Kênh báo lỗi | Một nơi duy nhất. **Mặc định đề xuất: nhóm Zalo công ty** (anh chốt) | Anh chốt; em đọc và xử lý | — |
**Cổng ra P4 (anh Sinh chốt 16/12 "ok 1 2 3"):** ba chỉ số đo được: (1) số ngày liên tục không quay lại sổ giấy = **7**; (2) chênh lệch tồn kho sổ/hệ thống mỗi ngày (%) = **≤ 2% (nguyên liệu chính)**; (3) số lỗi chặn việc chưa xử lý quá 24 giờ = 0.

### P2 — An toàn thực phẩm (sau pilot giai đoạn 1)
Nhập kho bắt buộc số lô NCC + nhiệt độ nhận (◇ `IngredientReceiptManager.jsx:170`); sự cố ATTP gắn lô/mẻ; truy xuất xuôi lô → suất → giường/khoa; thu hồi; đưa `/qa-traceability` lại menu; thay sổ giấy còn thiếu (`DE_XUAT_CAI_TO.md` B.6). Ai: em soạn, QA nghiệm thu; cần migration mới, anh duyệt. **Cổng ra:** diễn tập thu hồi một lô thử (ngưỡng thời gian anh đặt).

### P1b — Luồng tiền (sau pilot; pilot giai đoạn 1 không cần)
Khoá kỳ kế toán (trigger, chỉ ADMIN mở lại + lý do); duyệt đơn mua (người duyệt ≠ người tạo ở DB, bỏ `.delete()` trực tiếp, ◇ `PurchaseOrderManager.jsx:191,374`); đối chiếu PO–nhập kho–hoá đơn (xác minh tên bảng PO trước); đóng ca thu ngân qua RPC (chỉ khi POS chạy thật). Mỗi việc: `/dac-ta` → code → `/review-ca-vang` → `/kiem-migration` → `áp prod`.

### P6 — Mở rộng
POS căng tin/siêu thị (cần danh sách kho trừ, PR #6/#8), lương/KPI, công nợ NCC tự động, phải thu bệnh viện, nhật ký kiểm toán bất biến, tách `ClinicalMealsManager`, xoá mã chết (sau khi anh duyệt).

## 3. Quyết định nghiệp vụ, gom hai đợt
### Đợt 1 — cần trước pilot
| # | Quyết định | Mặc định đề xuất / cách chọn |
|---|---|---|
| 1 | Điểm pilot và quy trình giai đoạn 1 | Bếp bệnh lý; thực đơn tuần → xuất kho → nhập kho → giao suất (ĐÃ DUYỆT 16/12) |
| 2 | Phương án PIN (đầy đủ hay nhẹ) | Đầy đủ (`KE_HOACH_PIN.md`) |
| 3 | Ai đặt lại PIN | Chỉ ADMIN/MANAGER |
| 4 | Xoá dữ liệu thử: phạm vi | Backup trước; xoá bảng giao dịch, giữ danh mục — anh duyệt danh sách bảng cụ thể |
| 5 | Nâng gói Supabase (backup tự động) | Có; chi phí do anh |
| 6 | Ba ngưỡng P4 | ĐÃ DUYỆT 16/12: 7 ngày; ≤ 2%/ngày nguyên liệu chính; lỗi chặn quá 24 giờ = 0 |
| 7 | Kênh báo lỗi | Nhóm Zalo công ty |
| 8 | Thiết bị bếp/kho/khoa dùng máy gì, có mạng không | CHƯA XÁC MINH — anh xác nhận |
| 9 | Danh sách người dùng thật (tên, vai, thiết bị) và người phụ trách đào tạo mỗi vai | Anh cung cấp |
Giữ mặc định, không hỏi lại: kho thấy Đơn mua hàng/Máy gợi ý (CHO_ANH mục 1); kho 0 doanh thu ở tab Đồng bộ (mục 2); kho đọc hợp đồng NCC (mục 3).
### Đợt 2 — sau pilot
Ai duyệt đơn mua và ngưỡng cần chủ tịch · ai mở lại kỳ kế toán (mặc định: ADMIN + lý do) · ngưỡng lệch tiền ca · ai duyệt lương · danh sách kho bị POS trừ, PR #6/#8 (CHO_ANH việc 8–9) · giá "Móng giò heo kinh tế" và 12 mã nguyên liệu còn thiếu (mặc định: để trống đến khi nhập hàng thật).

## 4. Rủi ro lớn nhất và cách giảm
1. **Pilot khi PIN còn hở hoặc chưa có backup/khôi phục.** Giảm: hai cổng cứng ở P0 và P5; không pilot nếu thiếu.
2. **Lộ tiền/lương/giá mua cho mọi tài khoản đăng nhập** (✔ T-0146, T-0152). Giảm: P0 trước mọi thứ; kiểm bằng `dbread`.
3. **Áp migration production không có staging.** Giảm: thử local từng vai + test PGlite + `/kiem-migration`; áp từng file; có file hoàn tác và dấu hiệu hoàn tác (mục P0).
4. **Xoá dữ liệu thử nhầm sau khi đã nhập dữ liệu thật.** Giảm: xoá TRƯỚC khi nhập; thử script trên local từ backup; anh duyệt danh sách bảng.
5. **Đăng nhập PIN gãy khi khoá bảng.** Giảm: giữ `password_hash` cũ đến khi mọi tài khoản vào lại; áp ngoài giờ giao hàng; Playwright hai màn.
6. **Người dùng quay lại sổ giấy** (87 mục, thuật ngữ Anh; ◇). Giảm: P3 + người phụ trách đào tạo + tờ 1 trang + một kênh báo lỗi.
7. **Dữ liệu gốc sai/thiếu** làm xuất kho/giá vốn sai. Giảm: P1a trước pilot; đối chiếu hằng ngày khi chạy song song.
8. **Thiết bị/mạng ở khoa không phù hợp** (CHƯA XÁC MINH). Giảm: anh xác nhận ở đợt 1; thử thật một máy khoa trước pilot; POS đã offline-first, các màn bếp/giao hàng CHƯA XÁC MINH có chịu mất mạng.
9. **Quá tải một người (anh Sinh).** Giảm: gom quyết định thành hai đợt; em tự làm mọi việc làm lại được trên nhánh làm việc.
10. **Chưa xem trên điện thoại thật** (T-0143, T-0149). Giảm: anh mở `http://100.89.34.36:5175/` (Tailscale) trước khi gộp P3.
