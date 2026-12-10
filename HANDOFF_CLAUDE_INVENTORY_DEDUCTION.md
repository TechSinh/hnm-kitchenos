# GÓI HANDOFF SANG CLAUDE — TRỪ TỒN KHO TẤT ĐỊNH (HNM KITCHENOS)

> Mục đích: dán toàn bộ file này vào Claude để Claude thiết kế/kiểm định cơ chế trừ kho.
> Người soạn: Hermes (đã đọc trực tiếp repo `/opt/data/projects/hnm-kitchenos`).
> Ngày: 2026-12-10. Trạng thái: CHỜ CLAUDE PHẢN BIỆN.

---

## 0. LUẬT CHƠI BẮT BUỘC (Claude phải tuân)

1. **Không bịa** tên bảng/cột/hàm. Chỉ dùng những gì liệt kê ở Mục 2. Thiếu thì ghi `[CHƯA CÓ DỮ LIỆU]`.
2. **Không chặn suất ăn bệnh nhân.** Mọi lỗi hành chính (thiếu PIN, lệch chứng từ) chỉ cảnh báo mềm. Chỉ chặn khi rủi ro ATTP (quá hạn, nghi nhiễm, sai mã bệnh lý) — và chỉ chặn đúng suất đó.
3. **Không dùng `SELECT ... FOR UPDATE` trên bảng không tồn tại.** Repo này KHÔNG có `branch_inventory`, KHÔNG có `branches`, KHÔNG có `inventory_ledger`.
4. Mọi migration phải **idempotent** (`create table if not exists`, `add column if not exists`, `do $$ ... to_regprocedure ... $$` khi revoke/grant).
5. Mọi hàm `security definer` phải có `set search_path = public` **và** phải `revoke all ... from public, anon` trước khi `grant execute ... to authenticated`.

---

## 1. BỐI CẢNH NGHIỆP VỤ

- Công ty CP TM Hoàng Nhật Minh (HNM), chuỗi F&B bệnh viện Bạch Mai Ninh Bình.
- Có **2 dòng hàng phải tách tuyệt đối**:
  - `RM/AC` — nguyên liệu bếp, định mức theo BOM, KHÔNG hiện trên POS.
  - `FB/RT/MD` — hàng bán lẻ POS, bán trực tiếp cho khách.
- POS chạy **offline-first**: IndexedDB outbox, sync lên Supabase khi có mạng. Vì vậy **trùng lặp request là chuyện bình thường**, không phải ngoại lệ.
- Giờ vàng nhập hàng hầm B1: 05:00–07:00 (tươi sống, đo nhiệt tâm) và 07:30–08:30 (đồ khô/hóa chất).
- Múi giờ tính toán: **UTC+7**.
- Dự án Supabase production: `kbdiptqwriexfdmepofr`.

---

## 2. SCHEMA THẬT ĐANG CHẠY (trích từ `supabase/migrations/`, đã đọc)

### 2.1 `public.ingredients` — danh mục nguyên liệu
```
ingredient_id     text primary key        -- KHÓA CHÍNH LÀ TEXT, không phải UUID
ingredient_code   text unique
item_name         text not null
ingredient_name   text
standard_price    numeric(14,2) default 0
import_price      numeric(14,2)
unit              text not null default 'kg'
unit_of_measure   text
stock_quantity    numeric(14,3) default 0   -- tồn kho mức nguyên liệu (KHÔNG theo chi nhánh)
created_at, updated_at timestamptz
```
Trigger `sync_ingredient_names()` tự điền `ingredient_code/ingredient_name/import_price/unit_of_measure` nếu null.

### 2.2 `public.inventory_batches` — tồn theo LÔ (FEFO)
```
id            uuid primary key default gen_random_uuid()
batch_code    text unique
ingredient_id text references public.ingredients(ingredient_id) on delete restrict
qty           numeric(14,3) not null default 0 CHECK (qty >= 0)
expiry_date   date
unit_cost     numeric(14,2) default 0
received_at   timestamptz not null default now()
created_at    timestamptz
```

### 2.3 `public.stock_exports` — phiếu xuất kho
```
id uuid pk | export_code text unique | export_date date | export_type text default 'INTERNAL_B1'
notes text | items jsonb default '[]' | created_by uuid references auth.users(id) | created_at
```

### 2.4 `public.sales_transactions` — giao dịch POS
```
id uuid pk
transaction_code  text unique
items_json        jsonb not null default '[]'
method            text check (method in ('CASH','QR_TRANSFER'))
total_gross_amount numeric(14,2) check >= 0
amount_collected   numeric(14,2) check >= 0
customer_type     text default 'RETAIL'
status            text default 'COMPLETED'
floor             smallint
location          text
created_by        uuid references auth.users(id)
created_at        timestamptz
```

### 2.5 `public.dishes` + BOM
```
public.dishes: id uuid pk, dish_id uuid unique, name, dish_name,
               standard_price numeric(14,2), cost_price numeric(14,2),
               category, status default 'ACTIVE'

public.dish_bom_versions: id uuid pk, dish_id uuid references dishes(id),
               version int, status in ('DRAFT','APPROVED','SUPERSEDED'),
               create_key uuid unique, approval_key uuid unique,
               UNIQUE(dish_id, version)
               + unique index: 1 bản APPROVED / 1 dish

public.dish_bom_items: bom_version_id uuid references dish_bom_versions(id),
               ingredient_id uuid references ingredients(ingredient_id),
               quantity_per_serving numeric(18,6) check > 0,
               unit text, waste_percent numeric(18,6) check >= 0
               PK (bom_version_id, ingredient_id)
```

> ⚠️ **ĐIỂM CẦN CLAUDE XÁC NHẬN:** `dish_bom_items.ingredient_id` khai báo `uuid` trong `20261109007000_dish_bom_versions.sql`, nhưng MỌI câu JOIN trong migration lại nối `dish_bom_items.ingredient_id = ingredients.ingredient_id` (kiểu `text`) và vẫn chạy — nghĩa là đã có migration sau đổi kiểu, HOẶC ràng buộc uuid chưa từng có hiệu lực. **Chưa xác minh trên DB sống.** Claude phải nêu rõ: nếu kiểu chưa đồng nhất thì đây là bom nổ chậm khi thêm FK mới.

### 2.5b **ĐÃ CÓ SẴN cơ chế FEFO + idempotency — Claude KHÔNG được viết lại từ đầu**
```
public.fn_process_export_fefo_v2(
  p_idempotency_key uuid, p_export_code text, p_export_date date,
  p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]
) returns uuid language plpgsql security definer set search_path = public, pg_temp
```
Đã `revoke all ... from public, anon` + `grant execute ... to authenticated` đúng chuẩn.
⇒ Trước khi thiết kế hàm mới, Claude phải trả lời: **có cần hàm mới không, hay chỉ cần mở rộng hàm này?** Nếu cần mới, phải giải thích vì sao `fn_process_export_fefo_v2` không đáp ứng được.

### 2.6 RPC đã tồn tại (KHÔNG tạo trùng tên)
```
fn_process_export, fn_process_export_fefo_v2, fn_process_export_fefo_internal
fn_transfer_stock, fn_create_issues_from_allocation, fn_kiosk_warehouse_confirm_issue
fn_create_stocktake_draft, fn_save_stocktake_counts, fn_submit_stocktake,
fn_approve_stocktake, fn_approve_stocktake_session
fn_create_dish_bom, fn_create_dish_bom ...
```

### 2.7 **KHÔNG TỒN TẠI** (grep 0 kết quả trên toàn repo)
```
inventory_ledger · branch_inventory · branches · stock_movements
```

---

## 3. ĐỀ XUẤT CỦA GEMINI (bản cần phản biện)

Gemini đề nghị mô hình 4 bảng mới: `branches`, `ingredients` (UUID), `branch_inventory`, `inventory_ledger` + RPC `deduct_inventory_batch(...)` dùng `FOR UPDATE` sắp theo `ingredient_id`, `idempotency_key` dạng TEXT, `UNIQUE(idempotency_key, ingredient_id)`.

### 3.1 Sáu lỗi/khoảng trống xác định được (đối chiếu schema thật ở Mục 2)

| # | Vấn đề | Mức độ |
|---|---|---|
| 1 | **Đổi khóa chính `ingredients.id` sang UUID** — phá vỡ `inventory_batches.ingredient_id (text)`, `dish_bom_items`, `hnm_po_items` (FK vào `ingredient_id` dạng TEXT như `BGV091`). Không thể áp dụng nguyên bản. | CHẶN |
| 2 | **Thêm chiều `branch_id`** — mô hình thật hiện chưa có chi nhánh ở mức tồn kho; thêm bây giờ là migration dữ liệu lớn, chưa có yêu cầu nghiệp vụ. | CHẶN |
| 3 | **Bỏ qua tồn theo LÔ (`inventory_batches`)** — trừ ở mức nguyên liệu mà không phân bổ lô thì mất FEFO, hết hạn không kiểm soát được. Đây là rủi ro ATTP, không phải thẩm mỹ. | CAO |
| 4 | **`GRANT EXECUTE ... TO authenticated` nhưng KHÔNG `REVOKE ... FROM public, anon`** — PostgreSQL cấp EXECUTE cho PUBLIC mặc định khi tạo hàm ⇒ anon gọi được. Lỗ hổng thật. | CAO |
| 5 | **Kiểm trùng bằng `SELECT EXISTS` không chống được race đồng thời.** Hai request cùng `idempotency_key` chạy song song đều qua bước check trước khi bên nào INSERT; bên thua sẽ nổ lỗi unique constraint (exception) chứ không trả về `duplicate_ignored` như thiết kế. Chỉ đúng cho retry SAU khi đã commit. | TRUNG |
| 6 | **Hai nguồn sự thật tồn kho**: cập nhật `branch_inventory` mà không đồng bộ `ingredients.stock_quantity` và `inventory_batches.qty` ⇒ lệch số liệu ngay từ ngày đầu. | CAO |

---

## 4. VIỆC CLAUDE PHẢI LÀM (đầu ra yêu cầu)

Thiết kế lại **trên đúng schema hiện có**, không tạo bảng chi nhánh, không đổi kiểu khóa:

1. **Bảng sổ cái** `inventory_ledger` (đề xuất cột tối thiểu) — chứng minh được `SUM(delta_qty)` khớp tồn hiện tại.
2. **RPC trừ kho** theo lô FEFO, chữ ký cụ thể, nêu rõ:
   - Cách khóa dòng chống deadlock (thứ tự khóa tất định).
   - Cách chống trùng **cả khi đồng thời** (không chỉ tuần tự).
   - Cách xử lý khi một lô không đủ ⇒ có được phép cộng dồn nhiều lô trong cùng một món không?
   - Xử lý `waste_percent` trong `dish_bom_items` — trừ có nhân hệ số hao hụt hay không, và ai quyết.
3. **Câu SQL kiểm chứng** đối soát `ledger` ↔ `ingredients.stock_quantity` ↔ `SUM(inventory_batches.qty)`.
4. **Bảng rủi ro**: mỗi rủi ro + cách phát hiện + cách khôi phục.
5. Nêu rõ chỗ nào **không thể quyết** vì thiếu dữ liệu nghiệp vụ, ghi `[CẦN XÁC NHẬN]`.

### Định dạng trả về
- Kết luận trước, tối đa 2 dòng.
- Mã SQL đầy đủ, **không cắt**, không `-- ... phần còn lại giữ nguyên ...`.
- Cuối cùng: 1 bảng "chỗ nào tôi chắc / chỗ nào tôi mỏng" — tự kiểm toán, không tô hồng.

---

## 5. BẰNG CHỨNG ĐÃ KIỂM / CHƯA KIỂM

**Đã kiểm trực tiếp trong session này:**
- 100 file migration tồn tại trong `supabase/migrations/`.
- Nội dung `create table` của `ingredients`, `inventory_batches`, `stock_exports`, `sales_transactions`, `dishes`, `dish_bom_versions`, `dish_bom_items` (Mục 2 đọc nguyên văn).
- `grep -rniE 'inventory_ledger|stock_movements'` trên toàn repo (sql/ts/tsx/md) ⇒ **0 kết quả**.

**CHƯA XÁC MINH:**
- Kiểu thật của `dish_bom_items.ingredient_id` trên DB sống (mâu thuẫn Mục 2.5).
- Row count của `ingredients`, `inventory_batches` trên production.
- Việc migration đã apply đủ lên `kbdiptqwriexfdmepofr` hay chưa.
