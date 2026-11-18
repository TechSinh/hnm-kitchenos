/**
 * @file hospitalDietCatalog.mjs
 * @description Danh mục chuẩn y khoa & tiết chế dinh dưỡng Bệnh viện Bạch Mai Cơ sở 2 (Ninh Bình)
 * Trích xuất chuẩn từ hệ thống HIS (TKB0013704 - BRANCH_ID 81 - room_id 15687)
 */

// 1. DANH MỤC 22 KHOA LÂM SÀNG CHUẨN & TÊN VIẾT TẮT (Dùng map file PDF, Excel HIS và tin nhắn Zalo)
export const HOSPITAL_DEPARTMENTS = [
  { stt: 1, hisCode: 'CSNBKP32', name: 'Khoa Hồi sức – Cấp cứu – Chống độc (CSNB)', aliases: ['hstc', 'chống độc', 'cấp cứu', 'hồi sức', 'hscc'] },
  { stt: 2, hisCode: 'CSNBKP02', name: 'Khoa Tim mạch (CSNB)', aliases: ['tim mạch', 'tm'] },
  { stt: 3, hisCode: 'CSNBKP03', name: 'Khoa Nhi + Sơ sinh (CSNB)', aliases: ['nhi', 'nhi1', 'nhi2', 'sơ sinh'] },
  { stt: 4, hisCode: 'CSNBKP04', name: 'Khoa Ngoại tổng hợp (CSNB)', aliases: ['ngoại', 'ngoại tổng hợp'] },
  { stt: 5, hisCode: 'CSNBKP05', name: 'Khoa Phụ sản (CSNB)', aliases: ['phụ sản', 'sản'] },
  { stt: 6, hisCode: 'CSNBKP06', name: 'Khoa Gây mê Hồi sức (CSNB)', aliases: ['gmhs', 'gây mê'] },
  { stt: 7, hisCode: 'CSNBKP07', name: 'Khoa Y học hạt nhân & Ung bướu (CSNB)', aliases: ['ung bướu', 'yhhn'] },
  { stt: 8, hisCode: 'CSNBKP08', name: 'Khoa Huyết học và Truyền máu (CSNB)', aliases: ['huyết học', 'truyền máu'] },
  { stt: 9, hisCode: 'CSNBKP09', name: 'Khoa Bệnh nhiệt đới (CSNB)', aliases: ['nhiệt đới', 'nhiệt đới1', 'nhiệt đới2', 'nhiệt đới3', 'nhiệt đợi1'] },
  { stt: 10, hisCode: 'CSNBKP10', name: 'Khoa Dị ứng – MDLS (CSNB)', aliases: ['dị ứng', 'di ứng', 'mdls'] },
  { stt: 11, hisCode: 'CSNBKP11', name: 'Khoa Hô hấp (CSNB)', aliases: ['hô hấp'] },
  { stt: 12, hisCode: 'CSNBKP12', name: 'Khoa Tiêu hoá – Gan mật (CSNB)', aliases: ['tiêu hóa', 'tiêu hoá', 'gan mật'] },
  { stt: 13, hisCode: 'CSNBKP13', name: 'Khoa Thận và lọc máu (CSNB)', aliases: ['thận', 'lọc máu'] },
  { stt: 14, hisCode: 'CSNBKP14', name: 'Khoa Nội tiết và ĐTĐ (CSNB)', aliases: ['nội tiết', 'đtđ'] },
  { stt: 15, hisCode: 'CSNBKP15', name: 'Khoa Cơ xương khớp (CSNB)', aliases: ['khớp', 'cơ xương khớp', 'cxk'] },
  { stt: 16, hisCode: 'CSNBKP16', name: 'Liên khoa Mắt – RHM (CSNB)', aliases: ['mắt', 'rhm', 'răng hàm mặt'] },
  { stt: 17, hisCode: 'CSNBKP17', name: 'Khoa Tai mũi họng (CSNB)', aliases: ['tmh', 'tmh1', 'tmh2', 'thm', 'tai mũi họng'] },
  { stt: 18, hisCode: 'CSNBKP18', name: 'Khoa Thần kinh (CSNB)', aliases: ['thần kinh', 'thần kinh1', 'thần kinh 4e', 'tk'] },
  { stt: 19, hisCode: 'CSNBKP19', name: 'Khoa Phục hồi chức năng (CSNB)', aliases: ['phcn', 'phục hồi chức năng'] },
  { stt: 20, hisCode: 'CSNBKP20', name: 'Khoa Da liễu và Bỏng (CSNB)', aliases: ['da liễu', 'bỏng'] },
  { stt: 21, hisCode: 'CSNBKP30', name: 'Khoa Tâm thần (CSNB)', aliases: ['tâm thần'] },
  { stt: 22, hisCode: 'CSNBKP36', name: 'Khoa Y Học Cổ Truyền (CSNB)', aliases: ['yhct', 'y học cổ truyền'] },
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
  'BT01-06': { baseCode: 'BT01', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Sáng - E: 360-380kcal, P: 14-16g, L: 11-13g, G: 48-52g' },
  'BT01-11': { baseCode: 'BT01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Trưa - E: 880-900kcal, P: 45-50g, L: 23-25g, G: 120-125g' },
  'BT01-17': { baseCode: 'BT01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Chiều - E: 880-900kcal, P: 45-50g, L: 23-25g, G: 120-125g' },
  'BT05-06': { baseCode: 'BT05', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Sáng - E: 250-300 kcal, P: 16-20g, L: 6-10g, G: 30-40g' },
  'BT05-11': { baseCode: 'BT05', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Trưa - E: 250-300 kcal, P: 16-20g, L: 6-10g, G: 30-40g' },
  'BT05-15': { baseCode: 'BT05', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 10200, nutrition: 'Phụ chiều - E: 200-210 kcal, P: 4-5g, L: 8-10g, G: 24-28g' },
  'BT05-17': { baseCode: 'BT05', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Chiều - E: 250-300 kcal, P: 16-20g, L: 6-10g, G: 30-40g' },

  'DD01-06': { baseCode: 'DD01', sessionCode: 'SESSION_01', mealForm: 'BUN_PHO', station: 'Tổ bếp bún - phở - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Sáng - E: 350-370 kcal, P: 15-17g, L: 8-10g, G: 50-55g, chất xơ: 2-3g' },
  'DD01-11': { baseCode: 'DD01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Trưa - E: 620-640 kcal, P: 33-35g, L: 18-20g, G: 78-82g, chất xơ: 5-6g' },
  'DD01-17': { baseCode: 'DD01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 580-600 kcal, P: 32-34g, L: 14-16g, G: 78-82g, chất xơ: 5-6g' },
  'DD05-06': { baseCode: 'DD05', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 20500, nutrition: 'Sáng - E: 250-300 kcal, P: 16-20g, L: 6-10g, G: 30-40g, chất xơ: 2-3g' },
  'DD05-11': { baseCode: 'DD05', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 31800, nutrition: 'Trưa - E: 250-300 kcal, P: 16-20g, L: 6-10g, G: 30-40g, chất xơ: 2-3g' },
  'DD05-17': { baseCode: 'DD05', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Chiều - E: 250-300 kcal, P: 16-20g, L: 6-10g, G: 30-40g, chất xơ: 2-3g' },
  'DD06A-06': { baseCode: 'DD06A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Sáng - E: 270-300 kcal, P: 15-18g, L: 9-12g, G: 27-36g, chất xơ: 3-4g' },
  'DD06A-09': { baseCode: 'DD06A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Phụ sáng - E: 270-300 kcal, P: 15-18g, L: 9-12g, G: 27-36g, chất xơ: 3-4g' },
  'DD06A-12': { baseCode: 'DD06A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Trưa - E: 270-300 kcal, P: 15-18g, L: 9-12g, G: 27-36g, chất xơ: 3-4g' },
  'DD06A-15': { baseCode: 'DD06A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Phụ chiều - E: 270-300 kcal, P: 15-18g, L: 9-12g, G: 27-36g, chất xơ: 3-4g' },
  'DD06A-18': { baseCode: 'DD06A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Chiều - E: 270-300 kcal, P: 15-18g, L: 9-12g, G: 27-36g, chất xơ: 3-4g' },
  'DD06A-21': { baseCode: 'DD06A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30700, nutrition: 'Phụ tối - E: 270-300 kcal, P: 15-18g, L: 9-12g, G: 27-36g, chất xơ: 3-4g' },

  'HP01A-06': { baseCode: 'HP01A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Sáng - E: 320-340 kcal, P: 17-19g, L: 10-12g, G: 40-42g' },
  'HP01A-09': { baseCode: 'HP01A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Phụ sáng - E: 320-340 kcal, P: 17-19g, L: 10-12g, G: 40-42g' },
  'HP01A-12': { baseCode: 'HP01A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Trưa - E: 320-340 kcal, P: 17-19g, L: 10-12g, G: 40-42g' },
  'HP01A-15': { baseCode: 'HP01A', sessionCode: 'SESSION_04', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Phụ chiều - E: 320-340 kcal, P: 17-19g, L: 10-12g, G: 40-42g' },
  'HP01A-18': { baseCode: 'HP01A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Chiều - E: 320-340 kcal, P: 17-19g, L: 10-12g, G: 40-42g' },
  'HP01A-21': { baseCode: 'HP01A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 27700, nutrition: 'Phụ tối - E: 320-340 kcal, P: 17-19g, L: 10-12g, G: 40-42g' },

  'GM01-06': { baseCode: 'GM01', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30000, nutrition: 'Sáng - E: 230-310kcal, P: 12g, L: 5g, G: 35-50g' },
  'GM01-11': { baseCode: 'GM01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Trưa - E: 600-750kcal, P: 35g, L: 16g, G: 99-102g' },
  'GM01-17': { baseCode: 'GM01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Chiều - E: 600-720kcal, P: 37g, L: 15g, G: 96-100g' },
  'GO01-06': { baseCode: 'GO01', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 22500, nutrition: 'Sáng - E: 260-280kcal, P: 8-10g, G: 40-50g, L: 4-6g' },
  'GO01-11': { baseCode: 'GO01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Trưa - E: 600-650kcal, P: 23-27g, G: 85-90g, L: 18-22g' },
  'GO01-17': { baseCode: 'GO01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Chiều - E: 620-660kcal, P: 23-27g, G: 80-90g, L: 20-24g' },
  'TM01-06': { baseCode: 'TM01', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 30000, nutrition: 'Sáng - E: 280-290kcal, P: 13-15g, G: 38-40g, L: 7-9g' },
  'TM01-11': { baseCode: 'TM01', sessionCode: 'SESSION_03', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Trưa - E: 645-655kcal, P: 20-32g, G: 86-88g, L: 19-21g' },
  'TM01-17': { baseCode: 'TM01', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 32600, nutrition: 'Chiều - E: 630-640kcal, P: 29-31g, G: 86-88g, L: 18-20g' },
  'NK01-06': { baseCode: 'NK01', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Sáng - E: 18-20kcal, P: 0.4-0.6g, G: 4-5g, L: 0g' },
  'NK01-11': { baseCode: 'NK01', sessionCode: 'SESSION_03', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Trưa - E: 18-20kcal, P: 0.4-0.6g, G: 4-5g, L: 0g' },
  'NK01-17': { baseCode: 'NK01', sessionCode: 'SESSION_05', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 5000, nutrition: 'Chiều - E: 18-20kcal, P: 0.4-0.6g, G: 4-5g, L: 0g' },

  'TN02-06': { baseCode: 'TN02', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 31800, nutrition: 'Sáng - E: 300-330kcal; P: 12-14g; L: 16-18g; G: 42-47g' },
  'TN04-06': { baseCode: 'TN04', sessionCode: 'SESSION_01', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 28000, nutrition: 'Sáng - E: 320-330kcal; P: 11-13g; L: 9-11g; G: 175-180g' },
  'TN04-15': { baseCode: 'TN04', sessionCode: 'SESSION_04', mealForm: 'CHAO', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 8200, nutrition: 'Phụ chiều - E: 150-160kcal; P: 3-5g; L: 0.2g; G: 16-18g' },
  'TN04-17': { baseCode: 'TN04', sessionCode: 'SESSION_05', mealForm: 'RICE', station: 'Tổ bếp cơm - suất ăn bệnh lý', unitPrice: 34900, nutrition: 'Chiều - E: 650-670kcal; P: 17-19g; L: 21-23g; G: 87-96g' },
  'TN05A-06': { baseCode: 'TN05A', sessionCode: 'SESSION_01', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Sáng - E: 330-360 kcal, P: 9-12g, L: 12-15g, G: 45-50g' },
  'TN05A-09': { baseCode: 'TN05A', sessionCode: 'SESSION_02', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Phụ sáng - E: 330-360 kcal, P: 9-12g, L: 12-15g, G: 45-50g' },
  'TN05A-12': { baseCode: 'TN05A', sessionCode: 'SESSION_03', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Trưa - E: 330-360 kcal, P: 9-12g, L: 12-15g, G: 45-50g' },
  'TN05A-18': { baseCode: 'TN05A', sessionCode: 'SESSION_05', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Chiều - E: 330-360 kcal, P: 9-12g, L: 12-15g, G: 45-50g' },
  'TN05A-21': { baseCode: 'TN05A', sessionCode: 'SESSION_06', mealForm: 'SONDE', station: 'Tổ bếp cháo - suất ăn bệnh lý', unitPrice: 24600, nutrition: 'Phụ tối - E: 330-360 kcal, P: 9-12g, L: 12-15g, G: 45-50g' },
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
      unitPrice: 30700,
      nutrition: '',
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
        fullCode: item.baseCode + '-' + (HOSPITAL_DIET_ITEMS[candidateKey] ? hourCode : (hourCode === '11' ? '12' : '17')),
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
    unitPrice: groupPrefix === 'NK' ? 5000 : 30700,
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

  const dietMatch = /\b((?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)[0-9]{1,2}[A-Z]?(?:-[0-9]{2})?)\b/i.exec(text);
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
  const regex = /([+-]?\s*\d+)\s*((?:BT|DD|DN|EBT|GM|GO|HP|NK|TM|TN|UT)[0-9]{1,2}[A-Z]?(?:-[0-9]{2})?)/gi;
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