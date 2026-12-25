# Việc cần anh Sinh (chế độ đêm)

> 25/12: anh duyệt T-0204 (ma trận khuyên dùng) và T-0208 (mặc định). Đã thành migration `20261225100000`, `20261225110000` (LEDGER T-0222), đã áp production 25/12 (T-0229). T-0205 anh đã chọn vai (25/12): migration `20261225120000` (LEDGER T-0227), CHƯA áp production.

> T-0233 ĐÃ áp production 25/12 (T-0235); phần "CHƯA áp" và "FINANCE không tạo được đơn" bên dưới đã hết hiệu lực. Ba bảng dòng tiền vẫn còn hở.

## T-0233 (25/12): đơn mua hàng đang cho MỌI tài khoản đăng nhập tạo/sửa/xoá, đã soạn vá, CHƯA áp production
`20261225130000_purchase_order_write_roles.sql` bỏ policy `p_manage_po`. Sau vá: tạo/sửa = ADMIN, MANAGER, KHO, WAREHOUSE, FINANCE; xoá = chỉ ADMIN. FINANCE còn được thêm quyền ghi dòng hàng (hiện thiếu quyền này nên FINANCE tạo đơn sẽ chỉ lưu được phần đầu đơn, theo đọc policy, chưa bấm thử).
CẬP NHẬT cùng ngày: đọc lại production thấy `p_manage_po` và `deny_delete_po` đã bị gỡ (không phải phiên này làm, em chỉ SELECT), nhưng chưa có policy cho FINANCE và version mới nhất vẫn `20261225120000`. Như vậy hiện FINANCE KHÔNG tạo/duyệt được đơn mua. Anh hoặc phiên khác có chạy lệnh trên production không?
Khuyên dùng: gõ `áp prod 20261225130000` (file chạy được dù hai policy đã gỡ).
Còn hở cùng loại, chưa soạn vá: `sales_transaction_items`, `hnm_hospital_invoice_items`, `hnm_purchase_order_items` cho mọi tài khoản đăng nhập ghi/xoá. Để sau pilot quyết: KHO có được tự duyệt đơn không (hiện được).

## T-0231 (25/12): màn Nhập hàng (Bếp) nay bắt buộc số lô
Mặc định, chờ anh xác nhận: ô "Số lô nhà cung cấp" bắt buộc; hàng không có số lô (rau, thịt chợ) thì ghi ngày nhận, vd `NHAN-2512`. Khuyên dùng: giữ, vì truy xuất lô cần dòng này. Muốn cho để trống như cũ thì nhắn em.
Còn lại của mục này trong P2 (nhiệt độ nhận hàng): chưa làm, cần ngưỡng nhiệt từ QA và migration mới.

## T-0212 (18/12): BOM nhập tay trên production chưa từng tạo được (lỗi thật), có bản nháp sửa
Hàm `fn_create_dish_bom` so cột varchar với uuid nên luôn lỗi (xem LEDGER T-0212). Bản nháp sửa: `docs/drafts-migration-hermes/20261218100000_fix_create_dish_bom_type_idempotent.sql` (+ `.undo.sql`), test local ĐẠT. Chưa phải migration, chưa áp production.
Khuyên dùng: duyệt để em chuyển thành migration, chạy `/kiem-migration`, rồi anh gõ `áp prod <timestamp>` (sau 10 file đang chờ, hoặc trước nếu anh cần nhập BOM tay sớm; hàm này độc lập, nhưng timestamp phải lớn hơn file mới nhất khi chuyển).
Việc 2 của tin phiên khác (CORS `ALLOWED_ORIGIN`, sao lưu có mã hoá theo lịch): em không soạn lại vì anh đã quyết bỏ ALLOWED_ORIGIN ở T-0052 (lệnh đặt/quay lui sẵn ở `docs/TRIEN_KHAI_SANG.md:38-40`) và đã có `scripts/backup-prod.ps1` + `scripts/install-backup-schedule.ps1`. Nếu anh vẫn muốn đổi gì ở hai việc này, nói rõ đổi gì.

## T-0204 (17/12): bản nháp siết quyền ĐỌC nhóm bảng tiền, chờ anh duyệt ma trận vai
Bản nháp (CHƯA là migration): `docs/drafts-migration-hermes/20261217190000_restrict_money_read_authenticated.sql` + `.undo.sql`. Test local `node scripts/test-restrict-money-read-local.mjs` ĐẠT (70 phép thử vai x bảng, ĐỎ trước vá, áp 2 lần không lỗi, undo trả đúng). Cả 7 bảng đang 0 dòng trên production.
Ma trận khuyên dùng (V = đọc được, - = không):
| Bảng | ADMIN | MANAGER/CHUTICH | FINANCE/KETOAN/ACCOUNTANT | KHO | BEP/QA/COURIER/CASHIER/VIEWER |
|---|---|---|---|---|---|
| `hnm_hospital_invoices`, `hnm_hospital_payments` | V | V | V | - | - |
| `hnm_bonus_payouts`, `daily_operating_costs` | V | V | V | - | - |
| `hnm_kpi_employee_scores` | V | V | chỉ FINANCE (và HR_MANAGER) | - | - |
| `hnm_contracts`, `hnm_contract_addenda` | V | V | V | V (giữ mặc định CHO_ANH mục 3) | - |
Kèm sửa lỗ GHI: `hnm_hospital_invoices` đang có policy `p_write_hospital_invoices` cho MỌI tài khoản đăng nhập ghi; bản nháp bỏ nó (vai FINANCE... vẫn ghi qua `rbac_hospital_invoices_write`).
KHÔNG đụng: `employees`, `hnm_staffs` (không có cột lương, là danh bạ dùng chung 4 màn chấm công/QA/lịch/đào tạo); `hnm_suppliers`, `hnm_supplier_*`, `hnm_ingredient_prices`, `hnm_food_cost_*` (cần anh quyết riêng: bếp/kho có cần thấy giá NCC không).
Anh quyết: (1) ma trận trên đúng chưa, đặc biệt KPI score của từng người chỉ ADMIN/MANAGER/FINANCE thấy; (2) QA/BEP có cần xem KPI của chính mình không (nếu có thì cần policy "đọc dòng của mình", em soạn thêm). CHƯA XÁC MINH: view/hàm `security invoker` đọc các bảng này (vd `v_kpi_fund_summary`) có bị ảnh hưởng không. Khuyên dùng: duyệt ma trận, em chuyển bản nháp vào `supabase/migrations/` với timestamp mới nhất, `/kiem-migration`, rồi anh gõ `áp prod`.

### Kiểm chỉ đọc 18/12 (`node scripts/dbread.mjs`, thay cho các mục CHƯA XÁC MINH trên)
- View `security invoker` đọc 4 bảng tiền (`hnm_bonus_payouts`, `hnm_hospital_invoices`, `hnm_hospital_payments`, `hnm_kpi_employee_scores`): chỉ có 2 view, `v_kpi_fund_summary` (đọc bonus_payouts, employee_scores, incidents, periods) và `v_kpi_unified_view` (employee_scores, periods, sla_evaluations). Cả hai `security_invoker=true`. SỬA ghi chú trước: view KHÔNG rỗng, vì `hnm_kpi_periods` ai cũng đọc; vai ngoài ma trận vẫn thấy kỳ nhưng `evaluated_count`, `paid_total` về 0 (và `remaining` = cả quỹ) còn cột điểm của `v_kpi_unified_view` là null. Đã thêm 30 phép thử 2 view vào `test-restrict-money-read-local.mjs`, ĐẠT. Chỉ `src/services/kpiBonusService.ts:99` đọc `v_kpi_fund_summary`; không thấy chỗ nào trong `src` đọc `v_kpi_unified_view`. Hàm `security invoker` đọc 7 bảng: chỉ có `get_kpi_payroll_preview` (đọc `hnm_kpi_employee_scores`, dùng ở `KPIPayrollManager.jsx:28`): vai ngoài ADMIN/MANAGER/FINANCE sẽ thấy mọi người `CHUA_DG`, thưởng 0, không báo lỗi. ĐÃ XÁC MINH 18/12 (`src/App.tsx:253`): route `/payroll-kpi` chỉ cho ADMIN, MANAGER, FINANCE nên khớp nhóm đọc điểm KPI, không hiện thưởng 0 cho vai khác. ĐÃ XÁC MINH 18/12 (`dbread`): `get_kpi_payroll_preview` anon KHÔNG execute, authenticated có execute; nó đọc `hnm_employees` (policy `auth_read_hnm_employees` cho mọi tài khoản đăng nhập, nên tên nhân viên vốn đã đọc được) và điểm KPI (bị siết bởi bản nháp T-0204), nên vai khác gọi thẳng chỉ thấy tên + `CHUA_DG` + thưởng 0, không lộ điểm hay thưởng thật sau khi áp T-0204. CHƯA XÁC MINH: chưa gọi thử hàm bằng từng vai; KETOAN đọc được quỹ nhưng không đọc điểm từng người theo ma trận. Chưa tìm hàm/view đọc `hnm_hospital_*`, `daily_operating_costs`, `hnm_contracts` (dò `pg_proc.prosrc` chỉ ra đúng 1 hàm trên).
- Quyền theo cột, role `authenticated`: `staff` và `hnm_staff_profiles` đều RLS bật, `anon` không SELECT cấp bảng. `authenticated` không có SELECT cấp bảng, chỉ SELECT theo cột. `staff`: id, staff_code, full_name, position, status. `hnm_staff_profiles`: id, employee_code, full_name, department, job_title, status, created_at, updated_at, role, user_id, skill_qualification_level, health_cert_expiry. Không thấy cột lương trong danh sách này. Chưa kiểm `service_role` và các bảng nhân sự khác.

## T-0208 (18/12): phác thảo màn "Số suất theo khoa" (anh Sinh: "Phác thảo màn số suất")
Bản nháp migration `docs/drafts-migration-hermes/20261218090000_ward_meal_count_log.sql` (+ `.undo.sql`), CHƯA phải migration, chưa áp production. Màn: `/ward-meal-counts` (menu "Số suất bệnh lý > Số suất theo khoa"). Em dùng giá trị mặc định, chờ anh xác nhận:
1. Giờ chốt = 16:30 ngày hôm trước (khảo sát nói 16:30-17:00). Sai thì sửa hàm `fn_ward_meal_cutoff`.
2. Vai được GHI: ADMIN, MANAGER, CHEF, BEP, QA (vai dinh dưỡng viên là vai nào trong hệ thống? chưa biết). Vai ĐỌC: thêm FINANCE, COURIER. KHO/CASHIER/VIEWER không đọc.
3. Bảng mới thay vì dùng `hnm_meal_adjustments` (0 dòng, không có mã chế độ, không cờ sau chốt, không chống trùng); `/meal-adjustment` giữ nguyên. Khuyên dùng: sau này gộp hoặc bỏ màn cũ khi anh chọn.
4. Số suất ở đây là số khoa BÁO, chưa nối với y lệnh từng bệnh nhân (`hnm_therapeutic_orders`) và chưa tự lệch/so sánh hai nguồn. Chưa làm chuyển số tổng sang bếp (chỉ có bảng tổng theo mã và theo khung giờ).
CẢNH BÁO DEPLOY: màn và mục menu đã nằm trong mã. Nếu anh deploy Vercel TRƯỚC khi áp migration lên production thì mục menu hiện nhưng bấm vào báo lỗi. Khuyên dùng: chỉ deploy sau khi `áp prod` file này, hoặc nói em ẩn mục menu.

## T-0205 (18/12): `hnm_handover_slips` cho mọi tài khoản đăng nhập ghi, CHƯA soạn bản nháp
Chỉ đọc (`dbread`, `pg_policies`): 6 policy, đều `authenticated`; `auth_all_...` và `p_write_handover_slips` cho ALL, `allow_write/update_..._for_kiosk` INSERT/UPDATE `true`, SELECT `true`. Bảng 0 dòng. Có 3 file giao diện ghi/đọc thẳng bảng này (`ClinicalMealsManager.jsx`, `HandoverAndLabelsPro.jsx`, `MobileWardDeliveryView.jsx`), nên siết sai vai sẽ làm hỏng bàn giao. Ai được ghi biên bản là quyết định phân quyền nên em không tự chọn. Khuyên dùng: anh cho biết vai được tạo/sửa biên bản (BEP, COURIER, QA...), em soạn bản nháp + test từng vai. Chưa đọc cách kiosk đăng nhập (vai gì) nên chưa biết kiosk có phụ thuộc policy `true` không.

## T-0203 (18/12): chưa kết luận được đơn vị BOM chai/gói/hộp
`hnm_dish_bom` = 0 dòng, `hnm_bom_versions` = 0 dòng trên production (`dbread`), nên không có dữ liệu thật để biết số lượng BOM đang lưu theo đơn vị nào. Không đoán. Cập nhật 18/12 (T-0207): đơn vị đếm (chai/gói/hộp/quả) cả BOM Excel lẫn BOM nhập tay đều lưu theo đơn vị nguyên liệu và `MenuManager` chia 1, nên khớp; riêng kg đã thống nhất sang gam. Khuyên dùng: anh cho biết món nào dùng nguyên liệu tính chai/gói/hộp để đối chiếu khi có BOM thật.

## T-0200 (17/12 đêm): 148 bảng cho mọi tài khoản đăng nhập đọc, gồm bảng tiền/nhân sự
Chỉ đọc (`dbread`, `pg_policies`). Bảng nhạy cảm đang `SELECT true`: `hnm_bonus_payouts`, `hnm_hospital_invoices`, `hnm_hospital_payments`, `hnm_ingredient_prices`, `hnm_kpi_employee_scores`, `hnm_staff_profiles`, `hnm_staffs`, `staff`, `employees`, `hnm_contracts`, `hnm_suppliers`. Chưa kiểm quyền theo cột nên chưa biết lương đã chặn đến đâu. Khuyên dùng: anh cho biết vai nào được đọc từng nhóm (tiền / nhân sự / giá / hợp đồng), em soạn MỘT migration mỗi nhóm, có undo, test local từng vai. Mặc định nếu anh không nói: siết nhóm tiền và nhân sự về ADMIN/MANAGER/FINANCE/KETOAN như 050000..070000. Em chưa làm gì.

## T-0192..T-0196 (17/12): 4 lỗi T-0176 + găng tay, đã soạn, CHƯA áp production
Local ĐẠT, mỗi cái có undo: `20261217120000_kiosk_handover_temp_validation`, `20261217130000_kiosk_handover_update_by_slip_id`, `20261217140000_normalize_ingredient_unit_typos`, `20261217150000_kiosk_handover_no_order_status_change` (kiosk chỉ lưu biên bản, theo anh quyết 17/12; giao diện `MobileWardDeliveryView.jsx` bỏ `order_ids` ở đường kiosk), `20261217160000_fix_glove_unit_bvd101` (`ươ` -> `đôi`, anh xác nhận).
Còn lại cho anh: gõ `áp prod <số>` từng file theo thứ tự trên (sau `20261216160000`, `20261217090000`, `20261217100000`, `20261217110000`).
Bàn giao khoa đăng nhập PIN (`verify_and_confirm_ward_handover` 12 tham số): đã soạn `20261217170000_ward_handover_no_order_status_change` (chỉ lưu biên bản, bỏ khối nuốt lỗi), áp sau `20261217160000`. Hai lỗi còn lại của hàm này (nhiệt độ, `meal_session` rỗng) đã vá ở `20261217180000_ward_handover_temp_and_empty_session`, áp sau `20261217170000`.

## T-0175 (16/12): phương án 1 đã soạn, CHƯA áp production
Migration `20261216130000_therapeutic_export_on_hnm_stock.sql` (+ `docs/rollback/20261216130000_therapeutic_export_on_hnm_stock.undo.sql`): bắt đầu mẻ bệnh lý đọc BOM duyệt ở `hnm_bom_versions/hnm_dish_bom`, trừ tồn `hnm_inventory_batches` qua lõi FEFO của `fn_issue_ingredient_batch`.
- THAY THẾ (anh Sinh chọn phương án 1 sau review cá vàng, 2026-12-16): xác nhận kho `B1` ở trên KHÔNG còn dùng. Lý do: màn Nhập kho ghi lô vào kho theo `storage_type` của nguyên liệu (hoặc `KHO_CHINH`), không lô nào vào `B1`. Migration `20261216140000_therapeutic_export_any_warehouse.sql` (+ undo trong `docs/rollback/`) cho mẻ bệnh lý trừ tồn ở đúng kho nơi lô được nhập. CHƯA áp production: cần `/kiem-migration 20261216140000` rồi anh gõ `áp prod 20261216140000`. Các lỗi vừa/nhẹ khác của review (gia vị <0,4 g bị làm tròn về 0, đơn vị gõ sai `Qủa`/`cai`, kiosk bàn giao không kiểm trạng thái y lệnh) CHƯA sửa.
- TIẾP TỤC (anh Sinh giao toàn quyền, 2026-12-16 21:46): đã `/kiem-migration 20261216140000`: chỉ thay 2 hàm + drop 1 bản hàm cũ, không đổi dữ liệu/RLS, undo sẵn; test local nhiều kho + đồng thời ĐẠT; cột `hnm_stock_issues.warehouse` là varchar(100) (fixture baseline) nên `left(...,100)` vừa. Production đang bản 130000 (kho `B1`) nên mẻ bệnh lý báo thiếu tồn tới khi áp 140000. Trước khi áp: backup mới (bản 17:29 đã cũ), rồi gõ `áp prod 20261216140000`.
- QUYẾT ĐỊNH CẦN ANH (chưa sửa, khuyên dùng): (1) gia vị <0,4 g/suất: `hnm_inventory_batches.qty` và `hnm_ingredients.stock_quantity` chỉ 2 chữ số thập phân (Kg => hạt 10 g), nên lượng nhỏ bị làm tròn/ bị chặn 'phải lớn hơn 0'. Khuyên dùng: quy BOM gia vị về đơn vị nhỏ (g) hoặc nới cột lên numeric(12,4) bằng migration riêng; (2) đơn vị gõ sai `Qủa`/`cai`: khuyên dùng chuẩn hoá đơn vị ở màn nhập BOM; (3) kiosk bàn giao (110000) chưa kiểm trạng thái y lệnh; (4) nhiệt độ sai định dạng bị nuốt im lặng; (5) meal_session rỗng. Cả 5 là thay đổi nghiệp vụ/dữ liệu nên chưa tự sửa.
- Còn cần anh: `/kiem-migration 20261216130000` rồi gõ `áp prod 20261216130000`.

## CHỖ HỞ LỚN TRƯỚC PILOT: BOM nhập từ Excel KHÔNG tới được xuất kho FEFO (16/12, T-0174, cần anh chọn phương án)
Đọc bằng `node scripts/dbread.mjs` (chỉ đọc) + đọc mã client:
- Hai hệ dữ liệu song song, đều là bảng thật trên production: (a) `hnm_*`: `hnm_dishes`, `hnm_bom_versions`, `hnm_dish_bom`, `hnm_ingredients` (404 mã), `hnm_inventory_batches`; (b) `dishes`, `dish_bom_versions`, `dish_bom_items`, `ingredients` (398 mã), `inventory_batches`.
- Nhập Excel (`fn_import_weekly_bom`), màn `/dishes-bom` (`fn_create_dish_bom`, `fn_approve_dish_bom`) và `fn_issue_ingredient_batch` đều chỉ đọc/ghi hệ (a). Đường xuất kho mẻ bệnh lý (`fn_prepare_therapeutic_orders_bom_fefo` -> `fn_update_therapeutic_order_status` -> `fn_process_export_fefo_internal`) chỉ đọc hệ (b): `dishes`, `dish_bom_versions` APPROVED, `ingredients`, `inventory_batches`. Không có hàm nào chép từ (a) sang (b); `dish_bom_versions` 0 dòng.
- Tệ hơn: mã nguyên liệu thật là chuỗi (`BB006`...`NL056`), 0/398 mã trong `ingredients` là uuid, nhưng `dish_bom_items.ingredient_id` và `fefo_export_allocations.ingredient_id` là kiểu `uuid` và hàm FEFO ép `::uuid`. Nghĩa là đường (b) KHÔNG THỂ chạy với nguyên liệu thật, dù đã sửa 120000. Đính chính T-0172: test xanh vì dùng mã giả dạng uuid; 120000 sửa đúng lỗi so sánh kiểu nhưng không làm đường này dùng được với dữ liệu thật.
- Món: `dishes.dish_id` = `hnm_dishes.id` cho cả 25 món (có ánh xạ), nhưng `dishes.id` khác `hnm_dishes.id`. Mã mẻ `therapeutic_recipe_id` trỏ `dishes.id`. Kho: `hnm_inventory_batches` 0 dòng, `inventory_batches` 0 dòng (chưa có tồn ở cả hai).
- CHƯA XÁC MINH: `fn_receive_ingredient_batch_v2` nhập vào bảng nào (không thấy tên bảng trong thân hàm); màn bệnh lý trên giao diện hiện gọi hàm nào khi bấm "bắt đầu mẻ" (chưa lần hết client).
Phương án:
1. (Khuyên dùng) Viết lại bước xuất kho mẻ bệnh lý để đi trên hệ (a): đọc `hnm_bom_versions`/`hnm_dish_bom` bản APPROVED, quy đổi gram/kg đúng như nhập Excel, rồi xuất bằng `fn_issue_ingredient_batch` (đã FEFO, đã có test gọi trùng/đồng thời, mã chuỗi, `hnm_inventory_batches`); giữ khoá chống trùng và cổng vai của hàm hiện tại. Lý do: mọi thứ anh nhập và duyệt, và kho đã test, đều ở hệ (a); không phải đổi kiểu cột bảng nào. Em soạn migration + test local, anh duyệt mới áp.
2. Đổi (b) sang mã chuỗi (đổi kiểu cột `dish_bom_items`, `fefo_export_allocations`, bỏ `::uuid`) và thêm đồng bộ (a)->(b). Lớn hơn, đụng nhiều bảng và hàm, rủi ro cao hơn.
3. Chưa làm gì, pilot bệnh lý xuất kho thủ công bằng màn Xuất kho (không tự trừ theo BOM). Không rủi ro nhưng bỏ mất tự động trừ kho.

## PHƯƠNG ÁN ĐỢT 1 — ĐÃ DUYỆT mục 1, 2, 3 (anh Sinh "ok 1 2 3", 16/12); mục 4-7 CÒN CHỜ thông tin của anh (16/12, anh duyệt từng mục bằng 1 chữ: "ok" hoặc nêu số/tên khác)
Dữ liệu thật đã đọc (`node scripts/dbread.mjs`, 16/12): `user_roles` 14 dòng = ADMIN 3, MANAGER 2, QA 2, COURIER 1, FINANCE 1, VIEWER 1, CASHIER 1, BEP 1, KETOAN 1, KHO 1; `hnm_kitchen_staff_accounts` 5; `hnm_staff_profiles` 10; `hnm_mobile_stations` 13 (kiosk: LEFTOVER_APPROVAL 3, INGREDIENT_ORDER 2, DELIVERY_HANDOVER, WAREHOUSE_KIOSK, KITCHEN_DIET, QA_COUNTER, TEAM_MEAL_ORDER, MEAL_SAMPLE x3 mỗi loại 1); `hnm_departments` 21. Chưa đọc được tên người (không in).
1. [ĐÃ DUYỆT 16/12] **Điểm pilot** — Khuyên dùng: bếp bệnh lý, quy trình thực đơn tuần -> xuất kho -> nhập kho -> giao suất. Lý do: đã có đủ màn và kiosk (KITCHEN_DIET, WAREHOUSE_KIOSK, DELIVERY_HANDOVER), đã test idempotency cho các RPC kho/giao; POS căng tin chưa live nên không đưa vào. Điều kiện trước pilot: nhập dữ liệu gốc (BOM duyệt, nguyên liệu, lô tồn); production hiện 0 BOM duyệt, 0 y lệnh, 0 lô tồn nên chưa chạy được mẻ nào.
2. [ĐÃ DUYỆT 16/12] **Ngưỡng P4 số 1: số ngày liên tục không quay lại sổ giấy** — Khuyên dùng: 7 ngày. Lý do: đủ một vòng thực đơn tuần; đây là đề xuất của em, KHÔNG có dữ liệu nền để tính, anh đổi số được.
3. [ĐÃ DUYỆT 16/12] **Ngưỡng P4 số 2: chênh lệch tồn kho sổ/hệ thống mỗi ngày** — Khuyên dùng: <= 2% mỗi ngày với nguyên liệu chính, ngoài ra phải giải thích được từng dòng lệch. Lý do: chặt vừa đủ cho giai đoạn song song; đề xuất của em, chưa có dữ liệu chênh lệch thật để đối chiếu (cần anh cho biết nếu sổ giấy hiện lệch bao nhiêu). Ngưỡng 3 (lỗi chặn việc quá 24 giờ = 0) giữ như roadmap.
4. **Kênh báo lỗi** — Khuyên dùng: một nhóm Zalo công ty duy nhất, có một người trực nhận. Em không đọc được Zalo; cần anh cho biết tên nhóm và người trực.
5. **Thiết bị** — Khuyên dùng: điện thoại có mạng cho kho/giao khoa (dùng kiosk), máy tính ở bếp trưởng/quản lý. Trong repo có 13 trạm kiosk nên đã đi theo hướng điện thoại; CÓ mạng ổn định tại hầm B1 và các khoa hay không là CHƯA XÁC MINH, cần anh cho biết. POS có outbox offline nhưng pilot bệnh lý không dùng POS.
6. **Danh sách người dùng** — Khuyên dùng: mỗi người một tài khoản, bắt đầu 5 vai: BEP, KHO, COURIER (giao), QA, MANAGER; dùng 5 tài khoản `hnm_kitchen_staff_accounts` đang có làm gốc rồi đổi sang tên thật. Tên, vai, thiết bị từng người: cần anh cho biết (em không đoán). Hiện mới có 1 BEP, 1 KHO, 1 COURIER trong `user_roles`, nên giai đoạn 1 phải thêm tài khoản nếu có nhiều hơn một người mỗi vai.
7. **Người phụ trách đào tạo mỗi vai** — Khuyên dùng: một người trong chính vai đó (bếp trưởng cho BEP, thủ kho cho KHO...), tờ 1 trang đã soạn ở `docs/TO_HUONG_DAN_1_TRANG.md`. Tên: cần anh cho biết.
8. Giữ mặc định đã có, không hỏi lại: PIN phương án đầy đủ, chỉ ADMIN/MANAGER đặt lại mật khẩu (đã áp production); xoá dữ liệu thử nhóm A (các bảng đang 0 dòng nên không cần xoá).

## LỖI THẬT CẦN QUYẾT (16/12, T-0172): ĐÃ ÁP production 16/12 (dbread đã kiểm)
- Lỗi: `fn_update_therapeutic_order_status` và `fn_process_export_fefo_internal` so `ingredients`/`inventory_batches.ingredient_id` (text) với uuid => `operator does not exist: text = uuid`. Production có cùng kiểu cột và cùng câu so sánh (`node scripts/dbread.mjs`).
- Trả lời "production đã bắt đầu được mẻ bệnh lý chưa" (`dbread`, 16/12): CHƯA. `therapeutic_bom_exports` 0, `therapeutic_status_requests` 0, `dish_bom_versions` APPROVED 0, `dish_bom_items` 0, mẻ lâm sàng 0, `hnm_therapeutic_orders` 0, `inventory_batches` 0. Lỗi chưa lộ vì chưa có dữ liệu; sửa trước khi vào pilot là đúng lúc.
- Sửa: `supabase/migrations/20261216120000_fix_therapeutic_bom_ingredient_type.sql` (+ hoàn tác `docs/rollback/...undo.sql`): vá trực tiếp bản hàm đang chạy, thêm `::text` ở 4 phép so sánh, chạy lặp được. Test `node scripts/test-therapeutic-fefo-concurrent-local.mjs` ĐỎ khi hoàn tác, XANH khi áp (2 mẻ đồng thời tồn đủ 1: đúng 1 phiếu, tồn 10->2; gọi lại cùng khoá không trừ thêm). `npm run check:migrations` đạt.
- Phát hiện kèm, CHƯA sửa: literal kho `array['B1', 'Hầm B1']` trong 3 hàm production (`fn_process_export_fefo_internal`, `fn_receive_ingredient_batch`, `fn_update_therapeutic_order_status`) đang bị lỗi mã hoá (chữ "ầ" thành 3 ký tự lạ); local lại lỗi kiểu khác (11 ký tự so với 8 ở prod). Nhập và xuất dùng cùng chuỗi nên vẫn khớp nhau trên production, nhưng tên kho trong dữ liệu sẽ hiện sai và lệch với `Hầm B1` ở file migration. Khuyên dùng: không đụng khi chưa có dữ liệu thật; quyết cùng lúc dọn dữ liệu thử.
- CHƯA XÁC MINH: chưa chạy `/kiem-migration` cho 120000; chưa thử hàm trên production; cổng vai/idempotency của hàm giữ nguyên (chỉ thay 4 phép so sánh).

## MẶC ĐỊNH, CHỜ ANH XÁC NHẬN (16/12, đang giữ nguyên, em chưa đổi)
- [mặc định, chờ anh xác nhận, 16/12] Kênh báo lỗi pilot = nhóm Zalo công ty; điểm pilot = bếp bệnh lý; mỗi vai một người phụ trách đào tạo do anh chọn (tờ 1 trang nháp ở `docs/TO_HUONG_DAN_1_TRANG.md`, chưa ai bấm thử).
- [mặc định, chờ anh xác nhận, 16/12] Xoá dữ liệu thử: dùng phạm vi nhóm A (31 bảng giao dịch, `supabase/admin/manual-purge/20261216090000_purge_test_data_group_a.sql`), KHÔNG xoá `audit_logs`, `zz_mock_backup_20261214`, `zz_archived_*`, `hnm_purchase_orders`, tài khoản, danh mục. Chỉ soạn và thử local; áp prod cần anh duyệt `docs/XOA_DU_LIEU_THU.md` và gõ lệnh. Lưu ý `supplier_payables` (công nợ NCC, tiền) nằm trong nhóm A.
3. Migration `20261216070000` (lương, nhân sự, công nợ/giá mua NCC): kho (WAREHOUSE/KHO) vẫn đọc được hợp đồng nhà cung cấp, KHÔNG đọc công nợ/thanh toán/thang lương. Khuyên dùng: giữ vậy (kho cần đơn giá khi nhập hàng).
4. Kế hoạch sửa PIN bếp/giao hàng: `docs/KE_HOACH_PIN.md` mục 7 (đặt lại mật khẩu chỉ ADMIN/MANAGER; khoá 5 lần sai/15 phút; chọn phương án đầy đủ hay nhẹ). Khuyên dùng: phương án đầy đủ. Chưa sửa gì, chờ anh "ok". [2026-12-16: anh đã duyệt phương án đầy đủ; đã soạn + thử local, xem LEDGER T-0157.]
5. Xoá dữ liệu thử: `docs/XOA_DU_LIEU_THU.md` (nhóm A gần như trống; `audit_logs` 6.924 dòng và schema `zz_mock_backup_20261214` anh quyết xoá hay giữ; `hnm_purchase_orders` 2 dòng bị bảng lưu trữ cũ chặn). Khuyên dùng: chỉ xoá nhóm A, giữ audit (lưu ≥ 12 tháng), gỡ schema `zz_mock_backup_20261214` sau khi đã có backup mới.
1. Kho vẫn thấy "Đơn mua hàng" và "Máy gợi ý cần mua" (`src/config/menuConfig.ts:128-129`, quyền R_WAREHOUSE). Khuyên dùng: giữ, vì kho đối chiếu hàng cần mua.
2. Tab "Đồng bộ bán hàng ↔ Bếp" (`/pos-sync-hub`): sau migration `20261216050000` kho thấy 0 doanh thu, thu ngân chỉ thấy giao dịch của mình. Khuyên dùng: giữ chặn doanh thu với kho.

## TÓM TẮT: ĐỀ XUẤT CẢI TỔ MENU/ERP (16/12, chi tiết `docs/DE_XUAT_CAI_TO.md`, hướng dẫn `docs/HUONG_DAN_SU_DUNG.md`)
- 5 chuyên gia đọc code thật, không chạm production. Chưa ai mở giao diện thật trên điện thoại.
- Nặng nhất (tiền): chưa có khóa kỳ kế toán (không file `src/` nào dùng `accounting_periods`, em đã kiểm); một người đặt, duyệt, nhận PO được; đóng ca thu ngân tự chấm; công nợ chưa đối chiếu ba bên.
- Nặng nhất (ATTP): không có thu hồi; sự cố không gắn lô/mẻ; truy xuất dừng ở mẻ, không tới giường.
- Quyền: "ẩn menu" không chặn gõ tay URL; menu, route, RLS chưa khớp.
- Menu: 87 mục, 3 cấp, nhiều thuật ngữ Anh; đề xuất 10 nhóm theo quy trình (mua → kho → bếp → bán → tiền), còn khoảng 55 mục, không xóa đường dẫn cũ.
- LÀM NGAY (chỉ giao diện, hoàn tác được): menu mới, đổi tên thuật ngữ, trang chủ theo vai, test khớp menu-route.
- THÁNG NÀY (cần migration, anh duyệt từng cái): khóa kỳ, tách nhiệm vụ, đóng ca qua RPC, nhập kho bắt buộc lô/PO, sự cố gắn lô + thu hồi.
- CẦN ANH QUYẾT (khuyên dùng): (1) duyệt dựng thử menu mới trên nhánh riêng, chỉ ở 5174, không lên bản chính; (2) cho chạy truy vấn đọc `pg_policies`/trigger trên production để xác minh các điểm CHƯA XÁC MINH; (3) ai được duyệt PO/lương, ngưỡng lệch tiền ca.
- Chưa làm: dựng menu mới (chờ anh duyệt nhánh), xóa mã chết (`debt/DebtReconciliation.jsx`, chỉ báo).

## BÁO CÁO TỰ CHẠY 16/12
**Đã làm (nhánh `ci-qa-gate-verify`, không áp production, không đụng `main`):**
- `CLAUDE.md`: thêm mục "Chế độ tự chạy" (commit `572b286f`).
- T-0136: soạn migration thêm 6 nguyên liệu thiếu `20261216030000` (+ hoàn tác + test), `/kiem-migration` kết luận AN TOÀN. Chưa áp.
- T-0137: soạn migration `20261216040000` sửa 3 điểm yếu `fn_checkout_mart_pos` (trùng cùng lúc, deadlock, số lượng thập phân) + hoàn tác + test. Chưa áp, chưa `/kiem-migration`.
- Theo anh dặn: không thử lại việc cho lệnh đọc `supabase` tự chạy, và gom push một lần mỗi đợt.
- Thử cho lệnh đọc `supabase` tự chạy: KHÔNG thành công, đã hoàn nguyên `.claude/settings.json` và hook. Lý do: hook trả "hỏi" nhưng harness không hiện bảng hỏi (chỉ CLI từ chối vì thiếu `--yes`), nên không bảo đảm lệnh ghi còn bị hỏi.
- Chạy `npm run qa:fast` 5/5 XANH hai lần trong phiên. Không sửa giao diện nên không có link mới để xem.

**Link xem:** `http://localhost:5173/menu-manager` (ADMIN/CHEF), `/dishes-bom`, `/inventory`. Em chưa xác minh cổng 5173 đang chạy đúng dự án này, và chưa xác minh bản local đọc dữ liệu nào (không đọc được `.env`).

**Câu cần anh quyết (phương án khuyên dùng đứng đầu):**
1. XONG: 6 nguyên liệu đã áp production (T-0138). Anh nhập lại file Excel định lượng ở `/menu-manager`.
2. Nhóm hàng, kho lưu, giá chuẩn cho 6 mã đó? Khuyên dùng: để trống đến khi nhập hàng thật. Xem lại giá "Móng giò heo kinh tế" 19.000 đồng/kg trong Excel (thấp bất thường).
3. Thêm 12 mã còn lại trong bảng giá (BBA032, BR125, BT016, BT167, BT168, BT169, BT170, BT174, BT175, BT177, BT178, BT179)? Khuyên dùng: chưa, vì chưa món nào dùng.
4. XONG: `20261216040000` đã áp production sau `/kiem-migration` (T-0139). Còn lại: anh deploy Vercel cho T-0124 và T-0127.
5. `fn_create_dish_bom` trên production nhận khoá chống trùng nhưng bỏ qua, gọi lại tạo thêm bản nháp. Khuyên dùng: nếu nội dung giống hệt bản nháp mới nhất của món thì trả lại bản đó (giống cách `fn_import_weekly_bom` làm). Em chưa soạn vì đổi quy tắc tạo phiên bản.
6. Lệnh đọc `supabase`: khuyên dùng giữ luật hỏi như cũ và chọn "Yes, and don't ask again" khi bảng hiện ra (em chưa kiểm cách này có thắng luật `ask` hiện có hay không). Cách chắc hơn là anh tự sửa luật trong `.claude/settings.json`.
7. Còn từ trước, giữ nguyên: việc 8 (danh sách kho POS trừ) và việc 9 (PR #6, PR #8). Khuyên dùng: chưa làm, POS chưa chạy thật.

**Code chết em thấy, chưa xoá (theo luật chỉ sửa đúng yêu cầu):** `src/features/inventory/ExportManager.jsx:48` (`userId` không dùng), `PurchaseOrderManager.jsx:66` (`poKey`), `SupermarketWarehouse.jsx:41` (`error`).

## Tóm tắt sáng 2026-12-15 (/dem lần 8)
- Không có việc nào em làm được: `docs/VIEC_DEM.md` chỉ còn việc 8 và 9, đều là quyết định của anh.
- Việc 8 (kho POS trừ): anh đã nói POS tạm bỏ qua, nên em không làm. Nhánh `opt/viec8-kho-whitelist` vẫn chưa áp.
- Việc 9 (PR #6 hoãn; PR #8 còn `supplier_payments` INSERT mở, chấm công/tăng ca/quiz, `hnm_handover_slips`): chờ anh duyệt hoặc bỏ.
- Đã áp production hôm nay: `20261213130000`, `20261215070000`, `20261215080000` (T-0129, T-0131). Nhánh khớp `origin`.
- Anh cần làm: deploy Vercel cho T-0124 và T-0127, thử bán offline thật ở siêu thị; nén zip backup 2026-12-15 khi tiện (đang bỏ qua).
- Không chạy gì lên production trong lượt này.

## Tóm tắt sáng 2026-12-15 (/dem lần 7, sau khi áp POS trừ kho)
- Việc 7 xong: `20261213130000` và `20261215070000` đã áp production, quyền gọi thẳng đã thu hồi (T-0129, `06ffe45d`, đã push).
- Việc 8 còn `[ ]`: POS hiện trừ MỌI kho còn hạn. Nhánh `opt/viec8-kho-whitelist` (migration `20261215020000`, 4 kho: Kho mát, Kho đông lạnh, Kho khô, Kho gia vị) chưa áp; production 0 lô nên chưa đối chiếu được tên kho. Danh sách kho là quyết định của anh (bộ nhớ ghi hiện có 5 kho, khác 4 kho này). Khuyên dùng: chốt danh sách kho, rồi `/kiem-migration` và `áp prod 20261215020000`.
- Việc 9 còn `[ ]`: PR #6 hoãn (anh chốt T-0125); PR #8 còn `supplier_payments` INSERT mở, chấm công/tăng ca/quiz, `hnm_handover_slips`. Duyệt hay bỏ là quyết định của anh.
- Bỏ qua nén zip backup 2026-12-15 theo lời anh; thư mục `C:\HNM_Backups\2026-12-15` còn dạng chưa mã hóa.
- Không chạy gì mới trên production trong lượt này.

## Tóm tắt sáng 2026-12-15 (đêm /dem, lần 6, mảng siêu thị tiện ích)
- `docs/VIEC_DEM.md` không có việc nào về siêu thị; việc 7-10 vẫn cần anh quyết, em không đụng. Em tự rà module kho siêu thị (`useSupermarketWarehouse.js`, `SupermarketWarehouse.jsx`, migration v2), chỉ sửa lỗi chắc chắn (T-0116): cột NCC ở lịch sử luôn trống, nhãn "50 phiếu" sai.
- Chưa sửa, cần anh quyết (khuyên dùng: hỏi lại anh phạm vi "chuẩn chỉ" là gì):
  - `SupermarketWarehouse.jsx:58` banner "Chế độ Admin (Toàn quyền Kho)" gắn cứng, không theo vai trò thật. Phân quyền là quyết định của anh.
  - `SupermarketWarehouse.jsx:110` số lượng `min="1"` chặn hàng lẻ (0,5 kg); đổi cần biết siêu thị có bán theo cân không.
  - `20261212050000` giữ quyền mọi `authenticated` cho nhập/xuất; T-0060 đã thêm cổng role, CHƯA XÁC MINH đã áp production.
  - Chưa rà `MartCatalog.jsx` (662 dòng, POS bán lẻ) vì chưa có đặc tả; cần anh nói muốn chuẩn chỉ điểm nào.

## Tóm tắt sáng 2026-12-15 (đêm /dem, lần 5)
- `npm run qa`: 6/6 XANH (122.1s, 67 file test), chạy lại trong phiên này.
- 9B `20261215010000` đã áp production và ghi version (T-0111). Em đưa file migration và file hoàn tác vào `ci-qa-gate-verify` (T-0112), cùng commit/push theo LEDGER.
- Việc 7, 8, 9, 10 trong `docs/VIEC_DEM.md` giữ `[ ]`, em không làm:
  - 7: hoãn theo `docs/LEDGER.md:171`, chỉ làm khi anh mở lại T-0022.
  - 8: 8B `20261215020000` chưa áp; `hnm_inventory_batches` có 0 dòng nên chưa đối chiếu được tên kho (T-0109).
  - 9: duyệt hoặc bỏ PR #6 và PR #8 là quyết định của anh.
  - 10: CHƯA XÁC MINH 9 tài khoản thử `@hnm.vn` đã đổi mật khẩu chưa; em không đổi mật khẩu.
- 7B `20261215000000` đã áp production, ghi version, file đã vào nhánh (T-0113, `611d3dca`). Anh báo POS tầng 1 thanh toán không lỗi; CHƯA XÁC MINH POS tầng 2 và offline outbox.
- Chưa xác minh: trigger 9B có ghi nhật ký thật khi sửa `hnm_handover_slips`. Thấy sẵn: `20261213130000` có local, remote trống.

## Tóm tắt sáng 2026-12-15 (cập nhật lần 3)
- Theo lời anh giao phiên điều phối ("full quyền, chạy giúp anh"), em đã làm thêm, vẫn KHÔNG áp gì lên production, KHÔNG push nhánh `opt/*`, KHÔNG đụng `main`:
  - Lint: `npm run lint` hết lỗi (0 lỗi, 227 cảnh báo cũ) bằng khai báo `globals.node` cho `qa/**`, `scripts/**` và escape BOM ở `scripts/audit-readonly-check.mjs:13` (commit `2b5471df`, đã trên `ci-qa-gate-verify`). `npm run qa` 6/6 XANH.
  - 9B sẵn duyệt: nhánh `opt/viec9-b-pr8-safe-subset` (`b9a14e34`) có migration thật `20261215010000_dedupe_work_shifts_audit_handover.sql` + file hoàn tác + test PGlite `audit-handover-pglite.mjs` (đạt), `check:migrations` đạt, `npm run qa` 6/6 XANH. Em thêm 1 điều kiện an toàn so với bản nháp: chỉ bỏ policy trùng ở `work_shifts` khi còn policy INSERT khác.
  - 7B: đã sẵn (`opt/viec7-b-device-only-grants`, `834d5b71`).
  - 8B đã sẵn duyệt với 4 kho anh báo (Kho mát, Kho đông lạnh, Kho khô, Kho gia vị): nhánh `opt/viec8-kho-whitelist` (`14891ebe`), migration `20261215020000_pos_deduct_warehouse_whitelist.sql` + hoàn tác + test (đã thử phá có chủ ý). CHƯA XÁC MINH tên kho khớp từng chữ với cột `warehouse` trên production (dữ liệu thử trong repo ghi `Kho mát / Đông`): trước khi áp, anh chạy truy vấn chỉ đọc `select warehouse, count(*) from hnm_inventory_batches group by 1;`. Nếu tên lệch, mọi đơn sẽ ghi `SHORTAGE` (vẫn bán được, không trừ kho).
- Chưa chạy `/kiem-migration` cho 7B và 9B (quy trình bắt buộc trước khi áp). Áp thật vẫn cần anh gõ `áp prod`, mỗi lần một file.
- Sẵn sàng triển khai: **CÓ** cho nhánh `ci-qa-gate-verify` (chỉ tài liệu, biểu mẫu, test; không có code chạy hay migration mới so với `main`). `npm run qa` 6/6 XANH hai lần (sau cùng 111 giây, 67 test file).
- PHÁT HIỆN QUAN TRỌNG (việc 7): `20261213130000` cuối file `grant execute ... to authenticated` cho `fn_create_pos_transaction`, trong khi `20261109032000` đã thu hồi quyền đó (POS chỉ được gọi qua `fn_create_pos_transaction_device`). Áp nguyên văn có thể mở lại đường gọi thẳng, bỏ qua kiểm thiết bị. CHƯA XÁC MINH quyền hiện tại trên production (không truy vấn). Nhánh 7B sửa việc này.
- Đã chuẩn bị 6 nhánh phương án (local, chưa push): bảng ở mục "Bảng chọn việc 7-9" bên dưới. Anh chỉ cần chọn.
- Đã thêm test kiosk (hàm bọc PIN: phiên, module trạm, quyền anon); nhập/xuất kho đã có test sẵn (xem mục test).
- Đã sửa `TRIEN_KHAI_SANG.md`: bản CLI Supabase ở máy dùng `--remote`, không có `--linked`/`--project-ref`; `gh run view --log` cần mã run.
- Việc 10 giữ nguyên: không truy vấn production.
- CHƯA XÁC MINH: Vercel có tự deploy khi `main` đổi không; mật khẩu 9 tài khoản thử; quyền production của hàm POS; syntax các lệnh có ghi (chỉ kiểm bằng `--help`).

## Bảng chọn việc 7-9
Nhánh đều tách từ `ci-qa-gate-verify` (`ab037831`), nằm local, KHÔNG gộp vào đâu, không đụng `main`. Muốn xem trên điện thoại: `git push -u origin <tên nhánh>` (em chưa push vì push nhánh mới nằm ngoài ủy quyền thường trực).

### Việc 7 - áp migration POS trừ kho `20261213130000`
| Phương án | Nhánh | Ảnh hưởng | Rủi ro | Khuyên dùng |
|---|---|---|---|---|
| 7-0 Hoãn (hiện trạng) | không cần | POS không trừ kho | Không có | Nếu chưa có BOM thật |
| 7A Áp nguyên văn + có file hoàn tác | `opt/viec7-a-undo` (`1cd3cc30`): thêm `docs/rollback/20261213130000_...undo.sql`, đã thử vòng áp-hoàn tác trên PGlite | POS trừ kho theo BOM (production hiện 0 BOM nên chỉ ghi `NO_BOM`) | Mở lại quyền gọi thẳng `fn_create_pos_transaction` cho `authenticated` (xem phát hiện) | Không |
| 7B Áp + migration giữ quyền chỉ qua thiết bị (ĐÃ SẴN DUYỆT) | `opt/viec7-b-device-only-grants` (`834d5b71`, gồm 7A): thêm `20261215000000_pos_base_rpc_device_only_grants.sql`, test PGlite và `check:migrations` đạt | Như 7A, nhưng giữ khóa thiết bị | Áp hai file lần lượt, mỗi file một lần; giữa hai lần có khoảng hở ngắn nếu áp tách | **Khuyên dùng nếu áp** |

### Việc 8 - POS được trừ những kho nào
| Phương án | Nhánh | Ảnh hưởng | Rủi ro | Khuyên dùng |
|---|---|---|---|---|
| 8A Mọi kho còn hạn (bản hiện tại) | không cần | Trừ lô ở bất kỳ kho | Trừ nhầm kho không phục vụ POS | Nếu chỉ có 1 kho bán |
| 8B Chỉ kho trong danh sách (ĐÃ SẴN DUYỆT, 4 kho anh báo) | `opt/viec8-kho-whitelist` (`14891ebe`): migration `20261215020000_...`, hoàn tác, test PGlite | Lô ngoài danh sách bị bỏ qua; món chỉ có hàng ở kho ngoài sẽ ghi `SHORTAGE` (đơn vẫn bán) | Tên kho phải khớp chính xác; em chưa biết hết tên kho (LEDGER chỉ ghi `Kho mát / Đông`); bản nháp CHƯA chạy test | **Khuyên dùng**, sau khi anh cho danh sách kho |

### Việc 9 - PR #6 và #8 (bản nháp của dự án iPhone)
| Phương án | Nhánh | Ảnh hưởng | Rủi ro | Khuyên dùng |
|---|---|---|---|---|
| 9A Lấy nguyên PR #8 (siết 5 nhóm policy) | `opt/viec9-a-pr8-as-is` (`f921f75d`): 2 file nháp | Hạn chế ai ghi chi trả NCC, sửa khảo sát, sửa mẫu suất ăn; nhật ký chỉ ghi `user_id` chính mình | Danh sách vai trò là đề xuất chưa duyệt; mục 5 có thể vỡ nếu server ghi `audit_logs` thay người khác (T-0084 CHƯA XÁC MINH) | Không |
| 9B Chỉ phần không đổi quyền của #8 (mục 4 và 6) (ĐÃ SẴN DUYỆT, chuyển thành migration `20261215010000`) | `opt/viec9-b-pr8-safe-subset` (`b9a14e34`): migration + hoàn tác + test PGlite | Bỏ 1 policy trùng; thêm trigger chỉ ghi nhật ký sửa phiếu bàn giao | Thấp: trigger lỗi không chặn nghiệp vụ. Chưa chạy `/kiem-migration`, chưa thử PGlite | **Khuyên dùng** |
| 9C Lấy PR #6 (item master v3 + 15 mã đạm) | `opt/viec9-c-pr6-item-master` (`3bf2d4f3`): 4 file nháp | Thêm bảng/mã SKU chuẩn | Em CHƯA đọc nội dung #6; thuộc quyết định danh mục của anh | Chỉ khi anh muốn chuẩn hóa SKU |
| 9-0 Bỏ cả hai | không cần | Không đổi | Các policy mở vẫn mở | Không |

Cả ba nhánh việc 9 chỉ đặt bản nháp vào `docs/drafts-migration-hermes/` (không phải migration). Muốn dùng thật: chuyển vào `supabase/migrations/` với timestamp mới, `/kiem-migration`, rồi `áp prod`.

## Test đã thêm đêm nay
- `supabase/tests/kiosk-security-pglite.mjs` mục 11: hàm bọc `fn_kiosk_approve_leftover_meal` và `fn_kiosk_verify_meal_sample_stage` (token rỗng/sai, token trạm khác, sai module bị từ chối, đúng module lọt qua cổng, anon chỉ gọi được hàm bọc). Trước đó không file test nào nhắc tới hai hàm này (`grep -c` toàn `supabase/tests/*.mjs`).
- Nhập kho/xuất kho: đã có sẵn `ingredient-receipt-v2-pglite.mjs`, `inventory-guards-pglite.mjs`, `inventory-primary-ledger-pglite.mjs`, mục "nhập kho — gửi lại không nhân đôi tồn" trong test kiosk, và `src/features/inventory/{receiptRecovery,exportRecovery}.test.mjs`. Em không thêm trùng.
- Giới hạn: chạy trên PGlite, không thay Supabase thật; chưa chạy thử "phá có chủ ý" cho test mới.

## Dừng đêm 2026-12-15 (chi tiết)
1. **Bước 3 của yêu cầu: "RPC kiosk/PIN đã bị thu hồi quyền"** — không sửa code. Vì sao: `LeftoverMealsTracker.jsx:269-274` và `MealSampleMobileStandalone.jsx:576-581` đã gọi hàm bọc khi có phiên kiosk; hàm gốc chỉ còn cho `authenticated` (`20261212140000`). Người chưa đăng nhập và không có phiên kiosk sẽ gặp `permission denied` rồi toast lỗi (đúng ý thiết kế). CHƯA XÁC MINH quyền `anon` hiện tại của `fn_dept_confirm_receipt` (cần truy vấn production, đêm nay không làm). Khuyên dùng: không đổi gì.
2. **Bước 4: "chuẩn bị migration salary-protection/HR_MANAGER"** — không viết migration mới vì đã apply (T-0031). Khuyên dùng: giữ nguyên; việc còn lại là thử tay trigger lương bằng tài khoản MANAGER thật.
3. **Bước 4: `review-document`** — không chuẩn bị deploy vì schema `document_metadata` thiếu cột nó ghi (T-0021). Cần anh quyết: duyệt tay hay AI duyệt, rồi mới viết migration. Khuyên dùng: bỏ qua đợt này.
4. **Bước 4: ALLOWED_ORIGIN** — cần tên miền production chính xác, em không đoán. Anh đã bỏ ở T-0052. Khuyên dùng: giữ `*`.
5. **Việc 7-9 (POS trừ kho, danh sách kho, PR #6/#8)** — dừng vì quyết định nghiệp vụ của anh và T-0022 đang hoãn (LEDGER T-0100). Khuyên dùng: để sau khi nhập xong dữ liệu nhân sự và BOM.
6. **Việc 10 (mật khẩu 9 tài khoản thử)** — CHƯA XÁC MINH đã đổi chưa; kiểm cần truy vấn production/đăng nhập thử nên đêm nay không làm, và không đoán. Khuyên dùng: anh đổi tay trên Supabase Auth rồi báo em ghi LEDGER.
7. **Việc 11 (`.gitignore`)** — theo CLAUDE.md phải chờ anh duyệt. Đề xuất: thêm `scripts/__pycache__/` và một mẫu cho bản lương đã điền (cần anh chốt tên thư mục/tên file lương thật, em không đoán). Khuyên dùng: duyệt thêm `scripts/__pycache__/` ngay.
8. **Đã sửa đêm nay (việc 12)** — ô Đơn vị trong biểu mẫu thành cảnh báo + 16 đơn vị; form 03 hiện "THIẾU BOM". CHƯA XÁC MINH bằng Excel thật (máy không có LibreOffice, chỉ so chuỗi công thức và chạy 11 test).
9. **Còn lỗ hổng cũ từ review T-0101** (chưa sửa, nhẹ): công thức `Tỷ lệ khớp = 1-ABS(lệch%)` coi xuất dư và xuất thiếu như nhau (cần kế toán xác nhận); khóa ô không có mật khẩu; số hàng cố định; `openpyxl` chưa khai báo ở requirements.
10. **Lint** — đã xử lý ở lần 3 (xem tóm tắt đầu file). Còn 227 cảnh báo (chủ yếu `no-unused-vars`), không sửa.
11. **Tin từ phiên điều phối (2026-12-15)**: chọn 7B, 8B, 9B. Đó là khuyến nghị của phiên đó, trùng khuyến nghị của em, không phải lời anh chọn; lời anh gửi phiên đó chỉ là "chủ động giúp, số liệu mai anh nhập". Sau đó anh nói với phiên đó "full quyền, chạy giúp anh", phiên đó quyết 7B, 8B, 9B và em đã chuẩn bị file (7B, 9B) trong nhánh; 8B chờ danh sách kho. Cần anh duyệt + `/kiem-migration` + "áp prod" mới áp.
