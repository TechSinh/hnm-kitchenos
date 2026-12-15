// Kiểm thử migration 20261215030000 (nhập + báo cáo doanh thu) trên PGlite.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const U = { admin: '00000000-0000-0000-0000-000000000001', finance: '00000000-0000-0000-0000-000000000002',
  manager: '00000000-0000-0000-0000-000000000003', hr: '00000000-0000-0000-0000-000000000004',
  staff: '00000000-0000-0000-0000-000000000005' };
const db = new PGlite();
const as = async (uid, role = 'authenticated') => {
  await db.exec(`reset role; select set_config('test.uid', '${uid ?? ''}', false); set role ${role};`);
};
const row = (n, o = {}) => ({ source_file: 'f-01-12.xlsx', source_row: n, sale_date: '2026-12-01', counted: true,
  item_code: `A${n}`, item_name: `Hàng ${n}`, raw_group: 'g', business_block: 'Căng tin tầng 2', unit: 'Suất',
  qty: 2, unit_price: 40000, amount: 80000, ...o });
const call = (rows) => db.query('select public.fn_import_revenue_lines($1::jsonb) r', [JSON.stringify(rows)]);
const count = async () => { await db.exec('reset role'); return (await db.query('select count(*)::int n from public.hnm_revenue_lines')).rows[0].n; };
const report = async (f = null, t = null) => (await db.query('select public.fn_revenue_report($1,$2) r', [f, t])).rows[0].r;

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values
      ('${U.admin}','ADMIN'),('${U.finance}','FINANCE'),('${U.manager}','MANAGER'),('${U.hr}','HR_MANAGER'),('${U.staff}','CHEF');
    create function public.get_user_role(id uuid) returns text language sql security definer as $$
      select role from public.user_roles where user_roles.id = $1 $$;
    create function public.has_any_role(allowed_roles text[]) returns boolean language sql stable security definer as $$
      select auth.uid() is not null and public.get_user_role(auth.uid()) = any(allowed_roles) $$;
    grant usage on schema auth, public to authenticated, anon;
    grant execute on function auth.uid() to authenticated, anon;
    grant execute on function public.has_any_role(text[]) to authenticated, anon;
  `);
  const sql = await readFile('supabase/migrations/20261215030000_revenue_import_report.sql', 'utf8');
  await db.exec(sql);

  // Báo cáo khi bảng rỗng
  await as(U.admin);
  const empty = await report();
  assert.equal(empty.total_amount, 0);
  assert.deepEqual(empty.by_day, []);
  assert.deepEqual(empty.warnings.missing_days, []);

  // Nhập lần đầu, ADMIN
  let r = (await call([row(1), row(2)])).rows[0].r;
  assert.deepEqual(r, { inserted: 2, updated: 0 });
  // Nhập lại cùng dữ liệu (FINANCE): không nhân đôi
  await as(U.finance);
  r = (await call([row(1), row(2)])).rows[0].r;
  assert.deepEqual(r, { inserted: 0, updated: 2 });
  assert.equal(await count(), 2);

  // Sửa số tiền: cập nhật, không thêm dòng
  await as(U.admin);
  await call([row(1, { qty: 3, amount: 120000 })]);
  assert.equal(await count(), 2);
  assert.equal((await db.query('select amount::int a from public.hnm_revenue_lines where source_row=1')).rows[0].a, 120000);

  // Trùng khoá trong cùng lần gửi: dòng sau thắng, không lỗi
  r = (await call([row(9, { qty: 1, amount: 40000 }), row(9, { qty: 4, amount: 160000 })])).rows[0].r;
  assert.deepEqual(r, { inserted: 1, updated: 0 });
  assert.equal((await db.query('select qty::int q from public.hnm_revenue_lines where source_row=9')).rows[0].q, 4);

  // Dữ liệu sai: từ chối cả lô, không ghi nửa chừng
  const before = await count();
  await assert.rejects(() => call([row(20), row(21, { amount: 1 })]), /lệch|thiếu/);
  await assert.rejects(() => call([row(22, { item_code: '  ' })]), /thiếu/);
  await assert.rejects(() => call([row(23, { sale_date: null })]), /thiếu/);
  await assert.rejects(() => call([]), /1 đến 500/);
  await assert.rejects(() => call(Array.from({ length: 501 }, (_, i) => row(1000 + i))), /1 đến 500/);
  await assert.rejects(() => db.query(`select public.fn_import_revenue_lines('{"a":1}'::jsonb)`), /1 đến 500/);
  assert.equal(await count(), before);

  // Hai kết nối ghi đồng thời cùng khoá: vẫn đúng 1 dòng (upsert theo khoá duy nhất)
  await Promise.all([call([row(30)]), call([row(30)])]);
  assert.equal(await count(), before + 1);

  // Báo cáo: tiếng Việt có dấu, tệp trùng, hai tệp cùng ngày, ngày thiếu, chưa phân nhóm
  await db.exec('reset role');
  await db.exec('delete from public.hnm_revenue_lines');
  await as(U.admin);
  await call([
    row(1, { item_code: 'CST02', item_name: 'CƠM SUẤT 40.000đ - TẦNG 2', amount: 80000 }),
    row(2, { business_block: 'Chưa phân nhóm', item_code: 'X', unit: 'Chai', qty: 5, unit_price: 20000, amount: 100000 }),
    row(1, { source_file: 'f-04-12.xlsx', sale_date: '2026-12-04', amount: 80000 }),
    row(1, { source_file: 'f-04-12 (1).xlsx', sale_date: '2026-12-04', counted: false, amount: 80000 }),
    row(1, { source_file: 'f-04-12-b.xlsx', sale_date: '2026-12-04', item_code: 'Y', amount: 80000 }),
  ]);
  const rep = await report();
  assert.equal(rep.total_amount, 80000 + 100000 + 80000 + 80000); // tệp trùng không tính
  assert.equal(rep.line_count, 4);
  assert.deepEqual(rep.warnings.excluded_files, ['f-04-12 (1).xlsx']);
  assert.deepEqual(rep.warnings.multi_file_days, ['2026-12-04']);
  assert.deepEqual(rep.warnings.missing_days, ['2026-12-02', '2026-12-03']);
  assert.equal(rep.warnings.ungrouped_amount, 100000);
  assert.equal(rep.by_day.length, 2);
  assert.ok(rep.top_amount.some(t => t.item_name === 'CƠM SUẤT 40.000đ - TẦNG 2'));
  // Lọc theo khoảng ngày
  assert.equal((await report('2026-12-04', '2026-12-04')).total_amount, 160000);
  // Cùng mã khác ĐVT không bị cộng gộp
  assert.equal(rep.top_qty.filter(t => t.item_code === 'X').length, 1);

  // Vai trò: đọc
  for (const uid of [U.manager, U.finance]) { await as(uid); assert.equal((await report()).line_count, 4); }
  for (const uid of [U.hr, U.staff]) {
    await as(uid);
    await assert.rejects(() => report(), /quyền/);
    assert.equal((await db.query('select count(*)::int n from public.hnm_revenue_lines')).rows[0].n, 0); // RLS ẩn dòng
  }
  await as(null);
  await assert.rejects(() => report(), /quyền/);
  await as(null, 'anon');
  await assert.rejects(() => report(), /permission denied/);
  await assert.rejects(() => db.query('select * from public.hnm_revenue_lines'), /permission denied/);

  // Vai trò: ghi (MANAGER, HR, nhân viên, chưa đăng nhập, anon đều bị chặn)
  for (const uid of [U.manager, U.hr, U.staff]) { await as(uid); await assert.rejects(() => call([row(50)]), /Chỉ ADMIN hoặc FINANCE/); }
  await as(null);
  await assert.rejects(() => call([row(50)]), /Chỉ ADMIN hoặc FINANCE/);
  await as(null, 'anon');
  await assert.rejects(() => call([row(50)]), /permission denied/);
  // Ghi trực tiếp vào bảng bị chặn kể cả ADMIN
  await as(U.admin);
  await assert.rejects(() => db.query(`insert into public.hnm_revenue_lines(source_file,source_row,sale_date,counted,item_code,qty,unit_price,amount)
    values ('z',1,'2026-12-01',true,'Z',1,1,1)`), /permission denied/);
  await assert.rejects(() => db.query('delete from public.hnm_revenue_lines'), /permission denied/);

  // Hoàn tác
  await db.exec('reset role');
  await db.exec(await readFile('docs/rollback/20261215030000_revenue_import_report.undo.sql', 'utf8'));
  const left = (await db.query(`select (to_regclass('public.hnm_revenue_lines') is null) t,
    (to_regprocedure('public.fn_import_revenue_lines(jsonb)') is null) a, (to_regprocedure('public.fn_revenue_report(date,date)') is null) b`)).rows[0];
  assert.deepEqual(left, { t: true, a: true, b: true });

  console.log('Revenue import (PGlite): nhập idempotent, trùng khoá, dữ liệu sai, đồng thời, báo cáo/cảnh báo, vai trò, RLS, hoàn tác đạt.');
} finally {
  await db.close();
}
