import { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Utensils,
  CheckCircle2,
  Coins,
  Sparkles,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';
import { useDiets } from '../hooks/useDiets';
import DietTable, { DietWithRouting } from '../components/DietTable';
import DietFormModal, { KITCHEN_STATIONS } from '../components/DietFormModal';
import { Diet } from '../types';
import { confirmAction } from '../../../components/ui/ConfirmDialog';

export const EXCEL_19_11_DIETS: Array<{
  diet_code: string;
  diet_name: string;
  unit_price: number;
  kitchen_station: string;
  department_id: string | null;
  status: 'Active' | 'Inactive';
  description: string;
}> = [
  {
    diet_code: 'BT01',
    diet_name: 'Chế độ ăn bệnh lý / Thường',
    unit_price: 30700,
    kitchen_station: 'Tổ Cơm & Bệnh lý thường (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Mã chế độ BT theo báo ăn HIS ngày 19/11/2026 (SL 19/11: 282 suất)',
  },
  {
    diet_code: 'BT03',
    diet_name: 'Chế độ ăn bệnh lý / Thường',
    unit_price: 30700,
    kitchen_station: 'Tổ Cơm & Bệnh lý thường (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Mã chế độ BT theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'BT05',
    diet_name: 'Chế độ ăn bệnh lý / Thường',
    unit_price: 30700,
    kitchen_station: 'Tổ Cơm & Bệnh lý thường (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Mã chế độ BT theo báo ăn HIS ngày 19/11/2026 (SL 19/11: 134 suất)',
  },
  {
    diet_code: 'BT06',
    diet_name: 'Chế độ ăn bệnh lý / Thường',
    unit_price: 30700,
    kitchen_station: 'Tổ Cơm & Bệnh lý thường (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Mã chế độ BT theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'BT07',
    diet_name: 'Chế độ ăn bệnh lý / Thường',
    unit_price: 30700,
    kitchen_station: 'Tổ Cơm & Bệnh lý thường (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Mã chế độ BT theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'BT08',
    diet_name: 'Chế độ ăn bệnh lý / Thường',
    unit_price: 30700,
    kitchen_station: 'Tổ Cơm & Bệnh lý thường (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Mã chế độ BT theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'BT10',
    diet_name: 'Chế độ ăn bệnh lý / Thường',
    unit_price: 30700,
    kitchen_station: 'Tổ Cơm & Bệnh lý thường (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Mã chế độ BT theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'DD01',
    diet_name: 'Chế độ ăn Đái tháo đường',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Kiểm soát đường huyết & tinh bột theo báo ăn HIS (SL 19/11: 90 suất)',
  },
  {
    diet_code: 'DD03',
    diet_name: 'Chế độ ăn Đái tháo đường',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Kiểm soát đường huyết & tinh bột theo báo ăn HIS',
  },
  {
    diet_code: 'DD04',
    diet_name: 'Chế độ ăn Đái tháo đường',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Kiểm soát đường huyết & tinh bột theo báo ăn HIS',
  },
  {
    diet_code: 'DD05',
    diet_name: 'Chế độ ăn Đái tháo đường',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Kiểm soát đường huyết & tinh bột theo báo ăn HIS (SL 19/11: 48 suất)',
  },
  {
    diet_code: 'DD06A',
    diet_name: 'Chế độ ăn Đái tháo đường',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Kiểm soát đường huyết & tinh bột theo báo ăn HIS (SL 19/11: 108 suất)',
  },
  {
    diet_code: 'DD07A',
    diet_name: 'Chế độ ăn Đái tháo đường',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Kiểm soát đường huyết & tinh bột theo báo ăn HIS',
  },
  {
    diet_code: 'DN1-0',
    diet_name: 'Chế độ Dinh dưỡng nâng cao / Đặc thù',
    unit_price: 30700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ DN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'DN1A',
    diet_name: 'Chế độ Dinh dưỡng nâng cao / Đặc thù',
    unit_price: 30700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ DN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'DN2A',
    diet_name: 'Chế độ Dinh dưỡng nâng cao / Đặc thù',
    unit_price: 30700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ DN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'DN2B',
    diet_name: 'Chế độ Dinh dưỡng nâng cao / Đặc thù',
    unit_price: 30700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ DN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'EBT01',
    diet_name: 'Chế độ ăn Năng lượng / Bệnh lý đặc biệt',
    unit_price: 30700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ EBT theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'GM01',
    diet_name: 'Chế độ ăn Gây mê / Hồi sức',
    unit_price: 30700,
    kitchen_station: 'Tổ Cháo & Súp bệnh lý (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ GM theo báo ăn HIS ngày 19/11/2026 (SL 19/11: 6 suất)',
  },
  {
    diet_code: 'GM02',
    diet_name: 'Chế độ ăn Gây mê / Hồi sức',
    unit_price: 30700,
    kitchen_station: 'Tổ Cháo & Súp bệnh lý (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ GM theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'GO01',
    diet_name: 'Chế độ ăn Sản / Phụ khoa',
    unit_price: 30700,
    kitchen_station: 'Tổ Cơm & Bệnh lý thường (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ GO theo báo ăn HIS ngày 19/11/2026 (SL 19/11: 32 suất)',
  },
  {
    diet_code: 'HP01A',
    diet_name: 'Chế độ Dinh dưỡng bơm xông / Sonde',
    unit_price: 27700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ HP theo báo ăn HIS ngày 19/11/2026 (SL 19/11: 218 suất)',
  },
  {
    diet_code: 'HP02A',
    diet_name: 'Chế độ Dinh dưỡng bơm xông / Sonde',
    unit_price: 27700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ HP theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'HP03',
    diet_name: 'Chế độ Dinh dưỡng bơm xông / Sonde',
    unit_price: 27700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ HP theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'NK01',
    diet_name: 'Chế độ Cháo / Nhũ tương bệnh lý',
    unit_price: 30700,
    kitchen_station: 'Tổ Cháo & Súp bệnh lý (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ NK theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'TM01',
    diet_name: 'Chế độ ăn Tim mạch',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TM theo báo ăn HIS ngày 19/11/2026 (SL 19/11: 54 suất)',
  },
  {
    diet_code: 'TM02',
    diet_name: 'Chế độ ăn Tim mạch',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TM theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'TM04',
    diet_name: 'Chế độ ăn Tim mạch',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TM theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'TM05',
    diet_name: 'Chế độ ăn Tim mạch',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TM theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'TN01',
    diet_name: 'Chế độ ăn Giảm muối / Thận - Nội tiết',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TN theo báo ăn HIS ngày 19/11/2026 (SL 19/11: 18 suất)',
  },
  {
    diet_code: 'TN02',
    diet_name: 'Chế độ ăn Giảm muối / Thận - Nội tiết',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TN theo báo ăn HIS ngày 19/11/2026 (SL 19/11: 12 suất)',
  },
  {
    diet_code: 'TN03',
    diet_name: 'Chế độ ăn Giảm muối / Thận - Nội tiết',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'TN04',
    diet_name: 'Chế độ ăn Giảm muối / Thận - Nội tiết',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'TN05A',
    diet_name: 'Chế độ ăn Giảm muối / Thận - Nội tiết',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'TN06A',
    diet_name: 'Chế độ ăn Giảm muối / Thận - Nội tiết',
    unit_price: 30700,
    kitchen_station: 'Tổ Suất ăn Đái tháo đường / Tim mạch (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ TN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'UT01',
    diet_name: 'Chế độ ăn Ung bướu / Huyết học',
    unit_price: 30700,
    kitchen_station: 'Tổ Cháo & Súp bệnh lý (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ UT theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'DN1-1',
    diet_name: 'Chế độ Dinh dưỡng nâng cao / Đặc thù',
    unit_price: 30700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ DN theo báo ăn HIS ngày 19/11/2026',
  },
  {
    diet_code: 'DN1-2',
    diet_name: 'Chế độ Dinh dưỡng nâng cao / Đặc thù',
    unit_price: 30700,
    kitchen_station: 'Tổ Dinh dưỡng đặc biệt / Bơm xông (Bếp B1)',
    department_id: null,
    status: 'Active',
    description: 'Chế độ DN theo báo ăn HIS ngày 19/11/2026',
  }
];

export default function DietsPage() {
  const {
    diets,
    departments,
    isLoading,
    createDiet,
    isCreating,
    updateDiet,
    isUpdating,
    deleteDiet,
  } = useDiets();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Inactive'>('ALL');
  const [stationFilter, setStationFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DietWithRouting | null>(null);
  const [seedingSamples, setSeedingSamples] = useState(false);

  // Hiển thị danh sách từ DB nếu đã có, hoặc tự hiển thị đủ 38 mã từ file báo ăn 19/11/2026 để dễ thao tác ngay
  const displayDiets = useMemo<DietWithRouting[]>(() => {
    if (diets && diets.length > 0) {
      return diets as DietWithRouting[];
    }
    return EXCEL_19_11_DIETS.map((d, idx) => ({
      id: `excel-1911-${idx + 1}`,
      diet_code: d.diet_code,
      diet_name: d.diet_name,
      unit_price: d.unit_price,
      kitchen_station: d.kitchen_station,
      department_id: d.department_id,
      status: d.status,
      description: d.description,
    })) as DietWithRouting[];
  }, [diets]);

  const stats = useMemo(() => {
    const total = displayDiets.length;
    const activeCount = displayDiets.filter((d) => String(d.status || 'Active') === 'Active').length;
    return {
      total,
      activeCount,
      commonPrice: '27.700đ - 30.700đ',
    };
  }, [displayDiets]);

  const filteredData = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();
    return displayDiets.filter((item) => {
      const st = String(item.status || 'Active');
      const matchStatus = statusFilter === 'ALL' || st === statusFilter;
      const matchStation =
        stationFilter === 'ALL' || String(item.kitchen_station || '') === stationFilter;
      if (!matchStatus || !matchStation) return false;
      if (!search) return true;
      const code = item.diet_code ? String(item.diet_code).toLowerCase() : '';
      const name = item.diet_name ? String(item.diet_name).toLowerCase() : '';
      const station = item.kitchen_station ? String(item.kitchen_station).toLowerCase() : '';
      const desc = item.description ? String(item.description).toLowerCase() : '';
      return code.includes(search) || name.includes(search) || station.includes(search) || desc.includes(search);
    });
  }, [displayDiets, searchTerm, statusFilter, stationFilter]);

  const handleOpenModal = (item?: DietWithRouting) => {
    setEditingItem(item || null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleSeedFromExcel = async () => {
    setSeedingSamples(true);
    try {
      const existingCodes = new Set(
        (diets || []).map((d) => String(d.diet_code || '').trim().toUpperCase())
      );
      const missing = EXCEL_19_11_DIETS.filter(
        (s) => !existingCodes.has(s.diet_code.toUpperCase())
      );
      if (missing.length === 0) {
        toast.info('Danh mục đã có đủ toàn bộ 38 mã chế độ ăn từ file 19/11/2026.');
        return;
      }
      for (const sample of missing) {
        await createDiet(sample);
      }
      toast.success(`Đã nạp ${missing.length} chế độ ăn từ file báo ăn 19/11/2026!`);
    } catch (err: any) {
      toast.error('Lỗi nạp danh mục 19/11/2026: ' + (err?.message || 'Không xác định'));
    } finally {
      setSeedingSamples(false);
    }
  };

  const handleSubmit = async (formData: any) => {
    try {
      const payload = {
        ...formData,
        unit_price: Math.max(0, Number(formData.unit_price) || 0),
        kitchen_station: formData.kitchen_station || KITCHEN_STATIONS[0],
        department_id: formData.department_id || null,
      };
      if (editingItem && !String(editingItem.id).startsWith('excel-1911-')) {
        await updateDiet({ id: editingItem.id, ...payload });
      } else {
        await createDiet(payload);
      }
      handleCloseModal();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (item: Diet) => {
    if ((await confirmAction(`Bạn có chắc chắn muốn xóa ${item.diet_name || 'chế độ ăn này'}?`))) {
      if (!String(item.id).startsWith('excel-1911-')) {
        await deleteDiet(item.id);
      } else {
        toast.info('Đang hiển thị danh mục xem trước từ file 19/11/2026; bấm "Update.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-indigo-50/40 p-4 md:p-6 space-y-5">
      {/* HEADER GỌN ĐẸP, DỄ THAO TÁC */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-[11px] font-bold text-indigo-800">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> Đủ {EXCEL_19_11_DIETS.length} mã chế độ theo file báo ăn 19/11/2026
            </div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black tracking-tight text-slate-900">
              <Utensils className="h-7 w-7 text-indigo-600" /> Quản lý Chế độ ăn Bệnh lý
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Tra cứu nhanh mã chế độ, <strong>Đơn giá</strong> và <strong>Tổ bếp phụ trách</strong> khớp phiếu báo ăn.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSeedFromExcel}
              disabled={seedingSamples || isCreating}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 min-h-11 px-3.5 py-2 text-xs sm:text-sm font-bold text-indigo-800 transition disabled:opacity-50"
            >
              <Sparkles size={16} />
              {seedingSamples ? 'Đang lưu...' : `Lưu đủ ${EXCEL_19_11_DIETS.length} mã 19/11`}
            </button>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 min-h-11 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
            >
              <Plus size={18} />
              Thêm Chế Độ Ăn
            </button>
          </div>
        </div>
      </div>

      {/* 3 THẺ KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-slate-500">
            <span>Tổng chế độ ăn</span>
            <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-black text-slate-900">{stats.total}</div>
        </div>

        <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-b from-emerald-50/70 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-emerald-700">
            <span>Đang áp dụng</span>
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-black text-emerald-700">{stats.activeCount}</div>
        </div>

        <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-b from-amber-50/70 to-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-extrabold uppercase text-amber-800">
            <span>Đơn giá chuẩn BV</span>
            <span className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
              <Coins className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2.5 text-lg font-black text-amber-900">{stats.commonPrice}</div>
        </div>
      </div>

      {/* BỘ LỌC NHANH & TÌM KIẾM */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Tìm mã (BT01, DD01, HP01A, TN02...), tên chế độ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex rounded-xl border border-slate-200 overflow-hidden text-xs font-bold self-start md:self-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`min-h-11 px-3.5 py-2 transition ${
                statusFilter === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Tất cả ({displayDiets.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Active')}
              className={`min-h-11 px-3.5 py-2 border-l transition ${
                statusFilter === 'Active'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              Đang áp dụng
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('Inactive')}
              className={`min-h-11 px-3.5 py-2 border-l transition ${
                statusFilter === 'Inactive'
                  ? 'bg-slate-700 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Ngừng áp dụng
            </button>
          </div>
        </div>

        {/* Lọc nhanh theo Tổ bếp */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setStationFilter('ALL')}
            className={`min-h-11 px-3 py-1 rounded-lg text-xs font-bold transition sm:min-h-8 ${
              stationFilter === 'ALL'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Tất cả tổ bếp
          </button>
          {KITCHEN_STATIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStationFilter(st)}
              className={`min-h-11 px-3 py-1 rounded-lg text-xs font-bold transition sm:min-h-8 ${
                stationFilter === st
                  ? 'bg-sky-600 text-white'
                  : 'bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500 shadow-sm">
          Đang tải dữ liệu chế độ ăn...
        </div>
      ) : (
        <DietTable
          data={filteredData}
          departments={departments}
          onEdit={handleOpenModal}
          onDelete={handleDelete}
        />
      )}

      <DietFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        initialData={editingItem}
        isSubmitting={isCreating || isUpdating}
        departments={departments}
      />
    </div>
  );
}


