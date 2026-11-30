import { readdir, readFile } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const migrationsDir = join(root, 'supabase', 'migrations');
const testsDir = join(root, 'supabase', 'tests');
const names = (await readdir(migrationsDir)).filter(name => name.endsWith('.sql')).sort();
let failed = false;
const versions = new Set();
for (const name of names) {
  const match = /^(\d{14})_[a-z0-9_]+\.sql$/.exec(name);
  if (!match || versions.has(match[1])) {
    console.error(`Tên hoặc phiên bản migration không hợp lệ/trùng: ${name}`);
    failed = true;
  } else versions.add(match[1]);
}
console.log(`Đã kiểm tra tên và phiên bản của ${names.length} migration.`);

const tests = (await readdir(testsDir)).filter(name => name.endsWith('-pglite.mjs')).sort();
for (const name of tests) {
  console.log(`\nKiểm thử: ${name}`);
  const result = spawnSync(process.execPath, [join(testsDir, name)], { cwd: root, env: process.env, stdio: 'inherit' });
  if (result.error || result.status !== 0) {
    console.error(`Không đạt: ${name}${result.error ? `: ${result.error.message}` : ''}`);
    failed = true;
  }
}

// Từ mốc này, migration được viết trên cấu trúc production thực tế (nhiều bảng tạo ngoài chuỗi migration,
// một số kiểu cột khác chuỗi lịch sử), nên phải kiểm tra trên baseline production thay vì nối vào chuỗi cũ.
const FIRST_FORWARD_MIGRATION = '20261128000001';
const historicalNames = names.filter(name => name.slice(0, 14) < FIRST_FORWARD_MIGRATION);
const forwardNames = names.filter(name => name.slice(0, 14) >= FIRST_FORWARD_MIGRATION);
const bootstrapSql = `create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$ select null::uuid $$;`;
const withoutPgcrypto = sql => sql.replace(/^\s*create extension if not exists pgcrypto\s*;\s*$/im, '');

let db;
try {
  const moduleName = process.env.PGLITE_MODULE
    ? pathToFileURL(resolve(process.env.PGLITE_MODULE)).href
    : '@electric-sql/pglite';
  const { PGlite } = await import(moduleName);
  db = new PGlite();
  await db.exec(bootstrapSql);
  console.log('\nPha 1 — chuỗi migration lịch sử trên PostgreSQL giả lập với fixture LOCAL TEST.');
  console.log('Giả lập vai trò Supabase và auth.users/auth.uid; bỏ lệnh cài pgcrypto vì PGlite không hỗ trợ extension này.');
  for (const name of historicalNames) {
    if (name === '20261107120000_supplier_contract_po_payables.sql') {
      await db.exec(await readFile(join(testsDir, 'local-migration-fixture.sql'), 'utf8'));
      console.log('  Đã nạp fixture LOCAL TEST trước migration 15; không phải schema triển khai.');
    }
    if (name === '20261109010000_therapeutic_bom_fefo.sql') {
      await db.exec(await readFile(join(testsDir, 'local-wip-fixture.sql'), 'utf8'));
      await db.exec(`
        insert into public.local_test_wip_stock(product_id, source_quantity)
        values ('00000000-0000-0000-0000-000000000001', 10);
      `);
      await db.exec('set role authenticated');
      const transfer = await db.query(`
        select public.fn_transfer_to_wip(
          '00000000-0000-0000-0000-000000000001', 3,
          '00000000-0000-0000-0000-000000000002') as result
      `);
      if (!transfer.rows[0].result.success) throw new Error('Chuyển WIP giả lập không thành công.');
      const directAccess = await db.query(`select has_table_privilege(
        'authenticated', 'public.local_test_wip_stock', 'select') as allowed`);
      if (directAccess.rows[0].allowed) throw new Error('Bảng WIP giả lập đang mở quyền đọc trực tiếp.');
      try {
        await db.query(`select public.fn_transfer_to_wip(
          '00000000-0000-0000-0000-000000000001', 8,
          '00000000-0000-0000-0000-000000000002')`);
        throw new Error('WIP giả lập không chặn xuất vượt tồn.');
      } catch (error) {
        if (!error.message.includes('không đủ tồn kho giả lập')) throw error;
      }
      try {
        await db.query(`select public.fn_transfer_to_wip(
          '00000000-0000-0000-0000-000000000001', -1,
          '00000000-0000-0000-0000-000000000002')`);
        throw new Error('WIP giả lập không chặn số lượng âm.');
      } catch (error) {
        if (!error.message.includes('thông tin chuyển WIP không hợp lệ')) throw error;
      }
      await db.exec('reset role');
      const stock = await db.query('select source_quantity, wip_quantity from public.local_test_wip_stock');
      if (Number(stock.rows[0].source_quantity) !== 7 || Number(stock.rows[0].wip_quantity) !== 3) {
        throw new Error('Chuyển WIP giả lập làm sai tồn kho.');
      }
      const backflush = await db.query(`select public.fn_backflush_kitchen_shift(
        '00000000-0000-0000-0000-000000000001',
        '00000000-0000-0000-0000-000000000002') as result`);
      if (backflush.rows[0].result.success !== false) throw new Error('Chốt ca giả lập không được báo thành công.');
      console.log('  Đã kiểm tra RPC WIP LOCAL TEST: chuyển, chặn vượt tồn và từ chối chốt ca giả.');
      const guardedSql = await readFile(join(migrationsDir, name), 'utf8');
      try {
        await db.exec(guardedSql);
        throw new Error('Rào chắn kho không chặn các API cũ còn quyền thực thi.');
      } catch (error) {
        if (!/cần hợp nhất và khóa các đường ghi kho cũ|cần khóa quyền ghi kho trực tiếp/i.test(error.message)) throw error;
        console.log('  Đã xác nhận rào chắn từ chối quyền ghi kho cũ trước khi khóa fixture.');
      }
      await db.exec(await readFile(join(testsDir, 'local-inventory-lock-fixture.sql'), 'utf8'));
      const privileges = await db.query(`select
        has_function_privilege('authenticated', 'public.fn_transfer_to_wip(uuid,numeric,uuid)', 'execute') as allowed`);
      if (privileges.rows[0].allowed) throw new Error('Rào chắn chưa khóa RPC WIP cũ.');
      console.log('  Đã khóa các đường ghi kho cũ CHỈ TRONG PGLITE; môi trường thật chưa được xác minh.');
    }
    const sql = withoutPgcrypto(await readFile(join(migrationsDir, name), 'utf8'));
    try {
      await db.exec(sql);
      console.log(`  Đạt: ${name}`);
    } catch (error) {
      console.error(`  Dừng tại ${name}: ${error.message}`);
      console.error('Không thể kết luận các migration lịch sử tiếp theo tương thích; cần đối chiếu schema tiền nhiệm thực tế trên staging.');
      failed = true;
      break;
    }
  }

  await db.close();
  db = new PGlite();
  await db.exec(bootstrapSql);
  await db.exec(await readFile(join(testsDir, 'local-production-baseline-fixture.sql'), 'utf8'));
  console.log(`\nPha 2 — migration từ ${FIRST_FORWARD_MIGRATION} trên baseline cấu trúc production (database giả lập riêng).`);
  console.log('Baseline sinh từ catalog production chỉ đọc; không có dữ liệu, DEFAULT, CHECK, khóa ngoại, RLS hay trigger sẵn có.');
  for (const name of forwardNames) {
    const sql = withoutPgcrypto(await readFile(join(migrationsDir, name), 'utf8'));
    try {
      await db.exec(sql);
      console.log(`  Đạt: ${name}`);
    } catch (error) {
      console.error(`  Dừng tại ${name}: ${error.message}`);
      console.error('Không thể kết luận các migration tiếp theo tương thích với cấu trúc production.');
      failed = true;
      break;
    }
  }
} catch (error) {
  console.error(`Không chạy được kiểm tra chuỗi migration: ${error.message}`);
  failed = true;
} finally {
  if (db) await db.close();
}
console.log('\nKiểm tra giả lập không thay thế Supabase staging, lịch sử migration, dữ liệu thật, kiểm tra RLS/concurrency và bản sao lưu.');
if (failed) process.exitCode = 1;
