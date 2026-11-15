// src/components/layout/Sidebar.tsx

import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  ChevronDown,
  ClipboardCheck,
  ChefHat,
  FileStack,
  LayoutDashboard,
  Package,
  Settings,
  Users,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';
import {
  getRolesFromUser,
  hasPermission,
  type Permission,
  type Role,
} from '../../lib/roles';

function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(' ');
}

type SidebarItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  permission: Permission;
  end?: boolean;
};

type SidebarGroup = {
  id: string;
  label: string;
  icon: LucideIcon;
  permission?: Permission;
  items: SidebarItem[];
};

type SidebarEntry = SidebarItem | SidebarGroup;

const NAV_ENTRIES: SidebarEntry[] = [
  {
    to: '/',
    label: 'Tổng quan',
    icon: LayoutDashboard,
    permission: 'dashboard:view',
    end: true,
  },
  {
    id: 'kitchen',
    label: 'Bếp',
    icon: ChefHat,
    items: [
      {
        to: '/kitchen',
        label: 'Bảng điều khiển bếp',
        icon: ChefHat,
        permission: 'kitchen:view',
        end: true,
      },
      {
        to: '/kitchen/menu',
        label: 'Thực đơn',
        icon: Utensils,
        permission: 'menu:view',
      },
      {
        to: '/kitchen/inventory',
        label: 'Kho bếp',
        icon: Package,
        permission: 'inventory:view',
      },
    ],
  },
  {
    id: 'qa',
    label: 'QA',
    icon: ClipboardCheck,
    items: [
      {
        to: '/qa',
        label: 'Tổng quan QA',
        icon: ClipboardCheck,
        permission: 'qa:view',
        end: true,
      },
      {
        to: '/qa/evidences',
        label: 'Bằng chứng QA',
        icon: FileStack,
        permission: 'qa:view',
      },
    ],
  },
  {
    id: 'finance',
    label: 'Tài chính',
    icon: Wallet,
    permission: 'finance:view',
    items: [
      {
        to: '/finance',
        label: 'Tổng quan tài chính',
        icon: Wallet,
        permission: 'finance:view',
        end: true,
      },
    ],
  },
  {
    id: 'system',
    label: 'Hệ thống',
    icon: Settings,
    items: [
      {
        to: '/users',
        label: 'Người dùng',
        icon: Users,
        permission: 'users:view',
      },
      {
        to: '/settings',
        label: 'Cài đặt',
        icon: Settings,
        permission: 'settings:manage',
      },
    ],
  },
];

function isGroup(entry: SidebarEntry): entry is SidebarGroup {
  return 'items' in entry;
}

function filterEntries(
  entries: SidebarEntry[],
  roles: readonly Role[]
): SidebarEntry[] {
  return entries.flatMap((entry) => {
    if (isGroup(entry)) {
      if (
        entry.permission &&
        !hasPermission(roles, entry.permission)
      ) {
        return [];
      }

      const items = entry.items.filter((item) =>
        hasPermission(roles, item.permission)
      );

      if (items.length === 0) return [];

      return [{ ...entry, items }];
    }

    return hasPermission(roles, entry.permission)
      ? [entry]
      : [];
  });
}

function isPathMatch(
  currentPath: string,
  item: SidebarItem
): boolean {
  const path = currentPath.replace(/\/+$/, '') || '/';

  if (item.to === '/') {
    return path === '/';
  }

  return item.end
    ? path === item.to
    : path === item.to || path.startsWith(`${item.to}/`);
}

function NavItemLink({
  item,
  onNavigate,
}: {
  item: SidebarItem;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end ?? item.to === '/'}
        onClick={onNavigate}
        className={({ isActive }) =>
          cn(
            'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            isActive
              ? 'bg-blue-600 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          )
        }
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{item.label}</span>
      </NavLink>
    </li>
  );
}

function SidebarSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="h-9 animate-pulse rounded-lg bg-slate-800"
        />
      ))}
    </div>
  );
}

function SidebarContent({
  idPrefix,
  onNavigate,
}: {
  idPrefix: string;
  onNavigate?: () => void;
}) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  const roles = useMemo(
    () => getRolesFromUser(user),
    [user]
  );

  const entries = useMemo(
    () => filterEntries(NAV_ENTRIES, roles),
    [roles]
  );

  const [expanded, setExpanded] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    const activeGroupIds = entries
      .filter(isGroup)
      .filter((group) =>
        group.items.some((item) =>
          isPathMatch(location.pathname, item)
        )
      )
      .map((group) => group.id);

    if (activeGroupIds.length === 0) return;

    setExpanded((prev) => {
      const next = { ...prev };
      let changed = false;

      for (const id of activeGroupIds) {
        if (!next[id]) {
          next[id] = true;
          changed = true;
        }
      }

      return changed ? next : prev;
    });
  }, [entries, location.pathname]);

  if (isLoading) {
    return <SidebarSkeleton />;
  }

  if (!user) {
    return (
      <div className="p-4 text-sm text-slate-400">
        Vui lòng đăng nhập để xem menu.
      </div>
    );
  }

  return (
    <nav className="flex h-full flex-col" aria-label="Menu chính">
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {entries.map((entry) => {
            if (isGroup(entry)) {
              const isExpanded = Boolean(expanded[entry.id]);

              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setExpanded((prev) => ({
                        ...prev,
                        [entry.id]: !prev[entry.id],
                      }))
                    }
                    aria-expanded={isExpanded}
                    aria-controls={`${idPrefix}-group-${entry.id}`}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                  >
                    <entry.icon className="h-5 w-5 shrink-0" />
                    <span className="flex-1 text-left">
                      {entry.label}
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 transition-transform duration-200',
                        isExpanded && 'rotate-180'
                      )}
                    />
                  </button>

                  {/* ✅ Dùng CSS Grid thay vì max-h để không bị cắt item */}
                  <div
                    id={`${idPrefix}-group-${entry.id}`}
                    aria-hidden={!isExpanded}
                    className={cn(
                      'grid transition-[grid-template-rows] duration-300 ease-in-out',
                      isExpanded
                        ? 'grid-rows-[1fr] visible'
                        : 'grid-rows-[0fr] invisible'
                    )}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <ul className="ml-4 mt-1 space-y-1 border-l border-slate-700/60 pl-3">
                        {entry.items.map((item) => (
                          <NavItemLink
                            key={item.to}
                            item={item}
                            onNavigate={onNavigate}
                          />
                        ))}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            }

            return (
              <NavItemLink
                key={entry.to}
                item={entry}
                onNavigate={onNavigate}
              />
            );
          })}
        </ul>
      </div>

      <div className="border-t border-slate-700/60 p-4 text-xs text-slate-400">
        Quyền:{' '}
        {roles.length > 0 ? roles.join(', ') : 'Chưa được gán'}
      </div>
    </nav>
  );
}

export type SidebarProps = {
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

export default function Sidebar({
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden border-r border-slate-800 bg-slate-900 md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-72 md:flex-col">
        <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-5 font-semibold tracking-wide text-white">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
          HNM KITCHENOS
        </div>

        <div className="min-h-0 flex-1">
          <SidebarContent idPrefix="desktop" />
        </div>
      </aside>

      {/* ✅ Mobile drawer: chỉ render khi mở → không còn focusable */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu chính"
        >
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/70"
            aria-label="Đóng menu"
            onClick={onCloseMobile}
          />

          <aside
            id="mobile-sidebar"
            className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-slate-800 bg-slate-900 shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <span className="flex items-center gap-2 font-semibold tracking-wide text-white">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
                HNM KITCHENOS
              </span>

              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
                aria-label="Đóng menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1">
              <SidebarContent
                idPrefix="mobile"
                onNavigate={onCloseMobile}
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}