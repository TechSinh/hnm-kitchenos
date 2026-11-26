import fs from 'node:fs';
const FILE = 'src/App.tsx';
const MARKER = '/* RBAC_HARDENED_v2 */';
let src = fs.readFileSync(FILE, 'utf8');
if (src.includes(MARKER)) { console.log('✅ Đã patch trước đó. Bỏ qua.'); process.exit(0); }
const ROUTE_ROLES = {
  '/meal-distribution': ['ADMIN','MANAGER','CHEF','COURIER'],
  '/pos-mart': ['ADMIN','MANAGER','CASHIER','WAREHOUSE'],
  '/pos-canteen': ['ADMIN','MANAGER','CASHIER'],
  '/pos-beverage-t2': ['ADMIN','MANAGER','CASHIER'],
  '/pos-teabreak-t2': ['ADMIN','MANAGER','CASHIER'],
  '/pos-canteen-t4': ['ADMIN','MANAGER','CASHIER'],
  '/pos-vegan-t4': ['ADMIN','MANAGER','CASHIER'],
  '/pos-doctor-yb': ['ADMIN','MANAGER','CASHIER'],
  '/canteen-shift': ['ADMIN','MANAGER','CASHIER'],
  '/pos-remote': ['ADMIN','MANAGER','CASHIER','WAREHOUSE'],
  '/pos-sync-hub': ['ADMIN','MANAGER','CASHIER','WAREHOUSE'],
  '/products': ['ADMIN','MANAGER'],
  '/documents': ['ADMIN','MANAGER','QA','FINANCE'],
  '/correspondences': ['ADMIN','MANAGER','QA','FINANCE'],
  '/management-reports': ['ADMIN','MANAGER','FINANCE'],
};
const lines = src.split('\n');
const out = [];
const found = new Set();
const RE = /^(\s*)<Route\s+path="([^"]+)"\s+element=\{(.+)\}\s*\/>\s*$/;

for (const line of lines) {
  const m = line.match(RE);
  if (m && ROUTE_ROLES[m[2]]) {
    const [, indent, routePath, element] = m;
    found.add(routePath);
    const roles = ROUTE_ROLES[routePath];
    out.push(`${indent}<Route element={<ProtectedRoute allowedRoles={${JSON.stringify(roles)}} />}>`);
    out.push(`${indent}  <Route path="${routePath}" element={${element}} />`);
    out.push(`${indent}</Route>`);
  } else {
    out.push(line); // <-- Dòng quan trọng đã được đưa vào ELSE
  }
}

const missing = Object.keys(ROUTE_ROLES).filter(p => !found.has(p));
if (missing.length > 0) {
  console.error('❌ Không tìm thấy route:', missing.join(', '));
  console.error('   File App.tsx đã khác mẫu. Dừng để không làm hỏng file.');
  process.exit(1);
}
const backup = `${FILE}.bak-${Date.now()}`;
fs.copyFileSync(FILE, backup);
fs.writeFileSync(FILE, `${MARKER}\n` + out.join('\n'));
console.log(`✅ Đã wrap ${found.size} route`);
console.log(`📦 Backup: ${backup}`);