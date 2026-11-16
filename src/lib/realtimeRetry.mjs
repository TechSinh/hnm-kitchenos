import { toast } from 'sonner';

const RETRY_DELAYS = [2000, 5000, 15000];

export function subscribeWithRetry(channelFactory, { label = 'kênh realtime', onReconnect } = {}) {
  let retries = 0;
  let cancelled = false;
  let currentChannel = null;

  const cleanupChannel = () => {
    if (currentChannel) {
      try { currentChannel.unsubscribe(); } catch { /* ignore */ }
      currentChannel = null;
    }
  };

  const attach = () => {
    if (cancelled) return;
    cleanupChannel();
    currentChannel = channelFactory();
    currentChannel.subscribe((status) => {
      if (cancelled) return;
      if (status === 'SUBSCRIBED') {
        if (retries > 0) toast.success(`Đã kết nối lại ${label}`);
        retries = 0;
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        if (retries >= RETRY_DELAYS.length) {
          toast.error(`Mất kết nối ${label}. Vui lòng tải lại trang.`, { duration: 10000 });
          return;
        }
        const delay = RETRY_DELAYS[retries++];
        toast.warning(`Đang kết nối lại ${label}... (${retries}/${RETRY_DELAYS.length})`);
        setTimeout(() => {
          if (cancelled) return;
          onReconnect?.();
          attach();
        }, delay);
      }
    });
  };

  attach();

  return () => {
    cancelled = true;
    cleanupChannel();
  };
}
