# TIẾP TỤC (ghi bởi em, theo yêu cầu phiên điều phối, 2026-12-16)

Nhánh đang làm: `menu-reform-preview` (chỉ local, CHƯA push, CHƯA merge). Nhánh gốc `ci-qa-gate-verify` đã push đến `80d525dd`.

## ĐÃ XONG (chi tiết ở docs/LEDGER.md)
- T-0145: `/overview` chỉ ADMIN/MANAGER/FINANCE; VIEWER thấy thông báo (`6ba0a74a`). Kiểm: typecheck, qa:fast 5/5, Playwright kho/thungan bị chặn.
- T-0146: kiểm chỉ đọc production: bản chính LỘ doanh thu cho mọi tài khoản đăng nhập (giao diện không chặn vai; `sales_transactions` cho đọc `true`; `get_dashboard_stats_v2` không kiểm vai).
- T-0147: nút Đăng xuất + tên + vai trên thanh trên cùng điện thoại (`e4924cb8`).
- T-0148: migration `20261216050000_restrict_sales_revenue_read.sql` (+ hoàn tác + test PGlite), đã thử local từng vai (`480a11d2`).
- T-0149: `src/index.css` ô nhập 16px trên điện thoại (nghi nguyên nhân iOS tự phóng to; KHÔNG tái hiện được lỗi, CHƯA XÁC MINH trên iPhone thật) (`ff0fa007`).
- T-0150: đọc 6 hàm `security definer` còn lại; chỉ `get_dashboard_stats(date,date)` lộ; migration `20261216060000_restrict_get_dashboard_stats.sql` (+ hoàn tác + test), thử local (`1aa5ee1c`). Hai câu nghiệp vụ mặc định ghi ở đầu `docs/CHO_ANH.md`.
- T-0151: `scripts/dbread.mjs` đọc production chỉ đọc (cờ `--read-only` cứng, từ chối từ khoá ghi, chỉ một câu). `Bash(node:*)` đã có trong allow nên KHÔNG cần sửa `.claude/settings.json`.

- T-0153: migration `20261216070000_restrict_payroll_staff_supplier_read.sql` (+ hoàn tác + test), thử local từng vai, qa:fast 5/5, `/kiem-migration` = CẦN BACKUP TRƯỚC. Chưa áp production.
- T-0154: kế hoạch PIN `docs/KE_HOACH_PIN.md`.
- T-0155/T-0156: roadmap `docs/ROADMAP_VAN_HANH.md` (bản nháp 2).
- T-0157: PIN phương án đầy đủ: migration `20261216080000_staff_account_pin_rpc.sql` (+ hoàn tác + test PGlite), client `src/lib/staffAccountApi.ts`, 2 màn bếp/giao hàng, `verify_and_confirm_ward_handover` kiểm token ca. Thử local + Playwright. CHƯA áp production.
- T-0158: test `src/config/routeRoleParity.test.ts` (menu khớp route).
- T-0159: `scripts/install-backup-schedule.ps1` (CHƯA kiểm cú pháp/chạy, bị chặn quyền) + `scripts/restore-check-local.mjs` (263/263 bảng khớp).
- T-0160: script xoá dữ liệu thử `supabase/admin/manual-purge/20261216090000_...` + `docs/XOA_DU_LIEU_THU.md` (chờ anh duyệt).

## ĐANG DỞ
- Không có file code dở. 2 migration doanh thu soạn xong, chưa áp production.
- Tiến trình nền do em khởi động: `npm run dev:tailscale` (Vite 5175) vẫn chạy.

## BƯỚC TIẾP
- Chờ anh: backup hôm nay, rồi áp migration theo thứ tự (xem ANH PHẢI LÀM). Việc em làm tiếp được không cần anh: P1a của roadmap (chưa bắt đầu), soạn migration xoá `password_hash` cũ sau khi mọi người đã đăng nhập lại (chưa soạn), thử `install-backup-schedule.ps1` khi có quyền.

## CHƯA XÁC MINH
- Chưa mở trên iPhone thật (cột phải có hết bị cắt không, nút Đăng xuất).
- Lộ doanh thu trên bản chính mới kiểm bằng policy/quyền execute, chưa gọi bằng tài khoản thật.
- 2 migration chưa áp production; `/kiem-migration` cả hai: CẦN BACKUP TRƯỚC (bản mới nhất 2026-12-15).
- Local dùng `get_hospital_receivables` kiểu jsonb khác production (json); migration 050000 đã xử lý bằng DROP + CREATE.

## ANH PHẢI LÀM (theo thứ tự)
1. Backup production hôm nay (anh tự chạy, ví dụ `scripts/backup-prod.ps1`).
2. Deploy bản vá giao diện T-0145 (commit `6ba0a74a`) lên bản chính. Em không deploy. Nhánh `menu-reform-preview` chưa gộp, nên cần đưa riêng commit này sang `ci-qa-gate-verify`; anh quyết cách.
3. Gõ `áp prod 20261216050000`, kiểm kết quả; rồi `áp prod 20261216060000`; rồi `áp prod 20261216070000` (mỗi lần một file). Riêng `20261216080000` (PIN): áp NGOÀI GIỜ GIAO HÀNG và deploy client mới NGAY SAU đó (client cũ lỗi 403 sau khi bảng đóng; client mới lỗi trước khi RPC có). Mọi người vào ca phải đăng nhập lại một lần.
4. Thử tài khoản kho thật: trang chủ không còn doanh thu.
5. Xác nhận các câu mặc định ở đầu `docs/CHO_ANH.md` (kho thấy Mua hàng; kho 0 doanh thu tab Đồng bộ; kho đọc hợp đồng NCC; phương án PIN).
6. Mở `http://100.89.34.36:5175/` trên iPhone (bật Tailscale) báo kết quả.
