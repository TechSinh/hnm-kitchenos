# Bao cao thay doi: Tach nho goi tai ung dung

## Phan he / Tep tin tac dong
- Ung dung va dieu huong: `src/App.tsx`
- Cau hinh build: `vite.config.ts`
- Cac man hinh Excel: `src/components/ReconciliationReport.tsx`, `src/features/b1-routing/ProductionCommandCenter.jsx`, `src/features/finance/PayrollManager.jsx`, `src/features/payroll/PayrollManager.tsx`, `src/features/patients/PatientManager.jsx`, `src/features/products/ProductManager.jsx`, `src/features/staff/ImportStaffExcel.jsx`, `src/features/staff/StaffPage.jsx`, `src/features/staff/SyncExternalData.jsx`, `src/features/waste/WasteManager.tsx`
- Roadmap: `PROJECT_ROADMAP.md`

## Noi dung ky thuat thay doi
- Chuyen cac trang duoc khai bao trong `App.tsx` sang `React.lazy` va hien thi trang thai cho tai qua `Suspense`.
- Cau hinh cac vendor chunk rieng cho React, router, Supabase, bieu do va Excel.
- Thay import tinh `xlsx` bang `await import('xlsx')` tai thao tac doc/ghi bang tinh; cac man hinh khong dung Excel khong can tai chunk nay.
- Bao dam loi xuat Excel duoc hien thi ro rang ca khi gia tri nem ra khong phai doi tuong `Error`.
- Cap nhat trang thai hang muc Code Splitting trong roadmap sau khi xac nhan build.

## Xac nhan lien thong du lieu
- Thay doi chi anh huong cach tai code tren trinh duyet; khong thay doi schema, RPC, du lieu, hay luong dong bo giua lam sang, POS, B1, BOM, kho, tai chinh va nhan su.
- Cac route tiep tuc su dung cung component, bao ve route va nguon du lieu nhu truoc; thao tac Excel van tai thu vien khi duoc goi.

## Kiem thu va vi du de hieu
- `npm run build -- --outDir <thu-muc-tam>`: thanh cong; output ghi nhan entry `index` 77.41 kB, `react-vendor` 142.38 kB, `router` 22.41 kB, `supabase` 227.07 kB, `charts` 424.79 kB va `excel` 429.02 kB. Khong co chunk vuot 500 kB va khong con canh bao kich thuoc chunk lon.
- Vi du da mo va kiem tra tren web local: vao `http://127.0.0.1:5173/waste` (menu **Hao hụt / Waste**), xac nhan tieu de **Giám sát Hao hụt** va nut **Xuất Excel**. Tab Network truoc khi bam khong co request chua `xlsx`/`excel`; sau khi bam, trinh duyet tai `node_modules/.vite/deps/xlsx.js`, xac nhan dynamic import chi xay ra khi dung Excel. Handler tao ten file `Bao_cao_hao_hut_<ngay_loc>.xlsx`; trinh duyet tich hop khong tra su kien download de xac nhan file da luu, nen can doi chieu tai may nguoi dung khi chay thu.
- Luu y: `ReconciliationReport.tsx` chi co khai bao component va khong duoc import/mount trong `src`; khong dung man hinh nay lam vi du thao tac. Man that dang duoc chay va kiem tra la `/waste`.
- `npx tsc -b --pretty false`: chua thanh cong do cac loi type-check ton tai tren nhieu phan khac cua du an, gom import JSX khong co khai bao module, loi kieu du lieu Payroll/Warehouse va cau hinh `vite.config.ts`. Cac loi `unknown` trong hai handler xuat Excel vua sua da duoc bao ve kieu; khong mo rong pham vi sang cac loi khong lien quan.
- ESLint kiem tra co muc tieu tren cac tep TypeScript vua doi bao cao 15 loi va 3 canh bao o cac hook va kieu du lieu, khong nam tai cac dong dynamic import/handler vua sua; rieng `src/App.tsx` da pass sau khi loai hai khai bao lazy khong co route su dung.
- `git diff --check`: khong phat hien loi dinh dang.
- Da mo route `/waste` tren trinh duyet tich hop va quan sat request dynamic `xlsx`; khong tao hay sua du lieu Supabase.

## Kiem dinh chuan V3 & An toan
- Khong thay doi giao dien nghiep vu, bao cao in, hoac quy tac phan quyen; khong them emoji hay khau hieu.
- Chi xac nhan build frontend; chua xac nhan bang staging/production.
