# Bao cao thay doi cau hinh he thong

## Ket qua
- Xac nhan production co bang `public.system_settings` voi ban ghi cau hinh id = 1.
- Bo sung RLS va phan quyen truy cap cho trang Settings.
- Tai khoan `authenticated` duoc quyen doc va cap nhat cau hinh.
- Chi tai khoan co role `ADMIN` duoc cap nhat cau hinh.
- Seed ban ghi mac dinh neu chua ton tai.

## Nghiem thu
- Migration: `supabase/migrations/20261109000000_system_settings_access.sql`
- Chay migration tren production va kiem tra policy sau khi ap dung.
