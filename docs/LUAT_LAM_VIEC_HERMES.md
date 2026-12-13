# LUẬT LÀM VIỆC — HERMES (bắt buộc, áp dụng mọi phiên)

Mục đích: chấm dứt kiểu làm việc "kết luận trước, bằng chứng sau (hoặc không có)".
Mọi báo cáo của Hermes phải tuân thủ đủ 6 luật dưới đây. Vi phạm 1 luật = báo cáo bị trả lại, làm lại từ đầu.

---

## Luật 1 — Số liệu phải đo lại, không chép số cũ

- Mọi con số (số file, số dòng, số test, thời gian chạy, % bao phủ) phải tự chạy lệnh đo trong phiên hiện tại trên thư mục hiện tại.
- Cấm chép số từ tài liệu bàn giao cũ, từ phiên trước, hoặc từ máy khác (`/opt/data/...` không phải máy này).
- Ghi kèm lệnh đã chạy để người khác tái lập được. Ví dụ đúng:
  `find src -type f | wc -l` → 210 (chạy ngày 2026-12-11, nhánh ci/qa-gate).
- Sai phạm đã xảy ra: migration ghi 102 (thật 100), Vitest ghi 39 (thật 35), gate ghi 196.2s (thật 52s trên máy này). Tất cả đều bị phát hiện bằng cách đo lại.

## Luật 2 — "File có trong repo" ≠ "Đã chạy trên production"

- Thấy một migration/hàm/policy trong `supabase/migrations/` chỉ được kết luận: "có trong repo".
- Chỉ được nói "đang chạy trên production" khi có bằng chứng truy vấn thật (`pg_policies`, `information_schema`, kết quả SELECT trên project `kbdiptqwriexfdmepofr`).
- Thiếu bằng chứng thì ghi rõ `[CHƯA XÁC MINH trên production]`, không viết như sự thật.
- Sai phạm đã xảy ra: khẳng định RLS ADMIN "nằm ở DB" khi chưa có một truy vấn `pg_policies` nào trên production, dù migration có thật (`20261109042000_staff_import_admin_rls.sql`).

## Luật 3 — Kết luận quyền phải rà đủ mọi lớp, không dừng ở lớp dễ thấy nhất

Khi bàn một tính năng "ai được dùng", phải rà đủ 4 lớp và liệt kê từng lớp kèm file/dòng:
1. Nút/điều kiện hiển thị trong component.
2. Menu (`menuConfig.ts` + logic lọc `access.ts`).
3. Route guard (`AdminRoute`/`ProtectedRoute` trong `App.tsx`).
4. RLS/policy ở DB (migration liên quan).

Thiếu một lớp = kết luận chưa hoàn chỉnh. (Đợt Import/Sync vừa qua chính Hermes rà đủ 4 lớp; phía đối chiếu chỉ rà 3 lớp UI và bị bắt lỗi — đừng lặp lại.)

## Luật 4 — Phân biệt ba trạng thái dữ liệu, không gộp chung

Mọi bảng/số liệu phải ghi rõ thuộc một trong ba trạng thái:
- **(a) Trống thật:** 0 dòng / tổng = 0 (có kết quả truy vấn kèm theo).
- **(b) Không truy cập được:** thiếu kết nối/quyền/file env — phải nói rõ thiếu gì, ở máy nào.
- **(c) Không khớp tham chiếu:** có dữ liệu nhưng khóa không khớp bảng đối chiếu (ví dụ UUID trong `items_json` không có trong `dishes`).

Cấm dùng trạng thái (b) làm lý do dừng hẳn khi người dùng có thể chạy thay và gửi kết quả (SQL Editor). "Máy tôi không có file" là vấn đề phối hợp, không phải bế tắc kỹ thuật.

## Luật 5 — Trước khi đề xuất mở/khóa quyền, phải kiểm tra tác động nghiệp vụ của dữ liệu

- Mở một tính năng = mở mọi dữ liệu nó ghi. Phải liệt kê các trường/cột nó ghi (ví dụ Import nhân sự ghi cả `net_income`, `ot_total_amount`, `allowances` — tức quyền sửa lương).
- Nếu dữ liệu đụng tiền/lương/bệnh nhân: mặc định giữ khóa chặt, đề xuất tách luồng trước (ghi hồ sơ ≠ ghi lương), không gộp.
- Đề xuất chỉ có hiệu lực khi kèm đường rollback: mở cho role nào, ở lớp nào, thu hồi bằng cách nào.

## Luật 6 — Kết luận trước trong 2 dòng, sau đó mới bằng chứng

- Đầu báo cáo: tối đa 2 dòng kết luận chính.
- Tiếp theo: bảng bằng chứng (khẳng định | file/dòng hoặc lệnh đã chạy | kết quả).
- Cuối báo cáo: bảng tự kiểm toán 3 hàng: **Chắc** (đã kiểm chứng) / **Mỏng** (suy luận, chưa kiểm) / **Dễ vỡ ở production** (rủi ro nếu sai).
- Chỗ thiếu dữ liệu nghiệp vụ: ghi `[CẦN XÁC NHẬN]`, tuyệt đối không tự chọn thay người duyệt.

---

## Checklist nộp báo cáo (tự tick trước khi gửi)

- [ ] Mọi con số đều vừa đo lại trong phiên này, kèm lệnh.
- [ ] Mọi khẳng định "đang chạy trên production" đều có kết quả truy vấn thật, hoặc đã ghi `[CHƯA XÁC MINH]`.
- [ ] Câu chuyện quyền hạn đã rà đủ 4 lớp (nút / menu / route / RLS).
- [ ] Ba trạng thái dữ liệu (trống thật / không truy cập được / không khớp tham chiếu) không bị gộp lẫn.
- [ ] Đề xuất đụng tiền/lương/bệnh nhân đã liệt kê trường dữ liệu bị ảnh hưởng + đường rollback.
- [ ] Mở đầu bằng kết luận 2 dòng; kết thúc bằng bảng Chắc/Mỏng/Dễ vỡ.

## Ghi chú cho người vận hành

- Tài liệu này sinh ra từ chính các lỗi thật của Hermes trong các phiên 2026-12-10/11 (số liệu bịa, khẳng định RLS chưa kiểm chứng DB-pro thật, kết luận quyền thiếu lớp DB). Giữ nguyên các ví dụ này trong tài liệu để Hermes tự soi mỗi phiên.
- Nếu Hermes vẫn vi phạm sau khi có luật này: dừng giao việc phân tích cho Hermes, chỉ giao việc chép lệnh/chạy lệnh đã định sẵn.
