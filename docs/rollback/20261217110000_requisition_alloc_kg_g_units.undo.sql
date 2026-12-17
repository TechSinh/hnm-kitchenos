-- Hoàn tác 20261217110000_requisition_alloc_kg_g_units.sql: bỏ dòng quy đổi khỏi fn_allocate_requisitions rồi xoá hàm trợ giúp.
-- Phiếu đã phân bổ trong lúc migration có hiệu lực giữ nguyên allocated_items đã quy đổi (không đổi ngược).
do $$
declare
  def text;
  new_def text;
begin
  def := pg_get_functiondef('public.fn_allocate_requisitions(uuid,jsonb)'::regprocedure);
  if def not like '%fn_normalize_alloc_units%' then return; end if;
  new_def := regexp_replace(def, E'\\n\\n  p_allocations := public\\.fn_normalize_alloc_units\\(p_allocations\\);', '', 'i');
  if new_def = def then
    raise exception 'Không gỡ được bước quy đổi khỏi fn_allocate_requisitions';
  end if;
  execute new_def;
end $$;
drop function if exists public.fn_normalize_alloc_units(jsonb);
