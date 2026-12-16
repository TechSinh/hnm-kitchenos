# TIẾP TỤC (cập nhật 2026-12-16, nhánh `menu-reform-preview`)

## ĐÃ XONG (tất cả đã commit; chưa áp production, chưa deploy)
- T-0152/0153: rà quyền đọc; migration `20261216070000_restrict_payroll_staff_supplier_read.sql` + hoàn tác + test PGlite.
- T-0154: kế hoạch PIN `docs/KE_HOACH_PIN.md`. T-0155/0156: roadmap `docs/ROADMAP_VAN_HANH.md` (bản nháp 2).
- T-0157 (`e034de56`): PIN đầy đủ: migration `20261216080000_staff_account_pin_rpc.sql` + hoàn tác + test `supabase/tests/staff-account-pin-pglite.mjs`; client `src/lib/staffAccountApi.ts`, 2 màn bếp/giao hàng; `verify_and_confirm_ward_handover` kiểm token ca. Thử local (API + Playwright `tests/e2e/_verify_staff_pin_local.mjs`).
- T-0158 (`d9f6c22e`): test `src/config/routeRoleParity.test.ts` (menu khớp route).
- T-0159 (`ae8f16a1`): `scripts/install-backup-schedule.ps1`, `scripts/restore-check-local.mjs` (263/263 bảng khớp).
- T-0160 (`a6ebe108`): script xoá dữ liệu thử `supabase/admin/manual-purge/20261216090000_purge_test_data_group_a.sql` + `docs/XOA_DU_LIEU_THU.md`.
- Lệnh đã chạy: `npm run qa:fast` 5/5 XANH (71 file test), `npm run check:migrations`, eslint, tsc.

## ĐANG DỞ
- Không có file code dở. `npm run dev:tailscale` (Vite 5175) em khởi động ở phiên trước, hiện không phản hồi.

## BƯỚC TIẾP
- Chờ anh xác nhận "ok P1a" (roadmap `docs/ROADMAP_VAN_HANH.md`). Việc không cần áp prod: soạn migration xoá `password_hash` cũ (sau khi mọi người đăng nhập lại), kiểm cú pháp `scripts/install-backup-schedule.ps1`.

## CHƯA XÁC MINH
- `install-backup-schedule.ps1` chưa kiểm cú pháp/chạy (hệ thống chặn lệnh chạm Task Scheduler).
- iPhone thật; mọi migration chưa áp production; số dòng production hôm nay; BitLocker; `supabase login`/Docker lúc 02:00.
- Thử khôi phục chỉ chứng minh khớp số dòng vào Postgres local, không chứng minh khôi phục vào Supabase thật.

## ANH PHẢI LÀM (theo thứ tự)
1. Chạy `powershell -ExecutionPolicy Bypass -File scripts\install-backup-schedule.ps1` (chỉ in kế hoạch); đọc rồi thêm `-Install`; thử `Start-ScheduledTask -TaskName HNM-Backup-Prod`.
2. Backup production hôm nay (`scripts\backup-prod.ps1`), rồi `node scripts/restore-check-local.mjs`.
3. Gõ `áp prod 20261216050000`, kiểm; `áp prod 20261216060000`, kiểm; `áp prod 20261216070000` (mỗi lần một file).
4. `20261216080000` (PIN): áp NGOÀI GIỜ GIAO HÀNG và deploy client mới NGAY SAU; mọi người đăng nhập lại ca một lần.
5. Duyệt `docs/XOA_DU_LIEU_THU.md` (audit_logs, schema zz_mock_backup, supplier_payables).
6. Đưa commit T-0145 (`6ba0a74a`) sang nhánh deploy rồi deploy.
7. Mở `http://100.89.34.36:5175/` trên iPhone (cần bật lại `npm run dev:tailscale`), báo kết quả.
8. Chốt quyết định đợt 1 roadmap: điểm pilot, 2 ngưỡng P4, kênh báo lỗi, thiết bị, danh sách người dùng.
