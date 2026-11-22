// src/hooks/useDocumentLifecycle.ts
import { useCallback, useEffect, useState } from 'react';
import {
  fetchDocument,
  postDocument,
  reverseDocument,
  submitForApproval,
  rejectDocument,
} from '@/services/documentLifecycle';
import type { DocumentRecord } from '@/types/document';

export function useDocumentLifecycle(documentId: string) {
  const [doc, setDoc]         = useState<DocumentRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setDoc(await fetchDocument(documentId));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [documentId]);

  useEffect(() => { refresh(); }, [refresh]);

  const post = useCallback(async (userId: string, branchId: string) => {
    setLoading(true); setError(null);
    try {
      await postDocument({ documentId, userId, branchId });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally { setLoading(false); }
  }, [documentId, refresh]);

  const reverse = useCallback(
    async (reason: string, userId: string, branchId: string) => {
      setLoading(true); setError(null);
      try {
        await reverseDocument({ documentId, reason, userId, branchId });
        await refresh();
      } catch (e) {
        setError((e as Error).message);
        throw e;
      } finally { setLoading(false); }
    },
    [documentId, refresh],
  );

  // --- Phase 3 Actions ---
  const submit = useCallback(async (userId: string, branchId: string) => {
    setLoading(true); setError(null);
    try {
      await submitForApproval({ documentId, userId, branchId });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally { setLoading(false); }
  }, [documentId, refresh]);

  const reject = useCallback(
    async (reason: string, userId: string, branchId: string) => {
      setLoading(true); setError(null);
      try {
        await rejectDocument({ documentId, reason, userId, branchId });
        await refresh();
      } catch (e) {
        setError((e as Error).message);
        throw e;
      } finally { setLoading(false); }
    },
    [documentId, refresh],
  );

  return { doc, loading, error, post, reverse, submit, reject, refresh };
}