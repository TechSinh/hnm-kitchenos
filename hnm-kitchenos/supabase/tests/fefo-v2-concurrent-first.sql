begin;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select ingredient_id from public.ingredients where ingredient_id = '10000000-0000-0000-0000-000000000001' for update;
select pg_sleep(12);
select public.fn_process_export_fefo_v2(
  '20000000-0000-0000-0000-000000000011', 'PX-CONC-1', current_date, 'INTERNAL_B1', null,
  '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":8}]'::jsonb, array['B1','Hầm B1']
);
commit;
