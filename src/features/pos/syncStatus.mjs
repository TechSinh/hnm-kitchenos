export function validatePosSyncStatus(value) {
  if (!value || typeof value !== 'object'
    || !Number.isSafeInteger(value.devices) || value.devices < 0
    || !Number.isSafeInteger(value.synced) || value.synced < 0 || value.synced > value.devices
    || value.close_available !== false) {
    throw new Error('Trạng thái đồng bộ POS không hợp lệ hoặc chưa được hỗ trợ; chốt sổ vẫn khóa.');
  }
  return value;
}
