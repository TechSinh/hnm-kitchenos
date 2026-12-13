#!/usr/bin/env node
// Hỏi Ollama (máy nhà) về một file dài, trả về tóm tắt ngắn kèm số dòng.
// Dùng: node scripts/ask-ollama.mjs <file> "câu hỏi"
// Kết quả chỉ là gợi ý: luôn kiểm lại các dòng được dẫn trước khi dùng.
import { readFileSync, statSync } from 'node:fs';
import { resolve, relative } from 'node:path';

const MODEL = process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b';
const HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
const CHUNK_LINES = 300;
const MAX_BYTES = 5 * 1024 * 1024;

// Giống các quy tắc deny trong .claude/settings.json: không gửi bí mật hay dữ liệu thật cho model.
const BLOCKED = [
  /^\.env/, /(^|\/)\.env[^/]*$/, /^tests\/\.auth\//, /^HNM_Database_Backup\//,
  /^HNM_Backup_PreGoLive_/, /^HNM_Schema_Backup_/, /^evidence\//, /^_export_clean\//,
  /^node_modules\//, /^dist\//, /^\.aider/, /^full_project_dump\.txt$/, /^repomix-output\./,
];

const [file, ...rest] = process.argv.slice(2);
const question = rest.join(' ').trim();
if (!file || !question) {
  console.error('Dùng: node scripts/ask-ollama.mjs <file> "câu hỏi"');
  process.exit(2);
}

const rel = relative(process.cwd(), resolve(file)).replace(/\\/g, '/');
if (rel.startsWith('..') || BLOCKED.some((re) => re.test(rel))) {
  console.error(`Từ chối: ${rel} nằm ngoài repo hoặc thuộc danh sách cấm đọc.`);
  process.exit(3);
}
if (statSync(file).size > MAX_BYTES) {
  console.error('File lớn hơn 5 MB, hãy cắt nhỏ trước.');
  process.exit(4);
}

const lines = readFileSync(file, 'utf8').split(/\r?\n/);
const chunks = [];
for (let i = 0; i < lines.length; i += CHUNK_LINES) {
  const part = lines.slice(i, i + CHUNK_LINES).map((l, j) => `${i + j + 1}: ${l}`).join('\n');
  chunks.push({ from: i + 1, to: Math.min(i + CHUNK_LINES, lines.length), text: part });
}

async function ask(prompt) {
  const res = await fetch(`${HOST}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, prompt, stream: false, options: { temperature: 0, num_ctx: 16384 } }),
  });
  if (!res.ok) throw new Error(`Ollama trả lỗi ${res.status}: ${await res.text()}`);
  return (await res.json()).response.trim();
}

const RULES = 'You answer questions about a file. Use only the given content. '
  + 'Answer in Vietnamese, at most 15 lines. After each point write its line number as (dòng N). '
  + 'If unsure, add [CHƯA XÁC MINH]. Read the whole excerpt carefully before answering.';
const NONE_RULE = ' If this excerpt has nothing related to the question, reply exactly: KHÔNG CÓ';

try {
  const notes = [];
  for (const c of chunks) {
    const rules = chunks.length > 1 ? RULES + NONE_RULE : RULES;
    const a = await ask(`${rules}\n\nCâu hỏi: ${question}\n\nFile ${rel}, dòng ${c.from}-${c.to}:\n${c.text}`);
    if (!/^KHÔNG CÓ\.?$/i.test(a)) notes.push(`[dòng ${c.from}-${c.to}]\n${a}`);
  }
  let out = notes.length ? notes.join('\n\n') : 'KHÔNG CÓ';
  if (notes.length > 1) {
    out = await ask(`${RULES}\n\nMerge these notes into one answer to: ${question}. Keep the line numbers.\n\n${out}`);
  }
  console.log(`# Ollama ${MODEL} | ${rel} | ${lines.length} dòng | chưa kiểm\n${out}`);
} catch (e) {
  console.error(`Không gọi được Ollama ở ${HOST}: ${e.message}. Ollama có đang bật không?`);
  process.exit(1);
}
