import * as XLSX from 'xlsx';
import fs from 'fs';

const wb = XLSX.utils.book_new();

const createSheet = (data, colWidths) => {
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = colWidths;
    return ws;
};

// ==========================================
// SHEET 0: HƯỚNG DẪN CHUNG
// ==========================================
const huongDanData = [
    ["HƯỚNG DẪN NHẬP LIỆU DỮ LIỆU GỐC (MASTER DATA V4.0) - HNM KITCHENOS"],
    [""],
    ["I. QUY TẮC CHUNG BẮT BUỘC:"],
    ["1. Tuyệt đối KHÔNG gộp ô, KHÔNG tô màu, KHÔNG dùng công thức."],
    ["2. Định dạng ngày tháng: YYYY-MM-DD (Ví dụ: 2026-11-10)."],
    ["3. Cột tiền tệ: Chỉ ghi số, KHÔNG ghi chữ 'đ' hay dấu chấm."],
    ["4. Các cột có dấu (*) là BẮT BUỘC phải nhập."],
    [""],
    ["II. PHÂN BIỆT DỮ LIỆU:"],
    ["- Từ Sheet 1 đến 8: LÀ DỮ LIỆU GỐC (Master Data). Nhập 1 lần khi Go-live."],
    ["- Các giao dịch như Nhập/Xuất kho, Rã đông, Sơ chế, Bệnh nhân,... sẽ được nhập trực tiếp trên phần mềm web hàng ngày."],
    [""],
    ["III. QUY TẮC ĐẶT MÃ (PREFIX):"],
    ["- Nhân sự: QL_ (Quản lý), BEP_ (Bếp), KHO_ (Kho), KT_ (Kế toán), POS_ (Thu ngân), HC_ (Hành chính), QA_ (QA/QC)"],
    ["- Nhà cung cấp: NCC_ (VD: NCC_001)"],
    ["- Nguyên vật liệu: NL_ (VD: NL_THIT_MONG)"],
    ["- Sản phẩm: SP_ (VD: SP_COCA)"],
    ["- Món ăn: MON_ (VD: MON_COM_THIT)"],
    [""],
    ["IV. CÁCH XUẤT FILE ĐỂ IMPORT:"],
    ["1. Điền dữ liệu."],
    ["2. File -> Save As -> Chọn định dạng CSV UTF-8 (*.csv)."],
    ["3. Mỗi Sheet lưu thành 1 file CSV riêng để Import lên Supabase."]
];
XLSX.utils.book_append_sheet(wb, createSheet(huongDanData, [{ wch: 100 }]), "0. HƯỚNG DẪN");

// ==========================================
// SHEET 1: NHÂN SỰ (Đã có 6 dòng mẫu)
// ==========================================
const nhanSuData = [
    ["staff_code (Mã NV) *", "full_name (Họ Tên) *", "department (Phòng ban) *", "position_code (Mã MTCV) *", "job_title (Chức danh)", "email (Email) *", "role (Phân quyền) *", "phone (SĐT)", "bank_name (Ngân hàng)", "bank_account (Số TK)", "base_salary (Lương CB) *", "status (Trạng thái) *"],
    ["QL_001", "Phạm Tuấn Sinh", "Ban Giám Đốc", "TQL_DU_AN", "Tổng Quản lý", "sinh.pham@hnm.vn", "ADMIN", "0901112222", "Vietcombank", "1900112233445", 30000000, "Active"],
    ["BEP_001", "Nguyễn Văn Bếp", "Bộ phận Bếp", "BEP_TRUONG", "Bếp trưởng", "bep.nguyen@hnm.vn", "CHEF", "0912345678", "Vietcombank", "1900123456789", 15000000, "Active"],
    ["BEP_002", "Lê Văn Sơ Chế", "Bộ phận Bếp", "NV_SO_CHE", "Nhân viên sơ chế", "soche.le@hnm.vn", "CHEF", "0902223333", "BIDV", "1900556677889", 8000000, "Active"],
    ["KHO_001", "Hoàng Thị Thủ Kho", "Bộ phận Kho", "PHU_TRACH_KHO", "Thủ kho", "kho.hoang@hnm.vn", "WAREHOUSE", "0903334444", "Techcombank", "1900998877665", 12000000, "Active"],
    ["POS_001", "Đỗ Thị Thu Ngân", "Căng tin T2", "THU_NGAN_POS", "Thu ngân", "pos.do@hnm.vn", "CASHIER", "0904445555", "MB Bank", "1900223344556", 9000000, "Active"],
    ["QA_001", "Vũ Văn QA", "Phòng QA/QC", "PHU_TRACH_QAQC", "Chuyên viên QA", "qa.vu@hnm.vn", "QA", "0905556666", "ACB", "1900667788990", 14000000, "Active"],
    ["HC_001", "Ngô Thị Hành Chính", "Phòng HCNS", "HC_NS_TONG_HOP", "Nhân viên HCNS", "hc.ngo@hnm.vn", "VIEWER", "0906667777", "VietinBank", "1900334455661", 10000000, "Active"]
];
XLSX.utils.book_append_sheet(wb, createSheet(nhanSuData, [{ wch: 18 }, { wch: 25 }, { wch: 20 }, { wch: 22 }, { wch: 20 }, { wch: 25 }, { wch: 15 }, { wch: 18 }, { wch: 18 }, { wch: 22 }, { wch: 18 }, { wch: 15 }]), "1. Nhan_Su");

// ==========================================
// SHEET 2: NHÀ CUNG CẤP
// ==========================================
const nccData = [
    ["supplier_code (Mã NCC) *", "supplier_name (Tên NCC) *", "supplier_group (Nhóm hàng) *", "tax_code (MST)", "contact_person (Người LH)", "phone (SĐT)", "email (Email)", "contract_no (Số HĐ)", "payment_terms (Điều khoản TT)", "bank_name (Ngân hàng)", "bank_account (Số TK)", "address (Địa chỉ) *"],
    ["NCC_001", "Công ty Thực phẩm Sạch", "Thịt & Gia cầm", "0101234567", "Nguyễn Văn C", "0901234567", "c.nguyen@tpsach.vn", "HĐ-2026-001", "30 ngày", "BIDV", "1900334455667", "Hà Nội"]
];
XLSX.utils.book_append_sheet(wb, createSheet(nccData, [{ wch: 18 }, { wch: 30 }, { wch: 20 }, { wch: 18 }, { wch: 20 }, { wch: 15 }, { wch: 25 }, { wch: 18 }, { wch: 20 }, { wch: 18 }, { wch: 20 }, { wch: 30 }]), "2. Nha_Cung_Cap");

// ==========================================
// SHEET 3: NGUYÊN VẬT LIỆU
// ==========================================
const nvlData = [
    ["ingredient_code (Mã NVL) *", "item_name (Tên NVL) *", "category (Nhóm lớn) *", "sub_category (Nhóm nhỏ) *", "unit (ĐVT) *", "specification (Quy cách)", "storage_type (Kho bảo quản) *", "min_stock_level (Tồn TT) *", "initial_stock (Tồn ban đầu)", "recovery_rate (Tỷ lệ thu hồi %) *", "waste_rate (Hao hụt %)"],
    ["NL_THIT_MONG", "Thịt sấn mông", "Thịt", "Thịt Heo", "kg", "Tươi sống, miếng 2-3kg", "Tủ mát", 10, 50, 95, 2],
    ["NL_GAO_TE", "Gạo tẻ", "Đồ khô", "Ngũ cốc", "kg", "Bao 25kg", "Kho khô", 50, 200, 100, 0]
];
XLSX.utils.book_append_sheet(wb, createSheet(nvlData, [{ wch: 20 }, { wch: 25 }, { wch: 18 }, { wch: 18 }, { wch: 12 }, { wch: 25 }, { wch: 20 }, { wch: 18 }, { wch: 20 }, { wch: 20 }, { wch: 18 }]), "3. Nguyen_Vat_Lieu");

// ==========================================
// SHEET 4: SẢN PHẨM SIÊU THỊ
// ==========================================
const spData = [
    ["product_code (Mã SP) *", "product_name (Tên SP) *", "brand (Thương hiệu)", "origin (Xuất xứ)", "barcode (Mã vạch)", "category (Phân loại) *", "unit (ĐVT) *", "unit_conversion (Quy đổi)", "cost_price (Giá vốn)", "selling_price (Giá bán) *", "initial_stock (Tồn ĐK)", "status (Trạng thái) *"],
    ["SP_COCA", "Nước ngọt Coca Cola", "Coca-Cola", "Việt Nam", "8935049500113", "Nước giải khát", "Lon", "1 Thùng = 24 Lon", 8000, 10000, 100, "ACTIVE"]
];
XLSX.utils.book_append_sheet(wb, createSheet(spData, [{ wch: 18 }, { wch: 28 }, { wch: 18 }, { wch: 15 }, { wch: 18 }, { wch: 20 }, { wch: 12 }, { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 15 }]), "4. San_Pham");

// ==========================================
// SHEET 5: DANH MỤC MÓN ĂN
// ==========================================
const monAnData = [
    ["dish_code (Mã Món) *", "dish_name (Tên Món) *", "category (Phân loại) *", "meal_session (Bữa ăn) *", "diet_type (Mã chế độ ăn)", "selling_price (Giá bán) *", "status (Trạng thái) *"],
    ["MON_COM_THIT", "Cơm thịt kho trứng", "Món chính", "Bữa trưa", "BT01", 35000, "ACTIVE"],
    ["MON_CANH_RAU", "Canh rau muống", "Món canh", "Bữa trưa", "BT01", 10000, "ACTIVE"]
];
XLSX.utils.book_append_sheet(wb, createSheet(monAnData, [{ wch: 20 }, { wch: 28 }, { wch: 18 }, { wch: 20 }, { wch: 20 }, { wch: 18 }, { wch: 15 }]), "5. Danh_Muc_Mon");

// ==========================================
// SHEET 6: CÔNG THỨC (BOM)
// ==========================================
const bomData = [
    ["dish_code (Mã Món) *", "ingredient_code (Mã NVL) *", "net_quantity (Định lượng tịnh) *", "unit (ĐVT) *", "waste_percent (Hao hụt %) *"],
    ["MON_COM_THIT", "NL_THIT_MONG", 0.1, "kg", 2],
    ["MON_COM_THIT", "NL_GAO_TE", 0.15, "kg", 0]
];
XLSX.utils.book_append_sheet(wb, createSheet(bomData, [{ wch: 20 }, { wch: 20 }, { wch: 22 }, { wch: 12 }, { wch: 18 }]), "6. Cong_Thuc_BOM");

// ==========================================
// SHEET 7: DANH MỤC CHẾ ĐỘ ĂN BỆNH LÝ
// ==========================================
const cheDoAnData = [
    ["diet_code (Mã chế độ ăn) *", "diet_name (Tên chế độ) *", "description (Mô tả / Chỉ định) *", "status (Trạng thái) *"],
    ["BT01", "Chế độ ăn bình thường", "Áp dụng cho bệnh nhân không có yêu cầu kiêng cữ đặc biệt", "ACTIVE"],
    ["DD01", "Chế độ ăn dành cho người đái tháo đường", "Hạn chế đường, tinh bột nhanh, nhiều chất xơ", "ACTIVE"],
    ["HP01", "Chế độ ăn hạn chế muối", "Áp dụng cho bệnh nhân suy tim, tăng huyết áp, phù", "ACTIVE"]
];
XLSX.utils.book_append_sheet(wb, createSheet(cheDoAnData, [{ wch: 20 }, { wch: 35 }, { wch: 60 }, { wch: 15 }]), "7. Danh_Muc_Che_Do_An");

// ==========================================
// SHEET 8: DANH MỤC KHOA PHÒNG
// ==========================================
const khoaPhongData = [
    ["department_code (Mã Khoa) *", "department_name (Tên Khoa/Phòng) *", "building (Tòa nhà) *", "floor (Tầng) *", "head_nurse (Điều dưỡng trưởng)", "phone (SĐT liên hệ)"],
    ["KHOA_NOI", "Khoa Nội tổng hợp", "Tòa A", "Tầng 3", "Nguyễn Thị Điều Dưỡng", "0243123456"],
    ["KHOA_NGOAI", "Khoa Ngoại", "Tòa A", "Tầng 4", "Trần Thị Hộ Lý", "0243654321"]
];
XLSX.utils.book_append_sheet(wb, createSheet(khoaPhongData, [{ wch: 22 }, { wch: 35 }, { wch: 15 }, { wch: 12 }, { wch: 30 }, { wch: 20 }]), "8. Danh_Muc_Khoa_Phong");

// Xuất file
const dateStr = new Date().toISOString().slice(0, 10);
const fileName = `HNM_Master_Data_V4_${dateStr}.xlsx`;
const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });
fs.writeFileSync(fileName, buffer);

console.log(`✅ Đã tạo thành công file Master Data V4 (9 Sheet): ${fileName}`);