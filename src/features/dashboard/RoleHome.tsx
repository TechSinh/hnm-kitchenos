import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { normalizeRole } from '../../lib/roles';
import { canAccessMenuItem } from '../../lib/access';
import { MENU_BY_PATH } from '../../config/menuConfig';
import { ROLE_SHORTCUTS, ROLES_WITH_OVERVIEW } from './roleHomeConfig';

const ExecutiveDashboard = lazy(() => import('./ExecutiveDashboard'));

/** Trang chủ theo vai: nút to một chạm. Vai chưa có bộ nút (VIEWER) thấy bảng tổng quan như cũ. */
export default function RoleHome() {
  const { role } = useAuth();
  const r = normalizeRole(role);
  const shortcuts = (ROLE_SHORTCUTS[r] ?? []).filter((s) => {
    const item = MENU_BY_PATH[s.path];
    return item && canAccessMenuItem(item, r);
  });

  const overview = (
    <Suspense fallback={<div className="p-6 text-slate-500">Đang tải…</div>}>
      <ExecutiveDashboard />
    </Suspense>
  );
  if (shortcuts.length === 0) return overview;

  return (
    <div>
      <div className="mx-auto max-w-3xl p-4">
        <h1 className="mb-3 text-xl font-bold text-slate-800">Việc hôm nay</h1>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shortcuts.map((s) => (
            <Link
              key={s.path}
              to={s.path}
              className="flex min-h-[96px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-3 text-center text-base font-semibold text-slate-800 shadow-sm active:bg-slate-100"
            >
              {s.label}
            </Link>
          ))}
        </div>
        {!ROLES_WITH_OVERVIEW.includes(r) && (
          <Link to="/overview" className="mt-4 inline-block text-sm text-slate-500 underline">
            Xem bảng tổng quan
          </Link>
        )}
      </div>
      {ROLES_WITH_OVERVIEW.includes(r) && overview}
    </div>
  );
}
