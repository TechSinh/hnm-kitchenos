# Bao cao thay doi: Kiem tra hop dong PO va cong no phai tra

## Phan he / Tep tin tac dong
- Chuoi cung ung va tai chinh: `supabase/migrations/20261107120000_supplier_contract_po_payables.sql`
- Giao dien nhan PO: `src/features/po/PurchaseOrderManager.jsx`
- Doi soat cong no: `src/features/debt/DebtReconciliation.jsx`
- Quan ly gia hop dong NCC: `src/features/po/PurchaseOrderManager.jsx`

## Noi dung ky thuat thay doi
- Tao bang `confidential_supplier_contracts` voi RLS gioi han doc cho ADMIN/WAREHOUSE; thu hoi quyen ghi truc tiep va chi cho phep tao qua RPC.
- RPC `fn_create_supplier_contract` kiem tra ADMIN, nha cung cap/du lieu dau vao, khoa idempotency va khoang hieu luc khong chong lan; khoa dong advisory de tranh hai giao dich dong thoi tao gia bi trung.
- Chan chot nhan PO neu don gia khac hop dong dang hieu luc.
- Ghi nhan doi chieu gia hop dong/lich su vao `supplier_payables` khi PO chuyen sang trang thai nhan hang.
- Bao dam moi PO chi tao mot cong no bang unique `po_id` va `ON CONFLICT DO NOTHING`.
- Khong tao cong no cho PO rong/co tong gia tri khong hop le.
- Them `receipt_idempotency_key` cho PO; frontend dung khoa on dinh theo PO de retry khong tao lai lo hoac cong no.
- Ghi `source_po_id` tren lo nhap PO de tinh cong no theo so luong/gia thuc nhan, khong tinh theo so luong dat.
- Man hinh doi soat cong no doc `supplier_payables`, loai PO da co cong no moi khoi tong PO cu de tranh tinh trung; cac PO chua co ban ghi cong no tiep tuc tinh theo du lieu PO hien co.
- Chi tinh PO da nhan hang (`RECEIVED`, `COMPLETED_IMPORT`, `COMPLETED`); PO `DRAFT`/`SENT` khong tao cong no tren bao cao.
- Kiem tra lai so tien thanh toan o handler, chan so tien khong hop le hoac vuot cong no con lai; khong chi dua vao gioi han `max` tren input.
- Them cua so quan ly gia hop dong tren man hinh PO, chi Admin thay/moi tao duoc; du lieu doc tu bang co RLS, chon NCC/nguyen lieu, ngay hieu luc va don gia; khong sua/xoa lich su gia da ghi.
- Chan tao hop dong neu ky hieu luc trung voi mot hop dong hien co cho cung NCC/nguyen lieu; vo hieu nut luu neu khong doc duoc danh sach de tranh bo qua kiem tra trung.
- Ghi gia hop dong qua RPC co idempotency key on dinh trong lan gui, khong ghi bang truc tiep tu frontend.
- Neu migration chua duoc ap dung, man hinh hien canh bao ro rang va tam thoi dung cach tinh PO cu; cac loi truy cap bang khac van duoc bao loi.
- Khong backfill cac PO cu va khong ap dung migration vao production trong buoc nay.

## Xac nhan lien thong du lieu
- Trigger doc `purchase_order_details`, `purchase_orders`, `supplier_prices`, `inventory_batches`; chi nhan PO khi so luong thuc nhan khop so luong PO va tao cong no theo lo nhap.
- Production chi duoc kiem tra schema khong lay dong du lieu: projection can thiet tren `purchase_orders`, `purchase_order_details` va `supplier_prices` tra HTTP 200; bang contract chua ton tai.
- Du lieu cong no moi duoc noi vao man hinh doi soat; PO cu khong duoc backfill va tiep tuc dung gia tri PO hien co.
- Can review migration va ap dung vao staging truoc khi kiem thu luong PO.

## Vi du kiem thu staging

Chi su dung nha cung cap, nguyen lieu va PO gia lap tren staging; khong chay cac thao tac ghi duoi day tren production.

1. **Gia hop dong khop:** Tao hop dong cho nguyen lieu `TEST-RICE`, gia 25.000 VND/kg; tao PO 10 kg voi don gia 25.000 VND/kg. Nhan du 10 kg. Ket qua mong doi: PO `RECEIVED`, 1 lot ton kho, 1 payable 250.000 VND, trang thai kiem tra gia `VERIFIED`.
2. **Gia hop dong lech:** Giu hop dong 25.000 VND/kg nhung tao PO 10 kg gia 25.500 VND/kg. Nhan hang phai that bai; PO giu nguyen trang thai `SENT`, khong them lot va khong tao payable.
3. **Lech lich su gia:** Khong co hop dong; gia PO 25.500 VND/kg, gia lich su gan nhat 25.000 VND/kg. Nhan hang thanh cong va tao payable 255.000 VND voi `HISTORY_VARIANCE`.
4. **Idempotency:** Goi lai thao tac nhan PO da thanh cong voi cung key `purchase-order-receive:<po_id>`. Ket qua mong doi: tra lai cung PO, so lot va payable khong tang. Goi lai voi key khac khong duoc tao them ton kho.
5. **Doi soat va thanh toan:** PO `DRAFT` va `SENT` khong lam tang tong no; PO `RECEIVED` 250.000 VND duoc tinh mot lan. Ghi nhan thanh toan 100.000 VND thi con no 150.000 VND; thu gui 150.001 VND phai bi chan o giao dien.
6. **Quyen truy cap:** `ADMIN` va `WAREHOUSE` doc duoc payable theo RLS; tai khoan khong duoc cap quyen khong doc duoc bang. Chi `ADMIN` thay va thuc hien thao tac thanh toan trong giao dien.
7. **Quan ly hop dong:** Dang nhap `ADMIN`, tao hop dong `TEST-RICE` cho nha cung cap thu nghiem, don gia 25.000 VND/kg, hieu luc tu ngay hien tai; tao lan hai cho cung NCC/nguyen lieu voi khoang ngay chong lan thi giao dien va RPC phai chan. Tai khoan khong phai Admin khong thay nut quan ly; thu goi RPC truc tiep phai bi tu choi.
8. **Ngay hieu luc:** Tao hop dong voi ngay ket thuc truoc ngay bat dau thi form tu choi; tao hop dong ket thuc 31/12/2026 thi PO dat trong khoang duoc doi chieu, PO dat ngoai khoang khong duoc xem la co hop dong dang hieu luc.
9. **Retry tao hop dong:** Gui lai RPC voi cung khoa va cung payload thi nhan lai cung `contract_id`, khong them ban ghi; dung lai khoa do voi gia/ky han khac thi RPC tu choi.

## Kiem dinh chuan V3 & An toan
- Du lieu don gia hop dong va cong no co RLS; khong ghi du lieu production.
- Build ung dung thanh cong; migration chua duoc ap dung va chua duoc chay tren PostgreSQL staging (local PostgreSQL tai cong 54322 khong ket noi duoc; khong chay tren remote).
- Bao cao khong them emoji, slogan hoac noi dung trang tri.
