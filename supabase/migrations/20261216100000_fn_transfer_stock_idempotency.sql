-- fn_transfer_stock chưa chống trùng: khoá idempotency sinh ngẫu nhiên mỗi lần gọi, nên gọi lại (mất mạng, bấm lại)
-- chuyển kho HAI lần. Thêm tham số p_idempotency_key (mặc định NULL = hành vi cũ). Cùng khoá: trả phiếu cũ, không chuyển lại.
-- Đổi signature (5 → 6 tham số): xoá bản 5 tham số để PostgREST không bị mơ hồ; lời gọi cũ 5 tham số vẫn chạy nhờ DEFAULT.
begin;

drop function if exists public.fn_transfer_stock(varchar, varchar, varchar, numeric, text);

create or replace function public.fn_transfer_stock(
  p_ingredient_id varchar,
  p_from_wh varchar,
  p_to_wh varchar,
  p_qty numeric,
  p_notes text,
  p_idempotency_key uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
    v_issue_id uuid;
    v_remaining numeric := p_qty;
    v_batch record;
    v_take numeric;
    v_code varchar;
begin
  if not public.has_any_role('{ADMIN,"QUẢN TRỊ VIÊN",MANAGER,CHUTICH,KHO,WAREHOUSE,FINANCE,KETOAN,ACCOUNTANT}'::text[]) then raise exception 'Không đủ quyền' using errcode = '42501'; end if;
    if p_qty is null or p_qty <= 0 then
        raise exception 'Số lượng chuyển phải lớn hơn 0 (nhận được: %)', p_qty;
    end if;

    if p_from_wh is null or p_to_wh is null or length(trim(p_from_wh)) = 0 or length(trim(p_to_wh)) = 0 then
        raise exception 'Kho nguồn và kho đích không được rỗng';
    end if;

    if p_from_wh = p_to_wh then
        raise exception 'Kho nguồn và kho đích phải khác nhau (nhận được: %)', p_from_wh;
    end if;

    if not exists (select 1 from public.hnm_ingredients where ingredient_id = p_ingredient_id) then
        raise exception 'Nguyên liệu không tồn tại: %', p_ingredient_id;
    end if;

    -- Chống trùng: khoá theo key rồi tra phiếu cũ (unique index uq_issue_idem là lưới an toàn cuối).
    if p_idempotency_key is not null then
        perform pg_advisory_xact_lock(hashtextextended('fn_transfer_stock:' || p_idempotency_key::text, 0));
        select id into v_issue_id from public.hnm_stock_issues where idempotency_key = p_idempotency_key limit 1;
        if v_issue_id is not null then
            return jsonb_build_object('success', true, 'idempotent', true, 'issue_id', v_issue_id, 'message', 'Phiếu chuyển kho đã được ghi trước đó');
        end if;
    end if;

    v_code := 'CK-' || to_char(now(), 'YYMMDD-HH24MISS');

    insert into public.hnm_stock_issues (export_code, export_date, export_type, warehouse, notes, total_amount, idempotency_key, created_by)
    values (v_code, current_date, 'TRANSFER_T1', p_from_wh, 'Chuyển đến ' || p_to_wh || ': ' || p_notes, 0, coalesce(p_idempotency_key, gen_random_uuid()), auth.uid())
    returning id into v_issue_id;

    for v_batch in
        select id, qty, unit_cost, unit, expiry_date from public.hnm_inventory_batches
        where ingredient_id = p_ingredient_id and warehouse = p_from_wh and qty > 0
        order by expiry_date asc nulls last, created_at asc
        for update
    loop
        exit when v_remaining <= 0;
        v_take := least(v_remaining, v_batch.qty);

        update public.hnm_inventory_batches set qty = qty - v_take where id = v_batch.id;

        insert into public.hnm_stock_issue_items (issue_id, ingredient_id, batch_id, quantity, unit_cost, total_cost)
        values (v_issue_id, p_ingredient_id, v_batch.id, v_take, v_batch.unit_cost, v_take * v_batch.unit_cost);

        insert into public.hnm_inventory_batches (ingredient_id, batch_code, warehouse, qty, unit, expiry_date, unit_cost)
        values (p_ingredient_id, v_batch.id::text || '-T', p_to_wh, v_take, v_batch.unit, v_batch.expiry_date, v_batch.unit_cost);

        v_remaining := v_remaining - v_take;
    end loop;

    if v_remaining > 0 then
        raise exception 'Kho nguồn không đủ hàng để chuyển! Thiếu %', v_remaining;
    end if;

    return jsonb_build_object('success', true, 'issue_id', v_issue_id, 'message', 'Chuyển kho thành công');
end;
$function$;

revoke all on function public.fn_transfer_stock(varchar, varchar, varchar, numeric, text, uuid) from public, anon;
grant execute on function public.fn_transfer_stock(varchar, varchar, varchar, numeric, text, uuid) to authenticated, service_role;

commit;
