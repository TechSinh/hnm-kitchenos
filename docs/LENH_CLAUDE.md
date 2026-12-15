# Lệnh Claude Code trên máy nhà

Phiên bản đã kiểm: `claude --version` = 2.1.341 (2026-12-15).
Nguồn: mô tả lấy từ dòng `description:` của từng file lệnh, hoặc từ `claude --help`. Lệnh nào không kiểm được ghi "chưa chắc".

## 5 lệnh khuyên dùng
1. `/dac-ta <việc>`: viết đặc tả 2 phần và kế hoạch test trước khi code.
2. `/kiem-migration <file>`: kiểm một migration trước khi áp lên production.
3. `/review-ca-vang`: review độc lập kiểu "cá vàng khó tính", chạy trong phiên mới.
4. `/xong`: chốt việc, cập nhật `docs/LEDGER.md`, commit, push nhánh hiện tại.
5. `/ponytail-review`: review một thay đổi (logic, an toàn, tải, test), đọc cả code liên quan.

## 1. Lệnh tự tạo (`.claude/commands` của repo; `~/.claude/commands` không tồn tại)
- `/dac-ta <việc>`: viết đặc tả 2 phần và kế hoạch test trước khi code.
- `/kiem-migration <file>`: kiểm một migration trước khi áp lên production.
- `/review-ca-vang`: review độc lập, chạy trong phiên mới.
- `/xong`: cập nhật LEDGER, commit, push nhánh hiện tại.
- `/dem`: chạy chế độ đêm, làm lần lượt việc chưa tick trong `docs/VIEC_DEM.md`.
- `/postmortem <tên>`: biến việc vừa làm tốt thành lệnh dùng lại.

## 2. Lệnh của plugin/skill đang bật (plugin `ponytail@ponytail` 5.4.0)
- `/ponytail` (lite, full, ultra): chế độ code gọn nhất, đang bật mặc định theo `CLAUDE.md`.
- `/ponytail-review`: review một thay đổi.
- `/ponytail-audit`: rà toàn repo, ra báo cáo xếp hạng, không đổi gì.
- `/ponytail-debt`: liệt kê mọi chú thích `shortcut:` thành sổ nợ.
- `/ponytail-gain`: hiện mức tiết kiệm đã đo.
- `/ponytail-help`: bảng tham khảo nhanh.
- `/ponytail-task-to-pr`: biến một việc thành PR GitHub đã review: tạo worktree và nhánh, viết code và test, mở PR, rồi lặp tối đa 10 vòng review (mỗi vòng một agent mới đăng bình luận, sửa, trả lời, đóng). **Có push và đăng lên GitHub; chỉ chạy khi anh gõ đúng tên lệnh.** Cần `gh` đã đăng nhập. Nó tạo nhánh mới, trái quy tắc `CLAUDE.md` "không tạo nhánh nếu không được yêu cầu", nên chỉ dùng khi anh yêu cầu rõ. Để mở PR cho dự án này cần anh duyệt trước.

Skill dùng chung có trong phiên (đối chiếu từ danh sách skill của phiên, chưa kiểm từng file trên đĩa): `/code-review`, `/simplify`, `/security-review`, `/init`, `/loop`, `/schedule`, `/ship`, `/steward`, `/fewer-permission-prompts`, `/run`, `/update-config`, `/claude-api`, `/hop-thu-hermes`, `/phan-tich-bai-mxh`, và nhóm `anthropic-skills:*` (docx, xlsx, pdf, pptx, docs...).

## 3. Lệnh có sẵn của Claude Code 2.1.341
Danh sách đầy đủ **chưa xác minh được** (`claude --help` chỉ liệt kê lệnh dòng lệnh, không liệt kê lệnh gạch chéo). Muốn danh sách đúng bản này, gõ `/help` trong phiên.

Đã thấy trong `claude --help` (chạy ở terminal, không gõ trong phiên):
- `claude doctor`: kiểm sức khoẻ cài đặt.
- `claude mcp`: cấu hình máy chủ MCP.
- `claude plugin`: quản lý plugin.
- `claude agents`: quản lý agent nền.
- `claude auth`: quản lý đăng nhập.
- `claude install`: cài bản native.

Đã dùng trong phiên:
- `/clear`: xoá ngữ cảnh, bắt đầu hội thoại mới.
- `/code-review ultra`: review nhiều agent trên đám mây, tính phí, chỉ anh gõ mới chạy được.

Chưa chắc (biết từ kiến thức chung, chưa đối chiếu bản 2.1.341): `/help`, `/compact`, `/context`, `/model`, `/resume`, `/rewind`, `/memory`, `/permissions`, `/hooks`, `/mcp`, `/config`, `/status`, `/cost`, `/fast`.
