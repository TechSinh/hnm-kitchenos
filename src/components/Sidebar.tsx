import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Utensils,
  ChefHat,
  ClipboardList,
  Scale,
  Package,
  Truck,
  Users,
  Banknote,
  FileText,
  ShieldAlert,
  Settings,
  ChevronDown,
  ChevronRight,
  Calculator,
  Calendar,
  Clock,
  TrendingUp,
  FileSpreadsheet,
  LogOut,
  AlertCircle,
  PackagePlus,
  User,
  Coffee,
  BookOpen,
  History,
  Building2,
  Apple,
  Landmark,
  GitPullRequest,
  Award,
  Beaker,
  PieChart,
  GraduationCap,
  ArrowRightLeft,
  Leaf,
  Stethoscope,
  Search,
  Wallet,
  Layers,
  Pin,
  PinOff,
  Smartphone,
  Thermometer,
  BarChart3,
  HeartHandshake,
  Mail,
  Monitor,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { canAccessMenuItem } from '../lib/access';
import { normalizeRole, ROLES, type Role } from '../lib/roles';
import { MENU_GROUPS, type MenuLeafItem, type MenuEntry } from '../config/menuConfig';

type LeafItem = MenuLeafItem;

export const ROLE_LABELS: Record<string, string> = {
  [ROLES.ADMIN]: 'Quản trị viên',
  [ROLES.MANAGER]: 'Quản lý',
  [ROLES.FINANCE]: 'Kế toán / Tài chính',
  [ROLES.WAREHOUSE]: 'Thủ kho',
  [ROLES.CHEF]: 'Bếp / Sản xuất',
  [ROLES.CASHIER]: 'Thu ngân',
  [ROLES.QA]: 'QA / ATTP',
  [ROLES.COURIER]: 'Giao nhận bệnh lý',
  [ROLES.VIEWER]: 'Người xem',
};

type SidebarProps = { isOpen?: boolean; setIsOpen?: (open: boolean) => void };

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

const PINNED_STORAGE_KEY = 'hnm.sidebar.pinned.v1';
const MAX_PINNED_ITEMS = 5;

function readPinnedPaths(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function MenuLeafLink({
  item,
  isNested,
  isPinned,
  onTogglePin,
  onNavigate,
}: {
  item: LeafItem;
  isNested?: boolean;
  isPinned?: boolean;
  onTogglePin?: (path: string) => void;
  onNavigate: () => void;
}) {
  const { pathname } = useLocation();
  const Icon = item.icon;
  const isActive = pathname === item.path;

  return (
    <>
      <div className="group/row relative flex items-center">
        <NavLink
          to={item.path}
          end={item.path === '/'}
          onClick={onNavigate}
          className={`group flex min-h-11 flex-1 items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 pr-8 font-medium md:min-h-0 transition-all ${
            isNested ? 'text-[12.5px]' : 'text-[13px]'
          } ${
            isActive
              ? 'border-brand-400/20 bg-brand-500/15 text-brand-200 shadow-inner shadow-slate-950/20'
              : 'text-slate-400 hover:border-white/5 hover:bg-white/5 hover:text-white'
          }`}
        >
          <Icon
            className={`h-4 w-4 shrink-0 ${
              isActive ? 'text-brand-300' : 'text-ink-on-dark-muted group-hover:text-ink-on-dark'
            }`}
          />
          <span className="truncate">{item.name}</span>
        </NavLink>
        {onTogglePin && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onTogglePin(item.path);
            }}
            title={isPinned ? 'Bỏ ghim menu' : 'Ghim lên đầu Sidebar'}
            aria-label={isPinned ? `Bỏ ghim ${item.name}` : `Ghim ${item.name}`}
            className={`max-md:min-h-11 max-md:min-w-11 absolute right-1.5 rounded-lg p-1 transition-opacity max-md:hidden ${
              isPinned
                ? 'text-brand-400 opacity-100 hover:bg-white/10'
                : 'text-slate-500 opacity-0 hover:bg-white/10 hover:text-slate-200 group-hover/row:opacity-100'
            }`}
          >
            {isPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
      {item.divider && <div className="mx-3 my-2 h-px bg-slate-800" />}
    </>
  );
}

export default function Sidebar({ isOpen = false, setIsOpen = () => {} }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { role, user, signOut } = useAuth();

  const [userProfile, setUserProfile] = useState({ name: 'Đang tải...', roleLabel: '' });
  const [search, setSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({});
  const [pinnedPaths, setPinnedPaths] = useState<string[]>(() => readPinnedPaths());

  const keyword = normalize(search.trim());

  const pinnedItems = useMemo(() => {
    const byPath = new Map<string, LeafItem>();
    for (const group of MENU_GROUPS) {
      for (const entry of group.items) {
        if ('path' in entry) {
          byPath.set(entry.path, entry);
        } else {
          for (const child of entry.children) {
            byPath.set(child.path, child);
          }
        }
      }
    }
    return pinnedPaths
      .map((p) => byPath.get(p))
      .filter((item): item is LeafItem => Boolean(item && canAccessMenuItem(item, role)));
  }, [pinnedPaths, role]);

  const togglePin = (path: string) => {
    setPinnedPaths((prev) => {
      let next: string[];
      if (prev.includes(path)) {
        next = prev.filter((p) => p !== path);
      } else {
        if (prev.length >= MAX_PINNED_ITEMS) {
          toast.info(`Chỉ ghim tối đa ${MAX_PINNED_ITEMS} mục hay dùng.`);
          return prev;
        }
        next = [...prev, path];
      }
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const filteredGroups = useMemo(() => {
    return MENU_GROUPS.map((group) => {
      const items = group.items
        .map((entry): MenuEntry | null => {
          if ('path' in entry) {
            if (!canAccessMenuItem(entry, role)) return null;
            if (keyword && !normalize(entry.name).includes(keyword)) return null;
            return entry;
          }
          const children = entry.children.filter((child) => {
            if (!canAccessMenuItem(child, role)) return false;
            if (keyword && !normalize(child.name).includes(keyword)) return false;
            return true;
          });
          if (children.length === 0) return null;
          return { ...entry, children };
        })
        .filter((x): x is MenuEntry => x !== null);

      return { ...group, items };
    }).filter((g) => g.items.length > 0);
  }, [keyword, role]);

  useEffect(() => {
    const fetchUser = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (authUser) {
        const canonicalRole = normalizeRole(role);
        const roleLabel = ROLE_LABELS[canonicalRole] || 'Nhân viên';
        const displayName =
          authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'admin';
        setUserProfile({ name: displayName, roleLabel });
      }
    };
    fetchUser();
  }, [role, user]);

  useEffect(() => {
    const path = location.pathname;
    const nextGroups: Record<string, boolean> = {};
    const nextSubs: Record<string, boolean> = {};

    for (const group of MENU_GROUPS) {
      for (const entry of group.items) {
        if ('path' in entry) {
          if (entry.path === path) nextGroups[group.group] = true;
        } else if (entry.children.some((c) => c.path === path)) {
          nextGroups[group.group] = true;
          nextSubs[entry.name] = true;
        }
      }
    }

    if (Object.keys(nextGroups).length > 0) {
      setOpenGroups((prev) => ({ ...prev, ...nextGroups }));
    }
    if (Object.keys(nextSubs).length > 0) {
      setOpenSubmenus((prev) => ({ ...prev, ...nextSubs }));
    }
  }, [location.pathname]);

  const toggleGroup = (name: string) =>
    setOpenGroups((prev) => ({ ...prev, [name]: !prev[name] }));

  const toggleSubmenu = (name: string) =>
    setOpenSubmenus((prev) => ({ ...prev, [name]: !prev[name] }));

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
      toast.success('Đã đăng xuất!');
    } catch (error) {
      console.error('Không thể đăng xuất khỏi Supabase:', error);
      toast.error('Không thể đăng xuất khỏi Supabase. Vui lòng thử lại.');
    }
  };

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Đóng menu điều hướng"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-nav-bg/60 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-[100dvh] w-[min(19rem,88vw)] shrink-0 flex-col border-r border-nav-border bg-nav-bg text-slate-300 shadow-2xl transition-transform duration-200 md:static md:z-auto md:w-72 md:translate-x-0 ${
          isOpen ? 'translate-x-0 visible' : '-translate-x-full invisible md:visible'
        }`}
      >
        <div className="flex h-[4.5rem] shrink-0 items-center border-b border-white/10 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-400 shadow-lg shadow-slate-950/50">
              <ChefHat className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold text-sm leading-tight">HNM KITCHENOS</h1>
              <p className="text-xs font-medium text-slate-400">Vận hành bếp &amp; dịch vụ</p>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-b border-white/10 px-3 py-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm menu..."
              aria-label="Tìm menu"
              className="min-h-11 w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-[13px] md:min-h-0 text-slate-200 placeholder:text-slate-500 focus:border-brand-400/40 focus:outline-none"
            />
          </div>
        </div>

        <nav
          aria-label="Điều hướng chính"
          className="custom-scrollbar flex-1 space-y-1 overflow-y-auto p-3"
        >
          {!keyword && pinnedItems.length > 0 && (
            <div className="mb-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-brand-400">
                <Pin className="h-3 w-3" />
                <span>Đã ghim ({pinnedItems.length}/{MAX_PINNED_ITEMS})</span>
              </div>
              <div className="space-y-1">
                {pinnedItems.map((item) => (
                  <MenuLeafLink
                    key={`pinned-${item.path}`}
                    item={{ ...item, divider: false }}
                    isPinned
                    onTogglePin={togglePin}
                    onNavigate={() => setIsOpen(false)}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredGroups.length === 0 && (
            <div className="px-3 py-6 text-center text-xs text-slate-500">
              Không tìm thấy menu phù hợp
            </div>
          )}

          {filteredGroups.map((group) => {
            const groupOpen = keyword.length > 0 ? true : openGroups[group.group] === true;

            return (
              <div key={group.group} className="mb-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.group)}
                  className="flex min-h-11 w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs md:min-h-0 font-bold uppercase tracking-[0.12em] text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
                >
                  <span>{group.group}</span>
                  {groupOpen ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                    groupOpen
                      ? 'grid-rows-[1fr] visible opacity-100'
                      : 'grid-rows-[0fr] invisible opacity-0'
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="space-y-1 pb-2">
                      {group.items.map((entry) => {
                        if ('path' in entry) {
                          return (
                            <MenuLeafLink
                              key={entry.path}
                              item={entry}
                              isPinned={pinnedPaths.includes(entry.path)}
                              onTogglePin={togglePin}
                              onNavigate={() => setIsOpen(false)}
                            />
                          );
                        }

                        const parentOpen =
                          keyword.length > 0 ? true : openSubmenus[entry.name] === true;
                        const ParentIcon = entry.icon;

                        return (
                          <React.Fragment key={entry.name}>
                            <button
                              type="button"
                              onClick={() => toggleSubmenu(entry.name)}
                              className="group flex min-h-11 w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-[13px] font-medium md:min-h-0 text-slate-400 transition-all hover:border-white/5 hover:bg-white/5 hover:text-white"
                            >
                              <ParentIcon className="h-4 w-4 shrink-0 text-ink-on-dark-muted group-hover:text-ink-on-dark" />
                              <span className="flex-1 text-left">{entry.name}</span>
                              {parentOpen ? (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                              )}
                            </button>

                            {parentOpen && (
                              <div className="ml-4 space-y-1 border-l border-white/5 pl-1">
                                {entry.children.map((child) => (
                                  <MenuLeafLink
                                    key={child.path}
                                    item={child}
                                    isNested
                                    isPinned={pinnedPaths.includes(child.path)}
                                    onTogglePin={togglePin}
                                    onNavigate={() => setIsOpen(false)}
                                  />
                                ))}
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-white/10 bg-nav-bg p-4">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-brand-300/20 bg-gradient-to-br from-brand-600 to-brand-700 text-lg font-bold text-white">
              <User className="h-5 w-5" />
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="truncate text-sm font-bold capitalize text-white">
                {userProfile.name}
              </div>
              <div className="truncate text-xs font-semibold uppercase text-brand-400">
                {userProfile.roleLabel}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:border-rose-300/20 hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
