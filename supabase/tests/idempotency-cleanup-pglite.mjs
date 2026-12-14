// Kiểm thử fn_cleanup_rpc_idempotency (migration 20261212010000) trên PGlite.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create table public.hnm_rpc_idempotency (
      rpc text not null, scope text not null, key text not null, request_hash text not null,
      response jsonb, created_at timestamptz not null default now(), primary key (rpc, scope, key));
  `);
  const sql = await readFile('supabase/migrations/20261212010000_idempotency_cleanup.sql', 'utf8');
  await db.exec(sql);
  await db.exec(sql); // chạy lặp không lỗi

  const count = async () => (await db.query('select count(*)::int n from public.hnm_rpc_idempotency')).rows[0].n;
  const seed = async () => {
    await db.exec(`
      delete from public.hnm_rpc_idempotency;
      insert into public.hnm_rpc_idempotency (rpc, scope, key, request_hash, created_at) values
        ('r','s','old1','h', now() - interval '31 days'),
        ('r','s','old2','h', now() - interval '45 days'),
        ('r','s','old3','h', now() - interval '90 days'),
        ('r','s','edge','h', now() - interval '29 days'),
        ('r','s','new','h',  now());
    `);
  };

  // Quyền: chỉ service_role gọi được
  const priv = (await db.query(`select
    has_function_privilege('anon','public.fn_cleanup_rpc_idempotency(integer,integer)','execute') a,
    has_function_privilege('authenticated','public.fn_cleanup_rpc_idempotency(integer,integer)','execute') u,
    has_function_privilege('service_role','public.fn_cleanup_rpc_idempotency(integer,integer)','execute') s`)).rows[0];
  assert.deepEqual(priv, { a: false, u: false, s: true });

  // Xoá đúng bản ghi quá 30 ngày, giữ bản ghi trẻ
  await seed();
  const n = (await db.query('select public.fn_cleanup_rpc_idempotency() n')).rows[0].n;
  assert.equal(n, 3);
  assert.equal(await count(), 2);
  const left = (await db.query('select key from public.hnm_rpc_idempotency order by key')).rows.map(r => r.key);
  assert.deepEqual(left, ['edge', 'new']);

  // Lô: chỉ xoá tối đa batch_size mỗi lần, gọi lại để xoá tiếp
  await seed();
  assert.equal((await db.query('select public.fn_cleanup_rpc_idempotency(30, 2) n')).rows[0].n, 2);
  assert.equal((await db.query('select public.fn_cleanup_rpc_idempotency(30, 2) n')).rows[0].n, 1);
  assert.equal((await db.query('select public.fn_cleanup_rpc_idempotency(30, 2) n')).rows[0].n, 0);
  assert.equal(await count(), 2);

  // Tham số sai bị chặn, không xoá gì (kể cả retention 0 sẽ xoá nhầm khoá còn đang dùng)
  await seed();
  await assert.rejects(() => db.query('select public.fn_cleanup_rpc_idempotency(0)'), /p_retention_days/);
  await assert.rejects(() => db.query('select public.fn_cleanup_rpc_idempotency(30, 0)'), /p_batch_size/);
  await assert.rejects(() => db.query('select public.fn_cleanup_rpc_idempotency(null)'), /p_retention_days/);
  assert.equal(await count(), 5);

  console.log('Idempotency cleanup (PGlite): quyền, ngưỡng 30 ngày, xoá theo lô, chặn tham số sai đạt.');
} finally {
  await db.close();
}
