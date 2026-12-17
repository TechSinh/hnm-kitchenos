-- T-0196: BVD101 (Găng tay y tế không bột) có đơn vị gõ sai `ươ`; anh Sinh xác nhận 2026-12-17: đúng là `đôi`.
-- Chỉ đổi khi còn đúng giá trị sai (chạy lặp không đổi thêm). Hoàn tác: docs/rollback/20261217160000_fix_glove_unit_bvd101.undo.sql

update public.hnm_ingredients set unit = 'đôi' where ingredient_id = 'BVD101' and unit = 'ươ';
