-- M7.4: Cho phép role BEP ghi kế hoạch sản xuất (thực tế user bep@hnm.vn có role=BEP, không phải CHEF)
drop policy if exists plan_write_chef on hnm_production_plans;
create policy plan_write_chef on hnm_production_plans for insert
  with check (get_user_role() = ANY (ARRAY['ADMIN','MANAGER','CHEF','BEP_TRUONG','BEP']));

drop policy if exists plan_update_chef on hnm_production_plans;
create policy plan_update_chef on hnm_production_plans for update
  using (get_user_role() = ANY (ARRAY['ADMIN','MANAGER','CHEF','BEP_TRUONG','BEP']))
  with check (get_user_role() = ANY (ARRAY['ADMIN','MANAGER','CHEF','BEP_TRUONG','BEP']));