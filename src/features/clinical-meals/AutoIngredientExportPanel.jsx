import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  appendAutoExportLog,
  BACH_MAI_CS2_WINDOWS,
  createAutoExportPoller,
  DEFAULT_AUTO_EXPORT_CONFIG,
  DEFAULT_AUTO_EXPORT_STORAGE_KEY,
  DEFAULT_AUTO_EXPORT_WORKSPACE_KEY,
  evaluateScheduleDue,
  executeScheduledIngredientExport,
  loadAutoExportConfig,
  loadAutoExportLogs,
  loadWorkspaceState,
  normalizeTimeHHMM,
  resetWorkspaceState,
  saveAutoExportConfig,
  saveWorkspaceState,
  triggerBrowserDownload,
} from './autoIngredientExportScheduler.mjs';

const WEEKDAY_OPTIONS = [
  { value: 1, label: 'T2' },
  { value: 2, label: 'T3' },
  { value: 3, label: 'T4' },
  { value: 4, label: 'T5' },
  { value: 5, label: 'T6' },
  { value: 6, label: 'T7' },
  { value: 0, label: 'CN' },
];

const HISTORY_FILTERS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'success', label: 'Thành công' },
  { value: 'blocked', label: 'Tạm chặn' },
  { value: 'skipped', label: 'Bỏ qua' },
  { value: 'failed', label: 'Lỗi' },
];

function formatSavedTime(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

function CollapsibleSection({ title, subtitle, isOpen, onToggle, badge, children }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="max-md:min-h-11 w-full flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          {isOpen ? (
            <ChevronDown className="h-4 w-4 text-slate-600 shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-600 shrink-0" />
          )}
          <div className="truncate">
            <span className="text-xs sm:text-sm font-semibold text-slate-800">
              {title}
            </span>
            {subtitle && (
              <span className="ml-2 text-xs text-slate-500 hidden sm:inline">
                {subtitle}
              </span>
            )}
          </div>
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </button>
      {isOpen && <div className="p-3 border-t border-slate-100">{children}</div>}
    </div>
  );
}

export default function AutoIngredientExportPanel({
  fetchDemandData,
  customBuildWorkbook = null,
  defaultWindowCodes = BACH_MAI_CS2_WINDOWS,
  workspaceKey = DEFAULT_AUTO_EXPORT_WORKSPACE_KEY,
  onSaveParentWorkspace = null,
  onResetParentWorkspace = null,
  onExportCompleted = null,
}) {
  const configStorageKey = `${DEFAULT_AUTO_EXPORT_STORAGE_KEY}_${workspaceKey}`;

  const [config, setConfig] = useState(() => {
    const loaded = loadAutoExportConfig(configStorageKey);
    return {
      ...DEFAULT_AUTO_EXPORT_CONFIG,
      windowCodes: defaultWindowCodes,
      ...loaded,
    };
  });

  const [workspace, setWorkspace] = useState(() => loadWorkspaceState(workspaceKey));
  const [logs, setLogs] = useState(() => loadAutoExportLogs());
  const [isRunning, setIsRunning] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const [sessionBlobs, setSessionBlobs] = useState({});
  const [nowTick, setNowTick] = useState(() => new Date());

  const configRef = useRef(config);
  const logsRef = useRef(logs);
  const runningRef = useRef(false);

  useEffect(() => {
    configRef.current = config;
    saveAutoExportConfig(config, configStorageKey);
  }, [config, configStorageKey]);

  useEffect(() => {
    saveWorkspaceState(workspace, workspaceKey);
  }, [workspace, workspaceKey]);

  useEffect(() => {
    logsRef.current = logs;
  }, [logs]);

  useEffect(() => {
    const timer = setInterval(() => setNowTick(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const schedulePreview = useMemo(
    () => evaluateScheduleDue(config, logs, nowTick),
    [config, logs, nowTick]
  );

  const filteredLogs = useMemo(() => {
    if (workspace.historyFilter === 'all') return logs;
    return logs.filter((item) => item.status === workspace.historyFilter);
  }, [logs, workspace.historyFilter]);

  const savedLabel = formatSavedTime(workspace.lastSavedAt);

  const handleSaveWorkspace = () => {
    saveAutoExportConfig(config, configStorageKey);
    const saved = saveWorkspaceState(
      { ...workspace, lastSavedAt: new Date().toISOString() },
      workspaceKey
    );
    setWorkspace(saved);
    if (typeof onSaveParentWorkspace === 'function') {
      onSaveParentWorkspace();
    }
    setStatusBanner({
      type: 'success',
      text: 'Đã lưu cấu hình lịch xuất và cửa sổ làm việc tại đây.',
    });
  };

  const handleResetWorkspace = () => {
    const nextCfg = {
      ...DEFAULT_AUTO_EXPORT_CONFIG,
      windowCodes: [...defaultWindowCodes],
    };
    setConfig(nextCfg);
    saveAutoExportConfig(nextCfg, configStorageKey);
    const resetWs = resetWorkspaceState(workspaceKey);
    setWorkspace(resetWs);
    if (typeof onResetParentWorkspace === 'function') {
      onResetParentWorkspace();
    }
    setStatusBanner({
      type: 'success',
      text: 'Đã đặt lại cửa sổ làm việc về mặc định.',
    });
  };

  const togglePanelCollapsed = () => {
    setWorkspace((prev) => ({
      ...prev,
      isPanelCollapsed: !prev.isPanelCollapsed,
    }));
  };

  const toggleSection = (key) => {
    setWorkspace((prev) => ({
      ...prev,
      openSections: {
        ...prev.openSections,
        [key]: !prev.openSections[key],
      },
    }));
  };

  const runExportFlow = useCallback(
    async ({ triggerType = 'manual', slotInfo = null } = {}) => {
      if (runningRef.current) return null;
      if (typeof fetchDemandData !== 'function') {
        setStatusBanner({
          type: 'error',
          text: 'Chưa kết nối hàm tổng hợp dữ liệu nguyên liệu (fetchDemandData).',
        });
        return null;
      }

      runningRef.current = true;
      setIsRunning(true);
      try {
        const result = await executeScheduledIngredientExport({
          config: configRef.current,
          slotInfo,
          triggerType,
          now: new Date(),
          fetchDemandData,
          customBuildWorkbook,
        });

        const nextLogs = appendAutoExportLog(result, {
          maxLogs: configRef.current.maxLogs || 30,
        });
        setLogs(nextLogs);

        if (result.blob && result.runKey) {
          setSessionBlobs((prev) => ({
            ...prev,
            [result.runKey]: { blob: result.blob, fileName: result.fileName },
          }));
        }

        setStatusBanner({
          type:
            result.status === 'blocked' ||
            result.status === 'skipped' ||
            result.warningSummary?.hasCriticalWarnings
              ? 'warning'
              : 'success',
          text: result.message,
        });

        if (typeof onExportCompleted === 'function') {
          onExportCompleted(result);
        }
        return result;
      } catch (err) {
        const failLog = {
          runKey: slotInfo?.runKey || `${Date.now()}@error`,
          status: 'failed',
          triggerType,
          executedAt: new Date().toISOString(),
          executedAtVn: `${schedulePreview.vnNow.dateStr} ${schedulePreview.vnNow.timeStr}`,
          targetDate: slotInfo?.targetDate || schedulePreview.targetDay.dateStr,
          targetDayLabelVi: schedulePreview.targetDay.dayLabelVi,
          slotTime: slotInfo?.slotTime || schedulePreview.vnNow.timeStr,
          message: err?.message || 'Lỗi khi tự động xuất Excel nguyên liệu.',
        };
        setLogs(
          appendAutoExportLog(failLog, {
            maxLogs: configRef.current.maxLogs || 30,
          })
        );
        setStatusBanner({ type: 'error', text: failLog.message });
        return null;
      } finally {
        runningRef.current = false;
        setIsRunning(false);
      }
    },
    [customBuildWorkbook, fetchDemandData, onExportCompleted, schedulePreview]
  );

  useEffect(() => {
    if (!config.enabled) return undefined;
    const poller = createAutoExportPoller({
      getConfig: () => configRef.current,
      getLogs: () => logsRef.current,
      intervalMs: 30000,
      onDue: async (dueSlot) => {
        await runExportFlow({ triggerType: 'scheduled', slotInfo: dueSlot });
      },
    });
    poller.start();
    return () => poller.stop();
  }, [config.enabled, runExportFlow]);

  const handleAddTime = () => {
    const normalized = normalizeTimeHHMM(workspace.draftTimeInput);
    if (!normalized) {
      setStatusBanner({
        type: 'error',
        text: 'Giờ chạy không hợp lệ (dùng định dạng HH:MM).',
      });
      return;
    }
    if (config.scheduleTimes.includes(normalized)) return;
    setConfig((prev) => ({
      ...prev,
      scheduleTimes: [...prev.scheduleTimes, normalized].sort(),
    }));
  };

  const handleRemoveTime = (targetTime) => {
    setConfig((prev) => ({
      ...prev,
      scheduleTimes: prev.scheduleTimes.filter((t) => t !== targetTime),
    }));
  };

  const toggleWeekday = (val) => {
    setConfig((prev) => {
      const exists = prev.activeWeekdays.includes(val);
      const next = exists
        ? prev.activeWeekdays.filter((d) => d !== val)
        : [...prev.activeWeekdays, val];
      return { ...prev, activeWeekdays: next };
    });
  };

  const toggleWindowCode = (code) => {
    setConfig((prev) => {
      const curr = prev.windowCodes || [];
      const exists = curr.includes(code);
      const next = exists ? curr.filter((c) => c !== code) : [...curr, code];
      return { ...prev, windowCodes: next };
    });
  };

  const nextRunText =
    config.enabled && schedulePreview.nextSlotToday
      ? `Kế tiếp: ${schedulePreview.nextSlotToday.slotTime} (còn ${schedulePreview.nextSlotToday.minutesUntil}p)`
      : config.enabled
        ? 'Đã qua mốc hôm nay'
        : 'Đang tắt';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b border-slate-200">
        <button
          type="button"
          onClick={togglePanelCollapsed}
          className="flex items-center gap-2 text-left min-w-0"
        >
          {workspace.isPanelCollapsed ? (
            <ChevronRight className="h-4 w-4 text-slate-600 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-600 shrink-0" />
          )}
          <div className="rounded-lg bg-emerald-100 p-1.5 text-emerald-700 shrink-0">
            <Calendar className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 truncate">
              Tự động xuất Excel nguyên liệu định kỳ
            </div>
            <div className="text-xs text-slate-600 truncate">
              Ngày {schedulePreview.targetDay.dateStr} ({schedulePreview.targetDay.dayLabelVi}) •{' '}
              {nextRunText}
              {savedLabel ? ` • Lưu lúc ${savedLabel}` : ''}
            </div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, enabled: e.target.checked }))
              }
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            <span>{config.enabled ? 'Đang bật' : 'Đang tắt'}</span>
          </label>

          <button
            type="button"
            onClick={handleSaveWorkspace}
            className="max-md:min-h-11 inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Lưu trạng thái cửa sổ làm việc tại đây"
          >
            <Save className="h-3.5 w-3.5 text-emerald-700" />
            Lưu cửa sổ
          </button>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => runExportFlow({ triggerType: 'manual' })}
            className="max-md:min-h-11 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {isRunning ? 'Đang xuất...' : 'Xuất ngay'}
          </button>

          <button
            type="button"
            onClick={togglePanelCollapsed}
            className="max-md:min-h-11 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            {workspace.isPanelCollapsed ? 'Mở rộng' : 'Thu gọn'}
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`flex items-start gap-2 px-4 py-2.5 text-xs border-b ${
            statusBanner.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : statusBanner.type === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {statusBanner.type === 'warning' ? (
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          ) : statusBanner.type === 'error' ? (
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 font-medium">{statusBanner.text}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            Ẩn
          </button>
        </div>
      )}

      {!workspace.isPanelCollapsed && (
        <div className="p-3 space-y-2.5 bg-slate-50/50">
          <CollapsibleSection
            title="1. Lịch giờ chạy định kỳ & 6 khung giờ ăn"
            subtitle={`${config.scheduleTimes.length} mốc • ${(config.windowCodes || []).length}/6 khung`}
            isOpen={workspace.openSections.schedule}
            onToggle={() => toggleSection('schedule')}
            badge={
              <span className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">
                <Clock className="h-3 w-3 text-emerald-600" />
                {nextRunText}
              </span>
            }
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {config.scheduleTimes.map((time) => (
                  <span
                    key={time}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200"
                  >
                    {time}
                    <button
                      type="button"
                      onClick={() => handleRemoveTime(time)}
                      className="text-emerald-700 hover:text-red-600"
                      title="Xóa giờ này"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <div className="flex items-center gap-1.5 ml-auto">
                  <input
                    type="time"
                    value={workspace.draftTimeInput}
                    onChange={(e) =>
                      setWorkspace((prev) => ({
                        ...prev,
                        draftTimeInput: e.target.value,
                      }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddTime}
                    className="max-md:min-h-11 inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" /> Thêm giờ
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-xs text-slate-500 mr-1">Thứ chạy:</span>
                  {WEEKDAY_OPTIONS.map((wd) => {
                    const active = config.activeWeekdays.includes(wd.value);
                    return (
                      <button
                        key={wd.value}
                        type="button"
                        onClick={() => toggleWeekday(wd.value)}
                        className={`max-md:min-h-11 rounded px-2 py-0.5 text-xs font-semibold border ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        {wd.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-xs text-slate-500 mr-1">Khung giờ:</span>
                  {defaultWindowCodes.map((code) => {
                    const active = (config.windowCodes || []).includes(code);
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => toggleWindowCode(code)}
                        className={`max-md:min-h-11 rounded px-2 py-0.5 text-xs font-semibold border ${
                          active
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="2. Quy tắc ngày chế biến & kiểm soát mã tạm / NCC"
            subtitle={`T+${config.targetDayOffset} • Bù giờ ${config.graceWindowMinutes}p`}
            isOpen={workspace.openSections.rules}
            onToggle={() => toggleSection('rules')}
          >
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-600">
                    Ngày nguyên liệu xuất
                  </span>
                  <select aria-label="Chọn giá trị lọc"
                    value={config.targetDayOffset}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        targetDayOffset: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                  >
                    <option value={0}>Hôm nay (T+0)</option>
                    <option value={1}>Ngày mai (T+1 - Dự trù đặt hàng)</option>
                    <option value={2}>Ngày kia (T+2)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="font-semibold text-slate-600">
                    Cửa sổ bù giờ khi mở máy trễ (phút)
                  </span>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={config.graceWindowMinutes}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        graceWindowMinutes: Math.max(5, Number(e.target.value || 20)),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </label>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-start gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.includeSubIngredients}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        includeSubIngredients: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
                  />
                  <span>
                    Xuất đủ thành phần phụ theo ngày chế biến (nước hầm/xương, hành tây, chanh, hành lá, mùi tàu...)
                  </span>
                </label>

                <label className="flex items-start gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.blockOnCriticalWarnings}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        blockOnCriticalWarnings: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-amber-600"
                  />
                  <span>
                    Chặn tự động xuất nếu phát hiện mã tạm (NL001–NL056, NL_...) hoặc nguyên liệu chưa gắn Nhà cung cấp
                  </span>
                </label>

                <label className="flex items-start gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(config.skipIfEmpty)}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        skipIfEmpty: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-slate-600"
                  />
                  <span>Bỏ qua nếu ngày mục tiêu chưa có y lệnh / nguyên liệu</span>
                </label>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>
                  Trình duyệt cần giữ tab KitchenOS đang mở để tự động tải `.xlsx`.
                </span>
                <button
                  type="button"
                  onClick={handleResetWorkspace}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-rose-600 font-semibold"
                >
                  <RotateCcw className="h-3 w-3" /> Đặt lại cửa sổ
                </button>
              </div>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            title="3. Nhật ký xuất định kỳ"
            subtitle={`${logs.length} lượt gần nhất`}
            isOpen={workspace.openSections.history}
            onToggle={() => toggleSection('history')}
            badge={
              <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                {filteredLogs.length} dòng
              </span>
            }
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {HISTORY_FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() =>
                      setWorkspace((prev) => ({ ...prev, historyFilter: f.value }))
                    }
                    className={`max-md:min-h-11 rounded-md px-2.5 py-1 text-xs font-semibold border ${
                      workspace.historyFilter === f.value
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-2.5 py-2 text-left font-semibold">Chạy lúc</th>
                      <th className="px-2.5 py-2 text-left font-semibold">Ngày nấu</th>
                      <th className="px-2.5 py-2 text-left font-semibold">Loại</th>
                      <th className="px-2.5 py-2 text-right font-semibold">NL</th>
                      <th className="px-2.5 py-2 text-right font-semibold">Tạm / Thiếu NCC</th>
                      <th className="px-2.5 py-2 text-left font-semibold">Trạng thái</th>
                      <th className="px-2.5 py-2 text-right font-semibold">Tải lại</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-3 py-4 text-center text-slate-500">
                          Chưa có bản ghi phù hợp.
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map((log) => {
                        const cached = sessionBlobs[log.runKey];
                        const warnTotal =
                          (log.tempCodeCount || 0) + (log.missingSupplierCount || 0);
                        return (
                          <tr key={log.runKey}>
                            <td className="px-2.5 py-2 text-slate-800 whitespace-nowrap">
                              {log.executedAtVn}
                            </td>
                            <td className="px-2.5 py-2 text-slate-800 whitespace-nowrap">
                              {log.targetDate}
                            </td>
                            <td className="px-2.5 py-2 text-slate-600 whitespace-nowrap">
                              {log.triggerType === 'scheduled'
                                ? `Định kỳ (${log.slotTime})`
                                : 'Chạy tay'}
                            </td>
                            <td className="px-2.5 py-2 text-right font-semibold">
                              {log.totalItems}
                            </td>
                            <td className="px-2.5 py-2 text-right">
                              <span
                                className={
                                  warnTotal > 0
                                    ? 'font-bold text-amber-700'
                                    : 'text-emerald-700'
                                }
                              >
                                {log.tempCodeCount || 0} / {log.missingSupplierCount || 0}
                              </span>
                            </td>
                            <td className="px-2.5 py-2">
                              <span
                                className={`inline-flex rounded px-2 py-0.5 font-semibold ${
                                  log.status === 'success'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : log.status === 'blocked' || log.status === 'skipped'
                                      ? 'bg-amber-50 text-amber-800'
                                      : 'bg-red-50 text-red-700'
                                }`}
                              >
                                {log.status === 'success'
                                  ? 'Thành công'
                                  : log.status === 'blocked'
                                    ? 'Tạm chặn'
                                    : log.status === 'skipped'
                                      ? 'Bỏ qua'
                                      : 'Lỗi'}
                              </span>
                            </td>
                            <td className="px-2.5 py-2 text-right">
                              {cached?.blob ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    triggerBrowserDownload(cached.blob, cached.fileName)
                                  }
                                  className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                                >
                                  <Download className="h-3.5 w-3.5" /> Tải
                                </button>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </CollapsibleSection>
        </div>
      )}
    </div>
  );
}