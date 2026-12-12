# Sổ tay: sao lưu và thử khôi phục (một trang)

Mục tiêu: trước khi nhập dữ liệu pilot, có bản sao lưu tự động và đã chứng minh khôi phục được.
Người thực hiện: người dùng (cần quyền Supabase Dashboard). Claude không tự bật/khôi phục trên production.

## A. Bật sao lưu tự động (một lần)
1. Supabase Dashboard → project `kbdiptqwriexfdmepofr` → Database → Backups.
2. Ghi lại: gói đang dùng có **Daily backups** hay **PITR** không, và thời gian giữ (ngày). CHƯA XÁC MINH cho tới khi anh ghi vào đây: `_____`.
3. Nếu gói không có PITR: tối thiểu có daily backup. Nếu không có cả hai: dừng pilot, báo Claude để cân nhắc xuất dump định kỳ.

## B. Thử khôi phục (làm 1 lần trước pilot, rồi mỗi quý)
1. Tạo project Supabase tạm (tên `hnm-restore-test`), KHÔNG đụng project production.
2. Khôi phục bản sao lưu gần nhất vào project tạm (Dashboard → Backups → Restore, hoặc `supabase db dump` + `psql`).
3. Kiểm trên project tạm, ghi số thật:
   - Số bảng: `select count(*) from information_schema.tables where table_schema='public';` = `____`
   - Số dòng 3 bảng lõi (ingredients, inventory_batches, sales_transactions) = `____ / ____ / ____`
   - Mới nhất của `supabase_migrations.schema_migrations` = `____`
4. So khớp với production (cùng truy vấn). Chênh lệch giải thích được (dữ liệu phát sinh sau thời điểm sao lưu) → ĐẠT.
5. Xóa project tạm. Ký nhận: người thực hiện `____`, ngày `____`, kết quả ĐẠT / KHÔNG ĐẠT.

## C. Điều kiện cho phép nhập dữ liệu pilot
- [ ] Mục A đã ghi rõ gói và thời gian giữ
- [ ] Mục B ĐẠT, có ký nhận
- [ ] Ghi kết quả vào `docs/LEDGER.md`
