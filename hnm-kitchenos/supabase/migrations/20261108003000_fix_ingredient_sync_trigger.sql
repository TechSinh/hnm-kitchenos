create or replace function public.sync_ingredient_names()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.item_name is null and new.ingredient_name is not null then
    new.item_name := new.ingredient_name;
  end if;
  if new.ingredient_name is null and new.item_name is not null then
    new.ingredient_name := new.item_name;
  end if;
  if new.import_price is null and new.standard_price is not null then
    new.import_price := new.standard_price;
  end if;
  if new.unit_of_measure is null and new.unit is not null then
    new.unit_of_measure := new.unit;
  end if;
  return new;
end;
$$;

notify pgrst, 'reload schema';
