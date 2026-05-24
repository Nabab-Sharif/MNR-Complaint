import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

type TableName = 'units' | 'departments' | 'employees' | 'objections' | 'form_fields' | 'admin_config' | 'admin_answers';

const CACHE_PREFIX = 'sbq:';

function readCache<T>(key: string): T[] | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch { return null; }
}

function writeCache<T>(key: string, data: T[]) {
  try { localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data)); } catch {}
}

/**
 * Cache-first Supabase query with conflict-free realtime merge.
 * - Renders cached data instantly (no loading flash) on subsequent visits.
 * - Silently revalidates from network in the background.
 * - Realtime INSERT/UPDATE/DELETE patches in-memory state without overwriting unchanged rows.
 */
export function useSupabaseQuery<T extends Record<string, any>>(
  table: TableName,
  queryFn: () => PromiseLike<{ data: T[] | null; error: any }>,
  deps: any[] = []
) {
  const cacheKey = `${table}:${JSON.stringify(deps)}`;
  const [data, setData] = useState<T[]>(() => readCache<T>(cacheKey) ?? []);
  const [loading, setLoading] = useState(() => readCache<T>(cacheKey) === null);

  const queryFnRef = useRef(queryFn);
  queryFnRef.current = queryFn;

  const fetchData = useCallback(async () => {
    const { data: result, error } = await queryFnRef.current();
    if (!error) {
      const next = (result ?? []) as T[];
      setData((prev) => {
        // shallow equality on length + ids to avoid needless rerenders
        if (prev.length === next.length) {
          let same = true;
          for (let i = 0; i < prev.length; i++) {
            if ((prev[i] as any)?.id !== (next[i] as any)?.id || (prev[i] as any)?.updated_at !== (next[i] as any)?.updated_at) {
              same = false; break;
            }
          }
          if (same) return prev;
        }
        return next;
      });
      writeCache(cacheKey, next);
    }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  useEffect(() => {
    // background refresh — UI already shows cached data
    fetchData();

    const channel = supabase
      .channel(`realtime-${table}-${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes' as any,
        { event: '*', schema: 'public', table },
        (payload: any) => {
          setData((prev) => {
            let next = prev;
            if (payload.eventType === 'INSERT' && payload.new) {
              if (!prev.some((r: any) => r.id === payload.new.id)) {
                next = [payload.new as T, ...prev];
              }
            } else if (payload.eventType === 'UPDATE' && payload.new) {
              next = prev.map((r: any) => r.id === payload.new.id ? { ...r, ...payload.new } : r);
            } else if (payload.eventType === 'DELETE' && payload.old) {
              next = prev.filter((r: any) => r.id !== payload.old.id);
            }
            if (next !== prev) writeCache(cacheKey, next);
            return next;
          });
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchData, table, cacheKey]);

  return { data, loading, refetch: fetchData };
}
