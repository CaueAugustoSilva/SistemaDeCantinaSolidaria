import { useCallback, useEffect, useRef, useState } from 'react';

const cacheStore = new Map();
const inFlightRequests = new Map();
const listeners = new Set();

function notifyListeners(prefixOrKey) {
  listeners.forEach((listener) => listener(prefixOrKey));
}

export function invalidateCache(keyPrefix) {
  for (const key of cacheStore.keys()) {
    if (!keyPrefix || key.startsWith(keyPrefix)) {
      cacheStore.delete(key);
    }
  }
  notifyListeners(keyPrefix || '*');
}

export function clearAllCache() {
  cacheStore.clear();
  inFlightRequests.clear();
  notifyListeners('*');
}

export function useCachedQuery(queryKey, fetcher, options = {}) {
  const {
    enabled = true,
    staleTime = 30_000,
    refetchInterval = null,
  } = options;

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const cachedEntry = cacheStore.get(queryKey);
  const [data, setData] = useState(() => cachedEntry?.data ?? null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(enabled && !cachedEntry));

  const executeFetch = useCallback(
    async (force = false) => {
      if (!enabled || !queryKey) return;

      const currentCache = cacheStore.get(queryKey);
      const isFresh =
        currentCache && Date.now() - currentCache.timestamp < staleTime;

      if (!force && isFresh) {
        setData(currentCache.data);
        setIsLoading(false);
        return currentCache.data;
      }

      if (!currentCache) {
        setIsLoading(true);
      }

      try {
        let promise = inFlightRequests.get(queryKey);
        if (!promise) {
          promise = Promise.resolve()
            .then(() => fetcherRef.current())
            .finally(() => {
              inFlightRequests.delete(queryKey);
            });
          inFlightRequests.set(queryKey, promise);
        }

        const result = await promise;
        cacheStore.set(queryKey, {
          data: result,
          timestamp: Date.now(),
        });
        setData(result);
        setError(null);
        return result;
      } catch (err) {
        setError(err);
      } finally {
        setIsLoading(false);
      }
    },
    [enabled, queryKey, staleTime]
  );

  useEffect(() => {
    executeFetch(false);
  }, [executeFetch]);

  useEffect(() => {
    const handleInvalidation = (invalidatedPrefix) => {
      if (
        invalidatedPrefix === '*' ||
        (queryKey && queryKey.startsWith(invalidatedPrefix))
      ) {
        executeFetch(true);
      }
    };

    listeners.add(handleInvalidation);
    return () => {
      listeners.delete(handleInvalidation);
    };
  }, [queryKey, executeFetch]);

  useEffect(() => {
    if (!refetchInterval || !enabled) return;

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        executeFetch(true);
      }
    }, refetchInterval);

    return () => clearInterval(timer);
  }, [refetchInterval, enabled, executeFetch]);

  return {
    data,
    error,
    isLoading,
    refetch: () => executeFetch(true),
  };
}

export function useCachedMutation(mutationFn, options = {}) {
  const { invalidateKeys = [], onSuccess } = options;
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState(null);

  const mutate = useCallback(
    async (variables) => {
      setIsPending(true);
      setError(null);
      try {
        const result = await mutationFn(variables);
        invalidateKeys.forEach((prefix) => invalidateCache(prefix));
        if (onSuccess) {
          await onSuccess(result, variables);
        }
        return result;
      } catch (err) {
        setError(err);
        throw err;
      } finally {
        setIsPending(false);
      }
    },
    [mutationFn, invalidateKeys, onSuccess]
  );

  return { mutate, isPending, error };
}