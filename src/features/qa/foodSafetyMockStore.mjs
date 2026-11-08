import { validateInspection, validatePrep, validateThaw } from './foodSafetyRules.mjs';

const logs = [];
const inspections = [];

export function getMockLogs() {
  return structuredClone(logs);
}

export function saveMockLog({ id, type, data, note }) {
  if (!id) throw new Error('Thiếu khóa chống trùng nhật ký.');
  const validation = type === 'THAW' ? validateThaw(data) : type === 'PREP' ? validatePrep(data) : 'Loại nhật ký không hợp lệ.';
  if (validation) throw new Error(validation);
  const existing = logs.find(log => log.id === id);
  if (existing) {
    if (existing.log_type !== type || JSON.stringify(existing.data) !== JSON.stringify(data)) throw new Error('Khóa chống trùng đã được dùng cho nội dung khác.');
    return structuredClone(existing);
  }
  const record = { id, log_type: type, data: structuredClone(data), note, created_at: new Date().toISOString() };
  logs.push(record);
  return structuredClone(record);
}

export function getMockInspections() {
  return structuredClone(inspections);
}

export function saveMockInspection(payload) {
  const details = payload.p_details;
  if (!details || !payload.p_key || !payload.p_batch || !payload.p_dish?.trim() || !payload.p_signature?.trim()) throw new Error('Thông tin kiểm thực 3 bước không hợp lệ.');
  const error = validateInspection({ ...details, step: payload.p_step, sampleAmount: payload.p_amount, storageTemp: payload.p_storage });
  if (error) throw new Error(error);
  if (details.thawLogId && (payload.p_step !== 2 || !logs.some(log => log.id === details.thawLogId && log.log_type === 'THAW'))) {
    throw new Error('C.5.05-BM: Nhật ký rã đông không hợp lệ cho Mẫu số 2.');
  }
  const existing = inspections.find(record => record.id === payload.p_key);
  if (existing) {
    if (JSON.stringify(existing.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho nội dung kiểm thực khác.');
    return structuredClone(existing);
  }
  const now = Date.now();
  const record = {
    id: payload.p_key, step_type: payload.p_step, dish_name: payload.p_dish,
    production_batch_id: payload.p_batch, sample_box_code: payload.p_box,
    sample_weight_ml: payload.p_amount, storage_temp: payload.p_storage,
    inspector_signature: payload.p_signature, sample_type: details.sampleType,
    inspection_details: structuredClone(details), thaw_log_id: details.thawLogId || null,
    status: 'Storing', created_at: new Date(now).toISOString(),
    expiry_time: new Date(now + 86400000).toISOString(), payload: structuredClone(payload)
  };
  inspections.push(record);
  return structuredClone(record);
}

export function disposeMockInspection(id, key, now = Date.now()) {
  if (!id || !key) throw new Error('Thiếu mã mẫu hoặc khóa chống trùng.');
  const item = inspections.find(record => record.id === id);
  if (!item) throw new Error('Không tìm thấy mẫu kiểm thực.');
  if (!Number.isFinite(Date.parse(item.expiry_time)) || Date.parse(item.expiry_time) > now) throw new Error('C.5.05-BM: Chưa đủ 24 giờ lưu mẫu.');
  if (item.disposal_key && item.disposal_key !== key) throw new Error('Mẫu đã được hủy.');
  if (inspections.some(record => record.id !== id && record.disposal_key === key)) throw new Error('Khóa chống trùng đã được dùng cho thao tác khác.');
  item.status = 'Disposed';
  item.disposal_key = key;
  return structuredClone(item);
}
