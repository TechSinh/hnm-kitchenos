import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { errorMessage } from '../../utils/errorMessage';
import {
  getFoodCostSnapshot,
  updateDishPricing,
  upsertMenuForecast,
  getForecastIngredientNeed,
  type FoodCostRow,
  type FoodCostSnapshot,
  type IngredientNeedRow,
} from '../../services/foodCostService';
import {
  Calculator,
  TrendingUp,
  AlertTriangle,
  Search,
  Loader2,
  Save,
  X,
  Calendar,
  Package,
  RefreshCw,
  Wallet,
  Coins,
  Target,
} from 'lucide-react';

const VND = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const DECIMAL = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
const todayIso = () => new Date().toISOString().slice(0, 10);

export default function FoodCostDashboard() {
  const { role } = useAuth();
  const normalizedRole = String(role ?? '').toUpperCase();
  const canEditPricing = ['ADMIN', 'FINANCE'].includes(normalizedRole);
  const canEditForecast = ['ADMIN', 'CHEF', 'QA'].includes(normalizedRole);

  const [snapshot, setSnapshot] = useState<FoodCostSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState<'COST' | 'FORECAST'>('COST');

  const [search, setSearch] = useState('');
  const [onlyBreached, setOnlyBreached] = useState(false);

  const [editingDish, setEditingDish] = useState<FoodCostRow | null>(null);
  const [formSellingPrice, setFormSellingPrice] = useState('');
  const [formTargetPct, setFormTargetPct] = useState('');
  const [savingPricing, setSavingPricing] = useState(false);

  const [forecastDate, setForecastDate] = useState(todayIso());
  const [forecastForm, setForecastForm] = useState<Record<string, string>>({});
  const [savingForecast, setSavingForecast] = useState(false);

  const [needStart, setNeedStart] = useState(todayIso());
  const [needEnd, setNeedEnd] = useState(todayIso());
  const [needRows, setNeedRows] = useState<IngredientNeedRow[]>([]);
  const [needError, setNeedError] = useState('');
  const [needLoaded, setNeedLoaded] = useState(false);
  const [loadingNeed, setLoadingNeed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getFoodCostSnapshot();
      setSnapshot(data);
      setLoadError('');
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!snapshot) return;
    const prefill: Record<string, string> = {};
    for (const entry of snapshot.forecast) {
      if (entry.forecast_date === forecastDate) {
        prefill[entry.dish_id] = String(entry.expected_servings);
      }
    }
    setForecastForm(prefill);
  }, [snapshot, forecastDate]);

  const kpis = useMemo(() => {
    const core = snapshot?.core ?? [];
    const withBom = core.filter(row => !!row.approved_bom_id).length;
    const priced = core.filter(row => row.food_cost_pct !== null);
    const averageFc = priced.length
      ? priced.reduce((sum, row) => sum + (row.food_cost_pct ?? 0), 0) / priced.length
      : null;
    const breached = core.filter(row =>
      row.food_cost_pct !== null
      && row.target_food_cost_pct !== null
      && row.food_cost_pct > row.target_food_cost_pct
    ).length;
    const missingPrice = core.filter(row =>
      row.selling_price === null || row.selling_price === 0
    ).length;
    return { total: core.length, withBom, averageFc, breached, missingPrice };
  }, [snapshot]);

  const filteredRows = useMemo(() => {
    const core = snapshot?.core ?? [];
    const keyword = search.trim().toLowerCase();
    return core.filter(row => {
      const label = (row.dish_name || row.name || row.dish_id).toLowerCase();
      if (keyword && !label.includes(keyword)) return false;
      if (onlyBreached) {
        if (row.food_cost_pct === null || row.target_food_cost_pct === null) return false;
        if (row.food_cost_pct <= row.target_food_cost_pct) return false;
      }
      return true;
    });
  }, [snapshot, search, onlyBreached]);

  const forecastCostTotal = useMemo(() => {
    const core = snapshot?.core ?? [];
    let total = 0;
    for (const row of core) {
      const raw = forecastForm[row.dish_id];
      const servings = raw && raw.trim() !== '' ? Number(raw) : 0;
      if (!Number.isFinite(servings) || servings <= 0) continue;
      total += servings * (row.cost_per_serving ?? 0);
    }
    return total;
  }, [snapshot, forecastForm]);

  const openPricingModal = (row: FoodCostRow) => {
    if (!canEditPricing) return;
    setEditingDish(row);
    setFormSellingPrice(row.selling_price !== null ? String(row.selling_price) : '');
    setFormTargetPct(row.target_food_cost_pct !== null ? String(row.target_food_cost_pct) : '');
  };

  const closePricingModal = () => {
    if (savingPricing) return;
    setEditingDish(null);
    setFormSellingPrice('');
    setFormTargetPct('');
  };

  const submitPricing = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingDish || !canEditPricing) return;

    const selling = formSellingPrice.trim() === '' ? null : Number(formSellingPrice);
    if (selling !== null && (!Number.isFinite(selling) || selling < 0)) {
      toast.error('Giá bán phải là số không âm hoặc để trống.');
      return;
    }
    const target = formTargetPct.trim() === '' ? null : Number(formTargetPct);
    if (target !== null && (!Number.isFinite(target) || target < 0 || target > 100)) {
      toast.error('Ngưỡng Food Cost phải nằm trong khoảng 0-100%.');
      return;
    }

    setSavingPricing(true);
    try {
      await updateDishPricing(editingDish.dish_id, selling, target);
      toast.success('Đã cập nhật giá bán và ngưỡng Food Cost.');
      setEditingDish(null);
      setFormSellingPrice('');
      setFormTargetPct('');
      await load();
    } catch (error) {
      toast.error(`Không lưu được giá bán: ${errorMessage(error)}`);
    } finally {
      setSavingPricing(false);
    }
  };

  const submitForecast = async () => {
    if (!canEditForecast) return;
    const entries = Object.entries(forecastForm)
      .filter(([, value]) => String(value).trim() !== '');
    if (entries.length === 0) {
      toast.error('Nhập ít nhất một món có số suất dự báo.');
      return;
    }
    const invalid = entries.find(([, value]) => {
      const parsed = Number(value);
      return !Number.isInteger(parsed) || parsed < 0;
    });
    if (invalid) {
      toast.error('Số suất dự báo phải là số nguyên không âm.');
      return;
    }

    setSavingForecast(true);
    try {
      for (const [dishId, value] of entries) {
        await upsertMenuForecast({
          forecastDate,
          dishId,
          expectedServings: Number(value),
          note: null,
        });
      }
      toast.success(`Đã lưu dự báo ${entries.length} món cho ngày ${forecastDate}.`);
      await load();
    } catch (error) {
      toast.error(`Không lưu được dự báo: ${errorMessage(error)}`);
    } finally {
      setSavingForecast(false);
    }
  };

  const loadNeed = async () => {
    if (needStart > needEnd) {
      toast.error('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
      return;
    }
    setLoadingNeed(true);
    setNeedError('');
    try {
      const rows = await getForecastIngredientNeed(needStart, needEnd);
      setNeedRows(rows);
      setNeedLoaded(true);
    } catch (error) {
      setNeedError(errorMessage(error));
    } finally {
      setLoadingNeed(false);
    }
  };

  const renderStatusBadge = (row: FoodCostRow) => {
    if (!row.approved_bom_id) {
      return (
        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-slate-100 text-slate-600">
          Chưa có BOM duyệt
        </span>
      );
    }
    if (row.selling_price === null || row.selling_price === 0) {
      return (
        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-amber-100 text-amber-700">
          Thiếu giá bán
        </span>
      );
    }
    if (row.food_cost_pct === null || row.target_food_cost_pct === null) {
      return (
        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-slate-100 text-slate-600">
          Chưa đặt ngưỡng
        </span>
      );
    }
    if (row.food_cost_pct > row.target_food_cost_pct) {
      return (
        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-100 text-rose-700">
          Vượt ngưỡng
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700">
        Trong tầm
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans">
      <div className="mb-6 flex flex-wrap justify-between items-end gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-xl">
              <Calculator className="w-8 h-8 text-emerald-600" />
            </div>
            Chi phí & Tối ưu Định mức NVL
          </h1>
          <p className="text-slate-500 mt-2">
            Food Cost theo BOM duyệt gần nhất × giá NVL hiệu lực · Dự báo nhu cầu theo ngày
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="max-md:min-h-11 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 flex items-center gap-2"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Làm mới
        </button>
      </div>

      {loadError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 mt-0.5" />
          <div>
            <p className="font-bold">Không tải được dữ liệu Food Cost</p>
            <p className="text-sm">{loadError}. Kiểm tra migration và quyền truy cập.</p>
            <button
              type="button"
              className="mt-2 text-sm font-semibold underline hover:text-red-900"
              onClick={() => void load()}
            >
              Thử tải lại
            </button>
          </div>
        </div>
      )}

      {(!canEditPricing || !canEditForecast) && (
        <div className="mb-6 p-4 bg-slate-100 border border-slate-300 rounded-xl text-slate-600 text-sm">
          {!canEditPricing && <p>Giá bán & ngưỡng Food Cost: chỉ ADMIN/FINANCE được sửa.</p>}
          {!canEditForecast && <p>Dự báo suất ăn: chỉ ADMIN/CHEF/QA được sửa.</p>}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Món có BOM duyệt</p>
            <Package className="w-5 h-5 text-indigo-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-800">
            {kpis.withBom}
            <span className="text-sm font-normal text-slate-400"> / {kpis.total}</span>
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Food Cost trung bình</p>
            <Wallet className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-800">
            {kpis.averageFc === null ? '—' : `${DECIMAL.format(kpis.averageFc)}%`}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Món vượt ngưỡng</p>
            <AlertTriangle className="w-5 h-5 text-rose-500" />
          </div>
          <p className="text-2xl font-extrabold text-rose-600">{kpis.breached}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Món thiếu giá bán</p>
            <Coins className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-amber-600">{kpis.missingPrice}</p>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        <button
          type="button"
          onClick={() => setActiveTab('COST')}
          className={`max-md:min-h-11 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${
            activeTab === 'COST'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <TrendingUp size={16} /> Phân tích Food Cost
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('FORECAST')}
          className={`max-md:min-h-11 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors ${
            activeTab === 'FORECAST'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Calendar size={16} /> Dự báo & NVL
        </button>
      </div>

      {activeTab === 'COST' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between bg-slate-50/50">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm món ăn..."
                value={search}
                onChange={event => setSearch(event.target.value)}
                className="w-full pl-9 pr-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <input
                type="checkbox"
                checked={onlyBreached}
                onChange={event => setOnlyBreached(event.target.checked)}
                className="w-4 h-4 accent-rose-600"
              />
              Chỉ món vượt ngưỡng
            </label>
          </div>

          {loading ? (
            <div className="p-10 flex items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin" /> Đang tải...
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="p-10 text-center text-slate-500 text-sm">
              Không có món phù hợp bộ lọc.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200 bg-white">
                    <th className="px-4 py-3 font-semibold">Món ăn</th>
                    <th className="px-4 py-3 font-semibold text-right">Giá vốn/suất</th>
                    <th className="px-4 py-3 font-semibold text-right">Giá bán</th>
                    <th className="px-4 py-3 font-semibold text-right">Food Cost %</th>
                    <th className="px-4 py-3 font-semibold text-right">Ngưỡng</th>
                    <th className="px-4 py-3 font-semibold">Trạng thái</th>
                    <th className="px-4 py-3 font-semibold text-center">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map(row => {
                    const breached = row.food_cost_pct !== null
                      && row.target_food_cost_pct !== null
                      && row.food_cost_pct > row.target_food_cost_pct;
                    return (
                      <tr key={row.dish_id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-800">
                            {row.dish_name || row.name || 'Món chưa đặt tên'}
                          </p>
                          <p className="text-xs text-slate-400">
                            Mã: {row.dish_id} · BOM duyệt: {row.approved_bom_version ?? '—'} · {row.line_count} NVL
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-700">
                          {VND.format(row.cost_per_serving)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-700">
                          {row.selling_price === null ? '—' : VND.format(row.selling_price)}
                        </td>
                        <td className={`px-4 py-3 text-right font-bold ${breached ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {row.food_cost_pct === null ? '—' : `${DECIMAL.format(row.food_cost_pct)}%`}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500">
                          {row.target_food_cost_pct === null ? '—' : `${DECIMAL.format(row.target_food_cost_pct)}%`}
                        </td>
                        <td className="px-4 py-3">{renderStatusBadge(row)}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => openPricingModal(row)}
                            disabled={!canEditPricing}
                            className="max-md:min-h-11 px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 rounded-lg hover:bg-emerald-100 disabled:opacity-40"
                          >
                            <Target size={12} className="inline mr-1" /> Giá & Ngưỡng
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'FORECAST' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Ngày dự báo</label>
                <input aria-label="Ngày dự báo"
                  type="date"
                  value={forecastDate}
                  onChange={event => setForecastDate(event.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="flex-1" />
              <div className="text-right">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Giá vốn dự báo</p>
                <p className="text-2xl font-extrabold text-emerald-700">
                  {VND.format(forecastCostTotal)}
                  <span className="text-sm font-normal text-slate-400"> VNĐ</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void submitForecast()}
                disabled={!canEditForecast || savingForecast || loading}
                className="max-md:min-h-11 px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
              >
                {savingForecast ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Lưu dự báo ngày
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-700 flex items-center gap-2">
                <Calendar size={18} className="text-indigo-600" /> Nhập số suất dự báo theo món
              </h3>
            </div>
            {loading ? (
              <div className="p-10 flex items-center justify-center gap-2 text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin" /> Đang tải...
              </div>
            ) : (snapshot?.core ?? []).length === 0 ? (
              <div className="p-10 text-center text-slate-500 text-sm">
                Chưa có dữ liệu món. Cần BOM duyệt trước khi forecast.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                      <th className="px-4 py-3 font-semibold">Món ăn</th>
                      <th className="px-4 py-3 font-semibold text-right">Giá vốn/suất</th>
                      <th className="px-4 py-3 font-semibold text-center w-40">Suất dự báo</th>
                      <th className="px-4 py-3 font-semibold text-right">Giá vốn dự báo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(snapshot?.core ?? []).map(row => {
                      const raw = forecastForm[row.dish_id] ?? '';
                      const servings = raw.trim() !== '' ? Number(raw) : 0;
                      const lineCost = Number.isFinite(servings) && servings > 0
                        ? servings * row.cost_per_serving
                        : 0;
                      return (
                        <tr key={row.dish_id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-800">
                              {row.dish_name || row.name || row.dish_id}
                            </p>
                            <p className="text-xs text-slate-400">
                              {row.approved_bom_id
                                ? 'Đã có BOM duyệt'
                                : 'Chưa có BOM duyệt — không tính được giá vốn'}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right text-slate-600">
                            {VND.format(row.cost_per_serving)}
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min={0}
                              step={1}
                              inputMode="numeric"
                              value={raw}
                              onChange={event => setForecastForm(current => ({
                                ...current,
                                [row.dish_id]: event.target.value,
                              }))}
                              disabled={!canEditForecast || !row.approved_bom_id}
                              placeholder="0"
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-center font-semibold focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50"
                            />
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-700">
                            {lineCost > 0 ? VND.format(lineCost) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-end gap-3 justify-between">
              <h3 className="font-bold text-slate-700 flex items-center gap-2">
                <Package size={18} className="text-indigo-600" /> Nhu cầu NVL theo khoảng ngày
              </h3>
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Từ ngày</label>
                  <input aria-label="Từ ngày"
                    type="date"
                    value={needStart}
                    onChange={event => setNeedStart(event.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Đến ngày</label>
                  <input aria-label="Đến ngày"
                    type="date"
                    value={needEnd}
                    onChange={event => setNeedEnd(event.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void loadNeed()}
                  disabled={loadingNeed}
                  className="max-md:min-h-11 px-4 py-2 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-900 disabled:opacity-50 flex items-center gap-2"
                >
                  {loadingNeed ? <Loader2 size={16} className="animate-spin" /> : <Calculator size={16} />}
                  Tính NVL
                </button>
              </div>
            </div>
            {needError && (
              <div className="p-4 bg-red-50 text-red-700 text-sm border-b border-red-100">
                {needError}
              </div>
            )}
            {!needLoaded ? (
              <div className="p-10 text-center text-slate-500 text-sm">
                Chọn khoảng ngày và bấm "Tính NVL" để xem khối lượng cần mua.
              </div>
            ) : needRows.length === 0 ? (
              <div className="p-10 text-center text-slate-500 text-sm">
                Không có dự báo trong khoảng ngày đã chọn.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-slate-500 text-xs uppercase tracking-wider border-b border-slate-200">
                      <th className="px-4 py-3 font-semibold">Nguyên liệu</th>
                      <th className="px-4 py-3 font-semibold">ĐVT</th>
                      <th className="px-4 py-3 font-semibold text-right">Đơn giá hiệu lực</th>
                      <th className="px-4 py-3 font-semibold text-right">Khối lượng cần</th>
                      <th className="px-4 py-3 font-semibold text-right">Giá trị</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {needRows.map(row => (
                      <tr key={row.ingredient_id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-800">
                            {row.item_name || row.ingredient_id}
                          </p>
                          <p className="text-xs text-slate-400">Mã: {row.ingredient_id}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{row.unit || '—'}</td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {VND.format(row.effective_price)}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-indigo-700">
                          {DECIMAL.format(row.required_quantity)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-700">
                          {VND.format(row.required_cost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50">
                      <td colSpan={4} className="px-4 py-3 text-right font-bold text-slate-700">
                        Tổng giá trị NVL cần mua
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-emerald-700">
                        {VND.format(
                          needRows.reduce((sum, row) => sum + row.required_cost, 0)
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {editingDish && (
        <div className="fixed inset-0 bg-slate-900/60 z-[70] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-800 px-5 py-4 flex justify-between items-center text-white">
              <div>
                <h3 className="font-bold text-lg">Giá bán & Ngưỡng Food Cost</h3>
                <p className="text-xs text-slate-300">
                  {editingDish.dish_name || editingDish.name || editingDish.dish_id}
                </p>
              </div>
              <button
                type="button"
                onClick={closePricingModal}
                disabled={savingPricing}
                className="disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitPricing} className="p-5 space-y-4">
              <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600">
                Giá vốn hiện tại:{' '}
                <strong className="text-slate-800">
                  {VND.format(editingDish.cost_per_serving)} VNĐ/suất
                </strong>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Giá bán (VNĐ/suất)
                </label>
                <input aria-label="Giá bán (VNĐ/suất)"
                  type="number"
                  min={0}
                  step="1000"
                  value={formSellingPrice}
                  onChange={event => setFormSellingPrice(event.target.value)}
                  placeholder="VD: 45000"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Ngưỡng Food Cost mục tiêu (%)
                </label>
                <input aria-label="Ngưỡng Food Cost mục tiêu (%)"
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={formTargetPct}
                  onChange={event => setFormTargetPct(event.target.value)}
                  placeholder="VD: 35"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              {formSellingPrice.trim() !== '' && Number(formSellingPrice) > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm">
                  <p className="text-emerald-800 font-semibold">
                    Food Cost dự kiến:{' '}
                    {DECIMAL.format(
                      (editingDish.cost_per_serving / Number(formSellingPrice)) * 100
                    )}%
                  </p>
                </div>
              )}
              <div className="pt-4 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closePricingModal}
                  disabled={savingPricing}
                  className="max-md:min-h-11 px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 font-bold disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingPricing || !canEditPricing}
                  className="max-md:min-h-11 px-5 py-2 bg-emerald-600 text-white font-bold rounded-lg flex items-center gap-2 hover:bg-emerald-700 disabled:opacity-50"
                >
                  {savingPricing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}