import { useCallback, useEffect, useRef, useState } from 'react';
import { useData } from '../context/DataContext';

/**
 * Fetch data with loading/error state. Refetches when deps change or when the global data version bumps.
 * Stale responses from older requests are ignored.
 */
export function useApi(fetcher, deps = [], { enabled = true, live = true } = {}) {
  const { version } = useData();
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const reqId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fetcherRef.current();
      if (id === reqId.current) setState({ data, loading: false, error: null });
    } catch (e) {
      if (id === reqId.current) setState((s) => ({ ...s, loading: false, error: e.info?.message || e.message || 'Something went wrong' }));
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (enabled) run(); }, [enabled, live ? version : 0, ...deps]);
  return { ...state, reload: run };
}
