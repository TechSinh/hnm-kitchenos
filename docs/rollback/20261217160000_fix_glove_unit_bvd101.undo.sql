-- Hoàn tác 20261217160000_fix_glove_unit_bvd101: trả lại giá trị sai cũ `ươ` (chỉ để quay lại đúng trạng thái trước; không nên dùng).
update public.hnm_ingredients set unit = 'ươ' where ingredient_id = 'BVD101' and unit = 'đôi';
