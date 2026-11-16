import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
config({ path: '.env.local' });
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

console.log('=== 1. Tat ca ingredient ten "Gao" (bo filter ilike) ===');
const { data: gao } = await sb.from('hnm_ingredients').select('ingredient_id, item_name, unit, status').eq('item_name', 'Gạo Đài Thơm');
console.log(JSON.stringify(gao, null, 2));

console.log('\n=== 2. GAO_01 co trong hnm_ingredients? ===');
const { data: gao01 } = await sb.from('hnm_ingredients').select('*').eq('ingredient_id', 'GAO_01');
console.log(JSON.stringify(gao01, null, 2));

console.log('\n=== 3. Batch cua GAO_01 ===');
const { data: batchGao } = await sb.from('hnm_inventory_batches').select('*').eq('ingredient_id', 'GAO_01');
console.log(JSON.stringify(batchGao, null, 2));

console.log('\n=== 4. NVL khac co batch: Tra tui loc, Sa tuoi, Duong cat, Thi heo ===');
const { data: alt } = await sb.from('hnm_inventory_batches')
  .select('ingredient_id, batch_code, warehouse, qty, unit, expiry_date')
  .in('ingredient_id', ['NL-TRA-01', 'TRA_01', 'SA_01', 'DUONG_01', 'NL-DUONG-01'])
  .gt('qty', 0);
console.log(JSON.stringify(alt, null, 2));

console.log('\n=== 5. Tat ca batch co qty > 0 (de chon NVL cho test Ca B) ===');
const { data: all } = await sb.from('hnm_inventory_batches')
  .select('ingredient_id, warehouse, qty, unit, batch_code')
  .gt('qty', 0)
  .order('ingredient_id');
console.log(JSON.stringify(all, null, 2));

console.log('\n=== 6. hnm_stock_issues co ton tai khong? ===');
const { error: e1, count: c1 } = await sb.from('hnm_stock_issues').select('*', { count: 'exact', head: true });
console.log('hnm_stock_issues:', e1?.message || 'OK count=' + c1);

console.log('\n=== 7. 2 issue_id tu 2 lan probe ===');
const { data: issues } = await sb.from('hnm_stock_issues')
  .select('id, export_code, export_type, warehouse, created_at')
  .in('id', ['8db942e1-e4f3-44a3-afce-6916fade6660', '3da125b0-0dfe-4803-8e94-7fa8e72804d6']);
console.log(JSON.stringify(issues, null, 2));