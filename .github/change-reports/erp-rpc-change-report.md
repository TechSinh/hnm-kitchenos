# Bao cao hoan thien gia von xuat kho ERP

## Da thuc hien
- Da chuan hoa ngay tai chinh theo gio dia phuong Viet Nam.
- Da nghiem thu `/finance` hien gia von 25,000 VND ngay 07/11/2026.
- Da bo sung du lieu gia von fallback de bao cao van hoat dong khi RPC tai chinh chua duoc PostgREST tra ve.
- Da sua FEFO chi chan nguon luc theo tong ton kha dung, khong chan vi cung co lo het han.
- Da dong bo RPC xuat kho voi UUID va khoa chinh `export_id`.
- Da nghiem thu gia von FEFO: phieu `PX-261107-782952` co `total_value = 25,000 VND`.
- Da chuan hoa ngay giao dich theo gio dia phuong Viet Nam cho phieu nhap/xuat.
- Da sua giao dien nhap kho de khong truy van cot `item_code` khong ton tai tren production.
- Da dong bo ham nhan nguyen lieu voi UUID va cac truong bat buoc cua schema production.
- Da sua trigger dong bo ten nguyen lieu de khong tham chieu cot khong ton tai.
- Da nghiem thu nhap thanh cong lo `LOT-NGHIEMTHU-003`, 1 kg Gạo tẻ, ngay het han 31/12/2027.
- Da ap dung migration `20261107004100_export_cogs.sql`.
- Ham `fn_process_export` luu `total_value` theo gia nhap thuc te cua cac lo FEFO.
- Da ap dung migration bo sung quyen `fn_financial_summary` va `fn_process_export`.
- Lint va production build da dat ket qua thanh cong.

## Van de kiem tra
- Supabase CLI truy van truc tiep bat loi phan quyen cho ham tai chinh. ACL production da co quyen cho `postgres`, `authenticated` va `service_role`.
- Trinh duyet dang dang nhap se kiem tra ham thong qua PostgREST/role `authenticated`.

## Buoc tiep theo
- Xuat kho mot phieu kiem thu qua giao dien `/export`.
- Xac nhan `total_value`, thu tu FEFO, ton tong va bao cao `/finance`.
