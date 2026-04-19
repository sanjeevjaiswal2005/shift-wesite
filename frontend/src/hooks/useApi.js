import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

// Generic fetch hook with pagination support
export function useFetch(url, params = {}, deps = []) {
  const [data, setData] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const fetch = useCallback(async (overrideParams = {}) => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);
    try {
      const res = await api.get(url, {
        params: { ...params, ...overrideParams },
        signal: abortRef.current.signal,
      });
      setData(res.data.data);
      setPagination(res.data.pagination || null);
    } catch (err) {
      if (err.name !== 'CanceledError') {
        setError(err.response?.data?.message || 'Failed to load data');
      }
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, JSON.stringify(params), ...deps]);

  useEffect(() => { fetch(); return () => abortRef.current?.abort(); }, [fetch]);

  return { data, pagination, loading, error, refetch: fetch };
}

// Mutation hook (POST/PUT/PATCH/DELETE)
export function useMutation(method, url) {
  const [loading, setLoading] = useState(false);

  const mutate = useCallback(async (payload, dynamicUrl) => {
    setLoading(true);
    try {
      const res = await api[method](dynamicUrl || url, payload);
      return { success: true, data: res.data };
    } catch (err) {
      const msg = err.response?.data?.message || 'An error occurred';
      toast.error(msg);
      return { success: false, error: msg };
    } finally {
      setLoading(false);
    }
  }, [method, url]);

  return { mutate, loading };
}

// Debounce hook
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
