const fs = require('fs');
const path = require('path');
const os = require('os');

// 1. Danh sách đường dẫn Google Drive phổ biến trên các máy tính (Ổ G, D, C, H...)
const CANDIDATE_PATHS = [
  'G:/My Drive/ERP_Notebook_Sources/ERP_Code_Latest.md',
  'D:/My Drive/ERP_Notebook_Sources/ERP_Code_Latest.md',
  'C:/My Drive/ERP_Notebook_Sources/ERP_Code_Latest.md',
  'H:/My Drive/ERP_Notebook_Sources/ERP_Code_Latest.md',
  path.join(os.homedir(), 'Google Drive/My Drive/ERP_Notebook_Sources/ERP_Code_Latest.md')
];

// Hàm tự động phát hiện ổ đĩa Drive đang tồn tại trên máy
function getValidDrivePath() {
  for (const candidate of CANDIDATE_PATHS) {
    const parentDir = path.dirname(candidate);
    const rootDrive = path.parse(parentDir).root;
    if (fs.existsSync(parentDir) || (rootDrive && fs.existsSync(rootDrive))) {
      if (!fs.existsSync(parentDir)) {
        try {
          fs.mkdirSync(parentDir, { recursive: true });
        } catch (e) {}
      }
      if (fs.existsSync(parentDir)) return candidate;
    }
  }
  return CANDIDATE_PATHS[0];
}

const DRIVE_FILE_PATH = getValidDrivePath();

// 2. Thư mục và định dạng mã nguồn cần gom
const TARGET_FOLDERS = ['src', 'app', 'components', 'prisma', 'lib', 'types', 'services'];
const ALLOWED_EXTS = ['.tsx', '.jsx', '.ts', '.js', '.prisma', '.sql', '.json'];
const IGNORE_PATHS = ['node_modules', '.next', 'dist', 'build', '.git', 'package-lock.json', 'yarn.lock'];

function collectFiles(dirPath, fileList = []) {
  if (!fs.existsSync(dirPath)) return fileList;
  const files = fs.readdirSync(dirPath);
  files.forEach(file => {
    const fullPath = path.join(dirPath, file);
    if (IGNORE_PATHS.some(ignore => fullPath.includes(ignore))) return;
    if (fs.statSync(fullPath).isDirectory()) {
      collectFiles(fullPath, fileList);
    } else {
      const ext = path.extname(file).toLowerCase();
      if (ALLOWED_EXTS.includes(ext)) {
        fileList.push(fullPath);
      }
    }
  });
  return fileList;
}

function syncCode() {
  console.log(`📌 Máy tính này đang sử dụng đường dẫn: ${DRIVE_FILE_PATH}`);
  console.log('⚡ Đang đóng gói mã nguồn dự án ERP...');
  const rootDir = process.cwd();
  let allFiles = [];

  TARGET_FOLDERS.forEach(folder => {
    collectFiles(path.join(rootDir, folder), allFiles);
  });

  ['package.json', 'prisma/schema.prisma'].forEach(file => {
    const p = path.join(rootDir, file);
    if (fs.existsSync(p) && !allFiles.includes(p)) allFiles.push(p);
  });

  let markdownContent = `# TỔNG HỢP MÃ NGUỒN DỰ ÁN ERP\n`;
  markdownContent += `> *Thời gian cập nhật: ${new Date().toLocaleString('vi-VN')}*\n\n`;

  allFiles.forEach(filePath => {
    const relativePath = path.relative(rootDir, filePath).replace(/\\/g, '/');
    const ext = path.extname(filePath).replace('.', '') || 'text';
    const content = fs.readFileSync(filePath, 'utf8');
    markdownContent += `### File: \`${relativePath}\`\n\`\`\`${ext}\n${content}\n\`\`\`\n\n`;
  });

  const targetDir = path.dirname(DRIVE_FILE_PATH);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  fs.writeFileSync(DRIVE_FILE_PATH, markdownContent, 'utf8');
  console.log('✅ Đã đồng bộ thành công sang Google Drive!');
}

try {
  syncCode();
} catch (err) {
  console.error('❌ Lỗi đồng bộ:', err.message);
}
