// Single-key, process-local TTL cache for public data only.
export function createAsyncCache(loader, { ttlMs, now = Date.now }) {
  let saved;
  let pending;
  let generation = 0;
  return {
    async get() {
      if (saved && now() < saved.expiresAt) return { data: saved.data, cache: 'HIT' };
      if (pending) return { data: await pending, cache: 'COALESCED' };
      const currentGeneration = generation;
      const task = Promise.resolve().then(loader).then(data => {
        if (generation === currentGeneration) saved = { data, expiresAt: now() + ttlMs };
        return data;
      });
      pending = task;
      try { return { data: await task, cache: 'MISS' }; }
      finally { if (pending === task) pending = undefined; }
    },
    invalidate() {
      generation++;
      saved = undefined;
      pending = undefined;
    },
  };
}
