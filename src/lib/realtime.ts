type Listener = () => void;

const globalForRealtime = globalThis as unknown as {
  manchesterListeners: Set<Listener> | undefined;
};

const listeners =
  globalForRealtime.manchesterListeners ?? new Set<Listener>();

if (!globalForRealtime.manchesterListeners) {
  globalForRealtime.manchesterListeners = listeners;
}

export function subscribeQueueUpdates(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function broadcastQueueUpdate(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Ignore closed stream listeners
    }
  }
}
