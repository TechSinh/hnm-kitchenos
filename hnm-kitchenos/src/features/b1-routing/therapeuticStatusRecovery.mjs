import { canDiscardFailedBomRequest } from '../dishes/bomRequestDisposition.mjs';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateStatusRequest(request) {
  if (!request || typeof request !== 'object'
    || !uuid.test(request.batchId) || !uuid.test(request.key)
    || !['PREPARING', 'PACKAGED', 'DELIVERED'].includes(request.status)
    || !Array.isArray(request.orderIds) || request.orderIds.length === 0
    || request.orderIds.some((id) => typeof id !== 'string' || !uuid.test(id))
    || new Set(request.orderIds.map((id) => id.toLowerCase())).size !== request.orderIds.length) {
    throw new Error('Dữ liệu yêu cầu lâm sàng đang chờ không hợp lệ.');
  }
  return request;
}

export function recoverStatusRequest(storage, storageKey) {
  if (!storageKey) throw new Error('Không xác định được tài khoản để khôi phục yêu cầu.');
  const saved = storage.getItem(storageKey);
  return saved === null ? null : validateStatusRequest(JSON.parse(saved));
}

export function statusResponseMatches(request, result) {
  const expected = [...request.orderIds].sort();
  return Array.isArray(result)
    && result.length === request.orderIds.length
    && result.every((id) => typeof id === 'string')
    && [...result].sort().every((id, index) => id === expected[index]);
}

export async function executeStatusRequest({ storage, storageKey, request, isRetry, send }) {
  validateStatusRequest(request);
  if (!storageKey) throw new Error('Không xác định được tài khoản để lưu yêu cầu.');
  const existing = recoverStatusRequest(storage, storageKey);
  if ((!isRetry && existing) || (isRetry && (!existing
    || existing.key !== request.key || existing.batchId !== request.batchId
    || existing.status !== request.status || !statusResponseMatches(existing, request.orderIds)))) {
    throw new Error('Yêu cầu đang chờ đã thay đổi; cần đối soát trước khi tiếp tục.');
  }
  storage.setItem(storageKey, JSON.stringify(request));
  const response = await send(request);
  if (response.error) {
    if (canDiscardFailedBomRequest(response.error, isRetry)) storage.removeItem(storageKey);
    throw response.error;
  }
  if (!statusResponseMatches(request, response.data)) {
    throw new Error('RPC trả danh sách y lệnh không hợp lệ; cần gửi lại cùng yêu cầu.');
  }
  storage.removeItem(storageKey);
  return response.data;
}
