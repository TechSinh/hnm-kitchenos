begin;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select public.fn_prepare_therapeutic_orders_bom_fefo(
  (select production_batch_id from public.hnm_therapeutic_orders where id='50000000-0000-0000-0000-000000000001'),
  array['50000000-0000-0000-0000-000000000001'::uuid], '20000000-0000-0000-0000-000000000011');
select pg_sleep(15);
commit;
