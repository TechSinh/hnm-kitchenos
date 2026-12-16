// Lập danh sách bảng để anh Sinh duyệt khi xoá dữ liệu thử. CHỈ ĐỌC: đọc data.sql của bản backup, không kết nối database nào.
// Chạy: node scripts/purge-test-data-plan.mjs [thư-mục-backup]   → in bảng Markdown (A: xoá, B: chờ anh quyết, C: chưa phân loại có dữ liệu).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'C:/HNM_Backups';
const dir = process.argv[2] || join(ROOT, readdirSync(ROOT).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && existsSync(join(ROOT, d, 'data.sql'))).sort().pop());
const sql = readFileSync(join(dir, 'data.sql'), 'utf8').split('\n');
const rows = new Map(); let cur = null;
for (const l of sql) {
  const m = l.match(/^COPY ((?:"?\w+"?)\.(?:"?\w+"?)) \(/);
  if (m) { cur = m[1].replace(/"/g, ''); rows.set(cur, 0); continue; }
  if (cur && l === '\\.') { cur = null; continue; }
  if (cur) rows.set(cur, rows.get(cur) + 1);
}
// Nhóm A = đúng danh sách TRUNCATE trong supabase/admin/manual-purge/20261216090000_purge_test_data_group_a.sql
const purge = readFileSync(new URL('../supabase/admin/manual-purge/20261216090000_purge_test_data_group_a.sql', import.meta.url), 'utf8');
const A = new Set([...purge.matchAll(/^\s+public\.(\w+)[,;]/gm)].map((m) => 'public.' + m[1]));
// Nhóm B = các bảng script cũ 20261130000009 từng xoá nhưng em KHÔNG xoá mặc định (ATTP, audit, kế toán kỳ, nhân sự, tài liệu, báo cáo)
const old = readFileSync(new URL('../supabase/admin/manual-purge/20261130000009_purge_operational_data_keep_accounts.sql', import.meta.url), 'utf8');
const B = new Set([...old.matchAll(/^\s+'(\w+)',?$/gm)].map((m) => 'public.' + m[1]).filter((t) => !A.has(t)));
// Giữ cứng: tài khoản, danh mục nền (theo phần đầu script cũ) + schema do Supabase quản lý
const KEEP = new Set(`hnm_kitchen_staff_accounts employees hnm_employees employee_skills employment_contracts hnm_ingredients dishes hnm_dishes dish_bom_items dish_bom_versions hnm_dish_bom hnm_dish_boms hnm_bom_versions hnm_diet_catalog hnm_diet_bom_items hnm_diets hnm_menus hnm_menu_items hnm_daily_menus hnm_menu_forecast departments hnm_departments branches hnm_mobile_stations hnm_kpi_definitions hnm_contracts contracts hnm_contract_addenda confidential_supplier_contracts hnm_ingredient_mappings hnm_ingredient_prices document_folders document_sequences hnm_document_sequences`.split(/\s+/).map((t) => 'public.' + t));
const managed = (t) => /^(auth|storage|vault|realtime|extensions|supabase_\w+|_\w+)\./.test(t);
const fmt = (list) => list.map((t) => `| \`${t}\` | ${rows.get(t) ?? 0} |`).join('\n');
const present = [...rows.keys()].filter((t) => !managed(t));
const group = (set) => [...set].filter((t) => rows.has(t)).sort();
const C = present.filter((t) => !A.has(t) && !B.has(t) && !KEEP.has(t) && rows.get(t) > 0).sort();
console.log(`# Danh sách bảng để duyệt xoá dữ liệu thử\n\nNguồn: ${dir}\\data.sql (số dòng trong bản backup, không phải số liệu production hôm nay).\n`);
console.log(`## A. Xoá (nhóm mặc định, trong script 20261216090000) — ${group(A).length} bảng, ${group(A).reduce((s, t) => s + rows.get(t), 0)} dòng\n| Bảng | Dòng |\n|---|---|\n${fmt(group(A))}\n`);
console.log(`## B. Script cũ từng xoá, em KHÔNG xoá mặc định — anh quyết từng bảng (ATTP/audit trái chính sách lưu 12 tháng)\n| Bảng | Dòng |\n|---|---|\n${fmt(group(B))}\n`);
console.log(`## C. Có dữ liệu nhưng chưa phân loại (không nằm trong A, B, danh mục giữ) — anh quyết\n| Bảng | Dòng |\n|---|---|\n${fmt(C)}\n`);
console.log(`## Giữ cứng (tài khoản + danh mục nền): ${[...KEEP].filter((t) => rows.has(t)).length} bảng. Schema auth/storage không đụng.`);
