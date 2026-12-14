import { describe, expect, it } from 'vitest';
import { MENU_CACHE_KEY, posCatalogCacheKey, readMenuCache, writeMenuCache } from './posMenuCache';

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => { data[key] = value; },
  };
}

describe('posMenuCache', () => {
  it('ghi rồi đọc lại đúng thực đơn và thời điểm lưu', () => {
    const storage = fakeStorage();
    writeMenuCache([{ id: '1', item_name: 'Cơm gà' }], storage, 12345);
    expect(readMenuCache(storage)).toEqual({ savedAt: 12345, items: [{ id: '1', item_name: 'Cơm gà' }] });
  });

  it('chưa có dữ liệu thì trả null', () => {
    expect(readMenuCache(fakeStorage())).toBeNull();
  });

  it('dữ liệu hỏng hoặc sai dạng thì coi như chưa có, không ném lỗi', () => {
    expect(readMenuCache(fakeStorage({ [MENU_CACHE_KEY]: '{khong-phai-json' }))).toBeNull();
    expect(readMenuCache(fakeStorage({ [MENU_CACHE_KEY]: JSON.stringify({ items: 'x', savedAt: 1 }) }))).toBeNull();
    expect(readMenuCache(fakeStorage({ [MENU_CACHE_KEY]: JSON.stringify({ items: [], savedAt: 'hôm qua' }) }))).toBeNull();
  });

  it('thực đơn rỗng hợp lệ vẫn đọc được (khác với chưa có)', () => {
    const storage = fakeStorage();
    writeMenuCache([], storage, 1);
    expect(readMenuCache(storage)).toEqual({ savedAt: 1, items: [] });
  });

  it('lưu thất bại (hết dung lượng) thì không ném lỗi', () => {
    const storage = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
    expect(() => writeMenuCache([{ id: '1' }], storage)).not.toThrow();
  });

  it('không có storage (SSR hoặc bị chặn) thì trả null và không ném lỗi', () => {
    expect(readMenuCache(null)).toBeNull();
    expect(() => writeMenuCache([{ id: '1' }], null)).not.toThrow();
  });

  it('mỗi danh mục POS lưu theo khóa riêng, không ghi đè nhau', () => {
    const storage = fakeStorage();
    const a = posCatalogCacheKey('dishes:floor2');
    const b = posCatalogCacheKey('mart-products');
    writeMenuCache([{ id: 'a' }], storage, 1, a);
    writeMenuCache([{ id: 'b' }], storage, 2, b);
    expect(readMenuCache(storage, a)).toEqual({ savedAt: 1, items: [{ id: 'a' }] });
    expect(readMenuCache(storage, b)).toEqual({ savedAt: 2, items: [{ id: 'b' }] });
    expect(readMenuCache(storage)).toBeNull();
  });
});
