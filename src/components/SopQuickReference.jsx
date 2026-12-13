import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileText, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function SopQuickReference({ context }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: queryError } = await supabase
        .from('hnm_documents_repository')
        .select('id, doc_code, title, doc_type, version, approval_status, effective_date, file_url, content_json')
        .in('approval_status', ['Approved', 'Đã duyệt'])
        .order('effective_date', { ascending: false, nullsFirst: false });

      if (queryError) throw queryError;

      const currentDate = new Date();
      const today = [
        currentDate.getFullYear(),
        String(currentDate.getMonth() + 1).padStart(2, '0'),
        String(currentDate.getDate()).padStart(2, '0')
      ].join('-');
      setDocuments((data || []).filter(document =>
        /^(QT|HD)\b/i.test(document.doc_type || '')
        && (!document.effective_date || document.effective_date <= today)
      ));
    } catch (fetchError) {
      setError(fetchError.message || 'Không thể tải tài liệu SOP.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  return (
    <section className="mb-5 rounded-xl border border-sky-200 bg-white p-4 shadow-sm" aria-label={`Tài liệu SOP - ${context}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-bold text-slate-800">
            <FileText className="h-5 w-5 text-sky-700" />
            Tài liệu QT/HD
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Danh sách QT/HD chung đã duyệt, đã đến ngày hiệu lực hoặc không ghi ngày hiệu lực.
            Chưa xác định tài liệu áp dụng riêng cho {context}; cần đối chiếu trước khi sử dụng.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDocuments}
          disabled={loading}
          className="max-md:min-h-11 flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {loading ? (
        <p className="py-3 text-sm text-slate-500">Đang tải tài liệu...</p>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
          Không tải được tài liệu: {error}
        </div>
      ) : documents.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
          Chưa có tài liệu QT/HD đã duyệt và có hiệu lực.
        </p>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {documents.map(document => (
            <li key={document.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-sky-700">{document.doc_code}</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{document.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {document.doc_type} · {document.version || 'Chưa ghi phiên bản'}
                  {document.effective_date ? ` · Hiệu lực ${document.effective_date}` : ''}
                </p>
                {!document.file_url && document.content_json?.text && (
                  <p className="mt-2 line-clamp-2 text-xs text-slate-600">{document.content_json.text}</p>
                )}
              </div>
              {document.file_url && (
                <a
                  href={document.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="max-md:min-h-11 max-md:min-w-11 shrink-0 rounded-lg border border-sky-200 p-2 text-sky-700 hover:bg-sky-50"
                  aria-label={`Mở tài liệu ${document.doc_code}`}
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
