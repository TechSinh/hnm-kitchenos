// Kiểm 20261216080000_staff_account_pin_rpc.sql trên PGlite. CHỈ LOCAL: pgcrypto được giả lập (PGlite không có extension này).
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const uid = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const roles = { 1: 'ADMIN', 2: 'CHEF', 3: 'COURIER' };
const legacy = (code, salt, pass) => createHash('sha256').update(`${code}::${salt}::${pass}`).digest('hex');
const db = new PGlite();
const J = async (sql) => (await db.query(sql)).rows[0].r;
const as = (n) => db.exec(`select set_config('test.uid','${n ? uid(n) : ''}',false)`);
const login = (kind, code, phone, pass, extra = '') =>
  J(`select public.fn_staff_login('${kind}','${code}','${phone}','${pass}','iPhone'${extra}) r`);
const sudo = async (fn) => { await db.exec('reset role'); try { return await fn(); } finally { await db.exec('set role authenticated'); } };
const row = (code) => sudo(async () => (await db.query(`select * from public.hnm_kitchen_staff_accounts where staff_code='${code}'`)).rows[0]);
const denied = async (sql) => assert.rejects(() => db.query(sql), /permission denied/i, sql);

try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create schema extensions;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create function extensions.digest(t text, a text) returns bytea language sql as $$ select sha256(convert_to(t,'UTF8')) $$;
    create function extensions.gen_salt(t text) returns text language sql as $$ select 'salt' || md5(random()::text) $$;
    create function extensions.crypt(p text, s text) returns text language sql as $$ select split_part(s,'$',1) || '$' || md5(p || split_part(s,'$',1)) $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values ${Object.entries(roles).map(([n, r]) => `('${uid(n)}','${r}')`).join(',')};
    create function public.has_any_role(allowed_roles text[]) returns boolean language sql stable security definer set search_path to 'public'
      as $$ select auth.uid() is not null and exists(select 1 from public.user_roles u where u.id = auth.uid() and u.role = any(allowed_roles)) $$;
    create table public.hnm_kitchen_staff_accounts(staff_code text primary key, phone text not null, password_hash text not null,
      active_session_token text, active_device_label text, session_updated_at timestamptz, updated_at timestamptz not null default now());
    alter table public.hnm_kitchen_staff_accounts enable row level security;
    create policy auth_all_hnm_kitchen_staff_accounts on public.hnm_kitchen_staff_accounts for all to authenticated
      using ((select auth.uid()) is not null) with check ((select auth.uid()) is not null);
    grant select, insert, update, delete on public.hnm_kitchen_staff_accounts to authenticated;
    create table public.hnm_handover_slips(id uuid primary key default gen_random_uuid(), handover_date date, department_name text, meal_session text,
      floor_label text, actual_time text, delivered_by text, received_by text, total_reported int, total_delivered int, delivery_temp text,
      delivery_temp_c numeric, status text, is_verified boolean, verified_at timestamptz, created_at timestamptz, updated_at timestamptz);
    create table public.hnm_therapeutic_orders(id uuid primary key default gen_random_uuid(), status text);
    grant usage on schema auth, public to authenticated;
    insert into public.hnm_kitchen_staff_accounts(staff_code, phone, password_hash) values
      ('GNBL01','0912345678','${legacy('GNBL01', 'HNM_DELIVERY_B1', '1234')}'),
      ('BBL01','0987654321','${legacy('BBL01', 'HNM_B1', 'abcd')}');
  `);
  await db.exec(await readFile((await import('node:url')).fileURLToPath(new URL('../migrations/20261216080000_staff_account_pin_rpc.sql', import.meta.url)), 'utf8'));
  await db.exec('set role authenticated');
  await as(2);

  // Bảng đã khoá: không đọc/ghi trực tiếp; hàm nội bộ không gọi được.
  await denied('select * from public.hnm_kitchen_staff_accounts');
  await denied(`insert into public.hnm_kitchen_staff_accounts(staff_code,phone,password_hash) values ('GNBL02','0900000000','x')`);
  await denied(`select public._staff_pw_ok('DELIVERY','GNBL01','1234',null,'x')`);

  // Mã/kind/đầu vào sai
  assert.equal((await login('KITCHEN', 'GNBL01', '0912345678', '1234')).code, 'BAD_CODE');
  assert.equal((await login('DELIVERY', 'GNBL11', '0912345678', '1234')).code, 'BAD_CODE');
  assert.equal((await login('DELIVERY', 'GNBL01', '123', '1234')).code, 'BAD_INPUT');

  // Sai sđt + sai mật khẩu đều tính; đủ 5 lần thì khoá, đúng mật khẩu cũng bị khoá
  assert.equal((await login('DELIVERY', 'GNBL01', '0900000000', '1234')).code, 'PHONE_MISMATCH');
  let r = await login('DELIVERY', 'GNBL01', '0912345678', 'sai1');
  assert.equal(r.code, 'BAD_PASSWORD'); assert.equal(r.attempts_left, 3);
  await login('DELIVERY', 'GNBL01', '0912345678', 'sai2');
  r = await login('DELIVERY', 'GNBL01', '0912345678', 'sai3');
  assert.equal(r.attempts_left, 1);
  assert.equal((await login('DELIVERY', 'GNBL01', '0912345678', 'sai4')).code, 'LOCKED');
  assert.equal((await login('DELIVERY', 'GNBL01', '0912345678', '1234')).code, 'LOCKED');
  await sudo(() => db.exec(`update public.hnm_kitchen_staff_accounts set locked_until = now() - interval '1 minute' where staff_code='GNBL01'`));

  // Hash cũ (SHA-256 của trình duyệt) vào được và được nâng lên bcrypt; password_hash cũ giữ nguyên
  const before = (await row('GNBL01')).password_hash;
  r = await login('DELIVERY', 'GNBL01', '0912345678', '1234');
  assert.equal(r.ok, true); assert.equal(r.activated, false);
  const t1 = r.session_token;
  const a = await row('GNBL01');
  assert.ok(a.pin_hash && a.pin_hash.startsWith('salt'), 'pin_hash đã được tạo');
  assert.equal(a.password_hash, before); assert.equal(a.failed_attempts, 0);

  // Tranh ca: đăng nhập lần 2 không force bị chặn; force hoặc đúng token cũ thì qua
  r = await login('DELIVERY', 'GNBL01', '0912345678', '1234');
  assert.equal(r.code, 'SESSION_ACTIVE'); assert.equal(r.device, 'iPhone');
  r = await login('DELIVERY', 'GNBL01', '0912345678', '1234', `, true`);
  assert.equal(r.ok, true); const t2 = r.session_token;
  assert.equal((await J(`select public.fn_staff_session_check('GNBL01','${t1}') r`)).valid, false);
  assert.equal((await J(`select public.fn_staff_session_check('GNBL01','${t2}') r`)).valid, true);
  r = await login('DELIVERY', 'GNBL01', '0912345678', '1234', `, false, '${t2}'`);
  assert.equal(r.ok, true); const t3 = r.session_token;

  // Kích hoạt lần đầu (mã bếp chưa có dòng)
  r = await login('KITCHEN', 'NVBBL05', '0911111111', 'mk1234');
  assert.equal(r.ok, true); assert.equal(r.activated, true);
  assert.equal((await login('KITCHEN', 'NVBBL05', '0911111111', 'mk1234')).code, 'SESSION_ACTIVE');

  // Đổi mật khẩu cần mật khẩu cũ
  assert.equal((await J(`select public.fn_staff_change_password('DELIVERY','GNBL01','sai','newpass') r`)).code, 'BAD_PASSWORD');
  r = await J(`select public.fn_staff_change_password('DELIVERY','GNBL01','1234','newpass') r`);
  assert.equal(r.ok, true); const t4 = r.session_token;
  assert.equal((await login('DELIVERY', 'GNBL01', '0912345678', '1234', ', true')).code, 'BAD_PASSWORD');
  assert.equal((await login('DELIVERY', 'GNBL01', '0912345678', 'newpass', ', true')).ok, true);
  assert.equal((await J(`select public.fn_staff_change_password('DELIVERY','GNBL09','x','newpass') r`)).code, 'NOT_ACTIVATED');

  // Đặt lại: chỉ ADMIN/MANAGER
  assert.equal((await J(`select public.fn_staff_admin_reset_password('KITCHEN','BBL01','moi1234') r`)).code, 'FORBIDDEN');
  await as(1);
  assert.equal((await J(`select public.fn_staff_admin_reset_password('KITCHEN','BBL01','moi1234') r`)).ok, true);
  assert.equal((await J(`select public.fn_staff_admin_reset_password('KITCHEN','BBL09','moi1234') r`)).code, 'NOT_ACTIVATED');
  assert.equal((await J(`select public.fn_staff_admin_reset_password('KITCHEN','GNBL01','moi1234') r`)).code, 'BAD_CODE');
  await as(2);
  assert.equal((await login('KITCHEN', 'BBL01', '0987654321', 'abcd')).code, 'BAD_PASSWORD'); // mật khẩu cũ mất hiệu lực
  assert.equal((await login('KITCHEN', 'BBL01', '0987654321', 'moi1234')).ok, true);

  // Thoát ca: sai token không xoá; đúng token xoá
  const tk = (await row('NVBBL05')).active_session_token;
  await J(`select public.fn_staff_logout('NVBBL05','khac') r`);
  assert.equal((await row('NVBBL05')).active_session_token, tk);
  await J(`select public.fn_staff_logout('NVBBL05','${tk}') r`);
  assert.equal((await row('NVBBL05')).active_session_token, null);

  // anon không gọi được RPC
  await db.exec('set role anon');
  await denied(`select public.fn_staff_login('DELIVERY','GNBL01','0912345678','1234')`);
  await db.exec('set role authenticated');

  // Bàn giao: phải có token ca đúng của mã giao hàng
  const tokenNow = (await row('GNBL01')).active_session_token;
  const hand = (code, tok) => db.query(`select public.verify_and_confirm_ward_handover(p_courier_code => ${code}, p_department_name => 'Khoa A',
    p_meal_session => 'SESSION_03', p_total_delivered => 5, p_session_token => ${tok}) r`);
  await assert.rejects(() => hand(`'GNBL01'`, 'null'), /SESSION_INVALID/);
  await assert.rejects(() => hand(`'GNBL01'`, `'sai-token'`), /SESSION_INVALID/);
  await assert.rejects(() => hand('null', `'${tokenNow}'`), /COURIER_CODE_INVALID/);
  await assert.rejects(() => hand(`'BBL01'`, `'${tokenNow}'`), /COURIER_CODE_INVALID/);
  assert.equal((await hand(`'gnbl01'`, `'${tokenNow}'`)).rows[0].r, 'gnbl01'); // hành vi cũ: trả lại mã người gọi truyền vào
  assert.equal((await sudo(async () => (await db.query(`select count(*)::int c from public.hnm_handover_slips where status='COMPLETED'`)).rows[0].c)), 1);
  await assert.rejects(() => db.query(`select public.verify_and_confirm_ward_handover(p_courier_code => 'GNBL01', p_department_name => 'Khoa A')`), /SESSION_INVALID/);
  console.log('staff-account-pin-pglite: ĐẠT');
} finally {
  await db.close();
}
