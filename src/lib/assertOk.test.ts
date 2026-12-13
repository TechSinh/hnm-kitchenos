import { describe, expect, it } from 'vitest';
import { assertOk } from './assertOk';

describe('assertOk', () => {
  it('trả lại kết quả khi không có lỗi', () => {
    const result = { data: [1], error: null };
    expect(assertOk(result)).toBe(result);
  });

  it('ném lỗi khi Supabase trả error', () => {
    expect(() => assertOk({ error: { message: 'new row violates row-level security policy' } }))
      .toThrow('new row violates row-level security policy');
  });

  it('ném lỗi có thông điệp mặc định khi error không có message', () => {
    expect(() => assertOk({ error: {} })).toThrow('Lỗi không xác định');
  });
});
