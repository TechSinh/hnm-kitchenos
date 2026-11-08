-- CHỈ DÙNG CHO PGLITE LOCAL TEST. Không áp dụng lên Supabase.
-- Số liệu trong bảng này hoàn toàn tách biệt với tồn kho và POS thật.
create table public.local_test_wip_stock (
  product_id uuid primary key,
  source_quantity numeric not null check (source_quantity >= 0),
  wip_quantity numeric not null default 0 check (wip_quantity >= 0)
);

create function public.fn_transfer_to_wip(
  p_product_id uuid, p_quantity numeric, p_user_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_product_id is null or p_user_id is null or p_quantity is null
    or p_quantity <= 0 or p_quantity = 'NaN'::numeric then
    raise exception 'LOCAL TEST: thông tin chuyển WIP không hợp lệ';
  end if;

  update public.local_test_wip_stock
  set source_quantity = source_quantity - p_quantity,
      wip_quantity = wip_quantity + p_quantity
  where product_id = p_product_id and source_quantity >= p_quantity;
  if not found then
    raise exception 'LOCAL TEST: không tìm thấy sản phẩm hoặc không đủ tồn kho giả lập';
  end if;
  return jsonb_build_object('success', true, 'message',
    'LOCAL TEST: đã chuyển tồn kho giả lập; không ảnh hưởng dữ liệu thật.');
end;
$$;

create function public.fn_backflush_kitchen_shift(p_shift_id uuid, p_user_id uuid)
returns jsonb
language plpgsql
as $$
begin
  return jsonb_build_object('success', false, 'message',
    'LOCAL TEST: chưa mô phỏng chốt ca vì chưa có dữ liệu POS và BOM đáng tin cậy.');
end;
$$;

revoke all on public.local_test_wip_stock from public, anon, authenticated;
revoke execute on function public.fn_transfer_to_wip(uuid, numeric, uuid) from public, anon;
revoke execute on function public.fn_backflush_kitchen_shift(uuid, uuid) from public, anon, authenticated;
grant execute on function public.fn_transfer_to_wip(uuid, numeric, uuid) to authenticated;
