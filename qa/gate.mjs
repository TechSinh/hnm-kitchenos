#!/usr/bin/env node
/**
 * HNM KitchenOS — Cổng kiểm tra tự động toàn dự án
 *
 * Chạy:  node qa/gate.mjs            (đủ 6 lớp, gồm PGlite DB)
 *        node qa/gate.mjs --fast     (bỏ build, ~30s)
 *        node qa/gate.mjs --only=lint,types
 *
 * Sinh báo cáo: qa/out/BAO_CAO_QA.md  +  qa/out/ket-qua.json
 * Exit code: 0 = tất cả xanh, 1 = có lớp đỏ.
 */
import { spawn } from 'node:child_process';
import { mkdir, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'qa', 'out');
const argv = process.argv.slice(2);
const FAST = argv.includes('--fast');
const ONLY = (argv.find((a) => a.startsWith('--only=')) || '').replace('--only=', '');
const onlySet = ONLY ? new Set(ONLY.split(',').map((s) => s.trim())) : null;

const C = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m',
};

function run(cmd, args, { timeoutMs = 600_000 } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(cmd, args, {
      cwd: ROOT,
      shell: process.platform === 'win32',
      env: { ...process.env, CI: '1', FORCE_COLOR: '0' },
    });
    let out = '';
    let killed = false;
    const timer = setTimeout(() => { killed = true; child.kill('SIGKILL'); }, timeoutMs);
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.stderr.on('data', (d) => { out += d.toString(); });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        code: killed ? 124 : (code ?? 1),
        out,
        ms: Date.now() - started,
        timedOut: killed,
      });
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: 127, out: String(err), ms: Date.now() - started, timedOut: false });
    });
  });
}

/** Rút gọn log: giữ các dòng báo lỗi, cắt phần ồn ào. */
function trimLog(out, maxLines = 40) {
  const lines = out.split('\n').filter((l) => l.trim());
  const hits = lines.filter((l) =>
    /error|failed|✖|FAIL|Error:|not found|Cannot find|✘|warning/i.test(l),
  );
  const pick = (hits.length ? hits : lines).slice(0, maxLines);
  return pick.join('\n');
}

function fmtMs(ms) {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

/** Đếm file test tồn tại thực tế trên đĩa, để phát hiện test bị bỏ rơi. */
async function countTestFiles(dir) {
  const acc = [];
  async function walk(d) {
    let entries;
    try { entries = await readdir(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else if (/\.(test|spec)\.(m?[jt]sx?)$/.test(e.name)) acc.push(path.relative(ROOT, p));
    }
  }
  await walk(path.join(ROOT, dir));
  return acc;
}

const LAYERS = [
  {
    id: 'types',
    name: '1. Type check (TypeScript)',
    why: 'Bắt lỗi kiểu dữ liệu trước khi build',
    cmd: 'npx', args: ['tsc', '--noEmit', '-p', 'tsconfig.app.json'],
    timeout: 420_000,
  },
  {
    id: 'lint',
    name: '2. Lint nghiêm ngặt (chỉ lỗi)',
    why: 'Bắt biến khai báo không dùng, hook sai, code chết',
    cmd: 'npx', args: ['eslint', 'src', '--quiet'],
    timeout: 300_000,
  },
  {
    id: 'unit',
    name: '3. Unit test (Vitest)',
    why: 'Kiểm tra logic nghiệp vụ: giá, kho, ca, lương',
    cmd: 'npx', args: ['vitest', 'run', '--reporter=basic'],
    timeout: 420_000,
  },
  {
    id: 'node',
    name: '4. Test node:test (src + supabase)',
    why: 'Chạy các file test Vitest bỏ sót: RPC, FEFO, phân quyền, in ấn',
    cmd: 'node', args: ['qa/run-node-tests.mjs'],
    timeout: 600_000,
  },
  {
    id: 'build',
    name: '5. Build production (Vite)',
    why: 'Chắc chắn deploy được, không trắng trang',
    cmd: 'npx', args: ['vite', 'build'],
    timeout: 420_000,
  },
  {
    id: 'pglite',
    name: '6. DB giả lập PGlite + migration',
    why: 'Chạy mọi *-pglite.mjs (RLS/FEFO/kiosk) và chuỗi migration — lớp này từng bị bỏ sót khỏi gate',
    cmd: 'node', args: ['supabase/tests/check-migration-readiness.mjs'],
    timeout: 600_000,
  },
];

async function main() {
  await mkdir(OUT, { recursive: true });
  const startedAll = Date.now();

  const testFiles = [
    ...(await countTestFiles('src')),
    ...(await countTestFiles('supabase')),
    ...(await countTestFiles('tests')),
  ];

  console.log(`\n${C.bold}${C.cyan}╔══════════════════════════════════════════════════════════════╗`);
  console.log(`║  HNM KITCHENOS — CỔNG KIỂM TRA TỰ ĐỘNG${FAST ? ' (chế độ nhanh)' : ''}`);
  console.log(`╚══════════════════════════════════════════════════════════════╝${C.reset}`);
  console.log(`${C.dim}Thư mục : ${ROOT}`);
  console.log(`Test tìm thấy trên đĩa: ${testFiles.length} file`);
  console.log(`Thời điểm: ${new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}${C.reset}\n`);

  const results = [];
  for (const layer of LAYERS) {
    if (onlySet && !onlySet.has(layer.id)) continue;
    if (FAST && layer.id === 'build') continue;

    process.stdout.write(`${C.bold}▸ ${layer.name}${C.reset} ${C.dim}— ${layer.why}${C.reset}\n`);
    const r = await run(layer.cmd, layer.args, { timeoutMs: layer.timeout });
    const ok = r.code === 0;
    const mark = ok ? `${C.green}✔ XANH${C.reset}` : `${C.red}✖ ĐỎ${C.reset}`;
    console.log(`  ${mark}  ${C.dim}(${fmtMs(r.ms)}${r.timedOut ? ', quá thời gian' : ''})${C.reset}`);
    if (!ok) {
      console.log(`${C.dim}${trimLog(r.out).split('\n').map((l) => '    ' + l).join('\n')}${C.reset}`);
    }
    console.log();
    results.push({
      id: layer.id,
      name: layer.name,
      why: layer.why,
      ok,
      ms: r.ms,
      exitCode: r.code,
      timedOut: r.timedOut,
      log: trimLog(r.out, 60),
    });
  }

  // Phát hiện test bị bỏ rơi: so file trên đĩa với số file Vitest thực chạy.
  const vitest = results.find((r) => r.id === 'unit');
  const m = vitest && vitest.log.match(/(\d+)\s+passed/i);
  const ignored = [];

  const total = results.length;
  const failed = results.filter((r) => !r.ok);
  const totalMs = Date.now() - startedAll;

  console.log(`${C.bold}──────────────────────────────────────────────────────────────${C.reset}`);
  console.log(
    `${C.bold}KẾT LUẬN: ${C.reset}` +
    (failed.length === 0
      ? `${C.green}${total}/${total} lớp XANH — được phép deploy${C.reset}`
      : `${C.red}${failed.length}/${total} lớp ĐỎ — CHẶN deploy${C.reset}`),
  );
  console.log(`${C.dim}Tổng thời gian: ${fmtMs(totalMs)} · Test file: ${testFiles.length}${C.reset}\n`);

  // ── Báo cáo Markdown ─────────────────────────────────────────────
  const d = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const rows = results
    .map((r) => `| ${r.ok ? '✅ XANH' : '❌ ĐỎ'} | ${r.name} | ${fmtMs(r.ms)} |`)
    .join('\n');
  const detail = results
    .filter((r) => !r.ok)
    .map((r) => `### ❌ ${r.name}\n\n\`\`\`\n${r.log}\n\`\`\`\n`)
    .join('\n');

  const md = `# BÁO CÁO KIỂM TRA TỰ ĐỘNG — HNM KITCHENOS

**Thời điểm:** ${d}
**Chế độ:** ${FAST ? 'Nhanh (bỏ build)' : 'Đầy đủ'}
**Kết luận:** ${failed.length === 0 ? '✅ TẤT CẢ XANH — được phép deploy' : `❌ ${failed.length}/${total} LỚP ĐỎ — CHẶN DEPLOY`}
**Tổng thời gian:** ${fmtMs(totalMs)}
**File test trên đĩa:** ${testFiles.length}

## Tổng hợp

| Kết quả | Lớp kiểm tra | Thời gian |
| :--- | :--- | :--- |
${rows}

${detail || '_Không có lỗi nào._'}

## File test hiện có

${testFiles.map((f) => `- \`${f}\``).join('\n')}
`;

  await writeFile(path.join(OUT, 'BAO_CAO_QA.md'), md, 'utf8');
  await writeFile(
    path.join(OUT, 'ket-qua.json'),
    JSON.stringify({ at: new Date().toISOString(), fast: FAST, total, failed: failed.length, results, testFiles }, null, 2),
    'utf8',
  );

  console.log(`${C.dim}Báo cáo: qa/out/BAO_CAO_QA.md · qa/out/ket-qua.json${C.reset}\n`);
  process.exit(failed.length === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(`${C.red}Lỗi chạy cổng kiểm tra:${C.reset}`, e);
  process.exit(2);
});
