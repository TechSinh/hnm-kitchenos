// src/features/clinical-meals/index.js

// 1. Quản lý y lệnh suất ăn chính
export { default as ClinicalMealsManager } from './ClinicalMealsManager';

// 2. Quản lý hồ sơ bệnh nhân
export { default as PatientManager } from './PatientManager';

// 3. Điều chỉnh phần ăn linh hoạt theo ngày/bữa
export { default as MealPortionAdjustment } from './MealPortionAdjustment';

// 4. Giao nhận suất ăn theo chế độ bệnh lý (SABL)
export { default as SablDeliveryDialog } from './SablDeliveryDialog';