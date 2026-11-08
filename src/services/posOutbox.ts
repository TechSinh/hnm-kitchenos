import { isMockDataEnabled, supabase } from '../lib/supabase';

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

interface QueuedPosTransaction {
  idempotencyKey: string;
  originUserId: string;
  request: PosTransactionRequest;
  createdAt: number;
}

const DATABASE_NAME = 'hnm-kitchenos-pos';
const STORE_NAME = 'pending-transactions';
const CHANGE_EVENT = 'hnm-pos-outbox-change';

let databasePromise: Promise<IDBDatabase> | null = null;
let flushPromise: Promise<{ processed: number; remaining: number; error: string | null }> | null = null;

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

export function flushPosTransactionOutbox(): Promise<{ processed: number; remaining: number; error: string | null }> {
  if (flushPromise) return flushPromise;
  flushPromise = (async () => {
    let processed = 0;
    try {
      if (isMockDataEnabled) {
        const remaining = await getQueuedPosTransactionCount();
        return {
          processed,
          remaining,
          error: remaining > 0 ? 'Mock Data không đồng bộ các giao dịch POS đang chờ.' : null,
        };
      }
      const records = await getQueuedPosTransactions();
      for (const record of records) {
        if (!navigator.onLine) break;
        if (!record.request.p_device_id || !record.request.p_device_secret) {
          return {
            processed,
            remaining: await getQueuedPosTransactionCount(),
            error: 'Giao dịch ngoại tuyến cũ chưa gắn thiết bị. Giữ nguyên hàng đợi và liên hệ quản trị viên để đối soát.',
          };
        }
        const { error } = await supabase.rpc('fn_create_pos_transaction_device', {
          ...record.request,
          p_origin_user_id: record.originUserId,
          p_idempotency_key: record.idempotencyKey,
        });
        if (error) {
          return {
            processed,
            remaining: await getQueuedPosTransactionCount(),
            error: error.message,
          };
        }
        await removeQueuedPosTransaction(record.idempotencyKey);
        processed += 1;
      }
      return { processed, remaining: await getQueuedPosTransactionCount(), error: null };
    } finally {
      flushPromise = null;
      notifyOutboxChanged();
    }
  })();
  return flushPromise;
}

export function subscribeToPosOutboxChanges(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}
