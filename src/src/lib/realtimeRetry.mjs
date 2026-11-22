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
        retries = 0;
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        if (retries >= RETRY_DELAYS.length) {
          return;
        }
        const delay = RETRY_DELAYS[retries++];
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