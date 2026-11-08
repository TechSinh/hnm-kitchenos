# Bao cao thay doi: Chuan hoa ban in A4 bien ban kiem tra

## Phan he / Tep tin tac dong
- QA - Kiem tra & Ky luat: `src/features/qa/InspectionAndPenalty.jsx`
- Nhan su - Tuyen dung: `src/features/hr/RecruitmentManager.jsx`
- QA - Khao sat Hai long: `src/features/qa/SatisfactionSurvey.jsx`
- Roadmap: `PROJECT_ROADMAP.md`

## Noi dung ky thuat thay doi
- Dat trang in A4 doc, le trai 30 mm va cac le con lai 20 mm.
- Dat font Times New Roman, co chu than 12 pt, tieu de 13 pt va line-height 1.15.
- Sua loi bao boc: khung modal ban in nam trong `.no-print`, khien noi dung cung bi an khi trinh duyet in. Chuyen sang id `print-modal`, chi an thanh dieu khien khi in va giu vung bien ban hien thi.
- Reset vi tri, kich thuoc, padding va nen overlay tren media print de noi dung nam trong vung giay; an UI ben ngoai bien ban.
- Gan handler cho nut `In Phiếu` tren route Tuyen dung (nut truoc do khong co `onClick`), mo phieu danh gia phong van va cho phep in A4 theo cung le hanh chinh.
- Tao bang tieu chi danh gia, khu vuc nhan xet, ket luan va chu ky; chi doc thong tin ung vien hien co, khong thay doi ho so.
- Gioi han ban in ma QR Khao sat vao mot trang A4, an menu ERP va cac nut dieu khien de khong in lan giao dien.

## Xac nhan lien thong du lieu
- Dau vao van la bien ban va thong tin nhan su doc tu man QA; dau ra la ban in de ky/xac nhan.
- Khong thay doi schema, RPC, quyen truy cap hay du lieu van hanh. Khong ghi du lieu Supabase.
- Tuyen dung doc ho so tu `hnm_candidates` va ten vi tri tu `campaign`; phieu in khong ghi ket qua danh gia, khong tu dong cap nhat trang thai hay bang luong.
- Khao sat in URL cong khai `/survey`; khong thay doi noi dung, cau hinh hay luong ghi nhan phan hoi.
- Chua thay doi cac quy trinh HD A2/A3; hang muc tong the van dang thuc hien.

## Kiem thu va vi du de hieu
- `npm run build -- --outDir <thu-muc-tam>`: thanh cong.
- `git diff --check`: sach.
- Da mo web local tai `http://127.0.0.1:5173/qa-inspection`, chon nut **In Biên bản** cua mot dong co san va bat print media trong trinh duyet, khong tao hay sua ban ghi.
- Xac nhan bang computed style: `#print-modal` va `#printable-area` hien thi; nut dieu khien co `display:none`; font la Times New Roman, co chu than `16px` (12 pt), line-height `18.4px` (1.15). CSS `@page` dat A4 doc va margin `20mm 20mm 20mm 30mm`.
- Da mo route `http://127.0.0.1:5173/recruitment`, bam `In Phiếu` tren ho so san co va bat print media. Xac nhan phieu `#candidate-print-area` hien thi, nut dieu khien bi an, Times New Roman 12 pt va line-height 1.15; thao tac chi mo ban xem truoc, khong ghi du lieu.
- Da mo route `http://127.0.0.1:5173/qa-survey`, bam **In mã QR Khảo sát** va bat print media. Xac nhan vung QR hien thi tren nen trang, modal la block, cac nut dieu khien bi an va co QR SVG.
- `npm run build -- --outDir <thu-muc-tam>`: thanh cong sau khi them phieu danh gia; `git diff --check`: sach.
- Khong chia se thong tin nhan su tu ban ghi duoc dung de kiem tra. Chua tao du lieu thu tren Supabase.
- Cac file `.jsx` hien khong nam trong pham vi ESLint config; build va computed-style tren browser da xac nhan hien thi, nhung chua in vat ly/PDF de kiem tra pagination dau ra.

## Kiem dinh chuan V3 & An toan
- Muc tieu font, le va kho giay A4 theo chuan hanh chinh da duoc dua vao CSS `@media print`.
- Khong them emoji, slogan, schema hay endpoint moi.
