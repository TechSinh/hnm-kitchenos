# Bao cao thay doi: Kiem tra kha dung xuat kho FEFO

## Phan he / Tep tin tac dong
- Quan tri kho: `src/features/inventory/ExportManager.jsx`

## Noi dung ky thuat thay doi
- So luong lo kha dung tren giao dien duoc tinh theo ngay xuat va lo chua het han.
- Khong cho tao phieu neu ngay xuat bi de trong.
- Cac dong trung nguyen lieu duoc gop truoc khi kiem tra ton va gui den RPC `fn_process_export`.

## Xac nhan lien thong du lieu
- RPC tiep tuc la diem ghi nhan duy nhat cho phieu xuat va khau tru ton kho FEFO.
- So luong gui len RPC da duoc tong hop theo nguyen lieu de khop voi kiem tra ton kho.
- Man hinh production doc duoc 24 phieu xuat; truy van khong tra loi loi HTTP.
- Dashboard hom nay hien doanh thu 20.000 VND, Food Cost 125% va loi nhuan uoc tinh -5.000 VND, tuong ung gia von tong hop 25.000 VND tu `total_value`.
- Khong tao hoac xoa giao dich production trong qua trinh kiem tra.

## Kiem dinh chuan V3 & An toan
- Thay doi khong them emoji, slogan hoac noi dung trang tri.
- Da bao ve thao tac khoi tao tao phieu khi thieu ngay xuat.
- Build production thanh cong.
- Man hinh xuat kho production duoc mo de nguoi dung tiep tuc kiem thu.
- ESLint khong co cau hinh ap dung cho file JSX nay; build Vite da kiem tra thanh cong.
