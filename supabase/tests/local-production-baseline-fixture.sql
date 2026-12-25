-- CHỈ DÙNG CHO KIỂM THỬ PGLITE LOCAL. Không áp dụng lên Supabase.
-- Tệp SINH TỰ ĐỘNG bởi supabase/tests/build-production-baseline-fixture.mjs từ catalog production
-- (chỉ đọc). Mô phỏng cấu trúc các bảng mà migration từ 20261128000001 trở đi tham chiếu.
-- Giới hạn: kiểu tự định nghĩa (enum) được thay bằng text; không có DEFAULT, CHECK, khóa ngoại, RLS, trigger.
-- Đã loại các cột/chỉ mục do chính các migration cần kiểm tra tạo ra để xấp xỉ trạng thái trước khi chạy.

create table if not exists public.contracts (
  id uuid not null,
  employee_id uuid,
  type text not null,
  base_salary numeric(12,2) not null,
  start_date date not null,
  end_date date,
  is_active boolean,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.contracts add column if not exists id uuid;
alter table public.contracts add column if not exists employee_id uuid;
alter table public.contracts add column if not exists type text;
alter table public.contracts add column if not exists base_salary numeric(12,2);
alter table public.contracts add column if not exists start_date date;
alter table public.contracts add column if not exists end_date date;
alter table public.contracts add column if not exists is_active boolean;
alter table public.contracts add column if not exists created_at timestamp with time zone;

create table if not exists public.daily_operating_costs (
  id uuid not null,
  PRIMARY KEY (id)
);
alter table public.daily_operating_costs add column if not exists id uuid;

create table if not exists public.departments (
  id uuid not null,
  name character varying(100) not null,
  manager_id uuid,
  created_at timestamp without time zone,
  PRIMARY KEY (id)
);
alter table public.departments add column if not exists id uuid;
alter table public.departments add column if not exists name character varying(100);
alter table public.departments add column if not exists manager_id uuid;
alter table public.departments add column if not exists created_at timestamp without time zone;

create table if not exists public.dishes (
  id uuid not null,
  dish_id uuid not null,
  name text,
  dish_name text,
  standard_price numeric(14,2),
  cost_price numeric(14,2),
  category text,
  status text not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  selling_price numeric(14,2),
  meal_session character varying(50),
  diet_type character varying(50),
  PRIMARY KEY (id),
  UNIQUE (dish_id)
);
alter table public.dishes add column if not exists id uuid;
alter table public.dishes add column if not exists dish_id uuid;
alter table public.dishes add column if not exists name text;
alter table public.dishes add column if not exists dish_name text;
alter table public.dishes add column if not exists standard_price numeric(14,2);
alter table public.dishes add column if not exists cost_price numeric(14,2);
alter table public.dishes add column if not exists category text;
alter table public.dishes add column if not exists status text;
alter table public.dishes add column if not exists created_at timestamp with time zone;
alter table public.dishes add column if not exists updated_at timestamp with time zone;
alter table public.dishes add column if not exists selling_price numeric(14,2);
alter table public.dishes add column if not exists meal_session character varying(50);
alter table public.dishes add column if not exists diet_type character varying(50);

create table if not exists public.document_lines (
  id uuid not null,
  PRIMARY KEY (id)
);
alter table public.document_lines add column if not exists id uuid;

create table if not exists public.document_sequences (
  id uuid not null,
  PRIMARY KEY (id)
);
alter table public.document_sequences add column if not exists id uuid;

create table if not exists public.documents (
  id uuid not null,
  PRIMARY KEY (id)
);
alter table public.documents add column if not exists id uuid;

create table if not exists public.employee_skills (
  id uuid not null,
  employee_id uuid,
  skill_id uuid,
  level text,
  evaluated_date date,
  PRIMARY KEY (id),
  UNIQUE (employee_id, skill_id)
);
alter table public.employee_skills add column if not exists id uuid;
alter table public.employee_skills add column if not exists employee_id uuid;
alter table public.employee_skills add column if not exists skill_id uuid;
alter table public.employee_skills add column if not exists level text;
alter table public.employee_skills add column if not exists evaluated_date date;

create table if not exists public.employees (
  id uuid not null,
  employee_code character varying(20) not null,
  full_name character varying(100) not null,
  department_id uuid,
  role text not null,
  face_id_ref character varying(100),
  status character varying(20),
  created_at timestamp without time zone,
  health_cert_expiry date,
  attp_cert_expiry date,
  PRIMARY KEY (id),
  UNIQUE (employee_code)
);
alter table public.employees add column if not exists id uuid;
alter table public.employees add column if not exists employee_code character varying(20);
alter table public.employees add column if not exists full_name character varying(100);
alter table public.employees add column if not exists department_id uuid;
alter table public.employees add column if not exists role text;
alter table public.employees add column if not exists face_id_ref character varying(100);
alter table public.employees add column if not exists status character varying(20);
alter table public.employees add column if not exists created_at timestamp without time zone;
alter table public.employees add column if not exists health_cert_expiry date;
alter table public.employees add column if not exists attp_cert_expiry date;

create table if not exists public.hnm_attendance_locks (
  month_year character varying(7) not null,
  locked_at timestamp with time zone,
  locked_by character varying(100),
  PRIMARY KEY (month_year)
);
alter table public.hnm_attendance_locks add column if not exists month_year character varying(7);
alter table public.hnm_attendance_locks add column if not exists locked_at timestamp with time zone;
alter table public.hnm_attendance_locks add column if not exists locked_by character varying(100);

create table if not exists public.hnm_audit_logs (
  id uuid not null,
  action character varying(255),
  table_name character varying(100),
  record_id uuid,
  performed_by uuid,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_audit_logs add column if not exists id uuid;
alter table public.hnm_audit_logs add column if not exists action character varying(255);
alter table public.hnm_audit_logs add column if not exists table_name character varying(100);
alter table public.hnm_audit_logs add column if not exists record_id uuid;
alter table public.hnm_audit_logs add column if not exists performed_by uuid;
alter table public.hnm_audit_logs add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_batch_ingredients (
  id uuid not null,
  production_batch_id uuid not null,
  batch_id uuid,
  batch_code text not null,
  material_name text,
  lot_source_type text,
  qty_used numeric(12,3),
  unit text,
  notes text,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_batch_ingredients add column if not exists id uuid;
alter table public.hnm_batch_ingredients add column if not exists production_batch_id uuid;
alter table public.hnm_batch_ingredients add column if not exists batch_id uuid;
alter table public.hnm_batch_ingredients add column if not exists batch_code text;
alter table public.hnm_batch_ingredients add column if not exists material_name text;
alter table public.hnm_batch_ingredients add column if not exists lot_source_type text;
alter table public.hnm_batch_ingredients add column if not exists qty_used numeric(12,3);
alter table public.hnm_batch_ingredients add column if not exists unit text;
alter table public.hnm_batch_ingredients add column if not exists notes text;
alter table public.hnm_batch_ingredients add column if not exists created_at timestamp with time zone;
create unique index if not exists uq_hnm_batch_ingredients_prod_code ON public.hnm_batch_ingredients USING btree (production_batch_id, upper(btrim(batch_code)));

create table if not exists public.hnm_canteen_pos_reconciliations (
  id uuid not null,
  idempotency_key uuid not null,
  created_by uuid not null,
  shift_date date not null,
  floor smallint not null,
  opening_cash numeric(14,0) not null,
  counted_cash numeric(14,0) not null,
  transfer_amount numeric(14,0) not null,
  pos_revenue numeric(16,2) not null,
  transaction_count bigint not null,
  unassigned_count bigint not null,
  variance_amount numeric(16,2) not null,
  created_at timestamp with time zone not null,
  PRIMARY KEY (id),
  UNIQUE (idempotency_key)
);
alter table public.hnm_canteen_pos_reconciliations add column if not exists id uuid;
alter table public.hnm_canteen_pos_reconciliations add column if not exists idempotency_key uuid;
alter table public.hnm_canteen_pos_reconciliations add column if not exists created_by uuid;
alter table public.hnm_canteen_pos_reconciliations add column if not exists shift_date date;
alter table public.hnm_canteen_pos_reconciliations add column if not exists floor smallint;
alter table public.hnm_canteen_pos_reconciliations add column if not exists opening_cash numeric(14,0);
alter table public.hnm_canteen_pos_reconciliations add column if not exists counted_cash numeric(14,0);
alter table public.hnm_canteen_pos_reconciliations add column if not exists transfer_amount numeric(14,0);
alter table public.hnm_canteen_pos_reconciliations add column if not exists pos_revenue numeric(16,2);
alter table public.hnm_canteen_pos_reconciliations add column if not exists transaction_count bigint;
alter table public.hnm_canteen_pos_reconciliations add column if not exists unassigned_count bigint;
alter table public.hnm_canteen_pos_reconciliations add column if not exists variance_amount numeric(16,2);
alter table public.hnm_canteen_pos_reconciliations add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_correspondences (
  id uuid not null,
  document_number character varying(255),
  sign_date timestamp with time zone,
  summary text,
  sender character varying(255),
  recipient character varying(255),
  type character varying(50),
  status character varying(50),
  created_at timestamp with time zone,
  created_by uuid,
  file_url text,
  attachment_url text,
  file_name text,
  document_url text,
  doc_type character varying(50),
  doc_number character varying(255),
  title text,
  sender_receiver character varying(255),
  PRIMARY KEY (id)
);
alter table public.hnm_correspondences add column if not exists id uuid;
alter table public.hnm_correspondences add column if not exists document_number character varying(255);
alter table public.hnm_correspondences add column if not exists sign_date timestamp with time zone;
alter table public.hnm_correspondences add column if not exists summary text;
alter table public.hnm_correspondences add column if not exists sender character varying(255);
alter table public.hnm_correspondences add column if not exists recipient character varying(255);
alter table public.hnm_correspondences add column if not exists type character varying(50);
alter table public.hnm_correspondences add column if not exists status character varying(50);
alter table public.hnm_correspondences add column if not exists created_at timestamp with time zone;
alter table public.hnm_correspondences add column if not exists created_by uuid;
alter table public.hnm_correspondences add column if not exists file_url text;
alter table public.hnm_correspondences add column if not exists attachment_url text;
alter table public.hnm_correspondences add column if not exists file_name text;
alter table public.hnm_correspondences add column if not exists document_url text;
alter table public.hnm_correspondences add column if not exists doc_type character varying(50);
alter table public.hnm_correspondences add column if not exists doc_number character varying(255);
alter table public.hnm_correspondences add column if not exists title text;
alter table public.hnm_correspondences add column if not exists sender_receiver character varying(255);

create table if not exists public.hnm_diet_bom_items (
  id uuid not null,
  diet_code_full text not null,
  meal_session_code text,
  dish_name text not null,
  material_code text not null,
  material_name text not null,
  qty_per_portion numeric(12,3) not null,
  portion_unit text,
  output_unit text,
  conversion_factor numeric(12,3),
  station_name text,
  is_active boolean,
  notes text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_diet_bom_items add column if not exists id uuid;
alter table public.hnm_diet_bom_items add column if not exists diet_code_full text;
alter table public.hnm_diet_bom_items add column if not exists meal_session_code text;
alter table public.hnm_diet_bom_items add column if not exists dish_name text;
alter table public.hnm_diet_bom_items add column if not exists material_code text;
alter table public.hnm_diet_bom_items add column if not exists material_name text;
alter table public.hnm_diet_bom_items add column if not exists qty_per_portion numeric(12,3);
alter table public.hnm_diet_bom_items add column if not exists portion_unit text;
alter table public.hnm_diet_bom_items add column if not exists output_unit text;
alter table public.hnm_diet_bom_items add column if not exists conversion_factor numeric(12,3);
alter table public.hnm_diet_bom_items add column if not exists station_name text;
alter table public.hnm_diet_bom_items add column if not exists is_active boolean;
alter table public.hnm_diet_bom_items add column if not exists notes text;
alter table public.hnm_diet_bom_items add column if not exists created_at timestamp with time zone;
alter table public.hnm_diet_bom_items add column if not exists updated_at timestamp with time zone;
create unique index if not exists uq_hnm_diet_bom_item ON public.hnm_diet_bom_items USING btree (upper(btrim(diet_code_full)), upper(btrim(dish_name)), upper(btrim(material_code)));
create unique index if not exists uq_hnm_diet_bom_item_clean ON public.hnm_diet_bom_items USING btree (upper(btrim(diet_code_full)), upper(btrim(dish_name)), upper(btrim(material_code)));

create table if not exists public.hnm_dish_boms (
  id uuid not null,
  material_name text not null,
  gross_quantity numeric not null,
  net_quantity numeric not null,
  unit text not null,
  yield_rate numeric generated always as (round(((net_quantity / gross_quantity) * (100)::numeric), 1)) stored,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_dish_boms add column if not exists id uuid;
alter table public.hnm_dish_boms add column if not exists material_name text;
alter table public.hnm_dish_boms add column if not exists gross_quantity numeric;
alter table public.hnm_dish_boms add column if not exists net_quantity numeric;
alter table public.hnm_dish_boms add column if not exists unit text;
alter table public.hnm_dish_boms add column if not exists yield_rate numeric generated always as (round(((net_quantity / gross_quantity) * (100)::numeric), 1)) stored;
alter table public.hnm_dish_boms add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_documents_repository (
  id uuid not null,
  doc_code text not null,
  title text not null,
  doc_type text not null,
  version text,
  approval_status text,
  effective_date date,
  department text,
  file_url text,
  content_json jsonb,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_documents_repository add column if not exists id uuid;
alter table public.hnm_documents_repository add column if not exists doc_code text;
alter table public.hnm_documents_repository add column if not exists title text;
alter table public.hnm_documents_repository add column if not exists doc_type text;
alter table public.hnm_documents_repository add column if not exists version text;
alter table public.hnm_documents_repository add column if not exists approval_status text;
alter table public.hnm_documents_repository add column if not exists effective_date date;
alter table public.hnm_documents_repository add column if not exists department text;
alter table public.hnm_documents_repository add column if not exists file_url text;
alter table public.hnm_documents_repository add column if not exists content_json jsonb;
alter table public.hnm_documents_repository add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_handover_slips (
  id uuid not null,
  handover_date date not null,
  department_name text not null,
  meal_session text not null,
  floor_label text,
  total_reported integer not null,
  total_delivered integer not null,
  actual_time text,
  delivery_temp text,
  delivered_by text,
  received_by text,
  status text,
  created_at timestamp with time zone,
  signature_data text,
  slip_code text,
  ward_code text,
  meal_period text,
  delivery_date date,
  nurse_name text,
  signature_url text,
  signature_hash text,
  device_token text,
  total_portions integer,
  overdue_reason text,
  confirmed_at timestamp with time zone,
  courier_id uuid,
  updated_at timestamp with time zone,
  delivery_temp_c numeric(5,2),
  is_verified boolean,
  verified_at timestamp with time zone,
  notes text,
  PRIMARY KEY (id),
  UNIQUE (handover_date, department_name, meal_session)
);
alter table public.hnm_handover_slips add column if not exists id uuid;
alter table public.hnm_handover_slips add column if not exists handover_date date;
alter table public.hnm_handover_slips add column if not exists department_name text;
alter table public.hnm_handover_slips add column if not exists meal_session text;
alter table public.hnm_handover_slips add column if not exists floor_label text;
alter table public.hnm_handover_slips add column if not exists total_reported integer;
alter table public.hnm_handover_slips add column if not exists total_delivered integer;
alter table public.hnm_handover_slips add column if not exists actual_time text;
alter table public.hnm_handover_slips add column if not exists delivery_temp text;
alter table public.hnm_handover_slips add column if not exists delivered_by text;
alter table public.hnm_handover_slips add column if not exists received_by text;
alter table public.hnm_handover_slips add column if not exists status text;
alter table public.hnm_handover_slips add column if not exists created_at timestamp with time zone;
alter table public.hnm_handover_slips add column if not exists signature_data text;
alter table public.hnm_handover_slips add column if not exists slip_code text;
alter table public.hnm_handover_slips add column if not exists ward_code text;
alter table public.hnm_handover_slips add column if not exists meal_period text;
alter table public.hnm_handover_slips add column if not exists delivery_date date;
alter table public.hnm_handover_slips add column if not exists nurse_name text;
alter table public.hnm_handover_slips add column if not exists signature_url text;
alter table public.hnm_handover_slips add column if not exists signature_hash text;
alter table public.hnm_handover_slips add column if not exists device_token text;
alter table public.hnm_handover_slips add column if not exists total_portions integer;
alter table public.hnm_handover_slips add column if not exists overdue_reason text;
alter table public.hnm_handover_slips add column if not exists confirmed_at timestamp with time zone;
alter table public.hnm_handover_slips add column if not exists courier_id uuid;
alter table public.hnm_handover_slips add column if not exists updated_at timestamp with time zone;
alter table public.hnm_handover_slips add column if not exists delivery_temp_c numeric(5,2);
alter table public.hnm_handover_slips add column if not exists is_verified boolean;
alter table public.hnm_handover_slips add column if not exists verified_at timestamp with time zone;
alter table public.hnm_handover_slips add column if not exists notes text;

create table if not exists public.hnm_hospital_invoices (
  id uuid not null,
  invoice_number text not null,
  invoice_date date not null,
  billing_period text not null,
  total_amount numeric not null,
  status text,
  notes text,
  created_at timestamp with time zone,
  invoice_code text,
  hospital_name text,
  period_month integer,
  period_year integer,
  total_orders integer,
  subtotal_amount numeric(14,2),
  vat_percent numeric(4,2),
  vat_amount numeric(14,2),
  created_by uuid,
  updated_at timestamp with time zone,
  PRIMARY KEY (id),
  UNIQUE (invoice_number)
);
alter table public.hnm_hospital_invoices add column if not exists id uuid;
alter table public.hnm_hospital_invoices add column if not exists invoice_number text;
alter table public.hnm_hospital_invoices add column if not exists invoice_date date;
alter table public.hnm_hospital_invoices add column if not exists billing_period text;
alter table public.hnm_hospital_invoices add column if not exists total_amount numeric;
alter table public.hnm_hospital_invoices add column if not exists status text;
alter table public.hnm_hospital_invoices add column if not exists notes text;
alter table public.hnm_hospital_invoices add column if not exists created_at timestamp with time zone;
alter table public.hnm_hospital_invoices add column if not exists invoice_code text;
alter table public.hnm_hospital_invoices add column if not exists hospital_name text;
alter table public.hnm_hospital_invoices add column if not exists period_month integer;
alter table public.hnm_hospital_invoices add column if not exists period_year integer;
alter table public.hnm_hospital_invoices add column if not exists total_orders integer;
alter table public.hnm_hospital_invoices add column if not exists subtotal_amount numeric(14,2);
alter table public.hnm_hospital_invoices add column if not exists vat_percent numeric(4,2);
alter table public.hnm_hospital_invoices add column if not exists vat_amount numeric(14,2);
alter table public.hnm_hospital_invoices add column if not exists created_by uuid;
alter table public.hnm_hospital_invoices add column if not exists updated_at timestamp with time zone;

create table if not exists public.hnm_hospital_payments (
  id uuid not null,
  invoice_id uuid,
  payment_date date not null,
  amount numeric not null,
  payment_method text,
  reference_number text,
  notes text,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_hospital_payments add column if not exists id uuid;
alter table public.hnm_hospital_payments add column if not exists invoice_id uuid;
alter table public.hnm_hospital_payments add column if not exists payment_date date;
alter table public.hnm_hospital_payments add column if not exists amount numeric;
alter table public.hnm_hospital_payments add column if not exists payment_method text;
alter table public.hnm_hospital_payments add column if not exists reference_number text;
alter table public.hnm_hospital_payments add column if not exists notes text;
alter table public.hnm_hospital_payments add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_ingredient_requisitions (
  id uuid not null,
  requisition_code text not null,
  usage_date date not null,
  delivery_time text not null,
  meal_session text not null,
  dept_code text not null,
  dept_name text not null,
  requester_name text not null,
  menu_summary jsonb not null,
  items jsonb not null,
  total_items_count integer not null,
  status text not null,
  warehouse_checker text,
  purchasing_approver text,
  general_notes text,
  drive_personal_synced boolean not null,
  drive_company_synced boolean not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  PRIMARY KEY (id)
);
alter table public.hnm_ingredient_requisitions add column if not exists id uuid;
alter table public.hnm_ingredient_requisitions add column if not exists requisition_code text;
alter table public.hnm_ingredient_requisitions add column if not exists usage_date date;
alter table public.hnm_ingredient_requisitions add column if not exists delivery_time text;
alter table public.hnm_ingredient_requisitions add column if not exists meal_session text;
alter table public.hnm_ingredient_requisitions add column if not exists dept_code text;
alter table public.hnm_ingredient_requisitions add column if not exists dept_name text;
alter table public.hnm_ingredient_requisitions add column if not exists requester_name text;
alter table public.hnm_ingredient_requisitions add column if not exists menu_summary jsonb;
alter table public.hnm_ingredient_requisitions add column if not exists items jsonb;
alter table public.hnm_ingredient_requisitions add column if not exists total_items_count integer;
alter table public.hnm_ingredient_requisitions add column if not exists status text;
alter table public.hnm_ingredient_requisitions add column if not exists warehouse_checker text;
alter table public.hnm_ingredient_requisitions add column if not exists purchasing_approver text;
alter table public.hnm_ingredient_requisitions add column if not exists general_notes text;
alter table public.hnm_ingredient_requisitions add column if not exists drive_personal_synced boolean;
alter table public.hnm_ingredient_requisitions add column if not exists drive_company_synced boolean;
alter table public.hnm_ingredient_requisitions add column if not exists created_at timestamp with time zone;
alter table public.hnm_ingredient_requisitions add column if not exists updated_at timestamp with time zone;

create table if not exists public.hnm_ingredients (
  ingredient_id character varying(50) not null,
  item_name character varying(150) not null,
  specification character varying(255),
  unit character varying(20) not null,
  category_large character varying(50),
  category_small character varying(50),
  storage_type character varying(50),
  initial_stock numeric(10,2),
  stock_quantity numeric(10,2),
  standard_price numeric(12,2),
  recovery_rate numeric(5,2),
  waste_rate numeric(5,2),
  created_at timestamp with time zone,
  min_stock_level numeric,
  supplier_name text,
  supplier_contact text,
  is_active boolean,
  missing_supplier_alert boolean,
  alert_note text,
  id uuid,
  category text,
  max_stock_level numeric(12,2),
  shelf_life_days integer,
  updated_at timestamp with time zone,
  PRIMARY KEY (ingredient_id)
);
alter table public.hnm_ingredients add column if not exists ingredient_id character varying(50);
alter table public.hnm_ingredients add column if not exists item_name character varying(150);
alter table public.hnm_ingredients add column if not exists specification character varying(255);
alter table public.hnm_ingredients add column if not exists unit character varying(20);
alter table public.hnm_ingredients add column if not exists category_large character varying(50);
alter table public.hnm_ingredients add column if not exists category_small character varying(50);
alter table public.hnm_ingredients add column if not exists storage_type character varying(50);
alter table public.hnm_ingredients add column if not exists initial_stock numeric(10,2);
alter table public.hnm_ingredients add column if not exists stock_quantity numeric(10,2);
alter table public.hnm_ingredients add column if not exists standard_price numeric(12,2);
alter table public.hnm_ingredients add column if not exists recovery_rate numeric(5,2);
alter table public.hnm_ingredients add column if not exists waste_rate numeric(5,2);
alter table public.hnm_ingredients add column if not exists created_at timestamp with time zone;
alter table public.hnm_ingredients add column if not exists min_stock_level numeric;
alter table public.hnm_ingredients add column if not exists supplier_name text;
alter table public.hnm_ingredients add column if not exists supplier_contact text;
alter table public.hnm_ingredients add column if not exists is_active boolean;
alter table public.hnm_ingredients add column if not exists missing_supplier_alert boolean;
alter table public.hnm_ingredients add column if not exists alert_note text;
alter table public.hnm_ingredients add column if not exists id uuid;
alter table public.hnm_ingredients add column if not exists category text;
alter table public.hnm_ingredients add column if not exists max_stock_level numeric(12,2);
alter table public.hnm_ingredients add column if not exists shelf_life_days integer;
alter table public.hnm_ingredients add column if not exists updated_at timestamp with time zone;

create table if not exists public.hnm_inventory_batches (
  id uuid not null,
  ingredient_id character varying(50),
  batch_code character varying(50),
  warehouse character varying(50),
  qty numeric(10,2),
  unit character varying(20),
  expiry_date date,
  created_at timestamp with time zone,
  unit_cost numeric,
  source_po_id uuid,
  quantity numeric(12,4),
  received_date date,
  warehouse_code text,
  status text,
  created_by uuid,
  updated_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_inventory_batches add column if not exists id uuid;
alter table public.hnm_inventory_batches add column if not exists ingredient_id character varying(50);
alter table public.hnm_inventory_batches add column if not exists batch_code character varying(50);
alter table public.hnm_inventory_batches add column if not exists warehouse character varying(50);
alter table public.hnm_inventory_batches add column if not exists qty numeric(10,2);
alter table public.hnm_inventory_batches add column if not exists unit character varying(20);
alter table public.hnm_inventory_batches add column if not exists expiry_date date;
alter table public.hnm_inventory_batches add column if not exists created_at timestamp with time zone;
alter table public.hnm_inventory_batches add column if not exists unit_cost numeric;
alter table public.hnm_inventory_batches add column if not exists source_po_id uuid;
alter table public.hnm_inventory_batches add column if not exists quantity numeric(12,4);
alter table public.hnm_inventory_batches add column if not exists received_date date;
alter table public.hnm_inventory_batches add column if not exists warehouse_code text;
alter table public.hnm_inventory_batches add column if not exists status text;
alter table public.hnm_inventory_batches add column if not exists created_by uuid;
alter table public.hnm_inventory_batches add column if not exists updated_at timestamp with time zone;

create table if not exists public.hnm_kitchen_staff_accounts (
  staff_code text not null,
  phone text not null,
  password_hash text not null,
  active_session_token text,
  active_device_label text,
  session_updated_at timestamp with time zone,
  updated_at timestamp with time zone not null,
  PRIMARY KEY (staff_code)
);
alter table public.hnm_kitchen_staff_accounts add column if not exists staff_code text;
alter table public.hnm_kitchen_staff_accounts add column if not exists phone text;
alter table public.hnm_kitchen_staff_accounts add column if not exists password_hash text;
alter table public.hnm_kitchen_staff_accounts add column if not exists active_session_token text;
alter table public.hnm_kitchen_staff_accounts add column if not exists active_device_label text;
alter table public.hnm_kitchen_staff_accounts add column if not exists session_updated_at timestamp with time zone;
alter table public.hnm_kitchen_staff_accounts add column if not exists updated_at timestamp with time zone;

create table if not exists public.hnm_leftover_meals (
  id uuid not null,
  report_date date not null,
  floor_code text not null,
  meal_session text not null,
  leftover_category text not null,
  weight_kg numeric(8,2) not null,
  reported_by text not null,
  notes text,
  evidence_url text,
  status text not null,
  created_at timestamp with time zone not null,
  stream_type text not null,
  sub_reason text,
  drive_file_url text,
  drive_file_path text,
  PRIMARY KEY (id)
);
alter table public.hnm_leftover_meals add column if not exists id uuid;
alter table public.hnm_leftover_meals add column if not exists report_date date;
alter table public.hnm_leftover_meals add column if not exists floor_code text;
alter table public.hnm_leftover_meals add column if not exists meal_session text;
alter table public.hnm_leftover_meals add column if not exists leftover_category text;
alter table public.hnm_leftover_meals add column if not exists weight_kg numeric(8,2);
alter table public.hnm_leftover_meals add column if not exists reported_by text;
alter table public.hnm_leftover_meals add column if not exists notes text;
alter table public.hnm_leftover_meals add column if not exists evidence_url text;
alter table public.hnm_leftover_meals add column if not exists status text;
alter table public.hnm_leftover_meals add column if not exists created_at timestamp with time zone;
alter table public.hnm_leftover_meals add column if not exists stream_type text;
alter table public.hnm_leftover_meals add column if not exists sub_reason text;
alter table public.hnm_leftover_meals add column if not exists drive_file_url text;
alter table public.hnm_leftover_meals add column if not exists drive_file_path text;

create table if not exists public.hnm_meal_adjustments (
  id uuid not null,
  adjustment_date date not null,
  department_name character varying(100) not null,
  meal_type character varying(50) not null,
  quantity integer not null,
  reason text,
  created_at timestamp with time zone,
  created_by uuid,
  PRIMARY KEY (id)
);
alter table public.hnm_meal_adjustments add column if not exists id uuid;
alter table public.hnm_meal_adjustments add column if not exists adjustment_date date;
alter table public.hnm_meal_adjustments add column if not exists department_name character varying(100);
alter table public.hnm_meal_adjustments add column if not exists meal_type character varying(50);
alter table public.hnm_meal_adjustments add column if not exists quantity integer;
alter table public.hnm_meal_adjustments add column if not exists reason text;
alter table public.hnm_meal_adjustments add column if not exists created_at timestamp with time zone;
alter table public.hnm_meal_adjustments add column if not exists created_by uuid;

create table if not exists public.hnm_meal_samples (
  id uuid not null,
  report_date date not null,
  meal_session text not null,
  meal_type_label text not null,
  dish_details text not null,
  rice_gram numeric(10,1) not null,
  main_dish_gram numeric(10,1) not null,
  vegetable_gram numeric(10,1) not null,
  soup_gram numeric(10,1) not null,
  total_gram numeric(10,1) generated always as ((((COALESCE(rice_gram, (0)::numeric) + COALESCE(main_dish_gram, (0)::numeric)) + COALESCE(vegetable_gram, (0)::numeric)) + COALESCE(soup_gram, (0)::numeric))) stored,
  evidence_url text not null,
  extra_evidence_urls jsonb not null,
  drive_personal_synced boolean not null,
  drive_company_synced boolean not null,
  stage_status text not null,
  chef_name text not null,
  chef_notes text,
  chef_submitted_at timestamp with time zone not null,
  cskh_name text,
  cskh_notes text,
  cskh_verified_at timestamp with time zone,
  accounting_name text,
  accounting_notes text,
  accounting_locked_at timestamp with time zone,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  PRIMARY KEY (id)
);
alter table public.hnm_meal_samples add column if not exists id uuid;
alter table public.hnm_meal_samples add column if not exists report_date date;
alter table public.hnm_meal_samples add column if not exists meal_session text;
alter table public.hnm_meal_samples add column if not exists meal_type_label text;
alter table public.hnm_meal_samples add column if not exists dish_details text;
alter table public.hnm_meal_samples add column if not exists rice_gram numeric(10,1);
alter table public.hnm_meal_samples add column if not exists main_dish_gram numeric(10,1);
alter table public.hnm_meal_samples add column if not exists vegetable_gram numeric(10,1);
alter table public.hnm_meal_samples add column if not exists soup_gram numeric(10,1);
alter table public.hnm_meal_samples add column if not exists total_gram numeric(10,1) generated always as ((((COALESCE(rice_gram, (0)::numeric) + COALESCE(main_dish_gram, (0)::numeric)) + COALESCE(vegetable_gram, (0)::numeric)) + COALESCE(soup_gram, (0)::numeric))) stored;
alter table public.hnm_meal_samples add column if not exists evidence_url text;
alter table public.hnm_meal_samples add column if not exists extra_evidence_urls jsonb;
alter table public.hnm_meal_samples add column if not exists drive_personal_synced boolean;
alter table public.hnm_meal_samples add column if not exists drive_company_synced boolean;
alter table public.hnm_meal_samples add column if not exists stage_status text;
alter table public.hnm_meal_samples add column if not exists chef_name text;
alter table public.hnm_meal_samples add column if not exists chef_notes text;
alter table public.hnm_meal_samples add column if not exists chef_submitted_at timestamp with time zone;
alter table public.hnm_meal_samples add column if not exists cskh_name text;
alter table public.hnm_meal_samples add column if not exists cskh_notes text;
alter table public.hnm_meal_samples add column if not exists cskh_verified_at timestamp with time zone;
alter table public.hnm_meal_samples add column if not exists accounting_name text;
alter table public.hnm_meal_samples add column if not exists accounting_notes text;
alter table public.hnm_meal_samples add column if not exists accounting_locked_at timestamp with time zone;
alter table public.hnm_meal_samples add column if not exists created_at timestamp with time zone;
alter table public.hnm_meal_samples add column if not exists updated_at timestamp with time zone;

create table if not exists public.hnm_menu_items (
  id uuid not null,
  category text not null,
  station_name text not null,
  item_name text not null,
  price numeric(14,2) not null,
  unit text not null,
  is_active boolean not null,
  created_at timestamp with time zone not null,
  PRIMARY KEY (id)
);
alter table public.hnm_menu_items add column if not exists id uuid;
alter table public.hnm_menu_items add column if not exists category text;
alter table public.hnm_menu_items add column if not exists station_name text;
alter table public.hnm_menu_items add column if not exists item_name text;
alter table public.hnm_menu_items add column if not exists price numeric(14,2);
alter table public.hnm_menu_items add column if not exists unit text;
alter table public.hnm_menu_items add column if not exists is_active boolean;
alter table public.hnm_menu_items add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_mobile_stations (
  id uuid not null,
  station_code text not null,
  station_name text not null,
  allowed_module text not null,
  pin_hash text not null,
  session_token text,
  session_expires_at timestamp with time zone,
  failed_attempts integer not null,
  locked_until timestamp with time zone,
  is_active boolean not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  drive_folder_name text,
  active_session_token text,
  PRIMARY KEY (id),
  UNIQUE (station_code)
);
alter table public.hnm_mobile_stations add column if not exists id uuid;
alter table public.hnm_mobile_stations add column if not exists station_code text;
alter table public.hnm_mobile_stations add column if not exists station_name text;
alter table public.hnm_mobile_stations add column if not exists allowed_module text;
alter table public.hnm_mobile_stations add column if not exists pin_hash text;
alter table public.hnm_mobile_stations add column if not exists session_token text;
alter table public.hnm_mobile_stations add column if not exists session_expires_at timestamp with time zone;
alter table public.hnm_mobile_stations add column if not exists failed_attempts integer;
alter table public.hnm_mobile_stations add column if not exists locked_until timestamp with time zone;
alter table public.hnm_mobile_stations add column if not exists is_active boolean;
alter table public.hnm_mobile_stations add column if not exists created_at timestamp with time zone;
alter table public.hnm_mobile_stations add column if not exists updated_at timestamp with time zone;
alter table public.hnm_mobile_stations add column if not exists drive_folder_name text;
alter table public.hnm_mobile_stations add column if not exists active_session_token text;

create table if not exists public.hnm_payroll (
  id uuid not null,
  employee_id uuid,
  month_year character varying(7),
  base_salary numeric,
  allowance numeric,
  deduction numeric,
  net_salary numeric,
  status character varying(50),
  created_at timestamp with time zone not null,
  PRIMARY KEY (id)
);
alter table public.hnm_payroll add column if not exists id uuid;
alter table public.hnm_payroll add column if not exists employee_id uuid;
alter table public.hnm_payroll add column if not exists month_year character varying(7);
alter table public.hnm_payroll add column if not exists base_salary numeric;
alter table public.hnm_payroll add column if not exists allowance numeric;
alter table public.hnm_payroll add column if not exists deduction numeric;
alter table public.hnm_payroll add column if not exists net_salary numeric;
alter table public.hnm_payroll add column if not exists status character varying(50);
alter table public.hnm_payroll add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_pos_device_credentials (
  device_id uuid not null,
  credential_hash text not null,
  enrolled_by uuid not null,
  PRIMARY KEY (device_id)
);
alter table public.hnm_pos_device_credentials add column if not exists device_id uuid;
alter table public.hnm_pos_device_credentials add column if not exists credential_hash text;
alter table public.hnm_pos_device_credentials add column if not exists enrolled_by uuid;

create table if not exists public.hnm_pos_device_sync_status (
  shift_date date not null,
  device_id uuid not null,
  synced boolean not null,
  PRIMARY KEY (shift_date, device_id)
);
alter table public.hnm_pos_device_sync_status add column if not exists shift_date date;
alter table public.hnm_pos_device_sync_status add column if not exists device_id uuid;
alter table public.hnm_pos_device_sync_status add column if not exists synced boolean;

create table if not exists public.hnm_pos_devices (
  id uuid not null,
  device_name text not null,
  floor smallint not null,
  registered_by uuid not null,
  registered_at timestamp with time zone not null,
  PRIMARY KEY (id)
);
alter table public.hnm_pos_devices add column if not exists id uuid;
alter table public.hnm_pos_devices add column if not exists device_name text;
alter table public.hnm_pos_devices add column if not exists floor smallint;
alter table public.hnm_pos_devices add column if not exists registered_by uuid;
alter table public.hnm_pos_devices add column if not exists registered_at timestamp with time zone;
create unique index if not exists hnm_pos_devices_name_idx ON public.hnm_pos_devices USING btree (lower(btrim(device_name)));

create table if not exists public.hnm_pos_orders (
  id uuid not null,
  PRIMARY KEY (id)
);
alter table public.hnm_pos_orders add column if not exists id uuid;

create table if not exists public.hnm_production_plans (
  plan_date date not null,
  plan_type text not null,
  item_id text not null,
  planned_quantity numeric not null,
  unit_cost numeric not null,
  attachments jsonb not null,
  updated_by uuid,
  updated_at timestamp with time zone not null,
  created_at timestamp with time zone not null,
  PRIMARY KEY (plan_date, plan_type, item_id)
);
alter table public.hnm_production_plans add column if not exists plan_date date;
alter table public.hnm_production_plans add column if not exists plan_type text;
alter table public.hnm_production_plans add column if not exists item_id text;
alter table public.hnm_production_plans add column if not exists planned_quantity numeric;
alter table public.hnm_production_plans add column if not exists unit_cost numeric;
alter table public.hnm_production_plans add column if not exists attachments jsonb;
alter table public.hnm_production_plans add column if not exists updated_by uuid;
alter table public.hnm_production_plans add column if not exists updated_at timestamp with time zone;
alter table public.hnm_production_plans add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_products (
  id uuid not null,
  product_code character varying(50) not null,
  product_name character varying(255) not null,
  category character varying(100),
  selling_price numeric,
  unit character varying(50),
  status character varying(50),
  created_at timestamp with time zone,
  barcode character varying(50),
  cost_price numeric,
  stock_quantity numeric,
  image_url text,
  expiry_date date,
  brand character varying(100),
  origin character varying(100),
  unit_conversion character varying(100),
  initial_stock numeric,
  PRIMARY KEY (id),
  UNIQUE (product_code)
);
alter table public.hnm_products add column if not exists id uuid;
alter table public.hnm_products add column if not exists product_code character varying(50);
alter table public.hnm_products add column if not exists product_name character varying(255);
alter table public.hnm_products add column if not exists category character varying(100);
alter table public.hnm_products add column if not exists selling_price numeric;
alter table public.hnm_products add column if not exists unit character varying(50);
alter table public.hnm_products add column if not exists status character varying(50);
alter table public.hnm_products add column if not exists created_at timestamp with time zone;
alter table public.hnm_products add column if not exists barcode character varying(50);
alter table public.hnm_products add column if not exists cost_price numeric;
alter table public.hnm_products add column if not exists stock_quantity numeric;
alter table public.hnm_products add column if not exists image_url text;
alter table public.hnm_products add column if not exists expiry_date date;
alter table public.hnm_products add column if not exists brand character varying(100);
alter table public.hnm_products add column if not exists origin character varying(100);
alter table public.hnm_products add column if not exists unit_conversion character varying(100);
alter table public.hnm_products add column if not exists initial_stock numeric;

create table if not exists public.hnm_po_items (
  id uuid not null,
  po_id uuid,
  ingredient_id character varying,
  quantity numeric not null,
  unit_price numeric,
  total_price numeric,
  PRIMARY KEY (id)
);

create table if not exists public.hnm_purchase_orders (
  id uuid not null,
  po_code character varying(50) not null,
  order_date date not null,
  status character varying(50),
  total_amount numeric(18,2),
  created_at timestamp with time zone,
  supplier_name character varying,
  created_by uuid,
  target_delivery_date date,
  notes text,
  updated_at timestamp with time zone,
  PRIMARY KEY (id),
  UNIQUE (po_code)
);
alter table public.hnm_purchase_orders add column if not exists id uuid;
alter table public.hnm_purchase_orders add column if not exists po_code character varying(50);
alter table public.hnm_purchase_orders add column if not exists order_date date;
alter table public.hnm_purchase_orders add column if not exists status character varying(50);
alter table public.hnm_purchase_orders add column if not exists total_amount numeric(18,2);
alter table public.hnm_purchase_orders add column if not exists created_at timestamp with time zone;
alter table public.hnm_purchase_orders add column if not exists supplier_name character varying;
alter table public.hnm_purchase_orders add column if not exists created_by uuid;
alter table public.hnm_purchase_orders add column if not exists target_delivery_date date;
alter table public.hnm_purchase_orders add column if not exists notes text;
alter table public.hnm_purchase_orders add column if not exists updated_at timestamp with time zone;

create table if not exists public.hnm_salary_scales (
  id uuid not null,
  job_title text,
  base_salary numeric,
  allowance numeric,
  insurance_rate numeric,
  updated_at timestamp with time zone,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_salary_scales add column if not exists id uuid;
alter table public.hnm_salary_scales add column if not exists job_title text;
alter table public.hnm_salary_scales add column if not exists base_salary numeric;
alter table public.hnm_salary_scales add column if not exists allowance numeric;
alter table public.hnm_salary_scales add column if not exists insurance_rate numeric;
alter table public.hnm_salary_scales add column if not exists updated_at timestamp with time zone;
alter table public.hnm_salary_scales add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_station_audit_logs (
  id uuid not null,
  station_code text not null,
  actor_name text not null,
  action_type text not null,
  reference_code text,
  payload jsonb not null,
  device_info text,
  created_at timestamp with time zone not null,
  PRIMARY KEY (id)
);
alter table public.hnm_station_audit_logs add column if not exists id uuid;
alter table public.hnm_station_audit_logs add column if not exists station_code text;
alter table public.hnm_station_audit_logs add column if not exists actor_name text;
alter table public.hnm_station_audit_logs add column if not exists action_type text;
alter table public.hnm_station_audit_logs add column if not exists reference_code text;
alter table public.hnm_station_audit_logs add column if not exists payload jsonb;
alter table public.hnm_station_audit_logs add column if not exists device_info text;
alter table public.hnm_station_audit_logs add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_stock_issue_items (
  id uuid not null,
  issue_id uuid not null,
  ingredient_id character varying(100) not null,
  batch_id uuid not null,
  quantity numeric(18,3) not null,
  unit_cost numeric(18,2) not null,
  total_cost numeric(18,2) not null,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_stock_issue_items add column if not exists id uuid;
alter table public.hnm_stock_issue_items add column if not exists issue_id uuid;
alter table public.hnm_stock_issue_items add column if not exists ingredient_id character varying(100);
alter table public.hnm_stock_issue_items add column if not exists batch_id uuid;
alter table public.hnm_stock_issue_items add column if not exists quantity numeric(18,3);
alter table public.hnm_stock_issue_items add column if not exists unit_cost numeric(18,2);
alter table public.hnm_stock_issue_items add column if not exists total_cost numeric(18,2);
alter table public.hnm_stock_issue_items add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_stock_issues (
  id uuid not null,
  export_code character varying(50) not null,
  export_date date not null,
  export_type character varying(30) not null,
  warehouse character varying(100) not null,
  notes text,
  total_amount numeric(18,2),
  idempotency_key uuid,
  created_at timestamp with time zone,
  created_by uuid,
  PRIMARY KEY (id),
  UNIQUE (export_code),
  UNIQUE (idempotency_key)
);
alter table public.hnm_stock_issues add column if not exists id uuid;
alter table public.hnm_stock_issues add column if not exists export_code character varying(50);
alter table public.hnm_stock_issues add column if not exists export_date date;
alter table public.hnm_stock_issues add column if not exists export_type character varying(30);
alter table public.hnm_stock_issues add column if not exists warehouse character varying(100);
alter table public.hnm_stock_issues add column if not exists notes text;
alter table public.hnm_stock_issues add column if not exists total_amount numeric(18,2);
alter table public.hnm_stock_issues add column if not exists idempotency_key uuid;
alter table public.hnm_stock_issues add column if not exists created_at timestamp with time zone;
alter table public.hnm_stock_issues add column if not exists created_by uuid;

create table if not exists public.hnm_stock_receipt_items (
  id uuid not null,
  receipt_id uuid,
  ingredient_id character varying(50),
  batch_code character varying(50),
  quantity numeric(10,2) not null,
  unit_price numeric(12,2) not null,
  expiry_date date,
  PRIMARY KEY (id)
);
alter table public.hnm_stock_receipt_items add column if not exists id uuid;
alter table public.hnm_stock_receipt_items add column if not exists receipt_id uuid;
alter table public.hnm_stock_receipt_items add column if not exists ingredient_id character varying(50);
alter table public.hnm_stock_receipt_items add column if not exists batch_code character varying(50);
alter table public.hnm_stock_receipt_items add column if not exists quantity numeric(10,2);
alter table public.hnm_stock_receipt_items add column if not exists unit_price numeric(12,2);
alter table public.hnm_stock_receipt_items add column if not exists expiry_date date;

create table if not exists public.hnm_stock_receipts (
  id uuid not null,
  idempotency_key uuid not null,
  receipt_code character varying(50),
  receipt_date date,
  total_amount numeric(15,2),
  created_at timestamp with time zone,
  PRIMARY KEY (id),
  UNIQUE (idempotency_key)
);
alter table public.hnm_stock_receipts add column if not exists id uuid;
alter table public.hnm_stock_receipts add column if not exists idempotency_key uuid;
alter table public.hnm_stock_receipts add column if not exists receipt_code character varying(50);
alter table public.hnm_stock_receipts add column if not exists receipt_date date;
alter table public.hnm_stock_receipts add column if not exists total_amount numeric(15,2);
alter table public.hnm_stock_receipts add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_stocktake_audit_logs (
  id uuid not null,
  session_id uuid not null,
  action text not null,
  actor_id uuid not null,
  details jsonb,
  created_at timestamp with time zone not null,
  PRIMARY KEY (id)
);
alter table public.hnm_stocktake_audit_logs add column if not exists id uuid;
alter table public.hnm_stocktake_audit_logs add column if not exists session_id uuid;
alter table public.hnm_stocktake_audit_logs add column if not exists action text;
alter table public.hnm_stocktake_audit_logs add column if not exists actor_id uuid;
alter table public.hnm_stocktake_audit_logs add column if not exists details jsonb;
alter table public.hnm_stocktake_audit_logs add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_stocktake_lines (
  id uuid not null,
  session_id uuid not null,
  batch_id uuid not null,
  batch_code text,
  ingredient_id text,
  ingredient_name text,
  warehouse text,
  expiry_date date,
  unit text,
  system_qty numeric(14,3) not null,
  actual_qty numeric(14,3),
  counted_by uuid,
  counted_at timestamp with time zone,
  PRIMARY KEY (id),
  UNIQUE (session_id, batch_id)
);
alter table public.hnm_stocktake_lines add column if not exists id uuid;
alter table public.hnm_stocktake_lines add column if not exists session_id uuid;
alter table public.hnm_stocktake_lines add column if not exists batch_id uuid;
alter table public.hnm_stocktake_lines add column if not exists batch_code text;
alter table public.hnm_stocktake_lines add column if not exists ingredient_id text;
alter table public.hnm_stocktake_lines add column if not exists ingredient_name text;
alter table public.hnm_stocktake_lines add column if not exists warehouse text;
alter table public.hnm_stocktake_lines add column if not exists expiry_date date;
alter table public.hnm_stocktake_lines add column if not exists unit text;
alter table public.hnm_stocktake_lines add column if not exists system_qty numeric(14,3);
alter table public.hnm_stocktake_lines add column if not exists actual_qty numeric(14,3);
alter table public.hnm_stocktake_lines add column if not exists counted_by uuid;
alter table public.hnm_stocktake_lines add column if not exists counted_at timestamp with time zone;

create table if not exists public.hnm_stocktake_sessions (
  id uuid not null,
  stocktake_code text not null,
  warehouse text not null,
  stocktake_date date not null,
  notes text,
  status text not null,
  created_by uuid not null,
  created_at timestamp with time zone not null,
  submitted_by uuid,
  submitted_at timestamp with time zone,
  approved_by uuid,
  approved_at timestamp with time zone,
  approval_idempotency_key uuid,
  PRIMARY KEY (id),
  UNIQUE (approval_idempotency_key),
  UNIQUE (stocktake_code)
);
alter table public.hnm_stocktake_sessions add column if not exists id uuid;
alter table public.hnm_stocktake_sessions add column if not exists stocktake_code text;
alter table public.hnm_stocktake_sessions add column if not exists warehouse text;
alter table public.hnm_stocktake_sessions add column if not exists stocktake_date date;
alter table public.hnm_stocktake_sessions add column if not exists notes text;
alter table public.hnm_stocktake_sessions add column if not exists status text;
alter table public.hnm_stocktake_sessions add column if not exists created_by uuid;
alter table public.hnm_stocktake_sessions add column if not exists created_at timestamp with time zone;
alter table public.hnm_stocktake_sessions add column if not exists submitted_by uuid;
alter table public.hnm_stocktake_sessions add column if not exists submitted_at timestamp with time zone;
alter table public.hnm_stocktake_sessions add column if not exists approved_by uuid;
alter table public.hnm_stocktake_sessions add column if not exists approved_at timestamp with time zone;
alter table public.hnm_stocktake_sessions add column if not exists approval_idempotency_key uuid;

create table if not exists public.hnm_supplier_payments (
  id uuid not null,
  supplier_name character varying not null,
  amount numeric not null,
  payment_date date,
  notes text,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.hnm_supplier_payments add column if not exists id uuid;
alter table public.hnm_supplier_payments add column if not exists supplier_name character varying;
alter table public.hnm_supplier_payments add column if not exists amount numeric;
alter table public.hnm_supplier_payments add column if not exists payment_date date;
alter table public.hnm_supplier_payments add column if not exists notes text;
alter table public.hnm_supplier_payments add column if not exists created_at timestamp with time zone;

create table if not exists public.hnm_surveys (
  id uuid not null,
  created_at timestamp with time zone not null,
  customer_name character varying(255),
  customer_phone character varying(50),
  food_rating integer,
  service_rating integer,
  hygiene_rating integer,
  comments text,
  status character varying(50),
  cleanliness integer,
  food_quality integer,
  service_attitude integer,
  room_number character varying(50),
  patient_name character varying(255),
  created_by uuid,
  feedback text,
  channel character varying(50),
  room_bed character varying(50),
  meal_quality integer,
  PRIMARY KEY (id)
);
alter table public.hnm_surveys add column if not exists id uuid;
alter table public.hnm_surveys add column if not exists created_at timestamp with time zone;
alter table public.hnm_surveys add column if not exists customer_name character varying(255);
alter table public.hnm_surveys add column if not exists customer_phone character varying(50);
alter table public.hnm_surveys add column if not exists food_rating integer;
alter table public.hnm_surveys add column if not exists service_rating integer;
alter table public.hnm_surveys add column if not exists hygiene_rating integer;
alter table public.hnm_surveys add column if not exists comments text;
alter table public.hnm_surveys add column if not exists status character varying(50);
alter table public.hnm_surveys add column if not exists cleanliness integer;
alter table public.hnm_surveys add column if not exists food_quality integer;
alter table public.hnm_surveys add column if not exists service_attitude integer;
alter table public.hnm_surveys add column if not exists room_number character varying(50);
alter table public.hnm_surveys add column if not exists patient_name character varying(255);
alter table public.hnm_surveys add column if not exists created_by uuid;
alter table public.hnm_surveys add column if not exists feedback text;
alter table public.hnm_surveys add column if not exists channel character varying(50);
alter table public.hnm_surveys add column if not exists room_bed character varying(50);
alter table public.hnm_surveys add column if not exists meal_quality integer;

create table if not exists public.hnm_therapeutic_orders (
  id uuid not null,
  order_date date,
  meal_session text,
  diet_code text,
  status text,
  total_price numeric,
  production_batch_id uuid,
  patient_pid text,
  patient_name text,
  department text,
  room_bed text,
  created_at timestamp with time zone,
  doctor text,
  diagnosis text,
  formula text,
  details text,
  hospital_diet_code text,
  quantity integer,
  date_of_birth date,
  ticket_number text,
  unit_price numeric,
  nutrition_info text,
  printed_at timestamp with time zone,
  notes text,
  order_key text,
  PRIMARY KEY (id)
);
alter table public.hnm_therapeutic_orders add column if not exists id uuid;
alter table public.hnm_therapeutic_orders add column if not exists order_date date;
alter table public.hnm_therapeutic_orders add column if not exists meal_session text;
alter table public.hnm_therapeutic_orders add column if not exists diet_code text;
alter table public.hnm_therapeutic_orders add column if not exists status text;
alter table public.hnm_therapeutic_orders add column if not exists total_price numeric;
alter table public.hnm_therapeutic_orders add column if not exists production_batch_id uuid;
alter table public.hnm_therapeutic_orders add column if not exists patient_pid text;
alter table public.hnm_therapeutic_orders add column if not exists patient_name text;
alter table public.hnm_therapeutic_orders add column if not exists department text;
alter table public.hnm_therapeutic_orders add column if not exists room_bed text;
alter table public.hnm_therapeutic_orders add column if not exists created_at timestamp with time zone;
alter table public.hnm_therapeutic_orders add column if not exists doctor text;
alter table public.hnm_therapeutic_orders add column if not exists diagnosis text;
alter table public.hnm_therapeutic_orders add column if not exists formula text;
alter table public.hnm_therapeutic_orders add column if not exists details text;
alter table public.hnm_therapeutic_orders add column if not exists hospital_diet_code text;
alter table public.hnm_therapeutic_orders add column if not exists quantity integer;
alter table public.hnm_therapeutic_orders add column if not exists date_of_birth date;
alter table public.hnm_therapeutic_orders add column if not exists ticket_number text;
alter table public.hnm_therapeutic_orders add column if not exists unit_price numeric;
alter table public.hnm_therapeutic_orders add column if not exists nutrition_info text;
alter table public.hnm_therapeutic_orders add column if not exists printed_at timestamp with time zone;
alter table public.hnm_therapeutic_orders add column if not exists notes text;
alter table public.hnm_therapeutic_orders add column if not exists order_key text;

create table if not exists public.ingredients (
  ingredient_id text not null,
  ingredient_code text,
  item_name text not null,
  ingredient_name text,
  standard_price numeric(14,2),
  import_price numeric(14,2),
  unit text not null,
  unit_of_measure text,
  stock_quantity numeric(14,3),
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  category character varying(100),
  sub_category character varying(100),
  storage_type character varying(50),
  min_stock_level numeric,
  initial_stock numeric,
  specification text,
  recovery_rate numeric,
  waste_rate numeric,
  category_large text,
  category_small text,
  PRIMARY KEY (ingredient_id),
  UNIQUE (ingredient_code)
);
alter table public.ingredients add column if not exists ingredient_id text;
alter table public.ingredients add column if not exists ingredient_code text;
alter table public.ingredients add column if not exists item_name text;
alter table public.ingredients add column if not exists ingredient_name text;
alter table public.ingredients add column if not exists standard_price numeric(14,2);
alter table public.ingredients add column if not exists import_price numeric(14,2);
alter table public.ingredients add column if not exists unit text;
alter table public.ingredients add column if not exists unit_of_measure text;
alter table public.ingredients add column if not exists stock_quantity numeric(14,3);
alter table public.ingredients add column if not exists created_at timestamp with time zone;
alter table public.ingredients add column if not exists updated_at timestamp with time zone;
alter table public.ingredients add column if not exists category character varying(100);
alter table public.ingredients add column if not exists sub_category character varying(100);
alter table public.ingredients add column if not exists storage_type character varying(50);
alter table public.ingredients add column if not exists min_stock_level numeric;
alter table public.ingredients add column if not exists initial_stock numeric;
alter table public.ingredients add column if not exists specification text;
alter table public.ingredients add column if not exists recovery_rate numeric;
alter table public.ingredients add column if not exists waste_rate numeric;
alter table public.ingredients add column if not exists category_large text;
alter table public.ingredients add column if not exists category_small text;

create table if not exists public.inventory_batches (
  id uuid not null,
  batch_code text,
  ingredient_id text,
  qty numeric(14,3) not null,
  expiry_date date,
  unit_cost numeric(14,2),
  received_at timestamp with time zone not null,
  created_at timestamp with time zone not null,
  name text,
  warehouse text,
  unit text,
  cost numeric,
  source_po_id uuid,
  PRIMARY KEY (id),
  UNIQUE (batch_code)
);
alter table public.inventory_batches add column if not exists id uuid;
alter table public.inventory_batches add column if not exists batch_code text;
alter table public.inventory_batches add column if not exists ingredient_id text;
alter table public.inventory_batches add column if not exists qty numeric(14,3);
alter table public.inventory_batches add column if not exists expiry_date date;
alter table public.inventory_batches add column if not exists unit_cost numeric(14,2);
alter table public.inventory_batches add column if not exists received_at timestamp with time zone;
alter table public.inventory_batches add column if not exists created_at timestamp with time zone;
alter table public.inventory_batches add column if not exists name text;
alter table public.inventory_batches add column if not exists warehouse text;
alter table public.inventory_batches add column if not exists unit text;
alter table public.inventory_batches add column if not exists cost numeric;
alter table public.inventory_batches add column if not exists source_po_id uuid;

create table if not exists public.kpi_evaluations (
  id uuid not null,
  employee_id uuid,
  month_year character varying(7) not null,
  total_score numeric(5,2),
  grade text,
  has_violation boolean,
  PRIMARY KEY (id),
  UNIQUE (employee_id, month_year)
);
alter table public.kpi_evaluations add column if not exists id uuid;
alter table public.kpi_evaluations add column if not exists employee_id uuid;
alter table public.kpi_evaluations add column if not exists month_year character varying(7);
alter table public.kpi_evaluations add column if not exists total_score numeric(5,2);
alter table public.kpi_evaluations add column if not exists grade text;
alter table public.kpi_evaluations add column if not exists has_violation boolean;

create table if not exists public.monthly_schedules (
  id uuid not null,
  employee_id uuid,
  shift_id uuid,
  work_date date not null,
  PRIMARY KEY (id),
  UNIQUE (employee_id, work_date)
);
alter table public.monthly_schedules add column if not exists id uuid;
alter table public.monthly_schedules add column if not exists employee_id uuid;
alter table public.monthly_schedules add column if not exists shift_id uuid;
alter table public.monthly_schedules add column if not exists work_date date;

create table if not exists public.overtime_requests (
  id uuid not null,
  employee_id uuid,
  ot_date date not null,
  planned_start timestamp with time zone not null,
  planned_end timestamp with time zone not null,
  status text,
  approved_by uuid,
  created_at timestamp with time zone,
  PRIMARY KEY (id)
);
alter table public.overtime_requests add column if not exists id uuid;
alter table public.overtime_requests add column if not exists employee_id uuid;
alter table public.overtime_requests add column if not exists ot_date date;
alter table public.overtime_requests add column if not exists planned_start timestamp with time zone;
alter table public.overtime_requests add column if not exists planned_end timestamp with time zone;
alter table public.overtime_requests add column if not exists status text;
alter table public.overtime_requests add column if not exists approved_by uuid;
alter table public.overtime_requests add column if not exists created_at timestamp with time zone;

create table if not exists public.production_batches (
  batch_id uuid not null,
  dish_name text not null,
  phase text,
  target_qty numeric(14,2) not null,
  delivered_qty numeric(14,2) not null,
  quantity numeric(14,2),
  status text not null,
  deadline time without time zone,
  batch_date date not null,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  estimated_cost numeric(14,2) not null,
  therapeutic_meal_session text,
  therapeutic_diet_code text,
  therapeutic_recipe_id uuid,
  therapeutic_group_revision integer not null,
  delivery_idempotency_key uuid,
  batch_code text,
  name text,
  received_at timestamp with time zone,
  qty numeric,
  unit text,
  PRIMARY KEY (batch_id)
);
alter table public.production_batches add column if not exists batch_id uuid;
alter table public.production_batches add column if not exists dish_name text;
alter table public.production_batches add column if not exists phase text;
alter table public.production_batches add column if not exists target_qty numeric(14,2);
alter table public.production_batches add column if not exists delivered_qty numeric(14,2);
alter table public.production_batches add column if not exists quantity numeric(14,2);
alter table public.production_batches add column if not exists status text;
alter table public.production_batches add column if not exists deadline time without time zone;
alter table public.production_batches add column if not exists batch_date date;
alter table public.production_batches add column if not exists created_at timestamp with time zone;
alter table public.production_batches add column if not exists updated_at timestamp with time zone;
alter table public.production_batches add column if not exists estimated_cost numeric(14,2);
alter table public.production_batches add column if not exists therapeutic_meal_session text;
alter table public.production_batches add column if not exists therapeutic_diet_code text;
alter table public.production_batches add column if not exists therapeutic_recipe_id uuid;
alter table public.production_batches add column if not exists therapeutic_group_revision integer;
alter table public.production_batches add column if not exists delivery_idempotency_key uuid;
alter table public.production_batches add column if not exists batch_code text;
alter table public.production_batches add column if not exists name text;
alter table public.production_batches add column if not exists received_at timestamp with time zone;
alter table public.production_batches add column if not exists qty numeric;
alter table public.production_batches add column if not exists unit text;
create unique index if not exists production_batches_delivery_idempotency_key_idx ON public.production_batches USING btree (delivery_idempotency_key) WHERE (delivery_idempotency_key IS NOT NULL);
create unique index if not exists production_batches_therapeutic_group_idx ON public.production_batches USING btree (batch_date, therapeutic_meal_session, therapeutic_diet_code, therapeutic_group_revision) WHERE (therapeutic_recipe_id IS NOT NULL);

create table if not exists public.products (
  id uuid not null,
  product_id text not null,
  name text,
  product_name text,
  sku text,
  price numeric(14,2),
  product_price numeric(14,2),
  category text,
  unit text not null,
  stock_quantity numeric(14,3),
  expiry_date date,
  created_at timestamp with time zone not null,
  updated_at timestamp with time zone not null,
  barcode text,
  selling_price numeric(14,2),
  status text,
  PRIMARY KEY (id),
  UNIQUE (product_id),
  UNIQUE (sku)
);
alter table public.products add column if not exists id uuid;
alter table public.products add column if not exists product_id text;
alter table public.products add column if not exists name text;
alter table public.products add column if not exists product_name text;
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists price numeric(14,2);
alter table public.products add column if not exists product_price numeric(14,2);
alter table public.products add column if not exists category text;
alter table public.products add column if not exists unit text;
alter table public.products add column if not exists stock_quantity numeric(14,3);
alter table public.products add column if not exists expiry_date date;
alter table public.products add column if not exists created_at timestamp with time zone;
alter table public.products add column if not exists updated_at timestamp with time zone;
alter table public.products add column if not exists barcode text;
alter table public.products add column if not exists selling_price numeric(14,2);
alter table public.products add column if not exists status text;
create unique index if not exists products_name_unique ON public.products USING btree (lower(btrim(COALESCE(name, product_name))));
create unique index if not exists products_product_id_unique ON public.products USING btree (product_id);

create table if not exists public.sales_transactions (
  id uuid not null,
  transaction_code text,
  items_json jsonb not null,
  method text not null,
  total_gross_amount numeric(14,2) not null,
  amount_collected numeric(14,2) not null,
  customer_type text not null,
  status text not null,
  floor smallint,
  location text,
  created_by uuid,
  created_at timestamp with time zone not null,
  idempotency_key uuid,
  idempotency_payload jsonb,
  pos_device_id uuid,
  shift_id uuid,
  canteen_shift_id uuid,
  cashier_id uuid,
  PRIMARY KEY (id),
  UNIQUE (transaction_code)
);
alter table public.sales_transactions add column if not exists id uuid;
alter table public.sales_transactions add column if not exists transaction_code text;
alter table public.sales_transactions add column if not exists items_json jsonb;
alter table public.sales_transactions add column if not exists method text;
alter table public.sales_transactions add column if not exists total_gross_amount numeric(14,2);
alter table public.sales_transactions add column if not exists amount_collected numeric(14,2);
alter table public.sales_transactions add column if not exists customer_type text;
alter table public.sales_transactions add column if not exists status text;
alter table public.sales_transactions add column if not exists floor smallint;
alter table public.sales_transactions add column if not exists location text;
alter table public.sales_transactions add column if not exists created_by uuid;
alter table public.sales_transactions add column if not exists created_at timestamp with time zone;
alter table public.sales_transactions add column if not exists idempotency_key uuid;
alter table public.sales_transactions add column if not exists idempotency_payload jsonb;
alter table public.sales_transactions add column if not exists pos_device_id uuid;
alter table public.sales_transactions add column if not exists shift_id uuid;
alter table public.sales_transactions add column if not exists canteen_shift_id uuid;
alter table public.sales_transactions add column if not exists cashier_id uuid;
create unique index if not exists sales_transactions_idempotency_key_idx ON public.sales_transactions USING btree (idempotency_key) WHERE (idempotency_key IS NOT NULL);
create unique index if not exists idx_sales_transactions_idempotency_key ON public.sales_transactions USING btree (idempotency_key) WHERE (idempotency_key IS NOT NULL);

create table if not exists public.shifts (
  shift_id uuid not null,
  user_id uuid,
  shift_date date not null,
  shift_type text not null,
  created_at timestamp with time zone not null,
  staff_id uuid not null,
  PRIMARY KEY (shift_id)
);
alter table public.shifts add column if not exists shift_id uuid;
alter table public.shifts add column if not exists user_id uuid;
alter table public.shifts add column if not exists shift_date date;
alter table public.shifts add column if not exists shift_type text;
alter table public.shifts add column if not exists created_at timestamp with time zone;
alter table public.shifts add column if not exists staff_id uuid;

create table if not exists public.skills (
  id uuid not null,
  name character varying(100) not null,
  description text,
  created_at timestamp with time zone,
  PRIMARY KEY (id),
  UNIQUE (name)
);
alter table public.skills add column if not exists id uuid;
alter table public.skills add column if not exists name character varying(100);
alter table public.skills add column if not exists description text;
alter table public.skills add column if not exists created_at timestamp with time zone;

create table if not exists public.stock_exports (
  id uuid not null,
  export_code text,
  export_date date not null,
  export_type text not null,
  notes text,
  items jsonb not null,
  created_by uuid,
  created_at timestamp with time zone not null,
  total_value numeric(14,2) not null,
  PRIMARY KEY (id),
  UNIQUE (export_code)
);
alter table public.stock_exports add column if not exists id uuid;
alter table public.stock_exports add column if not exists export_code text;
alter table public.stock_exports add column if not exists export_date date;
alter table public.stock_exports add column if not exists export_type text;
alter table public.stock_exports add column if not exists notes text;
alter table public.stock_exports add column if not exists items jsonb;
alter table public.stock_exports add column if not exists created_by uuid;
alter table public.stock_exports add column if not exists created_at timestamp with time zone;
alter table public.stock_exports add column if not exists total_value numeric(14,2);

create table if not exists public.supplier_payments (
  id uuid not null,
  supplier_id uuid,
  amount numeric,
  payment_date date,
  status character varying(50),
  note text,
  created_at timestamp with time zone not null,
  notes text,
  payment_method text,
  po_id text,
  PRIMARY KEY (id)
);
alter table public.supplier_payments add column if not exists id uuid;
alter table public.supplier_payments add column if not exists supplier_id uuid;
alter table public.supplier_payments add column if not exists amount numeric;
alter table public.supplier_payments add column if not exists payment_date date;
alter table public.supplier_payments add column if not exists status character varying(50);
alter table public.supplier_payments add column if not exists note text;
alter table public.supplier_payments add column if not exists created_at timestamp with time zone;
alter table public.supplier_payments add column if not exists notes text;
alter table public.supplier_payments add column if not exists payment_method text;
alter table public.supplier_payments add column if not exists po_id text;

create table if not exists public.system_settings (
  id integer not null,
  facility_name text,
  address text,
  phone text,
  tax_code text,
  enable_expiry_warning boolean,
  auto_close_shift boolean,
  PRIMARY KEY (id)
);
alter table public.system_settings add column if not exists id integer;
alter table public.system_settings add column if not exists facility_name text;
alter table public.system_settings add column if not exists address text;
alter table public.system_settings add column if not exists phone text;
alter table public.system_settings add column if not exists tax_code text;
alter table public.system_settings add column if not exists enable_expiry_warning boolean;
alter table public.system_settings add column if not exists auto_close_shift boolean;

create table if not exists public.timekeeping_logs (
  id uuid not null,
  employee_id uuid,
  work_date date not null,
  check_in timestamp with time zone,
  check_out timestamp with time zone,
  shift_end_time timestamp with time zone,
  method character varying(20),
  shift_type character varying(20),
  status character varying(20),
  PRIMARY KEY (id),
  UNIQUE (employee_id, work_date)
);
alter table public.timekeeping_logs add column if not exists id uuid;
alter table public.timekeeping_logs add column if not exists employee_id uuid;
alter table public.timekeeping_logs add column if not exists work_date date;
alter table public.timekeeping_logs add column if not exists check_in timestamp with time zone;
alter table public.timekeeping_logs add column if not exists check_out timestamp with time zone;
alter table public.timekeeping_logs add column if not exists shift_end_time timestamp with time zone;
alter table public.timekeeping_logs add column if not exists method character varying(20);
alter table public.timekeeping_logs add column if not exists shift_type character varying(20);
alter table public.timekeeping_logs add column if not exists status character varying(20);

create table if not exists public.user_roles (
  id uuid not null,
  role text not null,
  updated_at timestamp with time zone not null,
  PRIMARY KEY (id)
);
alter table public.user_roles add column if not exists id uuid;
alter table public.user_roles add column if not exists role text;
alter table public.user_roles add column if not exists updated_at timestamp with time zone;

create table if not exists public.violations (
  id uuid not null,
  employee_id uuid,
  type character varying(50) not null,
  description text,
  occurred_at timestamp with time zone,
  location character varying(255),
  deduction_amount numeric(12,2),
  rule_reference text,
  notes text,
  PRIMARY KEY (id)
);
alter table public.violations add column if not exists id uuid;
alter table public.violations add column if not exists employee_id uuid;
alter table public.violations add column if not exists type character varying(50);
alter table public.violations add column if not exists description text;
alter table public.violations add column if not exists occurred_at timestamp with time zone;
alter table public.violations add column if not exists location character varying(255);
alter table public.violations add column if not exists deduction_amount numeric(12,2);
alter table public.violations add column if not exists rule_reference text;
alter table public.violations add column if not exists notes text;

create table if not exists public.work_shifts (
  id uuid not null,
  shift_name character varying(50) not null,
  start_time time without time zone not null,
  end_time time without time zone not null,
  shift_code character varying(10),
  PRIMARY KEY (id),
  UNIQUE (shift_code)
);
alter table public.work_shifts add column if not exists id uuid;
alter table public.work_shifts add column if not exists shift_name character varying(50);
alter table public.work_shifts add column if not exists start_time time without time zone;
alter table public.work_shifts add column if not exists end_time time without time zone;
alter table public.work_shifts add column if not exists shift_code character varying(10);

create table if not exists public.zz_archived_purchase_order_items_20261116 (
  id uuid not null,
  po_id uuid not null,
  product_id uuid not null,
  quantity numeric not null,
  unit_price numeric not null,
  PRIMARY KEY (id)
);
alter table public.zz_archived_purchase_order_items_20261116 add column if not exists id uuid;
alter table public.zz_archived_purchase_order_items_20261116 add column if not exists po_id uuid;
alter table public.zz_archived_purchase_order_items_20261116 add column if not exists product_id uuid;
alter table public.zz_archived_purchase_order_items_20261116 add column if not exists quantity numeric;
alter table public.zz_archived_purchase_order_items_20261116 add column if not exists unit_price numeric;

create table if not exists public.zz_archived_purchase_orders_20261116 (
  po_id uuid not null,
  po_code text,
  supplier_id text,
  order_date date,
  notes text,
  total_amount numeric,
  status text,
  created_at timestamp with time zone,
  receipt_idempotency_key text,
  master02_key uuid,
  master02_request jsonb,
  PRIMARY KEY (po_id)
);
alter table public.zz_archived_purchase_orders_20261116 add column if not exists po_id uuid;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists po_code text;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists supplier_id text;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists order_date date;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists notes text;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists total_amount numeric;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists status text;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists created_at timestamp with time zone;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists receipt_idempotency_key text;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists master02_key uuid;
alter table public.zz_archived_purchase_orders_20261116 add column if not exists master02_request jsonb;
create unique index if not exists purchase_orders_master02_key_idx ON public.zz_archived_purchase_orders_20261116 USING btree (master02_key) WHERE (master02_key IS NOT NULL);
create unique index if not exists purchase_orders_receipt_idempotency_key_idx ON public.zz_archived_purchase_orders_20261116 USING btree (receipt_idempotency_key) WHERE (receipt_idempotency_key IS NOT NULL);

-- Bảng hnm_approval_requests đúng như production đo 2026-12-12 (7 cột, 0 dòng); phục vụ migration 20261212020000.
create table if not exists public.hnm_approval_requests (
  id uuid primary key default gen_random_uuid(),
  request_code character varying(50) not null,
  title character varying(255) not null,
  creator_name character varying(255),
  amount numeric default 0,
  status character varying(50) default 'PENDING',
  created_at timestamp with time zone not null default timezone('utc', now())
);

-- Bảng staff và hnm_staff_profiles (production đo 2026-12-13: staff 0 dòng, 5 cột lương, hnm_staff_profiles 10 dòng);
-- phục vụ migration 20261213140000. Chỉ giữ các cột migration dùng; production còn nhiều cột khác.
create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  staff_code text,
  full_name text,
  position text,
  department text,
  job_title text,
  role text,
  position_code text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  status text,
  base_salary numeric default 0,
  net_income numeric default 0,
  agree_income numeric default 0,
  allowances numeric default 0,
  ot_total_amount numeric default 0
);
create table if not exists public.hnm_staff_profiles (
  id uuid primary key default gen_random_uuid(),
  employee_code text,
  full_name text,
  department text,
  job_title text,
  base_salary numeric,
  status text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  role text,
  user_id uuid,
  skill_qualification_level integer,
  health_cert_expiry date
);

-- Thêm tay (T-0180): baseline sinh từ catalog cũ thiếu 3 bảng mà migration 20261216150000 sửa. Cột rút gọn theo production 2026-12-16 (đã đọc bằng dbread).
create table if not exists public.hnm_dishes (
  id uuid primary key default gen_random_uuid(),
  dish_name character varying not null,
  category character varying,
  status character varying,
  created_at timestamp with time zone not null default now()
);
create table if not exists public.hnm_dish_bom (
  id uuid primary key default gen_random_uuid(),
  bom_version_id uuid,
  ingredient_id character varying not null,
  quantity_per_serving numeric not null,
  unit character varying not null
);
create table if not exists public.hnm_ingredient_prices (
  id uuid primary key default gen_random_uuid(),
  ingredient_id character varying not null references public.hnm_ingredients (ingredient_id) on delete cascade,
  price numeric not null check (price >= 0),
  effective_date date not null,
  supplier_id text,
  invoice_ref text,
  note text,
  created_by text not null,
  created_at timestamp with time zone not null default now()
);

-- THÊM TAY (T-0204, 2026-12-25): 4 bảng tiền/hợp đồng mà migration 20261225110000 siết quyền đọc. Cột lấy từ information_schema production (chỉ đọc),
-- cùng quy ước với các bảng trên (không DEFAULT/CHECK/khóa ngoại/RLS). Sinh lại bằng build-production-baseline-fixture.mjs sẽ ghi đè khối này.
create table if not exists public.hnm_bonus_payouts (
  payout_id uuid not null, payout_code character varying not null, period_id uuid not null, employee_id character varying not null,
  employee_name character varying not null, amount numeric not null, paid_at timestamp with time zone not null, paid_by uuid,
  status character varying not null, note text, created_at timestamp with time zone not null, PRIMARY KEY (payout_id)
);
create table if not exists public.hnm_contract_addenda (
  id uuid not null, contract_id uuid not null, idempotency_key uuid not null, addendum_code text not null, title text not null,
  effective_from date not null, effective_to date, value_delta numeric not null, description text not null, status text not null,
  created_by uuid not null, created_at timestamp with time zone not null, PRIMARY KEY (id)
);
create table if not exists public.hnm_contracts (
  id uuid not null, contract_code character varying not null, partner_name character varying not null, start_date date, end_date date,
  total_value numeric, paid_amount numeric, status character varying, created_at timestamp with time zone not null, contract_type text,
  notes text, created_by uuid, description text, expiry_date date, sign_date date, contract_name text, partner_id text, file_url text,
  signed_by text, updated_at timestamp with time zone, PRIMARY KEY (id)
);
create table if not exists public.hnm_kpi_employee_scores (
  score_id uuid not null, period_id uuid not null, employee_id character varying not null, employee_name character varying not null,
  employee_role character varying, total_score numeric not null, max_score numeric not null, grade character varying not null,
  bonus_eligible boolean not null, bonus_amount numeric not null, incidents_count integer not null, evaluated_by uuid,
  evaluated_at timestamp with time zone, note text, created_at timestamp with time zone not null, updated_at timestamp with time zone not null,
  kpi_score numeric not null, sla_score numeric not null, has_fatal_food_safety boolean not null, has_fatal_work_safety boolean not null,
  has_data_fraud boolean not null, weight_kpi numeric not null, weight_sla numeric not null, legacy_eval_id bigint, PRIMARY KEY (score_id)
);
