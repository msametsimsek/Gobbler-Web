import { useEffect, useRef, useState } from 'react';
import { useLive, errorText } from '../../store/LiveProvider';
/** Revalidate only focused views; push events do not cancel a request already in flight. */
export function useLiveQuery<T>(
  key: string,
  request: (signal: AbortSignal) => Promise<T>,
  { enabled = true, live = true }: { enabled?: boolean; live?: boolean } = {},
) {
  const { revision } = useLive();
  const focused = enabled;
  const [manual, setManual] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<{ key: string; value: T; receivedAt: number } | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const [busy, setBusy] = useState(true);
  const fn = useRef(request);
  fn.current = request;
  const runRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!focused) {
      runRef.current = () => {};
      setRefreshing(false);
      return;
    }
    let disposed = false;
    let controller: AbortController | null = null;
    const run = async () => {
      if (controller || disposed || document.visibilityState === 'hidden') return;
      const c = new AbortController();
      controller = c;
      setBusy(true);
      setError(null);
      try {
        const value = await fn.current(c.signal);
        if (!disposed && !c.signal.aborted) setData({ key, value, receivedAt: Date.now() });
      } catch (e) {
        if (!disposed && !c.signal.aborted) setError({ key, message: errorText(e) });
      } finally {
        if (controller === c) {
          controller = null;
          if (!disposed) {
            setBusy(false);
            setRefreshing(false);
          }
        }
      }
    };
    runRef.current = () => {
      void run();
    };
    void run();
    const tick = live ? setInterval(run, 30000) : undefined;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void run();
      else {
        controller?.abort();
        controller = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      controller?.abort();
      if (tick !== undefined) clearInterval(tick);
      document.removeEventListener('visibilitychange', onVisibility);
      runRef.current = () => {};
    };
  }, [key, focused, manual, live]);
  useEffect(() => {
    if (focused && live) runRef.current();
  }, [revision, focused, live]);
  return {
    data: enabled && data?.key === key ? data.value : undefined,
    receivedAt: enabled && data?.key === key ? data.receivedAt : undefined,
    error: enabled && error?.key === key ? error.message : null,
    busy: enabled && busy,
    refreshing: enabled && refreshing,
    refresh: () => {
      if (!enabled) return;
      setRefreshing(true);
      setManual((x) => x + 1);
    },
  };
}
