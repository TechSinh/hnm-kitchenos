#!/usr/bin/env bash
# Sao lưu Supabase production bằng pg_dump. Chỉ ĐỌC từ database.
# Biến môi trường bắt buộc: BACKUP_DATABASE_URL (chuỗi Session pooler, cổng 5432)
# Tùy chọn: OUT_DIR (mặc định ./backup-out)
set -euo pipefail

: "${BACKUP_DATABASE_URL:?Thiếu BACKUP_DATABASE_URL}"
OUT_DIR="${OUT_DIR:-backup-out}"
STAMP="$(TZ=Asia/Ho_Chi_Minh date +%Y%m%d_%H%M)"
mkdir -p "$OUT_DIR"

echo "[1/2] Dump schema public: cấu trúc, hàm, policy, dữ liệu"
pg_dump "$BACKUP_DATABASE_URL" \
  --format=custom --no-owner --no-privileges \
  --schema=public \
  --file="$OUT_DIR/hnm_public_${STAMP}.dump"

echo "[2/2] Dump dữ liệu tài khoản đăng nhập (auth, chỉ dữ liệu)"
pg_dump "$BACKUP_DATABASE_URL" \
  --format=custom --no-owner --no-privileges \
  --schema=auth --data-only \
  --file="$OUT_DIR/hnm_auth_${STAMP}.dump"

for f in "$OUT_DIR"/hnm_*_"${STAMP}".dump; do
  [ -s "$f" ] || { echo "LỖI: $f rỗng"; exit 1; }
  echo "OK: $f ($(du -h "$f" | cut -f1))"
done
