-- Hoàn tác bản nháp T-0208. Xóa sổ (mất dữ liệu trong sổ): chỉ dùng khi bảng còn rỗng hoặc đã sao lưu.
begin;
drop view if exists public.v_ward_meal_totals;
drop function if exists public.fn_report_ward_meal_count(date, text, text, text, integer, text, text);
drop function if exists public.fn_ward_meal_cutoff(date);
drop table if exists public.hnm_ward_meal_count_log;
commit;
