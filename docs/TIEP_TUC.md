# TIẾP TỤC (cập nhật 2026-12-25, nhánh `ci-qa-gate-verify`)

## ĐÃ XONG
- Mọi migration trong `supabase/migrations/` đã áp production (T-0215..T-0219). `supabase migration list --remote`: 170 version, 0 lệch. Max `20261218100000`.
- `npm run qa:fast` 5/5 XANH. Backup chưa nén: `C:\HNM_Backups\2026-12-25` (T-0220).

## ĐANG DỞ
- Không có trong git. Việc ngoài quyền em: nén zip mật khẩu, deploy Vercel, quyết định nghiệp vụ.

## BƯỚC TIẾP
- Anh nén zip (xem ANH PHẢI LÀM), rồi deploy Vercel. Sau deploy: mở production thử màn quy đổi g/kg, số suất, kiosk bàn giao.

## CHƯA XÁC MINH
- Chưa gọi thật các hàm kiosk/ward handover/`fn_create_dish_bom`/`fn_allocate_requisitions` trên production; chưa bấm thử giao diện production.
- Backup 25/12 chưa nén, chưa thử khôi phục. Undo của các migration chưa chạy.
- Undo `20261217100000` không khôi phục chính xác (không có ảnh chụp 28 dòng gia vị trước khi đổi).
- Chưa rà các test khác có ngày cứng. Đối chiếu mã vạch chưa làm.

## ANH PHẢI LÀM
1. Nén zip: dán vào PowerShell `cd "C:\Users\ANH SINH RAU\Downloads\Documents\Desktop\hnm-kitchenos"; powershell -NoProfile -ExecutionPolicy Bypass -File scripts\backup-prod.ps1 -ZipOnly -RemovePlain`, gõ mật khẩu 2 lần rồi nhập lại để kiểm.
2. Deploy Vercel trên dashboard.
3. Trả lời T-0204, T-0208, T-0205 ở đầu `docs/CHO_ANH.md`; cho biết món nào dùng nguyên liệu tính chai/gói/hộp.
4. Mã vạch: chép bản kế toán điền vào `C:\Users\ANH SINH RAU\tmp\MA VACH DUET\` rồi nhắn "có file".
