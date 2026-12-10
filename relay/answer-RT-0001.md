# Trả lời RT-0001

**Kết luận:** RPC trừ kho FEFO đã có sẵn, không viết lại. Đó là `fn_process_export_fefo_v2` (vỏ phân quyền) gọi `fn_process_export_fefo_internal` (thân thật), trong `supabase/migrations/20261109009000_fefo_export_v2.sql:21-152`.

## 1. Chữ ký hàm đầy đủ (đang sống)

```sql
fn_process_export_fefo_v2(
  p_idempotency_key uuid, p_export_code text, p_export_date date,
  p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]
) returns uuid  -- security definer, set search_path = public, pg_temp
```

Bản nội bộ `fn_process_export_fefo_internal` cùng chữ ký, đã `revoke` khỏi `public, anon, authenticated`; chỉ v2 được `grant execute` cho `authenticated`. Vỏ v2 chặn role ngoài `ADMIN|CHEF|WAREHOUSE` và `auth.uid() is null`.

## 2. Chống trùng khi đồng thời

`20261109009000_fefo_export_v2.sql:80` dùng đúng mẫu:

```sql
perform pg_advisory_xact_lock(73, hashtext(p_idempotency_key::text));
select * into previous from public.fefo_export_requests where idempotency_key = p_idempotency_key;
```

Khóa advisory theo key là thứ chống được cả race đồng thời; `SELECT EXISTS` thì không. Đang đúng, giữ nguyên. Khi trùng key, hàm so payload chuẩn hóa và `raise` nếu lệch — đúng ý idempotency.

## 3. Thứ tự khóa chống deadlock

- Ingredient: duyệt theo `order by ingredient_id` (khối `normalized`, dòng 68-78), rồi `for update` từng dòng `ingredients` (.99).
- Batch: trong mỗi ingredient, `order by expiry_date asc nulls last, received_at asc nulls last, id asc ... for update` (.104-109).
- Hai tài nguyên khóa theo thứ tự cố định ID-tăng → hai phiếu xuất đồng thời không thể bắt chéo nhau.
- **Rủi ro còn lại:** nếu RPC khác (`fn_transfer_stock`, `fn_issue_ingredient_batch`, ...) khóa `inventory_batches` trước rồi mới `ingredients`, sẽ deadlock với hàm này. Muốn tuyệt đối an toàn: mọi RPC chạm cùng hai bảng phải cùng thứ tự `ingredients → inventory_batches`. [CẦN XÁC NHẬN] khi audit các hàm kia.

## 4. Một lô không đủ tồn — có cộng dồn nhiều lô

Có. `.105-119`: `taken := least(remaining, batch.qty)`, trừ lô, ghi `fefo_export_allocations`, giảm `remaining`, lặp tới khi `remaining <= 0`. Hết lô mà vẫn thiếu → `raise exception 'Không đủ tồn lô khả dụng FEFO...'`, cả transaction rollback, không trừ dở. Không clamp về 0 (khác 5 migration cũ ở CLAUDE.md §6.3) — đây là hành vi đúng, không sửa.

Lưu ý: lô quá hạn bị **bỏ qua** khi chọn (`expiry_date is null or expiry_date >= greatest(current_date, p_export_date)`), không báo. Thực phẩm quá hạn vẫn nằm trong bảng, chỉ không được xuất.

## 5. waste_percent có nhân khi trừ không

**Không, ở tầng FEFO không có waste_percent.** Nó được nhân ở tầng BOM sinh yêu cầu xuất, tại `supabase/migrations/20261109010000_therapeutic_bom_fefo.sql:155`:

```sql
amount := cardinality(orders) * ingredient.quantity_per_serving * (1 + ingredient.waste_percent / 100);
```

Tức là số trừ kho đã bao gồm hao hụt trước khi vào FEFO. Không nhân lần thứ hai. Export tay (INTERNAL_B1/TRANSFER/WASTE) cũng không đụng waste_percent — số lượng do người lập phiếu nhập.

## 6. Điều ticket chưa nói nhưng quan trọng

- RPC này **chỉ** dùng cho phiếu xuất kho; `p_export_type` chỉ nhận `INTERNAL_B1|TRANSFER_T1|TRANSFER_T4|WASTE` (CLAUDE.md §6.2). Không có loại cho bán POS.
- POS bán hàng **vẫn không trừ kho** (CLAUDE.md §6.1). Muốn nối POS vào FEFO phải thêm export type mới + quyết định ai chịu trách nhiệm — **thay đổi hành vi, cần hỏi trước**, không tự thêm.
- `stock_quantity` trừ riêng (.119) và `inventory_batches.qty` trừ riêng; không có ràng buộc hai bên bằng nhau (CLAUDE.md §6.4). Hàm này giữ được tạm ổn vì cùng transaction khóa ingredient trước, nhưng dữ liệu cũ lệch vẫn tồn tại.

## Tự kiểm toán

| | Đánh giá |
|---|---|
| Idempotency đồng thời | **Chắc** — advisory xact lock + PK `fefo_export_requests` |
| FEFO & cộng dồn nhiều lô | **Chắc** — expiry → received_at → id, `for update` |
| Thứ tự khóa nội bộ hàm | **Chắc** |
| Thứ tự khóa với RPC khác | **Mỏng** — chưa audit chéo `fn_transfer_stock`/`fn_issue_ingredient_batch` |
| Đồng bộ `stock_quantity` ↔ `SUM(batch.qty)` | **Dễ vỡ ở production** — không ràng buộc, chỉ tin nhau qua khóa dòng |
| POS trừ kho | **Không tồn tại** — ngoài phạm vi ticket |
