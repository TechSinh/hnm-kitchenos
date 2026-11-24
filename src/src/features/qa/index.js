// src/features/qa/index.js

// 1. Kiểm thực 3 bước & Nhật ký sơ chế/chế biến
export { default as ThreeStepInspector } from './ThreeStepInspector';
export { default as FoodPreparationLog } from './FoodPreparationLog';

// 2. Quản lý HACCP & Điểm kiểm soát tới hạn (CCP)
export { default as HaccpSampleManager } from './HaccpSampleManager';
export { default as CCPMonitor } from './CCPMonitor';

// 3. Truy xuất nguồn gốc & Sự cố ATTP
export { default as TraceabilityManager } from './TraceabilityManager';
export { default as FoodSafetyIncidents } from './FoodSafetyIncidents';
export { default as InspectionAndPenalty } from './InspectionAndPenalty';

// 4. Khảo sát CSAT & Đào tạo trực quan (Aidet)
export { default as SatisfactionSurvey } from './SatisfactionSurvey';
export { default as CsatMonitor } from './CsatMonitor';
export { default as PublicSurvey } from './PublicSurvey';
export { default as AidetVisualTraining } from './AidetVisualTraining';
export { default as VisualQuizManager } from './VisualQuizManager';
export { default as SopAssessmentPreview } from './SopAssessmentPreview';
export { default as ViolationModal } from './ViolationModal';