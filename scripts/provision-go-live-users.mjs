// scripts/provision-go-live-users.mjs
// Cấp tài khoản Go-Live theo danh sách CSV bàn giao.
// CÁCH DÙNG:
//   1. Tạo file /opt/data/cache/scratch/go_live_users.csv  (cột: email,ho_ten,vai_tro_hnm)
//   2. DRY_RUN=1 node scripts/provision-go-live-users.mjs   -> chỉ in kế hoạch, KHÔNG ghi
//   3. node scripts/provision-go-live-users.mjs             -> ghi thật lên Production
// Không chứa mật khẩu trong code. Mật khẩu sinh ngẫu nhiên, ghi ra file bàn giao riêng.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.test' });

// MẶC ĐỊNH DRY RUN. Chỉ ghi thật khi đặt REAL_RUN=1 một cách có ý thức.
const DRY_RUN = process.env.REAL_RUN !== '1';

// Chốt cứng môi trường: chỉ cho phép ghi lên Production đã duyệt.
const EXPECTED_REF = 'kbdiptqwriexfdmepofr';
const CSV = process.env.USERS_CSV || '/opt/data/cache/scratch/go_live_users.csv';
const OUT_DIR = '/opt/data/cache/scratch';
const OUT = path.join(OUT_DIR, `go_live_accounts_${new Date().toISOString().slice(0, 10)}.csv`);

// 8 vai trò vận hành tạm thời Mr Sinh duyệt -> ánh xạ vào role hệ thống
const ROLE_MAP = {
  'KẾ TOÁN': 'FINANCE',
  'KE TOAN': 'FINANCE',
  'KẾ TOÁN KHO': 'FINANCE',
  'KE TOAN KHO': 'FINANCE',
  QC: 'QA',
  KHO: 'WAREHOUSE',
  'BẾP CHÍNH': 'CHEF',
  'BEP CHINH': 'CHEF',
  'BẾP BỆNH LÝ': 'CHEF',
  'BEP BENH LY': 'CHEF',
  'TỔNG QUẢN LÝ': 'MANAGER',
  'TONG QUAN LY': 'MANAGER',
  'GIÁM SÁT': 'MANAGER',
  'GIAM SAT': 'MANAGER',
  'TRỢ LÝ CHỦ TỊCH': 'MANAGER',
  'TRO LY CHU TICH': 'MANAGER',
  'TRỢ LÝ': 'MANAGER',
  'TRO LY': 'MANAGER',
  'VẬN HÀNH CHUNG': 'MANAGER',
  'VAN HANH CHUNG': 'MANAGER',
  'VẬN HÀNH': 'MANAGER',
  'VAN HANH': 'MANAGER',
  'THU NGÂN': 'CASHIER',
  'THU NGAN': 'CASHIER',
  'GIAO NHẬN': 'COURIER',
  'GIAO NHAN': 'COURIER',
  'CHỈ XEM': 'VIEWER',
  'CHI XEM': 'VIEWER',
  ADMIN: 'ADMIN',
};

const strip = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').trim().toUpperCase();

function genPassword() {
  const base = crypto.randomBytes(9).toString('base64url').replace(/[^A-Za-z0-9]/g, '');
  return `${base.slice(0, 10)}aA9!`;
}

function readCsv(file) {
  if (!fs.existsSync(file)) {
    console.error(`THIẾU FILE: ${file}. Cần cột: email,ho_ten,vai_tro_hnm`);
    process.exit(1);
  }
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => l.trim());
  const head = lines.shift().split(',').map((h) => strip(h).toLowerCase());
  return lines.map((l) => {
    const cells = l.split(',').map((c) => c.trim());
    const row = {};
    head.forEach((h, i) => (row[h] = cells[i] || ''));
    return row;
  });
}

const rows = readCsv(CSV);
const plan = [];
const errors = [];

for (const [i, r] of rows.entries()) {
  const email = (r.email || '').trim().toLowerCase();
  const name = (r.ho_ten || r['họ tên'] || '').trim();
  const rawRole = r.vai_tro_hnm || r.vai_tro || r['vai trò'] || '';
  const role = ROLE_MAP[strip(rawRole)];
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) errors.push(`Dòng ${i + 2}: email không hợp lệ "${email}"`);
  else if (!role) errors.push(`Dòng ${i + 2}: vai trò không ánh xạ được "${rawRole}"`);
  else plan.push({ email, name, rawRole, role });
}

const dupes = plan.map((p) => p.email).filter((e, i, a) => a.indexOf(e) !== i);
if (dupes.length) errors.push(`Email trùng: ${[...new Set(dupes)].join(', ')}`);

if (errors.length) {
  console.error('KHÔNG CHẠY — sửa các lỗi sau:');
  errors.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}

console.log(`KẾ HOẠCH: ${plan.length} tài khoản${DRY_RUN ? ' (DRY_RUN — không ghi)' : ''}`);
const byRole = {};
plan.forEach((p) => (byRole[p.role] = (byRole[p.role] || 0) + 1));
console.log('Phân bổ role:', JSON.stringify(byRole));

if (DRY_RUN) {
  plan.forEach((p) => console.log(`  ${p.email} | ${p.name} | ${p.rawRole} -> ${p.role}`));
  process.exit(0);
}

// CHỐT CỨNG: không bao giờ ghi nếu URL không đúng Production đã duyệt.
if (!String(process.env.SUPABASE_URL || '').includes(EXPECTED_REF)) {
  console.error(`DỪNG: SUPABASE_URL không chứa "${EXPECTED_REF}". Từ chối ghi để tránh nhầm môi trường.`);
  process.exit(1);
}
console.log(`MÔI TRƯỜNG: Production ${EXPECTED_REF} — GHI THẬT`);

const supa = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const results = [];
for (const p of plan) {
  const password = genPassword();
  const { data, error } = await supa.auth.admin.createUser({
    email: p.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: p.name, role_hnm: p.rawRole },
  });

  if (error) {
    const exists = /already been registered|already exists|duplicate/i.test(error.message);
    console.log(`${exists ? 'BỎ QUA (đã có)' : 'LỖI'}: ${p.email} — ${error.message}`);
    results.push(`${p.email},${p.name},${p.rawRole},${p.role},,${exists ? 'DA_TON_TAI' : 'LOI: ' + error.message.replace(/,/g, ';')}`);
    continue;
  }

  const uid = data.user.id;
  // Ghi role vào user_roles (upsert theo id)
  const { error: rErr } = await supa.from('user_roles').upsert({ id: uid, role: p.role }, { onConflict: 'id' });
  if (rErr) {
    console.log(`CẢNH BÁO role: ${p.email} — ${rErr.message}`);
    results.push(`${p.email},${p.name},${p.rawRole},${p.role},${password},TAO_XONG_LOI_ROLE`);
  } else {
    console.log(`OK: ${p.email} -> ${p.role}`);
    results.push(`${p.email},${p.name},${p.rawRole},${p.role},${password},OK`);
  }
}

fs.writeFileSync(OUT, 'email,ho_ten,vai_tro_hnm,role_he_thong,mat_khoan_tam,trang_thai\n' + results.join('\n') + '\n', 'utf8');
console.log(`\nFILE BÀN GIAO (chứa mật khẩu — chuyển riêng cho từng người, xóa sau khi đổi): ${OUT}`);
