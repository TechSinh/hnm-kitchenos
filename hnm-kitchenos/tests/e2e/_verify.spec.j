import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
config({ path: '.env.local' });

const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const tablesToCheck = [
  'sales_transactions', 'stock_ledger', 'stock_movements', 'inventory_movements',
  'hnm_stock_ledger', 'hnm_inventory_ledger', 'hnm_stock_movements',
  'production_batches', 'hnm_production_batches',
  'ingredient_receipts', 'hnm_ingredient_receipts',
  'hnm_inventory_batches', 'canteen_shifts', 'hnm_sales_transactions',
];

console.log('=== TABLES ===');
for (const t of tablesToCheck) {
  const { data, error, count } = await sb.from(t).select('*', { count: 'exact', head: true });
  if (error) console.log(t.padEnd(35) + ' ERROR: ' + error.message.slice(0, 80));
  else console.log(t.padEnd(35) + ' OK count=' + count);
}

console.log('\n=== 5 ROWS sales_transactions MOI NHAT ===');
const { data: st } = await sb.from('sales_transactions').select('*').order('created_at', { ascending: false }).limit(5);
for (const r of (st || [])) {
  console.log(JSON.stringify({
    id: r.id, created_at: r.created_at, status: r.status, total: r.total_amount ?? r.total ?? r.amount,
    customer_type: r.customer_type, floor: r.floor,
  }));
}