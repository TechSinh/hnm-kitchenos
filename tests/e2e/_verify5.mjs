import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
config({ path: '.env.local' });
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

console.log('=== 1. fn_transfer_stock co tren remote khong? ===');
const { data: d1, error: e1 } = await sb.rpc('fn_transfer_stock', {
  p_ingredient_id: '__DUMMY_NEVER_MATCH__', p_from_wh: 'X', p_to_wh: 'Y', p_qty: 0, p_notes: 'probe',
});
console.log('Error:', e1?.message || 'none');
console.log('Data:', JSON.stringify(d1));

console.log('\n=== 2. Danh sach TAT CA ham public chua trong schema cache ===');
// Query qua PostgREST information_schema
const { data: fns, error: fnErr } = await sb
  .from('information_schema.routines')
  .select('routine_name, specific_name, routine_type')
  .eq('routine_schema', 'public')
  .eq('routine_type', 'FUNCTION')
  .order('routine_name');
if (fnErr) console.log('PostgREST khong expose information_schema:', fnErr.message);
else console.log('Co', fns?.length, 'ham public. Dump 10 cai co "transfer":', fns?.filter(f => f.routine_name.includes('transfer')));

console.log('\n=== 3. Thử query qua pg_proc (neu duoc) ===');
const { data: pc, error: pe } = await sb.from('pg_proc').select('proname').eq('proname', 'fn_transfer_stock').limit(1);
console.log('pg_proc accessible qua PostgREST?', pe?.message || 'OK', pc);