-- Hoàn tác 20261216160000: chỉ gỡ hàm. Dữ liệu đã nhập bằng hàm (BOM nháp, giá, phiếu cân, ghép tên) KHÔNG bị xoá.
drop function if exists public.fn_import_recipe_norms(jsonb, boolean);
drop function if exists public.fn_norm_recipe_unit(text);
