create or replace function public.fn_deliver_production_batch(
  p_batch_id uuid,
  p_delivered_qty numeric
)
returns public.production_batches
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.production_batches;
begin
  if coalesce(p_delivered_qty, 0) <= 0 then
    raise exception 'Số lượng bàn giao phải lớn hơn 0';
  end if;

  update public.production_batches
     set status = 'DELIVERED',
         delivered_qty = p_delivered_qty
   where batch_id = p_batch_id
   returning * into result;

  if result.batch_id is null then
    raise exception 'Không tìm thấy mẻ sản xuất';
  end if;
  return result;
end;
$$;

grant execute on function public.fn_deliver_production_batch(uuid, numeric) to authenticated;
