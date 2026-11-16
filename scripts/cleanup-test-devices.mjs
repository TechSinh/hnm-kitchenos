import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
config({ path: '.env.local' });

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

async function cleanup() {
  const { data: txDevices, error: txErr } = await supabase
    .from('sales_transactions')
    .select('pos_device_id')
    .not('pos_device_id', 'is', null);
  if (txErr) { console.error('TX query error:', txErr); process.exit(1); }
  const protectedIds = new Set((txDevices || []).map(t => t.pos_device_id));

  const { data: devices, error: listErr } = await supabase
    .from('hnm_pos_devices')
    .select('id, device_name')
    .like('device_name', 'AutoTestT2%');
  if (listErr) { console.error('List error:', listErr); process.exit(1); }

  const orphans = (devices || []).filter(d => !protectedIds.has(d.id));
  const protectedDevices = (devices || []).filter(d => protectedIds.has(d.id));

  console.log(`Total AutoTestT2: ${devices?.length || 0}`);
  console.log(`  - Orphans (sẽ xóa): ${orphans.length}`);
  console.log(`  - Protected (có transaction, giữ audit trail): ${protectedDevices.length}`);

  if (orphans.length === 0) {
    console.log('OK - không có device orphan nào cần cleanup.');
    return;
  }

  const ids = orphans.map(d => d.id);

  const { error: credErr } = await supabase.from('hnm_pos_device_credentials').delete().in('device_id', ids);
  if (credErr) { console.error('Cred cleanup error:', credErr); process.exit(1); }

  const { error: devErr } = await supabase.from('hnm_pos_devices').delete().in('id', ids);
  if (devErr) { console.error('Device cleanup error:', devErr); process.exit(1); }

  console.log(`DONE - đã xóa ${orphans.length} device orphan. Giữ lại ${protectedDevices.length} device có transaction.`);
}

cleanup().catch(err => { console.error('Fatal:', err); process.exit(1); });