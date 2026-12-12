import { useCallback, useEffect, useState } from 'react';
import {
  flushPosTransactionOutbox,
  getPosOutboxSummary,
  requeuePosReviewTransactions,
  subscribeToPosOutboxChanges,
} from '../services/posOutbox';

export function usePosOutbox() {
  const [pendingCount, setPendingCount] = useState(0);
  const [needsReviewCount, setNeedsReviewCount] = useState(0);
  const [syncError, setSyncError] = useState('');
  const [syncing, setSyncing] = useState(false);

  const flush = useCallback(async () => {
    setSyncing(true);
    try {
      const result = await flushPosTransactionOutbox();
      setPendingCount(result.remaining);
      setNeedsReviewCount(result.needsReview);
      setSyncError(result.error || '');
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Không thể đồng bộ hàng đợi POS.');
    } finally {
      setSyncing(false);
    }
  }, []);

  const requeueReview = useCallback(async () => {
    await requeuePosReviewTransactions();
    await flush();
  }, [flush]);

  useEffect(() => {
    let mounted = true;
    const updateCount = () => {
      void getPosOutboxSummary().then((summary) => {
        if (!mounted) return;
        setPendingCount(summary.total);
        setNeedsReviewCount(summary.needsReview);
      }).catch((error: unknown) => {
        if (mounted) setSyncError(error instanceof Error ? error.message : 'Không thể đọc hàng đợi POS.');
      });
    };
    const unsubscribe = subscribeToPosOutboxChanges(updateCount);
    const handleOnline = () => {
      void flush();
    };

    updateCount();
    window.addEventListener('online', handleOnline);
    if (navigator.onLine) handleOnline();

    return () => {
      mounted = false;
      unsubscribe();
      window.removeEventListener('online', handleOnline);
    };
  }, [flush]);

  return { pendingCount, needsReviewCount, syncError, syncing, flush, requeueReview };
}
