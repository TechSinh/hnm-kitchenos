-- Giữ lại dữ liệu lịch sử để đối soát; bản ghi ghi mới hoặc sửa phải có nhiệt độ hữu hạn.
alter table public.sabl_delivery_records
  add constraint sabl_dispatch_temp_finite check (
    dispatch_temp::text not in ('NaN', 'Infinity', '-Infinity')
  ) not valid,
  add constraint sabl_handoff_temp_finite check (
    handoff_temp is null or handoff_temp::text not in ('NaN', 'Infinity', '-Infinity')
  ) not valid;
