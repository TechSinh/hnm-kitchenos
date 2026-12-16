// Dựng bản xem thử LOCAL (Docker): Supabase local + schema chụp từ production (supabase/schema_dump.sql)
// + mọi migration sau ngày chụp + tài khoản thử + dữ liệu mẫu, rồi chạy Vite trỏ vào local.
// KHÔNG chạm production: chỉ nói chuyện với container local và 127.0.0.1. Dùng: npm run dev:local [-- --keep] [-- --excel "<file.xlsx>"]
// shortcut: schema_dump.sql dừng ở migration 20261201000004; chụp lại schema khi chuỗi migration cũ quá dài, vì migration đầu chuỗi không chạy được từ đầu.
import { spawnSync, spawn } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const DB = 'supabase_db_hnm-kitchenos';
const DUMP_UNTIL = '20261201000004';
const PORT = '5174';
const PASSWORD = 'Local#Preview1'; // mật khẩu chỉ cho bản local, không liên quan tài khoản thật
const USERS = [['admin@local.test', 'ADMIN'], ['chef@local.test', 'CHEF'], ['admin@hnm.vn', 'ADMIN'],
  ['kho@local.test', 'WAREHOUSE'], ['thungan@local.test', 'CASHIER'], ['ketoan@local.test', 'FINANCE'],
  ['quanly@local.test', 'MANAGER'], ['qa@local.test', 'QA'], ['giaohang@local.test', 'COURIER']];
const args = process.argv.slice(2);
const keep = args.includes('--keep');
const excelArg = args.includes('--excel') ? args[args.indexOf('--excel') + 1] : null;

const run = (cmd, a, o = {}) => spawnSync(cmd, a, { encoding: 'utf8', shell: process.platform === 'win32', ...o });
// SQL đi qua stdin: ghép -c qua shell trên Windows làm vỡ dấu cách.
const psql = (input) => run('docker', ['exec', '-i', DB, 'psql', '-U', 'postgres', '-d', 'postgres', '-q', '-v', 'ON_ERROR_STOP=1'], { input });
const must = (r, what) => { if (r.status !== 0) { console.error(`LỖI ${what}:\n${(r.stderr || r.stdout || '').slice(0, 800)}`); process.exit(1); } return r; };
const log = (m) => console.log(`▸ ${m}`);

if (run('docker', ['info']).status !== 0) { console.error('Docker chưa chạy: mở Docker Desktop, đợi "running" rồi chạy lại.'); process.exit(1); }
if (run('docker', ['inspect', DB]).status !== 0 || run('docker', ['inspect', '-f', '{{.State.Running}}', DB]).stdout.trim() !== 'true') {
  log('Khởi động Supabase local (lần đầu có thể mất vài phút)');
  must(run('supabase', ['start'], { stdio: 'inherit' }), 'supabase start');
}
const st = JSON.parse(must(run('supabase', ['status', '-o', 'json']), 'supabase status').stdout.replace(/^[^{]*/, ''));
const API = st.API_URL, ANON = st.ANON_KEY, SERVICE = st.SERVICE_ROLE_KEY;
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(API)) { console.error('API_URL không phải local, dừng để tránh đụng production.'); process.exit(1); }

if (!keep) {
  log('Dựng lại schema local (xoá schema public của DATABASE LOCAL)');
  must(psql(`drop schema if exists public cascade; create schema public;
    grant usage on schema public to postgres, anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
    create table if not exists supabase_migrations.schema_migrations(version text primary key, statements text[], name text);
    delete from supabase_migrations.schema_migrations;`), 'reset schema');
  must(psql(readFileSync('supabase/schema_dump.sql', 'utf8')), 'nạp schema_dump.sql');
  const files = readdirSync('supabase/migrations').filter((f) => f.split('_')[0] > DUMP_UNTIL).sort();
  files.forEach((f, i) => {
    must(psql(readFileSync(`supabase/migrations/${f}`, 'utf8')), `migration ${f}`);
    psql(`insert into supabase_migrations.schema_migrations(version,name) values ('${f.split('_')[0]}','${f.slice(15)}') on conflict do nothing`);
    if ((i + 1) % 10 === 0 || i + 1 === files.length) log(`đã áp ${i + 1}/${files.length} migration`);
  });
}

log('Tạo tài khoản thử và phân quyền');
const ids = {};
for (const [email, role] of USERS) {
  const r = await fetch(`${API}/auth/v1/admin/users`, {
    method: 'POST', headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
  });
  const j = await r.json();
  if (r.ok) ids[email] = j.id;
  else if (!/already|exists|registered/i.test(JSON.stringify(j))) { console.error('LỖI tạo user', email, JSON.stringify(j).slice(0, 300)); process.exit(1); }
  const q = psql(`insert into public.user_roles(id, role) select id, '${role}' from auth.users where email='${email}' on conflict (id) do update set role = excluded.role`);
  must(q, `gán quyền ${email}`);
}

log('Dữ liệu mẫu (nguyên liệu và món từ file Excel của anh nếu có)');
const excel = excelArg || 'C:/Users/ANH SINH RAU/Downloads/Thực đơn tuần và gọi đồ ( cập nhật ).xlsx';
if (existsSync(excel)) {
  const XLSX = (await import('xlsx')).default ?? (await import('xlsx'));
  const wb = XLSX.read(readFileSync(excel), { type: 'buffer' });
  const rows = (n) => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' });
  const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
  const ing = rows('Danh_Muc_Gia').slice(2).filter((r) => r[0]);
  const dl = rows('Dinh_Luong'); const h = dl.findIndex((r) => r[0] === 'Tên Món Ăn');
  const dishes = [...new Set(dl.slice(h + 1).map((r) => String(r[0]).trim()).filter(Boolean))];
  const sql = [
    ...ing.map((r) => `insert into public.hnm_ingredients(ingredient_id,item_name,unit,standard_price) values (${q(r[0])},${q(r[1])},${q(r[3])},${Number(r[4]) || 0}) on conflict (ingredient_id) do nothing;`),
    ...dishes.map((d) => `insert into public.hnm_dishes(dish_name,category) select ${q(d)},'Bệnh lý' where not exists (select 1 from public.hnm_dishes where dish_name=${q(d)});`),
  ].join('\n');
  must(psql(sql), 'nạp dữ liệu mẫu');
} else log(`Không thấy file Excel (${excel}); bỏ qua dữ liệu mẫu. Truyền --excel "<đường dẫn>" nếu muốn.`);

console.log(`\nXEM Ở ĐÂU: http://localhost:${PORT}/menu-manager  (đăng nhập ${USERS.map(([e, r]) => `${e} = ${r}`).join(' hoặc ')}; mật khẩu: ${PASSWORD})
Studio local: ${st.STUDIO_URL}\n`);
const vite = spawn('npx', ['vite', '--port', PORT, '--strictPort'], {
  stdio: 'inherit', shell: process.platform === 'win32',
  env: { ...process.env, VITE_SUPABASE_URL: API, VITE_SUPABASE_ANON_KEY: ANON },
});
vite.on('exit', (c) => process.exit(c ?? 0));
