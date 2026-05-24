import { useState, useEffect, useCallback } from 'react';
import { subscribe } from '@/db/database';

/**
 * Custom hook that replaces dexie-react-hooks useLiveQuery.
 * Re-runs the query whenever the database is modified.
 */
export function useLiveQuery<T>(queryFn: () => Promise<T>, deps: any[] = []): T | undefined {
  const [result, setResult] = useState<T | undefined>(undefined);

  const runQuery = useCallback(async () => {
    try {
      const data = await queryFn();
      setResult(data);
    } catch (e) {
      console.error('useLiveQuery error:', e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    runQuery();
    const unsub = subscribe(() => runQuery());
    return () => { unsub(); };
  }, [runQuery]);

  return result;
}
