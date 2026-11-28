import { useCallback, useEffect, useState } from 'react';
import {
  flushPosTransactionOutbox,
  getQueuedPosTransactionCount,
  subscribeToPosOutboxChanges,
} from '../services/posOutbox';

export function usePosOutbox() {
  const [pendingCount, setPendingCount] = useState(0);
  const [syncError, setSyncError] = useState('');
  const [syncing, setSyncing] = useState(false);

  const flush = useCallback(async () => {
    setSyncing(true);
    try {
      const result = await flushPosTransactionOutbox();
      setPendingCount(result.remaining);
      setSyncError(result.error || '');
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : 'Không thể đồng bộ hàng đợi POS.');
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const updateCount = () => {
      void getQueuedPosTransactionCount().then((count) => {
        if (mounted) setPendingCount(count);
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

  return { pendingCount, syncError, syncing, flush };
}
