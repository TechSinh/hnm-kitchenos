#!/usr/bin/env python3
"""
relay.py — Cầu nối file giữa Hermes (container) và Claude Code (máy Mr Sinh).

Không cần API, không cần mạng nội bộ. Chỉ cần git.

Cấu trúc:
  relay/
    OPEN.md            -> việc đang mở, hai bên cùng đọc
    tickets/<id>.md    -> từng vòng hỏi-đáp, một file một ticket
    DONE.md            -> log các ticket đã đóng

Trạng thái nằm ngay trong ticket (mục ## STATUS), không cần DB.

Lệnh:
  new "<câu hỏi>"                 tạo ticket mới, in id
  answer <id> "<câu trả lời>"     ghi câu trả lời của Claude Code
  reply  <id> "<phản biện>"       ghi phản biện của Hermes
  close  <id> "<kết luận>"        đóng ticket
  show   <id>                     in toàn bộ ticket
  status                          bảng trạng thái mọi ticket + việc cần làm
"""

from __future__ import annotations

import argparse
import datetime as dt
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RELAY = ROOT / "relay"
TICKETS = RELAY / "tickets"
OPEN = RELAY / "OPEN.md"
DONE = RELAY / "DONE.md"

ACTOR_HERMES = "Hermes"
ACTOR_CLAUDE = "Claude Code"

PHASE_OPEN = "CHỜ CLAUDE"
PHASE_ANSWERED = "CHỜ HERMES"
PHASE_REPLIED = "CHỜ CLAUDE (vòng 2)"
PHASE_CLOSED = "ĐÓNG"


def now() -> str:
    """Giờ Việt Nam, không phụ thuộc cấu hình máy."""
    return (dt.datetime.now(dt.timezone.utc) + dt.timedelta(hours=7)).strftime(
        "%Y-%m-%d %H:%M"
    )


def slug(text: str, limit: int = 40) -> str:
    """Bỏ dấu tiếng Việt + ký tự lạ: tên file phải an toàn trên Windows/git."""
    import unicodedata

    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^\w\s-]", "", text, flags=re.ASCII).strip().lower()
    text = re.sub(r"[\s_-]+", "-", text)
    return text[:limit].strip("-") or "ticket"


def next_id() -> str:
    """RT-0001, RT-0002 ... tăng dần theo số ticket đã có."""
    TICKETS.mkdir(parents=True, exist_ok=True)
    nums = [
        int(m.group(1))
        for p in TICKETS.glob("RT-*.md")
        if (m := re.match(r"RT-(\d{4})-", p.name))
    ]
    return f"RT-{max(nums, default=0) + 1:04d}"


def ticket_path(tid: str) -> Path:
    hits = sorted(TICKETS.glob(f"{tid}-*.md"))
    if not hits:
        sys.exit(f"Không tìm thấy ticket {tid} trong {TICKETS}")
    return hits[0]


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8")


def set_phase(p: Path, phase: str) -> None:
    text = read(p)
    text = re.sub(r"(## STATUS\n).*?(\n\n)", rf"\g<1>`{phase}`\2", text, count=1, flags=re.S)
    text = re.sub(r"(## CẬP NHẬT CUỐI\n).*?(\n)", rf"\g<1>{now()}\2", text, count=1, flags=re.S)
    p.write_text(text, encoding="utf-8")


def append_block(p: Path, actor: str, body: str) -> None:
    with p.open("a", encoding="utf-8") as f:
        f.write(f"\n---\n\n### {actor} — {now()}\n\n{body.strip()}\n")


def cmd_new(args) -> None:
    TICKETS.mkdir(parents=True, exist_ok=True)
    tid = next_id()
    p = TICKETS / f"{tid}-{slug(args.text)}.md"
    p.write_text(
        f"""# {tid} — {args.text.splitlines()[0][:80]}

## STATUS
`{PHASE_OPEN}`

## CẬP NHẬT CUỐI
{now()}

## VIỆC CẦN LÀM
{args.text.strip()}

---
""",
        encoding="utf-8",
    )
    OPEN.write_text(
        f"# VIỆC ĐANG MỞ\n\nTicket: `{tid}`\nFile: `{p.relative_to(ROOT)}`\n"
        f"Tạo lúc: {now()}\n\nMở file trên để đọc đề bài.\n",
        encoding="utf-8",
    )
    print(tid)
    print(f"file: {p.relative_to(ROOT)}")


def cmd_answer(args) -> None:
    p = ticket_path(args.id)
    append_block(p, ACTOR_CLAUDE, args.text)
    set_phase(p, PHASE_ANSWERED)
    print(f"Đã ghi trả lời vào {p.name} — trạng thái: {PHASE_ANSWERED}")


def cmd_reply(args) -> None:
    p = ticket_path(args.id)
    append_block(p, ACTOR_HERMES, args.text)
    set_phase(p, PHASE_REPLIED)
    print(f"Đã ghi phản biện vào {p.name} — trạng thái: {PHASE_REPLIED}")


def cmd_close(args) -> None:
    p = ticket_path(args.id)
    append_block(p, "KẾT LUẬN", args.text)
    set_phase(p, PHASE_CLOSED)
    with (RELAY / "DONE.md").open("a", encoding="utf-8") as f:
        f.write(f"- {args.id} — {now()} — {args.text.splitlines()[0][:100]}\n")
    if OPEN.exists():
        OPEN.unlink()
    print(f"Đã đóng {args.id}")


def cmd_show(args) -> None:
    print(read(ticket_path(args.id)))


def cmd_status(_args) -> None:
    if not TICKETS.exists() or not any(TICKETS.glob("RT-*.md")):
        print("Chưa có ticket nào. Tạo bằng:")
        print('  python3 scripts/relay.py new "câu hỏi của bạn"')
        return
    print(f"{'ID':<9}{'TRẠNG THÁI':<24}TIÊU ĐỀ")
    print("-" * 90)
    pending = []
    for p in sorted(TICKETS.glob("RT-*.md")):
        text = read(p)
        m_tid = re.match(r"(RT-\d{4})-", p.name)
        tid = m_tid.group(1) if m_tid else p.stem[:7]
        m_phase = re.search(r"## STATUS\n`?(.+?)`?\n", text)
        phase = (m_phase.group(1).strip() if m_phase else "?")
        title = text.splitlines()[0].lstrip("# ").split("—", 1)[-1].strip()[:50]
        print(f"{tid:<11}{phase:<24}{title}")
        if phase in (PHASE_OPEN, PHASE_REPLIED):
            pending.append(tid)
    print("-" * 90)
    if pending:
        print(f"Claude Code cần trả lời: {', '.join(pending)}")
    print("\nLệnh tiếp theo:")
    print('  Claude Code : python3 scripts/relay.py answer <id> "nội dung"')
    print('  Hermes      : python3 scripts/relay.py reply  <id> "nội dung"')


def main() -> None:
    ap = argparse.ArgumentParser(description="Relay giữa Hermes và Claude Code")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_new = sub.add_parser("new")
    p_new.add_argument("text")
    p_new.set_defaults(func=cmd_new)

    for name, fn in (("answer", cmd_answer), ("reply", cmd_reply), ("close", cmd_close)):
        sp = sub.add_parser(name)
        sp.add_argument("id")
        sp.add_argument("text")
        sp.set_defaults(func=fn)

    p_show = sub.add_parser("show")
    p_show.add_argument("id")
    p_show.set_defaults(func=cmd_show)

    p_status = sub.add_parser("status")
    p_status.set_defaults(func=cmd_status)

    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
