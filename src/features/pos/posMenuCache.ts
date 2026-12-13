// Thực đơn POS lưu trên máy để mở POS là thấy món ngay, kể cả khi mất mạng (bán offline-first).
export const MENU_CACHE_KEY = 'hnm_pos_menu_cache_v1';

export interface CachedMenu<T> { savedAt: number; items: T[] }

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

/** Đọc thực đơn đã lưu. Dữ liệu hỏng hoặc sai dạng thì coi như chưa có (không ném lỗi). */
export function readMenuCache<T>(storage: StorageLike | null = defaultStorage(), key: string = MENU_CACHE_KEY): CachedMenu<T> | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.items) && typeof parsed?.savedAt === 'number' ? parsed : null;
  } catch { return null; }
}

/** Lưu thực đơn. Hết dung lượng hoặc bị chặn thì bỏ qua, không làm hỏng việc bán. */
export function writeMenuCache<T>(items: T[], storage: StorageLike | null = defaultStorage(), now: number = Date.now(), key: string = MENU_CACHE_KEY): void {
  if (!storage) return;
  try { storage.setItem(key, JSON.stringify({ savedAt: now, items })); } catch { /* bỏ qua */ }
}

/** Khóa lưu riêng cho từng danh mục POS (quầy, cửa hàng) để không ghi đè nhau. */
export const posCatalogCacheKey = (name: string) => `hnm_pos_catalog_cache_v1:${name}`;
