import { supabase } from '../lib/supabase';

export interface PosTransactionRequest {
  p_catalog_source: 'DISH' | 'MENU';
  p_items: Array<{ item_id: string; quantity: number }>;
  p_method: 'CASH' | 'QR_TRANSFER';
  p_amount_collected: number;
  p_customer_type: string;
  p_floor: number | null;
  p_location: string | null;
  p_device_id: string;
  p_device_secret: string;
}

export type QueuedPosStatus = 'PENDING' | 'NEEDS_REVIEW';

interface QueuedPosTransaction {
  idempotencyKey: string;
  originUserId: string;
  request: PosTransactionRequest;
  createdAt: number;
  /** Số lần máy chủ trả lời từ chối (không tính lỗi mạng/xác thực). Bản ghi cũ không có field này. */
  attempts?: number;
  lastError?: string;
  status?: QueuedPosStatus;
}

/** Sau chừng này lần máy chủ từ chối, đơn chuyển sang "cần đối soát" và không chặn các đơn sau. */
export const MAX_SERVER_REJECTIONS = 3;

export interface PosOutboxFlushResult {
  processed: number;
  /** Tổng số đơn còn trong hàng đợi (gồm cả đơn cần đối soát) — tiền chưa lên máy chủ. */
  remaining: number;
  needsReview: number;
  error: string | null;
}

export interface PosOutboxSummary {
  total: number;
  needsReview: number;
}

/**
 * Phân loại lỗi RPC:
 * - TRANSIENT: mạng, quá tải, hết phiên đăng nhập... Thử lại sau được; DỪNG hàng đợi để giữ thứ tự, không tính lần thử.
 * - REJECTED: máy chủ đã nhận và trả lỗi nghiệp vụ/dữ liệu. Tính lần thử; quá ngưỡng thì cần đối soát tay.
 */
export function classifyRpcFailure(
  status: number | undefined,
  error: { message?: string; code?: string } | null | undefined,
): 'TRANSIENT' | 'REJECTED' {
  if (status === 0 || status === 408 || status === 429 || status === 401 || status === 403) return 'TRANSIENT';
  if (typeof status === 'number' && status >= 500) return 'TRANSIENT';
  const message = String(error?.message || '');
  if (/failed to fetch|network|timeout|timed out|load failed|jwt|token|expired|not authenticated/i.test(message)) {
    return 'TRANSIENT';
  }
  return 'REJECTED';
}

const DATABASE_NAME = 'hnm-kitchenos-pos';
const STORE_NAME = 'pending-transactions';
const CHANGE_EVENT = 'hnm-pos-outbox-change';

let databasePromise: Promise<IDBDatabase> | null = null;
let flushPromise: Promise<PosOutboxFlushResult> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Trình duyệt này không hỗ trợ lưu hàng đợi POS ngoại tuyến.'));
  }
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME, { keyPath: 'idempotencyKey' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        databasePromise = null;
        reject(request.error || new Error('Không thể mở hàng đợi POS ngoại tuyến.'));
      };
      request.onblocked = () => {
        databasePromise = null;
        reject(new Error('Hàng đợi POS đang bị khóa bởi một phiên bản ứng dụng khác.'));
      };
    });
  }
  return databasePromise;
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Không thể cập nhật hàng đợi POS.'));
    transaction.onabort = () => reject(transaction.error || new Error('Cập nhật hàng đợi POS đã bị hủy.'));
  });
}

function notifyOutboxChanged(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export async function enqueuePosTransaction(
  request: PosTransactionRequest,
  idempotencyKey: string,
  originUserId: string,
): Promise<void> {
  if (request.p_method !== 'CASH') {
    throw new Error('Chỉ có thể xếp hàng ngoại tuyến cho giao dịch tiền mặt.');
  }
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  const store = transaction.objectStore(STORE_NAME);
  const completed = transactionComplete(transaction);
  let operationError: unknown;
  try {
    await new Promise<void>((resolve, reject) => {
      const lookup = store.get(idempotencyKey);
      lookup.onsuccess = () => {
        const existing = lookup.result as QueuedPosTransaction | undefined;
        if (existing) {
          if (existing.originUserId !== originUserId || JSON.stringify(existing.request) !== JSON.stringify(request)) {
            transaction.abort();
            reject(new Error('Mã chống trùng đã được dùng cho một giao dịch POS khác.'));
            return;
          }
          resolve();
          return;
        }
        const write = store.add({ idempotencyKey, originUserId, request, createdAt: Date.now() } satisfies QueuedPosTransaction);
        write.onsuccess = () => resolve();
        write.onerror = () => reject(write.error || new Error('Không thể lưu giao dịch POS ngoại tuyến.'));
      };
      lookup.onerror = () => reject(lookup.error || new Error('Không thể kiểm tra giao dịch POS đang chờ.'));
    });
  } catch (error) {
    operationError = error;
  }
  try {
    await completed;
  } catch (error) {
    if (!operationError) operationError = error;
  }
  if (operationError) throw operationError;
  notifyOutboxChanged();
}

export async function getQueuedPosTransactionCount(): Promise<number> {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readonly');
  const count = await new Promise<number>((resolve, reject) => {
    const request = transaction.objectStore(STORE_NAME).count();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Không thể đọc số giao dịch POS đang chờ.'));
  });
  await transactionComplete(transaction);
  return count;
}

async function getQueuedPosTransactions(): Promise<QueuedPosTransaction[]> {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readonly');
  const records = await new Promise<QueuedPosTransaction[]>((resolve, reject) => {
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve((request.result as QueuedPosTransaction[]).sort((a, b) => a.createdAt - b.createdAt));
    request.onerror = () => reject(request.error || new Error('Không thể đọc hàng đợi POS.'));
  });
  await transactionComplete(transaction);
  return records;
}

async function removeQueuedPosTransaction(idempotencyKey: string): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  transaction.objectStore(STORE_NAME).delete(idempotencyKey);
  await transactionComplete(transaction);
}

async function updateQueuedPosTransaction(record: QueuedPosTransaction): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  transaction.objectStore(STORE_NAME).put(record);
  await transactionComplete(transaction);
}

export async function getPosOutboxSummary(): Promise<PosOutboxSummary> {
  const records = await getQueuedPosTransactions();
  return { total: records.length, needsReview: records.filter((r) => r.status === 'NEEDS_REVIEW').length };
}

export interface PosOutboxEntry {
  idempotencyKey: string;
  createdAt: number;
  status: QueuedPosStatus;
  attempts: number;
  lastError: string;
  amount: number;
  method: PosTransactionRequest['p_method'];
  itemCount: number;
  location: string;
}

/** Danh sách đơn đang nằm trên máy này để thu ngân/quản lý đối soát. KHÔNG trả device secret. */
export async function listPosOutboxEntries(): Promise<PosOutboxEntry[]> {
  const records = await getQueuedPosTransactions();
  return records.map((record) => ({
    idempotencyKey: record.idempotencyKey,
    createdAt: record.createdAt,
    status: record.status === 'NEEDS_REVIEW' ? 'NEEDS_REVIEW' : 'PENDING',
    attempts: record.attempts ?? 0,
    lastError: record.lastError ?? '',
    amount: Number(record.request.p_amount_collected) || 0,
    method: record.request.p_method,
    itemCount: record.request.p_items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    location: record.request.p_location ?? '',
  }));
}

/** Đưa các đơn "cần đối soát" về hàng chờ thường (sau khi quản trị đã xử lý nguyên nhân). Không xóa đơn nào. */
export async function requeuePosReviewTransactions(): Promise<number> {
  const records = await getQueuedPosTransactions();
  let changed = 0;
  for (const record of records) {
    if (record.status !== 'NEEDS_REVIEW') continue;
    await updateQueuedPosTransaction({ ...record, status: 'PENDING', attempts: 0 });
    changed += 1;
  }
  if (changed > 0) notifyOutboxChanged();
  return changed;
}

/** Chỉ một tab/cửa sổ được đồng bộ tại một thời điểm (nếu trình duyệt hỗ trợ Web Locks). Server vẫn idempotent. */
function withFlushLock(run: () => Promise<PosOutboxFlushResult>): Promise<PosOutboxFlushResult> {
  const locks = typeof navigator !== 'undefined'
    ? (navigator as unknown as { locks?: { request: (name: string, options: object, cb: (lock: unknown) => Promise<PosOutboxFlushResult>) => Promise<PosOutboxFlushResult> } }).locks
    : undefined;
  if (!locks?.request) return run();
  return locks.request('hnm-pos-outbox-flush', { ifAvailable: true }, async (lock) => {
    if (lock) return run();
    const summary = await getPosOutboxSummary();
    return { processed: 0, remaining: summary.total, needsReview: summary.needsReview, error: null };
  });
}

async function flushOnce(): Promise<PosOutboxFlushResult> {
  let processed = 0;
  let lastRejection: string | null = null;
  const stop = async (error: string): Promise<PosOutboxFlushResult> => {
    const summary = await getPosOutboxSummary();
    return { processed, remaining: summary.total, needsReview: summary.needsReview, error };
  };

  const records = await getQueuedPosTransactions();
  for (const record of records) {
    if (record.status === 'NEEDS_REVIEW') continue;
    if (!navigator.onLine) break;
    if (!record.request.p_device_id || !record.request.p_device_secret) {
      return stop('Giao dịch ngoại tuyến cũ chưa gắn thiết bị. Giữ nguyên hàng đợi và liên hệ quản trị viên để đối soát.');
    }

    let response: { error: { message?: string; code?: string } | null; status?: number };
    try {
      response = await supabase.rpc('fn_create_pos_transaction_device', {
        ...record.request,
        p_origin_user_id: record.originUserId,
        p_idempotency_key: record.idempotencyKey,
      });
    } catch (thrown) {
      return stop(thrown instanceof Error ? thrown.message : 'Mất kết nối khi đồng bộ hàng đợi POS.');
    }

    if (response.error) {
      if (classifyRpcFailure(response.status, response.error) === 'TRANSIENT') {
        return stop(response.error.message || 'Không thể đồng bộ hàng đợi POS.');
      }
      const attempts = (record.attempts ?? 0) + 1;
      const message = response.error.message || 'Máy chủ từ chối giao dịch.';
      await updateQueuedPosTransaction({
        ...record,
        attempts,
        lastError: message,
        status: attempts >= MAX_SERVER_REJECTIONS ? 'NEEDS_REVIEW' : 'PENDING',
      });
      lastRejection = message;
      continue; // một đơn bị từ chối không được chặn các đơn phía sau
    }

    await removeQueuedPosTransaction(record.idempotencyKey);
    processed += 1;
  }

  const summary = await getPosOutboxSummary();
  return {
    processed,
    remaining: summary.total,
    needsReview: summary.needsReview,
    error: lastRejection ? `Máy chủ từ chối một số giao dịch: ${lastRejection}` : null,
  };
}

export function flushPosTransactionOutbox(): Promise<PosOutboxFlushResult> {
  if (flushPromise) return flushPromise;
  flushPromise = withFlushLock(flushOnce).finally(() => {
    flushPromise = null;
    notifyOutboxChanged();
  });
  return flushPromise;
}

export function subscribeToPosOutboxChanges(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}
