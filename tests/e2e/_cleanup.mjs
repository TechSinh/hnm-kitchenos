import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
config({ path: '.env.local' });
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const issueIds = [
  '8db942e1-e4f3-44a3-afce-6916fade6660', // DRY_RUN 0.001 kg
  '3da125b0-0dfe-4803-8e94-7fa8e72804d6', // probe dummy ingredient
];

console.log('=== Xóa 2 issue rác và items của chúng ===');
const { error: e1 } = await sb.from('hnm_stock_issue_items').delete().in('issue_id', issueIds);
console.log('Xóa items:', e1?.message || 'OK');
const { error: e2 } = await sb.from('hnm_stock_issues').delete().in('id', issueIds);
console.log('Xóa issues:', e2?.message || 'OK');

console.log('\n=== Xóa batch rác qty=0 ở Tủ mát ===');
const { error: e3, count: c3 } = await sb
  .from('hnm_inventory_batches')
  .delete({ count: 'exact' })
  .eq('batch_code', '05ffba62-f238-4b99-8689-c2e1d9cdcd96-T')
  .eq('warehouse', 'Tủ mát')
  .eq('qty', 0);
console.log('Xóa batch rác:', e3?.message || 'OK, count=' + c3);

console.log('\n=== Verify lại tồn NL-DAO-01 ===');
const { data: b } = await sb.from('hnm_inventory_batches')
  .select('warehouse, qty, batch_code, unit')
  .eq('ingredient_id', 'NL-DAO-01');
console.log(JSON.stringify(b, null, 2));