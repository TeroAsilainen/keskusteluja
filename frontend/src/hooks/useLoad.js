import { useCallback, useEffect, useState } from 'react';

function useLoad(loader, dependencies = []) {
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      setState({ loading: false, error: '', data: await loader() });
    } catch (error) {
      setState({ loading: false, error: error.message, data: null });
    }
  // Loader dependencies are provided explicitly by each page.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

export default useLoad;
