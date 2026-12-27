import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from './api.js';

// Loads one page of a list endpoint and keeps the old rows on screen while the next page arrives.
export function usePaged(path) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(0);
  const reload = useCallback(async () => {
    latest.current += 1;
    const ticket = latest.current;
    setLoading(true);
    try {
      const result = await request(`${path}${path.includes('?') ? '&' : '?'}page=${page}`);
      if (ticket === latest.current) { setData(result); setError(''); }
    } catch (err) {
      if (ticket === latest.current) setError(err.message);
    } finally {
      if (ticket === latest.current) setLoading(false);
    }
  }, [path, page]);
  useEffect(() => { void reload(); return () => { latest.current += 1; }; }, [reload]);
  return { data, page, setPage, loading, error, reload };
}
