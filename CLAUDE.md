# HNM KitchenOS

Ứng dụng quản lý bếp và căng tin của Công ty CP TM Hoàng Nhật Minh (chuỗi F&B tại Bệnh viện Bạch Mai Ninh Bình).
Trả lời và viết comment bằng tiếng Việt. Code, tên biến, commit message bằng tiếng Anh.

## Stack
- React 18 + Vite + TypeScript (một phần còn JSX), Tailwind, TanStack Query, React Router 7.
- Supabase (chỉ một dự án production, ref `kbdiptqwriexfdmepofr`). Không còn staging.
- Deploy: Vercel, từ nhánh `ci-qa-gate-verify`. Claude Code không tự deploy và không đặt
  secret; người dùng tự deploy trên dashboard Vercel.

## Cấu trúc cần biết
- `src/features/<module>/`: mỗi module một thư mục (inventory, pos, kitchen, clinical-meals, qa, finance, payroll, staff-management, dishes, reports, debt, dashboard, b1-routing).
- `src/components/`, `src/hooks/`, `src/lib/`, `src/services/`, `src/contexts/`: phần dùng chung.
- `supabase/migrations/`: nguồn sự thật của schema. Cần biết bảng/cột thì đọc migration liên quan, không đoán.
- `qa/`: cổng kiểm tra chất lượng (`npm run qa`).

## Lệnh
- `npm run dev` (cổng 5173; nếu không có `VITE_SUPABASE_URL` thì `src/lib/supabase.ts` rơi về PRODUCTION), `npm run dev:local` (cổng 5174, Docker + Supabase local, không chạm production; đăng nhập `admin@local.test` hoặc `chef@local.test`), `npm run typecheck`, `npm run lint-critical`, `npm run test`, `npm run qa:fast`.
- Chỉ chạy build/test khi thay đổi có thể làm hỏng chúng, hoặc khi được yêu cầu.

## Quy tắc nghiệp vụ không được phá
- Hai dòng hàng tách tuyệt đối: `RM/AC` (nguyên liệu bếp, theo BOM, KHÔNG hiện trên POS) và `FB/RT/MD` (bán lẻ trên POS).
- POS chạy offline-first (IndexedDB outbox): request trùng là bình thường, mọi RPC ghi dữ liệu phải idempotent, kể cả khi gọi đồng thời.
- Xuất kho theo FEFO.
- Mọi bảng mới phải bật RLS và có policy. Hàm `security definer` phải đặt `search_path` và chỉ grant cho role cần dùng, không grant cho `anon` trừ RPC kiosk có session token.

## Cách làm việc
- Đọc đúng file được nêu trước, chỉ tìm rộng hơn khi thật cần.
- Không đọc các thư mục/tệp sau (dữ liệu, bản sao, log, không phải code): `dist/`, `_export_clean/`, `HNM_Database_Backup/`, `evidence/`, `full_project_dump.txt`, `repomix-output.*`, `*.sql` backup ở gốc repo, `*.log`, `.aider*`, `tests/.auth/`.
- Thay đổi lớn: đưa kế hoạch ngắn trước, chờ duyệt rồi mới sửa.
- Thay đổi database: chỉ viết file migration mới trong `supabase/migrations/`. Không tự apply lên production.
- Không đưa secret vào biến `VITE_*` (sẽ lộ ra trình duyệt) và không commit file `.env*` thật.
- Trả lời ngắn: nói đã sửa gì, ở file nào, còn gì cần kiểm tra.
- Mọi yêu cầu đều áp dụng skill ponytail:ponytail, kể cả khi tôi không gõ /ponytail.
- Việc mới: /dac-ta → code → mở phiên mới chạy /review-ca-vang. Migration: /kiem-migration trước khi áp prod. Làm tốt: /postmortem.
- Máy nhà (Windows) đã cài Docker, không cần hỏi lại; cần thì tự chạy docker --version để kiểm.
- Tuyệt đối không đoán. Mật khẩu, đường dẫn, tên, phiên bản, số liệu, cấu hình: chưa kiểm được bằng lệnh chỉ đọc thì dừng và hỏi anh Sinh. Mỗi câu trả lời ghi rõ phần nào đã kiểm, phần nào chưa.
- Chỉ sửa những dòng liên quan trực tiếp tới yêu cầu; không sửa comment, định dạng hay style xung quanh; thấy code chết không liên quan thì báo, không xoá.

## Cách trả lời khi anh Sinh dùng điện thoại
1. Lệnh cần chạy: em TỰ CHẠY bằng tool của em, hỏi anh 1 câu "Chạy nhé?" nếu lệnh ghi/xoá/đẩy dữ liệu. Không bắt anh copy lệnh rồi dán lại.
2. Chỉ khi bắt buộc anh tự chạy trên máy (cần mật khẩu, cửa sổ đăng nhập...): viết lệnh PowerShell (không phải bash), KHÔNG có dấu "!" ở đầu, gộp thành 1 khối duy nhất, dán thẳng vào PowerShell là chạy được. Ghi rõ "Dán vào PowerShell".
3. Cuối mỗi câu trả lời có 1 dòng riêng:
   👉 Khuyên dùng: <phương án tốt nhất, 1 câu> — anh chỉ cần trả lời "ok" là em làm.
   Nếu có phương án khác thì liệt kê ngắn bên dưới, phương án tốt nhất luôn đứng đầu.
4. Câu trả lời ngắn, đọc vừa màn hình điện thoại; dòng lệnh dài thì xuống dòng, không để tràn ngang.

## Làm việc trực tiếp với anh Sinh
1. Xem trực tiếp: sửa giao diện xong thì chạy `npm run dev` (nếu chưa chạy), đọc cổng THẬT từ output của Vite (có thể không phải 5173 nếu cổng bận), rồi cuối câu trả lời ghi link đúng trang vừa sửa, dạng `http://localhost:<cổng>/<trang>`, kèm vai trò cần đăng nhập để thấy. Không đoán cổng.
2. Mục "ANH PHẢI LÀM" luôn đứng riêng ở cuối câu trả lời, đánh số từng bước: bấm gì, gõ gì, ở đâu. Lệnh PowerShell gộp một khối dán thẳng được, kèm cách biết đã xong. Không có việc gì thì ghi "Anh không cần làm gì".
3. Ngữ cảnh dài: khi thấy Ctx Used vượt 60% (hoặc anh báo), nhắc anh chạy `/luu`. `/luu` ghi tiến độ vào `docs/TIEP_TUC.md`, commit và push; sau đó anh gõ `/clear` rồi `/tiep` để phiên mới làm tiếp. Quan sát trong phiên này (chưa phải bảo đảm): sau `/clear` cùng tab, phiên vẫn nhận được tin từ xa; chưa kiểm cách mở tab mới (`KitchenOS.bat` hay `wt`) có giữ remote-control với iPhone hay không, nên khuyên `/clear` trong cùng tab.

## Nhánh git
- Nhánh làm việc hiện tại: `ci-qa-gate-verify`, cho đến khi người dùng gộp vào `main`.
- Không checkout nhánh khác khi còn thay đổi chưa commit. Không tạo, xóa hay đổi tên nhánh nếu không được yêu cầu.

## Migration
- Ba trạng thái phải tách rõ khi báo cáo: (1) có file trong thư mục, (2) đã commit vào git, (3) đã apply lên production.
- Không xóa, đổi tên hay sửa nội dung file migration đã có. Muốn sửa thì viết migration mới.
- Tên file: `YYYYMMDDHHMMSS_ten_snake_case.sql`, timestamp lớn hơn file mới nhất hiện có.
- Bản nháp chỉ nằm ở `docs/drafts-migration-hermes/` và không được coi là migration cho đến khi người dùng duyệt và chuyển vào `supabase/migrations/`.
- Danh sách migration trên production chỉ lấy từ người dùng cung cấp hoặc `supabase migration list` (hỏi trước khi chạy). Không suy ra từ tên file.

## Tiến độ
- Nguồn sự thật về tiến độ: `docs/LEDGER.md`. Đọc nó trước khi bắt đầu việc mới.
- Xong mỗi việc (một task T-xxxx hoặc một bước deploy/migration): cập nhật `docs/LEDGER.md`, commit riêng với message `docs: ledger - <việc>`, rồi push thường lên nhánh đang làm, để Hermes đọc được tiến độ.
- Không gộp dòng LEDGER vào commit code chưa qua test. Push bị từ chối thì báo, không force push.
- Uỷ quyền thường trực gồm: cập nhật LEDGER, commit code đã qua /xong và QA sạch, push nhánh
  đang làm. Apply production chỉ khi người dùng gõ đúng cụm `áp prod` trong phiên đó; mỗi lần
  chỉ một file migration, chạy xong phải truy vấn kiểm và ghi kết quả vào LEDGER. Không dùng
  `supabase db push` cho nhiều file một lượt. Bước ghi version bằng
  `supabase migration repair --status applied <timestamp>` cho đúng file đó nằm trong cùng
  lần `áp prod`.

## Báo cáo cuối việc
- Khi kết thúc một việc (không phải mỗi lượt trò chuyện), in khối 6 dòng:
  VIỆC: đã làm gì · PHIẾU: T-xxxx mới · NHÁNH: tên nhánh đang làm · COMMIT: mã hash nếu có
  CÒN TREO LỚN: <tối đa 3, mỗi mục kèm docs/LEDGER.md:dòng hoặc TODO_P0.md:dòng>
  CÒN TREO NHỎ: <tối đa 3, mỗi mục kèm file:dòng>
  ANH PHẢI TỰ LÀM: <chỉ việc ngoài quyền, xem mục "Việc Claude Code không được làm">
  BƯỚC TIẾP: <1 việc + câu lệnh ngắn để làm tiếp>
- Không có gì ở mục nào thì ghi "không có". Không bịa mục treo: mỗi dòng phải dẫn được
  file:dòng, không dẫn được thì bỏ.
- Không in khối này khi người dùng chỉ hỏi một câu hoặc đang trao đổi giữa việc.

## Xác minh và báo cáo
- Chỉ khẳng định điều đã kiểm bằng lệnh trong phiên này, và ghi kèm lệnh đã chạy.
- Điều không kiểm được thì ghi rõ `CHƯA XÁC MINH` và lý do. Không đoán số lượng, không lấy số từ tài liệu cũ làm sự thật.
- Trước khi kết luận một file "bị mất" hay "không tồn tại": chạy `git log --all --oneline -- "*<tên>*"`, `git branch -a`, `git stash list`. Nếu vẫn không thấy, báo "không có trên máy này" và hỏi người dùng về MacBook và server Hermes.
- Thấy dấu hiệu secret (key, token, `service_role`) trong file bị chặn đọc: chỉ báo tên file và từ khóa khớp, không đọc hay in nội dung, để người dùng tự kiểm.
- Thấy dữ liệu thật, backup hay session bị track trong git: đề xuất thêm vào `.gitignore` và `git rm --cached`, chờ duyệt mới làm.
- Khi đưa lựa chọn: xếp phương án tối ưu nhất lên đầu, ghi "(khuyên dùng)" và một câu lý do. Không để người dùng tự chọn khi chưa nói phương án nào tốt hơn.

## Việc Claude Code không được làm (cần người dùng tự làm)
- Apply migration lên production khi chưa có cụm `áp prod` trong phiên.
- Deploy Vercel, đổi biến môi trường trên dashboard, đặt secret trên Vercel.
- `git push --force`, push lên `main`, xoá nhánh.
- Sửa `.env*`, `.env.e2e.local`, đổi mật khẩu tài khoản thử.
- Commit/push ngoài ba trường hợp uỷ quyền thường trực nêu ở mục "Tiến độ". Commit code
  chưa qua /xong hoặc QA chưa sạch thì phải hỏi trước.
- Quyết định nghiệp vụ: giá, định mức, phân quyền, ai được duyệt gì.
Khi gặp một trong các việc trên: dừng, nói rõ việc đó, đưa đúng câu lệnh người dùng cần gõ.

## Đọc file dài bằng Ollama (máy nhà)
- File > 300 dòng (log, kết quả test, SOP, SPEC): chạy `node scripts/ask-ollama.mjs <file> "câu hỏi"` thay vì đọc cả file.
- Kết quả là gợi ý chưa kiểm: chỉ đọc lại các dòng được dẫn trước khi kết luận hay sửa code.
- Không dùng cho code cần sửa, migration hay SQL: những thứ đó tự đọc.
- Script báo không gọi được Ollama thì đọc file theo cách thường.
## Chế độ đêm
- Không dừng giữa chừng để hỏi. Việc cần anh Sinh quyết, cần `supabase`/`vercel`/`npm install`, hoặc chưa kiểm được thì không đoán: ghi vào `docs/CHO_ANH.md` (việc gì, vì sao dừng, đề xuất khuyên dùng) rồi làm việc kế tiếp.
- Chỉ làm trên nhánh `ci-qa-gate-verify`. Không đụng `main`, không deploy, không chạy migration lên production, kể cả qua MCP Supabase (`execute_sql`, `apply_migration`).
- Xong mỗi việc: cập nhật `docs/LEDGER.md`, commit, push như mục "Tiến độ". Code chưa qua QA sạch thì không commit: ghi vào `docs/CHO_ANH.md` thay vì hỏi.
- Hết việc: ghi tóm tắt sáng (tối đa 15 dòng) lên đầu `docs/CHO_ANH.md` rồi dừng.
- Danh sách việc: `docs/VIEC_DEM.md`. Chạy bằng `/dem`.
- Giữ ngữ cảnh gọn: việc phải đọc nhiều file, log hay kết quả test dài thì giao cho subagent, chỉ nhận về tóm tắt. File trên 300 dòng thì dùng `ask-ollama` như quy tắc cũ.
- Xong mỗi việc: tick `[x]` trong `docs/VIEC_DEM.md` và ghi 1 dòng tiến độ vào LEDGER, để khi ngữ cảnh bị nén hay `/clear` vẫn làm tiếp đúng chỗ.
- Khi Ctx Used vượt 60%: ghi trạng thái hiện tại vào đầu `docs/CHO_ANH.md`, rồi chỉ làm tiếp qua subagent.

## Chế độ tự chạy
- Không kết thúc bằng "anh trả lời ok là em làm". Việc làm lại được (sửa code trên nhánh làm việc, test, docs, migration chỉ soạn chưa áp) thì tự chọn phương án khuyên dùng và làm luôn, ghi lý do vào `docs/LEDGER.md`.
- Chỉ dừng cho: áp production, push/merge `main`, xoá dữ liệu thật, khoá/mật khẩu, tiền, quyết định nghiệp vụ (giá, nhóm hàng, định mức). Câu cần anh quyết thì gom vào đầu `docs/CHO_ANH.md` (đánh số, mỗi câu có phương án khuyên dùng), không dừng cả phiên, làm việc khác tiếp.
- Mỗi việc xong: test, commit, ghi LEDGER; chỉ `git push` một lần cuối mỗi đợt việc (hook pre-push mất 1-2 phút), không `sleep` chờ hook, trong lúc đó làm việc khác. Không thử lại việc cho lệnh đọc `supabase` tự chạy (đã thử 16/12, không bảo đảm lệnh ghi còn bị hỏi). Sửa giao diện thì ghi link `http://localhost:<cổng>/<trang>` (đọc cổng thật). Code chưa qua QA sạch thì không commit.
- Mỗi việc xong phải kết thúc bằng mục "XEM Ở ĐÂU": link `http://localhost:<cổng>/<trang>` đúng trang, đăng nhập vai gì, nhìn chỗ nào thấy thay đổi. Việc nào không có gì để xem thì ghi rõ "không có gì để xem vì ...". Ưu tiên việc nhìn thấy được trên giao diện.
- Việc dài giao subagent. Ctx Used vượt 60% thì ghi `docs/TIEP_TUC.md` như `/luu`.
- Mục này không nới danh sách "Việc Claude Code không được làm" và không thay đổi luật `ask`/`deny` trong `.claude/settings.json`.

## CHẾ ĐỘ TỰ CHẠY ROADMAP
- Làm lần lượt mọi việc non-prod trong `docs/ROADMAP_VAN_HANH.md` (từ P1a trở đi), không hỏi "ok" từng giai đoạn. Commit từng việc; `/luu` sau mỗi việc lớn.
- Chỉ dừng khi: cần áp prod, cần deploy, cần anh làm tay, hoặc gặp chặn thật.
- Quyết định nghiệp vụ chưa có: dùng mặc định trong roadmap, ghi "mặc định, chờ anh xác nhận" vào `docs/CHO_ANH.md`, rồi làm việc kế, không dừng.
- Quy tắc `áp prod` bằng lời anh giữ nguyên; mục này không nới "Việc Claude Code không được làm" và không đổi `.claude/settings.json`.
- Hết việc non-prod hoặc gặp chặn thật mới viết MỘT báo cáo duy nhất.
