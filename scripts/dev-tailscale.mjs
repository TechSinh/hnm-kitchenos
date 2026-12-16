// Mở bản xem thử local cho iPhone qua Tailscale (mạng riêng). Cổng 5175, chỉ gắn vào địa chỉ Tailscale, không ra Internet.
// Cần: `npm run dev:local` đã dựng Supabase local; Tailscale đã đăng nhập. Không dùng Funnel/tunnel công khai.
import { spawnSync, spawn } from 'node:child_process';

const run = (cmd, a) => spawnSync(cmd, a, { encoding: 'utf8', shell: process.platform === 'win32' });
const ts = run('tailscale', ['ip', '-4']);
const ip = (ts.stdout || '').trim().split(/\s+/)[0];
// 100.64.0.0/10 là dải địa chỉ Tailscale; không khớp thì dừng.
const m = /^100\.(\d+)\.\d+\.\d+$/.exec(ip || '');
if (!m || +m[1] < 64 || +m[1] > 127) { console.error('Tailscale chưa kết nối (tailscale ip -4 không ra địa chỉ 100.x). Mở app Tailscale và đăng nhập.'); process.exit(1); }

const st = JSON.parse(run('supabase', ['status', '-o', 'json']).stdout.replace(/^[^{]*/, ''));
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(st.API_URL)) { console.error('API_URL không phải local, dừng để tránh đụng production.'); process.exit(1); }
const port = new URL(st.API_URL).port || '54321';

const PORT = '5175';
console.log(`\nXEM TRÊN IPHONE (bật Tailscale): http://${ip}:${PORT}/\nTắt: Ctrl+C trong cửa sổ này.\n`);
const vite = spawn('npx', ['vite', '--host', ip, '--port', PORT, '--strictPort'], {
  stdio: 'inherit', shell: process.platform === 'win32',
  env: { ...process.env, VITE_SUPABASE_URL: `http://${ip}:${port}`, VITE_SUPABASE_ANON_KEY: st.ANON_KEY },
});
vite.on('exit', (c) => process.exit(c ?? 0));
