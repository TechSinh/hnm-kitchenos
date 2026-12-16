# TIẾP TỤC (ghi bởi /luu, 2026-12-16)

Nhánh đang làm: `menu-reform-preview` (chỉ local, CHƯA push, CHƯA merge; cây làm việc sạch lúc lưu). Nhánh gốc `ci-qa-gate-verify` đã push đến `80d525dd`.

## ĐÃ XONG
- Hội đồng 5 chuyên gia (subagent, chỉ đọc code) rà menu/ERP: `docs/DE_XUAT_CAI_TO.md`, `docs/HUONG_DAN_SU_DUNG.md`, tóm tắt đầu `docs/CHO_ANH.md` (T-0142, đã push lên `ci-qa-gate-verify`, commit `80d525dd`).
- Menu v3 (10 nhóm theo quy trình, đổi tên lời thường, giữ nguyên path và quyền): `e8f0751a`. Kiểm: diff tập path cũ/mới rỗng, `npm run typecheck` sạch, vitest menu 31 đạt, `npm run qa:fast` 5/5 XANH, Playwright admin 87/87 trang.
- Trang chủ theo vai (`src/features/dashboard/RoleHome.tsx`, `roleHomeConfig.ts` + test, route `/overview` trong `src/App.tsx`): `7b9d188b`. Kiểm: typecheck, test, `qa:fast` 5/5, Playwright 8 vai khổ 390x844.
- 6 tài khoản mẫu local (kho/thungan/ketoan/quanly/qa/giaohang `@local.test`, cộng `admin@hnm.vn`) trong `scripts/dev-local.mjs`: `1aaac994`. Mật khẩu chung local `Local#Preview1`.
- `npm run dev:tailscale` (`scripts/dev-tailscale.mjs`, cổng 5175, chỉ gắn địa chỉ Tailscale `100.89.34.36`): `06f0951f`. Kiểm: `tailscale status/ping`, `netstat`, Playwright đăng nhập qua địa chỉ Tailscale.
- Sổ LEDGER: T-0141 (đã push), T-0142 (đã push), T-0143, T-0144 (local, trong `5f9a10ac`, `953dfe59`).

## ĐANG DỞ
- Không có file code dở. Tiến trình nền do em khởi động: `npm run dev:tailscale` (Vite 5175) vẫn chạy; Vite 5174 cũ không phải của em.
- Điều tra "tài khoản kho như admin" xong phần chẩn đoán, CHƯA sửa code (chờ anh duyệt).

## BƯỚC TIẾP
- Sửa lỗi lộ bảng tổng quan: `src/App.tsx` route `/overview` và index (`RoleHome`) đang cho mọi vai thấy `ExecutiveDashboard` (doanh thu, lợi nhuận). Đề xuất: bọc `/overview` bằng `ProtectedRoute allowedRoles={['ADMIN','MANAGER','FINANCE']}`; bỏ link "Xem bảng tổng quan" ở `src/features/dashboard/RoleHome.tsx` cho vai khác; VIEWER hiện thông báo thay vì bảng doanh thu. Chỉ làm sau khi anh trả lời "ok". Sau đó thử lại bằng Playwright kho, quanly, thungan trên 5175.

## CHƯA XÁC MINH
- Chưa mở từ iPhone thật. Tường lửa Windows hồ sơ Public bật, luật `Tailscale-In` chỉ áp Domain,Private; lệnh đọc hồ sơ mạng bị chặn nên chưa biết cổng 5175 có vào được không.
- Lỗ hổng bảng tổng quan có trên bản chính hay không (code nhánh `ci-qa-gate-verify` có trang chủ cũ không giới hạn vai); dữ liệu bản thật có hiện cho kho hay không phụ thuộc RLS thật, chưa truy vấn production.
- Thử ghi bằng quyền kho vào bảng lương/nhà cung cấp bị chặn, nên chỉ có kết quả đọc `pg_policies` local (`user_roles` chỉ có policy đọc của chính mình).
- Phần lớn nhận định của chuyên gia (đánh dấu ◇ trong `docs/DE_XUAT_CAI_TO.md`) chưa tự kiểm: tên bảng PO vs công nợ, khóa kỳ ở DB, trừ kho hai cơ chế...
- Chưa chạy lại cả `npm run dev:local` từ đầu với danh sách tài khoản mới.
- Docker mở cổng Supabase local 54321-54323 ở `0.0.0.0` (Wi-Fi nhà chạm được, dữ liệu thử).

## ANH PHẢI LÀM
1. Trả lời "ok" nếu đồng ý cách sửa lỗ hổng bảng tổng quan ở BƯỚC TIẾP.
2. Chốt ba quy định nghiệp vụ (`docs/CHO_ANH.md`): ai duyệt PO và lương, ngưỡng lệch tiền ca, ai mở lại kỳ đã khóa.
3. Thử mở `http://100.89.34.36:5175/` trên iPhone (bật Tailscale) và báo em mở được hay không.
4. Quyết có đưa `menu-reform-preview` vào `ci-qa-gate-verify` để deploy hay không (em không tự làm; chưa push nhánh này).
