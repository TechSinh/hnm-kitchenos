-- T-0194: đơn vị gõ sai ở danh mục nguyên liệu (`Qủa`, `cai`). Trigger sửa lỗi gõ đã biết khi thêm/sửa đơn vị,
-- và sửa 2 dòng hiện có (production: BHQ001 `Qủa`, BVD092 `cai`; 0 tồn, 0 phiếu nhập). KHÔNG đụng `ươ` (BVD101, găng tay): chưa biết đơn vị đúng, chờ anh/bếp trưởng.
-- shortcut: chỉ 2 lỗi gõ đã gặp, thêm cặp khi gặp lỗi mới.
-- Hoàn tác: docs/rollback/20261217140000_normalize_ingredient_unit_typos.undo.sql

create or replace function public.fn_normalize_ingredient_unit()
returns trigger
language plpgsql
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_u text := btrim(normalize(coalesce(new.unit, ''), NFC));
  v_fixed text;
begin
  v_fixed := case lower(v_u) when 'qủa' then 'quả' when 'cai' then 'cái' else null end;
  if v_fixed is not null then
    -- giữ kiểu viết hoa chữ đầu của người nhập
    new.unit := case when left(v_u, 1) = upper(left(v_u, 1)) then upper(left(v_fixed, 1)) || substr(v_fixed, 2) else v_fixed end;
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_normalize_ingredient_unit on public.hnm_ingredients;
create trigger trg_normalize_ingredient_unit
before insert or update of unit on public.hnm_ingredients
for each row execute function public.fn_normalize_ingredient_unit();

update public.hnm_ingredients set unit = unit where lower(btrim(unit)) in ('qủa', 'cai');
