import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_ROOT = 'C:\\Users\\ANH SINH RAU\\Downloads\\Documents\\Desktop\\hnm-kitchenos';
const rootDir = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_ROOT;
const outputFile = process.argv[3]
  ? path.resolve(process.argv[3])
  : path.join(rootDir, 'full_project_dump.txt');

// Chỉ loại bỏ các thư mục phụ thuộc/hệ thống nặng hoặc chính tệp xuất
const EXCLUDE_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.output',
  '.vite',
  '.cache',
  'coverage'
]);

const EXCLUDE_FILES = new Set([
  path.basename(outputFile),
  '.DS_Store',
  'Thumbs.db'
]);

// Không đưa tệp bí mật hoặc phiên đăng nhập vào bản xuất
const isSensitiveFile = (fullPath, name) =>
  (name.startsWith('.env') && name !== '.env.example') ||
  fullPath.split(path.sep).includes('.auth');

// Phần mở rộng tệp nhị phân phổ biến (vẫn ghi nhận đường dẫn và kích thước, không làm hỏng văn bản)
const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.tiff',
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
  '.zip', '.tar', '.gz', '.7z', '.rar',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
  '.mp3', '.mp4', '.avi', '.mov', '.wav', '.exe', '.dll', '.so', '.dylib', '.bin'
]);

function isProbablyBinary(filePath, buffer) {
  const ext = path.extname(filePath).toLowerCase();
  if (BINARY_EXTENSIONS.has(ext)) {
    return true;
  }
  const sampleSize = Math.min(buffer.length, 8192);
  for (let i = 0; i < sampleSize; i++) {
    if (buffer[i] === 0) {
      return true;
    }
  }
  return false;
}

function collectFiles(currentDir, results = []) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });

  entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1;
    if (!a.isDirectory() && b.isDirectory()) return 1;
    return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
  });

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);

    if (entry.isDirectory()) {
      if (EXCLUDE_DIRS.has(entry.name)) {
        continue;
      }
      collectFiles(fullPath, results);
    } else if (entry.isFile()) {
      if (EXCLUDE_FILES.has(entry.name) || isSensitiveFile(fullPath, entry.name)) {
        continue;
      }
      if (path.resolve(fullPath) === path.resolve(outputFile)) {
        continue;
      }
      results.push(fullPath);
    }
  }

  return results;
}

function main() {
  if (!fs.existsSync(rootDir)) {
    console.error(`Không tìm thấy thư mục: ${rootDir}`);
    process.exit(1);
  }

  const allFiles = collectFiles(rootDir);
  const outStream = fs.createWriteStream(outputFile, { encoding: 'utf8' });

  outStream.write(`ROOT_DIRECTORY: ${rootDir}\n`);
  outStream.write(`EXPORTED_AT: ${new Date().toISOString()}\n`);
  outStream.write(`TOTAL_FILES: ${allFiles.length}\n`);
  outStream.write('================================================================================\n\n');

  outStream.write('FILE LIST:\n');
  for (let i = 0; i < allFiles.length; i++) {
    const relPath = path.relative(rootDir, allFiles[i]).replace(/\\/g, '/');
    outStream.write(`${i + 1}. ${relPath}\n`);
  }
  outStream.write('\n================================================================================\n\n');

  for (let i = 0; i < allFiles.length; i++) {
    const filePath = allFiles[i];
    const relPath = path.relative(rootDir, filePath).replace(/\\/g, '/');
    const stat = fs.statSync(filePath);
    const buffer = fs.readFileSync(filePath);

    outStream.write(`--- FILE [${i + 1}/${allFiles.length}]: ${relPath} (${stat.size} bytes) ---\n`);

    if (isProbablyBinary(filePath, buffer)) {
      outStream.write(`[BINARY / NON-TEXT FILE - ${stat.size} bytes]\n`);
    } else {
      const content = buffer.toString('utf8');
      outStream.write(content);
      if (content.length > 0 && !content.endsWith('\n')) {
        outStream.write('\n');
      }
    }

    outStream.write(`--- END FILE: ${relPath} ---\n\n`);
  }

  outStream.end(() => {
    console.log(`Đã xuất đủ ${allFiles.length} tệp ra: ${outputFile}`);
  });
}

main();