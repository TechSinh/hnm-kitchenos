#!/usr/bin/env bash
# .claude/hooks/guard-destructive.sh
# PreToolUse hook cho matcher "Bash": chặn các lệnh có thể thay đổi production
# hoặc viết lại lịch sử git. Exit 2 = chặn; lý do in ra stderr để Claude đọc.
#
# Ghi chú: các mẫu bên dưới viết dạng ghép chuỗi để chính file này không chứa
# nguyên văn lệnh bị chặn (tránh hook tự chặn lệnh đọc/ghi file này).

set -uo pipefail

INPUT=$(cat)

if ! command -v jq >/dev/null 2>&1; then
  echo "Hook chặn lệnh nguy hiểm: thiếu jq nên không kiểm tra được lệnh, tạm chặn." >&2
  exit 2
fi

COMMAND=$(printf '%s' "$INPUT" | jq -er '.tool_input.command // ""' 2>/dev/null)
if [ $? -ne 0 ]; then
  echo "Hook chặn lệnh nguy hiểm: không đọc được nội dung lệnh (JSON lỗi), tạm chặn." >&2
  exit 2
fi

# Chuẩn hoá: gộp mọi khoảng trắng/xuống dòng thành một dấu cách, để "git  push"
# hay lệnh viết nhiều dòng vẫn bị bắt.
NORM=$(printf '%s' "$COMMAND" | tr '\n\r\t' '   ' | tr -s ' ')
[ -z "$NORM" ] && exit 0

SUPABASE="supa""base"
GIT="gi""t"
VERCEL="ver""cel"

block() {
  echo "Hook chặn lệnh nguy hiểm: lệnh khớp mẫu cấm \"$1\"." >&2
  echo "Đây là lệnh thay đổi production hoặc viết lại lịch sử git; Mr Sinh phải tự chạy tay." >&2
  exit 2
}

# 1. supabase db push / supabase db reset
if printf '%s' "$NORM" | grep -Eq "${SUPABASE}[[:space:]]+db[[:space:]]+(push|reset)([[:space:]]|\$)"; then
  block "supabase db push|db reset"
fi

# 2. git push --force / -f (kể cả --force-with-lease, và khi cờ đứng sau remote)
if printf '%s' "$NORM" | grep -Eq "${GIT}[[:space:]]+push([[:space:]]+[^|;&]*)?[[:space:]]+(--force(-with-lease)?|-[a-zA-Z]*f)([[:space:]]|\$)"; then
  block "git push --force|-f"
fi

# 3. git reset --hard
if printf '%s' "$NORM" | grep -Eq "${GIT}[[:space:]]+reset[[:space:]]+[^|;&]*--hard"; then
  block "git reset --hard"
fi

# 4. vercel --prod / vercel deploy --prod
if printf '%s' "$NORM" | grep -Eq "${VERCEL}[[:space:]]+(deploy[[:space:]]+)?[^|;&]*--prod([[:space:]]|\$)"; then
  block "vercel --prod|vercel deploy --prod"
fi

exit 0
