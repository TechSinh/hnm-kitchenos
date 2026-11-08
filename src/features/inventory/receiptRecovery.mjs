import { canDiscardFailedBomRequest } from '../dishes/bomRequestDisposition.mjs';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateReceipt(request) {
  if (!request || typeof request !== 'object'
    || typeof request.key !== 'string' || !uuid.test(request.key)
    || typeof request.ingredientId !== 'string' || !request.ingredientId.trim()
    || !(request.batchCode === null || (typeof request.batchCode === 'string' && request.batchCode.length <= 50))
    || !Number.isFinite(request.quantity) || request.quantity <= 0
    || !Number.isFinite(request.unitCost) || request.unitCost < 0
    || typeof request.expiryDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(request.expiryDate)
    || typeof request.receivedAt !== 'string' || !Number.isFinite(Date.parse(request.receivedAt))) {
    throw new Error('Dữ liệu yêu cầu nhập kho không hợp lệ.');
  }
  return request;
}

export function recoverReceipt(storage, storageKey) {
  if (!storageKey) throw new Error('Không xác định được tài khoản nhập kho.');
  const saved = storage.getItem(storageKey);
  return saved === null ? null : validateReceipt(JSON.parse(saved));
}

export async function executeReceipt({ storage, storageKey, request, isRetry, send }) {
  validateReceipt(request);
  const existing = recoverReceipt(storage, storageKey);
  if ((!isRetry && existing) || (isRetry && (!existing || JSON.stringify(existing) !== JSON.stringify(request)))) {
    throw new Error('Yêu cầu nhập kho đang chờ đã thay đổi; cần đối soát.');
  }
  storage.setItem(storageKey, JSON.stringify(request));
  const response = await send(request);
  if (response.error) {
    if (canDiscardFailedBomRequest(response.error, isRetry)) storage.removeItem(storageKey);
    throw response.error;
  }
  if (typeof response.data !== 'string' || !uuid.test(response.data)) {
    throw new Error('RPC không trả mã lô hợp lệ; cần gửi lại cùng yêu cầu.');
  }
  storage.removeItem(storageKey);
  return response.data;
}
