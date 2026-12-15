# Bộ biểu mẫu thu thập dữ liệu (T-0082)

Tạo lại bằng: `python -I scripts/build-bieumau.py`. Kiểm bằng: `python -I -m unittest discover -s scripts -p "test_bieumau.py"` và `node --test src/features/payroll/salaryScaleImport.test.mjs`.

| File | Ai điền | Nhập vào phần mềm? |
|---|---|---|
| `01_KHO_NHAP_TON_15SKU.xlsx` | Thủ kho | Không (thu thập, người nhập tay) |
| `02_BEP_DINH_MUC_5MON.xlsx` | Bếp trưởng, kế toán duyệt | Không |
| `03_BEP_DOI_CHIEU_14NGAY.xlsx` | Thủ kho, bếp trưởng | Không |
| `04_NHANSU_BAC_LUONG.xlsx` | Nhân sự/kế toán | Có: sheet "Nhập phần mềm" (đọc bởi `salaryScaleImport.mjs`) |
| `05_NHANSU_BANG_LUONG_THANG.xlsx` | Nhân sự/kế toán | Có: sheet "Nhập phần mềm" (đọc bởi `ImportStaffExcel.jsx`) |
| `06_KETOAN_HOA_DON_BENH_VIEN.xlsx` | Kế toán | Không (form nhập hóa đơn chỉ có 3 trường) |
| `07_KETOAN_CONG_NO_NHA_CUNG_CAP.xlsx` | Kế toán | Không (công nợ tính từ PO và thanh toán) |

Quy ước: dòng xám là ví dụ; ô xanh nhạt là công thức (khóa); ô tiền gõ số thuần. Bộ đọc của phần mềm chỉ lấy **sheet đầu tiên**, nên 2 file nhân sự để "Nhập phần mềm" đứng đầu. Quy ước hao hụt ở file 02 và ngưỡng khớp 95% ở file 03 cần kế toán xác nhận.

**Không commit file đã điền số liệu lương thật.** Điền xong thì lưu ngoài thư mục này.
