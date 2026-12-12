// Kiểm thử migration 20261212020000_approval_requests_professional trên PGlite.
// Bảng được dựng đúng như production đo ngày 2026-12-12 (7 cột, 4 policy cũ, quyền thừa).
// PGlite chỉ 1 kết nối: không chứng minh hành vi chờ khoá; phần đó thử bằng Postgres thật riêng.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const U1 = '00000000-0000-0000-0000-000000000001'; // ADMIN
const U2 = '00000000-0000-0000-0000-000000000002'; // CASHIER
const U3 = '00000000-0000-0000-0000-000000000003'; // KETOAN
const ROLES = { [U1]: 'ADMIN', [U2]: 'CASHIER', [U3]: 'KETOAN' };
const db = new PGlite();
const as = async (role, uid) => {
  await db.exec(`reset role; select set_config('test.uid','${uid ?? ''}',false); select set_config('test.role','${uid ? ROLES[uid] : ''}',false); set role ${role}`);
};
const admin = async sql => { await db.exec('reset role'); return db.query(sql); };
const rpcCreate = (t, a, key, ty = 'Chi phí') =>
  db.query('select public.fn_create_approval_request($1,$2,$3::numeric,$4,$5) r', [t, ty, a, 'mô tả', key]);
const decide = (id, d, n = null) => db.query('select public.fn_decide_approval($1::uuid,$2,$3) r', [id, d, n]);

try {
  await db.exec(`
    create role anon; create role authenticated; create schema auth;
    grant usage on schema auth to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant execute on function auth.uid() to anon, authenticated;
    create function public.has_any_role(allowed_roles text[]) returns boolean language sql stable as $$
      select auth.uid() is not null and current_setting('test.role', true) = any(allowed_roles) $$;
    create table public.hnm_approval_requests (
      id uuid primary key default gen_random_uuid(), request_code varchar(50) not null, title varchar(255) not null,
      creator_name varchar(255), amount numeric default 0, status varchar(50) default 'PENDING',
      created_at timestamptz not null default timezone('utc', now()));
    alter table public.hnm_approval_requests enable row level security;
    grant all on public.hnm_approval_requests to authenticated;
    create policy rbac_hnm_approval_requests_read on public.hnm_approval_requests for select to authenticated using (true);
    create policy rbac_hnm_approval_requests_insert on public.hnm_approval_requests for insert to authenticated with check (true);
    create policy rbac_hnm_approval_requests_manage on public.hnm_approval_requests for update to authenticated using (true) with check (true);
    create policy rbac_hnm_approval_requests_delete on public.hnm_approval_requests for delete to authenticated using (true);
  `);
  const sql = await readFile('supabase/migrations/20261212020000_approval_requests_professional.sql', 'utf8');
  await db.exec(sql);
  await db.exec(sql); // chạy lặp khi bảng rỗng không lỗi

  // Migration dừng nếu bảng có dữ liệu ngoài dự kiến
  await db.exec(`insert into public.hnm_approval_requests (request_code, title) values ('X','x')`);
  await assert.rejects(() => db.exec(sql), /có dữ liệu/);
  await db.exec('delete from public.hnm_approval_requests');

  // Quyền bảng: chỉ SELECT; không ghi trực tiếp, không TRUNCATE/TRIGGER/REFERENCES
  const g = (await db.query(`select privilege_type p from information_schema.role_table_grants
    where table_name='hnm_approval_requests' and grantee='authenticated' order by 1`)).rows.map(r => r.p);
  assert.deepEqual(g, ['SELECT']);
  assert.equal((await db.query(`select count(*)::int n from pg_policy where polrelid='public.hnm_approval_requests'::regclass`)).rows[0].n, 1);
  await as('authenticated', U1);
  await assert.rejects(() => db.query(`insert into public.hnm_approval_requests (request_code,title) values ('Z','z')`), /permission denied/);
  await assert.rejects(() => db.query(`update public.hnm_approval_requests set status='Approved'`), /permission denied/);
  await assert.rejects(() => db.query(`truncate public.hnm_approval_requests`), /permission denied/);
  await as('anon');
  await assert.rejects(() => rpcCreate('a', 1, 'k'), /permission denied/);
  await assert.rejects(() => decide(U1, 'Approved'), /permission denied/);

  // Tạo: 5 lần cùng khoá -> 1 dòng, cùng mã; sai nội dung cùng khoá bị chặn
  await as('authenticated', U2);
  const c = await Promise.all(Array.from({ length: 5 }, () => rpcCreate('Mua gạo', 1000, 'k1')));
  const ids = new Set(c.map(x => x.rows[0].r.id));
  assert.equal(ids.size, 1);
  assert.match(c[0].rows[0].r.request_code, /^DX-\d{4}-\d{4}$/);
  await assert.rejects(() => rpcCreate('Mua gạo', 9999, 'k1'), /khác nội dung/);
  await assert.rejects(() => rpcCreate('Mua gạo', -5, 'k2'), /Số tiền/);
  await assert.rejects(() => rpcCreate('  ', 5, 'k3'), /tiêu đề/);
  await assert.rejects(() => rpcCreate('A', 5, null), /khoá idempotency/);
  // Người khác cùng khoá: tạo dòng riêng
  await as('authenticated', U1);
  await rpcCreate('Mua gạo', 1000, 'k1');
  assert.equal((await admin('select count(*)::int n from public.hnm_approval_requests')).rows[0].n, 2);
  // Mã đề xuất không trùng
  assert.equal((await admin('select count(distinct request_code)::int n from public.hnm_approval_requests')).rows[0].n, 2);

  // Xem: người duyệt thấy hết, người thường chỉ thấy của mình
  const req = (await admin(`select id from public.hnm_approval_requests where created_by='${U2}'`)).rows[0].id;
  await as('authenticated', U1);
  assert.equal((await db.query('select count(*)::int n from public.hnm_approval_requests')).rows[0].n, 2);
  await as('authenticated', U2);
  assert.equal((await db.query('select count(*)::int n from public.hnm_approval_requests')).rows[0].n, 1);

  // Duyệt: người không có quyền bị chặn
  await assert.rejects(() => decide(req, 'Approved'), /Không có quyền/);
  // Từ chối cần lý do; quyết định lạ bị chặn
  await as('authenticated', U1);
  await assert.rejects(() => decide(req, 'Rejected', '  '), /lý do/);
  await assert.rejects(() => decide(req, 'Maybe'), /Approved hoặc Rejected/);
  await assert.rejects(() => decide('99999999-0000-0000-0000-000000000000', 'Approved'), /Không tìm thấy/);

  // Duyệt lặp 5 lần: một lần thật, bốn lần already_decided; role KETOAN cũng duyệt được
  const d = await Promise.all(Array.from({ length: 5 }, () => decide(req, 'Approved', 'ok')));
  assert.equal(d.filter(x => x.rows[0].r.already_decided === true).length, 4);
  await as('authenticated', U3);
  assert.equal((await decide(req, 'Approved')).rows[0].r.already_decided, true);
  // Đổi quyết định sau khi đã xử lý bị chặn
  await assert.rejects(() => decide(req, 'Rejected', 'đổi ý'), /đã được xử lý/);
  const row = (await admin(`select status, approved_by, decided_at is not null d, decision_note from public.hnm_approval_requests where id='${req}'`)).rows[0];
  assert.deepEqual({ ...row }, { status: 'Approved', approved_by: U1, d: true, decision_note: 'ok' });

  // Ràng buộc DB độc lập với RPC
  await assert.rejects(() => admin(`update public.hnm_approval_requests set status='Bậy' where id='${req}'`), /status_chk|decision_chk/); // cả hai cùng chặn; Postgres báo theo thứ tự tên
  await assert.rejects(() => admin(`update public.hnm_approval_requests set status='Pending' where id='${req}'`), /decision_chk/);

  console.log('Approval requests (PGlite): quyền bảng, tạo idempotent, duyệt một lần, kiểm role, ràng buộc và chạy lặp migration đạt.');
  console.log('LƯU Ý: PGlite chạy tuần tự; hành vi chờ khoá giữa 2 kết nối kiểm riêng bằng Postgres thật.');
} finally {
  await db.close();
}
