#!/usr/bin/env bash
# Sao lưu Supabase production bằng pg_dump, mã hóa bằng age.
# Chỉ ĐỌC từ database. Không ghi, không sửa gì trên production.
#
# Biến môi trường bắt buộc:
#   BACKUP_DATABASE_URL  chuỗi kết nối Postgres (dùng Session pooler, cổng 5432)
#   AGE_RECIPIENT        khóa công khai age (bắt đầu bằng "age1...")
# Tùy chọn:
#   OUT_DIR              thư mục ghi file (mặc định: ./backup-out)
set -euo pipefail

: "${BACKUP_DATABASE_URL:?Thiếu BACKUP_DATABASE_URL}"
: "${AGE_RECIPIENT:?Thiếu AGE_RECIPIENT}"
OUT_DIR="${OUT_DIR:-backup-out}"
STAMP="$(TZ=Asia/Ho_Chi_Minh date +%Y%m%d_%H%M)"
mkdir -p "$OUT_DIR"

echo "[1/3] Dump schema public + dữ liệu (định dạng custom)"
pg_dump "$BACKUP_DATABASE_URL" \
  --format=custom --no-owner --no-privileges \
  --schema=public \
  --file="$OUT_DIR/hnm_public_${STAMP}.dump"

echo "[2/3] Dump dữ liệu tài khoản đăng nhập (auth, chỉ dữ liệu)"
pg_dump "$BACKUP_DATABASE_URL" \
  --format=custom --no-owner --no-privileges \
  --schema=auth --data-only \
  --file="$OUT_DIR/hnm_auth_${STAMP}.dump"

echo "[3/3] Mã hóa bằng age rồi xóa bản chưa mã hóa"
for f in "$OUT_DIR"/hnm_*_"${STAMP}".dump; do
  age -r "$AGE_RECIPIENT" -o "${f}.age" "$f"
  rm -f "$f"
done

# Kiểm tra sơ bộ: file mã hóa phải có dung lượng > 0
for f in "$OUT_DIR"/*"${STAMP}".dump.age; do
  [ -s "$f" ] || { echo "LỖI: $f rỗng"; exit 1; }
  echo "OK: $f ($(du -h "$f" | cut -f1))"
done
