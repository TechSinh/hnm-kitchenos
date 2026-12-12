# HNM KitchenOS

Ứng dụng quản lý bếp và căng tin của Công ty CP TM Hoàng Nhật Minh (chuỗi F&B tại Bệnh viện Bạch Mai Ninh Bình).
Trả lời và viết comment bằng tiếng Việt. Code, tên biến, commit message bằng tiếng Anh.

## Stack
- React 18 + Vite + TypeScript (một phần còn JSX), Tailwind, TanStack Query, React Router 7.
- Supabase (chỉ một dự án production, ref `kbdiptqwriexfdmepofr`). Không còn staging.
- Deploy: Vercel, nhánh `main` là production.

## Cấu trúc cần biết
- `src/features/<module>/`: mỗi module một thư mục (inventory, pos, kitchen, clinical-meals, qa, finance, payroll, staff-management, dishes, reports, debt, dashboard, b1-routing).
- `src/components/`, `src/hooks/`, `src/lib/`, `src/services/`, `src/contexts/`: phần dùng chung.
- `supabase/migrations/`: nguồn sự thật của schema. Cần biết bảng/cột thì đọc migration liên quan, không đoán.
- `qa/`: cổng kiểm tra chất lượng (`npm run qa`).
- docs/SCHEMA.md: danh sách bảng và cột, chỉ đọc khi làm việc với database.

## Lệnh
- `npm run dev` (cổng 5173), `npm run typecheck`, `npm run lint-critical`, `npm run test`, `npm run qa:fast`.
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
