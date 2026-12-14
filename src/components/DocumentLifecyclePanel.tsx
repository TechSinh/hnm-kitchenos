import { useState } from 'react';
import { useDocumentLifecycle } from '@/hooks/useDocumentLifecycle';
import { useUserRole } from '@/hooks/useUserRole';
import { DocumentAuditLog } from './DocumentAuditLog';
import type { DocumentStatus } from '@/types/document';
import { toast } from 'sonner';

const STATUS_STYLE: Record<DocumentStatus, string> = {
  DRAFT: 'bg-gray-100 text-gray-700', PENDING_APPROVAL: 'bg-yellow-100 text-yellow-700',
  APPROVED: 'bg-blue-100 text-blue-700', POSTED: 'bg-green-100 text-green-700',
  REVERSED: 'bg-red-100 text-red-700', REJECTED: 'bg-orange-100 text-orange-700',
};

export function DocumentLifecyclePanel({ documentId, userId, branchId }: { documentId: string; userId: string; branchId: string }) {
  const { doc, loading, error, post, reverse, submit, reject } = useDocumentLifecycle(documentId);
  const { role } = useUserRole(); // 🛑 Lấy quyền hiện tại
  const [reason, setReason] = useState('');
  const [actionType, setActionType] = useState<'REVERSE' | 'REJECT' | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  if (!doc && !loading) return <div className="p-4 text-gray-500">Không tải được chứng từ.</div>;

  const handleAction = async () => {
    if (!reason.trim()) { toast.warning('Vui lòng nhập lý do.'); return; }
    try {
      if (actionType === 'REVERSE') await reverse(reason.trim(), userId, branchId);
      if (actionType === 'REJECT')  await reject(reason.trim(), userId, branchId);
      setReason(''); setActionType(null);
    } catch (error) {
      console.error('Không thể xử lý chứng từ:', error);
    }
  };

  return (
    <div className="border rounded-lg p-4 space-y-4 bg-white shadow-sm max-w-2xl">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{doc?.document_number}</h2>
        {doc && <span className={`px-3 py-1 rounded-full text-sm font-medium ${STATUS_STYLE[doc.status]}`}>{doc.status}</span>}
      </div>

      {error && <div className="p-2 bg-red-50 text-red-700 rounded text-sm">{error}</div>}

      <div className="flex gap-2 flex-wrap">
        {/* DÀNH CHO ACCOUNTANT (Tạo nháp & Gửi duyệt) */}
        {doc?.status === 'DRAFT' && ['ADMIN', 'MANAGER', 'ACCOUNTANT'].includes(role) && (
          <button onClick={() => submit(userId, branchId)} disabled={loading} className="max-md:min-h-11 px-4 py-2 bg-yellow-600 text-white rounded">Gửi duyệt</button>
        )}
        {doc?.status === 'DRAFT' && ['ADMIN', 'MANAGER'].includes(role) && (
          <button onClick={() => post(userId, branchId)} disabled={loading} className="max-md:min-h-11 px-4 py-2 bg-green-600 text-white rounded">Ghi sổ trực tiếp</button>
        )}

        {/* DÀNH CHO MANAGER/ADMIN (Duyệt & Từ chối) */}
        {doc?.status === 'PENDING_APPROVAL' && ['ADMIN', 'MANAGER'].includes(role) && (
          <>
            <button onClick={() => post(userId, branchId)} disabled={loading} className="max-md:min-h-11 px-4 py-2 bg-green-600 text-white rounded">Duyệt & Ghi sổ</button>
            <button onClick={() => setActionType('REJECT')} className="max-md:min-h-11 px-4 py-2 bg-orange-600 text-white rounded">Từ chối</button>
          </>
        )}

        {/* DÀNH CHO MANAGER/ADMIN (Huỷ chứng từ) */}
        {doc?.status === 'POSTED' && ['ADMIN', 'MANAGER'].includes(role) && (
          <button onClick={() => setActionType('REVERSE')} className="max-md:min-h-11 px-4 py-2 bg-red-600 text-white rounded">Huỷ chứng từ</button>
        )}

        {/* VIEWER: Không thấy nút nào cả, chỉ xem lịch sử */}
        {role === 'VIEWER' && (
          <span className="text-sm text-gray-500 italic p-2">Bạn chỉ có quyền xem chứng từ.</span>
        )}
        
        <button onClick={() => setShowHistory(!showHistory)} className="max-md:min-h-11 px-4 py-2 border text-gray-700 rounded ml-auto">{showHistory ? 'Ẩn lịch sử' : 'Xem lịch sử'}</button>
      </div>

      {actionType && (
        <div className="border-t pt-3 space-y-2">
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="w-full border rounded p-2 text-sm" placeholder="Nhập lý do..." />
          <button onClick={handleAction} className="max-md:min-h-11 px-4 py-2 bg-red-600 text-white rounded">Xác nhận</button>
        </div>
      )}

      {showHistory && <DocumentAuditLog documentId={documentId} />}
    </div>
  );
}