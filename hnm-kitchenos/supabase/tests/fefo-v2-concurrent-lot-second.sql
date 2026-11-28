begin;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select public.fn_process_export_fefo_v2(
  '20000000-0000-0000-0000-000000000014', 'PX-CONC-4', current_date, 'INTERNAL_B1', null,
  '[{"ingredient_id":"10000000-0000-0000-0000-000000000003","quantity":8}]'::jsonb, array['B1','Hầm B1']
);
commit;
