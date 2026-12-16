import { describe, it, expect } from 'vitest';
import { ROLE_SHORTCUTS } from './roleHomeConfig';
import { MENU_BY_PATH } from '../../config/menuConfig';
import { canAccessMenuItem } from '../../lib/access';

describe('trang chủ theo vai', () => {
  for (const [role, list] of Object.entries(ROLE_SHORTCUTS)) {
    it(`${role}: mọi nút trỏ tới trang có trong menu và vai đó được vào`, () => {
      expect(list!.length).toBeGreaterThan(0);
      for (const s of list!) {
        expect(MENU_BY_PATH[s.path], `${role} -> ${s.path} không có trong menu`).toBeDefined();
        expect(canAccessMenuItem(MENU_BY_PATH[s.path], role), `${role} không vào được ${s.path}`).toBe(true);
      }
    });
  }
});
