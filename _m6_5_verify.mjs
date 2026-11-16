import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
config({ path: '.env.local' });
const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const startOfDay = new Date(); startOfDay.setHours(0,0,0,0);
const now = new Date().toISOString();
const results = [];

const { count: c1 } = await sb.from('payrolls').select('*', { count: 'exact', head: true }).gte('created_at', startOfDay.toISOString());
results.push({ stt: 1, name: 'payrolls hôm nay = 0', value: c1, expected: '= 0', pass: c1 === 0 });

const { count: c2 } = await sb.from('supplier_payables').select('*', { count: 'exact', head: true }).eq('status', 'OPEN');
results.push({ stt: 2, name: 'supplier_payables OPEN >= 3', value: c2, expected: '>= 3', pass: c2 >= 3 });

const { count: c3 } = await sb.from('hnm_purchase_receipts').select('*', { count: 'exact', head: true });
results.push({ stt: 3, name: 'hnm_purchase_receipts >= 3', value: c3, expected: '>= 3', pass: c3 >= 3 });

const { count: c4 } = await sb.from('hnm_purchase_orders').select('*', { count: 'exact', head: true }).eq('status', 'COMPLETED');
results.push({ stt: 4, name: 'hnm_purchase_orders COMPLETED >= 2', value: c4, expected: '>= 2', pass: c4 >= 2 });

const { count: c5a } = await sb.from('sales_transactions').select('*', { count: 'exact', head: true }).gt('created_at', now);
const { count: c5b } = await sb.from('hnm_therapeutic_orders').select('*', { count: 'exact', head: true }).gt('created_at', now);
const { count: c5c } = await sb.from('hnm_stock_issues').select('*', { count: 'exact', head: true }).gt('created_at', now);
const totalFuture = (c5a || 0) + (c5b || 0) + (c5c || 0);
results.push({ stt: 5, name: 'khong co ban ghi created_at > now()', value: totalFuture, expected: '= 0', pass: totalFuture === 0 });

console.log('\n========== M6.5 — SQL VERIFY ==========');
console.table(results);
const allPass = results.every(r => r.pass);
console.log(`\nTong: ${results.filter(r => r.pass).length}/${results.length} DAT — ${allPass ? 'PASS' : 'FAIL'}`);