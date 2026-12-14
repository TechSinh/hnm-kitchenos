import React, { useState, useEffect, useCallback } from 'react';
import { Bot, RefreshCw, ShieldAlert, Info, AlertTriangle, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export type SoftAlertLevel = 'INFO' | 'WARN_SOFT' | 'CRITICAL_SOFT';

export interface OperationalSoftAlert {
  level: SoftAlertLevel;
  blocking: boolean;
  code: string;
  message: string;
  recommended_action?: string;
}

interface OperationalContextPayload {
  read_only?: boolean;
  blocking_enforced?: boolean;
  bom?: {
    servings?: number;
    item_count?: number;
    soft_alerts?: OperationalSoftAlert[];
  };
  fefo_stock?: {
    active_batch_count?: number;
    expiry_within_days?: number;
    soft_alerts?: OperationalSoftAlert[];
  };
  clinical_batches?: {
    target_date?: string;
    total_orders?: number;
    total_servings?: number;
    total_batches?: number;
    soft_alerts?: OperationalSoftAlert[];
  };
  soft_alerts?: OperationalSoftAlert[];
}

interface AttendanceLockPayload {
  is_locked?: boolean;
  work_date?: string;
  lock_info?: {
    month_year?: string;
    locked_at?: string;
    locked_by?: string;
  } | null;
  soft_alerts?: OperationalSoftAlert[];
}

interface AiAgentAdvisoryPanelProps {
  defaultServings?: number;
  defaultExpiryDays?: number;
}

function normalizeLevel(raw: unknown): SoftAlertLevel {
  const s = String(raw || 'INFO').toUpperCase();
  if (s === 'CRITICAL_SOFT') return 'CRITICAL_SOFT';
  if (s === 'WARN_SOFT') return 'WARN_SOFT';
  return 'INFO';
}

function normalizeAlerts(raw: unknown): OperationalSoftAlert[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry, idx) => {
    const item = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    return {
      level: normalizeLevel(item.level),
      blocking: false,
      code: typeof item.code === 'string' && item.code.trim() ? item.code.trim() : `SOFT_${idx + 1}`,
      message:
        typeof item.message === 'string' && item.message.trim()
          ? item.message.trim()
          : 'Cảnh báo mềm từ AI Agent chỉ đọc.',
      ...(typeof item.recommended_action === 'string' && item.recommended_action.trim()
        ? { recommended_action: item.recommended_action.trim() }
        : {}),
    };
  });
}

function getBadgeStyle(level: SoftAlertLevel) {
  if (level === 'CRITICAL_SOFT') {
    return {
      container: 'bg-rose-50 border-rose-200 text-rose-900',
      badge: 'bg-rose-600 text-white',
      label: 'CRITICAL_SOFT',
    };
  }
  if (level === 'WARN_SOFT') {
    return {
      container: 'bg-amber-50 border-amber-200 text-amber-900',
      badge: 'bg-amber-600 text-white',
      label: 'WARN_SOFT',
    };
  }
  return {
    container: 'bg-sky-50 border-sky-200 text-sky-900',
    badge: 'bg-sky-600 text-white',
    label: 'INFO',
  };
}

export default function AiAgentAdvisoryPanel({
  defaultServings = 10,
  defaultExpiryDays = 3,
}: AiAgentAdvisoryPanelProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [advising, setAdvising] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [contextData, setContextData] = useState<OperationalContextPayload | null>(null);
  const [lockData, setLockData] = useState<AttendanceLockPayload | null>(null);
  const [advisorySummary, setAdvisorySummary] = useState<string>('');
  const [advisoryHighlights, setAdvisoryHighlights] = useState<string[]>([]);
  const [question, setQuestion] = useState<string>(
    'Tổng hợp nhanh trạng thái BOM, lô tồn FEFO, suất ăn bệnh lý và kỳ công hôm nay.'
  );

  const todayIso = new Date().toISOString().slice(0, 10);

  const loadReadOnlyContext = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ctxRes, lockRes] = await Promise.all([
        supabase.rpc('fn_agent_read_operational_context', {
          p_servings: defaultServings,
          p_dish_id: null,
          p_expiry_within_days: defaultExpiryDays,
          p_target_date: todayIso,
        }),
        supabase.rpc('fn_agent_read_attendance_lock_status', {
          p_work_date: todayIso,
        }),
      ]);

      if (ctxRes.error) {
        throw new Error(ctxRes.error.message);
      }

      const parsedCtx = (ctxRes.data && typeof ctxRes.data === 'object'
        ? ctxRes.data
        : {}) as OperationalContextPayload;
      setContextData(parsedCtx);

      if (!lockRes.error && lockRes.data && typeof lockRes.data === 'object') {
        setLockData(lockRes.data as AttendanceLockPayload);
      } else {
        setLockData(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setContextData({
        read_only: true,
        blocking_enforced: false,
        soft_alerts: [
          {
            level: 'WARN_SOFT',
            blocking: false,
            code: 'AGENT_CONTEXT_READ_NOTICE',
            message: `Chưa đọc trực tiếp được ngữ cảnh AI Agent (${msg}). Không chặn cứng ca phát suất ăn.`,
            recommended_action: 'Kiểm tra phiên đăng nhập hoặc làm mới lại dữ liệu chỉ đọc.',
          },
        ],
      });
    } finally {
      setLoading(false);
    }
  }, [defaultServings, defaultExpiryDays, todayIso]);

  useEffect(() => {
    loadReadOnlyContext();
  }, [loadReadOnlyContext]);

  const handleRunAdvisory = async () => {
    setAdvising(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.functions.invoke('gemini-analyze', {
        body: {
          action: 'AGENT_OPERATIONAL_ADVISORY',
          servings: defaultServings,
          expiry_within_days: defaultExpiryDays,
          target_date: todayIso,
          question,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      const payload = (data?.data && typeof data.data === 'object'
        ? data.data
        : {}) as Record<string, unknown>;

      if (typeof payload.executive_summary === 'string') {
        setAdvisorySummary(payload.executive_summary);
      }
      if (Array.isArray(payload.highlights)) {
        setAdvisoryHighlights(payload.highlights.map((x) => String(x)));
      }
      if (payload.operational_context && typeof payload.operational_context === 'object') {
        setContextData(payload.operational_context as OperationalContextPayload);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
      setAdvisorySummary(
        'Đang ở chế độ cảnh báo mềm chỉ đọc (không gọi được tư vấn AI nâng cao). Luồng chia/giao suất ăn bệnh nhân vẫn hoạt động bình thường.'
      );
    } finally {
      setAdvising(false);
    }
  };

  const allSoftAlerts: OperationalSoftAlert[] = [
    ...normalizeAlerts(contextData?.soft_alerts),
    ...normalizeAlerts(lockData?.soft_alerts),
  ];

  const bomCount = Number(contextData?.bom?.item_count ?? 0);
  const fefoCount = Number(contextData?.fefo_stock?.active_batch_count ?? 0);
  const clinicalOrders = Number(contextData?.clinical_batches?.total_orders ?? 0);
  const clinicalServings = Number(contextData?.clinical_batches?.total_servings ?? 0);
  const clinicalBatches = Number(contextData?.clinical_batches?.total_batches ?? 0);
  const lockStatusText = lockData?.is_locked
    ? `Đã khóa (${lockData?.lock_info?.month_year || todayIso.slice(0, 7)})`
    : 'Đang mở chỉnh sửa';

  return (
    <section
      aria-label="Gemini AI Agent điều hành chỉ đọc"
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-800">
                Gemini AI Agent — Điều phối & Cảnh báo mềm (Chỉ đọc)
              </h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Không chặn cứng (blocking: false)
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Đọc trực tiếp định mức BOM, tồn kho FEFO, suất ăn bệnh lý/mẻ nấu và trạng thái kỳ công; không ghi sửa dữ liệu hay chặn ca chia/giao cơm.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadReadOnlyContext}
            disabled={loading}
            className="max-md:min-h-11 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Tải lại chỉ đọc
          </button>
          <button
            type="button"
            onClick={handleRunAdvisory}
            disabled={advising}
            className="max-md:min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${advising ? 'animate-pulse' : ''}`} />
            {advising ? 'Đang tư vấn...' : 'AI Agent tổng hợp'}
          </button>
        </div>
      </div>

      {/* 4 CHỈ SỐ CHỈ ĐỌC NHANH */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-xs font-medium text-slate-500">Dòng định mức BOM</div>
          <div className="text-xl font-black text-slate-800 mt-1">{bomCount}</div>
          <div className="text-xs text-slate-500 mt-0.5">
            {bomCount === 0 ? 'Chưa có BOM (cảnh báo mềm)' : `Quy đổi ${defaultServings} suất`}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-xs font-medium text-slate-500">Lô tồn FEFO dương</div>
          <div className="text-xl font-black text-slate-800 mt-1">{fefoCount} lô</div>
          <div className="text-xs text-slate-500 mt-0.5">
            Ngưỡng cận hạn: {defaultExpiryDays} ngày
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-xs font-medium text-slate-500">Bệnh lý & Mẻ ({todayIso})</div>
          <div className="text-xl font-black text-slate-800 mt-1">
            {clinicalServings} <span className="text-xs font-semibold text-slate-500">suất</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {clinicalOrders} đơn · {clinicalBatches} mẻ nấu
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-xs font-medium text-slate-500">Trạng thái kỳ công</div>
          <div className="text-sm font-bold text-slate-800 mt-1.5">{lockStatusText}</div>
          <div className="text-xs text-slate-500 mt-0.5">Kiểm soát ca trực & OT</div>
        </div>
      </div>

      {/* CÂU HỎI TƯ VẤN NGẮN & KẾT QUẢ TÓM TẮT */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Nhập câu hỏi điều hành cho AI Agent (chỉ đọc)..."
          className="flex-1 px-3.5 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {errorMsg && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
          Lưu ý: {errorMsg}. Hệ thống vẫn giữ cảnh báo mềm và không chặn cứng thao tác ca trực.
        </div>
      )}

      {advisorySummary && (
        <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-1.5">
          <div className="text-xs font-bold text-indigo-900">Tóm tắt từ Gemini AI Agent</div>
          <p className="text-xs text-slate-800 leading-relaxed">{advisorySummary}</p>
          {advisoryHighlights.length > 0 && (
            <ul className="list-disc pl-5 text-xs text-slate-700 space-y-0.5">
              {advisoryHighlights.map((hl, i) => (
                <li key={i}>{hl}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* DANH SÁCH CẢNH BÁO MỀM 3 CẤP (INFO / WARN_SOFT / CRITICAL_SOFT) */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-slate-700">
          Cảnh báo mềm 3 cấp ({allSoftAlerts.length}) — Chỉ hỗ trợ điều phối, không chặn cứng
        </div>

        {loading ? (
          <div className="text-xs text-slate-500 py-2">Đang kiểm tra trạng thái chỉ đọc...</div>
        ) : allSoftAlerts.length === 0 ? (
          <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
            Không có cảnh báo bất thường trong phạm vi kiểm tra hiện tại.
          </div>
        ) : (
          <div className="space-y-2">
            {allSoftAlerts.map((alert, index) => {
              const style = getBadgeStyle(alert.level);
              return (
                <div
                  key={`${alert.code}-${index}`}
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${style.container}`}
                >
                  {alert.level === 'CRITICAL_SOFT' ? (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  ) : alert.level === 'WARN_SOFT' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  ) : (
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-600" />
                  )}
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${style.badge}`}>
                        {style.label}
                      </span>
                      <span className="font-mono text-xs opacity-80">{alert.code}</span>
                      <span className="text-xs font-semibold">· blocking: false</span>
                    </div>
                    <p className="font-medium leading-relaxed">{alert.message}</p>
                    {alert.recommended_action && (
                      <p className="text-xs opacity-85">
                        Gợi ý: {alert.recommended_action}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
