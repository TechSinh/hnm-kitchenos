-- Hoàn tất đợt 3 (20261213210000): 3 hàm truy xuất viết bằng ngôn ngữ SQL thuần (fn_recall_candidates, fn_trace_backward,
-- fn_trace_forward) không có BEGIN để chèn cổng vai trò, nên bất kỳ tài khoản đăng nhập nào (kể cả VIEWER) đọc được dữ liệu
-- lô / nhà cung cấp / phiếu giao qua API. Ở đây bọc nguyên câu SELECT thành plpgsql (RETURN QUERY) và đặt cổng has_any_role ở đầu.
-- Giữ nguyên chữ ký, kiểu trả về, security definer, search_path. Vai trò khớp màn gọi (services/traceabilityService.ts, route /traceability:
-- ADMIN, MANAGER, WAREHOUSE, CHEF, QA) cộng alias KHO, BEP, QUẢN TRỊ VIÊN, CHUTICH. Idempotent: hàm đã là plpgsql thì bỏ qua.
-- Hoàn tác: create or replace lại hàm với LANGUAGE sql và thân SELECT gốc (xem migration đã tạo hàm).

do $$
declare
  r record;
  def text;
  head text;
  body text;
begin
  for r in
    select p.oid, p.proname
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_language l on l.oid = p.prolang
    where n.nspname = 'public'
      and p.proname in ('fn_recall_candidates', 'fn_trace_backward', 'fn_trace_forward')
      and l.lanname = 'sql'
  loop
    def := pg_get_functiondef(r.oid);
    head := substring(def from '^(.*?)\mAS \$function\$');
    body := substring(def from '\$function\$(.*)\$function\$');
    if head is null or body is null or head !~ 'LANGUAGE sql' then
      raise exception 'Không đọc được cấu trúc hàm %', r.proname;
    end if;
    head := regexp_replace(head, 'LANGUAGE sql', 'LANGUAGE plpgsql');
    body := regexp_replace(btrim(body, E' \r\n\t'), ';\s*$', '');
    execute head || E'AS $function$\n#variable_conflict use_column\nBEGIN\n'
      || E'  if not public.has_any_role(array[''ADMIN'',''QUẢN TRỊ VIÊN'',''MANAGER'',''CHUTICH'',''KHO'',''WAREHOUSE'',''BEP'',''CHEF'',''QA'']::text[]) then raise exception ''Không đủ quyền'' using errcode = ''42501''; end if;\n'
      || E'  RETURN QUERY\n' || body || E';\nEND\n$function$';
  end loop;
end
$$;
