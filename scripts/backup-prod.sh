#!/usr/bin/env bash
# Sao lưu Supabase production bằng pg_dump rồi nén ZIP mã hóa AES-256. Chỉ ĐỌC từ database.
# Dùng trên GitHub Actions (workflow backup.yml). Máy nhà dùng scripts/backup-prod.ps1.
#
# Biến môi trường bắt buộc:
#   BACKUP_DATABASE_URL  chuỗi kết nối Postgres (Session pooler, cổng 5432)
#   BACKUP_ZIP_PASSWORD  mật khẩu nén zip (anh tự đặt, giữ ngoài GitHub để giải nén)
# Tùy chọn: OUT_DIR (mặc định ./backup-out)
set -euo pipefail

: "${BACKUP_DATABASE_URL:?Thiếu BACKUP_DATABASE_URL}"
: "${BACKUP_ZIP_PASSWORD:?Thiếu BACKUP_ZIP_PASSWORD}"
if [ "${#BACKUP_ZIP_PASSWORD}" -lt 12 ]; then
  echo "LỖI: BACKUP_ZIP_PASSWORD phải dài ít nhất 12 ký tự"; exit 1
fi
OUT_DIR="${OUT_DIR:-backup-out}"
STAMP="$(TZ=Asia/Ho_Chi_Minh date +%Y%m%d_%H%M)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$OUT_DIR"

echo "[1/3] Dump schema public: cấu trúc, hàm, policy, dữ liệu"
pg_dump "$BACKUP_DATABASE_URL" --format=custom --no-owner --no-privileges \
  --schema=public --file="$WORK/hnm_public_${STAMP}.dump"

echo "[2/3] Dump dữ liệu tài khoản đăng nhập (auth, chỉ dữ liệu)"
pg_dump "$BACKUP_DATABASE_URL" --format=custom --no-owner --no-privileges \
  --schema=auth --data-only --file="$WORK/hnm_auth_${STAMP}.dump"

echo "[3/3] Nén ZIP mã hóa AES-256 (mở được bằng 7-Zip trên Windows)"
7z a -tzip -mem=AES256 -p"$BACKUP_ZIP_PASSWORD" "$OUT_DIR/hnm-backup-${STAMP}.zip" "$WORK"/hnm_*.dump >/dev/null

# Kiểm tra: mở lại bằng mật khẩu và kiểm toàn vẹn
7z t -p"$BACKUP_ZIP_PASSWORD" "$OUT_DIR/hnm-backup-${STAMP}.zip" >/dev/null
# Không có mật khẩu thì không đọc được danh sách nội dung nào có dữ liệu; xác nhận zip có mã hóa
if 7z l -slt -p"$BACKUP_ZIP_PASSWORD" "$OUT_DIR/hnm-backup-${STAMP}.zip" | grep -q "Encrypted = -"; then
  echo "LỖI: zip không được mã hóa"; exit 1
fi
echo "OK: $OUT_DIR/hnm-backup-${STAMP}.zip ($(du -h "$OUT_DIR/hnm-backup-${STAMP}.zip" | cut -f1)), đã mã hóa và kiểm toàn vẹn"
