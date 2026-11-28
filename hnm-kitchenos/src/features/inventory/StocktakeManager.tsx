 
// TODO(M6): thay `any` bằng interface StocktakeRow sau khi chốt schema hnm_inventory_batches
import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { Save, AlertOctagon, Search, Loader2, ClipboardList } from 'lucide-react';

export default function StocktakeManager() {
  const { user } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      // Lấy tất cả các lô đang có tồn kho, join với tên NVL
      const { data: batches, error } = await supabase
        .from('hnm_inventory_batches')
        .select('ingredient_id, warehouse, qty, hnm_ingredients(item_name, unit)')
        .gt('qty', 0);

      if (error) throw error;

      // Gộp nhóm theo Tên NVL + Kho
      const map: Record<string, any> = {};
      (batches || []).forEach((b: any) => {
        const key = `${b.ingredient_id}-${b.warehouse}`;
        if (!map[key]) {
          map[key] = {
            ingredient_id: b.ingredient_id,
            warehouse: b.warehouse,
            item_name: b.hnm_ingredients?.item_name || b.ingredient_id,
            unit: b.hnm_ingredients?.unit || '',
            system_qty: 0,
            actual_qty: '',
          };
        }
        map[key].system_qty += Number(b.qty || 0);
      });

      setData(Object.values(map));
    } catch (err: any) {
      toast.error('Lỗi tải dữ liệu kiểm kê: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleAdjust = async (row: any) => {
    const actual = Number(row.actual_qty);
    if (isNaN(actual) || actual < 0) return toast.warning('Vui lòng nhập số lượng đếm thực tế hợp lệ!');
    if (actual === row.system_qty) return toast.info('Số lượng không thay đổi, không cần chốt.');

    const reason = window.prompt(
      `Nhập lý do điều chỉnh cho [${row.item_name} - ${row.warehouse}]:`,
      'Kiểm kê định kỳ'
    );
    if (reason === null) return;
    if (!reason.trim()) return toast.warning('Vui lòng nhập lý do điều chỉnh!');

    setSavingId(`${row.ingredient_id}-${row.warehouse}`);
    try {
      // Gọi RPC tự động tạo phiếu điều chỉnh (Nhập bù / Xuất hủy)
      const { error } = await supabase.rpc('fn_adjust_inventory', {
        p_ingredient_id: row.ingredient_id,
        p_warehouse: row.warehouse,
        p_actual_qty: actual,
        p_reason: reason,
      });

      if (error) throw error;

      toast.success(`Đã điều chỉnh kho ${row.item_name} thành công!`);
      fetchInventory(); // Load lại dữ liệu
    } catch (err: any) {
      toast.error('Lỗi điều chỉnh kho: ' + err.message);
    } finally {
      setSavingId(null);
    }
  };

  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    return data.filter(
      (r) =>
        r.item_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.warehouse?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ClipboardList className="w-7 h-7 text-blue-600" /> Kiểm Kê Kho
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Nhập số liệu thực tế và chốt phiếu để tự động điều chỉnh</p>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-xl mb-6 flex gap-3 shadow-sm">
        <AlertOctagon className="shrink-0 w-5 h-5" />
        <div className="text-sm">
          <strong>Lưu ý:</strong> Hệ thống sẽ tự động tạo Phiếu Điều Chỉnh Kho (Xuất/Nhập bù) dựa trên số liệu lệch.
          Mọi hành động đều được ghi log kèm ID người thực hiện (<strong>{user?.email}</strong>).
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
          <div className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên NVL hoặc Kho..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-100 border-b text-slate-600">
              <tr>
                <th className="px-4 py-3">Nguyên Liệu</th>
                <th className="px-4 py-3">Kho</th>
                <th className="px-4 py-3 text-center">Tồn Sổ Sách</th>
                <th className="px-4 py-3 text-center w-32">Đếm Thực Tế</th>
                <th className="px-4 py-3 text-center">Chênh Lệch</th>
                <th className="px-4 py-3 text-right">Hành Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500" />
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-500">
                    Không có dữ liệu tồn kho.
                  </td>
                </tr>
              ) : (
                filteredData.map((row, idx) => {
                  const actualNum = Number(row.actual_qty);
                  const diff = isNaN(actualNum) || row.actual_qty === '' ? 0 : actualNum - row.system_qty;

                  return (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-bold text-slate-800">{row.item_name}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs font-bold">
                          {row.warehouse}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-blue-600 bg-blue-50/50">
                        {row.system_qty} {row.unit}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min="0"
                          value={row.actual_qty}
                          onChange={(e) => {
                            const newData = [...data];
                            newData[idx].actual_qty = e.target.value;
                            setData(newData);
                          }}
                          placeholder="Nhập SL..."
                          className="w-24 px-2 py-1.5 border rounded-lg text-center font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 text-center font-bold">
                        {diff === 0 ? (
                          <span className="text-slate-400">-</span>
                        ) : diff > 0 ? (
                          <span className="text-green-600">+{diff}</span>
                        ) : (
                          <span className="text-red-600">{diff}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleAdjust(row)}
                          disabled={
                            savingId === `${row.ingredient_id}-${row.warehouse}` ||
                            row.actual_qty === '' ||
                            diff === 0
                          }
                          className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1 ml-auto"
                        >
                          {savingId === `${row.ingredient_id}-${row.warehouse}` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          Chốt
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}