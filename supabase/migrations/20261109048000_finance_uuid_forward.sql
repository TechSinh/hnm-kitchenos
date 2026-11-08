-- Không sinh UUID mới cho mã nghiệp vụ cũ; chuyển toàn bộ hoặc dừng giao dịch.
do $$
declare
  item record;
  fk record;
  saved_fks jsonb := '[]'::jsonb;
  parent_type text;
  child_type text;
  invalid_count bigint;
begin
  select udt_name into parent_type from information_schema.columns
    where table_schema='public' and table_name='ingredients' and column_name='ingredient_id';
  if parent_type is null or parent_type not in ('uuid','text','varchar') then
    raise exception 'Không thể nâng cấp: thiếu hoặc sai kiểu ingredients.ingredient_id';
  end if;

  for item in
    select c.table_name, c.udt_name from information_schema.columns c
    where c.table_schema='public' and c.column_name='ingredient_id'
      and c.table_name in ('inventory_batches','confidential_supplier_contracts')
  loop
    if item.udt_name not in ('uuid','text','varchar') then
      raise exception 'Không thể nâng cấp %.ingredient_id: kiểu % không hỗ trợ', item.table_name, item.udt_name;
    end if;
    execute format(
      'select count(*) from public.%I where ingredient_id is not null and ingredient_id::text !~* %L',
      item.table_name, '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ) into invalid_count;
    if invalid_count > 0 then
      raise exception 'Có % mã nguyên liệu không phải UUID trong %; cần đối soát', invalid_count, item.table_name;
    end if;
  end loop;
  select udt_name into child_type from information_schema.columns
    where table_schema='public' and table_name='inventory_batches' and column_name='ingredient_id';
  if child_type is null then raise exception 'Thiếu inventory_batches.ingredient_id'; end if;
  select count(*) into invalid_count from public.ingredients
    where ingredient_id::text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  if invalid_count > 0 then raise exception 'Có % mã nguyên liệu không phải UUID; cần đối soát', invalid_count; end if;
  if exists (select 1 from public.ingredients group by lower(ingredient_id::text) having count(*) > 1) then
    raise exception 'Mã nguyên liệu trùng khi chuyển sang UUID';
  end if;

  if parent_type <> 'uuid' or exists (
    select 1 from information_schema.columns where table_schema='public'
      and table_name in ('inventory_batches','confidential_supplier_contracts')
      and column_name='ingredient_id' and udt_name <> 'uuid'
  ) then
    if exists (
      select 1 from pg_constraint c
      where c.contype='f' and c.confrelid='public.ingredients'::regclass
        and (c.conrelid not in (select oid from pg_class where oid=to_regclass('public.inventory_batches')
                                  or oid=to_regclass('public.confidential_supplier_contracts'))
          or cardinality(c.conkey) <> 1 or cardinality(c.confkey) <> 1
          or (select attname from pg_attribute where attrelid=c.conrelid and attnum=c.conkey[1]) <> 'ingredient_id'
          or (select attname from pg_attribute where attrelid=c.confrelid and attnum=c.confkey[1]) <> 'ingredient_id')
    ) then raise exception 'Có khóa ngoại nguyên liệu khác cần đối soát trước khi chuyển UUID'; end if;
    for fk in
      select c.conrelid::regclass::text as table_name, c.conname, pg_get_constraintdef(c.oid) as definition
      from pg_constraint c where c.contype='f' and c.confrelid='public.ingredients'::regclass
    loop
      saved_fks := saved_fks || jsonb_build_array(jsonb_build_object('table_name',fk.table_name,'name',fk.conname,'definition',fk.definition));
      execute format('alter table %s drop constraint %I', fk.table_name, fk.conname);
    end loop;
    if parent_type <> 'uuid' then
      alter table public.ingredients alter column ingredient_id type uuid using ingredient_id::uuid;
    end if;
    for item in
      select table_name from information_schema.columns
      where table_schema='public' and table_name in ('inventory_batches','confidential_supplier_contracts')
        and column_name='ingredient_id' and udt_name <> 'uuid'
    loop
      execute format('alter table public.%I alter column ingredient_id type uuid using ingredient_id::uuid', item.table_name);
    end loop;
    for fk in select * from jsonb_to_recordset(saved_fks) as x(table_name text, name text, definition text) loop
      execute format('alter table %s add constraint %I %s', fk.table_name, fk.name, fk.definition);
    end loop;
  end if;
  for item in
    select table_name from information_schema.columns
    where table_schema='public' and table_name in ('inventory_batches','confidential_supplier_contracts')
      and column_name='ingredient_id'
  loop
    if not exists (
      select 1 from pg_constraint c
      where c.contype='f' and c.conrelid=to_regclass(format('public.%I',item.table_name))
        and c.confrelid='public.ingredients'::regclass
        and cardinality(c.conkey)=1 and cardinality(c.confkey)=1
        and (select attname from pg_attribute where attrelid=c.conrelid and attnum=c.conkey[1])='ingredient_id'
        and (select attname from pg_attribute where attrelid=c.confrelid and attnum=c.confkey[1])='ingredient_id'
    ) then
      execute format('alter table public.%I add constraint %I foreign key (ingredient_id) references public.ingredients(ingredient_id) on delete restrict',
        item.table_name, item.table_name || '_ingredient_id_forward_fkey');
    end if;
  end loop;
end $$;

-- Giữ nguyên công thức Master 02 và khóa chống trùng khi mở RPC cho kế toán.
do $upgrade$
begin
  if to_regprocedure('public.fn_create_master02_po(uuid,jsonb)') is not null then
    execute $definition$
      create or replace function public.fn_create_master02_po(p_key uuid, p_request jsonb)
      returns uuid language plpgsql security definer set search_path = public, pg_temp as $body$
      declare
        existing public.purchase_orders%rowtype;
        header public.purchase_orders%rowtype;
        item jsonb;
        qty numeric;
        unit_price numeric;
        sum_total numeric := 0;
        item_row public.purchase_order_details%rowtype;
      begin
        if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','FINANCE') then
          raise exception 'Chỉ ADMIN hoặc FINANCE được phát hành PO';
        end if;
        if p_key is null or jsonb_typeof(p_request) is distinct from 'object'
          or nullif(btrim(p_request->>'po_code'), '') is null or nullif(p_request->>'supplier_id','') is null
          or nullif(p_request->>'order_date','') is null or jsonb_typeof(p_request->'items') is distinct from 'array' then
          raise exception 'Thông tin PO không hợp lệ';
        end if;
        if jsonb_array_length(p_request->'items') not between 1 and 500 then raise exception 'PO phải có từ 1 đến 500 dòng'; end if;
        perform pg_advisory_xact_lock(14, hashtext(p_key::text));
        select * into existing from public.purchase_orders where master02_key = p_key;
        if found then
          if existing.master02_request is distinct from p_request then raise exception 'Khóa chống trùng đã được dùng cho PO khác'; end if;
          return existing.po_id;
        end if;
        if not exists (select 1 from public.suppliers where supplier_id::text = p_request->>'supplier_id' and status = 'ACTIVE') then
          raise exception 'Nhà cung cấp không tồn tại hoặc không hoạt động';
        end if;
        for item in select value from jsonb_array_elements(p_request->'items') loop
          if nullif(item->>'ingredient_id','') is null or not exists (select 1 from public.ingredients where ingredient_id::text = item->>'ingredient_id') then raise exception 'Nguyên liệu không hợp lệ'; end if;
          qty := public.fn_master02_quantity(nullif(item->>'cleanNormPerServing','')::numeric, nullif(item->>'estimatedServings','')::numeric,
            nullif(item->>'recoveryRate','')::numeric, nullif(item->>'approvedBufferRate','')::numeric, nullif(item->>'packageSize','')::numeric);
          unit_price := nullif(item->>'unit_price','')::numeric;
          if unit_price is null or unit_price::text in ('NaN','Infinity','-Infinity') or unit_price < 0 then raise exception 'Đơn giá không hợp lệ'; end if;
          sum_total := sum_total + qty * unit_price;
        end loop;
        header := jsonb_populate_record(null::public.purchase_orders, jsonb_build_object('supplier_id', p_request->>'supplier_id'));
        insert into public.purchase_orders(po_code,supplier_id,order_date,notes,total_amount,status,master02_key,master02_request)
        values (btrim(p_request->>'po_code'),header.supplier_id,(p_request->>'order_date')::date,nullif(p_request->>'notes',''),sum_total,'DRAFT',p_key,p_request)
        returning * into header;
        for item in select value from jsonb_array_elements(p_request->'items') loop
          qty := public.fn_master02_quantity((item->>'cleanNormPerServing')::numeric,(item->>'estimatedServings')::numeric,
            (item->>'recoveryRate')::numeric,(item->>'approvedBufferRate')::numeric,(item->>'packageSize')::numeric);
          item_row := jsonb_populate_record(null::public.purchase_order_details, jsonb_build_object('ingredient_id', item->>'ingredient_id'));
          insert into public.purchase_order_details(po_id,ingredient_id,quantity,unit,unit_price,total_price,clean_norm_per_serving,estimated_servings,recovery_rate,approved_buffer_rate,package_size)
          select header.po_id,item_row.ingredient_id,qty,i.unit,(item->>'unit_price')::numeric,qty*(item->>'unit_price')::numeric,
            (item->>'cleanNormPerServing')::numeric,(item->>'estimatedServings')::numeric,(item->>'recoveryRate')::numeric,(item->>'approvedBufferRate')::numeric,(item->>'packageSize')::numeric
          from public.ingredients i where i.ingredient_id::text = item->>'ingredient_id';
        end loop;
        update public.purchase_orders set status='SENT' where po_id=header.po_id;
        return header.po_id;
      end $body$
    $definition$;
  end if;
end $upgrade$;

-- Các bảng có thể do schema tiền nhiệm tạo; không bật RLS thay đổi quyền của vai trò khác.
do $$
declare table_name text; rls_enabled boolean;
begin
  foreach table_name in array array['supplier_payables','supplier_payments','purchase_orders',
    'purchase_order_details','payroll_advances','confidential_supplier_contracts'] loop
    if to_regclass(format('public.%I', table_name)) is not null then
      select relrowsecurity into rls_enabled from pg_class where oid=to_regclass(format('public.%I',table_name));
      if not rls_enabled then
        raise notice 'Bảng % chưa bật RLS; chưa cấp quyền FINANCE, cần rà soát chính sách hiện hữu', table_name;
      else
        execute format('grant select on public.%I to authenticated', table_name);
        execute format('drop policy if exists finance_forward_select on public.%I', table_name);
        execute format('create policy finance_forward_select on public.%I for select to authenticated using (public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
      end if;
    end if;
  end loop;
end $$;

-- Không cấp ghi trực tiếp sổ công nợ/đối soát để tránh bỏ qua nghiệp vụ.
do $$
declare table_name text;
begin
  foreach table_name in array array['hnm_payrolls','daily_operating_costs'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('grant select, insert, update on public.%I to authenticated', table_name);
    execute format('drop policy if exists finance_forward_select on public.%I', table_name);
    execute format('drop policy if exists finance_forward_insert on public.%I', table_name);
    execute format('drop policy if exists finance_forward_update on public.%I', table_name);
    execute format('create policy finance_forward_select on public.%I for select to authenticated using (public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
    execute format('create policy finance_forward_insert on public.%I for insert to authenticated with check (public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
    execute format('create policy finance_forward_update on public.%I for update to authenticated using (public.get_user_role(auth.uid()) = ''FINANCE'') with check (public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
  end loop;
end $$;
notify pgrst, 'reload schema';
