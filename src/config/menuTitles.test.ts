import { describe, it, expect } from 'vitest';
import { MENU_LEAVES, MENU_BY_PATH } from './menuConfig';

describe('tên trang trên thanh tiêu đề điện thoại', () => {
  it('mọi mục menu có tên không rỗng và tra được theo đường dẫn', () => {
    for (const leaf of MENU_LEAVES) {
      expect(leaf.name.trim(), leaf.path).not.toBe('');
      expect(MENU_BY_PATH[leaf.path]?.name, leaf.path).toBeTruthy();
    }
  });
});
