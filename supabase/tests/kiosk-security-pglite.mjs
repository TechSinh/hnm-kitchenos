// Kiểm thử hành vi các migration bảo mật Kiosk (20261201000001–20261201000004) trên PGlite.
// CHỈ DÙNG LOCAL: pgcrypto được giả lập bằng hàm thay thế; không thay thế kiểm thử trên Supabase thật.
import { readdir, readFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const migrationsDir = join(root, 'supabase', 'migrations');
const FIRST_FORWARD_MIGRATION = '20261128000001';

const db = new PGlite();
const q = async (sql, params = []) => (await db.query(sql, params)).rows;
const one = async (sql, params = []) => (await q(sql, params))[0];
const expectError = async (sql, pattern, params = []) => {
  try {
    await db.query(sql, params);
  } catch (error) {
    assert.match(error.message, pattern);
    return;
  }
  assert.fail(`Mong đợi lỗi ${pattern} nhưng câu lệnh chạy thành công: ${sql.slice(0, 80)}`);
};
const setIp = ip => db.query(`select set_config('request.headers', $1, false)`, [JSON.stringify({ 'cf-connecting-ip': ip })]);

await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create function auth.role() returns text language sql as $$ select 'anon' $$;
  create schema extensions;
  create function extensions.gen_salt(text) returns text language sql as $$ select '$stub$' $$;
  create function extensions.crypt(p text, s text) returns text language sql as $$ select '$stub$' || md5(p) $$;
  create function extensions.digest(p text, a text) returns bytea language sql as $$ select sha256(convert_to(p, 'UTF8')) $$;
  create function extensions.gen_random_bytes(n integer) returns bytea language sql volatile as
    $$ select decode(md5(random()::text) || md5(random()::text), 'hex') $$;`);
await db.exec(await readFile(join(root, 'supabase', 'tests', 'local-production-baseline-fixture.sql'), 'utf8'));

// Baseline không có DEFAULT/NOT NULL thực tế: bổ sung mặc định tối thiểu để kiểm thử hành vi RPC
await db.exec(`
  do $$ declare r record; begin
    for r in select table_name, column_name, data_type from information_schema.columns
             where table_schema = 'public' loop
      if r.column_name = 'id' and r.data_type = 'uuid' then
        execute format('alter table public.%I alter column id set default gen_random_uuid()', r.table_name);
      elsif r.column_name in ('created_at', 'updated_at') and r.data_type like 'timestamp%' then
        execute format('alter table public.%I alter column %I set default now()', r.table_name, r.column_name);
      end if;
    end loop;
    for r in select c.table_name, c.column_name from information_schema.columns c
             where c.table_schema = 'public' and c.is_nullable = 'NO'
               and not exists (select 1 from information_schema.key_column_usage k
                               where k.table_schema = 'public' and k.table_name = c.table_name and k.column_name = c.column_name) loop
      execute format('alter table public.%I alter column %I drop not null', r.table_name, r.column_name);
    end loop;
  end $$;
  alter table public.hnm_station_audit_logs alter column payload set default '{}'::jsonb;
  alter table public.hnm_ingredient_requisitions alter column requisition_code set default 'YCMH-' || substr(md5(random()::text), 1, 8);
  alter table public.hnm_ingredient_requisitions alter column status set default 'SUBMITTED';
  alter table public.hnm_ingredients alter column stock_quantity set default 0;

  create table if not exists public.user_roles(id uuid primary key, role text);
  create or replace function public.get_user_role(user_id uuid default auth.uid()) returns text
    language sql stable security definer set search_path = public as
    $$ select coalesce((select upper(btrim(ur.role)) from public.user_roles ur where ur.id = coalesce(user_id, auth.uid())), 'VIEWER') $$;
  create or replace function public.fn_mobile_set_therapeutic_order_status(p_order_ids uuid[], p_target_status text)
    returns integer language plpgsql security definer as $$ begin return 0; end $$;
  create or replace function public.verify_and_confirm_ward_handover(
    p_courier_code text default null, p_order_ids text[] default null, p_handover_date date default current_date,
    p_department_name text default null, p_meal_session text default null, p_floor_label text default null,
    p_total_reported integer default 0, p_total_delivered integer default 0, p_actual_time text default null,
    p_delivery_temp text default null, p_received_by text default null)
    returns text language plpgsql security definer as $$
    begin
      insert into public.hnm_handover_slips(handover_date, department_name, meal_session, received_by, status)
      values (p_handover_date, p_department_name, p_meal_session, p_received_by, 'COMPLETED');
      return p_courier_code;
    end $$;
  grant execute on function public.fn_mobile_set_therapeutic_order_status(uuid[], text) to anon, authenticated;
  alter table public.hnm_therapeutic_orders enable row level security;
  create policy kiosk_anon_select_hnm_therapeutic_orders on public.hnm_therapeutic_orders for select to anon using (true);
  create policy p_read_orders_public on public.hnm_therapeutic_orders for select to public using (auth.role() = 'authenticated');
  grant select, insert, update on public.hnm_therapeutic_orders to anon, authenticated;
`);

const names =  (await readdir(migrationsDir)).filter(n => n.endsWith('.sql') && n.slice(0, 14) >= FIRST_FORWARD_MIGRATION).sort();
for (const name of names) {
  await db.exec((await readFile(join(migrationsDir, name), 'utf8')).replace(/^\s*create extension if not exists pgcrypto\s*;\s*$/im, ''));
}

// Dữ liệu trạm: PIN trạm 1234, PIN kiểm soát Kế toán 246810
await db.exec(`
  insert into public.hnm_mobile_stations(id, station_code, station_name, allowed_module, pin_hash, is_active) values
    (gen_random_uuid(), 'BAO_COM_TO_TRUONG', 'Báo cơm', 'TEAM_MEAL_ORDER', extensions.crypt('1234', ''), true),
    (gen_random_uuid(), 'DAT_HANG_NVL', 'Đặt hàng', 'INGREDIENT_ORDER', extensions.crypt('1234', ''), true),
    (gen_random_uuid(), 'DOI_SOAT_THUC_AN_THUA', 'Kiểm soát', 'LEFTOVER_APPROVAL', extensions.crypt('9999', ''), true),
    (gen_random_uuid(), 'BEP_BENH_LY', 'Bếp bệnh lý', 'KITCHEN_DIET', extensions.crypt('1234', ''), true),
    (gen_random_uuid(), 'THU_KHO', 'Thủ kho', 'WAREHOUSE_KIOSK', extensions.crypt('1234', ''), true),
    (gen_random_uuid(), 'SUAT_AN_MAU', 'Suất ăn mẫu', 'MEAL_SAMPLE', extensions.crypt('1234', ''), true),
    (gen_random_uuid(), 'APPROVE_KE_TOAN', 'Kế toán', 'LEFTOVER_APPROVAL', extensions.crypt('246810', ''), true);
  insert into public.hnm_ingredients(ingredient_id, item_name, unit, stock_quantity, is_active, storage_type)
    values ('NVL001', 'Thịt nạc', 'kg', 0, true, 'Kho mát');
  insert into public.hnm_therapeutic_orders(id, order_date, department, patient_name, diagnosis, patient_pid, status)
    values (gen_random_uuid(), current_date, 'Khoa Nội', 'Nguyễn Văn A', 'Đái tháo đường', 'PID-001', 'PENDING');
`);

const login = async (station, pin, actor, ip = '10.0.0.1') => {
  await setIp(ip);
  return (await one(`select public.fn_station_login_pin($1, $2, $3) as r`, [station, pin, actor])).r;
};
const gateway = async (station, token, request) =>
  (await one(`select public.fn_kiosk_gateway($1, $2, $3::jsonb) as r`, [station, token, JSON.stringify(request)])).r;

// 1. Hai tổ trưởng đăng nhập cùng trạm: không đá phiên nhau, token không lưu thô
const a = await login('BAO_COM_TO_TRUONG', '1234', 'Tổ trưởng Tổ Phở');
const b = await login('BAO_COM_TO_TRUONG', '1234', 'Tổ trưởng Tổ Bún', '10.0.0.2');
assert.equal(a.success, true);
assert.equal(b.success, true);
assert.notEqual(a.session_token, b.session_token);
assert.equal((await one(`select public.fn_station_get_tasks('BAO_COM_TO_TRUONG', $1) as r`, [a.session_token])).r.success, true);
assert.equal((await one(`select public.fn_station_get_tasks('BAO_COM_TO_TRUONG', $1) as r`, [b.session_token])).r.actor_name, 'Tổ trưởng Tổ Bún');
assert.equal((await one(`select count(*)::int as n from public.hnm_station_sessions where session_token_hash = $1`, [a.session_token])).n, 0);
assert.equal((await one(`select count(*)::int as n from public.hnm_mobile_stations where session_token is not null`)).n, 0);
console.log('  Đạt: đăng nhập song song cùng trạm, token chỉ lưu dạng băm.');

// 2. Dò PIN: chặn theo IP, không khóa trạm với người dùng hợp lệ ở thiết bị khác
for (let i = 0; i < 8; i += 1) {
  const r = await login('BAO_COM_TO_TRUONG', '0000', 'Kẻ dò PIN', '66.6.6.6');
  assert.equal(r.success, false);
}
const blocked = await login('BAO_COM_TO_TRUONG', '1234', 'Kẻ dò PIN', '66.6.6.6');
assert.equal(blocked.success, false);
assert.match(blocked.error, /nhập sai PIN quá nhiều lần/);
assert.equal((await login('BAO_COM_TO_TRUONG', '1234', 'Tổ trưởng Tổ Cháo', '10.0.0.3')).success, true);
assert.equal((await login('BAO_COM_TO_TRUONG', '12a4', 'Ai đó', '10.0.0.4')).success, false);
console.log('  Đạt: chặn dò PIN theo thiết bị, trạm vẫn dùng được cho người khác.');

// 3. Khóa ca: thu hồi phiên tại server
await q(`select public.fn_station_logout('BAO_COM_TO_TRUONG', $1)`, [b.session_token]);
assert.equal((await one(`select public.fn_station_get_tasks('BAO_COM_TO_TRUONG', $1) as r`, [b.session_token])).r.success, false);
assert.equal((await one(`select public.fn_station_get_tasks('BAO_COM_TO_TRUONG', $1) as r`, [a.session_token])).r.success, true);
console.log('  Đạt: Khóa ca thu hồi đúng phiên, không ảnh hưởng phiên khác.');

// 4. Báo cơm: tổ trưởng không tự vượt mốc / không chốt sổ; người ghi lấy từ phiên
const targetDate = (await one(`select (timezone('Asia/Ho_Chi_Minh', now())::date + 3)::text as d`)).d;
const upsert = (token, station, team, override = false) => one(
  `select public.fn_kiosk_upsert_team_meal_order($1, $2, $3::date, $4, $5, 120, 80, 'Tên tự khai', null, null, $6) as r`,
  [station, token, targetDate, team, team === 'OTHER' ? 'Tổ Bảo vệ' : 'Tổ Phở', override]);
assert.equal((await upsert(a.session_token, 'BAO_COM_TO_TRUONG', 'TO_PHO')).r.success, true);
assert.equal((await one(`select submitted_by from public.hnm_team_meal_orders where team_code = 'TO_PHO' limit 1`)).submitted_by, 'Tổ trưởng Tổ Phở');
const override = (await upsert(a.session_token, 'BAO_COM_TO_TRUONG', 'TO_PHO', true)).r;
assert.equal(override.success, false);
assert.match(override.error, /PIN kiểm soát/);
const lockByLead = (await one(`select public.fn_kiosk_lock_team_meal_orders('BAO_COM_TO_TRUONG', $1, $2::date, 'x') as r`, [a.session_token, targetDate])).r;
assert.equal(lockByLead.success, false);
const other = (await upsert(a.session_token, 'BAO_COM_TO_TRUONG', 'OTHER')).r;
assert.match(other.team_code, /^OTHER_[0-9A-F]{8}$/);
const sup = await login('DOI_SOAT_THUC_AN_THUA', '9999', 'Tổ Quản lý Ca 1');
assert.equal((await one(`select public.fn_kiosk_lock_team_meal_orders('DOI_SOAT_THUC_AN_THUA', $1, $2::date, 'x') as r`, [sup.session_token, targetDate])).r.success, true);
assert.equal((await upsert(a.session_token, 'BAO_COM_TO_TRUONG', 'TO_PHO')).r.success, false);
const master = await login('BAO_COM_TO_TRUONG', '246810', 'Kế toán Ca 1');
assert.equal(master.is_supervisor, true);
assert.equal((await upsert(master.session_token, 'BAO_COM_TO_TRUONG', 'TO_PHO', true)).r.success, true);
console.log('  Đạt: báo cơm — chặn vượt mốc/chốt sổ của tổ trưởng, tổ phát sinh có mã riêng, PIN kiểm soát mở điều chỉnh.');

// 5. Phiếu NVL: ép trạng thái SUBMITTED, chống trùng khi gửi lại
const order = await login('DAT_HANG_NVL', '1234', 'Tổ trưởng Bếp To');
const requestId = '11111111-1111-4111-8111-111111111111';
const payload = JSON.stringify({
  client_request_id: requestId, usage_date: targetDate, dept_code: 'BEP_TO', dept_name: 'Bếp To',
  requester_name: 'Tổ trưởng Bếp To', status: 'APPROVED', items: [{ material_name: 'Thịt nạc', qty: 5 }],
});
const req1 = (await one(`select public.fn_kiosk_submit_requisition('DAT_HANG_NVL', $1, $2::jsonb) as r`, [order.session_token, payload])).r;
const req2 = (await one(`select public.fn_kiosk_submit_requisition('DAT_HANG_NVL', $1, $2::jsonb) as r`, [order.session_token, payload])).r;
assert.equal(req1.status, 'SUBMITTED');
assert.equal(req2.id, req1.id);
assert.equal(req2.replayed, true);
await expectError(`select public.fn_kiosk_update_requisition_sync('DAT_HANG_NVL', $1, $2::uuid, null, null, null, null, 'APPROVED')`,
  /Chỉ Kế toán Kho hoặc Tổ Quản lý/, [order.session_token, req1.id]);
console.log('  Đạt: phiếu NVL — chống trùng, tổ trưởng không tự duyệt.');

// 6. Nhập kho tại trạm Thủ kho: chống trùng thật, chặn trạm khác
const kho = await login('THU_KHO', '1234', 'Thủ kho Ca 1');
const receive = (token, station, key, qty) => one(
  `select public.fn_kiosk_warehouse_receive_batch($1, $2, $3::uuid, 'NVL001', 'LO-01', $4, ($5::date), 120000) as r`,
  [station, token, key, qty, targetDate]);
const key = '22222222-2222-4222-8222-222222222222';
assert.equal((await receive(kho.session_token, 'THU_KHO', key, 10)).r.replayed, false);
assert.equal((await receive(kho.session_token, 'THU_KHO', key, 10)).r.replayed, true);
await expectError(`select public.fn_kiosk_warehouse_receive_batch('THU_KHO', $1, $2::uuid, 'NVL001', 'LO-01', 99, $3::date, 120000)`,
  /Khóa chống trùng/, [kho.session_token, key, targetDate]);
assert.equal(Number((await one(`select stock_quantity from public.hnm_ingredients where ingredient_id = 'NVL001'`)).stock_quantity), 10);
assert.equal((await one(`select count(*)::int as n from public.hnm_inventory_batches`)).n, 1);
await expectError(`select public.fn_kiosk_warehouse_receive_batch('DAT_HANG_NVL', $1, gen_random_uuid(), 'NVL001', null, 1, $2::date, 0)`,
  /Chỉ trạm Thủ kho/, [order.session_token, targetDate]);
console.log('  Đạt: nhập kho — gửi lại không nhân đôi tồn, trạm tổ trưởng không nhập được.');

// 7. Cổng dữ liệu: ẩn cột bệnh án, chặn trạm không liên quan, chặn injection và ghi hàng loạt
const diet = await login('BEP_BENH_LY', '1234', 'Bếp bệnh lý Ca 1');
const orders = (await gateway('BEP_BENH_LY', diet.session_token, {
  table: 'hnm_therapeutic_orders', action: 'select', filters: [{ col: 'order_date', op: 'eq', val: targetDate }],
})).data;
assert.deepEqual(orders, []);
const allOrders = (await gateway('BEP_BENH_LY', diet.session_token, { table: 'hnm_therapeutic_orders', action: 'select' })).data;
assert.equal(allOrders.length, 1);
assert.equal(allOrders[0].patient_name, 'Nguyễn Văn A');
assert.equal('diagnosis' in allOrders[0], false);
assert.equal('patient_pid' in allOrders[0], false);
await expectError(`select public.fn_kiosk_gateway('BAO_COM_TO_TRUONG', $1, '{"table":"hnm_therapeutic_orders"}')`,
  /không có quyền xem/, [a.session_token]);
await expectError(`select public.fn_kiosk_gateway('BEP_BENH_LY', $1, $2::jsonb)`, /Cột lọc không hợp lệ/,
  [diet.session_token, JSON.stringify({ table: 'hnm_therapeutic_orders', filters: [{ col: 'id; drop table x', op: 'eq', val: '1' }] })]);
const injected = (await gateway('BEP_BENH_LY', diet.session_token, {
  table: 'hnm_therapeutic_orders', filters: [{ col: 'patient_name', op: 'eq', val: "x' or '1'='1" }],
})).data;
assert.equal(injected.length, 0);
await expectError(`select public.fn_kiosk_gateway('BEP_BENH_LY', $1, '{"table":"hnm_therapeutic_orders","action":"insert","values":{"patient_name":"x"}}')`,
  /không có quyền thêm/, [diet.session_token]);
const sample = await login('SUAT_AN_MAU', '1234', 'Bếp trưởng');
const sampleReq = {
  table: 'hnm_meal_samples', action: 'insert', client_request_id: '33333333-3333-4333-8333-333333333333',
  values: [{ report_date: targetDate, chef_name: 'Bếp trưởng', stage_status: 'STAGE_3_ACCOUNTING_LOCKED' }],
};
const ins1 = await gateway('SUAT_AN_MAU', sample.session_token, sampleReq);
const ins2 = await gateway('SUAT_AN_MAU', sample.session_token, sampleReq);
assert.equal(ins1.data[0].stage_status, 'STAGE_1_SUBMITTED');
assert.equal(ins2.replayed, true);
assert.equal((await one(`select count(*)::int as n from public.hnm_meal_samples`)).n, 1);
await expectError(`select public.fn_kiosk_gateway('SUAT_AN_MAU', $1, $2::jsonb)`, /không được ghi cột cskh_name/,
  [sample.session_token, JSON.stringify({ table: 'hnm_meal_samples', action: 'insert', values: { cskh_name: 'giả mạo' } })]);
await expectError(`select public.fn_kiosk_gateway('DAT_HANG_NVL', $1, $2::jsonb)`, /bắt buộc có điều kiện lọc/,
  [order.session_token, JSON.stringify({ table: 'hnm_ingredient_requisitions', action: 'update', values: { drive_company_synced: true } })]);
await expectError(`select public.fn_kiosk_gateway('DAT_HANG_NVL', $1, $2::jsonb)`, /không được sửa cột items/,
  [order.session_token, JSON.stringify({ table: 'hnm_ingredient_requisitions', action: 'update', values: { items: [] }, filters: [{ col: 'id', op: 'eq', val: req1.id }] })]);
const synced = await gateway('DAT_HANG_NVL', order.session_token, {
  table: 'hnm_ingredient_requisitions', action: 'update', values: { drive_company_synced: true },
  filters: [{ col: 'id', op: 'eq', val: req1.id }],
});
assert.equal(synced.data[0].drive_company_synced, true);
const issues = await gateway('DAT_HANG_NVL', order.session_token, {
  table: 'hnm_stock_issues', or: [[{ col: 'requisition_id', op: 'in', val: [req1.id] }, { col: 'id', op: 'in', val: [req1.id] }]],
});
assert.deepEqual(issues.data, []);
console.log('  Đạt: cổng dữ liệu — ẩn cột bệnh án, chặn injection, ép trạng thái, chống trùng, chặn sửa cột ngoài quyền.');

// 8. Bếp bệnh lý & bàn giao qua RPC trạm
const orderId = allOrders[0].id;
assert.equal((await one(`select public.fn_kiosk_set_therapeutic_order_status('BEP_BENH_LY', $1, array[$2::uuid], 'PREPARING') as r`,
  [diet.session_token, orderId])).r.updated, 1);
await expectError(`select public.fn_kiosk_set_therapeutic_order_status('BAO_COM_TO_TRUONG', $1, array[$2::uuid], 'DELIVERED')`,
  /không có quyền cập nhật tiến độ/, [a.session_token, orderId]);
console.log('  Đạt: tiến độ bếp bệnh lý chỉ cho trạm được phân quyền.');

// 9. Vai trò anon sau khi khóa
const priv = await one(`select
  has_table_privilege('anon', 'public.hnm_therapeutic_orders', 'select') as orders_select,
  has_table_privilege('anon', 'public.hnm_surveys', 'insert') as survey_insert,
  has_table_privilege('anon', 'public.hnm_surveys', 'delete') as survey_delete,
  has_function_privilege('anon', 'public.fn_kiosk_gateway(text,text,jsonb)', 'execute') as gateway_exec,
  has_function_privilege('anon', 'public.fn_station_login_pin(text,text,text)', 'execute') as login_exec,
  has_function_privilege('anon', 'public.fn_mobile_set_therapeutic_order_status(uuid[],text)', 'execute') as legacy_exec,
  has_function_privilege('authenticated', 'public.fn_mobile_set_therapeutic_order_status(uuid[],text)', 'execute') as legacy_auth,
  has_function_privilege('anon', 'public.fn_admin_upsert_station(text,text,text,text)', 'execute') as admin_exec,
  has_function_privilege('anon', 'public.fn_kiosk_gateway_where(regclass,jsonb,text)', 'execute') as helper_exec`);
assert.deepEqual(priv, {
  orders_select: false, survey_insert: true, survey_delete: false, gateway_exec: true, login_exec: true,
  legacy_exec: false, legacy_auth: true, admin_exec: false, helper_exec: false,
});
const anonPolicies = await q(`select policyname, roles::text[] as roles from pg_policies
  where schemaname = 'public' and tablename = 'hnm_therapeutic_orders'`);
assert.ok(anonPolicies.every(p => !p.roles.includes('anon') && !p.roles.includes('public')));
console.log('  Đạt: anon mất quyền bảng & hàm cũ; giữ RPC trạm và gửi khảo sát; authenticated giữ nguyên quyền.');

// 10. Quản trị trạm bắt buộc đăng nhập ADMIN/MANAGER, PIN kiểm soát đủ 6 số
await expectError(`select public.fn_admin_upsert_station('THU_KHO', 'Thủ kho', 'WAREHOUSE_KIOSK', '5678')`, /Chỉ Quản trị/);
await db.exec(`insert into auth.users values ('44444444-4444-4444-8444-444444444444');
  insert into public.user_roles(id, role) values ('44444444-4444-4444-8444-444444444444', 'admin');
  select set_config('test.uid', '44444444-4444-4444-8444-444444444444', false);`);
await expectError(`select public.fn_admin_upsert_station('APPROVE_TQL', 'TQL', 'LEFTOVER_APPROVAL', '1234')`, /6 chữ số/);
assert.equal((await one(`select public.fn_admin_upsert_station('THU_KHO', 'Thủ kho', 'WAREHOUSE_KIOSK', '5678') as r`)).r.success, true);
assert.equal((await one(`select public.fn_station_get_tasks('THU_KHO', $1) as r`, [kho.session_token])).r.success, false);
console.log('  Đạt: đổi PIN trạm cần quyền quản trị và thu hồi toàn bộ phiên cũ của trạm.');

// 11. Hàm bọc PIN cho kiosk (20261212130000): phải có phiên đúng trạm, đúng module, rồi mới tới hàm gốc
{
  const FAKE = '99999999-9999-4999-8999-999999999999';
  const approve = (station, token) => q(`select public.fn_kiosk_approve_leftover_meal($1, $2, $3::uuid, 'KE_TOAN', 'Kế toán A', '000000') as r`, [station, token, FAKE]);
  const verify = (station, token) => q(`select public.fn_kiosk_verify_meal_sample_stage($1, $2, $3::uuid, 'STAGE_2_CSKH_VERIFIED', 'CSKH A', '000000', '') as r`, [station, token, FAKE]);
  const outcome = async (fn) => { try { return (await fn())[0].r; } catch (e) { return { raised: e.message }; } };

  const soat = await login('DOI_SOAT_THUC_AN_THUA', '9999', 'Tổ QL Ca 2', '10.0.0.31');
  const mau = await login('SUAT_AN_MAU', '1234', 'Tổ suất ăn mẫu', '10.0.0.32');
  const bao = await login('BAO_COM_TO_TRUONG', '1234', 'Tổ trưởng Tổ Cơm', '10.0.0.33');

  // token rỗng hoặc sai: lỗi phiên, không bao giờ tới hàm gốc
  await expectError(`select public.fn_kiosk_approve_leftover_meal('DOI_SOAT_THUC_AN_THUA', '', '${FAKE}'::uuid, 'KE_TOAN', 'x', '000000')`, /Phiên làm việc/);
  await expectError(`select public.fn_kiosk_approve_leftover_meal('DOI_SOAT_THUC_AN_THUA', 'token-sai', '${FAKE}'::uuid, 'KE_TOAN', 'x', '000000')`, /Phiên làm việc/);
  await expectError(`select public.fn_kiosk_verify_meal_sample_stage('SUAT_AN_MAU', 'token-sai', '${FAKE}'::uuid, 'STAGE_2_CSKH_VERIFIED', 'x', '000000', '')`, /Phiên làm việc/);

  // token của trạm này không dùng được cho trạm khác
  await expectError(`select public.fn_kiosk_approve_leftover_meal('SUAT_AN_MAU', '${soat.session_token}', '${FAKE}'::uuid, 'KE_TOAN', 'x', '000000')`, /Phiên làm việc/);

  // sai module: bị từ chối bằng thông báo riêng, không phải lỗi hàm gốc
  const wrongApprove = await outcome(() => approve('BAO_COM_TO_TRUONG', bao.session_token));
  assert.equal(wrongApprove.success, false);
  assert.match(wrongApprove.error, /không được phép duyệt thức ăn thừa/);
  const wrongVerify = await outcome(() => verify('BAO_COM_TO_TRUONG', bao.session_token));
  assert.equal(wrongVerify.success, false);
  assert.match(wrongVerify.error, /không được phép xác nhận suất ăn mẫu/);

  // đúng module: lọt qua cổng, hàm gốc xử lý (bản ghi giả nên báo lỗi của hàm gốc, KHÔNG phải lỗi quyền trạm)
  const okApprove = await outcome(() => approve('DOI_SOAT_THUC_AN_THUA', soat.session_token));
  assert.doesNotMatch(JSON.stringify(okApprove), /không được phép duyệt thức ăn thừa|Phiên làm việc/);
  const okVerify = await outcome(() => verify('SUAT_AN_MAU', mau.session_token));
  assert.doesNotMatch(JSON.stringify(okVerify), /không được phép xác nhận suất ăn mẫu|Phiên làm việc/);

  // quyền gọi: anon chỉ gọi được hàm bọc, hàm gốc chỉ authenticated
  const priv = await one(`select
    has_function_privilege('anon','public.fn_kiosk_approve_leftover_meal(text,text,uuid,text,text,text)','execute') w1,
    has_function_privilege('anon','public.fn_kiosk_verify_meal_sample_stage(text,text,uuid,text,text,text,text)','execute') w2,
    has_function_privilege('anon','public.fn_approve_leftover_meal_with_pin(uuid,text,text,text)','execute') b1,
    has_function_privilege('anon','public.fn_verify_meal_sample_stage(uuid,text,text,text,text)','execute') b2,
    has_function_privilege('authenticated','public.fn_approve_leftover_meal_with_pin(uuid,text,text,text)','execute') a1,
    has_function_privilege('authenticated','public.fn_verify_meal_sample_stage(uuid,text,text,text,text)','execute') a2`);
  assert.deepEqual(priv, { w1: true, w2: true, b1: false, b2: false, a1: true, a2: true });
  console.log('  Đạt: hàm bọc PIN kiosk kiểm phiên, kiểm module trạm, và quyền anon chỉ ở hàm bọc.');
}

await db.close();
console.log('Kiểm thử bảo mật Kiosk trên PGlite: ĐẠT (không thay thế kiểm tra trên Supabase thật).');
