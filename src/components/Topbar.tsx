import { useState } from 'react';
import { Bell, Wifi, ChevronDown, UserCircle } from 'lucide-react';

export default function Topbar() {
  const [project, setProject] = useState('Tất cả cơ sở');
  const [role, setRole] = useState('Ban Giám đốc');

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-10 relative">
      
      {/* Cụm bên trái: Project Switcher */}
      <div className="flex items-center gap-4">
        <div className="relative group">
          <button className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 transition">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            {project}
            <ChevronDown size={16} />
          </button>
          <div className="absolute left-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
            {['Tất cả cơ sở', 'Cơ sở FUNING', 'Cơ sở BDG', 'Bệnh viện Bạch Mai 2'].map((p) => (
              <button 
                key={p}
                onClick={() => setProject(p)}
                className="block w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 first:rounded-t-xl last:rounded-b-xl"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cụm bên phải: Status, Notifications, Profile */}
      <div className="flex items-center gap-6">
        {/* Status Badge */}
        <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full text-xs font-bold border border-emerald-100">
          <Wifi size={14} />
          Trực tuyến
        </div>

        {/* Chuông thông báo */}
        <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 border-2 border-white rounded-full"></span>
        </button>

        {/* Tài khoản & Vai trò */}
        <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
          <div className="text-right hidden md:block">
            <p className="text-sm font-bold text-slate-800">Quản trị viên</p>
            <div className="relative group cursor-pointer">
              <p className="text-xs text-blue-600 font-semibold flex items-center justify-end gap-1">
                {role} <ChevronDown size={12} />
              </p>
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                {['Ban Giám đốc', 'Kế toán trưởng', 'Thu mua', 'Bếp trưởng'].map((r) => (
                  <button 
                    key={r}
                    onClick={() => setRole(r)}
                    className="block w-full text-left px-4 py-2 text-sm hover:bg-slate-50 first:rounded-t-xl last:rounded-b-xl"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center text-slate-500">
            <UserCircle size={28} />
          </div>
        </div>
      </div>
    </header>
  );
}