import { describe, it, expect } from 'vitest';
import { getIdempotencyKey, clearIdempotencyKey } from './idempotencyKey.js';

describe('idempotencyKey', () => {
  it('giữ nguyên khoá khi nội dung không đổi (thử lại)', () => {
    const ref = { current: null };
    expect(getIdempotencyKey(ref, 'a')).toBe(getIdempotencyKey(ref, 'a'));
  });

  it('đổi khoá khi nội dung đổi', () => {
    const ref = { current: null };
    const first = getIdempotencyKey(ref, 'a');
    expect(getIdempotencyKey(ref, 'b')).not.toBe(first);
  });

  it('sinh khoá mới sau khi xoá (thao tác kế tiếp)', () => {
    const ref = { current: null };
    const first = getIdempotencyKey(ref, 'a');
    clearIdempotencyKey(ref);
    expect(getIdempotencyKey(ref, 'a')).not.toBe(first);
  });
});
