/**
 * @file hospitalDietCatalog.mjs
 * @description Danh mục chuẩn y khoa & tiết chế dinh dưỡng Bệnh viện Bạch Mai Cơ sở 2 (Ninh Bình)
 * Trích xuất chuẩn từ hệ thống HIS (TKB0013704 - BRANCH_ID 81 - room_id 15687)
 */

<<<<<<< HEAD
// 1. DANH MỤC 20 KHOA LÂM SÀNG CHUẨN & TÊN VIẾT TẮT (Dùng map file PDF, Excel HIS và tin nhắn Zalo)
export const HOSPITAL_DEPARTMENTS = [
  { stt: 1, hisCode: 'CSNBKP09', name: 'Khoa Bệnh nhiệt đới (CSNB)', aliases: ['nhiệt đới', 'nhiệt đới1', 'nhiệt đới2', 'nhiệt đới3', 'nhiệt đợi1', 'bệnh nhiệt đới'] },
  { stt: 2, hisCode: 'CSNBKP01', name: 'Khoa Cấp cứu (CSNB)', aliases: ['cấp cứu'] },
  { stt: 3, hisCode: 'CSNBKP32A', name: 'Khoa Chống độc (CSNB)', aliases: ['chống độc'] },
  { stt: 4, hisCode: 'CSNBKP15', name: 'Khoa Cơ xương khớp (CSNB)', aliases: ['khớp', 'cơ xương khớp', 'cxk'] },
  { stt: 5, hisCode: 'CSNBKP10', name: 'Khoa Dị ứng – MDLS (CSNB)', aliases: ['dị ứng', 'di ứng', 'mdls', 'dị ứng – mdls', 'dị ứng - mdls'] },
  { stt: 6, hisCode: 'CSNBKP06', name: 'Khoa Gây mê Hồi sức (CSNB)', aliases: ['gmhs', 'gây mê', 'gây mê hồi sức'] },
  { stt: 7, hisCode: 'CSNBKP11', name: 'Khoa Hô hấp (CSNB)', aliases: ['hô hấp'] },
  { stt: 8, hisCode: 'CSNBKP32', name: 'Khoa Hồi sức tích cực (CSNB)', aliases: ['hstc', 'hồi sức', 'hscc', 'hồi sức tích cực', 'icu'] },
  { stt: 9, hisCode: 'CSNBKP08', name: 'Khoa Huyết học và Truyền máu (CSNB)', aliases: ['huyết học', 'truyền máu'] },
=======
// 1. DANH MỤC 21 KHOA LÂM SÀNG CHUẨN & TÊN VIẾT TẮT (Dùng map file PDF, Excel HIS và tin nhắn Zalo)
export const HOSPITAL_DEPARTMENTS = [
  { stt: 1, hisCode: 'CSNBKP09', name: 'Khoa Bệnh nhiệt đới (CSNB)', aliases: ['nhiệt đới', 'nhiệt đới1', 'nhiệt đới2', 'nhiệt đới3', 'nhiệt đợi1', 'bệnh nhiệt đới'] },
  { stt: 2, hisCode: 'CSNBKP32A', name: 'Khoa Chống độc (CSNB)', aliases: ['chống độc'] },
  { stt: 3, hisCode: 'CSNBKP15', name: 'Khoa Cơ xương khớp (CSNB)', aliases: ['khớp', 'cơ xương khớp', 'cxk'] },
  { stt: 4, hisCode: 'CSNBKP01', name: 'Khoa Cấp cứu (CSNB)', aliases: ['cấp cứu'] },
  { stt: 5, hisCode: 'CSNBKP10', name: 'Khoa Dị ứng – MDLS (CSNB)', aliases: ['dị ứng', 'di ứng', 'mdls', 'dị ứng – mdls', 'dị ứng - mdls'] },
  { stt: 6, hisCode: 'CSNBKP06', name: 'Khoa Gây mê Hồi sức (CSNB)', aliases: ['gmhs', 'gây mê', 'gây mê hồi sức'] },
  { stt: 7, hisCode: 'CSNBKP08', name: 'Khoa Huyết học và Truyền máu (CSNB)', aliases: ['huyết học', 'truyền máu'] },
  { stt: 8, hisCode: 'CSNBKP11', name: 'Khoa Hô hấp (CSNB)', aliases: ['hô hấp'] },
  { stt: 9, hisCode: 'CSNBKP32', name: 'Khoa Hồi sức tích cực (CSNB)', aliases: ['hstc', 'hồi sức', 'hscc', 'hồi sức tích cực', 'icu'] },
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
  { stt: 10, hisCode: 'CSNBKP16A', name: 'Khoa Mắt (CSNB)', aliases: ['mắt'] },
  { stt: 11, hisCode: 'CSNBKP04', name: 'Khoa Ngoại tổng hợp (CSNB)', aliases: ['ngoại', 'ngoại tổng hợp'] },
  { stt: 12, hisCode: 'CSNBKP03', name: 'Khoa Nhi + Sơ sinh (CSNB)', aliases: ['nhi', 'nhi1', 'nhi2', 'sơ sinh'] },
  { stt: 13, hisCode: 'CSNBKP14', name: 'Khoa Nội tiết và ĐTĐ (CSNB)', aliases: ['nội tiết', 'đtđ'] },
<<<<<<< HEAD
  { stt: 14, hisCode: 'CSNBKP16B', name: 'Khoa Răng hàm mặt (CSNB)', aliases: ['rhm', 'răng hàm mặt'] },
  { stt: 15, hisCode: 'CSNBKP17', name: 'Khoa Tai mũi họng (CSNB)', aliases: ['tmh', 'tmh1', 'tmh2', 'thm', 'tai mũi họng'] },
  { stt: 16, hisCode: 'CSNBKP18', name: 'Khoa Thần kinh (CSNB)', aliases: ['thần kinh', 'thần kinh1', 'thần kinh 4e', 'tk'] },
  { stt: 17, hisCode: 'CSNBKP13', name: 'Khoa Thận và lọc máu (CSNB)', aliases: ['thận', 'lọc máu', 'thận và lọc máu', 'thận - tiết niệu'] },
  { stt: 18, hisCode: 'CSNBKP12', name: 'Khoa Tiêu hoá – Gan mật (CSNB)', aliases: ['tiêu hóa', 'tiêu hoá', 'gan mật', 'tiêu hoá – gan mật', 'tiêu hóa - gan mật'] },
  { stt: 19, hisCode: 'CSNBKP02', name: 'Khoa Tim mạch (CSNB)', aliases: ['tim mạch', 'tm'] },
  { stt: 20, hisCode: 'CSNBKP07', name: 'Khoa Y học hạt nhân & Ung bướu (CSNB)', aliases: ['ung bướu', 'yhhn', 'y học hạt nhân'] },
=======
  { stt: 14, hisCode: 'CSNBKP05', name: 'Khoa Phụ sản (CSNB)', aliases: ['phụ sản', 'sản'] },
  { stt: 15, hisCode: 'CSNBKP16B', name: 'Khoa Răng hàm mặt (CSNB)', aliases: ['rhm', 'răng hàm mặt'] },
  { stt: 16, hisCode: 'CSNBKP17', name: 'Khoa Tai mũi họng (CSNB)', aliases: ['tmh', 'tmh1', 'tmh2', 'thm', 'tai mũi họng'] },
  { stt: 17, hisCode: 'CSNBKP18', name: 'Khoa Thần kinh (CSNB)', aliases: ['thần kinh', 'thần kinh1', 'thần kinh 4e', 'tk'] },
  { stt: 18, hisCode: 'CSNBKP13', name: 'Khoa Thận và lọc máu (CSNB)', aliases: ['thận', 'lọc máu', 'thận và lọc máu', 'thận - tiết niệu'] },
  { stt: 19, hisCode: 'CSNBKP02', name: 'Khoa Tim mạch (CSNB)', aliases: ['tim mạch', 'tm'] },
  { stt: 20, hisCode: 'CSNBKP12', name: 'Khoa Tiêu hoá – Gan mật (CSNB)', aliases: ['tiêu hóa', 'tiêu hoá', 'gan mật', 'tiêu hoá – gan mật', 'tiêu hóa - gan mật'] },
  { stt: 21, hisCode: 'CSNBKP07', name: 'Khoa Y học hạt nhân & Ung bướu (CSNB)', aliases: ['ung bướu', 'yhhn', 'y học hạt nhân'] },
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
];

// 2. CẤU HÌNH 6 KHUNG GIỜ ĂN CHUẨN HIS (06h, 09h, 11h/12h, 15h, 17h/18h, 21h)
export const CLINICAL_MEAL_SESSIONS = [
  { sessionCode: 'SESSION_01', hisPrefix: '01', hourCode: '06', label: 'Bữa sáng chính (06h)', defaultTime: '06:00', isMainMeal: true, aliases: ['01', '06h', '6h', 'sáng', 'bữa sáng'] },
  { sessionCode: 'SESSION_02', hisPrefix: '02', hourCode: '09', label: 'Bữa phụ sáng (09h)', defaultTime: '09:00', isMainMeal: false, aliases: ['02', '09h', '9h', 'phụ sáng'] },
  { sessionCode: 'SESSION_03', hisPrefix: '03', hourCode: '11', label: 'Bữa trưa chính (11h–12h)', defaultTime: '11:00', isMainMeal: true, aliases: ['03', '11h', '12h', 'trưa', 'bữa trưa'] },
  { sessionCode: 'SESSION_04', hisPrefix: '04', hourCode: '15', label: 'Bữa phụ chiều (15h)', defaultTime: '15:00', isMainMeal: false, aliases: ['04', '15h', '14h30', 'phụ chiều'] },
  { sessionCode: 'SESSION_05', hisPrefix: '05', hourCode: '18', label: 'Bữa chiều/tối chính (17h–18h)', defaultTime: '17:30', isMainMeal: true, aliases: ['05', '17h', '18h', 'chiều', 'tối', 'bữa chiều', 'bữa tối'] },
  { sessionCode: 'SESSION_06', hisPrefix: '06', hourCode: '21', label: 'Bữa phụ tối (21h)', defaultTime: '21:00', isMainMeal: false, aliases: ['06', '21h', 'phụ tối'] },
];

// 3. 11 NHÓM MÃ BỆNH LÝ GỐC & ĐỊNH TUYẾN VỀ TỔ BẾP B1
export const DIET_PATHOLOGY_GROUPS = {
  BT: { code: 'BT', name: 'Chế độ ăn Bình thường / Bệnh lý nhẹ', badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200', defaultStation: 'Tổ bếp cơm - suất ăn bệnh lý' },
  DD: { code: 'DD', name: 'Đái tháo đường (Kiểm soát đường huyết)', badgeColor: 'bg-purple-100 text-purple-800 border-purple-200', defaultStation: 'Tổ bếp cơm - suất ăn bệnh lý' },
  HP: { code: 'HP', name: 'Hậu phẫu / Dinh dưỡng qua Sonde', badgeColor: 'bg-rose-100 text-rose-800 border-rose-200', defaultStation: 'Tổ bếp cháo - suất ăn bệnh lý' },
  TM: { code: 'TM', name: 'Tim mạch & Tăng huyết áp (Giảm muối)', badgeColor: 'bg-amber-100 text-amber-800 border-amber-200', defaultStation: 'Tổ bếp cơm - suất ăn bệnh lý' },
  TN: { code: 'TN', name: 'Thận tiết niệu & Lọc máu (Giảm đạm/Kali)', badgeColor: 'bg-orange-100 text-orange-800 border-orange-200', defaultStation: 'Tổ bếp cơm - suất ăn bệnh lý' },
  GM: { code: 'GM', name: 'Gan mật & Tiêu hóa', badgeColor: 'bg-sky-100 text-sky-800 border-sky-200', defaultStation: 'Tổ bếp cơm - suất ăn bệnh lý' },
  GO: { code: 'GO', name: 'Bệnh Gout (Hạn chế Purin)', badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200', defaultStation: 'Tổ bếp cơm - suất ăn bệnh lý' },
  NK: { code: 'NK', name: 'Nước cháo muối/đường sau mổ', badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200', defaultStation: 'Tổ bếp cháo - suất ăn bệnh lý' },
  DN: { code: 'DN', name: 'Dinh dưỡng Nhi khoa', badgeColor: 'bg-pink-100 text-pink-800 border-pink-200', defaultStation: 'Tổ bếp cháo - suất ăn bệnh lý' },
  EBT: { code: 'EBT', name: 'Suất ăn Trẻ em tiêu chuẩn', badgeColor: 'bg-teal-100 text-teal-800 border-teal-200', defaultStation: 'Tổ bếp cơm - suất ăn bệnh lý' },
  UT: { code: 'UT', name: 'Ung bướu & Dinh dưỡng hỗ trợ', badgeColor: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200', defaultStation: 'Tổ bếp cơm - suất ăn bệnh lý' },
};

// 4. BẢNG TRA CỨU CHI TIẾT MÃ SUẤT ĂN THEO KHUNG GIỜ, ĐƠN GIÁ VÀ THÔNG SỐ E-P-L-G
export const HOSPITAL_DIET_ITEMS = {
  'BT01-06': { baseCode: 'BT01', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Sáng - E: 2000-2100 kcal, P: 90-95g, L: 50-55g, G: 300-310g (1 bữa mềm/xôi, 2 bữa cơm - VAT 8%)' },
  'BT01-11': { baseCode: 'BT01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Trưa - E: 2000-2100 kcal, P: 90-95g, L: 50-55g, G: 300-310g (1 bữa mềm/xôi, 2 bữa cơm - VAT 8%)' },
  'BT01-17': { baseCode: 'BT01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 2000-2100 kcal, P: 90-95g, L: 50-55g, G: 300-310g (1 bữa mềm/xôi, 2 bữa cơm - VAT 8%)' },
  'BT03-06': { baseCode: 'BT03', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 25600, nutrition: 'Sáng - E: 1500-1600 kcal, P: 75-80g, L: 40-45g, G: 210-220g (1 bữa mềm/xôi, 2 bữa cơm - VAT 8%)' },
  'BT03-11': { baseCode: 'BT03', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 33100, nutrition: 'Trưa - E: 1500-1600 kcal, P: 75-80g, L: 40-45g, G: 210-220g (1 bữa mềm/xôi, 2 bữa cơm - VAT 8%)' },
  'BT03-17': { baseCode: 'BT03', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 33100, nutrition: 'Chiều - E: 1500-1600 kcal, P: 75-80g, L: 40-45g, G: 210-220g (1 bữa mềm/xôi, 2 bữa cơm - VAT 8%)' },
  'BT05-06': { baseCode: 'BT05', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Sáng - E: 950-1000 kcal, P: 45-50g, L: 20-25g, G: 130-135g (Cháo 500ml/bữa - VAT 8%)' },
  'BT05-11': { baseCode: 'BT05', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Trưa - E: 950-1000 kcal, P: 45-50g, L: 20-25g, G: 130-135g (Cháo 500ml/bữa - VAT 8%)' },
  'BT05-15': { baseCode: 'BT05', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 10200, nutrition: 'Phụ chiều - E: 950-1000 kcal, P: 45-50g, L: 20-25g, G: 130-135g (Bữa phụ - VAT 8%)' },
  'BT05-17': { baseCode: 'BT05', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Chiều - E: 950-1000 kcal, P: 45-50g, L: 20-25g, G: 130-135g (Cháo 500ml/bữa - VAT 8%)' },
  'BT06-06': { baseCode: 'BT06', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 15300, nutrition: 'Sáng - E: 450-500 kcal, P: 23-25g, L: 10-13g, G: 65-68g (Cháo 250ml/bữa - VAT 8%)' },
  'BT06-11': { baseCode: 'BT06', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 15300, nutrition: 'Trưa - E: 450-500 kcal, P: 23-25g, L: 10-13g, G: 65-68g (Cháo 250ml/bữa - VAT 8%)' },
  'BT06-15': { baseCode: 'BT06', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 15300, nutrition: 'Phụ chiều - E: 450-500 kcal, P: 23-25g, L: 10-13g, G: 65-68g (Bữa phụ - VAT 8%)' },
  'BT06-17': { baseCode: 'BT06', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 15300, nutrition: 'Chiều - E: 450-500 kcal, P: 23-25g, L: 10-13g, G: 65-68g (Cháo 250ml/bữa - VAT 8%)' },
  'BT07-06': { baseCode: 'BT07', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 32700, nutrition: 'Sáng - E: 1000-1100 kcal, P: 50-55g, L: 25-30g, G: 150-160g (3 bữa mềm, 1 bữa phụ - VAT 8%)' },
  'BT07-11': { baseCode: 'BT07', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 33200, nutrition: 'Trưa - E: 1000-1100 kcal, P: 50-55g, L: 25-30g, G: 150-160g (3 bữa mềm, 1 bữa phụ - VAT 8%)' },
  'BT07-15': { baseCode: 'BT07', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 10200, nutrition: 'Phụ chiều - E: 1000-1100 kcal, P: 50-55g, L: 25-30g, G: 150-160g (Bữa phụ - VAT 8%)' },
  'BT07-17': { baseCode: 'BT07', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Chiều - E: 1000-1100 kcal, P: 50-55g, L: 25-30g, G: 150-160g (3 bữa mềm, 1 bữa phụ - VAT 8%)' },
  'BT08-06': { baseCode: 'BT08', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 15300, nutrition: 'Sáng - E: 450-500 kcal, P: 23-25g, L: 10-13g, G: 65-68g (Cháo xay 250ml/bữa - VAT 8%)' },
  'BT08-11': { baseCode: 'BT08', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 15300, nutrition: 'Trưa - E: 450-500 kcal, P: 23-25g, L: 10-13g, G: 65-68g (Cháo xay 250ml/bữa - VAT 8%)' },
  'BT08-17': { baseCode: 'BT08', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 15300, nutrition: 'Chiều - E: 450-500 kcal, P: 23-25g, L: 10-13g, G: 65-68g (Cháo xay 250ml/bữa - VAT 8%)' },
  'DD01-06': { baseCode: 'DD01', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Sáng - E: 1500-1600 kcal, P: 80-85g, L: 40-45g, G: 210-215g, xơ: 15-20g (VAT 8%)' },
  'DD01-11': { baseCode: 'DD01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Trưa - E: 1500-1600 kcal, P: 80-85g, L: 40-45g, G: 210-215g, xơ: 15-20g (VAT 8%)' },
  'DD01-17': { baseCode: 'DD01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 1500-1600 kcal, P: 80-85g, L: 40-45g, G: 210-215g, xơ: 15-20g (VAT 8%)' },
  'DD03-06': { baseCode: 'DD03', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 35900, nutrition: 'Sáng - E: 1700-1800 kcal, P: 105-110g, L: 50-55g, G: 225-230g, xơ: 15-20g (+ tráng miệng - VAT 8%)' },
  'DD03-11': { baseCode: 'DD03', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 44900, nutrition: 'Trưa - E: 1700-1800 kcal, P: 105-110g, L: 50-55g, G: 225-230g, xơ: 15-20g (+ tráng miệng - VAT 8%)' },
  'DD03-17': { baseCode: 'DD03', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 44900, nutrition: 'Chiều - E: 1700-1800 kcal, P: 105-110g, L: 50-55g, G: 225-230g, xơ: 15-20g (+ tráng miệng - VAT 8%)' },
  'DD04-06': { baseCode: 'DD04', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 32800, nutrition: 'Sáng - E: 1600-1700 kcal, P: 60-65g, L: 40-45g, G: 250-255g, xơ: 15-20g (Hạn chế muối - VAT 8%)' },
  'DD04-11': { baseCode: 'DD04', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Trưa - E: 1600-1700 kcal, P: 60-65g, L: 40-45g, G: 250-255g, xơ: 15-20g (Hạn chế muối - VAT 8%)' },
  'DD04-17': { baseCode: 'DD04', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 1600-1700 kcal, P: 60-65g, L: 40-45g, G: 250-255g, xơ: 15-20g (Hạn chế muối - VAT 8%)' },
  'DD05-06': { baseCode: 'DD05', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Sáng - E: 800-900 kcal, P: 45-50g, L: 20-25g, G: 115-120g, xơ: 7-10g (Cháo 500ml + cốc rau - VAT 8%)' },
  'DD05-11': { baseCode: 'DD05', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 31800, nutrition: 'Trưa - E: 800-900 kcal, P: 45-50g, L: 20-25g, G: 115-120g, xơ: 7-10g (Cháo 500ml + cốc rau - VAT 8%)' },
  'DD05-17': { baseCode: 'DD05', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Chiều - E: 800-900 kcal, P: 45-50g, L: 20-25g, G: 115-120g, xơ: 7-10g (Cháo 500ml + cốc rau - VAT 8%)' },
  'DD06A-06': { baseCode: 'DD06A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Sáng - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g, xơ: 10-15g (Súp gạo lứt 300ml - VAT 8%)' },
  'DD06A-09': { baseCode: 'DD06A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Phụ sáng - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g, xơ: 10-15g (Súp gạo lứt 300ml - VAT 8%)' },
  'DD06A-12': { baseCode: 'DD06A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Trưa - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g, xơ: 10-15g (Súp gạo lứt 300ml - VAT 8%)' },
  'DD06A-15': { baseCode: 'DD06A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Phụ chiều - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g, xơ: 10-15g (Súp gạo lứt 300ml - VAT 8%)' },
  'DD06A-18': { baseCode: 'DD06A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Chiều - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g, xơ: 10-15g (Súp gạo lứt 300ml - VAT 8%)' },
  'DD06A-21': { baseCode: 'DD06A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Phụ tối - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g, xơ: 10-15g (Súp gạo lứt 300ml - VAT 8%)' },
  'DD07A-06': { baseCode: 'DD07A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 13300, nutrition: 'Sáng - E: 600-650 kcal, P: 30-35g, L: 20-25g, G: 70-75g, xơ: 3-5g (Súp gạo lứt 100ml - VAT 8%)' },
  'DD07A-09': { baseCode: 'DD07A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 13300, nutrition: 'Phụ sáng - E: 600-650 kcal, P: 30-35g, L: 20-25g, G: 70-75g, xơ: 3-5g (Súp gạo lứt 100ml - VAT 8%)' },
  'DD07A-12': { baseCode: 'DD07A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 13300, nutrition: 'Trưa - E: 600-650 kcal, P: 30-35g, L: 20-25g, G: 70-75g, xơ: 3-5g (Súp gạo lứt 100ml - VAT 8%)' },
  'DD07A-15': { baseCode: 'DD07A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 13300, nutrition: 'Phụ chiều - E: 600-650 kcal, P: 30-35g, L: 20-25g, G: 70-75g, xơ: 3-5g (Súp gạo lứt 100ml - VAT 8%)' },
  'DD07A-18': { baseCode: 'DD07A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 13300, nutrition: 'Chiều - E: 600-650 kcal, P: 30-35g, L: 20-25g, G: 70-75g, xơ: 3-5g (Súp gạo lứt 100ml - VAT 8%)' },
  'DD07A-21': { baseCode: 'DD07A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 13300, nutrition: 'Phụ tối - E: 600-650 kcal, P: 30-35g, L: 20-25g, G: 70-75g, xơ: 3-5g (Súp gạo lứt 100ml - VAT 8%)' },
  'GM01-06': { baseCode: 'GM01', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30000, nutrition: 'Sáng - E: 1500-1600 kcal, P: 65-70g, L: 30-40g, G: 235-245g (Bệnh gan mật - VAT 8%)' },
  'GM01-11': { baseCode: 'GM01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Trưa - E: 1500-1600 kcal, P: 65-70g, L: 30-40g, G: 235-245g (Bệnh gan mật - VAT 8%)' },
  'GM01-17': { baseCode: 'GM01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Chiều - E: 1500-1600 kcal, P: 65-70g, L: 30-40g, G: 235-245g (Bệnh gan mật - VAT 8%)' },
  'GM02-06': { baseCode: 'GM02', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Sáng - E: 1700-1800 kcal, P: 70-80g, L: 30-40g, G: 280-290g (Bệnh gan mật - VAT 8%)' },
  'GM02-11': { baseCode: 'GM02', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Trưa - E: 1700-1800 kcal, P: 70-80g, L: 30-40g, G: 280-290g (Bệnh gan mật - VAT 8%)' },
  'GM02-17': { baseCode: 'GM02', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 1700-1800 kcal, P: 70-80g, L: 30-40g, G: 280-290g (Bệnh gan mật - VAT 8%)' },
  'GO01-06': { baseCode: 'GO01', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 22500, nutrition: 'Sáng - E: 1500-1600 kcal, P: 55-60g, L: 45-50g, G: 240-250g (Bệnh gút - VAT 8%)' },
  'GO01-11': { baseCode: 'GO01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Trưa - E: 1500-1600 kcal, P: 55-60g, L: 45-50g, G: 240-250g (Bệnh gút - VAT 8%)' },
  'GO01-17': { baseCode: 'GO01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Chiều - E: 1500-1600 kcal, P: 55-60g, L: 45-50g, G: 240-250g (Bệnh gút - VAT 8%)' },
  'HP01A-06': { baseCode: 'HP01A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Sáng - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g (Súp lỏng 300ml - VAT 8%)' },
  'HP01A-09': { baseCode: 'HP01A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Phụ sáng - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g (Súp lỏng 300ml - VAT 8%)' },
  'HP01A-12': { baseCode: 'HP01A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Trưa - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g (Súp lỏng 300ml - VAT 8%)' },
  'HP01A-15': { baseCode: 'HP01A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Phụ chiều - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g (Súp lỏng 300ml - VAT 8%)' },
  'HP01A-18': { baseCode: 'HP01A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Chiều - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g (Súp lỏng 300ml - VAT 8%)' },
  'HP01A-21': { baseCode: 'HP01A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Phụ tối - E: 1800-1900 kcal, P: 95-100g, L: 60-65g, G: 220-225g (Súp lỏng 300ml - VAT 8%)' },
  'HP02A-06': { baseCode: 'HP02A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12300, nutrition: 'Sáng - E: 600-650 kcal, P: 30-35g, L: 30-35g, G: 70-75g (Súp lỏng 100ml - VAT 8%)' },
  'HP02A-09': { baseCode: 'HP02A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12300, nutrition: 'Phụ sáng - E: 600-650 kcal, P: 30-35g, L: 30-35g, G: 70-75g (Súp lỏng 100ml - VAT 8%)' },
  'HP02A-12': { baseCode: 'HP02A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12300, nutrition: 'Trưa - E: 600-650 kcal, P: 30-35g, L: 30-35g, G: 70-75g (Súp lỏng 100ml - VAT 8%)' },
  'HP02A-15': { baseCode: 'HP02A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12300, nutrition: 'Phụ chiều - E: 600-650 kcal, P: 30-35g, L: 30-35g, G: 70-75g (Súp lỏng 100ml - VAT 8%)' },
  'HP02A-18': { baseCode: 'HP02A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12300, nutrition: 'Chiều - E: 600-650 kcal, P: 30-35g, L: 30-35g, G: 70-75g (Súp lỏng 100ml - VAT 8%)' },
  'HP02A-21': { baseCode: 'HP02A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12300, nutrition: 'Phụ tối - E: 600-650 kcal, P: 30-35g, L: 30-35g, G: 70-75g (Súp lỏng 100ml - VAT 8%)' },
  'NK01-06': { baseCode: 'NK01', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Sáng - E: 100 kcal (3 bữa nước cháo 200ml/bữa - VAT 8%)' },
  'NK01-11': { baseCode: 'NK01', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Trưa - E: 100 kcal (3 bữa nước cháo 200ml/bữa - VAT 8%)' },
  'NK01-17': { baseCode: 'NK01', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Chiều - E: 100 kcal (3 bữa nước cháo 200ml/bữa - VAT 8%)' },
  'TM01-06': { baseCode: 'TM01', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30000, nutrition: 'Sáng - E: 1500-1600 kcal, P: 70-75g, L: 45-50g, G: 200-210g (Hạn chế muối - VAT 8%)' },
  'TM01-11': { baseCode: 'TM01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Trưa - E: 1500-1600 kcal, P: 70-75g, L: 45-50g, G: 200-210g (Hạn chế muối - VAT 8%)' },
  'TM01-17': { baseCode: 'TM01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Chiều - E: 1500-1600 kcal, P: 70-75g, L: 45-50g, G: 200-210g (Hạn chế muối - VAT 8%)' },
  'TM02-06': { baseCode: 'TM02', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 35900, nutrition: 'Sáng - E: 1700-1800 kcal, P: 90-95g, L: 50-55g, G: 240-250g (+ tráng miệng, hạn chế muối - VAT 8%)' },
  'TM02-11': { baseCode: 'TM02', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 44900, nutrition: 'Trưa - E: 1700-1800 kcal, P: 90-95g, L: 50-55g, G: 240-250g (+ tráng miệng, hạn chế muối - VAT 8%)' },
  'TM02-17': { baseCode: 'TM02', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 44900, nutrition: 'Chiều - E: 1700-1800 kcal, P: 90-95g, L: 50-55g, G: 240-250g (+ tráng miệng, hạn chế muối - VAT 8%)' },
  'TM05-06': { baseCode: 'TM05', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Sáng - E: 1500-1600 kcal, P: 70-75g, L: 45-50g, G: 200-210g, Vit K 150mcg (VAT 8%)' },
  'TM05-11': { baseCode: 'TM05', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Trưa - E: 1500-1600 kcal, P: 70-75g, L: 45-50g, G: 200-210g, Vit K 150mcg (VAT 8%)' },
  'TM05-17': { baseCode: 'TM05', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Chiều - E: 1500-1600 kcal, P: 70-75g, L: 45-50g, G: 200-210g, Vit K 150mcg (VAT 8%)' },
  'TN01-06': { baseCode: 'TN01', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 30000, nutrition: 'Sáng - E: 1600-1700 kcal, P: 70-75g, L: 45-50g, G: 230-235g (Hạn chế muối - VAT 8%)' },
  'TN01-11': { baseCode: 'TN01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Trưa - E: 1600-1700 kcal, P: 70-75g, L: 45-50g, G: 230-235g (Hạn chế muối - VAT 8%)' },
  'TN01-12': { baseCode: 'TN01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Trưa (mức 2) - E: 1600-1700 kcal, P: 70-75g, L: 45-50g, G: 230-235g (Hạn chế muối - VAT 8%)' },
  'TN01-17': { baseCode: 'TN01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Chiều - E: 1600-1700 kcal, P: 70-75g, L: 45-50g, G: 230-235g (Hạn chế muối - VAT 8%)' },
  'TN02-06': { baseCode: 'TN02', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 31800, nutrition: 'Sáng - E: 1900-2000 kcal, P: 80-85g, L: 48-52g, G: 275-280g (Hạn chế muối - VAT 8%)' },
  'TN02-11': { baseCode: 'TN02', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Trưa - E: 1900-2000 kcal, P: 80-85g, L: 48-52g, G: 275-280g (Hạn chế muối - VAT 8%)' },
  'TN02-17': { baseCode: 'TN02', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 1900-2000 kcal, P: 80-85g, L: 48-52g, G: 275-280g (Hạn chế muối - VAT 8%)' },
  'TN04-06': { baseCode: 'TN04', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 28000, nutrition: 'Sáng - E: 1500-1600 kcal, P: 40-45g, L: 45-50g, G: 225-230g (Hạn chế muối - VAT 8%)' },
  'TN04-15': { baseCode: 'TN04', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 8200, nutrition: 'Phụ chiều - E: 1500-1600 kcal, P: 40-45g, L: 45-50g, G: 225-230g (Bữa phụ - VAT 8%)' },
  'TN04-17': { baseCode: 'TN04', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 1500-1600 kcal, P: 40-45g, L: 45-50g, G: 225-230g (Hạn chế muối - VAT 8%)' },
  'TN05A-06': { baseCode: 'TN05A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Sáng - E: 1800 kcal, P: 46g, L: 78g, G: 230g (Súp giảm đạm/natri 300ml - VAT 8%)' },
  'TN05A-09': { baseCode: 'TN05A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Phụ sáng - E: 1800 kcal, P: 46g, L: 78g, G: 230g (Súp giảm đạm/natri 300ml - VAT 8%)' },
  'TN05A-12': { baseCode: 'TN05A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Trưa - E: 1800 kcal, P: 46g, L: 78g, G: 230g (Súp giảm đạm/natri 300ml - VAT 8%)' },
  'TN05A-15': { baseCode: 'TN05A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Phụ chiều - E: 1800 kcal, P: 46g, L: 78g, G: 230g (Súp giảm đạm/natri 300ml - VAT 8%)' },
  'TN05A-18': { baseCode: 'TN05A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Chiều - E: 1800 kcal, P: 46g, L: 78g, G: 230g (Súp giảm đạm/natri 300ml - VAT 8%)' },
  'TN05A-21': { baseCode: 'TN05A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Phụ tối - E: 1800 kcal, P: 46g, L: 78g, G: 230g (Súp giảm đạm/natri 300ml - VAT 8%)' },
  'TN06A-06': { baseCode: 'TN06A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 11200, nutrition: 'Sáng - E: 600 kcal, P: 15g, L: 26g, G: 76g (Súp giảm đạm/natri 100ml - VAT 8%)' },
  'TN06A-09': { baseCode: 'TN06A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 11200, nutrition: 'Phụ sáng - E: 600 kcal, P: 15g, L: 26g, G: 76g (Súp giảm đạm/natri 100ml - VAT 8%)' },
  'TN06A-12': { baseCode: 'TN06A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 11200, nutrition: 'Trưa - E: 600 kcal, P: 15g, L: 26g, G: 76g (Súp giảm đạm/natri 100ml - VAT 8%)' },
  'TN06A-15': { baseCode: 'TN06A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 11200, nutrition: 'Phụ chiều - E: 600 kcal, P: 15g, L: 26g, G: 76g (Súp giảm đạm/natri 100ml - VAT 8%)' },
  'TN06A-18': { baseCode: 'TN06A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 11200, nutrition: 'Chiều - E: 600 kcal, P: 15g, L: 26g, G: 76g (Súp giảm đạm/natri 100ml - VAT 8%)' },
  'TN06A-21': { baseCode: 'TN06A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 11200, nutrition: 'Phụ tối - E: 600 kcal, P: 15g, L: 26g, G: 76g (Súp giảm đạm/natri 100ml - VAT 8%)' },
  'UT01-06': { baseCode: 'UT01', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 25600, nutrition: 'Sáng - E: 1600-1700 kcal, P: 80-85g, L: 40-45g, G: 230-240g (Giảm i-ốt - VAT 8%)' },
  'UT01-11': { baseCode: 'UT01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Trưa - E: 1600-1700 kcal, P: 80-85g, L: 40-45g, G: 230-240g (Giảm i-ốt - VAT 8%)' },
  'UT01-17': { baseCode: 'UT01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 1600-1700 kcal, P: 80-85g, L: 40-45g, G: 230-240g (Giảm i-ốt - VAT 8%)' },
  'BT10-06': { baseCode: 'BT10', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 6200, nutrition: 'Sáng (Trung vị SABL_FULL_MA BT10: 6.200đ - cần đối chiếu đơn giá hợp đồng)' },
  'BT10-11': { baseCode: 'BT10', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 12300, nutrition: 'Trưa (Trung vị SABL_FULL_MA BT10: 12.300đ - cần đối chiếu đơn giá hợp đồng)' },
  'BT10-17': { baseCode: 'BT10', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 11200, nutrition: 'Chiều (Trung vị SABL_FULL_MA BT10: 11.200đ - cần đối chiếu đơn giá hợp đồng)' },
  'DD2A-06': { baseCode: 'DD2A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 19800, nutrition: 'Sáng 300ml (Trung vị SABL_FULL_MA DN2A/DD2A: 19.800đ - cần đối chiếu đơn giá hợp đồng)' },
  'DD2A-09': { baseCode: 'DD2A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 14800, nutrition: 'Phụ sáng 300ml (Trung vị SABL_FULL_MA DN2A/DD2A: 14.800đ - cần đối chiếu đơn giá hợp đồng)' },
  'DD2A-12': { baseCode: 'DD2A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 11400, nutrition: 'Trưa 300ml (SABL_FULL_MA DN2A/DD2A: 11.439đ - cần đối chiếu đơn giá hợp đồng)' },
  'DD2A-15': { baseCode: 'DD2A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 14800, nutrition: 'Phụ chiều 300ml (SABL_FULL_MA DN2A/DD2A - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DD2A-18': { baseCode: 'DD2A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 14800, nutrition: 'Chiều 300ml (SABL_FULL_MA DN2A/DD2A - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DD2A-21': { baseCode: 'DD2A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 14800, nutrition: 'Phụ tối 300ml (SABL_FULL_MA DN2A/DD2A - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DD2B-06': { baseCode: 'DD2B', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20200, nutrition: 'Sáng 300ml (Trung vị SABL_FULL_MA DN2B/DD2B: 20.200đ - cần đối chiếu đơn giá hợp đồng)' },
  'DD2B-09': { baseCode: 'DD2B', sessionCode: 'SESSION_02', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12000, nutrition: 'Phụ sáng (SABL_FULL_MA DN2B/DD2B - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DD2B-11': { baseCode: 'DD2B', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12000, nutrition: 'Trưa (SABL_FULL_MA DN2B/DD2B - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DD2B-15': { baseCode: 'DD2B', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20200, nutrition: 'Phụ chiều 300ml (Trung vị SABL_FULL_MA DN2B/DD2B: 20.200đ - cần đối chiếu đơn giá hợp đồng)' },
  'DD2B-17': { baseCode: 'DD2B', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12000, nutrition: 'Chiều (SABL_FULL_MA DN2B/DD2B - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DD2B-21': { baseCode: 'DD2B', sessionCode: 'SESSION_06', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12000, nutrition: 'Phụ tối (SABL_FULL_MA DN2B/DD2B - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DN1-06': { baseCode: 'DN1', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12160, nutrition: 'Sáng (SABL_FULL_MA DN1 BGV122: 12.160đ - cần đối chiếu đơn giá hợp đồng)' },
  'DN1-09': { baseCode: 'DN1', sessionCode: 'SESSION_02', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12160, nutrition: 'Phụ sáng (SABL_FULL_MA DN1 BGV122: 12.160đ - cần đối chiếu đơn giá hợp đồng)' },
  'DN1-11': { baseCode: 'DN1', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12160, nutrition: 'Trưa (SABL_FULL_MA DN1 BGV122: 12.160đ - cần đối chiếu đơn giá hợp đồng)' },
  'DN1-15': { baseCode: 'DN1', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12160, nutrition: 'Phụ chiều (SABL_FULL_MA DN1 BGV122: 12.160đ - cần đối chiếu đơn giá hợp đồng)' },
  'DN1-17': { baseCode: 'DN1', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12160, nutrition: 'Chiều (SABL_FULL_MA DN1 BGV122: 12.160đ - cần đối chiếu đơn giá hợp đồng)' },
  'DN1-21': { baseCode: 'DN1', sessionCode: 'SESSION_06', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12160, nutrition: 'Phụ tối (SABL_FULL_MA DN1 BGV122: 12.160đ - cần đối chiếu đơn giá hợp đồng)' },
  'DN1A-06': { baseCode: 'DN1A', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Sáng 100ml (SABL_FULL_MA DN1A - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DN1A-09': { baseCode: 'DN1A', sessionCode: 'SESSION_02', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Phụ sáng (SABL_FULL_MA DN1A - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DN1A-11': { baseCode: 'DN1A', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 12160, nutrition: 'Trưa (SABL_FULL_MA DN1A BGV122: 12.160đ - cần đối chiếu đơn giá hợp đồng)' },
  'DN1A-15': { baseCode: 'DN1A', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Phụ chiều (SABL_FULL_MA DN1A - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DN1A-17': { baseCode: 'DN1A', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Chiều (SABL_FULL_MA DN1A - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'DN1A-21': { baseCode: 'DN1A', sessionCode: 'SESSION_06', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Phụ tối (SABL_FULL_MA DN1A - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'EBT01-06': { baseCode: 'EBT01', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 7700, nutrition: 'Sáng - Trẻ em (Trung vị SABL_FULL_MA EBT-01: 7.700đ - cần đối chiếu đơn giá hợp đồng)' },
  'EBT01-11': { baseCode: 'EBT01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 24100, nutrition: 'Trưa - Trẻ em (Trung vị SABL_FULL_MA EBT-01: 24.100đ - cần đối chiếu đơn giá hợp đồng)' },
  'EBT01-17': { baseCode: 'EBT01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 21200, nutrition: 'Chiều - Trẻ em (Trung vị SABL_FULL_MA EBT-01: 21.200đ - cần đối chiếu đơn giá hợp đồng)' },
  'HP03-06': { baseCode: 'HP03', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Sáng 100ml cà rốt xay (SABL_FULL_MA HP03 - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'HP03-09': { baseCode: 'HP03', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Phụ sáng 100ml cà rốt xay (SABL_FULL_MA HP03 - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'HP03-11': { baseCode: 'HP03', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Trưa 100ml cà rốt xay (SABL_FULL_MA HP03 - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'HP03-17': { baseCode: 'HP03', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Chiều 100ml cà rốt xay (SABL_FULL_MA HP03 - thiếu bảng giá tổng hợp ở sheet nguồn)' },
  'TM04-06': { baseCode: 'TM04', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 9000, nutrition: 'Sáng (Trung vị SABL_FULL_MA TM04: 9.000đ - cần đối chiếu đơn giá hợp đồng)' },
  'TM04-11': { baseCode: 'TM04', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 20600, nutrition: 'Trưa (Trung vị SABL_FULL_MA TM04: 20.600đ - cần đối chiếu đơn giá hợp đồng)' },
  'TM04-17': { baseCode: 'TM04', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 14800, nutrition: 'Chiều (Trung vị SABL_FULL_MA TM04: 14.800đ - cần đối chiếu đơn giá hợp đồng)' },
  'TN03-06': { baseCode: 'TN03', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 8400, nutrition: 'Sáng (Trung vị SABL_FULL_MA TN03: 8.400đ - cần đối chiếu đơn giá hợp đồng)' },
  'TN03-11': { baseCode: 'TN03', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 14800, nutrition: 'Trưa (Trung vị SABL_FULL_MA TN03: 14.800đ - cần đối chiếu đơn giá hợp đồng)' },
  'TN03-15': { baseCode: 'TN03', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 1200, nutrition: 'Phụ chiều (Trung vị SABL_FULL_MA TN03: 1.200đ - cần đối chiếu đơn giá hợp đồng)' },
  'TN03-17': { baseCode: 'TN03', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 15200, nutrition: 'Chiều (Trung vị SABL_FULL_MA TN03: 15.200đ - cần đối chiếu đơn giá hợp đồng)' },
  'TN04-11': { baseCode: 'TN04', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 11800, nutrition: 'Trưa 500ml (Trung vị SABL_FULL_MA TN04: 11.800đ - cần đối chiếu đơn giá hợp đồng)' },
};
export const OFFICIAL_CONTRACT_META = {
  appendixNo: '01/02/2026/PLHĐDV/BVBM-HNM',
  signedDate: '2026-07-09',
  baseContract1: '01/2025/HĐ-BVBM-HNM (29/09/2025)',
  baseContract2: '02/HĐDV/2025/BVBM-HNM (22/12/2025)',
  vatRatePercent: 8,
  totalBaseCodes: 27,
  totalMealItems: 82,
};

export function normalizeMealSession(rawSession) {
  const clean = String(rawSession ?? '').trim().toLowerCase();
  if (!clean) return 'SESSION_03';
  const byCode = CLINICAL_MEAL_SESSIONS.find(
    (s) => s.sessionCode.toLowerCase() === clean || s.hisPrefix === clean || s.hourCode === clean
  );
  if (byCode) return byCode.sessionCode;

  const byAlias = CLINICAL_MEAL_SESSIONS.find((s) =>
    s.aliases.some((alias) => clean === alias || clean.includes(alias))
  );
  return byAlias ? byAlias.sessionCode : 'SESSION_03';
}

export function resolveDepartmentName(rawDept) {
  const clean = String(rawDept ?? '').trim();
  if (!clean) return 'Khoa Lâm sàng (CSNB)';
  const lower = clean.toLowerCase();

  const exact = HOSPITAL_DEPARTMENTS.find(
    (d) => d.name.toLowerCase() === lower || d.hisCode.toLowerCase() === lower
  );
  if (exact) return exact.name;

  const matched = HOSPITAL_DEPARTMENTS.find((d) =>
    d.aliases.some((alias) => lower.includes(alias))
  );
  return matched ? matched.name : clean;
}

export function parseHospitalDietCode(rawCode) {
  const clean = String(rawCode ?? '').trim().toUpperCase();
  if (!clean) {
    return {
      fullCode: 'BT01-11',
      baseCode: 'BT01',
      groupCode: 'BT',
      groupName: DIET_PATHOLOGY_GROUPS.BT.name,
      sessionCode: 'SESSION_03',
      mealForm: 'RICE',
      station: 'Tổ bếp cơm - suất ăn bệnh lý',
      unitPrice: 34900,
      nutrition: HOSPITAL_DIET_ITEMS['BT01-11']?.nutrition || '',
    };
  }

  // Khớp trực tiếp mã đầy đủ theo bữa (VD: BT03-11, DD04-06, TN04-15, UT01-17)
  if (HOSPITAL_DIET_ITEMS[clean]) {
    const item = HOSPITAL_DIET_ITEMS[clean];
    const groupPrefix = Object.keys(DIET_PATHOLOGY_GROUPS).find((k) => item.baseCode.startsWith(k)) || 'BT';
    return {
      fullCode: clean,
      baseCode: item.baseCode,
      groupCode: groupPrefix,
      groupName: DIET_PATHOLOGY_GROUPS[groupPrefix]?.name || '',
      sessionCode: item.sessionCode,
      mealForm: item.mealForm,
      station: item.station,
      unitPrice: item.unitPrice,
      nutrition: item.nutrition,
    };
  }

  const excelMatrixMatch = /^(\d{2})\s*-\s*([A-Z0-9-]+?)-?$/.exec(clean);
  let sessionCode = 'SESSION_03';
  let baseCode = clean;

  if (excelMatrixMatch) {
    const hisPrefix = excelMatrixMatch[1];
    baseCode = excelMatrixMatch[2];
    const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.hisPrefix === hisPrefix);
    sessionCode = sessionObj ? sessionObj.sessionCode : 'SESSION_03';
    const hourCode = sessionObj ? sessionObj.hourCode : '11';
    const candidateKey = `${baseCode}-${hourCode}`;
    const candidateAltKey = hourCode === '11' ? `${baseCode}-12` : hourCode === '18' ? `${baseCode}-17` : candidateKey;
    const item = HOSPITAL_DIET_ITEMS[candidateKey] || HOSPITAL_DIET_ITEMS[candidateAltKey];
    if (item) {
      const groupPrefix = Object.keys(DIET_PATHOLOGY_GROUPS).find((k) => baseCode.startsWith(k)) || 'BT';
      return {
        fullCode: HOSPITAL_DIET_ITEMS[candidateKey] ? candidateKey : candidateAltKey,
        baseCode: item.baseCode,
        groupCode: groupPrefix,
        groupName: DIET_PATHOLOGY_GROUPS[groupPrefix]?.name || '',
        sessionCode,
        mealForm: item.mealForm,
        station: item.station,
        unitPrice: item.unitPrice,
        nutrition: item.nutrition,
      };
    }
  }

  const pdfCodeMatch = /^([A-Z0-9]+)-(\d{2})/.exec(clean);
  if (pdfCodeMatch) {
    baseCode = pdfCodeMatch[1];
    const hourCode = pdfCodeMatch[2];
    const lookupKey = `${baseCode}-${hourCode}`;
    const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.aliases.includes(`${hourCode}h`));
    sessionCode = sessionObj ? sessionObj.sessionCode : 'SESSION_03';
    if (HOSPITAL_DIET_ITEMS[lookupKey]) {
      const item = HOSPITAL_DIET_ITEMS[lookupKey];
      const groupPrefix = Object.keys(DIET_PATHOLOGY_GROUPS).find((k) => baseCode.startsWith(k)) || 'BT';
      return {
        fullCode: lookupKey,
        baseCode: item.baseCode,
        groupCode: groupPrefix,
        groupName: DIET_PATHOLOGY_GROUPS[groupPrefix]?.name || '',
        sessionCode: item.sessionCode,
        mealForm: item.mealForm,
        station: item.station,
        unitPrice: item.unitPrice,
        nutrition: item.nutrition,
      };
    }
  }

  // Nếu truyền mã gốc (VD: BT03, DD04, TN04, UT01), tìm bản ghi đầu tiên khớp baseCode trong Phụ lục 01
  const matchingEntries = Object.entries(HOSPITAL_DIET_ITEMS).filter(([, v]) => v.baseCode === clean);
  if (matchingEntries.length > 0) {
    const [matchedKey, item] = matchingEntries[0];
    const groupPrefix = Object.keys(DIET_PATHOLOGY_GROUPS).find((k) => item.baseCode.startsWith(k)) || 'BT';
    return {
      fullCode: matchedKey,
      baseCode: item.baseCode,
      groupCode: groupPrefix,
      groupName: DIET_PATHOLOGY_GROUPS[groupPrefix]?.name || '',
      sessionCode: item.sessionCode,
      mealForm: item.mealForm,
      station: item.station,
      unitPrice: item.unitPrice,
      nutrition: item.nutrition,
    };
  }

  const groupPrefix = Object.keys(DIET_PATHOLOGY_GROUPS).find((k) => baseCode.startsWith(k)) || 'BT';
  const groupInfo = DIET_PATHOLOGY_GROUPS[groupPrefix];
  const isLiquidOrSonde = ['HP', 'NK', 'DN'].includes(groupPrefix) || baseCode.includes('05') || baseCode.includes('06');

  return {
    fullCode: clean,
    baseCode,
    groupCode: groupPrefix,
    groupName: groupInfo.name,
    sessionCode,
    mealForm: isLiquidOrSonde ? 'CHAO' : 'RICE',
    station: isLiquidOrSonde ? 'Tổ bếp cháo - suất ăn bệnh lý' : groupInfo.defaultStation,
    unitPrice: groupPrefix === 'NK' ? 5000 : 34900,
    nutrition: '',
  };
}

export function parseZaloClinicalMessage(rawText) {
  const text = String(rawText ?? '').trim();
  if (!text) return null;

  const lower = text.toLowerCase();
  const isCancel =
    /huỷ|hủy|giảm|ngừng|cắt|ra viện|xuất viện|nhịn|-\s*\d+/.test(lower) &&
    !/thêm|bổ sung|tăng|\+\s*\d+/.test(lower);
  const type = isCancel ? 'DECREASE' : 'INCREASE';

  let detectedDept = HOSPITAL_DEPARTMENTS[0].name;
  let bestAliasLen = 0;
  for (const dept of HOSPITAL_DEPARTMENTS) {
    for (const alias of dept.aliases) {
      const regex = new RegExp(`(?:^|[^a-zà-ỹ0-9])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-zà-ỹ0-9])`, 'i');
      if (regex.test(lower) && alias.length > bestAliasLen) {
        bestAliasLen = alias.length;
        detectedDept = dept.name;
      }
    }
  }

  let detectedSession = CLINICAL_MEAL_SESSIONS[4];
  for (const session of CLINICAL_MEAL_SESSIONS) {
    if (session.aliases.some((alias) => new RegExp(`(?:^|[^a-zà-ỹ0-9])${alias}(?:$|[^a-zà-ỹ0-9])`, 'i').test(lower))) {
      detectedSession = session;
      break;
    }
  }

  const dietMatch = /\b((?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)0?[1-9][A-Z]?(?:-[0-9]{2})?)\b/i.exec(text);
  let baseDiet = dietMatch ? dietMatch[1].toUpperCase() : 'BT01';
  if (baseDiet === 'HP01') baseDiet = 'HP01A';
  if (baseDiet === 'DD06') baseDiet = 'DD06A';
  if (baseDiet === 'TN05') baseDiet = 'TN05A';

  const fullDietCode = baseDiet.includes('-')
    ? baseDiet
    : `${baseDiet}-${detectedSession.hourCode === '18' ? '17' : detectedSession.hourCode}`;
  const dietMeta = parseHospitalDietCode(fullDietCode);

  let patientNames = [];
  const patientSectionMatch = /(?:của\s+các\s+)?(?:bệnh\s+nhân|người\s+bệnh|bn|nb)\s*:?\s*(.+)$/i.exec(text);
  if (patientSectionMatch) {
    patientNames = patientSectionMatch[1]
      .split(/[,;\n]+|\s+và\s+/i)
      .map((name) => name.replace(/\(.*?\)/g, '').replace(/[.]+$/, '').trim())
      .filter((name) => name.length >= 4 && !/^(bữa|suất|khoa|xin|huỷ|hủy)/i.test(name));
  }

  const signedQtyMatch = /([+-]\s*\d+)\s*(?:suất)?\s*(?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)/i.exec(text)
    || /([+-]\s*\d+)/.exec(text)
    || /(?:huỷ|hủy|thêm|bổ sung|giảm)\s*0?(\d+)/i.exec(text);

  let quantity = signedQtyMatch ? Math.abs(parseInt(signedQtyMatch[1].replace(/\s+/g, ''), 10)) : 0;
  if (!quantity && patientNames.length > 0) quantity = patientNames.length;
  if (!quantity) quantity = 1;

  return {
    type,
    department: detectedDept,
    sessionCode: detectedSession.sessionCode,
    sessionLabel: detectedSession.label,
    dietCode: dietMeta.fullCode,
    quantity,
    patientNames,
    rawText: text,
  };
}

/**
 * HÀM BÓC TÁCH MULTI-ZALO THÔNG MINH, KHÔNG BỊ NHÂN ĐÔI DÒNG
 */
export function parseMultiZaloClinicalMessages(rawText) {
  const text = String(rawText ?? '').trim();
  if (!text) return [];

  const lowerText = text.toLowerCase();

  // 1. Nhận diện chuẩn tên Khoa từ toàn bộ chuỗi
  let detectedDept = HOSPITAL_DEPARTMENTS[0].name;
  let maxAliasLen = 0;
  for (const dept of HOSPITAL_DEPARTMENTS) {
    for (const alias of dept.aliases) {
      const regex = new RegExp(`(?:^|[^a-zà-ỹ0-9])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|[^a-zà-ỹ0-9])`, 'i');
      if (regex.test(lowerText) && alias.length > maxAliasLen) {
        maxAliasLen = alias.length;
        detectedDept = dept.name;
      }
    }
  }

  // 2. Nhận diện khung giờ ăn
  let detectedSession = CLINICAL_MEAL_SESSIONS[4]; // Mặc định chiều
  for (const s of CLINICAL_MEAL_SESSIONS) {
    if (s.aliases.some((alias) => new RegExp(`(?:^|[^a-zà-ỹ0-9])${alias}(?:$|[^a-zà-ỹ0-9])`, 'i').test(lowerText))) {
      detectedSession = s;
      break;
    }
  }

  // 3. Nhận diện tên bệnh nhân
  let patientNames = [];
  const patientMatch = /(?:của\s+bn|của\s+các\s+bn|của\s+bệnh\s+nhân|của\s+người\s+bệnh|bn|bệnh\s+nhân|người\s+bệnh)\s*:?\s*(.+)$/i.exec(text);
  if (patientMatch) {
    patientNames = patientMatch[1]
      .split(/[,;\n]+|\s+và\s+/i)
      .map((n) => n.replace(/\(.*?\)/g, '').replace(/[.]+$/, '').trim())
      .filter((n) => n.length >= 2);
  }
  if (patientNames.length === 0) patientNames = ['Bệnh nhân theo chỉ định'];

  // 4. Quét chính xác số lượng và mã chế độ (VD: -2BT01 hoặc -1BT01)
  const parsedActions = [];
  const regex = /([+-]?\s*\d+)\s*((?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)\d{1,2}[A-Z0-9]?(?:-[0-9]{2})?)/gi;
  let match;

  while ((match = regex.exec(text)) !== null) {
    const rawSignQty = match[1].replace(/\s+/g, '');
    const qtyNum = parseInt(rawSignQty, 10);
    const rawDiet = match[2].toUpperCase();
    const isNegative = rawSignQty.startsWith('-') || lowerText.includes('huỷ') || lowerText.includes('hủy') || lowerText.includes('giảm');

    const fullCode = rawDiet.includes('-') ? rawDiet : `${rawDiet}-${detectedSession.hourCode === '18' ? '17' : detectedSession.hourCode}`;
    const dietMeta = parseHospitalDietCode(fullCode);

    parsedActions.push({
      department: detectedDept,
      sessionCode: detectedSession.sessionCode,
      sessionLabel: detectedSession.label,
      dietCode: dietMeta.fullCode,
      type: isNegative ? 'DECREASE' : 'INCREASE',
      quantity: Math.abs(qtyNum) || 1,
      patientNames,
      rawText: text,
    });
  }

  return parsedActions;
}
