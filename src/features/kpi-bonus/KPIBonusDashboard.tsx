import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import {
  Wallet, Users, AlertTriangle, Lock, Unlock, Calculator,
  Plus, RefreshCw, Loader2, Banknote,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type {
  KPIPeriod, KPIEmployeeScore, KPIIncident, FundSummary,
} from '../../services/kpiBonusService';
import {
  listPeriods, createPeriod, calculateFund, settlePeriod, unlockPeriod,
  listScores, calculateEmployeeScore, listIncidents, createIncident,
  getFundSummary, createPayout, formatVND,
} from '../../services/kpiBonusService';
import { confirmAction, promptAction } from '../../components/ui/ConfirmDialog';

type Tab = 'periods' | 'scores' | 'incidents';

interface EmployeeOption {
  employee_id: string;
  full_name: string;
  position_title?: string;
}

export default function KPIBonusDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('periods');
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<KPIPeriod[]>([]);
  const [summaries, setSummaries] = useState<FundSummary[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');
  const [scores, setScores] = useState<KPIEmployeeScore[]>([]);
  const [incidents, setIncidents] = useState<KPIIncident[]>([]);
  const [busy, setBusy] = useState<Record<string, boolean>>({});

  const [newPeriod, setNewPeriod] = useState({
    period_name: '',
    period_type: 'MONTH' as 'MONTH' | 'QUARTER' | 'YEAR',
    start_date: '',
    end_date: '',
    revenue_base: 0,
    fund_rate_percent: 1,
    fund_min_amount: 10000000,
  });

  const [scoreForm, setScoreForm] = useState({
    employee_id: '',
  });

  const [incForm, setIncForm] = useState({
    employee_id: '',
    incident_type: 'ATTP',
    severity: 'MEDIUM',
    description: '',
    penalty_points: 10,
    related_batch_code: '',
  });

  const setB = (k: string, v: boolean) => setBusy(prev => ({ ...prev, [k]: v }));
  const isB = (k: string) => !!busy[k];

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [pt, sm, emps] = await Promise.all([
        listPeriods(),
        getFundSummary(),
        supabase
          .from('hnm_employees')
          .select('employee_id, full_name, position_title')
          .eq('status', 'ACTIVE'),
      ]);
      setPeriods(pt);
      setSummaries(sm);
      setEmployees((emps.data || []) as EmployeeOption[]);
      if (!selectedPeriodId && pt.length > 0) {
        setSelectedPeriodId(pt[0].period_id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi tải dữ liệu';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedPeriodId]);

  useEffect(() => { loadOverview(); }, []);

  useEffect(() => {
    if (!selectedPeriodId) {
      setScores([]);
      setIncidents([]);
      return;
    }
    (async () => {
      try {
        const [sc, inc] = await Promise.all([
          listScores(selectedPeriodId),
          listIncidents(selectedPeriodId),
        ]);
        setScores(sc);
        setIncidents(inc);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Lỗi tải chi tiết';
        toast.error(msg);
      }
    })();
  }, [selectedPeriodId]);

  const reloadDetail = async () => {
    if (!selectedPeriodId) return;
    try {
      const [sc, inc, sm] = await Promise.all([
        listScores(selectedPeriodId),
        listIncidents(selectedPeriodId),
        getFundSummary(),
      ]);
      setScores(sc);
      setIncidents(inc);
      setSummaries(sm);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi tải lại';
      toast.error(msg);
    }
  };

  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPeriod.period_name || !newPeriod.start_date || !newPeriod.end_date) {
      toast.warning('Vui lòng nhập đủ Tên kỳ, Ngày bắt đầu, Ngày kết thúc');
      return;
    }
    setB('create', true);
    try {
      const p = await createPeriod({
        period_name: newPeriod.period_name,
        period_type: newPeriod.period_type,
        start_date: newPeriod.start_date,
        end_date: newPeriod.end_date,
        revenue_base: Number(newPeriod.revenue_base) || 0,
        fund_rate: Number(newPeriod.fund_rate_percent) / 100,
        fund_min_amount: Number(newPeriod.fund_min_amount) || 10000000,
      });
      toast.success(`Đã tạo kỳ ${p.period_code}`);
      setNewPeriod({
        period_name: '', period_type: 'MONTH', start_date: '', end_date: '',
        revenue_base: 0, fund_rate_percent: 1, fund_min_amount: 10000000,
      });
      await loadOverview();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi tạo kỳ';
      toast.error(msg);
    } finally {
      setB('create', false);
    }
  };

  const handleCalculateFund = async (p: KPIPeriod) => {
    setB(`calc-${p.period_id}`, true);
    try {
      await calculateFund(p.period_id);
      toast.success(`Đã tính quỹ cho kỳ ${p.period_code}`);
      await loadOverview();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi tính quỹ';
      toast.error(msg);
    } finally {
      setB(`calc-${p.period_id}`, false);
    }
  };

  const handleSettle = async (p: KPIPeriod) => {
    if (!(await confirmAction(`Chốt kỳ ${p.period_code}? Sau khi chốt KHÔNG thể giải ngân cho đến khi ADMIN mở khóa.`))) return;
    setB(`settle-${p.period_id}`, true);
    try {
      await settlePeriod(p.period_id);
      toast.success(`Đã chốt kỳ ${p.period_code} — quỹ TL.04 đã khóa`);
      await loadOverview();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi chốt kỳ';
      toast.error(msg);
    } finally {
      setB(`settle-${p.period_id}`, false);
    }
  };

  const handleUnlock = async (p: KPIPeriod) => {
    const reason = await promptAction({
      title: `Mở khóa kỳ ${p.period_code}?`,
      description: 'Lý do mở khóa được ghi lại để đối soát.',
      label: 'Lý do mở khóa (bắt buộc)',
      confirmLabel: 'Mở khóa',
      tone: 'danger',
    });
    if (!reason) return;
    setB(`unlock-${p.period_id}`, true);
    try {
      await unlockPeriod(p.period_id, reason.trim());
      toast.success(`Đã mở khóa kỳ ${p.period_code}`);
      await loadOverview();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi mở khóa';
      toast.error(msg);
    } finally {
      setB(`unlock-${p.period_id}`, false);
    }
  };

  const handleCalcScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeriodId || !scoreForm.employee_id) {
      toast.warning('Chọn kỳ và nhân viên');
      return;
    }
    const emp = employees.find(x => x.employee_id === scoreForm.employee_id);
    setB('calc-score', true);
    try {
      await calculateEmployeeScore(
        selectedPeriodId,
        scoreForm.employee_id,
        emp?.full_name,
        emp?.position_title
      );
      toast.success('Đã tính điểm nhân viên');
      setScoreForm({ employee_id: '' });
      await reloadDetail();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi tính điểm';
      toast.error(msg);
    } finally {
      setB('calc-score', false);
    }
  };

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeriodId || !incForm.employee_id) {
      toast.warning('Chọn kỳ và nhân viên');
      return;
    }
    const emp = employees.find(x => x.employee_id === incForm.employee_id);
    setB('create-inc', true);
    try {
      await createIncident({
        period_id: selectedPeriodId,
        employee_id: incForm.employee_id,
        employee_name: emp?.full_name || incForm.employee_id,
        incident_type: incForm.incident_type,
        severity: incForm.severity,
        description: incForm.description,
        penalty_points: Number(incForm.penalty_points) || 0,
        related_batch_code: incForm.related_batch_code,
      });
      toast.success('Đã ghi nhận sự kiện vi phạm');
      setIncForm({
        employee_id: '', incident_type: 'ATTP', severity: 'MEDIUM',
        description: '', penalty_points: 10, related_batch_code: '',
      });
      await reloadDetail();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi ghi sự kiện';
      toast.error(msg);
    } finally {
      setB('create-inc', false);
    }
  };

  const handlePayout = async (s: KPIEmployeeScore) => {
    if (!s.bonus_eligible) {
      toast.warning('Nhân viên không đủ điều kiện thưởng (điểm < 70 hoặc có điểm liệt)');
      return;
    }
    const amountStr = await promptAction({
      title: `Thưởng cho ${s.employee_name}`,
      label: 'Số tiền thưởng (VNĐ)',
      defaultValue: '500000',
      inputType: 'number',
      confirmLabel: 'Tạo phiếu thưởng',
      validate: (value) => (Number(value) > 0 ? null : 'Số tiền phải lớn hơn 0'),
    });
    if (!amountStr) return;
    const amount = Number(amountStr);
    setB(`pay-${s.score_id}`, true);
    try {
      await createPayout({
        period_id: s.period_id,
        employee_id: s.employee_id,
        employee_name: s.employee_name,
        amount,
      });
      toast.success(`Đã tạo phiếu thưởng ${formatVND(amount)} cho ${s.employee_name}`);
      await reloadDetail();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi tạo phiếu thưởng';
      toast.error(msg);
    } finally {
      setB(`pay-${s.score_id}`, false);
    }
  };

  const gradeColor = (g: string) => {
    if (g === 'A+') return 'bg-emerald-200 text-emerald-900';
    if (g === 'A') return 'bg-emerald-100 text-emerald-800';
    if (g === 'B') return 'bg-blue-100 text-blue-800';
    if (g === 'C') return 'bg-amber-100 text-amber-800';
    return 'bg-rose-100 text-rose-800';
  };

  const statusColor = (s: string) => {
    if (s === 'OPEN') return 'bg-emerald-100 text-emerald-800';
    if (s === 'SETTLED') return 'bg-amber-100 text-amber-800';
    if (s === 'LOCKED') return 'bg-rose-100 text-rose-800';
    return 'bg-slate-100 text-slate-800';
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 bg-slate-50 min-h-screen">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Wallet className="text-blue-600 w-7 h-7" /> KPI/SLA &amp; Khóa Quỹ Thưởng TL.04
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Van an toàn 1 — Quỹ thưởng 1% doanh thu (tối thiểu 10.000.000 VNĐ). Khóa khi chốt kỳ, chỉ ADMIN mở khóa.
          </p>
        </div>
        <button
          onClick={loadOverview}
          disabled={loading}
          className="max-md:min-h-11 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm flex items-center gap-2 hover:bg-slate-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      <div className="border-b border-slate-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('periods')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'periods' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Wallet className="inline w-4 h-4 mr-1" /> Kỳ KPI &amp; Quỹ
          </button>
          <button
            onClick={() => setActiveTab('scores')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'scores' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Users className="inline w-4 h-4 mr-1" /> Điểm nhân viên
          </button>
          <button
            onClick={() => setActiveTab('incidents')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'incidents' ? 'border-rose-500 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <AlertTriangle className="inline w-4 h-4 mr-1" /> Sự kiện vi phạm
          </button>
        </nav>
      </div>

      {activeTab === 'periods' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-5 rounded-xl shadow-sm border border-slate-200 h-fit">
            <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Tạo kỳ KPI mới
            </h2>
            <form onSubmit={handleCreatePeriod} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Tên kỳ</label>
                <input aria-label="Tên kỳ"
                  type="text"
                  value={newPeriod.period_name}
                  onChange={(e) => setNewPeriod({ ...newPeriod, period_name: e.target.value })}
                  placeholder="VD: KPI tháng 12/2026"
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Loại</label>
                  <select aria-label="Loại"
                    value={newPeriod.period_type}
                    onChange={(e) => setNewPeriod({ ...newPeriod, period_type: e.target.value as 'MONTH' | 'QUARTER' | 'YEAR' })}
                    className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="MONTH">Tháng</option>
                    <option value="QUARTER">Quý</option>
                    <option value="YEAR">Năm</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Doanh thu (VNĐ)</label>
                  <input aria-label="Doanh thu (VNĐ)"
                    type="number"
                    value={newPeriod.revenue_base}
                    onChange={(e) => setNewPeriod({ ...newPeriod, revenue_base: Number(e.target.value) })}
                    className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Từ ngày</label>
                  <input aria-label="Từ ngày"
                    type="date"
                    value={newPeriod.start_date}
                    onChange={(e) => setNewPeriod({ ...newPeriod, start_date: e.target.value })}
                    className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Đến ngày</label>
                  <input aria-label="Đến ngày"
                    type="date"
                    value={newPeriod.end_date}
                    onChange={(e) => setNewPeriod({ ...newPeriod, end_date: e.target.value })}
                    className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">% Quỹ</label>
                  <input aria-label="% Quỹ"
                    type="number"
                    step="0.01"
                    value={newPeriod.fund_rate_percent}
                    onChange={(e) => setNewPeriod({ ...newPeriod, fund_rate_percent: Number(e.target.value) })}
                    className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Sàn (VNĐ)</label>
                  <input aria-label="Sàn (VNĐ)"
                    type="number"
                    value={newPeriod.fund_min_amount}
                    onChange={(e) => setNewPeriod({ ...newPeriod, fund_min_amount: Number(e.target.value) })}
                    className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={isB('create')}
                className="max-md:min-h-11 w-full py-2.5 bg-blue-600 text-white rounded-lg font-bold text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isB('create') ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Tạo kỳ
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-800 text-white font-bold">Danh sách Kỳ KPI</div>
            {loading ? (
              <div className="p-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-blue-500" /></div>
            ) : summaries.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">Chưa có kỳ nào. Tạo kỳ đầu tiên ở cột trái.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="p-3 text-left">Kỳ</th>
                      <th className="p-3 text-center">Trạng thái</th>
                      <th className="p-3 text-right">Quỹ TL.04</th>
                      <th className="p-3 text-right">Đã chi</th>
                      <th className="p-3 text-right">Còn lại</th>
                      <th className="p-3 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summaries.map((s) => {
                      const p = periods.find(x => x.period_id === s.period_id);
                      return (
                        <tr key={s.period_id} className="hover:bg-slate-50">
                          <td className="p-3">
                            <div className="font-bold text-slate-800">{s.period_name}</div>
                            <div className="text-xs text-slate-500">{s.period_code}</div>
                          </td>
                          <td className="p-3 text-center">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${statusColor(s.status)}`}>
                              {s.status}
                            </span>
                          </td>
                          <td className="p-3 text-right font-bold text-emerald-700">{formatVND(s.fund_amount)}</td>
                          <td className="p-3 text-right text-slate-600">{formatVND(s.paid_total)}</td>
                          <td className="p-3 text-right font-bold text-blue-700">{formatVND(s.remaining)}</td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1 justify-center">
                              {s.status === 'OPEN' && p && (
                                <>
                                  <button
                                    onClick={() => handleCalculateFund(p)}
                                    disabled={isB(`calc-${p.period_id}`)}
                                    className="max-md:min-h-11 px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100 flex items-center gap-1"
                                  >
                                    <Calculator className="w-3 h-3" /> Tính quỹ
                                  </button>
                                  <button
                                    onClick={() => handleSettle(p)}
                                    disabled={isB(`settle-${p.period_id}`)}
                                    className="max-md:min-h-11 px-2 py-1 text-xs bg-amber-50 text-amber-700 rounded border border-amber-200 hover:bg-amber-100 flex items-center gap-1"
                                  >
                                    <Lock className="w-3 h-3" /> Chốt kỳ
                                  </button>
                                </>
                              )}
                              {(s.status === 'SETTLED' || s.status === 'LOCKED') && p && (
                                <button
                                  onClick={() => handleUnlock(p)}
                                  disabled={isB(`unlock-${p.period_id}`)}
                                  className="max-md:min-h-11 px-2 py-1 text-xs bg-rose-50 text-rose-700 rounded border border-rose-200 hover:bg-rose-100 flex items-center gap-1"
                                >
                                  <Unlock className="w-3 h-3" /> Mở khóa
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'scores' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-3 items-end">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase">Chọn kỳ</label>
              <select aria-label="Chọn kỳ"
                value={selectedPeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                className="block mt-1 p-2 border border-slate-300 rounded-lg text-sm min-w-[220px]"
              >
                <option value="">-- Chọn kỳ --</option>
                {periods.map(p => (
                  <option key={p.period_id} value={p.period_id}>
                    {p.period_name} ({p.status})
                  </option>
                ))}
              </select>
            </div>
            <form onSubmit={handleCalcScore} className="flex flex-wrap gap-2 items-end">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Nhân viên</label>
                <select aria-label="Nhân viên"
                  value={scoreForm.employee_id}
                  onChange={(e) => setScoreForm({ employee_id: e.target.value })}
                  className="block mt-1 p-2 border border-slate-300 rounded-lg text-sm min-w-[220px]"
                >
                  <option value="">-- Chọn NV --</option>
                  {employees.map(emp => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.full_name} ({emp.employee_id})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={isB('calc-score')}
                className="max-md:min-h-11 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
              >
                {isB('calc-score') ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
                Tính điểm
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-800 text-white font-bold">Bảng điểm KPI nhân viên</div>
            {scores.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                Chưa có điểm nào. Tính điểm cho nhân viên ở form trên.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="p-3 text-left">Nhân viên</th>
                      <th className="p-3 text-center">Điểm</th>
                      <th className="p-3 text-center">Xếp loại</th>
                      <th className="p-3 text-center">Vi phạm</th>
                      <th className="p-3 text-center">Đủ ĐK thưởng</th>
                      <th className="p-3 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scores.map(s => (
                      <tr key={s.score_id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <div className="font-bold text-slate-800">{s.employee_name}</div>
                          <div className="text-xs text-slate-500">{s.employee_id}</div>
                        </td>
                        <td className="p-3 text-center font-bold text-indigo-700">{s.total_score}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${gradeColor(s.grade)}`}>
                            {s.grade}
                          </span>
                        </td>
                        <td className="p-3 text-center">{s.incidents_count}</td>
                        <td className="p-3 text-center">
                          {s.bonus_eligible ? (
                            <span className="text-emerald-700 font-bold">✓ Đủ</span>
                          ) : (
                            <span className="text-rose-700 font-bold">✗ Không</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => handlePayout(s)}
                            disabled={isB(`pay-${s.score_id}`) || !s.bonus_eligible}
                            className={`max-md:min-h-11 px-2 py-1 text-xs rounded border flex items-center gap-1 mx-auto ${
                              s.bonus_eligible
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                            }`}
                          >
                            <Banknote className="w-3 h-3" /> Trả thưởng
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'incidents' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-white p-5 rounded-xl shadow-sm border border-slate-200 h-fit">
            <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Ghi nhận sự kiện vi phạm
            </h2>
            <form onSubmit={handleCreateIncident} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Nhân viên</label>
                <select aria-label="Nhân viên"
                  value={incForm.employee_id}
                  onChange={(e) => setIncForm({ ...incForm, employee_id: e.target.value })}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">-- Chọn NV --</option>
                  {employees.map(emp => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Loại</label>
                  <select aria-label="Loại"
                    value={incForm.incident_type}
                    onChange={(e) => setIncForm({ ...incForm, incident_type: e.target.value })}
                    className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="ATTP">ATTP</option>
                    <option value="TEMPERATURE">Nhiệt độ</option>
                    <option value="TIME">Thời gian</option>
                    <option value="COMPLAINT">Khiếu nại</option>
                    <option value="SAFETY">An toàn LĐ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Mức độ</label>
                  <select aria-label="Mức độ"
                    value={incForm.severity}
                    onChange={(e) => setIncForm({ ...incForm, severity: e.target.value })}
                    className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="LOW">Thấp</option>
                    <option value="MEDIUM">TB</option>
                    <option value="HIGH">Cao</option>
                    <option value="CRITICAL">Nghiêm trọng</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Điểm trừ</label>
                <input aria-label="Điểm trừ"
                  type="number"
                  min="0"
                  value={incForm.penalty_points}
                  onChange={(e) => setIncForm({ ...incForm, penalty_points: Number(e.target.value) })}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Mã lô liên quan (nếu có)</label>
                <input aria-label="Mã lô liên quan (nếu có)"
                  type="text"
                  value={incForm.related_batch_code}
                  onChange={(e) => setIncForm({ ...incForm, related_batch_code: e.target.value })}
                  placeholder="VD: HNM-NVL-..."
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Mô tả</label>
                <textarea aria-label="Mô tả"
                  value={incForm.description}
                  onChange={(e) => setIncForm({ ...incForm, description: e.target.value })}
                  rows={3}
                  className="w-full mt-1 p-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={isB('create-inc')}
                className="max-md:min-h-11 w-full py-2.5 bg-rose-600 text-white rounded-lg font-bold text-sm hover:bg-rose-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isB('create-inc') ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertTriangle className="w-4 h-4" />}
                Ghi sự kiện
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-800 text-white font-bold">
              Sự kiện vi phạm {selectedPeriodId ? '' : '(chọn kỳ ở tab Điểm nhân viên)'}
            </div>
            {incidents.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">Chưa có sự kiện nào.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-slate-100 text-slate-600">
                    <tr>
                      <th className="p-3 text-left">Mã</th>
                      <th className="p-3 text-left">Nhân viên</th>
                      <th className="p-3 text-center">Loại</th>
                      <th className="p-3 text-center">Mức độ</th>
                      <th className="p-3 text-center">Điểm trừ</th>
                      <th className="p-3 text-left">Lô liên quan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {incidents.map(i => (
                      <tr key={i.incident_id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono text-xs text-slate-700">{i.incident_code}</td>
                        <td className="p-3 font-semibold">{i.employee_name || i.employee_id}</td>
                        <td className="p-3 text-center text-xs">{i.incident_type}</td>
                        <td className="p-3 text-center text-xs font-bold">{i.severity}</td>
                        <td className="p-3 text-center font-bold text-rose-700">-{i.penalty_points}</td>
                        <td className="p-3 font-mono text-xs">{i.related_batch_code || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}