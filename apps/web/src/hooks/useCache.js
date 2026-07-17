
import { useState, useEffect, useCallback } from 'react';

const CACHE_PREFIX = 'cpi_cache_';

export const invalidateCache = (collectionName) => {
  const key = `${CACHE_PREFIX}${collectionName}`;
  localStorage.removeItem(key);
};

export const useCachedQuery = (collectionName, queryFn, ttlMs = 5 * 60 * 1000) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cacheKey = `${CACHE_PREFIX}${collectionName}`;

  const fetchData = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);

    try {
      if (!force) {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          const { timestamp, payload } = JSON.parse(cached);
          if (Date.now() - timestamp < ttlMs) {
            setData(payload);
            setLoading(false);
            return;
          }
        }
      }

      const result = await queryFn();
      localStorage.setItem(cacheKey, JSON.stringify({
        timestamp: Date.now(),
        payload: result
      }));
      setData(result);
    } catch (err) {
      console.error(`Error fetching ${collectionName}:`, err);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [collectionName, queryFn, ttlMs, cacheKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: () => fetchData(true) };
};
