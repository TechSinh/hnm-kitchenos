// Tạo file mẫu nhập định lượng món Bệnh lý (đúng định dạng WeeklyOrderPanel đọc: sheet Dinh_Luong).
// Sheet Ma_NVL lấy danh mục thật từ production bằng dbread (CHỈ ĐỌC). Không ghi gì lên server.
// Chạy: node scripts/make-bom-template.mjs   -> docs/mau/MAU_DINH_LUONG_BENH_LY.xlsx
import { spawnSync } from 'node:child_process';
import XLSX from 'xlsx';

const r = spawnSync('node', ['scripts/dbread.mjs', 'select ingredient_id, item_name, unit from public.hnm_ingredients order by ingredient_id'], { encoding: 'utf8' });
const out = r.stdout || '';
const rows = JSON.parse(out.slice(out.indexOf('['), out.lastIndexOf(']') + 1));
if (!rows.length) { console.error('Không đọc được danh mục nguyên liệu'); process.exit(1); }

const guide = [
  ['HƯỚNG DẪN ĐIỀN (đọc trước, sheet này không được nhập)'],
  ['1. Chỉ điền sheet Dinh_Luong. Mỗi dòng = một nguyên liệu của một món, tính cho 1 SUẤT.'],
  ['2. Tên Món Ăn: viết đúng tên món Bệnh lý; món chưa có sẽ được tạo mới. Một món lặp nhiều dòng (mỗi dòng một nguyên liệu).'],
  ['3. Mã NVL: chọn từ sheet Ma_NVL (danh mục thật trên hệ thống). Mã không có trong danh mục thì cả file bị từ chối; phải thêm nguyên liệu vào danh mục trước.'],
  ['4. ĐVT chỉ nhận: Kg, quả, cái, gói. Với Kg, ô Định Lượng Mới ghi số GRAM cho 1 suất (theo mã đọc file ở weeklyMenuExcel.ts; chưa kiểm với file thật của bếp, hãy thử 1 món rồi xem trang xem trước).'],
  ['5. Định Lượng Mới: số lớn hơn 0, tối đa 100000. Không trùng cặp (Tên món, Mã NVL). Tối đa 500 dòng, file tối đa 2 MB.'],
  ['6. XOÁ các dòng "VÍ DỤ" trước khi nhập. Dòng ví dụ chỉ để minh hoạ, các số trong đó KHÔNG phải định mức thật.'],
  ['7. Nhập ở trang Gọi đồ tuần (nút chọn file Excel định lượng). File vào dưới dạng BOM NHÁP; phải duyệt ở /dishes-bom mới dùng được.'],
  ['8. Kiểm file trước khi nhập: node scripts/check-bom-file.mjs <đường dẫn file> (không ghi gì lên server).'],
  ['9. Tồn kho đầu kỳ KHÔNG nhập bằng file này: nhập theo lô ở màn Nhập kho (cần số lô, hạn dùng, đơn giá).'],
];
const dl = [
  ['Tên Món Ăn', 'Mã NVL', 'ĐVT', 'Định Lượng Mới'],
  ['VÍ DỤ - XOÁ DÒNG NÀY (món A)', 'ĐIỀN MÃ TỪ SHEET Ma_NVL', 'Kg', 0],
  ['VÍ DỤ - XOÁ DÒNG NÀY (món A)', 'ĐIỀN MÃ TỪ SHEET Ma_NVL', 'quả', 0],
];
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(guide), 'Huong_Dan');
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dl), 'Dinh_Luong');
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Mã NVL', 'Tên nguyên liệu', 'ĐVT trong danh mục'], ...rows.map((x) => [x.ingredient_id, x.item_name, x.unit])]), 'Ma_NVL');
XLSX.writeFile(wb, 'docs/mau/MAU_DINH_LUONG_BENH_LY.xlsx');
console.log(`Đã tạo docs/mau/MAU_DINH_LUONG_BENH_LY.xlsx (${rows.length} mã trong Ma_NVL)`);
