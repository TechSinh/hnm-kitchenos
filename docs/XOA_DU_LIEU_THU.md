# Xoá dữ liệu thử — danh sách để anh Sinh duyệt (2026-12-16, T-0160)

Trạng thái: CHỈ SOẠN + thử trên bản khôi phục local. CHƯA chạy trên production. Anh chưa chốt phạm vi xoá (ghi nhớ 2026-12-15).

**Kết quả đọc bản backup 2026-12-15:** nhóm A (giao dịch bếp/kho/giao nhận/căng tin) gần như đã trống trong `public` (0 dòng ở các bảng trong script). Dữ liệu thử còn lại nằm ở chỗ khác, anh cần quyết:
- `public.audit_logs` 6.924 dòng (nhóm B, nhật ký kiểm toán, chính sách lưu ≥ 12 tháng nên em KHÔNG xoá mặc định).
- Schema sao lưu cũ `zz_mock_backup_20261214` (~2.100 dòng, nhiều nhất `hnm_therapeutic_orders` 1.309) và các bảng `public.zz_archived_*_20261116` (nhóm C).
- `public.hnm_purchase_orders` 2 dòng: chưa đưa vào script vì bảng lưu trữ `zz_archived_hnm_purchase_order_items_20261116` còn khoá ngoại trỏ vào (anh quyết xoá cả bảng lưu trữ đó thì thêm vào).
- Tài khoản (`auth.users` 14, `user_roles` 14, `users` 10, `hnm_staff_profiles` 10, `hnm_kitchen_staff_accounts` 5) và danh mục (`hnm_ingredients` 398, `ingredients` 398): khuyên GIỮ.

**Script:** `supabase/admin/manual-purge/20261216090000_purge_test_data_group_a.sql` (một giao dịch, không nuốt lỗi, không CASCADE). Thử: `node scripts/restore-check-local.mjs --keep` rồi chạy file vào database `restore_check` trong container local: chạy được, các bảng giữ nguyên số dòng (hnm_kitchen_staff_accounts 5, hnm_ingredients 398, audit_logs 6.924, auth.users 14, zz_mock_backup giữ 1.309). Lần thử đầu báo lỗi đúng như thiết kế vì `supplier_payables` và `zz_archived_...` còn khoá ngoại, nên đã bổ sung danh sách.

**Cách lập lại danh sách:** `node scripts/purge-test-data-plan.mjs` (chỉ đọc `data.sql`).

CHƯA XÁC MINH: số dòng production hôm nay (danh sách dựa trên bản backup 2026-12-15, cần backup mới trước khi chạy); `supplier_payables` là công nợ NCC (tiền) nên anh duyệt riêng; chưa kiểm ứng dụng sau khi xoá.

---

# Danh sách bảng để duyệt xoá dữ liệu thử

Nguồn: C:\HNM_Backups\2026-12-15\data.sql (số dòng trong bản backup, không phải số liệu production hôm nay).

## A. Xoá (nhóm mặc định, trong script 20261216090000) — 31 bảng, 0 dòng
| Bảng | Dòng |
|---|---|
| `public.fefo_export_allocations` | 0 |
| `public.fefo_export_requests` | 0 |
| `public.hnm_batch_ingredients` | 0 |
| `public.hnm_batch_movements` | 0 |
| `public.hnm_batches` | 0 |
| `public.hnm_canteen_milestones` | 0 |
| `public.hnm_canteen_pos_reconciliations` | 0 |
| `public.hnm_canteen_shifts` | 0 |
| `public.hnm_delivery_batch_lines` | 0 |
| `public.hnm_delivery_batches` | 0 |
| `public.hnm_delivery_couriers` | 0 |
| `public.hnm_distribution_history` | 0 |
| `public.hnm_distribution_logs` | 0 |
| `public.hnm_handover_slips` | 0 |
| `public.hnm_hospital_invoice_items` | 0 |
| `public.hnm_hospital_invoices` | 0 |
| `public.hnm_hospital_payments` | 0 |
| `public.hnm_ingredient_requisitions` | 0 |
| `public.hnm_inventory_batches` | 0 |
| `public.hnm_inventory_transactions` | 0 |
| `public.hnm_leftover_meals` | 0 |
| `public.hnm_meal_adjustments` | 0 |
| `public.hnm_meal_distributions` | 0 |
| `public.hnm_meal_samples` | 0 |
| `public.hnm_po_items` | 0 |
| `public.hnm_production_inputs` | 0 |
| `public.hnm_purchase_order_items` | 0 |
| `public.hnm_stock_issue_items` | 0 |
| `public.hnm_stock_issues` | 0 |
| `public.hnm_stocktake_lines` | 0 |
| `public.supplier_payables` | 0 |

## B. Script cũ từng xoá, em KHÔNG xoá mặc định — anh quyết từng bảng (ATTP/audit trái chính sách lưu 12 tháng)
| Bảng | Dòng |
|---|---|
| `public.accounting_locks` | 0 |
| `public.accounting_periods` | 0 |
| `public.audit_logs` | 6924 |
| `public.ccp_soft_gate_overrides` | 0 |
| `public.daily_operating_costs` | 0 |
| `public.document_lines` | 0 |
| `public.document_metadata` | 0 |
| `public.documents` | 0 |
| `public.hnm_aidet_evaluations` | 0 |
| `public.hnm_approval_requests` | 0 |
| `public.hnm_attendance` | 0 |
| `public.hnm_attendance_locks` | 0 |
| `public.hnm_attendance_logs` | 0 |
| `public.hnm_audit_logs` | 0 |
| `public.hnm_bonus_fund_audit` | 0 |
| `public.hnm_bonus_payouts` | 0 |
| `public.hnm_candidates` | 0 |
| `public.hnm_ccp_logs` | 0 |
| `public.hnm_cooking_ccp_logs` | 0 |
| `public.hnm_correspondences` | 0 |
| `public.hnm_csat_actions` | 0 |
| `public.hnm_csat_corrections` | 0 |
| `public.hnm_csat_surveys` | 0 |
| `public.hnm_disciplinary_actions` | 0 |
| `public.hnm_documents_repository` | 0 |
| `public.hnm_food_cost_actions` | 0 |
| `public.hnm_food_cost_rca_submissions` | 0 |
| `public.hnm_food_cost_reports` | 0 |
| `public.hnm_food_safety_alerts` | 0 |
| `public.hnm_food_safety_incident_updates` | 0 |
| `public.hnm_food_safety_incidents` | 0 |
| `public.hnm_food_safety_logs` | 0 |
| `public.hnm_food_testing_logs` | 0 |
| `public.hnm_incidents` | 0 |
| `public.hnm_kpi_employee_scores` | 0 |
| `public.hnm_kpi_incidents` | 0 |
| `public.hnm_kpi_periods` | 0 |
| `public.hnm_kpi_sla_evaluations` | 0 |
| `public.hnm_management_report_changes` | 0 |
| `public.hnm_management_reports` | 0 |
| `public.hnm_overtime_requests` | 0 |
| `public.hnm_purchase_orders` | 2 |

## C. Có dữ liệu nhưng chưa phân loại (không nằm trong A, B, danh mục giữ) — anh quyết
| Bảng | Dòng |
|---|---|
| `public.hnm_kiosk_table_permissions` | 32 |
| `public.hnm_products` | 9 |
| `public.hnm_staff_profiles` | 10 |
| `public.hnm_station_audit_logs` | 61 |
| `public.hnm_station_login_attempts` | 11 |
| `public.hnm_station_sessions` | 10 |
| `public.ingredients` | 398 |
| `public.purchase_orders` | 2 |
| `public.sales_transactions` | 1 |
| `public.user_roles` | 14 |
| `public.users` | 10 |
| `zz_mock_backup_20261214.hnm_batches` | 137 |
| `zz_mock_backup_20261214.hnm_ingredient_requisitions` | 2 |
| `zz_mock_backup_20261214.hnm_inventory_batches` | 1 |
| `zz_mock_backup_20261214.hnm_meal_adjustments` | 70 |
| `zz_mock_backup_20261214.hnm_po_items` | 401 |
| `zz_mock_backup_20261214.hnm_purchase_order_items` | 3 |
| `zz_mock_backup_20261214.hnm_purchase_orders` | 27 |
| `zz_mock_backup_20261214.hnm_stock_receipt_items` | 1 |
| `zz_mock_backup_20261214.hnm_stock_receipts` | 1 |
| `zz_mock_backup_20261214.hnm_therapeutic_orders` | 1309 |
| `zz_mock_backup_20261214.production_batches` | 137 |
| `zz_mock_backup_20261214.purchase_orders` | 27 |
| `zz_mock_backup_20261214.sales_transactions` | 7 |

## Giữ cứng (tài khoản + danh mục nền): 34 bảng. Schema auth/storage không đụng.
