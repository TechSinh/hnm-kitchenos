// src/routes/guards.tsx

import { Loader2 } from 'lucide-react';
import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom';

import { useAuth } from '../contexts/AuthContext';
import {
  getRolesFromUser,
  hasPermission,
  type Permission,
} from '../lib/roles';
import { canAccessPath } from '../lib/access';

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-200">
      <Loader2 className="h-6 w-6 animate-spin" />
      <span className="ml-3 text-sm">
        Đang kiểm tra quyền truy cập...
      </span>
    </div>
  );
}

/**
 * Chặn user chưa đăng nhập.
 */
export function RequireAuth() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return <Outlet />;
}

/**
 * Chặn user không đủ quyền truy cập route hiện tại.
 */
export function RoutePermissionGuard() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  const roles = getRolesFromUser(user);

  if (!canAccessPath(location.pathname, roles)) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}

/**
 * Dùng khi cần chặn theo 1 permission cụ thể, ví dụ:
 * <Route element={<RequirePermission permission="finance:manage" />}>
 */
export function RequirePermission({
  permission,
}: {
  permission: Permission;
}) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullPageLoader />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  const roles = getRolesFromUser(user);

  if (!hasPermission(roles, permission)) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}