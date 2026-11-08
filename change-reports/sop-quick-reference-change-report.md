# Bao cao thay doi: Tra cuu nhanh tai lieu SOP tai B1 va CCP

## Phan he / Tep tin tac dong
- Tai lieu va Bep B1: `src/components/SopQuickReference.jsx`, `src/features/b1-routing/ProductionCommandCenter.jsx`
- Tai lieu va QA: `src/features/qa/CCPMonitor.jsx`

## Noi dung ky thuat thay doi
- Tao component dung chung doc `hnm_documents_repository` (khong phai bang `documents`), loc tai lieu QT/HD da duyet (`Approved`/`Đã duyệt`) va ngay hieu luc khong nam trong tuong lai.
- Hien ma, ten, loai, phien ban, ngay hieu luc; mo tep tai lieu trong tab moi neu co `file_url`, hoac hien doan noi dung khi chi co van ban.
- Co trang thai dang tai, loi tai co the thu lai, va trang thai chua co tai lieu.
- Chen khoi tra cuu vao man hinh Dieu hanh nau Bep B1 va Giam sat CCP. Khong thay doi schema hay du lieu van hanh.

## Xac nhan lien thong du lieu
- Dau vao la tai lieu QT/HD trong `hnm_documents_repository`; dau ra la tra cuu cho nhan vien ngay tai man hinh B1 va CCP.
- Tai lieu nhap, chua duyet hoac chua den ngay hieu luc khong hien thi. Khong tao/sua du lieu Supabase.

## Vi du kiem thu de hieu

Dung tai khoan Admin trong **Quan ly Tai lieu**, tao van ban:
- Ma: `QT.TEST.BEP`
- Ten: `Quy trinh tiep nhan nguyen lieu thu nghiem`
- Loai: `QT (Quy trình)`
- Phien ban: `V1.0`
- Trang thai: `Approved` (Da duyet)
- Ngay hieu luc: hom nay hoac ngay truoc do
- Tep: tai len mot PDF thu nghiem

Sau khi bam **Luu**, mo **Dieu hanh nau Bep B1** va **Giam sat CCP**, bam **Lam moi** o khung Tai lieu QT/HD. Ky vong thay `QT.TEST.BEP` va bam nut mo de xem PDF. Doi trang thai van ban thanh `Draft`: tai lieu khong con xuat hien. Tao mot ban `Approved` co ngay hieu luc ngay mai: ban do cung chua hien thi cho den ngay hieu luc.

Neu khung hien thong bao khong tai duoc tai lieu, kiem tra bang `hnm_documents_repository` co the doc boi tai khoan dang nhap va trang thai/chinh sach RLS cua du lieu; khong bo loc de hien tai lieu nhap.

## Kiem dinh chuan V3 & An toan
- Giao dien theo mau xanh y te, khong them emoji hay khau hieu.
- Build ung dung thanh cong voi output tach rieng; co canh bao bundle JavaScript lon hon 500 kB.
- Chua kiem tra tren Supabase staging; khong co thao tac ghi du lieu production.
