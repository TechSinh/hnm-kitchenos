alter table public.products add column if not exists product_id uuid default gen_random_uuid();
update public.products set product_id = gen_random_uuid() where product_id is null;
create unique index if not exists products_product_id_unique on public.products(product_id);

update public.waste_records w
set product_id = p.product_id
from public.products p
where w.product_id = p.id
  and exists (
    select 1 from pg_attribute
    where attrelid = 'public.products'::regclass
      and attname = 'id'
      and not attisdropped
  );

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'waste_records_product_id_fkey'
      and conrelid = 'public.waste_records'::regclass
  ) then
    alter table public.waste_records
      add constraint waste_records_product_id_fkey
      foreign key (product_id)
      references public.products(product_id)
      on delete restrict;
  end if;
end;
$$;

notify pgrst, 'reload schema';
