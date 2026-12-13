// Test hàng đợi POS ngoại tuyến bằng IndexedDB giả (fake-indexeddb).
// Mỗi test mở module mới + kho IndexedDB mới để không dính trạng thái của test trước.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';

type OutboxModule = typeof import('./posOutbox');
type RpcResult = { error: { message: string; code?: string } | null; status?: number };

let outbox: OutboxModule;
let rpc: ReturnType<typeof vi.fn>;
let clock = 1_000;

function request(tag: string) {
  return {
    p_catalog_source: 'MENU' as const,
    p_items: [{ item_id: tag, quantity: 1 }],
    p_method: 'CASH' as const,
    p_amount_collected: 10000,
    p_customer_type: 'Khách lẻ',
    p_floor: 2,
    p_location: 'Tầng 2',
    p_device_id: 'dev-1',
    p_device_secret: 'secret-1',
  };
}

const OK: RpcResult = { error: null, status: 200 };
const REJECT = (message: string): RpcResult => ({ error: { message, code: 'P0001' }, status: 400 });
const NETWORK: RpcResult = { error: { message: 'TypeError: Failed to fetch' }, status: 0 };

async function enqueue(key: string, tag = key) {
  await outbox.enqueuePosTransaction(request(tag), key, 'user-1');
}

beforeEach(async () => {
  (globalThis as unknown as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
  (globalThis as unknown as { window: EventTarget }).window = new EventTarget();
  vi.stubGlobal('navigator', { onLine: true });
  clock = 1_000;
  vi.spyOn(Date, 'now').mockImplementation(() => (clock += 10));
  vi.resetModules();
  vi.doMock('../lib/supabase', () => ({ supabase: { rpc: vi.fn() } }));
  const supabaseModule = await import('../lib/supabase');
  rpc = supabaseModule.supabase.rpc as unknown as ReturnType<typeof vi.fn>;
  outbox = await import('./posOutbox');
});

describe('posOutbox', () => {
  it('listPosOutboxEntries trả giờ, tiền, trạng thái và KHÔNG lộ device secret', async () => {
    await enqueue('k1');
    const entries = await outbox.listPosOutboxEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ idempotencyKey: 'k1', amount: 10000, method: 'CASH', itemCount: 1, status: 'PENDING', location: 'Tầng 2' });
    expect(JSON.stringify(entries)).not.toContain('secret-1');
  });

  it('đồng bộ theo thứ tự tạo đơn (FIFO) dù khóa idempotency sắp xếp khác', async () => {
    // Khóa sắp theo bảng chữ cái là a, m, z; nhưng thứ tự tạo là z, a, m.
    await enqueue('z-first');
    await enqueue('a-second');
    await enqueue('m-third');
    rpc.mockResolvedValue(OK);

    const result = await outbox.flushPosTransactionOutbox();

    expect(rpc.mock.calls.map((c) => (c[1] as { p_idempotency_key: string }).p_idempotency_key)).toEqual([
      'z-first',
      'a-second',
      'm-third',
    ]);
    expect(result).toMatchObject({ processed: 3, remaining: 0, needsReview: 0, error: null });
  });

  it('lỗi mạng dừng hàng đợi, giữ nguyên mọi đơn và không tính lần thử', async () => {
    await enqueue('t1');
    await enqueue('t2');
    rpc.mockResolvedValueOnce(OK).mockResolvedValueOnce(NETWORK);

    const result = await outbox.flushPosTransactionOutbox();

    expect(result.processed).toBe(1);
    expect(result.remaining).toBe(1);
    expect(result.needsReview).toBe(0);
    expect(result.error).toMatch(/failed to fetch/i);

    // Lỗi mạng không được cộng vào số lần bị từ chối: lần sau chạy lại bình thường.
    rpc.mockResolvedValue(OK);
    const retry = await outbox.flushPosTransactionOutbox();
    expect(retry).toMatchObject({ processed: 1, remaining: 0, error: null });
  });

  it('lỗi hết phiên đăng nhập (401) cũng dừng hàng đợi chứ không đánh dấu từ chối', async () => {
    await enqueue('a1');
    rpc.mockResolvedValue({ error: { message: 'JWT expired' }, status: 401 });

    const result = await outbox.flushPosTransactionOutbox();

    expect(result.remaining).toBe(1);
    expect(result.needsReview).toBe(0);
  });

  it('một đơn bị máy chủ từ chối không chặn các đơn phía sau', async () => {
    await enqueue('bad');
    await enqueue('good-1');
    await enqueue('good-2');
    rpc.mockImplementation(async (_name: string, args: { p_idempotency_key: string }) =>
      args.p_idempotency_key === 'bad' ? REJECT('Món không còn bán') : OK,
    );

    const result = await outbox.flushPosTransactionOutbox();

    expect(result.processed).toBe(2);
    expect(result.remaining).toBe(1); // đơn lỗi vẫn nằm lại, không bị xóa
    expect(result.needsReview).toBe(0); // mới bị từ chối 1 lần
    expect(result.error).toMatch(/Món không còn bán/);
  });

  it('bị từ chối đủ ngưỡng thì chuyển sang cần đối soát, không gửi lại và không bị xóa', async () => {
    await enqueue('bad');
    rpc.mockResolvedValue(REJECT('Sai dữ liệu'));

    for (let i = 0; i < outbox.MAX_SERVER_REJECTIONS; i += 1) {
      await outbox.flushPosTransactionOutbox();
    }
    expect(rpc).toHaveBeenCalledTimes(outbox.MAX_SERVER_REJECTIONS);
    expect(await outbox.getPosOutboxSummary()).toEqual({ total: 1, needsReview: 1 });

    // Từ đây không gọi máy chủ cho đơn này nữa, nhưng đơn vẫn được đếm là chưa lên sổ.
    const after = await outbox.flushPosTransactionOutbox();
    expect(rpc).toHaveBeenCalledTimes(outbox.MAX_SERVER_REJECTIONS);
    expect(after).toMatchObject({ remaining: 1, needsReview: 1 });
  });

  it('requeuePosReviewTransactions đưa đơn cần đối soát về hàng chờ để thử lại', async () => {
    await enqueue('bad');
    rpc.mockResolvedValue(REJECT('Sai dữ liệu'));
    for (let i = 0; i < outbox.MAX_SERVER_REJECTIONS; i += 1) await outbox.flushPosTransactionOutbox();

    expect(await outbox.requeuePosReviewTransactions()).toBe(1);
    rpc.mockResolvedValue(OK);
    const result = await outbox.flushPosTransactionOutbox();

    expect(result).toMatchObject({ processed: 1, remaining: 0, needsReview: 0 });
  });

  it('enqueue lặp cùng khóa và cùng nội dung chỉ giữ một đơn; khác nội dung thì từ chối', async () => {
    await enqueue('dup', 'x');
    await enqueue('dup', 'x');
    expect((await outbox.getPosOutboxSummary()).total).toBe(1);

    await expect(enqueue('dup', 'y')).rejects.toThrow(/Mã chống trùng/);
    expect((await outbox.getPosOutboxSummary()).total).toBe(1);
  });

  it('hai lần flush đồng thời trong một tab chỉ gửi mỗi đơn một lần', async () => {
    await enqueue('c1');
    await enqueue('c2');
    rpc.mockResolvedValue(OK);

    const [a, b] = await Promise.all([outbox.flushPosTransactionOutbox(), outbox.flushPosTransactionOutbox()]);

    expect(a).toBe(b);
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it('không nhận đơn chuyển khoản vào hàng đợi ngoại tuyến', async () => {
    await expect(
      outbox.enqueuePosTransaction({ ...request('q'), p_method: 'QR_TRANSFER' }, 'qr-1', 'user-1'),
    ).rejects.toThrow(/tiền mặt/i);
  });

  it('classifyRpcFailure phân loại đúng', () => {
    expect(outbox.classifyRpcFailure(0, { message: 'x' })).toBe('TRANSIENT');
    expect(outbox.classifyRpcFailure(503, { message: 'x' })).toBe('TRANSIENT');
    expect(outbox.classifyRpcFailure(400, { message: 'duplicate' })).toBe('REJECTED');
    expect(outbox.classifyRpcFailure(undefined, { message: 'Failed to fetch' })).toBe('TRANSIENT');
  });
});
