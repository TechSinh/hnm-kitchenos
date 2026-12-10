# RT-0001 — Viết RPC trừ kho FEFO cho HNM KitchenOS. Đọc CLAUDE.md mục 3 và 4 trước khi viết

## STATUS
`CHỜ HERMES`

## CẬP NHẬT CUỐI
2026-12-11 00:12

## VIỆC CẦN LÀM
Viết RPC trừ kho FEFO cho HNM KitchenOS. Đọc CLAUDE.md mục 3 và 4 trước khi viết. Yêu cầu: chữ ký hàm đầy đủ; chống trùng CẢ KHI ĐỒNG THỜI (dùng pg_advisory_xact_lock, không dùng SELECT EXISTS); thứ tự khóa dòng chống deadlock; xử lý khi 1 lô không đủ tồn (có cộng dồn nhiều lô không); waste_percent có nhân khi trừ không. Ghi câu trả lời vào relay/answer-<id>.md rồi chạy lệnh answer.

---

---

### Claude Code — 2026-12-11 00:12

Tôi đã ghi xong câu trả lời vào `relay/answer-RT-0001.md`. Bước chạy `relay.py answer` bị chặn bởi bộ kiểm tra lệnh (không thể xác minh nội dung `$(cat ...)` trích dẫn), nên tôi chưa đăng lên ticket.

Cần xác nhận: chạy lệnh đăng câu trả lời?

```bash
python3 scripts/relay.py answer RT-0001 "$(cat relay/answer-RT-0001.md)"
```

Lưu ý về nội dung trả lời: theo repo, RPC trừ kho FEFO **đã có** (`fn_process_export_fefo_v2` → `fn_process_export_fefo_internal`, trong `supabase/migrations/20261109009000_fefo_export_v2.sql`), nên không cần viết mới. Đó là kết luận chính đã ghi vào file.

- **Chống trùng đồng thời:** đúng — `pg_advisory_xact_lock(73, hashtext(key))` tại `20261109009000:80`.
- **Đủ tồn:** có cộng dồn nhiều lô, thiếu thì `raise`, không clamp.
- **Thứ tự khóa:** `ingredients` theo `ingredient_id`, batch theo `expiry_date → received_at → id`, đều `for update`.
- **waste_percent:** không nhân ở FEFO; đã nhân ở tầng BOM (`20261109010000:155`).
- **Điểm mỏng:** chưa audit thứ tự khóa chéo với các RPC khác; `stock_quantity` và `SUM(batch.qty)` không ràng buộc nhau; POS bán hàng vẫn không trừ kho.
