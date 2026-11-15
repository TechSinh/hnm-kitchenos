import fs from 'fs';

const reportPath = 'playwright-report/result.json';
if (!fs.existsSync(reportPath)) {
  console.error('Chưa có playwright-report/result.json. Chạy test trước.');
  process.exit(1);
}

const json = JSON.parse(fs.readFileSync(reportPath, 'utf8'));

const walk = (suite, out = []) => {
  for (const s of suite.suites || []) walk(s, out);
  for (const sp of suite.specs || []) {
    for (const t of sp.tests || []) {
      const results = t.results || [];
      const last = results[results.length - 1] || {};
      const idMatch = sp.title.match(/^([A-Z0-9]+-\d+)/);
      out.push({
        id: idMatch ? idMatch[1] : sp.title.slice(0, 10),
        title: sp.title,
        status:
          last.status === 'passed' ? 'PASS'
          : last.status === 'skipped' ? 'SKIP'
          : 'FAIL',
        duration_ms: last.duration ?? 0,
        error: (last.error?.message || '').split('\n')[0],
      });
    }
  }
  return out;
};

const rows = walk(json);
const total = rows.length;
const pass = rows.filter((r) => r.status === 'PASS').length;
const fail = rows.filter((r) => r.status === 'FAIL').length;

const lines = [];
lines.push('# HNM-KITCHENOS — FULL UI REGRESSION UAT');
lines.push('');
lines.push(`Thời điểm: ${new Date().toISOString()}`);
lines.push(`Tổng: ${total} | PASS: ${pass} | FAIL: ${fail}`);
lines.push('');
lines.push('| ID | Test | Kết quả | Thời gian (ms) | Lỗi |');
lines.push('|---|---|---|---|---|');
for (const r of rows) {
  lines.push(`| ${r.id} | ${r.title} | ${r.status} | ${r.duration_ms} | ${r.error || ''} |`);
}
lines.push('');
lines.push(`KẾT LUẬN: ${fail === 0 ? 'GO-LIVE READY' : 'KHÔNG ĐẠT — ' + fail + ' FAIL'}`);

if (!fs.existsSync('evidence')) fs.mkdirSync('evidence', { recursive: true });
fs.writeFileSync('evidence/UAT_SUMMARY.md', lines.join('\n'), 'utf8');
console.log(`Đã ghi evidence/UAT_SUMMARY.md | PASS ${pass}/${total} | FAIL ${fail}`);
process.exit(fail > 0 ? 1 : 0);