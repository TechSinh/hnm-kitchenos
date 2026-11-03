// src/components/DocumentAuditLog.tsx
import { useEffect, useState } from 'react';
import { fetchAuditLogs } from '@/services/documentLifecycle';
import type { AuditLogRecord } from '@/types/document';

interface Props {
  documentId: string;
}

export function DocumentAuditLog({ documentId }: Props) {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuditLogs(documentId)
      .then(setLogs)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [documentId]);

  if (loading) return <div className="text-sm text-gray-500">Đang tải lịch sử...</div>;
  if (logs.length === 0) return <div className="text-sm text-gray-500">Chưa có lịch sử thao tác.</div>;

  return (
    <div className="space-y-3 mt-4 border-t pt-4">
      <h3 className="font-semibold text-gray-700">Lịch sử thao tác (Audit Log)</h3>
      <div className="relative border-l border-gray-200 ml-3 space-y-4">
        {logs.map((log) => (
          <div key={log.log_id} className="ml-4">
            <div className="absolute w-3 h-3 bg-blue-500 rounded-full -left-1.5 border border-white"></div>
            <p className="text-sm font-medium">
              {log.action === 'INSERT' ? 'Khởi tạo' : 'Cập nhật trạng thái'}
            </p>
            <p className="text-xs text-gray-500">
              {new Date(log.created_at).toLocaleString('vi-VN')}
            </p>
            {log.action === 'UPDATE' && log.old_data && log.new_data && (
              <p className="text-sm mt-1">
                <span className="text-gray-500 line-through mr-2">{log.old_data.status as string}</span>
                <span className="text-green-600 font-medium">➔ {log.new_data.status as string}</span>
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}