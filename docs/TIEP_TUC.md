# TIẾP TỤC (cập nhật 2026-12-17 đêm, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG (phiên này, đã push, HEAD `fc94b7b8`)
- ÁP PRODUCTION 1 file `20261216160000_fn_import_recipe_norms.sql` (anh gõ `áp prod 20261216160000`; backup `C:\HNM_Backups\2026-12-17-truoc-1200`, hash 3 file SQL khớp MANIFEST). Lệnh: `supabase db query --remote --yes -f`, `migration repair --remote --yes --status applied 20261216160000`, kiểm `node scripts/dbread.mjs`: version max `20261216160000`, hàm security definer có `search_path`, anon không execute. LEDGER T-0199 (`37d060d7`).
- T-0200 (`c635dc13`): rà `pg_policies` chỉ đọc, 148 bảng `SELECT true`. Ghi `docs/CHO_ANH.md`.
- T-0201 (`0485400f`): test quy đổi kg/g kiosk + nhập kho, `src/lib/unitConvert.test.js` 8/8.
- T-0202 (`df48f22a`): `DishBomManager.tsx` modal nguyên liệu mới có ô "Gia vị & Phụ gia" (unit `g`, `category_large`).
- T-0203 (`6a0dab16`): `MenuManager.tsx` dùng `qtyDiv(unit)` (`weeklyOrder.ts`) thay chia 1000 cứng; `BomRequisitionTab.jsx:281` quy đổi giá chuẩn bằng `toStockQty`. `vitest src/features/dishes` 20 đạt.
- T-0204 (`fc94b7b8`): BẢN NHÁP `docs/drafts-migration-hermes/20261217190000_restrict_money_read_authenticated.sql` + `.undo.sql`; `node scripts/test-restrict-money-read-local.mjs` ĐẠT (70 phép thử vai x bảng). Ma trận vai ở đầu `docs/CHO_ANH.md`.
- Lệnh đạt: `typecheck`, `lint-critical`, `qa:fast` 5/5 XANH (sau T-0203).
- Production ở version `20261216160000`; còn 10 file chưa áp: `20261217090000`, `100000`, `110000`, `120000`, `130000`, `140000`, `150000`, `160000`, `170000`, `180000` (bản nháp T-0204 chưa phải migration).

## ĐANG DỞ
- Không có. Cây làm việc sạch, không có commit chưa push.

## BƯỚC TIẾP
- Chờ anh duyệt ma trận ở `docs/CHO_ANH.md` (mục T-0204). Sau đó chuyển bản nháp vào `supabase/migrations/` với timestamp > `20261217180000`, chạy `/kiem-migration`, chờ `áp prod`.
- Hoặc anh gõ `áp prod 20261217090000` (file kế tiếp, mỗi lần một file, sau backup mới nếu cách xa). `100000` phải kèm `110000` ngay sau.

## CHƯA XÁC MINH
- Chưa bấm thử giao diện: modal nguyên liệu mới, thực đơn/đơn mua, kiosk gọi nguyên liệu, nhập kho, bàn giao kiosk/PIN, nhập định mức.
- Backup `2026-12-17-truoc-1200` chỉ đối chiếu hash/số file, chưa thử khôi phục; chưa gọi `fn_import_recipe_norms` thật trên production.
- Quy ước đơn vị BOM nhập tay (theo đơn vị nguyên liệu) khác BOM nhập Excel (gam); đơn vị chai/gói ở `MenuManager` giờ chia 1.
- View/hàm `security invoker` đọc 7 bảng trong bản nháp T-0204 (vd `v_kpi_fund_summary`) chưa kiểm.
- Ngưỡng nhiệt độ 120 và `ALL` (session rỗng) là em chọn, chưa hỏi bếp.

## ANH PHẢI LÀM
1. Duyệt ma trận vai ở đầu `docs/CHO_ANH.md` (đặc biệt KPI từng người, QA/BEP có xem của mình không).
2. Gõ `áp prod <số>` từng file theo thứ tự: `20261217090000`, `100000`, `110000`, `120000`, `130000`, `140000`, `150000`, `160000`, `170000`, `180000`.
3. Còn trong `docs/CHO_ANH.md`: Q3, Q5 bếp trưởng; phân biệt `RM/AC` với `FB/RT/MD`; lịch backup.
