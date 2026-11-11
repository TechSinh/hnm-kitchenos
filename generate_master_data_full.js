import * as XLSX from 'xlsx';
import fs from 'fs';

const wb = XLSX.utils.book_new();

// Hàm phụ trợ tạo sheet
const createSheet = (data, colWidths) => {
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = colWidths;
    return ws;
};

// ==========================================
// SHEET 0: HƯỚNG DẪN CHUNG
// ==========================================
const huongDanData = [
    ["HƯỚNG DẪN NHẬP LIỆU DỮ LIỆU GỐC (MASTER DATA) - HNM KITCHENOS"],
    [""],
    ["I. QUY TẮC CHUNG BẮT BUỘC:"],
    ["1. Tuyệt đối KHÔNG gộp ô (Merge cells), KHÔNG tô màu, KHÔNG dùng công thức."],
    ["2. Định dạng ngày tháng: YYYY-MM-DD (Ví dụ: 2026-11-10)."],
    ["3. Cột tiền tệ: Chỉ ghi số, KHÔNG ghi chữ 'đ' hay dấu chấm (Ví dụ: 15000000)."],
    ["4. Các cột có dấu (*) ở tiêu đề là BẮT BUỘC phải nhập, không được để trống."],
    [""],
    ["II. QUY TẮC ĐẶT MÃ (PREFIX) - ĐỂ HỆ THỐNG KHÔNG BỊ LỖI:"],
    ["- Nhân sự: Bắt đầu bằng NV_ (Ví dụ: NV_001)"],
    ["- Nhà cung cấp: Bắt đầu bằng NCC_ (Ví dụ: NCC_001)"],
    ["- Nguyên vật liệu: Bắt đầu bằng NL_ (Ví dụ: NL_THIT_HEO)"],
    ["- Sản phẩm Siêu thị: Bắt đầu bằng SP_ (Ví dụ: SP_COCA)"],
    ["- Món ăn: Bắt đầu bằng MON_ (Ví dụ: MON_COM_THIT)"],
    [""],
    ["III. CÁCH XUẤT FILE ĐỂ IMPORT LÊN HỆ THỐNG:"],
    ["1. Điền dữ liệu vào từng Sheet tương ứng."],
    ["2. Vào File -> Save As."],
    ["3. Chọn định dạng: CSV UTF-8 (Comma delimited) (*.csv)."],
    ["4. (Lưu ý: Mỗi lần chỉ lưu 1 Sheet thành 1 file CSV để Import lên Supabase)."]
];
XLSX.utils.book_append_sheet(wb, createSheet(huongDanData, [{ wch: 100 }]), "0. HƯỚNG DẪN");

// ==========================================
// SHEET 1: NHÂN SỰ (Đã bổ sung Email, Role, Bank Account)
// ==========================================
const nhanSuData = [
    ["staff_code (Mã NV) *", "full_name (Họ và Tên) *", "department (Phòng ban) *", "position_code (Mã MTCV) *", "email (Email đăng nhập) *", "role (Phân quyền hệ thống) *", "phone (Số ĐT)", "bank_account (Số tài khoản)", "base_salary (Lương cơ bản) *", "status (Trạng thái) *"],
    ["NV_001", "Nguyễn Văn A", "Bộ phận Bếp", "BEP_TRUONG", "a.nguyen@hnm.vn", "CHEF", "0912345678", "1900123456789", 15000000, "Active"],
    ["NV_002", "Trần Thị B", "Phòng Kế Toán", "KE_TOAN_DU_AN", "b.tran@hnm.vn", "FINANCE", "0987654321", "1900987654321", 12000000, "Active"]
];
XLSX.utils.book_append_sheet(wb, createSheet(nhanSuData, [{ wch: 20 }, { wch: 25 }, { wch: 20 }, { wch: 25 }, { wch: 25 }, { wch: 20 }, { wch: 18 }, { wch: 22 }, { wch: 20 }, { wch: 15 }]), "1. Nhan_Su");

// ==========================================
// SHEET 2: NHÀ CUNG CẤP (Đã bổ sung Điều khoản thanh toán)
// ==========================================
const nccData = [
    ["supplier_code (Mã NCC) *", "supplier_name (Tên NCC) *", "tax_code (Mã số thuế)", "contact_person (Người liên hệ)", "phone (Số ĐT)", "payment_terms (Điều khoản TT)", "address (Địa chỉ) *"],
    ["NCC_001", "Công ty Thực phẩm Sạch", "0101234567", "Nguyễn Văn C", "0901234567", "30 ngày", "Hà Nội"],
    ["NCC_002", "Công ty Rau Củ Quả", "0109876543", "Trần Thị D", "0912345678", "Thanh toán ngay", "Đà Lạt"]
];
XLSX.utils.book_append_sheet(wb, createSheet(nccData, [{ wch: 20 }, { wch: 30 }, { wch: 18 }, { wch: 22 }, { wch: 18 }, { wch: 25 }, { wch: 35 }]), "2. Nha_Cung_Cap");

// ==========================================
// SHEET 3: NGUYÊN VẬT LIỆU (Đã bổ sung Định mức tồn kho tối thiểu)
// ==========================================
const nvlData = [
    ["ingredient_code (Mã NVL) *", "item_name (Tên NVL) *", "unit (Đơn vị tính) *", "package_size (Quy cách đóng gói)", "min_stock_level (Tồn tối thiểu) *", "recovery_rate (Tỷ lệ thu hồi %) *", "waste_rate (Hao hụt cho phép %)"],
    ["NL_THIT_HEO", "Thịt nạc vai", "kg", "Bao 10kg", 10, 95, 2],
    ["NL_GAO_TE", "Gạo tẻ", "kg", "Bao 25kg", 50, 100, 0],
    ["NL_NUOC_MAM", "Nước mắm", "Lít", "Thùng 12 chai", 5, 100, 0]
];
XLSX.utils.book_append_sheet(wb, createSheet(nvlData, [{ wch: 25 }, { wch: 30 }, { wch: 18 }, { wch: 22 }, { wch: 25 }, { wch: 22 }, { wch: 22 }]), "3. Nguyen_Vat_Lieu");

// ==========================================
// SHEET 4: SẢN PHẨM SIÊU THỊ (Đã bổ sung Quy đổi đơn vị)
// ==========================================
const spData = [
    ["product_code (Mã SP) *", "product_name (Tên SP) *", "barcode (Mã vạch)", "category (Phân loại) *", "unit (Đơn vị tính) *", "unit_conversion (Quy đổi ĐV)", "cost_price (Giá vốn)", "selling_price (Giá bán) *", "initial_stock (Tồn ban đầu)", "status (Trạng thái) *"],
    ["SP_COCA", "Nước ngọt Coca Cola", "8935049500113", "Nước giải khát", "Lon", "1 Thùng = 24 Lon", 8000, 10000, 100, "ACTIVE"],
    ["SP_SNACK", "Bánh Snack Oishi", "8934567890123", "Bánh kẹo", "Gói", "1 Thùng = 50 Gói", 5000, 8000, 200, "ACTIVE"]
];
XLSX.utils.book_append_sheet(wb, createSheet(spData, [{ wch: 20 }, { wch: 30 }, { wch: 18 }, { wch: 20 }, { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 15 }]), "4. San_Pham");

// ==========================================
// SHEET 5: DANH MỤC MÓN ĂN (MỚI - Bắt buộc phải có)
// ==========================================
const monAnData = [
    ["dish_code (Mã Món) *", "dish_name (Tên Món) *", "category (Phân loại) *", "selling_price (Giá bán) *", "status (Trạng thái) *"],
    ["MON_COM_THIT", "Cơm thịt kho trứng", "Món chính", 35000, "ACTIVE"],
    ["MON_CANH_RAU", "Canh rau muống", "Món canh", 10000, "ACTIVE"],
    ["MON_CAFE_SUA", "Cà phê sữa đá", "Đồ uống", 20000, "ACTIVE"]
];
XLSX.utils.book_append_sheet(wb, createSheet(monAnData, [{ wch: 25 }, { wch: 30 }, { wch: 20 }, { wch: 18 }, { wch: 15 }]), "5. Danh_Muc_Mon");

// ==========================================
// SHEET 6: CÔNG THỨC (BOM) - Dùng Mã thay vì Tên
// ==========================================
const bomData = [
    ["dish_code (Mã Món) *", "ingredient_code (Mã NVL) *", "quantity_per_serving (Định lượng/Suất) *", "unit (Đơn vị tính) *", "waste_percent (Hao hụt %)"],
    ["MON_COM_THIT", "NL_THIT_HEO", 0.1, "kg", 0],
    ["MON_COM_THIT", "NL_GAO_TE", 0.15, "kg", 0],
    ["MON_COM_THIT", "NL_NUOC_MAM", 0.01, "Lít", 0]
];
XLSX.utils.book_append_sheet(wb, createSheet(bomData, [{ wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 15 }, { wch: 18 }]), "6. Cong_Thuc_BOM");

// Xuất file
const dateStr = new Date().toISOString().slice(0, 10);
const fileName = `HNM_Master_Data_Full_${dateStr}.xlsx`;
const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });
fs.writeFileSync(fileName, buffer);

console.log(`✅ Đã tạo thành công file Master Data 7 Sheet: ${fileName}`);