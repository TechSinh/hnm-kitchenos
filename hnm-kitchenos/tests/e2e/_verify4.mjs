import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
config({ path: '.env.local' });
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

console.log('=== 1. Bang pos_devices co ton tai? ===');
for (const t of ['pos_devices', 'hnm_pos_devices', 'hnm_pos_device_registry']) {
  const { error, count } = await sb.from(t).select('*', { count: 'exact', head: true });
  console.log(t.padEnd(30), error ? 'ERROR: ' + error.message.slice(0, 60) : 'OK count=' + count);
}

console.log('\n=== 2. Tat ca devices hien co (neu bang dung la pos_devices) ===');
const { data: dev } = await sb.from('pos_devices').select('*').limit(20).catch(() => ({ data: null }));
if (dev) for (const d of dev) console.log(JSON.stringify({ id: d.id, name: d.device_name ?? d.name, floor: d.floor, confirmed: d.confirmed ?? d.status }));

console.log('\n=== 3. Goi fn_list_pos_devices ===');
const { data: listed, error: listErr } = await sb.rpc('fn_list_pos_devices');
console.log('Error:', listErr?.message || 'none');
console.log('Data:', JSON.stringify(listed, null, 2));

console.log('\n=== 4. Ton hien tai NL-DAO-01 (check side-effect) ===');
const { data: b } = await sb.from('hnm_inventory_batches')
  .select('warehouse, qty, batch_code, unit, expiry_date')
  .eq('ingredient_id', 'NL-DAO-01')
  .order('warehouse');
console.log(JSON.stringify(b, null, 2));

console.log('\n=== 5. NVL nao co unit KG (de chuyen le 0.5 duoc) ===');
const { data: ings } = await sb.from('hnm_ingredients').select('ingredient_id, item_name, unit').limit(30);
console.log(JSON.stringify(ings, null, 2));

console.log('\n=== 6. fn_transfer_stock co trong schema cache khong (goi sai args) ===');
const { error: fnErr } = await sb.rpc('fn_transfer_stock', { p_ingredient_id: 'X', p_from_wh: 'X', p_to_wh: 'X', p_qty: 1, p_notes: 'x' });
console.log('Error (neu ham ton tai se tra loi logic, khong phai missing):', fnErr?.message || 'none');