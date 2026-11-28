import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, extname, basename } from 'node:path';

const ROOT = 'src';
const STUB_TARGETS = [
  'src/features/qa/foodSafetyIncidentMockStore.mjs',
  'src/features/qa/foodSafetyMockStore.mjs',
  'src/features/qa/sopAssessmentMockStore.mjs',
  'src/features/supplier-management/supplierMockStore.mjs',
];

const normalize = p => p.replace(/\\/g, '/');
const targetSet = new Set(STUB_TARGETS.map(normalize));
const registry = new Map(
  STUB_TARGETS.map(full => [basename(full), { full: normalize(full), symbols: new Set() }])
);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...await walk(full));
    } else if (['.js', '.jsx', '.mjs'].includes(extname(entry.name))) {
      out.push(normalize(full));
    }
  }
  return out;
}

const files = await walk(ROOT);
console.log(`SCAN ${files.length} file(s) under ${ROOT}/`);

// [^}]* KHÔNG BAO GIỜ vượt qua dấu } → không thể nuốt nhiều import.
const NAMED_IMPORT = /import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]\s*;?/g;
const SYMBOL_OK = /^[A-Za-z_$][\w$]*$/;

for (const file of files) {
  if (targetSet.has(file)) continue;
  const text = await readFile(file, 'utf8');
  NAMED_IMPORT.lastIndex = 0;
  let m;
  while ((m = NAMED_IMPORT.exec(text)) !== null) {
    const spec = m[2];
    const target = registry.get(basename(spec));
    if (!target) continue;
    for (const raw of m[1].split(',')) {
      const original = raw.trim().split(/\s+as\s+/)[0].trim();
      if (!original) continue;
      if (!SYMBOL_OK.test(original)) {
        console.warn(`SKIP invalid symbol in ${file}: "${original.slice(0, 60)}"`);
        continue;
      }
      target.symbols.add(original);
    }
  }
}

for (const [, { full, symbols }] of registry) {
  const names = Array.from(symbols).sort();
  const lines = [
    '// AUTO-GENERATED STUB. Mock disabled by isMockDataEnabled = false;',
    '// No real data here. Regenerate with: node scripts/mock-stub-scan.mjs',
    '',
  ];
  if (names.length === 0) {
    lines.push('// No imports reference this file. Safe to delete.');
    lines.push('export {};');
  } else {
    for (const name of names) {
      if (/^mock[A-Z]/.test(name) || /Mock$/.test(name)) {
        lines.push(`export const ${name} = [];`);
      } else if (/^(get|list|fetch|load|find|query|search|read)/i.test(name)) {
        lines.push(`export const ${name} = async () => [];`);
      } else if (/^(save|record|create|add|insert|update|approve|archive|submit|delete|remove|set|toggle|post|patch|put)/i.test(name)) {
        lines.push(`export const ${name} = async () => ({ ok: true });`);
      } else {
        lines.push(`export const ${name} = async () => [];`);
      }
    }
  }
  lines.push('');
  await writeFile(full, lines.join('\n'), 'utf8');
  console.log(`STUB ${full} -> ${names.length} symbol(s): ${names.join(', ') || '(none)'}`);
}

console.log('DONE. Now run: npm run build');