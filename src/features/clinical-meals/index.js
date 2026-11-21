// src/features/clinical-meals/index.js

// 1. Quản lý y lệnh suất ăn chính
export { default as ClinicalMealsManager } from './ClinicalMealsManager';

// 2. Quản lý hồ sơ bệnh nhân
export { default as PatientManager } from './PatientManager';

// 3. Điều chỉnh phần ăn linh hoạt theo ngày/bữa
export { default as MealPortionAdjustment } from './MealPortionAdjustment';

// 4. Giao nhận suất ăn theo chế độ bệnh lý (SABL)
export { default as SablDeliveryDialog } from './SablDeliveryDialog';

// 5. Modal thông tin bàn giao & chữ ký điện tử người nhận
export { default as DeliveryHandoverInfoModal } from './DeliveryHandoverInfoModal';

// 6. Tiện ích bóc tách tin nhắn Dinh Dưỡng & xuất báo cáo Excel (.xlsx) chuẩn Hoàng Nhật Minh
export * from './nutritionMessageParser.mjs';
export * from './clinicalMealsExportXlsx.mjs';

// 7. Từ điển chuẩn Khoa phòng, Khung giờ & 46+ Mã chế độ ăn Bạch Mai CS2
export * from './hospitalDietCatalog.mjs';

// 8. Quy tắc quản trị Tổ SABL: Ma trận kỹ năng (>= Cấp 2), Tự động đề xuất OT & KPI (20%/15%)
export * from './sablGovernance.mjs';
