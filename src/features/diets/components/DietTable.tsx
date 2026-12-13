import { Edit, Trash2, ChefHat, Coins, CheckCircle2, PauseCircle } from 'lucide-react';
import { Diet } from '../types';
import { Department } from '../../departments/types';

export type DietWithRouting = Diet & {
  unit_price?: number | null;
  kitchen_station?: string | null;
};

interface Props {
  data: DietWithRouting[];
  departments: Department[];
  onEdit: (item: DietWithRouting) => void;
  onDelete: (item: DietWithRouting) => void;
}

const inferStationFromCode = (code?: string | null) => {
  const upper = String(code || '').toUpperCase();
  if (upper.startsWith('HP') || upper.includes('06A') || upper.includes('05A')) {
    return 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)';
  }
  if (upper.startsWith('DD') || upper.startsWith('TM') || upper.startsWith('TN')) {
    return 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)';
  }
  if (upper.includes('05') || upper.startsWith('NK')) {
    return 'Tổ Cháo & Súp bệnh lý (Bếp B1)';
  }
  return 'Tổ Cơm & Bệnh lý thường (Bếp B1)';
};

const inferPriceFromCode = (code?: string | null, rawPrice?: number | null) => {
  if (typeof rawPrice === 'number' && !Number.isNaN(rawPrice) && rawPrice > 0) {
    return rawPrice;
  }
  const upper = String(code || '').toUpperCase();
  if (upper.startsWith('HP01A')) return 27700;
  return 30700;
};

export default function DietTable({ data, departments, onEdit, onDelete }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm space-y-2">
        <div className="text-sm font-bold text-slate-700">Chưa có chế độ ăn nào trong danh sách</div>
        <p className="text-xs text-slate-500">
          Bấm nút <strong>Nạp mẫu chuẩn BV</strong> hoặc <strong>+ Thêm Chế Độ Ăn</strong> để khởi tạo danh mục.
        </p>
      </div>
    );
  }

  const getDeptName = (id: string | null) => {
    if (!id) return 'Dùng chung toàn viện';
    const dept = departments.find((d) => d.id === id);
    return dept ? dept.department_name : 'Dùng chung toàn viện';
  };

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      <table className="w-full text-left text-sm text-slate-600">
        <thead className="bg-slate-100/90 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-b">
          <tr>
            <th className="px-4 py-3.5 w-32">Mã CĐ</th>
            <th className="px-4 py-3.5">Tên Chế Độ Ăn</th>
            <th className="px-4 py-3.5 text-right w-32">Đơn giá</th>
            <th className="px-4 py-3.5 w-64">Tổ bếp phụ trách</th>
            <th className="px-4 py-3.5 w-48">Khoa Phòng</th>
            <th className="px-4 py-3.5 text-center w-36">Trạng thái</th>
            <th className="px-4 py-3.5">Mô tả</th>
            <th className="px-4 py-3.5 text-right w-24">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.map((item) => {
            const unitPrice = inferPriceFromCode(item.diet_code, item.unit_price);
            const station = item.kitchen_station || inferStationFromCode(item.diet_code);
            const isActive = String(item.status || 'Active') === 'Active';
            return (
              <tr key={item.id} className="hover:bg-indigo-50/30 transition-colors align-top">
                <td className="px-4 py-3.5">
                  <span className="inline-block rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 font-mono text-xs font-black text-amber-900">
                    {String(item.diet_code || '')}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-bold text-slate-800">{String(item.diet_name || '')}</td>
                <td className="px-4 py-3.5 text-right font-mono font-black text-emerald-700 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs">
                    <Coins className="w-3.5 h-3.5 text-emerald-600" />
                    {Number(unitPrice).toLocaleString('vi-VN')} đ
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 border border-sky-200 px-2.5 py-1 text-xs font-bold text-sky-900">
                    <ChefHat className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                    <span>{station}</span>
                  </span>
                </td>
                <td className="px-4 py-3.5 text-xs font-semibold text-blue-700">
                  {getDeptName(item.department_id)}
                </td>
                <td className="px-4 py-3.5 text-center whitespace-nowrap">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đang áp dụng
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                      <PauseCircle className="w-3.5 h-3.5" /> Ngừng áp dụng
                    </span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-500 max-w-[240px] truncate" title={String(item.description || '')}>
                  {String(item.description || '---')}
                </td>
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit({ ...item, unit_price: unitPrice, kitchen_station: station })}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg sm:h-9 sm:w-9 border border-slate-200 text-blue-600 hover:bg-blue-50 transition"
                      title="Sửa chế độ ăn"
                      aria-label="Sửa chế độ ăn"
                    >
                      <Edit size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg sm:h-9 sm:w-9 border border-rose-200 text-rose-600 hover:bg-rose-50 transition"
                      title="Xóa chế độ ăn"
                      aria-label="Xóa chế độ ăn"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

