---
description: Biến việc vừa làm tốt thành slash command dùng lại. Dùng: /postmortem <tên lệnh ngắn>
---
Kết quả vừa rồi đạt. Tên lệnh mới: $ARGUMENTS

Viết nó thành 1 slash command độc lập cho dự án này, lưu ở .claude/commands/<tên>.md. Lệnh phải tự chứa, không phụ thuộc hội thoại này:
- Dòng frontmatter `description:` ghi khi nào dùng và cách gọi.
- Mục tiêu, ngữ cảnh cần đọc (file nào), ràng buộc, những việc bị cấm.
- Định dạng kết quả.
- Tiêu chí đạt và lệnh kiểm (typecheck / test / qa:fast nếu liên quan).
- Dùng $ARGUMENTS cho phần thay đổi mỗi lần.

Đưa nguyên nội dung file trong 1 khối code để tôi duyệt. CHỈ ghi file sau khi tôi duyệt. Nếu trùng tên lệnh đã có, báo tôi trước.
