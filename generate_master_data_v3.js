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
    ["HƯỚNG DẪN NHẬP LIỆU DỮ LIỆU GỐC (MASTER DATA V3.0) - HNM KITCHENOS"],
    [""],
    ["I. QUY TẮC CHUNG BẮT BUỘC:"],
    ["1. Tuyệt đối KHÔNG gộp ô (Merge cells), KHÔNG tô màu, KHÔNG dùng công thức."],
    ["2. Định dạng ngày tháng: YYYY-MM-DD (Ví dụ: 2026-11-10)."],
    ["3. Cột tiền tệ: Chỉ ghi số, KHÔNG ghi chữ 'đ' hay dấu chấm (Ví dụ: 15000000)."],
    ["4. Các cột có dấu (*) ở tiêu đề là BẮT BUỘC phải nhập."],
    [""],
    ["II. QUY TẮC ĐẶT MÃ (PREFIX) PHÂN THEO BỘ PHẬN:"],
    ["- Quản lý / Ban giám đốc: QL_ (VD: QL_001)"],
    ["- Bộ phận Bếp: BEP_ (VD: BEP_001)"],
    ["- Bộ phận Kho: KHO_ (VD: KHO_001)"],
    ["- Phòng Kế toán: KT_ (VD: KT_001)"],
    ["- Căng tin / Thu ngân: POS_ (VD: POS_001)"],
    ["- Hành chính / Nhân sự: HC_ (VD: HC_001)"],
    ["- QA/QC: QA_ (VD: QA_001)"],
    ["- Nhà cung cấp: NCC_ (VD: NCC_001)"],
    ["- Nguyên vật liệu: NL_ (VD: NL_THIT_MONG)"],
    ["- Sản phẩm Siêu thị: SP_ (VD: SP_COCA)"],
    ["- Món ăn: MON_ (VD: MON_COM_THIT)"],
    [""],
    ["III. CÁCH XUẤT FILE ĐỂ IMPORT LÊN HỆ THỐNG:"],
    ["1. Điền dữ liệu vào từng Sheet tương ứng."],
    ["2. Vào File -> Save As -> Chọn định dạng CSV UTF-8 (*.csv)."],
    ["3. (Mỗi lần chỉ lưu 1 Sheet thành 1 file CSV để Import lên Supabase)."]
];
XLSX.utils.book_append_sheet(wb, createSheet(huongDanData, [{ wch: 100 }]), "0. HƯỚNG DẪN");

// ==========================================
// SHEET 1: NHÂN SỰ (Bổ sung Mã bộ phận)
// ==========================================
const nhanSuData = [
    ["staff_code (Mã NV) *", "full_name (Họ Tên) *", "department (Phòng ban) *", "position_code (Mã MTCV) *", "job_title (Chức danh)", "email (Email Đăng nhập) *", "role (Phân quyền) *", "phone (SĐT)", "bank_name (Ngân hàng)", "bank_account (Số TK)", "base_salary (Lương CB) *", "status (Trạng thái) *"],
    ["BEP_001", "Nguyễn Văn Bếp", "Bộ phận Bếp", "BEP_TRUONG", "Bếp trưởng", "bep.nguyen@hnm.vn", "CHEF", "0912345678", "Vietcombank", "1900123456789", 15000000, "Active"],
    ["KT_001", "Trần Thị Kế Toán", "Phòng Kế Toán", "KE_TOAN_DU_AN", "Kế toán dự án", "kt.tran@hnm.vn", "FINANCE", "0987654321", "Techcombank", "1900987654321", 12000000, "Active"]
];
XLSX.utils.book_append_sheet(wb, createSheet(nhanSuData, [{ wch: 20 }, { wch: 25 }, { wch: 20 }, { wch: 25 }, { wch: 20 }, { wch: 25 }, { wch: 15 }, { wch: 18 }, { wch: 20 }, { wch: 22 }, { wch: 20 }, { wch: 15 }]), "1. Nhan_Su");

// ==========================================
// SHEET 2: NHÀ CUNG CẤP (Bổ sung Nhóm hàng, HĐ, Ngân hàng)
// ==========================================
const nccData = [
    ["supplier_code (Mã NCC) *", "supplier_name (Tên NCC) *", "supplier_group (Nhóm hàng) *", "tax_code (MST)", "contact_person (Người LH)", "phone (SĐT)", "email (Email)", "contract_no (Số HĐ)", "payment_terms (Điều khoản TT)", "bank_name (Ngân hàng)", "bank_account (Số TK)", "address (Địa chỉ) *"],
    ["NCC_001", "Công ty Thực phẩm Sạch", "Thịt & Gia cầm", "0101234567", "Nguyễn Văn C", "0901234567", "c.nguyen@tpsach.vn", "HĐ-2026-001", "30 ngày", "BIDV", "1900334455667", "Hà Nội"],
    ["NCC_002", "Công ty Rau Củ Quả", "Rau củ quả", "0109876543", "Trần Thị D", "0912345678", "d.tran@raucu.vn", "HĐ-2026-002", "Thanh toán ngay", "VietinBank", "1900778899001", "Đà Lạt"]
];
XLSX.utils.book_append_sheet(wb, createSheet(nccData, [{ wch: 18 }, { wch: 30 }, { wch: 22 }, { wch: 18 }, { wch: 22 }, { wch: 15 }, { wch: 25 }, { wch: 18 }, { wch: 22 }, { wch: 18 }, { wch: 20 }, { wch: 30 }]), "2. Nha_Cung_Cap");

// ==========================================
// SHEET 3: NGUYÊN VẬT LIỆU (Phân cấp 3 tầng: Nhóm lớn -> Nhóm nhỏ -> Tên miếng)
// ==========================================
const nvlData = [
    ["ingredient_code (Mã NVL) *", "item_name (Tên NVL) *", "category (Nhóm lớn) *", "sub_category (Nhóm nhỏ) *", "unit (ĐVT) *", "specification (Quy cách)", "storage_type (Kho bảo quản) *", "min_stock_level (Tồn TT) *", "recovery_rate (Tỷ lệ thu hồi %) *", "waste_rate (Hao hụt %)"],
    ["NL_THIT_MONG", "Thịt sấn mông", "Thịt", "Thịt Heo", "kg", "Tươi sống, miếng 2-3kg", "Tủ mát", 10, 95, 2],
    ["NL_THIT_BA_CHI", "Thịt ba chỉ", "Thịt", "Thịt Heo", "kg", "Đông lạnh, miếng 5kg", "Tủ đông", 15, 90, 3],
    ["NL_GAO_TE", "Gạo tẻ", "Đồ khô", "Ngũ cốc", "kg", "Bao 25kg, loại đặc sản", "Kho khô", 50, 100, 0]
];
XLSX.utils.book_append_sheet(wb, createSheet(nvlData, [{ wch: 22 }, { wch: 25 }, { wch: 20 }, { wch: 20 }, { wch: 15 }, { wch: 25 }, { wch: 20 }, { wch: 18 }, { wch: 22 }, { wch: 18 }]), "3. Nguyen_Vat_Lieu");

// ==========================================
// SHEET 4: SẢN PHẨM SIÊU THỊ (Bổ sung Thương hiệu, Xuất xứ)
// ==========================================
const spData = [
    ["product_code (Mã SP) *", "product_name (Tên SP) *", "brand (Thương hiệu)", "origin (Xuất xứ)", "barcode (Mã vạch)", "category (Phân loại) *", "unit (ĐVT) *", "unit_conversion (Quy đổi)", "cost_price (Giá vốn)", "selling_price (Giá bán) *", "initial_stock (Tồn ĐK)", "status (Trạng thái) *"],
    ["SP_COCA", "Nước ngọt Coca Cola", "Coca-Cola", "Việt Nam", "8935049500113", "Nước giải khát", "Lon", "1 Thùng = 24 Lon", 8000, 10000, 100, "ACTIVE"],
    ["SP_SNACK", "Bánh Snack Oishi", "Oishi", "Việt Nam", "8934567890123", "Bánh kẹo", "Gói", "1 Thùng = 50 Gói", 5000, 8000, 200, "ACTIVE"]
];
XLSX.utils.book_append_sheet(wb, createSheet(spData, [{ wch: 18 }, { wch: 28 }, { wch: 18 }, { wch: 15 }, { wch: 18 }, { wch: 20 }, { wch: 15 }, { wch: 22 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 15 }]), "4. San_Pham");

// ==========================================
// SHEET 5: DANH MỤC MÓN ĂN (Bổ sung Bữa ăn, Chế độ bệnh lý)
// ==========================================
const monAnData = [
    ["dish_code (Mã Món) *", "dish_name (Tên Món) *", "category (Phân loại) *", "meal_session (Bữa ăn) *", "diet_type (Mã chế độ ăn)", "selling_price (Giá bán) *", "status (Trạng thái) *"],
    ["MON_COM_THIT", "Cơm thịt kho trứng", "Món chính", "Bữa trưa", "BT01", 35000, "ACTIVE"],
    ["MON_CANH_RAU", "Canh rau muống", "Món canh", "Bữa trưa", "BT01", 10000, "ACTIVE"],
    ["MON_CAFE_SUA", "Cà phê sữa đá", "Đồ uống", "Bữa phụ sáng", "", 20000, "ACTIVE"]
];
XLSX.utils.book_append_sheet(wb, createSheet(monAnData, [{ wch: 22 }, { wch: 28 }, { wch: 20 }, { wch: 20 }, { wch: 22 }, { wch: 18 }, { wch: 15 }]), "5. Danh_Muc_Mon");

// ==========================================
// SHEET 6: CÔNG THỨC (BOM) (Phân biệt Hao hụt sơ chế & Tịnh)
// ==========================================
const bomData = [
    ["dish_code (Mã Món) *", "ingredient_code (Mã NVL) *", "net_quantity (Định lượng tịnh) *", "unit (ĐVT) *", "waste_percent (Hao hụt %) *"],
    ["MON_COM_THIT", "NL_THIT_MONG", 0.1, "kg", 2],
    ["MON_COM_THIT", "NL_GAO_TE", 0.15, "kg", 0],
    ["MON_COM_THIT", "NL_NUOC_MAM", 0.01, "Lít", 0]
];
XLSX.utils.book_append_sheet(wb, createSheet(bomData, [{ wch: 22 }, { wch: 22 }, { wch: 25 }, { wch: 15 }, { wch: 18 }]), "6. Cong_Thuc_BOM");

// Xuất file
const dateStr = new Date().toISOString().slice(0, 10);
const fileName = `HNM_Master_Data_V3_${dateStr}.xlsx`;
const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });
fs.writeFileSync(fileName, buffer);

console.log(`✅ Đã tạo thành công file Master Data V3 (Chuyên nghiệp): ${fileName}`);