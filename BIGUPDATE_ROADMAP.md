# BIGUPDATE_ROADMAP — HNM KitchenOS (Production)

Tạo lúc: 2026-12-11. Mục tiêu: tối ưu toàn bộ dự án, khắc phục lỗ hổng tài chính/kho, chống trùng đồng thời, viết test nghiệp vụ.

## Quy tắc tuân thủ
- Không apply migration lên production trực tiếp. Chỉ viết file trong `supabase/migrations/`.
- Không chạy `npm run build` / `npm test` trừ khi được yêu cầu rõ.
- Với mỗi thay đổi: ghi kết quả vào `CLAUDE_ANSWER.md`.

## Ưu tiên 1: Lỗ hổng tài chính — POS không trừ kho (CẢNH BÁO CAO)

1.1 `fn_create_pos_transaction` — thêm logic trừ kho FEFO theo đúng pattern advisory lock
1.2 `fn_create_pos_transaction_device` — kế thừa từ #1.1 (goi trực tiếp)
1.3 Ghi vào `sales_transactions.items_json` chưa đủ; cần ghi `inventory_batches.qty` và `fefo_export_requests`

## Ưu tiên 2: 2 migration P0 treo trên main (chưa review)

2.1 `20261211090000_p0_idempotency_po_leftover.sql` — xem nội dung, verify
2.2 `20261211120000_approval_requests_professional.sql` — xem nội dung, verify

## Ưu tiên 3: E2E chưa chạy

3.1 Cài Playwright browser (`~/.cache/ms-playwright` rỗng)
3.2 Chạy 10 spec E2E

## Ưu tiên 4: Thêm test nghiệp vụ (vùng rủi ro cao nhất)

4.1 Test tính tiền POS + làm tròn VND
4.2 Test tồn kho FEFO (LIFO/FEFO, hết hạn)
4.3 Test RLS đa tenant (3 kho: Hầm B1 / Kho SOP / Kho chia suất)
4.4 Test đồng bộ khi mất mạng (offline-first outbox)

## Ưu tiên 5: Cleanup infra

5.1 Xoá/gộp workflow `test.yml` cũ (gọi gemini-analyze mỗi ngày 07:30 → tốn phí)
5.2 Cài `.husky/pre-push` hook local
5.3 Xoá `.env.test` có `SUPABASE_SERVICE_ROLE_KEY` hoặc disable

## Ưu tiên 6: Constraint nhất quán kho

6.1 Thêm ràng buộc `stock_quantity = SUM(inventory_batches.qty)` hoặc trigger kiểm tra

## Ưu tiên 7: Verify toàn bộ

7.1 Chạy gate `node qa/gate.mjs` → 5/5 XANH
7.2 Ghi kết quả vào `CLAUDE_ANSWER.md`

---
**Trạng thái:** Chưa bắt đầu thực thi
**Quy tắc an toàn:** Mọi migration mới chỉ viết file `.sql`, không apply lên DB thực.