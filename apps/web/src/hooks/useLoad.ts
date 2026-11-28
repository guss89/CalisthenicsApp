import { useCallback, useEffect, useState } from 'react';

// Carga datos al montar y permite recargarlos. `load` debe ser estable (useCallback).
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data: T | null; error: unknown }>({ data: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) {
          setState({ data, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({ data: null, error });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [load, reloadKey]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, error: null }));
    setReloadKey((key) => key + 1);
  }, []);

  return { data: state.data, error: state.error, loading: state.data === null && state.error === null, reload };
}
