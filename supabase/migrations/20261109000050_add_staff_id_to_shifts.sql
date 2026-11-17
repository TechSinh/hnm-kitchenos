-- Bù cột staff_id bị thiếu trong bảng shifts (có trên Staging nhưng thiếu trong core_schema.sql)
alter table public.shifts
  add column if not exists staff_id uuid;

-- Đồng bộ dữ liệu cũ từ user_id sang staff_id (nếu có)
update public.shifts
set staff_id = user_id
where staff_id is null;