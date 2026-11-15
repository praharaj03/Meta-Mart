// A bounded, short-lived cache for public catalogue results. Failed requests are
// never cached, and concurrent consumers share a single request.
export function createQueryCache<T>(
  fetcher: (key: string) => Promise<T>,
  { ttl = 15_000, maxEntries = 30, now = Date.now } = {},
) {
  const entries = new Map<
    string,
    { data?: T; expires: number; pending?: Promise<T> }
  >();
  function peek(key: string) {
    const entry = entries.get(key);
    return entry && entry.expires > now() ? entry.data : undefined;
  }
  function load(key: string): Promise<T> {
    const entry = entries.get(key);
    if (entry?.pending) return entry.pending;
    const data = peek(key);
    if (data !== undefined) return Promise.resolve(data);
    const next: { data?: T; expires: number; pending?: Promise<T> } = {
      expires: 0,
    };
    next.pending = fetcher(key).then(
      (result) => {
        next.data = result;
        next.expires = now() + ttl;
        next.pending = undefined;
        return result;
      },
      (error) => {
        if (entries.get(key) === next) entries.delete(key);
        throw error;
      },
    );
    entries.delete(key);
    entries.set(key, next);
    while (entries.size > maxEntries)
      entries.delete(entries.keys().next().value!);
    return next.pending;
  }
  return { peek, load };
}
