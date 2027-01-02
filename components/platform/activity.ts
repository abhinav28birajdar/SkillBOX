// Only invalidation callbacks cross this bus. The database still authorizes every read.
type Notify = (owner?: string | null) => void;
type Listen = (notify: Notify) => () => void;
export function activityFeed(open: Listen) {
  const listeners = new Set<{ filter?: string; refresh: () => void }>();
  let disconnect: (() => void) | undefined,
    generation = 0;
  return (refresh: () => void, filter?: string) => {
    const entry = { refresh, filter };
    listeners.add(entry);
    if (listeners.size === 1) {
      const epoch = ++generation;
      disconnect = open((owner) => {
        if (epoch !== generation) return;
        for (const item of listeners) {
          if (
            owner === undefined ||
            !item.filter ||
            item.filter === (owner === null ? "catalog" : "owner=eq." + owner)
          )
            item.refresh();
        }
      });
    }
    return () => {
      if (!listeners.delete(entry) || listeners.size) return;
      generation++;
      disconnect?.();
      disconnect = undefined;
    };
  };
}
// Backpressure for a focused screen. While one read runs, keep only the latest refresh.
export function latestRead(load: () => Promise<void>) {
  let busy = false,
    pending = false,
    stopped = false;
  async function refresh() {
    if (stopped) return;
    if (busy) {
      pending = true;
      return;
    }
    busy = true;
    try {
      do {
        pending = false;
        await load();
      } while (pending && !stopped);
    } finally {
      busy = false;
    }
  }
  return {
    refresh,
    stop: () => {
      stopped = true;
      pending = false;
    },
  };
}
