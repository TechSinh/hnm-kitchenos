// Kiểm thử T-0017: chốt sổ chính hnm_* (20261213110000) và dọn lô thử BGV (20261213120000) trên PGlite.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;

    create table public.ingredients (ingredient_id text primary key, stock_quantity numeric(14,3) not null default 0);
    create table public.inventory_batches (id uuid primary key default gen_random_uuid(), ingredient_id text not null, qty numeric(14,3) not null default 0);
    create table public.hnm_ingredients (ingredient_id varchar(50) primary key, stock_quantity numeric(10,2) default 0);
    create table public.hnm_inventory_batches (
      id uuid primary key default gen_random_uuid(), ingredient_id varchar(50), warehouse text,
      batch_code text, expiry_date date, qty numeric(10,2) default 0);
    create table public.hnm_stock_issue_items (id uuid primary key default gen_random_uuid(), batch_id uuid references public.hnm_inventory_batches(id));
    create table public.hnm_stocktake_lines (id uuid primary key default gen_random_uuid(), batch_id uuid references public.hnm_inventory_batches(id));

    create function public.fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[]) returns jsonb language sql as $$ select '{}'::jsonb $$;
    create function public.fn_process_export_fefo_internal(uuid, text, date, text, text, jsonb, text[]) returns jsonb language sql as $$ select '{}'::jsonb $$;
    grant execute on function public.fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[]) to authenticated;
    grant execute on function public.fn_process_export_fefo_internal(uuid, text, date, text, text, jsonb, text[]) to authenticated;

    -- 9 lô thử BGV + lô thật BVD094 + 1 lô BGV018 thứ hai (mã lô khác) + 1 lô BGV001 đã có phiếu xuất tham chiếu
    insert into public.hnm_ingredients values
      ('BGV001',0),('BGV006',0),('BGV010',0),('BGV012',0),('BGV014',0),('BGV016',0),('BGV018',0),('BGV020',0),('BGV091',0),('BVD094',2);
    insert into public.hnm_inventory_batches (ingredient_id, warehouse, batch_code, expiry_date, qty) values
      ('BGV001','KHO_TONG','BAT-202612-002','2026-12-06',24),
      ('BGV006','KHO_TONG','BAT-202612-003','2026-12-06',36),
      ('BGV010','KHO_TONG','BAT-202612-004','2026-12-06',48),
      ('BGV012','KHO_TONG','BAT-202612-005','2026-12-10',60),
      ('BGV014','KHO_TONG','BAT-202612-006','2026-12-10',72),
      ('BGV016','KHO_TONG','BAT-202612-007','2026-12-10',84),
      ('BGV018','KHO_TONG','BAT-202612-008','2026-12-29',96),
      ('BGV020','KHO_TONG','BAT-202612-009','2026-12-29',108),
      ('BGV091','KHO_TONG','BAT-TEST-001','2026-12-10',10),
      ('BVD094','Kho mát / Đông','LOT-261204-F5DFEA','2026-12-04',2),
      ('BGV018','KHO_TONG','BAT-KHAC-999','2026-12-29',5);   -- cùng mã nguyên liệu, KHÁC mã lô: phải giữ
  `);

  const ledger = await readFile('supabase/migrations/20261213110000_inventory_primary_ledger_hnm.sql', 'utf8');
  await db.exec(ledger);
  await db.exec(ledger); // chạy lặp không lỗi

  // 1. FEFO v2/internal bị thu hồi với anon và authenticated
  for (const fn of ['fn_process_export_fefo_v2', 'fn_process_export_fefo_internal']) {
    const sig = `public.${fn}(uuid,text,date,text,text,jsonb,text[])`;
    const p = (await db.query(`select has_function_privilege('anon','${sig}','execute') a,
      has_function_privilege('authenticated','${sig}','execute') u`)).rows[0];
    assert.deepEqual(p, { a: false, u: false }, `${fn} phải bị thu hồi`);
  }

  // 2. CHECK không âm trên bộ chính
  await assert.rejects(() => db.query(`update public.hnm_ingredients set stock_quantity = -1 where ingredient_id = 'BVD094'`), /ck_hnm_ingredients_stock_nonneg/);
  await assert.rejects(() => db.query(`update public.hnm_inventory_batches set qty = -0.5 where batch_code = 'LOT-261204-F5DFEA'`), /ck_hnm_inventory_batches_qty_nonneg/);

  // 3. Ghi chú trên bảng live
  const cm = (await db.query(`select obj_description('public.ingredients'::regclass) c`)).rows[0].c;
  assert.match(cm, /DỰ PHÒNG/);

  // 4. Dọn lô thử: thêm một lô có phiếu xuất tham chiếu để kiểm điều kiện bảo vệ
  await db.exec(`
    insert into public.hnm_stock_issue_items (batch_id)
      select id from public.hnm_inventory_batches where batch_code = 'BAT-202612-003';`);
  const cleanup = await readFile('supabase/migrations/20261213120000_cleanup_test_lots_bgv.sql', 'utf8');
  await db.exec(cleanup);
  await db.exec(cleanup); // chạy lặp không lỗi

  const left = (await db.query(`select batch_code from public.hnm_inventory_batches order by batch_code`)).rows.map(r => r.batch_code);
  assert.deepEqual(left, ['BAT-202612-003', 'BAT-KHAC-999', 'LOT-261204-F5DFEA'],
    'chỉ còn: lô có phiếu xuất tham chiếu, lô BGV018 khác mã lô, và lô thật BVD094');

  console.log('Sổ chính hnm_* (PGlite): thu hồi FEFO v2, CHECK không âm, ghi chú bảng live, dọn đúng 8 lô thử, giữ lô thật/lô có tham chiếu, chạy lặp đạt.');
} finally {
  await db.close();
}
