import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { MENU_LEAVES } from './menuConfig';
import { canAccessMenuItem } from '../lib/access';
import { ROLES } from '../lib/roles';

// Đọc src/App.tsx và suy ra vai nào được vào từng đường dẫn (các lớp <ProtectedRoute allowedRoles> bao quanh,
// <AdminRoute> = chỉ ADMIN). So với menu: vai nào THẤY mục menu thì route phải CHO vai đó vào, và mục menu phải có route.
// shortcut: chỉ hiểu các kiểu bọc đang dùng trong App.tsx (một dòng mỗi <Route>); thêm kiểu bọc mới thì sửa parser này.
function routeRoles(): Map<string, string[] | null> {
  const lines = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8').split(/\r?\n/);
  const stack: (string[] | null)[] = [];
  const out = new Map<string, string[] | null>();
  for (const raw of lines) {
    const line = raw.trim();
    if (!line.startsWith('<Route') && !line.startsWith('</Route')) continue;
    if (line.startsWith('</Route')) { stack.pop(); continue; }
    const selfClosing = line.endsWith('/>');
    const wrap = line.match(/<ProtectedRoute allowedRoles=\{\[([^\]]*)\]\}/);
    const roles = wrap ? [...wrap[1].matchAll(/'([A-Z_]+)'/g)].map((m) => m[1]) : null;
    const path = line.match(/<Route path="([^"]+)"/)?.[1] ?? (line.startsWith('<Route index') ? '/' : undefined);
    if (path && selfClosing) {
      const layers = [...stack, line.includes('<AdminRoute>') ? ['ADMIN'] : null].filter((x): x is string[] => !!x);
      out.set(path, layers.length ? layers.reduce((a, b) => a.filter((r) => b.includes(r))) : null);
    } else if (!selfClosing) {
      stack.push(roles);
    }
  }
  return out;
}

describe('quyền menu khớp quyền route (App.tsx)', () => {
  const routes = routeRoles();
  const roleValues = Object.values(ROLES) as string[];

  it('parser đọc được route (không rỗng)', () => {
    expect(routes.size).toBeGreaterThan(50);
  });

  it('mục menu hiện cho vai nào thì route cho vai đó vào, và route tồn tại', () => {
    const problems: string[] = [];
    for (const leaf of MENU_LEAVES) {
      if (!routes.has(leaf.path)) { problems.push(`${leaf.path}: menu có nhưng App.tsx không có route`); continue; }
      const allowed = routes.get(leaf.path);
      if (allowed === null || allowed === undefined) continue; // route chỉ cần đăng nhập
      const blocked = roleValues.filter((r) => canAccessMenuItem(leaf as never, r) && !allowed.includes(r));
      if (blocked.length) problems.push(`${leaf.path}: menu hiện cho ${blocked.join(',')} nhưng route chặn`);
    }
    expect(problems).toEqual([]);
  });
});
