SCHEMA THẬT (đã xác minh, không đoán)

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