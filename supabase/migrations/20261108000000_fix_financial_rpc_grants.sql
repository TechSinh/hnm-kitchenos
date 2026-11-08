grant execute on function public.fn_financial_summary(date) to postgres, authenticated, service_role;
grant execute on function public.fn_process_export(text, date, text, text, jsonb) to postgres, authenticated, service_role;

notify pgrst, 'reload schema';
