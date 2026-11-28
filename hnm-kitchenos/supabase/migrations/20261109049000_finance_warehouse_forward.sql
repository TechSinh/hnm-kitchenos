-- Không cấp quyền ghi trực tiếp sổ công nợ hoặc đối soát để tránh bỏ qua kiểm soát nghiệp vụ.
do $$
declare table_name text; rls_enabled boolean;
begin
  foreach table_name in array array['supplier_payables','supplier_payments','purchase_orders',
    'purchase_order_details','payroll_advances','confidential_supplier_contracts',
    'hnm_canteen_pos_reconciliations','hnm_payrolls','daily_operating_costs'] loop
    if to_regclass(format('public.%I', table_name)) is null then
      raise notice 'Thiếu bảng %, chưa cấp quyền FINANCE', table_name;
      continue;
    end if;
    select relrowsecurity into rls_enabled from pg_class where oid=to_regclass(format('public.%I',table_name));
    if not rls_enabled then
      raise notice 'Bảng % chưa bật RLS; chưa cấp quyền FINANCE', table_name;
      continue;
    end if;
    execute format('grant select on public.%I to authenticated', table_name);
    execute format('drop policy if exists finance_forward_490_select on public.%I', table_name);
    execute format('create policy finance_forward_490_select on public.%I for select to authenticated using (public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
    if table_name in ('hnm_payrolls','daily_operating_costs') then
      execute format('grant insert, update on public.%I to authenticated', table_name);
      execute format('drop policy if exists finance_forward_490_insert on public.%I', table_name);
      execute format('drop policy if exists finance_forward_490_update on public.%I', table_name);
      execute format('create policy finance_forward_490_insert on public.%I for insert to authenticated with check (public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
      execute format('create policy finance_forward_490_update on public.%I for update to authenticated using (public.get_user_role(auth.uid()) = ''FINANCE'') with check (public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
    end if;
  end loop;
end $$;

-- Mở quyền RPC Master 02 mà không thay đổi công thức hay rào chắn hiện hành.
do $upgrade$
begin
  if to_regprocedure('public.fn_create_master02_po(uuid,jsonb)') is null then
    raise notice 'Thiếu RPC Master 02; chưa cấp quyền phát hành PO';
    return;
  end if;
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
  revoke all on function public.fn_create_master02_po(uuid,jsonb) from public, anon;
  grant execute on function public.fn_create_master02_po(uuid,jsonb) to authenticated;
end $upgrade$;

-- Ảnh chụp đối soát không đồng nghĩa với khóa sổ ca.
do $upgrade$
begin
  if to_regclass('public.hnm_canteen_pos_reconciliations') is null
    or to_regclass('public.sales_transactions') is null
    or to_regprocedure('public.fn_canteen_pos_summary(date,smallint)') is null
    or to_regprocedure('public.fn_record_canteen_reconciliation(uuid,date,smallint,numeric,numeric,numeric)') is null then
    raise notice 'Thiếu bảng hoặc RPC đối soát POS; chưa cấp quyền FINANCE';
  else
    execute $definition$
      create or replace function public.fn_canteen_pos_summary(p_date date,p_floor smallint)
      returns jsonb language plpgsql security definer set search_path=public,pg_temp as $body$
      declare revenue numeric; n bigint; unassigned bigint; invalid_count bigint;
      begin
        if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CASHIER','FINANCE') then
          raise exception 'Không có quyền xem doanh thu đối soát POS';
        end if;
        if p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4) then raise exception 'Ngày hoặc tầng đối soát không hợp lệ'; end if;
        select count(*), coalesce(sum(total_gross_amount),0), count(*) filter (where total_gross_amount is null or total_gross_amount < 0)
          into n,revenue,invalid_count from public.sales_transactions
          where status='COMPLETED' and floor=p_floor
            and created_at >= ((p_date + time '11:00') at time zone 'Asia/Ho_Chi_Minh')
            and created_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
        if invalid_count > 0 then raise exception 'Doanh thu POS có giao dịch thiếu hoặc sai số tiền'; end if;
        select count(*) into unassigned from public.sales_transactions
          where status='COMPLETED' and floor is null
            and created_at >= ((p_date + time '11:00') at time zone 'Asia/Ho_Chi_Minh')
            and created_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
        return jsonb_build_object('revenue',revenue::text,'transaction_count',n,'unassigned_count',unassigned);
      end $body$
    $definition$;
    execute $definition$
      create or replace function public.fn_record_canteen_reconciliation(p_key uuid,p_date date,p_floor smallint,p_opening numeric,p_cash numeric,p_transfer numeric)
      returns public.hnm_canteen_pos_reconciliations language plpgsql security definer set search_path=public,pg_temp as $body$
      declare item public.hnm_canteen_pos_reconciliations; summary jsonb; revenue numeric;
      begin
        if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CASHIER','FINANCE') then raise exception 'Không có quyền ghi đối soát POS'; end if;
        if p_key is null or p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4)
          or p_opening is null or p_cash is null or p_transfer is null
          or p_opening::text in ('NaN','Infinity','-Infinity') or p_cash::text in ('NaN','Infinity','-Infinity') or p_transfer::text in ('NaN','Infinity','-Infinity')
          or p_opening < 0 or p_cash < 0 or p_transfer < 0 or p_opening > 1000000000000 or p_cash > 1000000000000 or p_transfer > 1000000000000
          or p_opening <> trunc(p_opening) or p_cash <> trunc(p_cash) or p_transfer <> trunc(p_transfer) then raise exception 'Ngày, tầng hoặc số tiền đối soát không hợp lệ'; end if;
        perform pg_advisory_xact_lock(28,hashtext(p_key::text));
        select * into item from public.hnm_canteen_pos_reconciliations where idempotency_key=p_key;
        if found then
          if item.created_by <> auth.uid() or item.shift_date <> p_date or item.floor <> p_floor or item.opening_cash <> p_opening or item.counted_cash <> p_cash or item.transfer_amount <> p_transfer then
            raise exception 'Khóa chống trùng đã được dùng cho phiếu khác';
          end if;
          return item;
        end if;
        if clock_timestamp() < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh') then raise exception 'Chỉ ghi đối soát sau khi kết thúc ca trưa 13:00'; end if;
        summary := public.fn_canteen_pos_summary(p_date,p_floor);
        revenue := (summary->>'revenue')::numeric;
        insert into public.hnm_canteen_pos_reconciliations(idempotency_key,created_by,shift_date,floor,opening_cash,counted_cash,transfer_amount,pos_revenue,transaction_count,unassigned_count,variance_amount)
          values(p_key,auth.uid(),p_date,p_floor,p_opening,p_cash,p_transfer,revenue,(summary->>'transaction_count')::bigint,(summary->>'unassigned_count')::bigint,p_cash-p_opening+p_transfer-revenue)
          returning * into item;
        return item;
      end $body$
    $definition$;
    revoke all on function public.fn_canteen_pos_summary(date,smallint), public.fn_record_canteen_reconciliation(uuid,date,smallint,numeric,numeric,numeric) from public, anon;
    grant execute on function public.fn_canteen_pos_summary(date,smallint), public.fn_record_canteen_reconciliation(uuid,date,smallint,numeric,numeric,numeric) to authenticated;
  end if;
  if to_regclass('public.hnm_pos_devices') is null or to_regclass('public.hnm_pos_device_sync_status') is null
    or to_regprocedure('public.fn_pos_sync_status(date,smallint)') is null then
    raise notice 'Thiếu bảng hoặc RPC trạng thái đồng bộ POS';
  else
    execute $definition$
      create or replace function public.fn_pos_sync_status(p_date date, p_floor smallint)
      returns jsonb language plpgsql security definer set search_path = public, pg_temp as $body$
      declare device_count bigint; synced_count bigint;
      begin
        if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','CASHIER','FINANCE') then
          raise exception 'Không có quyền xem trạng thái đồng bộ POS';
        end if;
        if p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4) then
          raise exception 'Ngày hoặc tầng POS không hợp lệ';
        end if;
        select count(*), count(*) filter (where s.synced)
          into device_count, synced_count from public.hnm_pos_devices d
          left join public.hnm_pos_device_sync_status s on s.device_id = d.id and s.shift_date = p_date
          where d.floor = p_floor and d.registered_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
        return jsonb_build_object('devices',device_count,'synced',synced_count,'close_available',false);
      end $body$
    $definition$;
    revoke all on function public.fn_pos_sync_status(date,smallint) from public, anon;
    grant execute on function public.fn_pos_sync_status(date,smallint) to authenticated;
  end if;
end $upgrade$;

-- Chỉ chuẩn hóa đầu vào; nội bộ FEFO tiếp tục khóa lô và xử lý chống trùng.
do $upgrade$
begin
  if to_regclass('public.warehouse_catalog') is null
    or to_regprocedure('public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])') is null
    or to_regprocedure('public.fn_process_export_fefo_v2(uuid,text,date,text,text,jsonb,text[])') is null then
    raise notice 'Thiếu danh mục kho hoặc RPC FEFO v2; chưa cập nhật ánh xạ kho';
    return;
  end if;
  if exists (
    select 1 from (values ('HAM_B1','Hầm B1'), ('KHO_SOP','Kho SOP'), ('KHO_CHIA','Kho chia suất')) expected(code, warehouse_name)
    left join public.warehouse_catalog c on c.code=expected.code and c.warehouse_name=expected.warehouse_name
    where c.code is null
  ) then raise exception 'Danh mục mã kho chưa khớp tên kho FEFO'; end if;
  execute $definition$
    create or replace function public.fn_process_export_fefo_v2(
      p_idempotency_key uuid, p_export_code text, p_export_date date,
      p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]
    ) returns uuid language plpgsql security definer set search_path = public, pg_temp as $body$
    declare normalized_warehouses text[];
    begin
      if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'WAREHOUSE') then
        raise exception 'Không có quyền xuất kho FEFO';
      end if;
      if coalesce(cardinality(p_warehouses), 0) = 0 or cardinality(p_warehouses) > 20
        or exists (select 1 from unnest(p_warehouses) w where w is null or btrim(w) = '') then
        raise exception 'Phải chỉ định các kho xuất hợp lệ';
      end if;
      select array_agg(coalesce(c.warehouse_name, btrim(w)) order by position)
        into normalized_warehouses
        from unnest(p_warehouses) with ordinality as input(w, position)
        left join public.warehouse_catalog c on c.code = btrim(w);
      return public.fn_process_export_fefo_internal(
        p_idempotency_key, p_export_code, p_export_date, p_export_type, p_notes, p_items, normalized_warehouses
      );
    end $body$
  $definition$;
  revoke all on function public.fn_process_export_fefo_v2(uuid,text,date,text,text,jsonb,text[]) from public, anon;
  grant execute on function public.fn_process_export_fefo_v2(uuid,text,date,text,text,jsonb,text[]) to authenticated;
end $upgrade$;
notify pgrst, 'reload schema';
