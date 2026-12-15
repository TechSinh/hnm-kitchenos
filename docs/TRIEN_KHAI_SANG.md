# Triển khai sáng 2026-12-15

Soạn đêm 14→15/12 trên nhánh `ci-qa-gate-verify`. Mỗi bước ghi rõ: ĐÃ KIỂM (kèm lệnh) hoặc CHƯA XÁC MINH. Không bước nào ở đây đã được chạy; người dùng tự chạy.

## Hiện trạng thật (đã kiểm bằng lệnh đêm nay)

- Production đã chạy bản từ `main` commit `3a324e95` (gộp PR #2, 2026-12-14 13:30Z). Nguồn: `docs/LEDGER.md` T-0099 (đọc lại, không tự truy vấn Vercel đêm nay).
- `git rev-list --left-right --count origin/main...HEAD` = `1 19`. `git diff --stat origin/main HEAD -- src supabase` chỉ thêm 1 file test `src/features/payroll/salaryScaleImport.test.mjs`. Nghĩa là 19 commit của nhánh chỉ là tài liệu LEDGER, `CLAUDE.md`, 7 biểu mẫu xlsx, script sinh biểu mẫu, chế độ đêm. KHÔNG có thay đổi code chạy hay migration mới so với `main`.
- Hệ quả: Vercel deploy và áp migration KHÔNG cần cho đợt này. Gộp vào `main` chỉ để `main` có tài liệu mới. CHƯA XÁC MINH: Vercel có tự deploy khi `main` đổi không (CLAUDE.md ghi người dùng deploy tay; không đọc được cấu hình Vercel đêm nay).
- Migration chưa apply duy nhất: `20261213130000_pos_hnm_fefo_deduction.sql`, hoãn theo quyết định người dùng (LEDGER T-0100). Nguồn: `docs/LEDGER.md` T-0078, T-0100 (không chạy `migration list` đêm nay vì cần hỏi).

QA nhánh đêm nay: xem mục cuối ("Kết quả QA").

## Bước 1. Sao lưu production
- Trạng thái: ĐÃ KIỂM trước đó (LEDGER T-0088: run `49311490840` thành công, artifact mã hóa; T-0094: khôi phục thử ra 14 tài khoản). Lần chạy mới chưa làm.
- Dán vào PowerShell:
```powershell
gh workflow run backup.yml --ref main
Start-Sleep -Seconds 20
gh run list --workflow backup.yml --limit 1 --json databaseId,status,conclusion
```
- Chờ `"status":"completed","conclusion":"success"` (khoảng 2–3 phút; chạy lại lệnh `gh run list` đến khi đúng). Xem log: `gh run view <databaseId> --log` (BẮT BUỘC có mã run, không có sẽ hỏi tương tác).
- Quay lui: không cần (chỉ đọc database). Xóa artifact cũ nếu thừa: `gh api -X DELETE repos/TechSinh/hnm-kitchenos/actions/artifacts/<id>`.

## Bước 2. Áp migration
- Trạng thái: KHÔNG có migration nào bắt buộc. `20261213130000` (POS trừ kho theo BOM) đang hoãn; làm khi anh báo đã nhập dữ liệu (T-0100). Điều kiện đã biết (T-0022): production 0 BOM nên áp xong chỉ ghi `NO_BOM`; chưa chốt kho nào bị trừ; file KHÔNG có script hoàn tác riêng (CHƯA có, cần viết trước khi áp).
- Kiểm trước (chỉ đọc, Claude sẽ hỏi trước khi chạy):
```powershell
npx supabase migration list --remote
```
- Áp (CHỈ khi anh quyết và gõ `áp prod` với Claude; không dán tay): một file một lần, không dùng `db push`; sau đó `supabase migration repair --status applied 20261213130000 --remote` và truy vấn kiểm.
- Quay lui: chưa có. Việc phải làm trước khi áp: viết `docs/rollback/20261213130000_pos_hnm_fefo_deduction.undo.sql` (khôi phục `fn_create_pos_transaction` về bản production, drop bảng `pos_stock_deductions` và hàm `fn_pos_deduct_stock_hnm`). Ghi ở `docs/CHO_ANH.md`.

## Bước 3. Đặt biến môi trường (secret Supabase)
- Trạng thái: KHÔNG cần đặt gì. `ALLOWED_ORIGIN` đã được người dùng quyết BỎ QUA (T-0052), CORS giữ `*`; ba hàm đã đòi đăng nhập hoặc phiên PIN trong mã.
- Nếu sau này muốn thu hẹp (CHƯA XÁC MINH tên miền chính xác, không đoán): thay `<TEN_MIEN>` bằng tên miền production thật, ví dụ dạng `https://xxx.vercel.app`:
```powershell
npx supabase secrets set ALLOWED_ORIGIN=https://<TEN_MIEN>
```
- Quay lui (đưa CORS về `*`): `npx supabase secrets unset ALLOWED_ORIGIN`. Đặt sai tên miền sẽ chặn app, nên thử xong phải mở app ngay.
- Lưu ý: thêm bản địa phương/domain khác (preview, localhost) sẽ bị chặn; mã chỉ nhận MỘT giá trị (`supabase/functions/gemini-analyze/index.ts:6`).

## Bước 4. Deploy edge function
- Trạng thái: KHÔNG cần. Production có `send-telegram` v17, `gemini-analyze` v32, `upload-drive-evidence` v25, khớp repo (T-0051, đã đối chiếu các điểm khóa chính, chưa so từng byte).
- `evaluate-cv` và `review-document`: chủ ý KHÔNG deploy (T-0021).
  - `evaluate-cv`: không có nơi nào trong `src/` gọi; secret `OPENAI_API_KEY` CHƯA XÁC MINH đã đặt chưa.
  - `review-document`: sẽ KHÔNG chạy được với schema hiện tại (`document_metadata` thiếu `status`, `ai_feedback`, cột lọc `doc_id`); cần migration cột mới và quyết định nghiệp vụ (đổi sang duyệt tay). KHÔNG khuyên deploy.
- Nếu anh vẫn muốn `evaluate-cv`:
```powershell
npx supabase secrets list
npx supabase functions deploy evaluate-cv
```
- Quay lui: `npx supabase functions delete evaluate-cv`.

## Bước 5. Gộp vào main
- Trạng thái: ĐÃ KIỂM `git rev-list`/`git diff` như ở đầu. `main` có 1 commit mà nhánh chưa có (`3a324e95`, chính merge PR #2 của nhánh này) nên PR sẽ có hợp nhất đơn giản. Quyền: Claude không được push `main`; anh tự làm.
```powershell
git fetch origin
gh pr create --base main --head ci-qa-gate-verify --title "docs: ledger, bieu mau xlsx, che do dem" --body "Chi tai lieu, script bieu mau, 1 file test. Khong doi code chay hay migration."
gh pr checks
gh pr merge --merge
```
- Quay lui: tạo PR revert bằng `git revert -m 1 <hash merge>` rồi `gh pr create`. Không `push --force`.

## Bước 6. Vercel deploy
- Trạng thái: KHÔNG bắt buộc (không đổi code chạy). Bản production hiện tại `dpl_D7c5UrPMTipGtXoCxXhFqTsX5Q6R` (T-0099). CHƯA XÁC MINH bản đó còn là bản mới nhất sáng nay (không truy vấn Vercel đêm nay).
- Nếu vẫn deploy: làm trên dashboard Vercel theo CLAUDE.md (Claude không deploy).
- Quay lui: Vercel dashboard → Deployments → bản `dpl_D7c5UrPMTipGtXoCxXhFqTsX5Q6R` → Promote to Production. Lệnh CLI tương đương: `npx vercel@latest rollback dpl_D7c5UrPMTipGtXoCxXhFqTsX5Q6R` — CHƯA XÁC MINH: máy không cài sẵn `vercel` (`npx --no-install vercel --version` báo thiếu gói), `vercel rollback` chưa chạy thử, cần đăng nhập Vercel. Khuyên dùng dashboard.

## Bước 7. Thử nhanh các màn chính
- Trạng thái: smoke test tự động ĐÃ chạy 2026-12-14 (T-0075/T-0076: 10 vai trò, 89 route, sidebar khớp, 0 lỗi; riêng `qa` có lần 4 lỗi "Hết thời gian tải phân quyền", chạy lại sạch ở T-0077). Chưa chạy lại đêm nay vì cần `.env.e2e.local` và đăng nhập production (không tự làm).
- Chạy tay (chỉ đọc, nhẹ, mặc định 2 tab):
```powershell
npm run smoke:menus -- --role=admin
```
- Thử bằng mắt, 5 phút, sau khi đăng nhập admin: `/` (dashboard), `/pos`, kho (nhập/xuất), `/staff` (không thấy cột lương với tài khoản MANAGER), `/kiosk` (đăng nhập trạm, duyệt PIN 1 phiếu).
- Các mục người dùng đã tự thử trên production: kiosk PIN, Telegram (T-0054), duyệt PIN, bàn giao khoa, phiếu NVL, thu tiền bệnh viện, PO nháp (T-0006).
- CHƯA XÁC MINH trên giao diện thật (LEDGER): trigger bảo vệ lương với tài khoản MANAGER thật (T-0031), vai trò CASHIER/VIEWER/COURIER/QA tạo PO (T-0054), tài khoản HR_MANAGER (chưa gán cho ai, UI chưa biết vai trò này).

## Kiểm cú pháp lệnh (đêm 2026-12-15, chỉ đọc)
- ĐÃ chạy thật (chỉ đọc): `gh workflow view backup.yml` (có, id 453415933); `gh run list --workflow backup.yml --limit 1 --json databaseId,status,conclusion` (ra run `49311490840` success); `gh pr create --base main --head ci-qa-gate-verify --dry-run` (hợp lệ, không tạo PR); `gh pr list --head ci-qa-gate-verify --state open` (không có PR mở); `cat supabase/.temp/project-ref` = `kbdiptqwriexfdmepofr` (đã link đúng production).
- ĐÃ đọc `--help` của bản CLI cài ở máy: `supabase migration list|repair` dùng `--remote` (KHÔNG có `--linked` trong help); `secrets set|unset|list` và `functions deploy|delete` chỉ chạy trên project đã link, không có `--project-ref`. Đã sửa lại các lệnh ở trên theo đó. Bản cũ của file này ghi `--linked` và `--project-ref`, sai với CLI này.
- CHƯA chạy (có ghi/gửi): `gh workflow run`, `gh pr create` thật, `gh pr merge`, mọi lệnh `supabase secrets|functions|migration repair`, `vercel rollback`, `npm run smoke:menus` (cần session trong `tests/.auth/`, hiện bị chặn đọc).
- `gh pr checks`, `gh pr merge --merge`: cú pháp chỉ kiểm bằng `--help` / đã dùng ở LEDGER T-0083, chưa chạy lại.

## Kết quả QA nhánh đêm nay
- `npm run qa` (cổng `qa/gate.mjs`, chạy 2026-12-15 trên `d88f1809` + file docs chưa commit): exit 0, `6/6 lớp XANH — được phép deploy`, 116,6 giây, 67 test file. Sáu lớp: typecheck, lint nghiêm ngặt (`eslint src --quiet`), Vitest, node:test, build Vite, PGlite + chuỗi migration.
- Không có lỗi nào để sửa nên không có commit sửa lỗi.
- Lần 2 (sau khi thêm test kiosk `supabase/tests/kiosk-security-pglite.mjs`, mục 11): `npm run qa` lại 6/6 XANH, 111,3 giây, 67 test file.
- CHƯA chạy: `npm run lint` đầy đủ (`eslint .`, cổng chỉ chạy `lint-critical`); `npm run smoke:menus` (cần tài khoản thật); `npm run test:e2e`.
