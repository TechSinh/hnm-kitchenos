#!/usr/bin/env python3
"""relay_worker.py — Chay tren MAY CUA ANH. Tu dong tra loi ticket Claude Code.

Vong lap: git pull -> tim ticket "CHO CLAUDE" -> claude -p -> ghi answer -> git push.

Cai dat (Windows):
    pip install -r requirements.txt   # khong can, chi dung stdlib
    python scripts\relay_worker.py

Cai dat (Linux/Mac):
    python3 scripts/relay_worker.py

Tuy chon:
    --once        chay 1 vong roi thoat (de test)
    --interval N  giay giua cac vong (mac dinh 20)
    --no-push     khong push (de xem truoc)
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RELAY = ROOT / "relay"
TICKETS = RELAY / "tickets"
PHASE_OPEN = "CHỜ CLAUDE"


def run(cmd, **kw):
    return subprocess.run(cmd, cwd=str(ROOT), capture_output=True, text=True,
                          encoding="utf-8", errors="replace", **kw)


def log(msg):
    print(time.strftime("[%H:%M:%S] ") + msg, flush=True)


def git(*args, check=False):
    p = run(["git", *args])
    if check and p.returncode != 0:
        log(f"git {' '.join(args)} LOI: {p.stderr.strip()[:200]}")
    return p


def sync_pull():
    git("pull", "--rebase", "--autostash")


def find_open_tickets():
    """Tra ve danh sach (id, path) cua ticket dang CHỜ CLAUDE."""
    out = []
    if not TICKETS.is_dir():
        return out
    for p in sorted(TICKETS.glob("RT-*.md")):
        try:
            head = p.read_text(encoding="utf-8", errors="replace")[:1200]
        except Exception:
            continue
        m = re.search(r"## STATUS\s*\n`?([^`\n]+)`?", head)
        if m and m.group(1).strip() == PHASE_OPEN:
            tid = p.name.split("-")[0] + "-" + p.name.split("-")[1]
            out.append((tid, p))
    return out


def build_prompt(p: Path) -> str:
    text = p.read_text(encoding="utf-8", errors="replace")
    # chi lay phan de bai, bo cac lan hoi dap truoc
    body = text
    m = re.search(r"## VIỆC CẦN LÀM\s*\n(.*?)(?:\n---|\Z)", text, re.S)
    if m:
        body = m.group(1).strip()
    return (
        "Ban dang tra loi mot ticket trong relay cua repo nay.\n"
        "Tra loi NGAN GON, dung su that trong repo, khong bia.\n"
        "Khong can ghi file nao khac.\n\n"
        "=== DE BAI ===\n" + body
    )



def find_claude():
    """Tim binary claude tren Windows/macOS/Linux. Tra ve (path, cach_tim)."""
    override = os.environ.get("RW_CLAUDE_BIN") or os.environ.get("ATC_CLAUDE_BIN")
    if override:
        return override, "bien moi truong"
    # PATH truoc
    from shutil import which
    for name in ("claude", "claude.cmd", "claude.exe", "claude.ps1"):
        hit = which(name)
        if hit:
            return hit, "PATH"
    # cac duong cai dat quen thuoc
    home = Path.home()
    cands = [
        home / "AppData" / "Roaming" / "npm" / "claude.cmd",
        home / "AppData" / "Roaming" / "npm" / "claude.ps1",
        home / ".local" / "bin" / "claude.exe",
        home / ".local" / "bin" / "claude",
        home / "AppData" / "Local" / "Programs" / "claude" / "claude.exe",
        home / "AppData" / "Local" / "claude" / "claude.exe",
        home / "AppData" / "Local" / "Programs" / "Claude" / "claude.exe",
        home / "AppData" / "Local" / "Microsoft" / "WindowsApps" / "claude.exe",
        Path("/usr/local/bin/claude"),
        Path("/opt/homebrew/bin/claude"),
        Path("/opt/data/.local/bin/claude"),
    ]
    for c in cands:
        if c.exists():
            return str(c), "duong cai dat chuan"
    # quet sau: node_modules global
    for c in home.glob("AppData/Roaming/npm/node_modules/@anthropic-ai/claude-code/cli.js"):
        if c.exists():
            return f"node {c}", "npm package"
    return None, None


def call_claude(prompt: str, timeout: int, model: str | None):
    exe, how = find_claude()
    if not exe:
        log("KHONG TIM THAY lenh 'claude'.")
        log("  -> Cai: npm i -g @anthropic-ai/claude-code")
        log("  -> Hoac tro tay: set RW_CLAUDE_BIN=C:\\duong\\dan\\claude.cmd")
        log("  -> Kiem tra nhanh: where claude   (PowerShell: Get-Command claude)")
        return None
    log(f"   dung claude: {exe}  ({how})")
    base = exe.split(" ", 1) if exe.startswith("node ") else [exe]
    # Prompt di qua stdin, KHONG qua argv: tranh loi quote/newline tren Windows .cmd
    cmd = base + ["-p", "--output-format", "json"]
    if model:
        cmd += ["--model", model]
    try:
        p = subprocess.run(cmd, cwd=str(ROOT), input=prompt, capture_output=True,
                           text=True, encoding="utf-8", errors="replace", timeout=timeout,
                           shell=False)
    except FileNotFoundError:
        log("KHONG TIM THAY lenh 'claude'. Cai: npm i -g @anthropic-ai/claude-code")
        return None
    except subprocess.TimeoutExpired:
        log(f"claude qua {timeout}s -> huy")
        return None
    for line in reversed((p.stdout or "").strip().splitlines()):
        if line.startswith("{"):
            try:
                o = json.loads(line)
                return (o.get("result") or "").strip() or None
            except Exception:
                continue
    log("Khong parse duoc JSON tu claude. stderr: " + (p.stderr or "")[-300:])
    return None


def answer_ticket(tid: str, p: Path, reply: str):
    a = run([sys.executable, str(ROOT / "scripts" / "relay.py"),
             "answer", tid, reply])
    if a.returncode != 0:
        log(f"relay.py answer loi: {a.stderr.strip()[:200]}")
        return False
    return True


def commit_push(tid: str, push: bool):
    git("add", "relay")
    c = run(["git", "commit", "-m", f"relay({tid}): Claude Code tra loi"])
    if c.returncode != 0 and "nothing to commit" not in (c.stdout + c.stderr):
        log("commit: " + (c.stdout + c.stderr).strip()[:200])
    if push:
        p = git("push")
        if p.returncode != 0:
            log("push LOI: " + p.stderr.strip()[:200])
        else:
            log("da push")


def one_round(args) -> int:
    sync_pull()
    todo = find_open_tickets()
    if not todo:
        return 0
    log(f"co {len(todo)} ticket cho: {', '.join(t for t, _ in todo)}")
    done = 0
    for tid, p in todo:
        log(f"-> {tid}: dang goi claude...")
        reply = call_claude(build_prompt(p), args.timeout, args.model)
        if not reply:
            log(f"-> {tid}: khong co tra loi, bo qua vong nay")
            continue
        if answer_ticket(tid, p, reply):
            log(f"-> {tid}: da ghi tra loi ({len(reply)} ky tu)")
            commit_push(tid, not args.no_push)
            done += 1
    return done


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--once", action="store_true")
    ap.add_argument("--interval", type=int, default=20)
    ap.add_argument("--timeout", type=int, default=600)
    ap.add_argument("--model", default=os.environ.get("RW_MODEL") or None)
    ap.add_argument("--no-push", action="store_true")
    ap.add_argument("--doctor", action="store_true", help="chi kiem tra moi truong, khong xu ly ticket")
    args = ap.parse_args()

    log(f"worker tai {ROOT} | model={args.model or 'mac dinh'} | "
        f"interval={args.interval}s | push={'khong' if args.no_push else 'co'}")
    if args.doctor:
        exe, how = find_claude()
        print(f"python      : {sys.version.split()[0]}  ({sys.executable})")
        print(f"repo        : {ROOT}")
        print(f"relay       : {TICKETS}  (ton tai: {TICKETS.is_dir()})")
        print(f"claude      : {exe or 'KHONG TIM THAY'}" + (f"   [{how}]" if exe else ""))
        if exe:
            try:
                v = subprocess.run(exe.split(" ") + ["--version"], capture_output=True,
                                   text=True, timeout=60)
                print(f"claude ver  : {(v.stdout or v.stderr).strip()[:80]}")
            except Exception as e:
                print(f"claude ver  : loi {type(e).__name__}")
        todo = find_open_tickets()
        print(f"ticket cho  : {', '.join(x[0] for x in todo) or '(khong co)'}")
        return
    if args.once:
        n = one_round(args)
        log(f"xong 1 vong, xu ly {n} ticket")
        return
    while True:
        try:
            one_round(args)
        except KeyboardInterrupt:
            log("dung theo yeu cau")
            return
        except Exception as e:
            log(f"loi vong lap: {type(e).__name__}: {e}")
        time.sleep(args.interval)


if __name__ == "__main__":
    main()