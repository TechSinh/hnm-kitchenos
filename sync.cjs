#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execSync } = require("node:child_process");

const ROOT_DIR = process.cwd();
const DEFAULT_OUT_DIR = path.join(ROOT_DIR, "notebook-sync-out");

const IGNORE_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  ".next",
  ".vercel",
  "coverage",
  "notebook-sync-out",
]);

const INCLUDE_EXTS = new Set([
  ".md",
  ".sql",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".yml",
  ".yaml",
]);

function runCmd(cmd) {
  try {
    return execSync(cmd, {
      cwd: ROOT_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (err) {
    return `[Không lấy được dữ liệu từ lệnh: ${cmd}] (${err.message || "lỗi"})`;
  }
}

function collectFiles(dir, result = []) {
  if (!fs.existsSync(dir)) return result;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, result);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (INCLUDE_EXTS.has(ext)) {
        result.push(path.relative(ROOT_DIR, fullPath).replace(/\\/g, "/"));
      }
    }
  }
  return result;
}

function formatNowVn() {
  const now = new Date();
  const vnTime = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(now);
  return {
    iso: now.toISOString(),
    vn: vnTime,
    dateStamp: now.toISOString().slice(0, 10).replace(/-/g, "_"),
  };
}

function buildNotebookSyncBundle(outDir = DEFAULT_OUT_DIR) {
  fs.mkdirSync(outDir, { recursive: true });

  const timeInfo = formatNowVn();
  const branch = runCmd("git rev-parse --abbrev-ref HEAD");
  const lastCommit = runCmd('git log -1 --pretty=format:"%h | %ad | %s" --date=iso');
  const recentCommits = runCmd('git log -n 10 --pretty=format:"- %h (%ad): %s" --date=short');
  const gitStatus = runCmd("git status --short");
  const files = collectFiles(ROOT_DIR).sort();

  const keyHighlights = [
    "Hệ thống HNM KitchenOS triển khai cho Công ty CP TM Hoàng Nhật Minh tại Bệnh viện Bạch Mai Cơ sở 2 – Ninh Bình.",
    "6 phân hệ nghiệp vụ: Suất ăn Bệnh lý (21 khoa × 6 khung giờ × 38+ mã bệnh lý, BOM 6 bữa, Bếp B1, giao nhận GNBL), POS & Canteen (T1/T2/T4, Outbox ngoại tuyến), Kho FEFO & Thu mua, ATTP/HACCP/ISO 22000/QĐ 1246, Nhân sự/Ca trực/KPI/TL.04, Tài chính/Food Cost/Công nợ.",
    "Bảo mật & RBAC: Edge Functions send-telegram và upload-drive-evidence, RLS đóng quyền anon trên bảng nhạy cảm, chuẩn hóa 9 vai trò RBAC trong src/lib/roles.ts.",
    "Kiểm thử & vận hành: check:migrations, typecheck, lint-critical, build, vitest, playwright và rà soát cấu trúc tệp.",
  ];

  const markdownLines = [
    "# CẬP NHẬT DIỄN BIẾN MỚI NHẤT — NGUỒN NOTEBOOK HNM KITCHENOS",
    "",
    `- **Thời điểm đồng bộ (VN):** ${timeInfo.vn}`,
    `- **Thời điểm ISO:** ${timeInfo.iso}`,
    `- **Nhánh Git hiện tại:** ${branch}`,
    `- **Commit mới nhất:** ${lastCommit}`,
    `- **Tổng số tệp mã nguồn/tài liệu rà soát:** ${files.length}`,
    "",
    "## 1. Tóm tắt diễn biến & cập nhật trọng tâm",
    ...keyHighlights.map((item) => `- ${item}`),
    "",
    "## 2. Lịch sử 10 commit gần nhất",
    recentCommits || "- Không có dữ liệu commit.",
    "",
    "## 3. Trạng thái thay đổi tệp trên Git (`git status --short`)",
    "```text",
    gitStatus || "(Không có thay đổi chưa commit)",
    "```",
    "",
    "## 4. Danh mục tệp dự án hiện hành",
    ...files.map((f) => `- \`${f}\``),
    "",
  ];

  const mdFileName = `HNM_KitchenOS_Sync_${timeInfo.dateStamp}.md`;
  const mdFilePath = path.join(outDir, mdFileName);
  fs.writeFileSync(mdFilePath, markdownLines.join("\n"), "utf8");

  const manifestPath = path.join(outDir, "latest-sync-manifest.json");
  const manifestData = {
    syncedAtVn: timeInfo.vn,
    syncedAtIso: timeInfo.iso,
    bundleFile: mdFileName,
    branch,
    lastCommit,
    totalTrackedFiles: files.length,
    gitStatusLines: gitStatus ? gitStatus.split(/\r?\n/) : [],
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifestData, null, 2), "utf8");

  return { mdFilePath, manifestPath, manifestData };
}

if (require.main === module) {
  const customOut = process.argv[2] ? path.resolve(ROOT_DIR, process.argv[2]) : DEFAULT_OUT_DIR;
  const res = buildNotebookSyncBundle(customOut);
  console.log("[sync.cjs] Đã tạo gói cập nhật Notebook:", res.mdFilePath);
  console.log("[sync.cjs] Đã cập nhật manifest:", res.manifestPath);
  console.log("[sync.cjs] Thời điểm:", res.manifestData.syncedAtVn);
}

module.exports = {
  buildNotebookSyncBundle,
  collectFiles,
  formatNowVn,
};