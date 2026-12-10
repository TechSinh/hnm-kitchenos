Bạn là kỹ sư PostgreSQL/Supabase cấp cao. Nhiệm vụ: thiết kế cơ chế trừ tồn kho nguyên liệu an toàn cho hệ thống HNM KitchenOS (F&B bệnh viện), dựa trên SCHEMA THẬT dưới đây. Không được bịa bảng/cột ngoài danh sách này.

=== SCHEMA THẬT (đã đọc từ supabase/migrations/) ===

public.ingredients
  ingredient_id text PRIMARY KEY   -- KHÓA TEXT, KHÔNG PHẢI UUID
  ingredient_code text UNIQUE
  item_name text NOT NULL
  ingredient_name text
  standard_price numeric(14,2) DEFAULT 0
  import_price numeric(14,2)
  unit text NOT NULL DEFAULT 'kg'
  unit_of_measure text
  stock_quantity numeric(14,3) DEFAULT 0   -- tồn mức nguyên liệu, KHÔNG có chi nhánh
  created_at, updated_at timestamptz

public.inventory_batches        -- tồn theo LÔ, FEFO
  id uuid PK DEFAULT gen_random_uuid()
  batch_code text UNIQUE
  ingredient_id text REFERENCES public.ingredients(ingredient_id) ON DELETE RESTRICT
  qty numeric(14,3) NOT NULL DEFAULT 0 CHECK (qty >= 0)
  expiry_date date
  unit_cost numeric(14,2) DEFAULT 0
  received_at timestamptz NOT NULL DEFAULT now()
  created_at timestamptz

public.stock_exports            -- phiếu xuất kho
  id uuid PK | export_code text UNIQUE | export_date date
  export_type text DEFAULT 'INTERNAL_B1' | notes text
  items jsonb DEFAULT '[]' | created_by uuid REFERENCES auth.users(id) | created_at

public.sales_transactions       -- giao dịch POS
  id uuid PK | transaction_code text UNIQUE | items_json jsonb DEFAULT '[]'
  method text CHECK (method IN ('CASH','QR_TRANSFER'))
  total_gross_amount numeric(14,2) CHECK >= 0
  amount_collected numeric(14,2) CHECK >= 0
  customer_type text DEFAULT 'RETAIL' | status text DEFAULT 'COMPLETED'
  floor smallint | location text | created_by uuid | created_at timestamptz

public.dishes
  id uuid PK | dish_id uuid UNIQUE | name text | dish_name text
  standard_price numeric(14,2) | cost_price numeric(14,2) | category text
  status text DEFAULT 'ACTIVE'

public.dish_bom_versions
  id uuid PK | dish_id uuid REFERENCES dishes(id) | version int
  status text CHECK IN ('DRAFT','APPROVED','SUPERSEDED')
  create_key uuid UNIQUE | approval_key uuid UNIQUE | UNIQUE(dish_id, version)
  -- unique index: chỉ 1 bản APPROVED / 1 dish

public.dish_bom_items
  bom_version_id uuid REFERENCES dish_bom_versions(id)
  ingredient_id  (khai báo uuid, nhưng mọi JOIN đang nối với ingredients.ingredient_id kiểu text)
  quantity_per_serving numeric(18,6) CHECK > 0
  unit text | waste_percent numeric(18,6) CHECK >= 0
  PRIMARY KEY (bom_version_id, ingredient_id)

=== KHÔNG TỒN TẠI trong repo (grep 0 kết quả) ===
inventory_ledger · branch_inventory · branches · stock_movements

=== ĐÃ CÓ SẴN, KHÔNG ĐƯỢC VIẾT LẠI TỪ ĐẦU ===
public.fn_process_export_fefo_v2(
  p_idempotency_key uuid, p_export_code text, p_export_date date,
  p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
-- đã revoke all from public, anon + grant execute to authenticated
Các RPC khác đang sống: fn_process_export, fn_transfer_stock,
fn_create_issues_from_allocation, fn_kiosk_warehouse_confirm_issue,
fn_create_stocktake_draft, fn_save_stocktake_counts, fn_submit_stocktake,
fn_approve_stocktake, fn_create_dish_bom

=== RÀO CHẮN BẮT BUỘC ===
1. Không chặn suất ăn bệnh nhân. Lỗi hành chính (thiếu PIN, lệch chứng từ) CHỈ cảnh báo mềm. Chỉ chặn khi rủi ro ATTP (quá hạn/nghi nhiễm/sai mã bệnh lý), và chặn đúng suất đó.
2. Tách 2 dòng hàng: RM/AC (nguyên liệu bếp, theo BOM, không hiện POS) vs FB/RT/MD (bán lẻ POS).
3. POS offline-first (IndexedDB outbox) ⇒ request trùng là bình thường, phải idempotent thật.
4. Migration phải idempotent: create table if not exists / add column if not exists / guard to_regprocedure khi revoke-grant.
5. Mọi hàm security definer: SET search_path = public, và phải REVOKE ALL FROM public, anon TRƯỚC khi GRANT EXECUTE TO authenticated.
6. Múi giờ tính toán: UTC+7.

=== VIỆC CẦN LÀM ===
1. Có cần bảng sổ cái inventory_ledger không? Nếu có: cột tối thiểu + chứng minh SUM(delta_qty) khớp tồn hiện tại. Nếu không: giải thích vì sao inventory_batches + stock_exports đã đủ.
2. Thiết kế RPC trừ kho theo lô FEFO. Nêu rõ:
   - Chữ ký hàm đầy đủ
   - Thứ tự khóa dòng chống deadlock (phải tất định)
   - Chống trùng CẢ KHI ĐỒNG THỜI (không chỉ retry tuần tự) — cách cụ thể
   - Một món cần 0.3kg mà lô đầu chỉ còn 0.1kg: có cộng dồn nhiều lô trong cùng transaction không?
   - waste_percent trong dish_bom_items: có nhân hệ số hao hụt khi trừ không? Ai quyết định?
3. Câu SQL đối soát 3 chiều: ledger ↔ ingredients.stock_quantity ↔ SUM(inventory_batches.qty)
4. Bảng rủi ro: rủi ro / cách phát hiện / cách khôi phục
5. Chỗ nào không thể quyết vì thiếu dữ liệu nghiệp vụ → ghi [CẦN XÁC NHẬN], không tự chọn.

=== ĐỊNH DẠNG TRẢ VỀ ===
- Kết luận trước, tối đa 2 dòng.
- SQL đầy đủ, KHÔNG cắt, không viết "-- ... phần còn lại giữ nguyên ...".
- Kết thúc bằng bảng tự kiểm toán: chỗ nào chắc / chỗ nào mỏng / chỗ nào có thể vỡ ở production.
- Không nịnh. Nếu đề bài trên có điểm sai, nói thẳng.
