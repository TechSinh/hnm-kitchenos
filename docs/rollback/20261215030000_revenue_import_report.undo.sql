-- Hoàn tác 20261215030000_revenue_import_report.sql (KHÔNG chạy tự động). Xoá luôn dữ liệu doanh thu đã nhập.
drop function if exists public.fn_revenue_report(date, date);
drop function if exists public.fn_import_revenue_lines(jsonb);
drop table if exists public.hnm_revenue_lines;
notify pgrst, 'reload schema';
