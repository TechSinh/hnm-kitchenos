# relay/ — Cầu nối Hermes ↔ Claude Code

Không cần API, không cần mạng nội bộ. Trao đổi qua git.

## Vòng làm việc

1. **Hermes** tạo ticket:
   `python3 scripts/relay.py new "câu hỏi"`

2. **Mr Sinh** commit + push (hoặc Hermes push hộ).

3. **Claude Code** (máy Mr Sinh) `git pull`, rồi:
   `python3 scripts/relay.py answer RT-0001 "nội dung trả lời"`

4. **Mr Sinh** push → Hermes pull, đọc và phản biện:
   `python3 scripts/relay.py reply RT-0001 "nội dung"`

5. Lặp 3–4 cho tới khi chốt:
   `python3 scripts/relay.py close RT-0001 "kết luận"`

## Xem trạng thái

```
python3 scripts/relay.py status
```

## Trên Windows (máy Mr Sinh)

Dùng `python` thay `python3` nếu `python3` không có:

```powershell
python scripts\relay.py status
python scripts\relay.py answer RT-0001 "noi dung"
```

## Cấu trúc

```
relay/
  OPEN.md              việc đang mở
  DONE.md              log ticket đã đóng
  tickets/RT-0001-*.md một file một vòng
```

Trạng thái nằm trong mục `## STATUS` của từng ticket — không cần DB.
