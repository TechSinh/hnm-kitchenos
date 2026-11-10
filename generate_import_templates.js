import * as XLSX from 'xlsx';
import fs from 'fs';

const wb = XLSX.utils.book_new();

// 1. HƯỚNG DẪN
const huongDanData = [
    ["QUY TRÌNH NHẬP DỮ LIỆU LÊN HỆ THỐNG HNM-KITCHENOS"],
    [""],
    ["Bước 1: Chỉ nhập vào các Sheet có sẵn. KHÔNG đổi tên cột, không gộp ô."],
    ["Bước 2: Cột tiền tệ ghi số (VD: 15000000). Cột ngày tháng ghi dạng YYYY-MM-DD."],
    ["Bước 3: Lưu file dạng CSV UTF-8 (Comma delimited) để không lỗi font."],
    ["Bước 4: Test 5 dòng đầu tiên trước khi nhập toàn bộ file lớn."],
    [""],
    ["QUY TẮC ĐẶT MÃ BẮT BUỘC (KHÔNG ĐƯỢC TRÙNG LẶP):"],
    ["   - Nguyên liệu: Bắt đầu bằng NL_ (VD: NL_THIT_HEO, NL_GAO_TE)"],
    ["   - Món ăn: Bắt đầu bằng MON_ (VD: MON_COM_THIT, MON_CANH_RAU)"],
    ["   - Nhà cung cấp: Bắt đầu bằng NCC_ (VD: NCC_001)"],
    ["   - Nhân sự: Bắt đầu bằng NV_ (VD: NV_001)"],
    [""],
    ["LƯU Ý: Các giao dịch hàng ngày (Bán hàng, Chấm công, QA) nên nhập trên phần mềm, không dùng Excel."]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(huongDanData), "0. HƯỚNG DẪN");

// 2. NHÀ CUNG CẤP
const nccData = [
    ["Mã NCC *", "Tên NCC *", "Mã Số Thuế", "Người Liên Hệ", "Số Điện Thoại", "Địa Chỉ"],
    ["NCC_001", "Công ty Thực phẩm sạch", "0101234567", "Nguyễn Văn A", "0987654321", "Hà Nội"]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(nccData), "1. Nha_Cung_Cap");

// 3. NGUYÊN LIỆU (Dùng tiền tố NL_)
const nlData = [
    ["Mã Nguyên Liệu *", "Tên Nguyên Liệu *", "Đơn Vị Tính *", "Quy Cách Đóng Gói", "Tỷ Lệ Thu Hồi (%)", "Hao Hụt Cho Phép (%)"],
    ["NL_THIT_HEO", "Thịt nạc vai", "kg", "Bao 10kg", "95", "2"],
    ["NL_GAO_TE", "Gạo tẻ", "kg", "Bao 25kg", "100", "0"]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(nlData), "2. Nguyen_Lieu");

// 4. NHÂN SỰ (Dùng tiền tố NV_)
const nsData = [
    ["Mã Nhân Viên *", "Họ Và Tên *", "Phòng Ban", "Chức Vụ (Mã MTCV)", "Số Điện Thoại", "Lương Cơ Bản"],
    ["NV_001", "Trần Thị Bếp", "Bộ phận Bếp", "BEP_TRUONG", "0912345678", "15000000"]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(nsData), "3. Nhan_Su");

// 5. CÔNG THỨC MÓN ĂN (Món ăn dùng MON_, Nguyên liệu dùng NL_)
const bomData = [
    ["Mã Món *", "Tên Món *", "Mã Nguyên Liệu *", "Định Lượng 1 Suất (gram/ml) *"],
    ["MON_COM_THIT", "Cơm thịt kho", "NL_THIT_HEO", "100"],
    ["MON_COM_THIT", "Cơm thịt kho", "NL_GAO_TE", "150"]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(bomData), "4. Cong_Thuc_BOM");

// 6. THỰC ĐƠN BỆNH LÝ (Món ăn dùng MON_)
const thucDonData = [
    ["Ngày *", "Khung Bữa *", "Mã Món *", "Mã Chế Độ Ăn (SABL)"],
    ["2026-11-10", "Sáng", "MON_COM_THIT", "BT01"],
    ["2026-11-10", "Trưa", "MON_COM_THIT", "DD01"]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(thucDonData), "5. Thuc_Don");

// 7. PHIẾU NHẬP KHO (Nguyên liệu dùng NL_)
const nkData = [
    ["Mã Phiếu *", "Ngày Nhập *", "Mã NCC *", "Mã Nguyên Liệu *", "Số Lượng *", "Đơn Giá *", "Số Lô", "Hạn Sử Dụng"],
    ["PN_001", "2026-11-10", "NCC_001", "NL_THIT_HEO", "50", "105000", "LO_01", "2026-12-31"]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(nkData), "6. Phieu_Nhap_Kho");

// 8. PHIẾU XUẤT KHO (Nguyên liệu dùng NL_)
const xkData = [
    ["Mã Phiếu *", "Ngày Xuất *", "Mã Nguyên Liệu *", "Số Lượng *", "Bộ Phận Nhận", "Lý Do Xuất"],
    ["PX_001", "2026-11-10", "NL_THIT_HEO", "10", "Bộ phận Bếp", "Nấu ca trưa"]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(xkData), "7. Phieu_Xuat_Kho");

// 9. QA KIỂM THỰC (Món ăn dùng MON_)
const qaData = [
    ["Ngày *", "Mã Món *", "Nhiệt Độ Tâm (C) *", "Đánh Giá Cảm Quan", "Người Kiểm Tra *"],
    ["2026-11-10", "MON_COM_THIT", "75", "Đạt", "Nguyễn Văn QA"]
];
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(qaData), "8. QA_Kiem_Thuc");

// Xuất file với tên tự động thêm ngày giờ
const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const fileName = `HNM_Import_Templates_Full_${dateStr}.xlsx`;

const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });
fs.writeFileSync(fileName, buffer);
console.log(`✅ Đã tạo thành công file mẫu: ${fileName}`);