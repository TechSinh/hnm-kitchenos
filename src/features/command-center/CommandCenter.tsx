import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { MENU_GROUPS, type MenuLeafItem } from '../../config/menuConfig';
import { canAccessMenuItem } from '../../lib/access';
import { useAuth } from '../../contexts/AuthContext';

type Tile = MenuLeafItem & { group: string };

/**
 * Trung tâm điều hành — màn lưới thẻ.
 * Mục đích: lối vào phụ cho sidebar 88 mục (tự sinh từ MENU_GROUPS, không phải trang riêng). Chỉ hiển thị mục user có quyền (canAccessMenuItem),
 * click thẳng vào route cũ → không phát sinh route mới, không gãy phân quyền.
 */
export default function CommandCenter() {
  const { role } = useAuth();
  const navigate = useNavigate();

  const groups = useMemo(() => {
    return MENU_GROUPS.map((g) => {
      const tiles: Tile[] = g.items
        .map((entry) => {
          if ('path' in entry) return entry;
          // Mục cha: lấy con đầu tiên user được phép vào làm điểm chạm
          const firstAllowed = entry.children.find((c) => canAccessMenuItem(c, role));
          if (!firstAllowed) return null;
          return { ...firstAllowed, name: entry.name, icon: entry.icon, path: firstAllowed.path };
        })
        .filter((x): x is MenuLeafItem => Boolean(x))
        .filter((x) => canAccessMenuItem(x, role))
        .map((x) => ({ ...x, group: g.group }));

      return { group: g.group, tiles };
    }).filter((g) => g.tiles.length > 0);
  }, [role]);

  const total = groups.reduce((n, g) => n + g.tiles.length, 0);

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">Tất cả phân hệ</h1>
        <p className="mt-1 text-sm text-slate-600">
          {total} phân hệ khả dụng cho vai trò hiện tại. Chọn thẻ để vào thẳng nghiệp vụ.
        </p>
      </header>

      <div className="space-y-8">
        {groups.map((g) => (
          <section key={g.group}>
            <h2 className="mb-3 border-l-4 border-blue-500 pl-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-600">
              {g.group}
            </h2>
            {/* Container-based, KHÔNG dùng breakpoint viewport: sidebar ăn 270px nên sm/lg sẽ bóp thẻ */}
            <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(190px,1fr))]">
              {g.tiles.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={`${g.group}-${t.path}-${t.name}`}
                    type="button"
                    onClick={() => navigate(t.path)}
                    className="group flex min-h-[104px] flex-col items-start gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                      <Icon size={18} />
                    </span>
                    <span className="text-[13px] font-semibold leading-snug text-slate-700 group-hover:text-slate-900">
                      {t.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        {groups.length === 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
            Vai trò hiện tại chưa được cấp quyền vào phân hệ nào. Liên hệ Quản trị viên.
          </div>
        )}
      </div>
    </div>
  );
}
