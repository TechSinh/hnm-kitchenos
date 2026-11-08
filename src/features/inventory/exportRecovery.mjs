import { canDiscardFailedBomRequest } from '../dishes/bomRequestDisposition.mjs';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const types = ['INTERNAL_B1', 'TRANSFER_T1', 'TRANSFER_T4', 'WASTE'];

export function validateExport(request) {
  if (!request || typeof request !== 'object'
    || typeof request.key !== 'string' || !uuid.test(request.key)
    || typeof request.code !== 'string' || !request.code.trim()
    || typeof request.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(request.date)
    || !types.includes(request.type) || typeof request.notes !== 'string'
    || !Array.isArray(request.warehouses) || request.warehouses.length !== 1
    || typeof request.warehouses[0] !== 'string' || !request.warehouses[0].trim()
    || !Array.isArray(request.items) || request.items.length < 1 || request.items.length > 500
    || request.items.some(item => !item || typeof item.ingredient_id !== 'string' || !item.ingredient_id.trim()
      || !Number.isFinite(item.quantity) || item.quantity <= 0 || item.quantity >= 1e12
      || !Number.isSafeInteger(Math.round(item.quantity * 1000))
      || Math.abs(item.quantity * 1000 - Math.round(item.quantity * 1000)) > 1e-7)) {
    throw new Error('Dữ liệu yêu cầu xuất kho không hợp lệ.');
  }
  return request;
}

export function recoverExport(storage, storageKey) {
  if (!storageKey) throw new Error('Không xác định được tài khoản xuất kho.');
  const saved = storage.getItem(storageKey);
  return saved === null ? null : validateExport(JSON.parse(saved));
}

export async function executeExport({ storage, storageKey, request, isRetry, send }) {
  validateExport(request);
  const existing = recoverExport(storage, storageKey);
  if ((!isRetry && existing) || (isRetry && (!existing || JSON.stringify(existing) !== JSON.stringify(request)))) {
    throw new Error('Yêu cầu xuất kho đang chờ đã thay đổi; cần đối soát.');
  }
  storage.setItem(storageKey, JSON.stringify(request));
  const response = await send(request);
  if (response.error) {
    if (canDiscardFailedBomRequest(response.error, isRetry)) storage.removeItem(storageKey);
    throw response.error;
  }
  if (typeof response.data !== 'string' || !uuid.test(response.data)) {
    throw new Error('RPC không trả mã phiếu hợp lệ; cần gửi lại cùng yêu cầu.');
  }
  storage.removeItem(storageKey);
  return response.data;
}
