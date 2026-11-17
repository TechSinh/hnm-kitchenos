// src/features/staff-management/components/KPISyncToFundButton.tsx
import { useState } from 'react';
// 🟢 Sửa: lùi 3 cấp
import { supabase } from '../../../lib/supabase';

interface SyncPayload {
  period_id?: string;
  period_code?: string;
  period_status?: string;
  period_month?: string;
  legacy_rows?: number;
  role?: string;
}

export default function KPISyncToFundButton() {
  const [month, setMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>('');
  const [isError, setIsError] = useState<boolean>(false);

  const handleSync = async (): Promise<void> => {
    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      const { data, error } = await supabase.rpc('fn_kpi_sync_from_legacy', {
        p_period_month: month,
        p_force_role: null,
      });

      if (error) {
        throw new Error(error.message);
      }

      const payload = (data ?? {}) as SyncPayload;
      const soDong = payload.legacy_rows ?? 0;
      const maKy = payload.period_code ?? month;

      setMessage(
        `Đã đồng bộ ${soDong} bản ghi điểm sang quỹ TL.04 của kỳ ${maKy} (trạng thái ${payload.period_status ?? 'OPEN'}).`
      );
      setIsError(false);
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Lỗi không xác định khi đồng bộ.';
      setMessage(text);
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        border: '1px solid #d1d5db',
        borderRadius: 8,
        padding: 16,
        marginTop: 16,
        background: '#f9fafb',
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 8, color: '#111827' }}>
        Đồng bộ điểm KPI sang quỹ TL.04
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <label htmlFor="kpi-sync-month" style={{ fontSize: 14, color: '#374151' }}>
          Tháng KPI:
        </label>

        <input
          id="kpi-sync-month"
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          disabled={loading}
          style={{
            border: '1px solid #d1d5db',
            borderRadius: 6,
            padding: '6px 10px',
            fontSize: 14,
          }}
        />

        <button
          type="button"
          onClick={handleSync}
          disabled={loading || month.length !== 7}
          style={{
            background: loading ? '#9ca3af' : '#1d4ed8',
            color: '#ffffff',
            border: 'none',
            borderRadius: 6,
            padding: '8px 16px',
            fontSize: 14,
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Đang đồng bộ...' : 'Đồng bộ sang quỹ TL.04'}
        </button>
      </div>

      {message !== '' && (
        <div
          style={{
            marginTop: 12,
            padding: '10px 12px',
            borderRadius: 6,
            fontSize: 14,
            fontWeight: 600,
            color: isError ? '#991b1b' : '#065f46',
            background: isError ? '#fee2e2' : '#d1fae5',
            border: `1px solid ${isError ? '#fca5a5' : '#6ee7b7'}`,
          }}
        >
          {message}
        </div>
      )}
    </div>
  );
}