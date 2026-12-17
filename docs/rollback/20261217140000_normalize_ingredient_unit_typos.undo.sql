-- Hoàn tác 20261217140000: gỡ trigger và hàm. Hai dòng đã sửa (`Qủa`->`Quả`, `cai`->`cái`) KHÔNG trả lại lỗi gõ cũ.
drop trigger if exists trg_normalize_ingredient_unit on public.hnm_ingredients;
drop function if exists public.fn_normalize_ingredient_unit();
