# TIẾP TỤC (cập nhật 2026-12-17, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG (phiên này, đã push, HEAD `600b026c`)
- T-0190 (`a62f6089`): kiosk gọi nguyên liệu quy đổi tồn/giá theo đơn vị dòng (g<->kg), `IngredientOrderMobileStandalone.jsx`.
- T-0191 (`1607c354`): ô giá nhập `IngredientReceiptManager.jsx` `step="any"` (giá lẻ theo g). PO/Auto-PO/hub rà xong, không sửa.
- T-0192..T-0194 (`275ebfa2`): migration `20261217120000` (nhiệt độ kiosk sai bị từ chối), `130000` (meal_session rỗng, cập nhật theo id), `140000` (đơn vị `Qủa`/`cai` + trigger). Test `scripts/test-kiosk-handover-fixes-local.mjs`.
- T-0195, T-0196 (`ae1e3d11`): `20261217150000` (kiosk chỉ lưu biên bản, bỏ `order_ids` ở `MobileWardDeliveryView.jsx`), `20261217160000` (BVD101 `ươ` -> `đôi`).
- T-0197 (`3211f4ec`): `20261217170000` bàn giao PIN chỉ lưu biên bản; test `scripts/test-ward-handover-no-order-status-local.mjs`.
- T-0198 (`600b026c`): `20261217180000` bàn giao PIN: nhiệt độ sai bị từ chối, session rỗng -> `ALL`; test `scripts/test-ward-handover-temp-session-local.mjs`.
- Lệnh đã chạy đạt: các test local trên (có bước ĐỎ trước vá), `npm run check:migrations`, `typecheck`, `lint-critical`, `qa:fast` 5/5 XANH (lần cuối sau T-0198).
- Production vẫn ở version `20261216150000` (đọc bằng `dbread` lúc 17/12); chưa áp file nào.

## ĐANG DỞ
- Đang áp `20261216160000` theo lệnh `áp prod 20261216160000` của anh: DỪNG ở bước backup vì bộ kiểm quyền chặn `scripts/backup-prod.ps1`. Chưa áp gì. Cây làm việc sạch.

## BƯỚC TIẾP
- Khi anh nhắn "đã backup 2026-12-17-truoc-1200": kiểm thư mục `C:\HNM_Backups\2026-12-17-truoc-1200` (file schema/data, MANIFEST), rồi áp MỘT file `supabase/migrations/20261216160000_fn_import_recipe_norms.sql` bằng `npx supabase db query --remote --yes -f`, `migration repair --remote --yes --status applied 20261216160000`, kiểm `node scripts/dbread.mjs` (version max, hàm `fn_import_recipe_norms` có 2 hàm, security definer có `search_path`, anon không execute), ghi LEDGER.

## CHƯA XÁC MINH
- Backup `2026-12-17-truoc-1200` chưa tồn tại với em (anh tự chạy); backup `2026-12-17-truoc-090000` chưa đối chiếu MANIFEST.
- Chưa bấm thử giao diện: kiosk gọi nguyên liệu, màn nhập kho, bàn giao kiosk/PIN, nhập định mức.
- Ngưỡng nhiệt độ 120 và giá trị `ALL` (session rỗng) là em chọn, chưa hỏi bếp.
- `docs/CHO_ANH.md` còn: Q3, Q5 bếp trưởng; phân biệt `RM/AC` với `FB/RT/MD`; lịch backup chờ anh cài.

## ANH PHẢI LÀM
1. Dán vào PowerShell:
   `cd "C:\Users\ANH SINH RAU\Downloads\Documents\Desktop\hnm-kitchenos"`
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\backup-prod.ps1 -SkipZip -Date 2026-12-17-truoc-1200`
   Xong thì nhắn "đã backup 2026-12-17-truoc-1200".
2. Áp prod từng file, mỗi lần một lệnh, theo thứ tự: `20261216160000`, `20261217090000`, `20261217100000`, `20261217110000`, `20261217120000`, `20261217130000`, `20261217140000`, `20261217150000`, `20261217160000`, `20261217170000`, `20261217180000`.
3. Nói cách phân biệt `RM/AC` với `FB/RT/MD` trong `hnm_ingredients`; bếp trưởng chốt Q3, Q5.
