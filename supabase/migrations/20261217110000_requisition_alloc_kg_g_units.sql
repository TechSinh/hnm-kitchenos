-- T-0189: phiếu yêu cầu bếp -> kho quy đổi kg <-> g theo đơn vị kho (anh Sinh 2026-12-17: "ok làm quy đổi").
-- Lỗi gốc (T-0188): bếp gọi "Muối hạt 2 kg", kho tính g sau T-0187, nhưng fn_allocate_requisitions trừ/giữ from_stock_qty thẳng vào
-- hnm_ingredients.stock_quantity không đổi đơn vị -> bị hiểu là 2 g.
-- Cách vá: không viết lại cả hàm (production còn dòng cổng vai trò do role_gates_batch3 chèn vào). Chỉ chèn MỘT dòng sau kiểm tra
-- p_allocations: p_allocations := fn_normalize_alloc_units(p_allocations). Bản đã quy đổi được lưu vào allocated_items nên
-- fn_create_issues_from_allocation và fn_dept_confirm_receipt (đọc allocated_items) dùng đúng đơn vị kho mà không cần sửa.
-- Chỉ quy đổi cặp kg <-> g (có dòng ingredient trong hnm_ingredients). Đơn vị lệch kiểu khác, dòng không có đơn vị hoặc mã chưa có trong danh mục
-- giữ nguyên như trước (không báo lỗi, để không làm vỡ phiếu cũ). Chạy lặp được: dòng đã ở đơn vị kho thì không đổi lần nữa.
create or replace function public.fn_normalize_alloc_units(p_allocations jsonb)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(
    case when conv.factor is null then e.elem
    else e.elem
      || jsonb_build_object('unit', conv.to_unit)
      || case when e.elem ? 'from_stock_qty' then jsonb_build_object('from_stock_qty', round((e.elem->>'from_stock_qty')::numeric * conv.factor, 3)) else '{}'::jsonb end
      || case when e.elem ? 'order_more_qty' then jsonb_build_object('order_more_qty', round((e.elem->>'order_more_qty')::numeric * conv.factor, 3)) else '{}'::jsonb end
      || case when e.elem ? 'requested_qty' then jsonb_build_object('requested_qty', round((e.elem->>'requested_qty')::numeric * conv.factor, 3)) else '{}'::jsonb end
    end order by e.ord), '[]'::jsonb)
  from jsonb_array_elements(coalesce(p_allocations, '[]'::jsonb)) with ordinality as e(elem, ord)
  left join lateral (
    select case
             when lower(btrim(coalesce(e.elem->>'unit', ''))) = 'kg' and lower(btrim(g.unit)) = 'g' then 1000::numeric
             when lower(btrim(coalesce(e.elem->>'unit', ''))) = 'g' and lower(btrim(g.unit)) = 'kg' then 0.001::numeric
           end as factor,
           lower(btrim(g.unit)) as to_unit
      from public.hnm_ingredients g
     where g.ingredient_id = nullif(btrim(coalesce(e.elem->>'ingredient_id', e.elem->>'material_code', e.elem->>'ingredient_code', '')), '')
  ) conv on true;
$$;
revoke all on function public.fn_normalize_alloc_units(jsonb) from public, anon, authenticated;

do $$
declare
  def text;
  new_def text;
begin
  def := pg_get_functiondef('public.fn_allocate_requisitions(uuid,jsonb)'::regprocedure);
  if def like '%fn_normalize_alloc_units%' then return; end if;
  new_def := regexp_replace(
    def,
    '(p_allocations phai la mang JSON'';\s*END IF;)',
    E'\\1\n\n  p_allocations := public.fn_normalize_alloc_units(p_allocations);',
    'i'
  );
  if new_def = def then
    raise exception 'Không chèn được bước quy đổi đơn vị vào fn_allocate_requisitions';
  end if;
  execute new_def;
end $$;
