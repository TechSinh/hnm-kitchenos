// Thử đồng thời trên Postgres THẬT (nhiều kết nối) cho khung idempotency 20261212000000 +
// fn_create_po_from_requisition_v2 (20261213170000). Hàm nghiệp vụ bên trong được giả lập bằng một hàm
// chèn 1 dòng và ngủ 300ms để các request chồng nhau. Không nằm trong qa:fast (cần Postgres thật):
//   docker run -d --name hnm-pg-test -p 55432:5432 -e POSTGRES_PASSWORD=test postgres:16
//   PG_URL=postgres://postgres:test@localhost:55432/postgres node supabase/tests/idempotency-concurrent-pg.mjs
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import pg from 'pg';

const url = process.env.PG_URL;
if (!url) { console.log('KHÔNG CHẠY: thiếu PG_URL (cần Postgres thật)'); process.exit(0); }

const admin = new pg.Client({ connectionString: url });
await admin.connect();
const lines = (await readFile('supabase/migrations/20261212000000_p0_idempotency_po_leftover.sql', 'utf8')).split('\n');
// Chỉ phần bảng + hàm claim/store (tự đủ), bỏ phần hàm nghiệp vụ phụ thuộc bảng khác.
const helper = lines.slice(12, 81).join('\n');
const fn170 = await readFile('supabase/migrations/20261213170000_po_requisition_v2_role_gate.sql', 'utf8');

await admin.query(`
  drop schema if exists public cascade; create schema public; drop schema if exists auth cascade; create schema auth;
  do $$ begin
    if not exists (select 1 from pg_roles where rolname='anon') then create role anon; end if;
    if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
  end $$;
  create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('test.uid', true), '')::uuid $f$;
  create function public.has_any_role(r text[]) returns boolean language sql stable as $f$ select current_setting('test.role', true) = any(r) $f$;
  grant usage on schema public, auth to authenticated, anon;
  grant execute on all functions in schema auth to authenticated, anon;
  create table public.po_created(id bigserial primary key, items jsonb);
  create function public.fn_create_po_from_requisition(p jsonb) returns jsonb language plpgsql as $f$
  begin perform pg_sleep(0.3); insert into public.po_created(items) values (p); return jsonb_build_object('po', (select max(id) from public.po_created)); end $f$;
`);
await admin.query(helper);
await admin.query(fn170);

const N = 30;
const conns = await Promise.all(Array.from({ length: N }, async () => {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query(`select set_config('test.uid','00000000-0000-0000-0000-0000000000aa',false), set_config('test.role','KHO',false); set role authenticated`);
  return c;
}));
const call = (c, items, key) => c.query(`select public.fn_create_po_from_requisition_v2($1::jsonb, $2) r`, [JSON.stringify(items), key]);
const count = async () => Number((await admin.query('select count(*) c from public.po_created')).rows[0].c);

// 1. N request đồng thời, cùng khóa + cùng nội dung → đúng 1 PO, mọi người nhận cùng kết quả.
const res = await Promise.all(conns.map((c) => call(c, [{ x: 1 }], 'K1')));
assert.equal(await count(), 1, 'cùng khóa phải chỉ tạo 1 PO');
assert.equal(new Set(res.map((r) => JSON.stringify(r.rows[0].r))).size, 1, 'mọi request phải nhận cùng kết quả');

// 2. N khóa khác nhau đồng thời → N PO.
await Promise.all(conns.map((c, i) => call(c, [{ x: 2 }], `D${i}`)));
assert.equal(await count(), 1 + N);

// 3. Cùng khóa nhưng nội dung khác → bị từ chối, không tạo thêm.
await assert.rejects(() => call(conns[0], [{ x: 99 }], 'K1'), /đã dùng cho một yêu cầu khác nội dung/);
assert.equal(await count(), 1 + N);

// 4. Vai trò không được phép (đồng thời) → từ chối hết, không tạo PO.
await Promise.all(conns.slice(0, 5).map((c) => c.query(`select set_config('test.role','CASHIER',false)`)));
const denied = await Promise.allSettled(conns.slice(0, 5).map((c, i) => call(c, [{ x: 3 }], `Z${i}`)));
assert.ok(denied.every((d) => d.status === 'rejected' && /Không đủ quyền/.test(d.reason.message)));
assert.equal(await count(), 1 + N);

await Promise.all(conns.map((c) => c.end()));
await admin.end();
console.log(`idempotency-concurrent-pg: đạt (${N} kết nối đồng thời, Postgres thật)`);
