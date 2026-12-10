# CLAUDE.md — HNM KitchenOS

Đọc hết file này TRƯỚC khi grep, trước khi đọc file, trước khi viết SQL.
Toàn bộ schema dưới đây đã được xác minh bằng cách đọc trực tiếp `supabase/migrations/`.
**Không cần đi tìm lại. Không được bịa thêm bảng/cột ngoài danh sách này.**

---

## 1. QUY TẮC XUẤT KẾT QUẢ (quan trọng nhất)

Bạn đang bị dừng giữa chừng vì đốt hết lượt vào việc tìm file. Đừng lặp lại:

- **Tối đa 3 lượt tool.** Sau đó phải viết câu trả lời.
- **Luôn ghi kết quả ra file** `CLAUDE_ANSWER.md` ở gốc repo, rồi in một dòng `ĐÃ GHI: CLAUDE_ANSWER.md`. Chat có thể nuốt chữ, file thì không.
- Không grep lan man. Mọi thứ cần biết về schema đã có ở Mục 3.
- Không chạy `npm run build` / `npm test` trừ khi được yêu cầu rõ.
- Không bao giờ apply migration lên production. Chỉ viết file trong `supabase/migrations/`.

---

## 2. BỐI CẢNH

- Công ty CP TM Hoàng Nhật Minh — chuỗi F&B Bệnh viện Bạch Mai Ninh Bình.
- Stack: React 18 + Vite + TS, Supabase (`kbdiptqwriepfdmepofr`), Vercel.
- **2 dòng hàng tách tuyệt đối:** `RM/AC` (nguyên liệu bếp, theo BOM, KHÔNG hiện POS) vs `FB/RT/MD` (bán lẻ POS).
- **POS offline-first** (IndexedDB outbox) ⇒ request trùng là bình thường, idempotency phải chống được cả khi **đồng thời**.
- Múi giờ tính toán: **UTC+7**.
- 3 kho: `Hầm B1`, `Kho SOP`, `Kho chia suất`.

---

## 3. SCHEMA THẬT (đã xác minh, không đoán)

### ingredients
```
ingredient_id    -- text PK ở 20261107001800, ĐÃ MIGRATE sang uuid (20261107110000 + 20261109048000)
ingredient_code  text UNIQUE
item_name        text NOT NULL
ingredient_name  text
standard_price   numeric(14,2) DEFAULT 0
import_price     numeric(14,2)
unit             text NOT NULL DEFAULT 'kg'
unit_of_measure  text
stock_quantity   numeric(14,3) DEFAULT 0   -- tổng tồn, KHÔNG theo chi nhánh
created_at, updated_at timestamptz
```
Trigger `sync_ingredient_names()` tự điền code/name/price/unit nếu null.

### inventory_batches — tồn theo LÔ (FEFO)
```
id           uuid PK DEFAULT gen_random_uuid()
batch_code   text UNIQUE
ingredient_id            -- text ban đầu, đã migrate uuid; FK → ingredients
qty          numeric(14,3) NOT NULL DEFAULT 0 CHECK (qty >= 0)
expiry_date  date
unit_cost    numeric(14,2) DEFAULT 0
received_at  timestamptz NOT NULL DEFAULT now()
created_at   timestamptz
warehouse    text          -- thêm sau; nhận 'Hầm B1'|'Kho SOP'|'Kho chia suất'
```
**KHÔNG có** cột `quantity_remaining`.

### stock_exports — phiếu xuất kho
```
id, export_code text UNIQUE, export_date date,
export_type text DEFAULT 'INTERNAL_B1', notes text,
items jsonb DEFAULT '[]', created_by uuid, created_at,
total_value numeric(14,2) NOT NULL DEFAULT 0
```

### sales_transactions — giao dịch POS
```
id uuid PK, transaction_code text UNIQUE, items_json jsonb,
method text CHECK IN ('CASH','QR_TRANSFER'),
total_gross_amount numeric(14,2) CHECK >= 0,
amount_collected numeric(14,2) CHECK >= 0,
customer_type text DEFAULT 'RETAIL', status text DEFAULT 'COMPLETED',
floor smallint, location text, created_by uuid, created_at,
idempotency_key, idempotency_payload jsonb, pos_device_id uuid
```

### dishes / BOM
```
dishes: id uuid PK, dish_id uuid UNIQUE, name, dish_name,
        standard_price, cost_price, category, status DEFAULT 'ACTIVE'

dish_bom_versions: id uuid PK, dish_id uuid FK, version int,
        status IN ('DRAFT','APPROVED','SUPERSEDED'),
        create_key uuid UNIQUE, approval_key uuid UNIQUE, UNIQUE(dish_id,version)
        + unique index: chỉ 1 bản APPROVED / dish

dish_bom_items: bom_version_id uuid FK, ingredient_id uuid FK,
        quantity_per_serving numeric(18,6) CHECK > 0,
        unit text, waste_percent numeric(18,6) CHECK >= 0,
        PK (bom_version_id, ingredient_id)
```

### Sổ cái FEFO (đây là "ledger" thật của hệ thống)
```
fefo_export_requests:    idempotency_key uuid PK, created_by, export_id,
                         export_code, export_date, export_type, notes,
                         warehouses text[], items jsonb
fefo_export_allocations: export_id, batch_id, ingredient_id, quantity,
                         unit_cost, expiry_date, PK(export_id, batch_id)
```

---

## 4. RPC ĐANG SỐNG — KHÔNG TẠO TRÙNG TÊN

```
fn_process_export_fefo_v2(p_idempotency_key uuid, p_export_code text,
    p_export_date date, p_export_type text, p_notes text,
    p_items jsonb, p_warehouses text[]) RETURNS uuid
fn_process_export_fefo_internal(...)   -- thân thật, đã revoke khỏi authenticated
fn_create_pos_transaction(p_catalog_source, p_items, p_method, p_amount_collected,
    p_customer_type, p_floor, p_location, p_origin_user_id, p_idempotency_key) RETURNS uuid
fn_create_pos_transaction_device(... , p_device_id uuid, p_device_secret text) RETURNS uuid

fn_transfer_stock · fn_consume_batch · fn_issue_ingredient_batch
fn_create_stocktake_draft · fn_save_stocktake_counts · fn_submit_stocktake
fn_approve_stocktake · fn_create_dish_bom · fn_cancel_stock_issue
fn_kiosk_warehouse_confirm_issue · fn_prepare_therapeutic_orders_bom_fefo
```

**Mẫu chuẩn của repo** (bắt chước, đừng phát minh):
```sql
create or replace function public.fn_x(...)
returns ... language plpgsql
security definer set search_path = public, pg_temp
as $$ ... $$;

revoke all on function public.fn_x(<kiểu cụ thể>) from public, anon;
grant execute on function public.fn_x(<kiểu cụ thể>) to authenticated;
```
Khi revoke/grant trong migration sửa hàm cũ, **phải guard**:
```sql
do $$ begin
  if to_regprocedure('public.fn_x(uuid,text,jsonb)') is not null then
    execute 'revoke all on function public.fn_x(uuid,text,jsonb) from public, anon';
  end if;
end $$;
```

Chống trùng đồng thời — dùng đúng mẫu này, đừng dùng `SELECT EXISTS`:
```sql
perform pg_advisory_xact_lock(73, hashtext(p_idempotency_key::text));
```

---

## 5. TUYỆT ĐỐI KHÔNG TỒN TẠI (grep trên toàn repo = 0)

```
inventory_ledger · branch_inventory · branches · stock_movements
purchase_lots · dish_recipes · quantity_remaining · posCheckout
fn_create_pos_order · fn_deduct_stock_consumption · fn_process_stock_export
```
Nếu ai đó (kể cả tài liệu handoff) nhắc các tên này → đó là **đề xuất**, không phải hiện trạng. Nói rõ điều đó, đừng viết migration dựa trên chúng.

---

## 6. LỖI ĐÃ BIẾT — ĐỪNG PHÁT HIỆN LẠI, ĐỪNG SỬA SAI HƯỚNG

1. **POS bán hàng KHÔNG trừ kho.** `fn_create_pos_transaction` (232 dòng) và `fn_create_pos_transaction_device` (65 dòng) có **0** tham chiếu `stock_quantity` / `inventory_batches` / `fefo`. Không có trigger nào trên `sales_transactions`. Đây là lỗ hổng thật, đã xác minh — không cần kiểm lại.
2. **`p_export_type`** chỉ nhận `INTERNAL_B1 | TRANSFER_T1 | TRANSFER_T4 | WASTE`. Không có loại cho bán hàng.
3. **5 migration đang clamp tồn về 0** bằng `greatest(coalesce(stock_quantity,0) - x, 0)`:
   `20261107003600`, `20261107003900`, `20261107004100`, `20261108004000`, `20261108005000`.
   Nghĩa là trừ âm bị nuốt lặng lẽ. Muốn phát hiện thất thoát thì phải bỏ clamp + `raise exception` — nhưng đây là **thay đổi hành vi**, phải hỏi trước.
4. **Không có ràng buộc** `stock_quantity = SUM(inventory_batches.qty)`. Hai nguồn sự thật, lệch là chuyện sẽ xảy ra.

---

## 7. RÀO CHẮN NGHIỆP VỤ (không được vi phạm)

1. **Không chặn suất ăn bệnh nhân.** Lỗi hành chính (thiếu PIN, lệch chứng từ) → chỉ cảnh báo mềm, vẫn giao. Chỉ chặn khi rủi ro ATTP (quá hạn / nghi nhiễm / sai mã bệnh lý), và **chặn đúng suất đó**, có phương án thay thế.
2. Không dùng "phạt tiền" / "cắt lương" như biện pháp kỷ luật.
3. Dữ liệu bệnh nhân: chỉ dùng mã ẩn danh (Nghị định 13/2023).
4. Migration phải idempotent: `create table if not exists`, `add column if not exists`.
5. **Không đổi kiểu khóa chính** của `ingredients` / `ingredient_id` — đã migrate đúng rồi, đổi nữa là phá FK toàn hệ.
6. Không mở quyền `anon` để "cho chạy được".

---

## 8. ĐỊNH DẠNG CÂU TRẢ LỜI

- Kết luận trước, tối đa 2 dòng.
- SQL **đầy đủ, không cắt**. Cấm `-- ... phần còn lại giữ nguyên ...`.
- Tên file/hàm/bảng nêu ra phải có bằng chứng (đường dẫn + dòng). Không nhớ thì grep 1 lần, đừng đoán.
- Kết thúc bằng bảng tự kiểm toán: **chắc / mỏng / dễ vỡ ở production**.
- Chỗ nào thiếu dữ liệu nghiệp vụ → ghi `[CẦN XÁC NHẬN]`, không tự chọn.
- Không nịnh. Sai thì nói thẳng, kèm lý do.

---

## 9. LỆNH HỮU ÍCH

```bash
# Kiểm migration chạy được (bắt buộc trước khi báo "an toàn")
npm run check:migrations

# Liệt kê RPC đang có
grep -rhoiE "create or replace function public\.[a-z0-9_]+" supabase/migrations | sort -u

# Xem thân một hàm
grep -rn -A60 "function public.fn_x" supabase/migrations | head -70
```
